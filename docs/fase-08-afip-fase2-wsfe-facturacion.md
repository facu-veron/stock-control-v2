# Fase 08 — AFIP/ARCA: Cliente WSFEv1 + Facturación Electrónica

## Estado: Completado

---

## Contexto

Segunda fase de la integración con ARCA. Sobre la infraestructura de autenticación (Fase 07), se construye el cliente WSFEv1 para emitir facturas electrónicas y se crean los casos de uso principales: emisión de comprobantes con CAE y sincronización de puntos de venta.

---

## Arquitectura actualizada del módulo

```
modules/afip/
├── domain/
│   ├── afip.types.ts              — tipos, constantes, interfaces AFIP
│   └── invoice-validator.ts       — reglas de negocio
├── infrastructure/
│   ├── certificate.helper.ts      — PEM, TRA, CMS (Fase 07)
│   ├── wsaa.client.ts             — cliente SOAP WSAA (Fase 07)
│   └── wsfe.client.ts             — ★ cliente SOAP WSFEv1 (Fase 08)
├── use-cases/
│   ├── authenticate.use-case.ts   — obtener/renovar token (Fase 07)
│   ├── issue-invoice.use-case.ts  — ★ emitir factura electrónica (Fase 08)
│   └── sync-points-of-sale.use-case.ts — ★ sincronizar puntos de venta (Fase 08)
├── afip.repository.ts             — acceso a DB
├── afip.controller.ts             — endpoints HTTP (actualizado)
└── afip.routes.ts                 — rutas Express (actualizado)
```

---

## Tareas completadas

### Infrastructure
- [x] `wsfe.client.ts` — Cliente WSFEv1 completo con 5 operaciones:
  - `solicitarCAE()` — FECAESolicitar (emitir comprobante)
  - `getUltimoComprobante()` — FECompUltimoAutorizado (próximo número)
  - `getPuntosVenta()` — FEParamGetPtosVenta
  - `getTiposCbte()` — FEParamGetTiposCbte
  - `consultarComprobante()` — FECompConsultar
  - Manejo de respuestas SOAP (objeto vs array), verificación de errores AFIP

### Use Cases
- [x] `issue-invoice.use-case.ts` — Flujo completo de emisión:
  1. Carga venta con items y cliente
  2. Verifica si requiere AFIP (Ticket → skip)
  3. Verifica que no tenga CAE previo (idempotencia)
  4. Obtiene token WSAA (con cache)
  5. Obtiene CUIT/entorno del tenant
  6. Consulta último comprobante autorizado → calcula siguiente número
  7. Construye FECAERequest con alícuotas IVA agrupadas
  8. Envía a ARCA y procesa respuesta (aprobado/rechazado)
  9. Actualiza la venta con CAE, cbteNro, afipStatus
  
- [x] `sync-points-of-sale.use-case.ts` — Sincroniza puntos de venta desde ARCA a la DB local

### HTTP Layer (actualizados)
- [x] `POST /api/afip/invoice` — Emitir factura electrónica para una venta
- [x] `POST /api/afip/sync-points-of-sale` — Sincronizar puntos de venta (ADMIN)

---

## Endpoints (acumulativo Fase 07 + 08)

| Método | Ruta | Auth | Descripción |
|--------|------|------|-------------|
| GET | `/api/afip/status` | User | Estado general AFIP del tenant |
| GET | `/api/afip/credentials` | Admin | Ver si hay credenciales configuradas |
| POST | `/api/afip/credentials` | Admin | Subir certificado + clave PEM |
| DELETE | `/api/afip/credentials` | Admin | Eliminar credenciales |
| POST | `/api/afip/test-auth` | Admin | Probar autenticación WSAA |
| GET | `/api/afip/points-of-sale` | User | Listar puntos de venta |
| **POST** | **`/api/afip/invoice`** | **User** | **Emitir factura electrónica** |
| **POST** | **`/api/afip/sync-points-of-sale`** | **Admin** | **Sincronizar puntos de venta desde ARCA** |

---

## Decisiones técnicas

| Decisión | Motivo |
|----------|--------|
| IVA agrupado por alícuota | AFIP requiere cada alícuota una sola vez con BaseImp e Importe sumados |
| SOAP array handling | `soap` puede devolver objeto o array si hay 1 o N elementos; se normaliza siempre a array |
| Concepto = 1 (Productos) | POS vende productos físicos; para servicios se agregaría FchServDesde/Hasta |
| Ticket no va a AFIP | cbteTipo=0 → se marca como "TICKET" sin llamar a WSFEv1 |
| Error guardado en Sale | Si AFIP rechaza o falla, el error queda en `afipError` para diagnóstico |
| CUIT del tenant como number | WSFEv1 requiere CUIT numérico; se parsea del string guardado en Prisma |

---

## Flujo de emisión (diagrama)

```
POST /api/afip/invoice { saleId }
         │
         ▼
   ┌─ issueInvoice ─────────────────────────────────────────┐
   │  1. Cargar venta + items + cliente                      │
   │  2. ¿Es Ticket? → skip, marcar TICKET                  │
   │  3. ¿Ya tiene CAE? → error INVOICE_ALREADY_ISSUED       │
   │  4. authenticateAfip() → token (WSAA cache)             │
   │  5. Tenant → CUIT + entorno                             │
   │  6. wsfe.getUltimoComprobante() → próximo cbteNro       │
   │  7. buildFECAERequest() → agrupar IVA, calcular montos  │
   │  8. wsfe.solicitarCAE() → enviar a ARCA                 │
   │  9. ¿Aprobado? → guardar CAE + cbteNro + AUTHORIZED     │
   │     ¿Rechazado? → guardar observaciones + REJECTED       │
   └─────────────────────────────────────────────────────────┘
```

---

## Siguiente fase

**Fase 3**: Integrar `issueInvoice` con `createSale` (llamar automáticamente al crear una venta), generar QR ARCA, generar PDF con Puppeteer, enviar email con Resend.
