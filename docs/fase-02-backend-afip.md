# Fase 02 — Backend: AFIP / ARCA

## Objetivo

Extraer toda la lógica de facturación electrónica del archivo `routes/sales.ts` hacia use cases propios, definir una interfaz clara para `AfipService`, y asegurar que el flujo de emisión de comprobantes sea testeable y robusto.

> Esta fase depende de Fase 01. El patrón de capas debe estar establecido antes.

---

## Diagnóstico del Estado Actual

### Problemas en `routes/sales.ts`

1. **Acoplamiento total**: la lógica de AFIP está mezclada con la creación de la venta en el mismo handler HTTP.
2. **Sin reintentos**: si AFIP falla, la venta queda en estado inconsistente sin mecanismo de recuperación.
3. **Validación AFIP dispersa**: `validateInvoiceTypeForCustomer` y `validateDocumentTypeForTaxCondition` se llaman directamente en la ruta, no en una capa de dominio.
4. **Sin separación producción/homologación a nivel use case**: el modo (`HOMOLOGACION`/`PRODUCCION`) se resuelve dentro de `AfipService` pero no está explícito en el contrato.

### Problema en `services/afip.service.ts`

- `AfipService` mantiene instancias de `Afip` en un `Map<string, Afip>` en memoria. Si el proceso se reinicia, las instancias se recrean — OK para credenciales, pero las cache de tokens no se invalidan correctamente.
- El servicio actual mezcla la inicialización de la instancia con la emisión de comprobantes.

---

## Arquitectura Objetivo

```
CreateSaleUseCase
      │
      ▼
IAfipService.issueInvoice()         ← interfaz clara, inyectada
      │
      ▼
AfipServiceImpl                     ← implementación concreta (afip.ts library)
      │
  ┌───┴───┐
  ▼       ▼
afip.ts  AfipCredentialRepository   ← separa gestión de credenciales
```

---

## Use Cases de AFIP

### 1. `IssueInvoiceUseCase`

Encapsula el ciclo completo de emisión:

```typescript
// use-cases/afip/issue-invoice.use-case.ts
export interface IssueInvoiceInput {
  tenantId: string;
  ptoVta: number;
  cbteTipo: AfipInvoiceType;
  customer: {
    documentType: AfipDocumentType;
    documentNumber: string;
    taxCondition: TaxConditionUI;
  };
  items: Array<{
    description: string;
    quantity: number;
    unitPrice: number;
    ivaRate: number;
  }>;
  totals: {
    impNeto: number;
    impIVA: number;
    impTotal: number;
  };
}

export interface IssueInvoiceOutput {
  cae: string;
  caeVto: Date;
  cbteNro: number;
  cbteTipo: number;
}

export class IssueInvoiceUseCase {
  constructor(
    private readonly afipService: IAfipService,
    private readonly credentialRepo: IAfipCredentialRepository,
  ) {}

  async execute(input: IssueInvoiceInput): Promise<IssueInvoiceOutput> {
    // 1. Validar que existen credenciales para el tenant
    const credential = await this.credentialRepo.findByTenantId(input.tenantId);
    if (!credential) throw new AppError("Credenciales AFIP no configuradas", 400, "AFIP_NO_CREDENTIALS");

    // 2. Validar combinación comprobante + condición fiscal
    this.validateInvoiceType(input.cbteTipo, input.customer.taxCondition);

    // 3. Emitir comprobante
    const result = await this.afipService.issueInvoice(input, input.tenantId);

    return {
      cae: result.cae,
      caeVto: new Date(result.caeFchVto),
      cbteNro: result.cbteNumero,
      cbteTipo: input.cbteTipo,
    };
  }

  private validateInvoiceType(cbteTipo: AfipInvoiceType, taxCondition: TaxConditionUI): void {
    const valid = validateInvoiceTypeForCustomer(cbteTipo, taxCondition);
    if (!valid) {
      throw new AppError(
        `El tipo de comprobante ${cbteTipo} no es válido para la condición fiscal ${taxCondition}`,
        400,
        "AFIP_INVALID_INVOICE_TYPE",
      );
    }
  }
}
```

### 2. `SyncPointsOfSaleUseCase`

```typescript
// use-cases/afip/sync-points-of-sale.use-case.ts
export class SyncPointsOfSaleUseCase {
  constructor(
    private readonly afipService: IAfipService,
    private readonly posRepo: IAfipPosRepository,
  ) {}

  async execute(tenantId: string): Promise<AfipPOS[]> {
    const remotePOS = await this.afipService.getPointsOfSale(tenantId);
    await this.posRepo.upsertMany(remotePOS, tenantId);
    return remotePOS;
  }
}
```

### 3. `GetLastVoucherUseCase`

```typescript
// use-cases/afip/get-last-voucher.use-case.ts
export class GetLastVoucherUseCase {
  constructor(private readonly afipService: IAfipService) {}

  async execute(input: { tenantId: string; ptoVta: number; cbteTipo: number }): Promise<number> {
    return this.afipService.getLastVoucher(input.ptoVta, input.cbteTipo, input.tenantId);
  }
}
```

---

## Refactorización de `AfipService`

### Interfaz

```typescript
// types/domain/services.interfaces.ts
export interface IAfipService {
  issueInvoice(data: AfipInvoiceData, tenantId: string): Promise<AfipInvoiceResponse>;
  getLastVoucher(ptoVta: number, cbteTipo: number, tenantId: string): Promise<number>;
  getPointsOfSale(tenantId: string): Promise<AfipPOS[]>;
  queryVoucher(params: QueryVoucherParams, tenantId: string): Promise<AfipVoucherDetail>;
}
```

### Implementación Refactorizada

Separar la gestión del ciclo de vida de las instancias `Afip` en un componente dedicado:

```typescript
// services/afip-instance.manager.ts
export class AfipInstanceManager {
  private instances: Map<string, Afip> = new Map();

  async getInstance(tenantId: string): Promise<Afip> {
    if (this.instances.has(tenantId)) {
      return this.instances.get(tenantId)!;
    }
    const instance = await this.buildInstance(tenantId);
    this.instances.set(tenantId, instance);
    return instance;
  }

  invalidate(tenantId: string): void {
    this.instances.delete(tenantId);
  }

  private async buildInstance(tenantId: string): Promise<Afip> {
    const credential = await prisma.afipCredential.findUnique({
      where: { tenantId },
      include: { tenant: true },
    });
    if (!credential) throw new AppError("Credenciales AFIP no configuradas", 400, "AFIP_NO_CREDENTIALS");
    
    // ...construcción de la instancia (lógica actual de AfipService.getAfipInstance)
  }
}
```

El `AfipService` queda delgado: solo llama a `instanceManager.getInstance(tenantId)` y delega.

---

## Flujo de `CreateSaleUseCase` con AFIP

El use case principal de ventas delega la parte AFIP al `IssueInvoiceUseCase`:

```typescript
export class CreateSaleUseCase {
  async execute(input: CreateSaleInput, ctx: TenantContext): Promise<CreateSaleOutput> {
    // 1. Validar productos y calcular totales
    const { items, totals } = await this.calculateTotals(input, ctx.tenantId);

    // 2. Crear la venta en estado DRAFT (para que el ID exista antes del AFIP call)
    const sale = await this.saleRepo.create({ ...input, items, totals, status: 'DRAFT', tenantId: ctx.tenantId });

    // 3. Emitir comprobante AFIP (si aplica — puede ser TICKET sin AFIP)
    let afipResult: IssueInvoiceOutput | null = null;
    if (input.invoiceType !== 'TICKET') {
      try {
        afipResult = await this.issueInvoiceUC.execute({
          tenantId: ctx.tenantId,
          ptoVta: input.ptoVta,
          cbteTipo: input.cbteTipo,
          customer: input.customer,
          items: items,
          totals,
        });
      } catch (afipError) {
        // Guardar el error en la venta — no perder la venta por un error AFIP
        await this.saleRepo.update(sale.id, ctx.tenantId, {
          status: 'AFIP_ERROR',
          afipError: afipError instanceof Error ? afipError.message : String(afipError),
        });
        throw afipError; // Relanzar para que el controller retorne 422
      }
    }

    // 4. Actualizar venta con datos AFIP
    const completedSale = await this.saleRepo.update(sale.id, ctx.tenantId, {
      status: 'COMPLETED',
      cae: afipResult?.cae,
      caeVto: afipResult?.caeVto,
      cbteNro: afipResult?.cbteNro,
      cbteTipo: afipResult?.cbteTipo,
    });

    // 5. PDF y email de forma asíncrona (no bloquea la respuesta)
    this.sendInvoiceAsync(completedSale, ctx).catch(err =>
      console.error(`[${ctx.tenantId}] Error enviando factura:`, err)
    );

    return completedSale;
  }
}
```

---

## Manejo de Errores AFIP

### Código de errores conocidos

```typescript
// types/domain/afip.types.ts
export const AFIP_ERROR_CODES = {
  NO_CREDENTIALS: 'AFIP_NO_CREDENTIALS',
  TOKEN_EXPIRED: 'AFIP_TOKEN_EXPIRED',
  INVALID_INVOICE_TYPE: 'AFIP_INVALID_INVOICE_TYPE',
  CAE_REJECTED: 'AFIP_CAE_REJECTED',
  SERVICE_DOWN: 'AFIP_SERVICE_DOWN',
  CERT_EXPIRED: 'AFIP_CERT_EXPIRED',
} as const;
```

### Respuesta HTTP cuando AFIP falla

```json
{
  "success": false,
  "error": "AFIP rechazó el comprobante",
  "code": "AFIP_CAE_REJECTED",
  "details": {
    "saleId": "abc123",
    "afipObservations": [...],
    "afipErrors": [...]
  }
}
```

La venta queda en `status: 'AFIP_ERROR'` y puede reintentarse desde el front.

---

## OpenSSL — Documentar la Configuración

El fix de `SECLEVEL=1` debe estar documentado en el código con un comentario explicando el porqué:

```typescript
// server.ts
// IMPORTANTE: AFIP usa DH keys de 1024 bits, obsoletas en OpenSSL 3.
// El SECLEVEL=1 baja el nivel mínimo de seguridad para permitir estas conexiones.
// Ver: backend/openssl.cnf y SECURITY-DEPLOY.md
process.env.OPENSSL_CONF = process.env.OPENSSL_CONF || '/app/openssl-afip.cnf';
```

---

## Checklist de Esta Fase

### Interfaces
- [ ] Definir `IAfipService` en `types/domain/services.interfaces.ts`
- [ ] Definir `IAfipCredentialRepository`
- [ ] Definir `IAfipPosRepository`

### Use Cases
- [ ] Crear `use-cases/afip/issue-invoice.use-case.ts`
- [ ] Crear `use-cases/afip/sync-points-of-sale.use-case.ts`
- [ ] Crear `use-cases/afip/get-last-voucher.use-case.ts`
- [ ] Crear `use-cases/afip/query-voucher.use-case.ts`

### Refactorización de Servicios
- [ ] Crear `services/afip-instance.manager.ts`
- [ ] Refactorizar `services/afip.service.ts` para implementar `IAfipService`
- [ ] Verificar que `AfipInstanceManager.invalidate()` se llama cuando se actualizan credenciales

### Integración en `CreateSaleUseCase`
- [ ] Integrar `IssueInvoiceUseCase` dentro de `CreateSaleUseCase`
- [ ] Implementar el patrón DRAFT → AFIP → COMPLETED
- [ ] Asegurar que el PDF/email es asíncrono y no bloquea la respuesta
- [ ] Agregar campo `afipError` al update del repositorio

### Tests
- [ ] Unit test de `IssueInvoiceUseCase` con mock de `IAfipService`
- [ ] Unit test de validación tipo comprobante vs condición fiscal
- [ ] Unit test de `CreateSaleUseCase` para el flujo AFIP_ERROR
