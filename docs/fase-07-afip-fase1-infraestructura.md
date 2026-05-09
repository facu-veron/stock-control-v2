# Fase 07 — AFIP/ARCA: Infraestructura de Autenticación (WSAA)

## Estado: Completado

---

## Contexto

Primera fase de la integración directa con ARCA (ex-AFIP) **sin dependencia de librerías externas**. Se construye la infraestructura base para autenticarse contra el WSAA (Web Service de Autenticación y Autorización) usando criptografía nativa de Node.js.

---

## Arquitectura del módulo

```
modules/afip/
├── domain/
│   ├── afip.types.ts              — tipos, constantes AFIP (URLs, OIDs, códigos)
│   └── invoice-validator.ts       — reglas de negocio (condición IVA receptor, DocTipo)
├── infrastructure/
│   ├── certificate.helper.ts      — PEM normalization, TRA generation, CMS/PKCS#7 signing
│   └── wsaa.client.ts             — cliente SOAP para LoginCms (obtener AccessTicket)
├── use-cases/
│   └── authenticate.use-case.ts   — obtener/renovar token con cache en DB
├── afip.repository.ts             — acceso a DB (credentials, tokens, puntos de venta)
├── afip.controller.ts             — endpoints HTTP
└── afip.routes.ts                 — definición de rutas Express
```

---

## Tareas completadas

### Domain Layer
- [x] `afip.types.ts` — URLs WSAA/WSFE por entorno (HOMOLOGACION/PRODUCCION), tipos de comprobante (`CBTE_TIPO`), documentos (`DOC_TIPO`), alícuotas IVA (`IVA_ID`), condición IVA receptor, monedas, interfaces FECAERequest/Response completas
- [x] `invoice-validator.ts` — `resolveCondicionIvaReceptor()` con regla especial MONOTRIBUTO+FacturaB=CF, `resolveDocTipo()`, `resolveDocNro()`, `requiresAfipRegistration()`

### Infrastructure Layer
- [x] `certificate.helper.ts` — Normalización PEM, generación de TRA XML con ventana ±10 min, firma CMS (PKCS#7 SignedData) con ASN.1 DER nativo usando `node:crypto`
- [x] `wsaa.client.ts` — Cliente SOAP usando librería `soap`, conecta a WSAA, envía CMS, parsea respuesta XML para extraer token/sign/tiempos

### Use Cases
- [x] `authenticate.use-case.ts` — Orquesta: buscar credenciales → verificar token en cache (con margen 5 min) → si expirado, solicitar nuevo al WSAA → guardar en DB

### Data Access
- [x] `afip.repository.ts` — CRUD de credentials (upsert/delete), tokens (upsert con cache), puntos de venta (sync), consulta AfipMode del tenant

### HTTP Layer
- [x] `afip.controller.ts` — 6 endpoints: GET/POST/DELETE credentials, POST test-auth, GET points-of-sale, GET status
- [x] `afip.routes.ts` — Rutas con middleware `authenticate` + `adminOnly` para gestión de credenciales
- [x] Registrado en `index.ts` como `/api/afip`

---

## Endpoints creados

| Método | Ruta | Auth | Descripción |
|--------|------|------|-------------|
| GET | `/api/afip/status` | User | Estado general: modo, credenciales, token, puntos de venta |
| GET | `/api/afip/credentials` | Admin | Verificar si hay credenciales configuradas |
| POST | `/api/afip/credentials` | Admin | Subir certificado + clave privada PEM |
| DELETE | `/api/afip/credentials` | Admin | Eliminar credenciales del tenant |
| POST | `/api/afip/test-auth` | Admin | Probar autenticación contra WSAA |
| GET | `/api/afip/points-of-sale` | User | Listar puntos de venta del tenant |

---

## Decisiones técnicas

| Decisión | Motivo |
|----------|--------|
| Sin librería AFIP externa | Eliminar dependencia de `afip.ts` (posiblemente abandonada), control total del flujo |
| CMS/PKCS#7 con ASN.1 DER nativo | `node:crypto` no tiene API para crear CMS, se construye manualmente el SignedData |
| Librería `soap` para WSAA | WSAA es SOAP puro, la librería maneja WSDL/XML automáticamente |
| Cache de token solo en DB | Evitar problemas del código viejo (cache en filesystem + Map en memoria) |
| Margen de 5 min para token expiry | Evitar usar un token que expire durante la operación |
| TRA con ventana ±10 min | Tolerancia a diferencias de reloj entre servidor y ARCA |

---

## Dependencias agregadas

- `soap` — Cliente SOAP para comunicación con WSAA/WSFEv1

---

## Siguiente fase

**Fase 2**: Cliente WSFEv1 + caso de uso `IssueInvoice` para solicitar CAE.
