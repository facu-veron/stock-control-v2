# Plan de Migración — Stock Control POS

## Objetivo

Migrar el backend y el frontend hacia **Clean Architecture**, sin tocar la base de datos (esquema Prisma intacto).  
La migración es incremental: cada fase es un PR independiente y entregable.

---

## Fases

| # | Documento | Alcance | Prioridad |
|---|-----------|---------|-----------|
| 0 | [Fundamentos y Convenciones](./fase-00-fundamentos.md) | Estructura de carpetas, contratos, tipos compartidos | Alta — base de todo |
| 1 | [Backend — Capas de Arquitectura](./fase-01-backend-arquitectura.md) | Controllers, Use Cases, Repositories | Alta |
| 2 | [Backend — AFIP/ARCA](./fase-02-backend-afip.md) | Extraer la lógica de facturación en use cases propios | Alta |
| 3 | [Frontend — Estado Global Zustand](./fase-03-frontend-zustand.md) | Separar server state de UI state, eliminar side effects de stores | Alta |
| 4 | [Frontend — Clean Architecture](./fase-04-frontend-arquitectura.md) | Services layer, hooks de dominio, separación de concerns en componentes | Media |
| 5 | [Frontend — AFIP/ARCA UI](./fase-05-frontend-afip.md) | Flujo de facturación en el cliente, formularios, validaciones | Media |
| 6 | [Frontend — CRUD + POS](./fase-06-frontend-crud-pos.md) | Páginas CRUD de todos los módulos + POS de ventas | Alta |
| 7 | [AFIP — Infraestructura WSAA](./fase-07-afip-fase1-infraestructura.md) | Certificate helper, WSAA client, autenticación con ARCA | Alta |
| 8 | [AFIP — WSFEv1 + Facturación](./fase-08-afip-fase2-wsfe-facturacion.md) | Cliente WSFEv1, emisión de facturas (CAE), sync puntos de venta | Alta |
| 9 | [AFIP — Integración + QR + PDF + Email](./fase-09-afip-fase3-integracion-qr-pdf-email.md) | Conectar con ventas, QR ARCA, PDF Puppeteer, email Resend | Alta |
| 10 | [Frontend — Configuración AFIP](./fase-10-frontend-afip-configuracion.md) | UI para certificados, test auth, sync puntos de venta | Alta |

---

## Deployment

| # | Documento | Contenido |
|---|-----------|-----------|
| 1 | [Arquitectura](./deployment/01-arquitectura.md) | Diagrama de red, stack tecnologico, redes Docker, volumenes |
| 2 | [Preparar VPS](./deployment/02-preparar-vps.md) | Usuarios, SSH hardening, firewall, Docker, estructura de directorios |
| 3 | [Dockerfiles](./deployment/03-dockerfiles.md) | Dockerfile backend/frontend, Caddyfile, docker-compose.prod.yml |
| 4 | [GitHub Actions](./deployment/04-github-actions.md) | Workflow CI/CD, secrets, rollback |
| 5 | [Configuracion produccion](./deployment/05-configuracion-produccion.md) | .env de produccion, backups, permisos |
| 6 | [Primer despliegue](./deployment/06-primer-despliegue.md) | Paso a paso, verificaciones, troubleshooting |
| 7 | [Seguridad checklist](./deployment/07-seguridad-checklist.md) | Checklist pre/post despliegue, respuesta a incidentes |
| 8 | [Recomendaciones futuras](./deployment/08-recomendaciones-futuras.md) | Mejoras de infra, backend, frontend, seguridad y producto |

---

## Principios Transversales

- La **base de datos no cambia**. El esquema Prisma es la fuente de verdad del dominio.
- Cada capa solo conoce a la capa inmediatamente interior (dependencia hacia adentro).
- No se rompe compatibilidad de API durante la migración — los endpoints `/api/*` mantienen sus contratos.
- Se migra módulo por módulo, no todo a la vez. Empezar por `sales` (más complejo) y `auth`.
- TypeScript estricto en todo código nuevo. Sin `any` explícito.

---

## Diagrama de Dependencias (Backend)

```
HTTP Request
     │
     ▼
 Controller        ← parsea req/res, valida HTTP, delega al use case
     │
     ▼
  Use Case         ← orquesta reglas de negocio, no conoce Express ni Prisma
     │
     ▼
 Repository        ← abstracción de datos, implementado con Prisma
     │
     ▼
  Prisma / DB      ← sin cambios
```

## Diagrama de Dependencias (Frontend)

```
  UI Component     ← solo renderiza, llama hooks
     │
     ▼
Domain Hook        ← orquesta llamadas a services + actualiza store
     │
  ┌──┴──┐
  ▼     ▼
Service  Store     ← service: HTTP calls | store: UI/session state (Zustand)
  │
  ▼
 api.ts            ← cliente HTTP base
```
