# Fase 03 — Frontend: Estado Global con Zustand

## Objetivo

Separar el **server state** (datos que vienen del backend) del **UI state** (estado de la pantalla) en el frontend.  
Actualmente los stores de Zustand mezclan ambos, lo que genera side effects difíciles de controlar, re-fetching innecesario y toasts acoplados a la capa de datos.

---

## Diagnóstico del Estado Actual

### `products-store.ts` — Problemas Identificados

```typescript
// ❌ PROBLEMA 1: El store llama a la API directamente
fetchProducts: async (params) => {
  set({ isLoading: true, error: null })
  const response = await getProducts(params)  // HTTP call dentro del store
  set({ products: response.data, ... })
}

// ❌ PROBLEMA 2: Toast notifications acopladas al store
toast({ title: "Error", description: errorMessage, variant: "destructive" })
// El store no debería saber cómo mostrar errores al usuario

// ❌ PROBLEMA 3: Estado del servidor mezclado con estado UI
products: Product[]          // server state — viene del backend
pagination: { ... }          // server state
isLoading: boolean            // UI state
error: string | null          // UI state

// ❌ PROBLEMA 4: Operaciones de negocio mezcladas
deactivateProduct: async (id) => {
  const product = get().products.find(p => p.id === id)  // lee estado del store
  const updatedProduct = await updateProduct(id, { ...product, active: false })  // HTTP
  set(...)  // actualiza estado
  toast(...)  // notificación UI
}
```

### `auth-store.ts` — Problemas Identificados

```typescript
// ❌ PROBLEMA: Token guardado dos veces — en Zustand persist Y en localStorage manual
localStorage.setItem("token", token)  // manual
// Y también via persist middleware → 'auth-storage' en localStorage
// Resultado: duplicación + posible desync

// ❌ PROBLEMA: Lógica de API dentro del store
login: async (credentials) => {
  const { user, token } = await api.login(credentials)  // HTTP call
}
```

---

## Solución: Tres Tipos de Estado

| Tipo | Dónde vive | Qué contiene | Ejemplo |
|------|-----------|--------------|---------|
| **Server state** | Hook de dominio | Datos del backend, cache, paginación | lista de productos, total de ventas |
| **UI state** | Zustand store de feature | Estado de la pantalla, sin datos del servidor | modal abierto, filtro activo, tab seleccionada |
| **Session state** | Zustand store global | Token JWT, datos del usuario autenticado | `auth.store.ts` |

---

## Refactorización del Auth Store

### Antes

```typescript
// stores/auth-store.ts — ACTUAL (problemático)
login: async (credentials) => {
  set({ isLoading: true })
  const { user, token } = await api.login(credentials)   // HTTP aquí
  localStorage.setItem("token", token)                    // manual + duplicado
  set({ user, token, isAuthenticated: true, isLoading: false })
}
```

### Después

```typescript
// features/auth/store/auth.store.ts — NUEVO
// El store SOLO almacena el estado de sesión. La acción login() ya no existe aquí.

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
}

interface AuthActions {
  setSession: (user: User, token: string) => void;  // llamado por el hook
  clearSession: () => void;
  isAdmin: () => boolean;
}

export const useAuthStore = create<AuthState & AuthActions>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isAuthenticated: false,

      setSession: (user, token) => set({ user, token, isAuthenticated: true }),
      
      clearSession: () => set({ user: null, token: null, isAuthenticated: false }),
      
      isAdmin: () => get().user?.role === 'ADMIN',
    }),
    {
      name: "auth-session",
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        isAuthenticated: state.isAuthenticated,
      }),
      // NO más localStorage.setItem manual — persist lo maneja
    }
  )
);
```

```typescript
// features/auth/hooks/use-auth.ts — EL HOOK HACE LA LLAMADA HTTP
export function useAuth() {
  const { setSession, clearSession, user, token, isAuthenticated } = useAuthStore();

  const login = async (credentials: LoginRequest) => {
    const { user, token } = await authService.login(credentials);
    setSession(user, token);
  };

  const logout = () => {
    clearSession();
  };

  return { login, logout, user, token, isAuthenticated };
}
```

---

## Refactorización del Products Store

### Antes

```typescript
// stores/products-store.ts — ACTUAL
// Un solo store con TODO mezclado
```

### Después: Separar en Hook + Store

```typescript
// features/products/hooks/use-products.ts — SERVER STATE
export function useProducts(params: ProductFilters = {}) {
  const [products, setProducts] = useState<Product[]>([]);
  const [pagination, setPagination] = useState<Pagination>(defaultPagination);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async (newParams?: ProductFilters) => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await productsService.getAll(newParams ?? params);
      setProducts(result.data);
      setPagination(result.pagination);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error cargando productos");
      throw err;  // el componente decide si mostrar toast
    } finally {
      setIsLoading(false);
    }
  }, [params]);

  const create = async (data: CreateProductDto) => {
    const newProduct = await productsService.create(data);
    await fetch();  // refetch para sincronizar
    return newProduct;
  };

  const update = async (id: string, data: UpdateProductDto) => {
    const updated = await productsService.update(id, data);
    setProducts(prev => prev.map(p => p.id === id ? updated : p));  // optimistic update
    return updated;
  };

  const remove = async (id: string) => {
    await productsService.delete(id);
    setProducts(prev => prev.filter(p => p.id !== id));
  };

  return { products, pagination, isLoading, error, fetch, create, update, remove };
}
```

```typescript
// features/products/store/products-ui.store.ts — UI STATE ONLY
interface ProductsUIState {
  isCreateModalOpen: boolean;
  isEditModalOpen: boolean;
  selectedProductId: string | null;
  searchQuery: string;
  activeFilters: {
    supplierId?: string;
    categoryId?: string;
    active?: boolean;
  };
}

interface ProductsUIActions {
  openCreateModal: () => void;
  closeCreateModal: () => void;
  openEditModal: (id: string) => void;
  closeEditModal: () => void;
  setSearchQuery: (q: string) => void;
  setFilter: (key: keyof ProductsUIState['activeFilters'], value: unknown) => void;
  clearFilters: () => void;
}

export const useProductsUIStore = create<ProductsUIState & ProductsUIActions>()((set) => ({
  isCreateModalOpen: false,
  isEditModalOpen: false,
  selectedProductId: null,
  searchQuery: '',
  activeFilters: {},

  openCreateModal: () => set({ isCreateModalOpen: true }),
  closeCreateModal: () => set({ isCreateModalOpen: false }),
  openEditModal: (id) => set({ isEditModalOpen: true, selectedProductId: id }),
  closeEditModal: () => set({ isEditModalOpen: false, selectedProductId: null }),
  setSearchQuery: (q) => set({ searchQuery: q }),
  setFilter: (key, value) => set(state => ({ activeFilters: { ...state.activeFilters, [key]: value } })),
  clearFilters: () => set({ activeFilters: {} }),
}));
```

---

## Uso en Componentes

```typescript
// app/productos/page.tsx — COMPONENTE LIMPIO
export default function ProductsPage() {
  const { products, isLoading, error, fetch, create, remove } = useProducts();
  const { isCreateModalOpen, openCreateModal, closeCreateModal } = useProductsUIStore();

  // El componente decide cómo mostrar errores
  const handleCreate = async (data: CreateProductDto) => {
    try {
      await create(data);
      closeCreateModal();
      toast.success("Producto creado");
    } catch {
      toast.error("Error al crear el producto");
    }
  };

  useEffect(() => { fetch(); }, []);

  return (
    <>
      {error && <ErrorBanner message={error} />}
      <ProductsTable products={products} isLoading={isLoading} onDelete={remove} />
      <CreateProductModal 
        isOpen={isCreateModalOpen} 
        onClose={closeCreateModal} 
        onCreate={handleCreate} 
      />
    </>
  );
}
```

---

## HTTP Client Centralizado

Reemplaza las llamadas directas a `lib/api.ts` con un cliente configurado:

```typescript
// shared/api/http-client.ts
import { useAuthStore } from "@/features/auth/store/auth.store";

const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001/api";

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = useAuthStore.getState().token;

  const response = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  if (response.status === 401) {
    useAuthStore.getState().clearSession();
    window.location.href = "/login";
    throw new Error("Sesión expirada");
  }

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: "Error de red" }));
    throw new Error(error.error ?? "Error desconocido");
  }

  return response.json();
}

export const httpClient = {
  get: <T>(path: string, options?: RequestInit) => request<T>(path, { ...options, method: "GET" }),
  post: <T>(path: string, body: unknown, options?: RequestInit) =>
    request<T>(path, { ...options, method: "POST", body: JSON.stringify(body) }),
  patch: <T>(path: string, body: unknown, options?: RequestInit) =>
    request<T>(path, { ...options, method: "PATCH", body: JSON.stringify(body) }),
  put: <T>(path: string, body: unknown, options?: RequestInit) =>
    request<T>(path, { ...options, method: "PUT", body: JSON.stringify(body) }),
  delete: <T>(path: string, options?: RequestInit) => request<T>(path, { ...options, method: "DELETE" }),
};
```

---

## Estrategia de Migración

Los stores actuales (`stores/`) se mantienen funcionando durante la transición. La migración se hace feature por feature:

1. Crear `features/auth/` → deprecar `stores/auth-store.ts`
2. Crear `features/products/` → deprecar `stores/products-store.ts`
3. Crear `features/categories/`, `features/suppliers/`, `features/employees/`
4. Una vez todas las páginas usen los nuevos features, eliminar `stores/` legacy

No eliminar los stores viejos hasta que no quede ningún `import` hacia ellos.

---

## Checklist de Esta Fase

### Auth
- [ ] Crear `features/auth/store/auth.store.ts` (solo session state)
- [ ] Crear `features/auth/services/auth.service.ts`
- [ ] Crear `features/auth/hooks/use-auth.ts`
- [ ] Migrar `components/auth/auth-provider.tsx` para usar el nuevo store
- [ ] Migrar `components/auth/session-guard.tsx`
- [ ] Eliminar llamadas duplicadas a `localStorage.setItem("token", ...)`

### Products
- [ ] Crear `features/products/services/products.service.ts`
- [ ] Crear `features/products/hooks/use-products.ts`
- [ ] Crear `features/products/store/products-ui.store.ts`
- [ ] Migrar `app/productos/page.tsx` al nuevo hook
- [ ] Eliminar toasts del store — moverlos al componente

### Shared
- [ ] Crear `shared/api/http-client.ts`
- [ ] Migrar todos los services para usar `httpClient` en lugar de `lib/api.ts` directamente

### Categories, Suppliers, Employees
- [ ] Repetir patrón `features/*` para cada módulo

### Convención de errores
- [ ] Los stores NO llaman `toast()`
- [ ] Los hooks exponen `error: string | null`
- [ ] Los componentes deciden cómo presentar el error
