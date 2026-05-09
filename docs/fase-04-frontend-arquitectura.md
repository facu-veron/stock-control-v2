# Fase 04 — Frontend: Clean Architecture

## Objetivo

Organizar el frontend por **features** con separación clara entre capas: servicios HTTP, hooks de dominio, stores de UI y componentes de presentación. Eliminar la importación directa de `lib/api.ts` en componentes y páginas.

> Esta fase consolida el patrón establecido en Fase 03 para todos los módulos restantes.

---

## Diagnóstico del Estado Actual

### Problemas Generales

1. **Componentes que llaman a `lib/api.ts` directamente**: algunos componentes hacen fetch sin pasar por un hook, mezclan lógica de red con renderizado.
2. **`lib/api.ts` monolítico**: un archivo con todas las funciones de la API mezcladas. Dificulta el code splitting y el testing.
3. **Ausencia de capa de servicios**: no hay separación entre "cómo se llama al backend" y "qué hace la aplicación con esos datos".
4. **Sin manejo centralizado de errores HTTP**: cada componente o store maneja los errores de forma distinta.
5. **Mezcla entre `app/` (App Router) y `pages/` (Pages Router)**: Next.js soporta ambos pero mezclarlos genera inconsistencia.

---

## Estructura de Feature

Cada feature sigue exactamente este árbol:

```
features/
└── {feature-name}/
    ├── services/
    │   └── {feature}.service.ts     ← HTTP calls, sin estado
    ├── hooks/
    │   ├── use-{feature}.ts          ← server state (lista, paginación)
    │   └── use-{feature}-detail.ts   ← state para un item específico
    ├── store/
    │   └── {feature}-ui.store.ts     ← Zustand, solo UI state
    └── types/
        └── {feature}.types.ts        ← DTOs y tipos de dominio del feature
```

### Reglas de Dependencias

```
Componente → Hook → Service → httpClient
Componente → Store (UI state)
```

- Los componentes importan hooks y stores, **no** services ni httpClient.
- Los hooks importan services y stores, **no** httpClient directamente.
- Los services importan solo httpClient y los tipos del feature.

---

## Features a Crear

| Feature | Páginas Afectadas | Complejidad |
|---------|-------------------|-------------|
| `auth` | `/login`, `/registro`, `/recuperar-password` | Media |
| `products` | `/productos` | Media |
| `categories` | `/categorias` | Baja |
| `suppliers` | `/proveedores` | Media |
| `employees` | `/empleados` | Baja |
| `customers` | Usado en POS y facturas | Baja |
| `sales` | `/facturas`, `/pos` | Alta |
| `afip` | `/configuraciones` (tab AFIP) | Alta |
| `dashboard` | `/` | Baja |
| `settings` | `/configuraciones` | Baja |

---

## Patrón Completo: Feature `sales`

### Service

```typescript
// features/sales/services/sales.service.ts
import { httpClient } from "@/shared/api/http-client";
import type { Sale, CreateSaleDto, SaleFilters, SalePaginatedResponse } from "../types/sale.types";

export const salesService = {
  getAll: (filters?: SaleFilters) =>
    httpClient.get<SalePaginatedResponse>("/sales", { params: filters }),

  getById: (id: string) =>
    httpClient.get<Sale>(`/sales/${id}`),

  create: (data: CreateSaleDto) =>
    httpClient.post<Sale>("/sales", data),

  getPreviewHtml: (id: string) =>
    fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/sales/preview-pdf/${id}`, {
      headers: { Authorization: `Bearer ${getToken()}` },
    }).then(r => r.text()),
};
```

### Hook de lista

```typescript
// features/sales/hooks/use-sales.ts
export function useSales(initialFilters: SaleFilters = {}) {
  const [sales, setSales] = useState<Sale[]>([]);
  const [pagination, setPagination] = useState<Pagination>(defaultPagination);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async (filters?: SaleFilters) => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await salesService.getAll(filters ?? initialFilters);
      setSales(result.data);
      setPagination(result.pagination);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error cargando ventas");
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [initialFilters]);

  return { sales, pagination, isLoading, error, fetch };
}
```

### Hook de creación (POS)

```typescript
// features/sales/hooks/use-create-sale.ts
export function useCreateSale() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const create = async (data: CreateSaleDto) => {
    setIsLoading(true);
    setError(null);
    try {
      return await salesService.create(data);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Error al crear la venta";
      setError(message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  return { create, isLoading, error };
}
```

### UI Store (POS)

```typescript
// features/sales/store/pos-ui.store.ts
interface POSUIState {
  cart: CartItem[];
  selectedCustomerId: string | null;
  invoiceType: InvoiceTypeUI;
  ptoVta: number;
  isCheckoutModalOpen: boolean;
}

interface POSUIActions {
  addToCart: (product: Product, quantity: number) => void;
  removeFromCart: (productId: string) => void;
  updateQuantity: (productId: string, qty: number) => void;
  clearCart: () => void;
  setCustomer: (id: string | null) => void;
  setInvoiceType: (type: InvoiceTypeUI) => void;
  openCheckout: () => void;
  closeCheckout: () => void;
}

export const usePOSStore = create<POSUIState & POSUIActions>()((set) => ({
  cart: [],
  selectedCustomerId: null,
  invoiceType: 'TICKET',
  ptoVta: 1,
  isCheckoutModalOpen: false,
  // ...acciones
}));
```

---

## Refactorización de `lib/api.ts`

El archivo actual `lib/api.ts` se mantiene temporalmente para no romper imports existentes, pero se va vaciando gradualmente a medida que cada feature migra a su propio service.

Estrategia:
1. Los nuevos features usan `features/*/services/` con `httpClient`.
2. Los imports de `lib/api.ts` en componentes se reemplazan feature por feature.
3. Cuando `lib/api.ts` quede sin importadores, se elimina.

No refactorizar `lib/api.ts` en sí — simplemente dejarlo obsoleto.

---

## Layouts y Componentes

### Reglas para Componentes

- Los componentes de página (`app/*/page.tsx`) usan hooks y stores — **no** hacen fetch directamente.
- Los componentes de UI (`components/ui/`) son presentacionales puros — solo props, sin hooks de datos.
- Los componentes de feature (`features/*/components/`) pueden usar hooks y stores de ese feature.

### Componentes a Crear por Feature

Cuando un componente sea exclusivo de un feature, vive dentro del feature:

```
features/products/
└── components/
    ├── product-table.tsx      ← tabla con TanStack
    ├── product-form.tsx       ← form con React Hook Form + Zod
    └── product-card.tsx       ← card para vista grid
```

Los componentes compartidos entre features siguen en `components/`.

---

## Tipado Estricto

### DTOs de Request

Cada feature define sus propios DTOs en `types/`:

```typescript
// features/products/types/product.types.ts
export interface Product {
  id: string;
  name: string;
  sku: string;
  price: number;
  stock: number;
  active: boolean;
  tenantId: string;
  createdAt: string;
}

export interface CreateProductDto {
  name: string;
  sku: string;
  price: number;
  stock?: number;
  categoryId?: string;
  supplierId?: string;
}

export interface UpdateProductDto extends Partial<CreateProductDto> {}

export interface ProductFilters {
  page?: number;
  limit?: number;
  search?: string;
  categoryId?: string;
  supplierId?: string;
  active?: boolean;
}
```

---

## Checklist de Esta Fase

### Shared
- [ ] Crear `shared/api/http-client.ts` (si no se hizo en Fase 03)
- [ ] Crear `shared/types/api-response.types.ts` (PaginatedResponse, ApiError)

### Por cada feature (products, categories, suppliers, employees, customers, dashboard, settings)
- [ ] Crear `features/{feature}/services/{feature}.service.ts`
- [ ] Crear `features/{feature}/hooks/use-{feature}.ts`
- [ ] Crear `features/{feature}/store/{feature}-ui.store.ts`
- [ ] Crear `features/{feature}/types/{feature}.types.ts`
- [ ] Migrar la página de Next.js para usar los hooks del feature

### Feature `sales`
- [ ] Crear `features/sales/services/sales.service.ts`
- [ ] Crear `features/sales/hooks/use-sales.ts`
- [ ] Crear `features/sales/hooks/use-create-sale.ts`
- [ ] Crear `features/sales/store/pos-ui.store.ts`
- [ ] Migrar `/app/facturas/page.tsx`
- [ ] Migrar `/app/pos/page.tsx` (o directorio)

### Limpieza Final
- [ ] Verificar que ningún `app/*/page.tsx` importa de `lib/api.ts` directamente
- [ ] Eliminar `stores/` legacy cuando no queden imports
- [ ] Eliminar `lib/api.ts` cuando no queden imports
