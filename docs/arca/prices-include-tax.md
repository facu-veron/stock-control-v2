# pricesIncludeTax — Lógica de negocio y compatibilidad AFIP

## Contexto

El campo `pricesIncludeTax` de `TenantSettings` controla cómo interpreta el sistema
el precio cargado en cada producto al momento de crear una venta.

| Valor | Significado |
|---|---|
| `false` (default) | El precio del producto es **neto** (sin IVA). El sistema suma el impuesto por encima al calcular el total. |
| `true` | El precio ya **incluye IVA**. El sistema lo desglosa internamente para separar base imponible e impuesto. |

**Ejemplo con IVA 21%:**

| Precio cargado | `pricesIncludeTax` | Base neta | IVA | Total cliente |
|---|---|---|---|---|
| $100 | `false` | $100 | $21 | **$121** |
| $121 | `true` | $100 | $21 | **$121** |

El cliente siempre paga lo mismo. La diferencia es cómo se ingresa el precio en el catálogo.

---

## Implementación en la lógica de ventas

**Archivo:** `stockcontrol-api/src/modules/sales/use-cases/create-sale.use-case.ts`

Al crear una venta, el use case consulta la configuración del tenant y ajusta el cálculo
de cada línea:

```typescript
// Paso 3 — Leer configuración
const settings = await prisma.tenantSettings.findUnique({
  where: { tenantId },
  select: { pricesIncludeTax: true },
});
const pricesIncludeTax = settings?.pricesIncludeTax ?? false;

// Paso 4 — Cálculo por línea
const netUnitPrice = pricesIncludeTax
  ? unitPrice / (1 + ivaRate / 100)   // extrae neto del bruto
  : unitPrice;                         // precio ya es neto

const lineTotal = netUnitPrice * item.quantity * discountFactor;
const lineTax   = lineTotal * (ivaRate / 100);
```

**Invariante:** `lineTotal` es **siempre el neto** (base imponible), independientemente
del valor de `pricesIncludeTax`. Los totales de la venta quedan así:

| Campo | Valor | Descripción |
|---|---|---|
| `subtotal` | Σ `lineTotal` | Suma de bases netas |
| `taxTotal` | Σ `lineTax` | Suma de IVA por línea |
| `grandTotal` | `subtotal + taxTotal` | Lo que paga el cliente (= precio bruto original si `true`) |

---

## Por qué AFIP no necesita cambios

El servicio de facturación electrónica (`issue-invoice.use-case.ts`) toma los datos
directamente de los campos ya calculados de la venta:

| Campo AFIP (WSFE) | Fuente en la venta | Correcto porque... |
|---|---|---|
| `ImpNeto` | `sale.subtotal` | = Σ `lineTotal` (siempre neto) ✓ |
| `ImpIVA` | `sale.taxTotal` | = Σ `lineTax` (IVA sobre neto) ✓ |
| `ImpTotal` | `sale.grandTotal` | = bruto, lo que el cliente paga ✓ |
| `AlicIva[].BaseImp` | `item.lineTotal` | = base neta por alícuota ✓ |
| `AlicIva[].Importe` | `lineTotal × rate/100` | = IVA sobre base neta ✓ |

La función `groupIvaAliquots` agrupa los ítems por alícuota usando `item.lineTotal`
como base, que ya es neto en todos los casos. No requiere conocer `pricesIncludeTax`.

---

## Flujo completo — ejemplo Factura A, `pricesIncludeTax=true`

```
Producto: $121 (precio con IVA incluido), IVA 21%, qty 2

netUnitPrice = 121 / 1.21     = $100.00
lineTotal    = 100 × 2        = $200.00   ← BaseImp para AFIP
lineTax      = 200 × 0.21     = $42.00

subtotal   = $200.00  →  ImpNeto  = $200.00
taxTotal   =  $42.00  →  ImpIVA   =  $42.00
grandTotal = $242.00  →  ImpTotal = $242.00  ✓

AlicIva (id=5, 21%):
  BaseImp = $200.00
  Importe =  $42.00
```

El total enviado a ARCA es $242, que es exactamente `2 × $121` (el precio bruto × cantidad).

---

## Consideraciones para el frontend

El campo `unitPrice` almacenado en `SaleItem` es el precio **tal como fue ingresado**
(bruto si `pricesIncludeTax=true`), mientras que `lineTotal` es el neto (base AFIP).

Para mostrar el total visible de una línea en la UI:
- Si `pricesIncludeTax=true`: usar `unitPrice × qty × (1 - discount/100)` (= precio bruto × qty)
- Si `pricesIncludeTax=false`: usar `lineTotal + lineTotal × ivaRate/100` (= neto + IVA)

O de forma unificada, siempre mostrar `grandTotal` a nivel venta como "lo que paga el cliente".
