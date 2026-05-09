# Fase 09 — AFIP/ARCA: Integración con Ventas + QR + PDF + Email

## Estado: Completado

---

## Contexto

Tercera y última fase de la integración backend con ARCA. Conecta el flujo de emisión de facturas con la creación de ventas, y agrega el post-procesamiento completo: generación de QR según especificación ARCA, PDF de factura con Puppeteer, y envío por email con Resend.

---

## Arquitectura final del módulo

```
modules/afip/
├── domain/
│   ├── afip.types.ts              — tipos, constantes AFIP
│   └── invoice-validator.ts       — reglas de negocio
├── infrastructure/
│   ├── certificate.helper.ts      — PEM, TRA, CMS signing (Fase 07)
│   ├── wsaa.client.ts             — cliente SOAP WSAA (Fase 07)
│   ├── wsfe.client.ts             — cliente SOAP WSFEv1 (Fase 08)
│   ├── qr.generator.ts           — ★ QR ARCA (Fase 09)
│   ├── pdf.generator.ts          — ★ PDF factura con Puppeteer (Fase 09)
│   └── email.service.ts          — ★ Envío email con Resend (Fase 09)
├── use-cases/
│   ├── authenticate.use-case.ts   — obtener/renovar token (Fase 07)
│   ├── issue-invoice.use-case.ts  — emitir factura (Fase 08)
│   ├── process-invoice.use-case.ts — ★ QR + PDF + Email (Fase 09)
│   └── sync-points-of-sale.use-case.ts — sync puntos de venta (Fase 08)
├── afip.repository.ts
├── afip.controller.ts
└── afip.routes.ts
```

---

## Tareas completadas

### Infrastructure
- [x] `qr.generator.ts` — Genera QR según spec ARCA:
  - Payload JSON con 13 campos obligatorios → Base64 → URL `afip.gob.ar/fe/qr/?p=`
  - Exporta `generateQRDataUri()` (para embeder en HTML/PDF) y `generateQRBuffer()` (para otros usos)
  - Lib: `qrcode`

- [x] `pdf.generator.ts` — Genera PDF de factura electrónica:
  - Template HTML con formato fiscal argentino (header con letra, emisor/receptor, items, totales, QR, CAE)
  - Renderizado con Puppeteer (headless Chrome, A4, márgenes 10mm)
  - Retorna Buffer listo para adjuntar a email o guardar
  - Lib: `puppeteer`

- [x] `email.service.ts` — Envío de factura por email:
  - Usa Resend como proveedor
  - Template HTML del cuerpo del email con datos del comprobante
  - Adjunta PDF como attachment
  - Best-effort: si falla no bloquea el flujo (la factura ya fue emitida)
  - Si `RESEND_API_KEY` no está configurada, loguea y continúa
  - Lib: `resend`

### Use Cases
- [x] `process-invoice.use-case.ts` — Orquesta post-procesamiento:
  1. Carga venta + tenant con datos fiscales completos
  2. Genera QR con datos ARCA
  3. Genera PDF con datos de emisor, receptor, items, totales, QR
  4. Si el cliente tiene email → envía la factura
  - Helper functions: `buildPdfData()`, `formatComprobanteDesc()`, `formatCuit()`, `getCbteLetra()`
  - Labels de condición fiscal para el PDF

### Integración con CreateSale
- [x] `create-sale.use-case.ts` modificado:
  - Después de crear la venta y descontar stock, llama `emitInvoiceAsync()` en background
  - `emitInvoiceAsync()`: llama `issueInvoice()` → si obtiene CAE → llama `processInvoice()`
  - Si falla, el error queda en `afipStatus`/`afipError` para diagnóstico
  - La venta no se bloquea si AFIP no responde

### HTTP Layer
- [x] `POST /api/afip/reprocess` — Re-genera QR + PDF + reenvia email para ventas ya autorizadas

---

## Endpoints finales (acumulativo Fase 07 + 08 + 09)

| Método | Ruta | Auth | Descripción |
|--------|------|------|-------------|
| GET | `/api/afip/status` | User | Estado general AFIP del tenant |
| GET | `/api/afip/credentials` | Admin | Ver si hay credenciales configuradas |
| POST | `/api/afip/credentials` | Admin | Subir certificado + clave PEM |
| DELETE | `/api/afip/credentials` | Admin | Eliminar credenciales |
| POST | `/api/afip/test-auth` | Admin | Probar autenticación WSAA |
| GET | `/api/afip/points-of-sale` | User | Listar puntos de venta |
| POST | `/api/afip/invoice` | User | Emitir factura electrónica |
| **POST** | **`/api/afip/reprocess`** | **User** | **Re-generar QR + PDF + reenviar email** |
| POST | `/api/afip/sync-points-of-sale` | Admin | Sincronizar puntos de venta desde ARCA |

---

## Flujo completo de una venta

```
POST /api/sales (crear venta)
         │
         ▼
   createSale()
   ├── Validar productos + cliente
   ├── Calcular totales + IVA
   ├── Crear venta (CONFIRMED)
   ├── Descontar stock + movimientos
   │
   └── emitInvoiceAsync() ← background, no bloquea
         │
         ├── issueInvoice()
         │   ├── ¿Ticket? → skip
         │   ├── WSAA → obtener token
         │   ├── WSFEv1 → FECAESolicitar
         │   └── Guardar CAE + cbteNro + AUTHORIZED
         │
         └── processInvoice() ← solo si CAE exitoso
             ├── Generar QR ARCA
             ├── Generar PDF (Puppeteer)
             └── Enviar email (Resend)
```

---

## Decisiones técnicas

| Decisión | Motivo |
|----------|--------|
| AFIP async (no bloquea venta) | La venta debe confirmarse rápido; AFIP puede tardar o fallar |
| Email best-effort | La factura ya fue emitida; si el email falla se puede reintentar con `/reprocess` |
| `RESEND_API_KEY` opcional | En desarrollo no es necesario enviar emails reales |
| PDF con Puppeteer | Formato fiscal argentino complejo (header con letra, QR embebido) |
| QR como data URI | Se embebe directamente en el HTML del PDF sin archivo temporal |

---

## Variables de entorno agregadas

| Variable | Default | Descripción |
|----------|---------|-------------|
| `RESEND_API_KEY` | `""` | API key de Resend (vacío = no envía emails) |
| `EMAIL_FROM` | `noreply@example.com` | Dirección del remitente en emails |

---

## Dependencias agregadas

| Paquete | Versión | Propósito |
|---------|---------|-----------|
| `qrcode` | 1.5.4 | Generar QR en formato data URI / Buffer |
| `@types/qrcode` | 1.5.6 | Tipos TypeScript |
| `puppeteer` | 24.x | Renderizar HTML → PDF |
| `resend` | 6.x | Enviar emails transaccionales |

---

## Siguiente paso

**Fase 10 (Frontend)**: Pantalla de configuración AFIP — subir certificado, seleccionar punto de venta, probar autenticación, ver estado de la integración.
