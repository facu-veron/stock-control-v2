# Fase 05 — Frontend: AFIP / ARCA UI

## Objetivo

Construir el flujo de facturación electrónica en el cliente con separación de responsabilidades clara: validaciones del lado del cliente antes de llamar al backend, manejo elegante de errores AFIP, y una experiencia de usuario clara en el POS y en el historial de comprobantes.

> Esta fase depende de Fase 03 y 04. El patrón de features debe estar establecido.

---

## Diagnóstico del Estado Actual

### Problemas Identificados en el Frontend de Facturación

1. **Validaciones AFIP solo en el backend**: el cliente no valida la combinación tipo comprobante + condición fiscal antes de enviar. Esto genera un round-trip innecesario al servidor para un error predecible.
2. **Sin feedback visual del estado AFIP**: no hay distinción clara en la UI entre una venta en estado `DRAFT`, `COMPLETED`, `AFIP_ERROR`.
3. **Flujo del POS no guía al usuario**: el POS no indica qué tipo de comprobante es válido para el cliente seleccionado.
4. **Sin manejo de ventas con `AFIP_ERROR`**: si una venta falla en AFIP, el usuario no tiene forma de reintentar desde la UI.
5. **Configuración de AFIP en Settings**: la configuración de credenciales, POS y modo (homologación/producción) no tiene un flujo guiado.

---

## Feature `afip`

```
features/afip/
├── services/
│   └── afip.service.ts
├── hooks/
│   ├── use-afip-config.ts       ← credenciales, POS configurados
│   └── use-afip-pos.ts          ← puntos de venta
├── store/
│   └── afip-ui.store.ts
├── types/
│   └── afip.types.ts
└── utils/
    └── invoice-validation.ts    ← validaciones del lado del cliente
```

---

## Validaciones del Lado del Cliente

Replicar en el frontend la lógica de `validateInvoiceTypeForCustomer` de `backend/src/types/afip-types.ts`:

```typescript
// features/afip/utils/invoice-validation.ts
import type { InvoiceTypeUI, TaxConditionUI } from "../types/afip.types";

const VALID_COMBINATIONS: Record<TaxConditionUI, InvoiceTypeUI[]> = {
  RESPONSABLE_INSCRIPTO: ["FACTURA_A"],
  MONOTRIBUTO:           ["FACTURA_C", "FACTURA_B"],
  EXENTO:                ["FACTURA_B", "FACTURA_C"],
  CONSUMIDOR_FINAL:      ["FACTURA_B", "TICKET"],
};

export function getValidInvoiceTypes(taxCondition: TaxConditionUI | null): InvoiceTypeUI[] {
  if (!taxCondition) return ["TICKET"];
  return VALID_COMBINATIONS[taxCondition] ?? ["TICKET"];
}

export function isValidInvoiceCombination(
  invoiceType: InvoiceTypeUI,
  taxCondition: TaxConditionUI | null,
): boolean {
  return getValidInvoiceTypes(taxCondition).includes(invoiceType);
}
```

### Uso en el POS

```typescript
// En el componente de POS, al seleccionar cliente:
const { selectedCustomer, setInvoiceType } = usePOSStore();

useEffect(() => {
  if (selectedCustomer) {
    const validTypes = getValidInvoiceTypes(selectedCustomer.taxCondition);
    // Auto-seleccionar el primer tipo válido
    setInvoiceType(validTypes[0]);
  }
}, [selectedCustomer]);
```

---

## Flujo del POS — Mejoras

### Estado Visual del Checkout

El modal de checkout debe mostrar claramente qué comprobante se va a emitir:

```
┌─────────────────────────────────────┐
│  Confirmar Venta                    │
│                                     │
│  Cliente: Juan García               │
│  Condición: Responsable Inscripto   │
│                                     │
│  Comprobante: ● Factura A  ○ Ticket │
│  (solo opciones válidas)            │
│                                     │
│  Punto de Venta: 0001               │
│                                     │
│  Subtotal:    $1.000,00             │
│  IVA 21%:       $210,00            │
│  Total:       $1.210,00            │
│                                     │
│  [Cancelar]           [Confirmar]   │
└─────────────────────────────────────┘
```

### Hook del POS

```typescript
// features/sales/hooks/use-pos.ts
export function usePOS() {
  const cartState = usePOSStore();
  const { create, isLoading, error } = useCreateSale();
  
  const checkout = async () => {
    if (!cartState.selectedCustomerId && cartState.invoiceType !== 'TICKET') {
      throw new Error("Se requiere cliente para este tipo de comprobante");
    }
    
    const saleData = buildSaleDto(cartState);  // helper que arma el DTO
    const sale = await create(saleData);
    
    cartState.clearCart();
    return sale;
  };

  const grandTotal = cartState.cart.reduce((sum, item) => sum + item.lineTotal, 0);
  const isCartEmpty = cartState.cart.length === 0;

  return { ...cartState, checkout, grandTotal, isCartEmpty, isLoading, error };
}
```

---

## Manejo de Errores AFIP en la UI

### Badge de Estado en Lista de Facturas

```typescript
// features/sales/components/sale-status-badge.tsx
const STATUS_CONFIG = {
  COMPLETED:   { label: "Emitida",    color: "green",  icon: CheckCircle },
  DRAFT:       { label: "Borrador",   color: "gray",   icon: Clock },
  AFIP_ERROR:  { label: "Error AFIP", color: "red",    icon: AlertTriangle },
  CANCELLED:   { label: "Anulada",    color: "orange", icon: XCircle },
} as const;

export function SaleStatusBadge({ status }: { status: SaleStatus }) {
  const config = STATUS_CONFIG[status] ?? STATUS_CONFIG.DRAFT;
  return <Badge variant={config.color}>{config.label}</Badge>;
}
```

### Pantalla de Detalle — Venta con Error AFIP

```
┌────────────────────────────────────────┐
│  Factura #00001-00000023               │
│                                         │
│  ⚠️  Error al emitir el comprobante     │
│                                         │
│  El servicio de AFIP rechazó esta       │
│  venta con el siguiente error:          │
│                                         │
│  "El número de CUIT ingresado no        │
│   corresponde al receptor declarado"   │
│                                         │
│  La venta fue registrada correctamente  │
│  en el sistema. Puede:                  │
│                                         │
│  [Reintentar emisión AFIP]              │
│  [Descargar como Ticket (sin AFIP)]     │
└────────────────────────────────────────┘
```

El botón "Reintentar" llama a un endpoint `POST /api/sales/:id/retry-afip` (a implementar en backend).

---

## Pantalla de Configuración AFIP

### Hook

```typescript
// features/afip/hooks/use-afip-config.ts
export function useAfipConfig() {
  const [config, setConfig] = useState<AfipConfig | null>(null);
  const [pos, setPOS] = useState<AfipPOS[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  
  const loadConfig = async () => {
    setIsLoading(true);
    try {
      const [configData, posData] = await Promise.all([
        afipService.getCredentials(),
        afipService.getPointsOfSale(),
      ]);
      setConfig(configData);
      setPOS(posData);
    } finally {
      setIsLoading(false);
    }
  };

  const uploadCredentials = async (cert: File, key: File) => {
    const formData = new FormData();
    formData.append("cert", cert);
    formData.append("key", key);
    await afipService.uploadCredentials(formData);
    await loadConfig();  // refetch
  };

  const syncPOS = async () => {
    await afipService.syncPointsOfSale();
    const updated = await afipService.getPointsOfSale();
    setPOS(updated);
  };

  return { config, pos, isLoading, loadConfig, uploadCredentials, syncPOS };
}
```

### UX de la Pantalla de Configuración

```
Configuración AFIP
│
├── Estado de Credenciales
│   ├── ✅ Certificado cargado (vence: 2026-08-15)
│   ├── ✅ Clave privada cargada
│   └── Modo: ⚪ Homologación  ● Producción
│
├── Puntos de Venta
│   ├── 0001 — Caja Principal  (activo)
│   └── [Sincronizar con AFIP]
│
└── Probar Conexión
    └── [Verificar credenciales] → muestra CUIT autorizado y estado del WS
```

---

## Tipos Compartidos Frontend/Backend

Los tipos de AFIP definidos en `backend/src/types/afip-types.ts` se replican en el frontend con los mismos valores:

```typescript
// features/afip/types/afip.types.ts
export type InvoiceTypeUI = "FACTURA_A" | "FACTURA_B" | "FACTURA_C" | "TICKET";
export type TaxConditionUI = "RESPONSABLE_INSCRIPTO" | "MONOTRIBUTO" | "EXENTO" | "CONSUMIDOR_FINAL";
export type DocumentTypeUI = "DNI" | "CUIT" | "PASAPORTE" | "LE" | "LC";

export const INVOICE_TYPE_LABELS: Record<InvoiceTypeUI, string> = {
  FACTURA_A: "Factura A",
  FACTURA_B: "Factura B",
  FACTURA_C: "Factura C",
  TICKET: "Ticket",
};

export const TAX_CONDITION_LABELS: Record<TaxConditionUI, string> = {
  RESPONSABLE_INSCRIPTO: "Responsable Inscripto",
  MONOTRIBUTO: "Monotributista",
  EXENTO: "Exento",
  CONSUMIDOR_FINAL: "Consumidor Final",
};
```

> Nota: En el futuro, estos tipos podrían compartirse mediante un paquete `shared/` en el monorepo, evitando la duplicación. Por ahora se replican manualmente para no agregar complejidad de build.

---

## Checklist de Esta Fase

### Feature `afip`
- [ ] Crear `features/afip/services/afip.service.ts`
- [ ] Crear `features/afip/hooks/use-afip-config.ts`
- [ ] Crear `features/afip/hooks/use-afip-pos.ts`
- [ ] Crear `features/afip/types/afip.types.ts`
- [ ] Crear `features/afip/utils/invoice-validation.ts`

### POS
- [ ] Integrar `getValidInvoiceTypes()` en el selector de tipo de comprobante
- [ ] Auto-seleccionar tipo de comprobante al elegir cliente
- [ ] Mostrar desglose de IVA en el checkout modal
- [ ] Mostrar estado de la operación AFIP post-checkout (cargando, CAE obtenido, error)

### Facturas
- [ ] Agregar `SaleStatusBadge` en la lista de facturas
- [ ] Pantalla de detalle con info de CAE cuando está disponible
- [ ] Pantalla de detalle con mensaje de error y opción de reintento cuando `status === 'AFIP_ERROR'`

### Configuración
- [ ] Migrar pantalla de configuración AFIP para usar `useAfipConfig()`
- [ ] Indicador visual del vencimiento del certificado
- [ ] Botón de prueba de conexión con AFIP

### Backend (complementario)
- [ ] Implementar `POST /api/sales/:id/retry-afip` para reintentar emisión
