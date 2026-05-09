# Fase 00 — Fundamentos y Convenciones

## Objetivo

Definir la estructura de carpetas objetivo, los contratos de las capas y los tipos compartidos antes de empezar a mover código. Esta fase no produce código de producción — produce la **base estructural** que todas las fases siguientes respetan.

---

## 1. Estructura de Carpetas Objetivo

### Backend

```
backend/src/
├── controllers/          # Nueva capa HTTP — reemplaza la lógica en routes/
│   ├── sales.controller.ts
│   ├── products.controller.ts
│   ├── auth.controller.ts
│   └── ...
│
├── use-cases/            # Lógica de negocio pura — sin Express, sin Prisma directo
│   ├── sales/
│   │   ├── create-sale.use-case.ts
│   │   ├── list-sales.use-case.ts
│   │   └── get-sale-pdf.use-case.ts
│   ├── auth/
│   │   ├── login.use-case.ts
│   │   └── register.use-case.ts
│   ├── afip/
│   │   ├── issue-invoice.use-case.ts
│   │   ├── sync-points-of-sale.use-case.ts
│   │   └── get-last-voucher.use-case.ts
│   └── products/
│       ├── create-product.use-case.ts
│       └── ...
│
├── repositories/         # Abstracción de datos — interfaz + implementación Prisma
│   ├── interfaces/
│   │   ├── sale.repository.ts        (interface ISaleRepository)
│   │   ├── product.repository.ts
│   │   └── afip-credential.repository.ts
│   └── prisma/
│       ├── sale.prisma-repository.ts (implements ISaleRepository)
│       ├── product.prisma-repository.ts
│       └── afip-credential.prisma-repository.ts
│
├── services/             # Integraciones externas — se mantienen pero con contratos claros
│   ├── afip.service.ts   (refactorizado)
│   ├── email.service.ts
│   ├── pdf.service.ts
│   ├── qr.service.ts
│   └── image.service.ts
│
├── routes/               # Solo registro de rutas — delega al controller
│   ├── sales.ts
│   └── ...
│
├── middleware/           # Sin cambios
├── types/                # Tipos de dominio compartidos
│   ├── domain/
│   │   ├── sale.types.ts
│   │   ├── invoice.types.ts
│   │   └── afip.types.ts
│   └── http/
│       ├── request.types.ts
│       └── response.types.ts
└── lib/
    └── prisma.ts         # Sin cambios
```

### Frontend

```
frontend/
├── app/                  # Sin cambios estructurales — solo páginas/layouts
│
├── features/             # Nueva: módulos de dominio agrupados por feature
│   ├── sales/
│   │   ├── hooks/
│   │   │   ├── use-sales.ts          (server state — fetching/mutations)
│   │   │   └── use-sale-detail.ts
│   │   ├── services/
│   │   │   └── sales.service.ts      (HTTP calls — reemplaza llamadas directas a api.ts)
│   │   ├── store/
│   │   │   └── sales-ui.store.ts     (SOLO UI state: filtros activos, modal abierto, etc.)
│   │   └── types/
│   │       └── sale.types.ts
│   ├── products/
│   │   ├── hooks/
│   │   ├── services/
│   │   ├── store/
│   │   └── types/
│   ├── auth/
│   │   ├── hooks/
│   │   ├── services/
│   │   └── store/
│   │       └── auth.store.ts         (refactorizado — solo token/user, sin API calls)
│   └── afip/
│       ├── hooks/
│       ├── services/
│       └── types/
│
├── shared/               # Nueva: código transversal a features
│   ├── api/
│   │   └── http-client.ts            (reemplaza lib/api.ts — cliente base con interceptores)
│   ├── hooks/
│   │   └── use-debounce.ts
│   └── types/
│       └── api-response.types.ts
│
├── components/           # Sin cambios — UI components
├── stores/               # DEPRECAR gradualmente — mover a features/*/store/
└── lib/
    └── api.ts            # Mantener temporalmente para compatibilidad
```

---

## 2. Contratos de Capas

### Backend: Repository Interface

```typescript
// repositories/interfaces/sale.repository.ts
export interface ISaleRepository {
  findById(id: string, tenantId: string): Promise<SaleDomain | null>;
  findMany(filters: SaleFilters): Promise<{ data: SaleDomain[]; total: number }>;
  create(data: CreateSaleData): Promise<SaleDomain>;
  update(id: string, tenantId: string, data: Partial<SaleDomain>): Promise<SaleDomain>;
}
```

### Backend: Use Case Contract

```typescript
// use-cases/sales/create-sale.use-case.ts
export class CreateSaleUseCase {
  constructor(
    private readonly saleRepo: ISaleRepository,
    private readonly productRepo: IProductRepository,
    private readonly afipService: IAfipService,
    private readonly pdfService: IPdfService,
    private readonly emailService: IEmailService,
  ) {}

  async execute(input: CreateSaleInput, context: TenantContext): Promise<CreateSaleOutput> {
    // Toda la lógica de negocio va aquí — sin req, sin res, sin prisma directo
  }
}
```

### Backend: Controller Contract

```typescript
// controllers/sales.controller.ts
export class SalesController {
  constructor(private readonly createSaleUseCase: CreateSaleUseCase) {}

  create = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const result = await this.createSaleUseCase.execute(req.body, {
        tenantId: req.user!.tenantId,
        userId: req.user!.id,
      });
      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  };
}
```

### Frontend: Service Contract

```typescript
// features/products/services/products.service.ts
export const productsService = {
  getAll: (params: ProductFilters) => httpClient.get<PaginatedResponse<Product>>('/products', { params }),
  getById: (id: string) => httpClient.get<Product>(`/products/${id}`),
  create: (data: CreateProductDto) => httpClient.post<Product>('/products', data),
  update: (id: string, data: UpdateProductDto) => httpClient.patch<Product>(`/products/${id}`, data),
  delete: (id: string) => httpClient.delete(`/products/${id}`),
};
```

### Frontend: Domain Hook Contract

```typescript
// features/products/hooks/use-products.ts
export function useProducts(filters: ProductFilters) {
  const [data, setData] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const fetch = useCallback(async () => {
    setIsLoading(true);
    try {
      const result = await productsService.getAll(filters);
      setData(result.data);
    } finally {
      setIsLoading(false);
    }
  }, [filters]);

  return { data, isLoading, fetch };
}
```

### Frontend: Zustand Store (solo UI state)

```typescript
// features/products/store/products-ui.store.ts
interface ProductsUIState {
  selectedProductId: string | null;
  isCreateModalOpen: boolean;
  activeFilters: ProductFilters;
}

interface ProductsUIActions {
  selectProduct: (id: string | null) => void;
  openCreateModal: () => void;
  closeCreateModal: () => void;
  setFilters: (filters: Partial<ProductFilters>) => void;
}
```

---

## 3. Regla de Oro — Separación Server State / UI State

### Problema actual
Los stores de Zustand actuales (`products-store.ts`, etc.) mezclan:
- Llamadas HTTP (`fetchProducts`, `createProduct`)
- Estado servidor (`products: Product[]`, `pagination`)
- Estado UI (`isLoading`, `error`)

Esto crea side effects difíciles de razonar, re-fetching duplicado y toast notifications acopladas al store.

### Solución

| Tipo de estado | Dónde vive | Ejemplo |
|----------------|-----------|---------|
| **Server state** (datos del backend) | Hook de dominio (`use-products.ts`) | lista de productos, paginación |
| **UI state** (qué muestra la pantalla) | Zustand store de feature | modal abierto, filtro seleccionado |
| **Session state** (auth, tenant) | Zustand store global (`auth.store.ts`) | token JWT, datos del usuario |

---

## 4. Manejo de Errores

### Backend — AppError

```typescript
// types/domain/app-error.ts
export class AppError extends Error {
  constructor(
    public readonly message: string,
    public readonly statusCode: number,
    public readonly code: string,   // 'AFIP_CAE_ERROR', 'PRODUCT_NOT_FOUND', etc.
    public readonly details?: unknown,
  ) {
    super(message);
  }
}
```

El `errorHandler.ts` existente se adapta para serializar `AppError` correctamente.

### Frontend — Error Handling en Hooks

Los hooks de dominio capturan errores y los exponen como estado, NO disparan toasts directamente.  
Los componentes deciden cómo mostrar los errores (Sonner toast, inline message, etc.).

---

## 5. Checklist de Esta Fase

- [ ] Crear la estructura de carpetas vacía (con `.gitkeep`)
- [ ] Definir `AppError` y adaptar `errorHandler.ts`
- [ ] Crear `TenantContext` type compartido
- [ ] Crear `http-client.ts` en frontend (wrapper de fetch con auth header y base URL)
- [ ] Documentar convenciones de naming en este archivo
- [ ] Review en equipo antes de arrancar Fase 01
