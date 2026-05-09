# Fase 01 — Backend: Capas de Arquitectura Limpia

## Objetivo

Desacoplar los archivos de rutas actuales en tres capas claras: **Controller → Use Case → Repository**.  
Los archivos en `routes/` se reducen a registradores de rutas puros — sin lógica de negocio.

---

## Diagnóstico del Estado Actual

### Problema en `routes/sales.ts` (~40KB)
- Parseo de request HTTP
- Validación de negocio (tipo de factura vs condición fiscal del cliente)
- Cálculo de subtotales, IVA, totales
- Llamadas a Prisma directas mezcladas con lógica
- Llamadas a `afipService`, `pdfService`, `emailService`, `qrService`
- Manejo de errores ad-hoc

Todo esto vive en un solo archivo de ruta. **Esto es el foco principal de esta fase.**

### Problema en `routes/products.ts`, `routes/customers.ts`, etc.
- Consultas Prisma directas en el handler de la ruta
- Sin validación de dominio separada
- Repetición del patrón `try/catch` con `any` en el catch

---

## Plan de Migración por Módulo

### Orden de Migración (por riesgo/impacto)

1. **`products`** — más simple, sin integraciones externas. Sirve como módulo piloto para validar el patrón.
2. **`categories`, `suppliers`, `customers`** — misma complejidad que products.
3. **`auth`** — JWT, bcrypt, sin Prisma directo en ruta.
4. **`sales`** — el más complejo, se hace al final con el patrón ya probado.

---

## Patrón a Implementar

### Antes (estado actual — `routes/products.ts`)

```typescript
// routes/products.ts — TODO mezclado
router.post("/", authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  const { tenantId } = req.user!;
  const { name, sku, price } = req.body;
  
  // Validación de negocio dentro de la ruta
  const existing = await prisma.product.findFirst({ where: { sku, tenantId } });
  if (existing) return res.status(400).json({ error: "SKU ya existe" });
  
  // Prisma directo
  const product = await prisma.product.create({ data: { name, sku, price, tenantId } });
  res.status(201).json(product);
});
```

### Después (arquitectura limpia)

```typescript
// routes/products.ts — Solo registra rutas
router.post("/", authenticateToken, productsController.create);
router.get("/", authenticateToken, productsController.list);
router.get("/:id", authenticateToken, productsController.getById);
router.put("/:id", authenticateToken, productsController.update);
router.delete("/:id", authenticateToken, productsController.delete);
```

```typescript
// controllers/products.controller.ts — Solo HTTP
export class ProductsController {
  constructor(private readonly createProductUC: CreateProductUseCase) {}

  create = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const result = await this.createProductUC.execute(req.body, {
        tenantId: req.user!.tenantId,
        userId: req.user!.id,
      });
      res.status(201).json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  };
}
```

```typescript
// use-cases/products/create-product.use-case.ts — Solo negocio
export class CreateProductUseCase {
  constructor(private readonly productRepo: IProductRepository) {}

  async execute(input: CreateProductInput, ctx: TenantContext): Promise<Product> {
    const existing = await this.productRepo.findBySku(input.sku, ctx.tenantId);
    if (existing) throw new AppError("SKU ya existe", 400, "DUPLICATE_SKU");
    
    return this.productRepo.create({ ...input, tenantId: ctx.tenantId });
  }
}
```

```typescript
// repositories/prisma/product.prisma-repository.ts — Solo datos
export class ProductPrismaRepository implements IProductRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findBySku(sku: string, tenantId: string): Promise<Product | null> {
    return this.prisma.product.findFirst({ where: { sku, tenantId } });
  }

  async create(data: CreateProductData): Promise<Product> {
    return this.prisma.product.create({ data });
  }
}
```

---

## Implementación del Módulo `sales` (Detalle)

El archivo `routes/sales.ts` actual contiene al menos estos 4 use cases mezclados:

| Use Case | Descripción |
|----------|-------------|
| `CreateSaleUseCase` | Crea la venta, calcula totales, gestiona AFIP, PDF, email |
| `ListSalesUseCase` | Paginación, filtros de fecha, relaciones |
| `GetSalePdfUseCase` | Genera o retorna PDF de una venta existente |
| `GetSalePreviewUseCase` | Retorna HTML del template de factura |

Cada uno se extrae a `use-cases/sales/`.

### `CreateSaleUseCase` — Dependencias

```typescript
export class CreateSaleUseCase {
  constructor(
    private readonly saleRepo: ISaleRepository,
    private readonly productRepo: IProductRepository,
    private readonly customerRepo: ICustomerRepository,
    private readonly afipService: IAfipService,       // interfaz, no clase concreta
    private readonly pdfService: IPdfService,
    private readonly emailService: IEmailService,
    private readonly qrService: IQrService,
  ) {}

  async execute(input: CreateSaleInput, ctx: TenantContext): Promise<CreateSaleOutput> {
    // 1. Validar items existen y pertenecen al tenant
    // 2. Calcular totales (subtotal, IVA, grandTotal)
    // 3. Validar tipo de comprobante vs condición fiscal del cliente
    // 4. Crear Sale en DB con status DRAFT
    // 5. Llamar a AFIP para obtener CAE
    // 6. Actualizar Sale con CAE, cbteNro, status COMPLETED
    // 7. Generar PDF
    // 8. Generar QR ARCA
    // 9. Enviar email (async, no bloquea respuesta)
    // 10. Retornar Sale completa
  }
}
```

---

## Inyección de Dependencias

Sin un IoC container (por simplicidad), se usa una **factory function** por módulo:

```typescript
// use-cases/sales/_factory.ts
export function makeSalesController(): SalesController {
  const saleRepo = new SalePrismaRepository(prisma);
  const productRepo = new ProductPrismaRepository(prisma);
  const customerRepo = new CustomerPrismaRepository(prisma);
  
  const createSaleUC = new CreateSaleUseCase(
    saleRepo, productRepo, customerRepo,
    afipService, pdfService, emailService, qrService
  );
  const listSalesUC = new ListSalesUseCase(saleRepo);
  const getSalePdfUC = new GetSalePdfUseCase(saleRepo, pdfService, qrService);

  return new SalesController(createSaleUC, listSalesUC, getSalePdfUC);
}
```

```typescript
// routes/sales.ts — usa la factory
const salesController = makeSalesController();
router.post("/", authenticateToken, salesController.create);
router.get("/", authenticateToken, salesController.list);
router.get("/:id/pdf", authenticateToken, salesController.getPdf);
```

---

## Interfaces de Servicios Externos

Los servicios externos (AFIP, PDF, Email) se definen como interfaces para que los use cases no dependan de la implementación:

```typescript
// types/domain/services.interfaces.ts
export interface IAfipService {
  issueInvoice(data: AfipInvoiceData, tenantId: string): Promise<AfipInvoiceResponse>;
  getLastVoucher(ptoVta: number, cbteTipo: number, tenantId: string): Promise<number>;
  syncPointsOfSale(tenantId: string): Promise<AfipPOS[]>;
}

export interface IPdfService {
  generateInvoicePdf(data: InvoicePdfData): Promise<Buffer>;
  buildInvoiceHTML(data: InvoicePdfData, qrBase64: string | null): string;
}

export interface IEmailService {
  sendInvoice(to: string, pdfBuffer: Buffer, saleData: SaleSummary): Promise<void>;
}

export interface IQrService {
  generateARCAQR(data: ARCAQRData): Promise<{ qrDataURL: string }>;
}
```

---

## Validación de Input

Las validaciones HTTP (formato, campos requeridos) se mantienen con `express-validator` en las rutas o controllers.  
Las validaciones de negocio (SKU duplicado, tipo de factura inválido para el cliente) van en el use case.

No mezclar: express-validator no debe conocer reglas de negocio, y los use cases no deben conocer Express.

---

## Manejo de Errores — Centralizado

El `errorHandler.ts` existente se extiende para manejar `AppError`:

```typescript
// middleware/errorHandler.ts
export default function errorHandler(err: Error, req: Request, res: Response, next: NextFunction) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      success: false,
      error: err.message,
      code: err.code,
      details: err.details,
      requestId: req.id,
    });
  }
  
  // Prisma errors conocidos
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      return res.status(409).json({ success: false, error: 'Registro duplicado', code: 'DUPLICATE' });
    }
  }
  
  // Error genérico (500)
  console.error(`[${req.id}]`, err);
  res.status(500).json({ success: false, error: 'Error interno del servidor', requestId: req.id });
}
```

---

## Checklist de Esta Fase

### Módulo Piloto: `products`
- [ ] Crear `repositories/interfaces/product.repository.ts`
- [ ] Crear `repositories/prisma/product.prisma-repository.ts`
- [ ] Crear `use-cases/products/create-product.use-case.ts`
- [ ] Crear `use-cases/products/list-products.use-case.ts`
- [ ] Crear `use-cases/products/update-product.use-case.ts`
- [ ] Crear `use-cases/products/delete-product.use-case.ts`
- [ ] Crear `controllers/products.controller.ts`
- [ ] Crear `use-cases/products/_factory.ts`
- [ ] Refactorizar `routes/products.ts` para usar controller
- [ ] Verificar que todos los endpoints existentes siguen funcionando

### Módulos Simples: `categories`, `suppliers`, `customers`
- [ ] Repetir el patrón del módulo piloto para cada uno

### Módulo `auth`
- [ ] Crear `use-cases/auth/login.use-case.ts`
- [ ] Crear `use-cases/auth/register.use-case.ts`
- [ ] Refactorizar `routes/auth.ts`

### Módulo `sales`
- [ ] Crear `repositories/interfaces/sale.repository.ts`
- [ ] Crear `use-cases/sales/create-sale.use-case.ts` (extraer de routes/sales.ts)
- [ ] Crear `use-cases/sales/list-sales.use-case.ts`
- [ ] Crear `use-cases/sales/get-sale-pdf.use-case.ts`
- [ ] Definir interfaces `IAfipService`, `IPdfService`, `IEmailService`, `IQrService`
- [ ] Adaptar implementaciones concretas a las interfaces
- [ ] Crear `controllers/sales.controller.ts`
- [ ] Refactorizar `routes/sales.ts` para usar controller

### Transversal
- [ ] Implementar `AppError` 
- [ ] Actualizar `errorHandler.ts` para manejar `AppError` y errores Prisma
- [ ] Eliminar todos los `any` explícitos en código nuevo
