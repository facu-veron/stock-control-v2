# Fase 06 — Frontend: Páginas CRUD + POS de Ventas

## Estado: Completado

---

## Contexto

Con el backend completo (Fase 01) y la infraestructura frontend lista (Fase 03/04), esta fase implementa las páginas funcionales del sistema. Cada módulo sigue el patrón:

```
features/{module}/
  types/{module}.types.ts        — interfaces y constantes
  services/{module}.service.ts   — llamadas HTTP al backend
  hooks/use-{module}.ts          — estado, CRUD, toast notifications

components/features/{module}/
  {module}-table.tsx             — tabla con acciones
  {module}-form-dialog.tsx       — dialog con react-hook-form + Zod v4

app/dashboard/{module}/page.tsx  — página con búsqueda, paginación, skeleton
```

---

## Tareas completadas

### CRUD Modules
- [x] **Categorías** — CRUD completo, color picker, conteo de productos
- [x] **Productos** — CRUD, búsqueda, paginación, selector de categoría, stock bajo resaltado
- [x] **Clientes** — Crear/editar, tipo documento, condición fiscal, búsqueda
- [x] **Proveedores** — CRUD, protección si tiene productos asociados
- [x] **Empleados** — CRUD (solo ADMIN crea), desactivar cuenta, protección contra auto-desactivación
- [x] **Ventas** — Listado con paginación, status, CAE, tipo factura
- [x] **Configuración** — Placeholder para AFIP/fiscal

### Infraestructura
- [x] `app/dashboard/layout.tsx` — Layout compartido con sidebar + header
- [x] `shared/api/http-client.ts` — Helper `qs()` para query strings
- [x] `shared/types/api.types.ts` — Tipos genéricos de paginación
- [x] Seed de datos (tenant, admin, empleado, categorías, productos, clientes, proveedor)

---

## Tareas pendientes

### Opción A — POS de Ventas (Prioridad Alta) ✅ Completado
La pantalla de **crear nueva venta** es el corazón del sistema POS:
- [x] Pantalla POS (`/dashboard/sales/new`): búsqueda y selección de productos con debounce (stock en tiempo real)
- [x] Carrito de compras con cantidades editables (+/−), límite por stock disponible, eliminación de items
- [x] Búsqueda y selección de cliente con debounce (o "Consumidor Final" por defecto si no se selecciona)
- [x] Selección de tipo de factura (Ticket / Factura A / B / C) con validación automática contra condición fiscal del cliente (`VALID_INVOICE_FOR_TAX`)
- [x] Cálculo automático de subtotal, IVA (21%) y total
- [x] Submit al endpoint `POST /api/sales` — el backend crea la venta, descuenta stock y registra movimientos
- [x] Feedback: toast de éxito/error, limpieza de carrito, redirección a listado de ventas
- [x] Botón "Nueva venta" en la página de listado de ventas
- [x] **AFIP: mock** — el backend valida tipo factura vs condición fiscal. La integración real con ARCA WebServices se implementará en una fase posterior.

**Archivos creados:**
- `features/sales/hooks/use-cart.ts` — estado del carrito (items, totales, operaciones)
- `features/sales/types/sales.types.ts` — tipos POS: `CartItem`, `CreateSaleInput`, `InvoiceType`, `VALID_INVOICE_FOR_TAX`
- `components/features/sales/pos-product-search.tsx` — buscador de productos con debounce 300ms
- `components/features/sales/pos-cart.tsx` — lista de items del carrito con +/− y eliminar
- `components/features/sales/pos-checkout.tsx` — panel de resumen: cliente, tipo comprobante, notas, totales, botón confirmar
- `app/dashboard/sales/new/page.tsx` — página POS que integra los 3 componentes

### Opción B — Guards de Roles ✅ Completado
- [x] Filtrado de sidebar por rol (`adminOnly` flag en nav items, función `filterByRole`)
- [x] Componente `<RoleGuard>` reutilizable (`features/auth/components/role-guard.tsx`) — redirige a `/dashboard` si el rol no coincide
- [x] Página `/dashboard/employees` protegida con `<RoleGuard role="ADMIN">`
- [x] Página `/dashboard/settings` protegida con `<RoleGuard role="ADMIN">`
- [x] Ventas movidas arriba en el sidebar (más accesibles para todos los roles)

### Opción C — Dashboard Real ✅ Completado
- [x] Eliminados `ChartAreaInteractive` y `DataTable` hardcodeados del template shadcn
- [x] Nuevo componente `RecentSales` — tabla de las 5 últimas ventas con datos de la API
- [x] Nuevo componente `LowStockAlert` — banner de alerta cuando hay productos con stock bajo (condicional, se oculta si no hay)
- [x] Dashboard ahora muestra: KPIs reales + alerta de stock bajo + últimas ventas

### Opción D — Página de Configuración ✅ Completado
- [x] Feature completo: `features/settings/` (types, service, hook)
- [x] Formulario con 3 secciones: Datos del negocio, Facturación (prefijos, IVA, moneda), Inventario (checkboxes de comportamiento)
- [x] Sección AFIP/ARCA como placeholder informativo
- [x] Protegida con `<RoleGuard role="ADMIN">`

---

## Decisiones técnicas

| Decisión | Motivo |
|----------|--------|
| Zod v4 + `standardSchemaResolver` | `zodResolver` no es compatible con Zod v4; `standard-schema` sí |
| `useForm` con `valueAsNumber` | `z.coerce.number()` produce `unknown` con standard-schema en Zod v4 |
| `qs()` helper con `Record<string, any>` | Las interfaces TS no son asignables a `Record<string, unknown>` |
| Seed idempotente con `upsert` | Se puede correr múltiples veces sin duplicar datos |
| Login sin `tenantId` obligatorio | El email es unique por tenant, el backend resuelve el tenant automáticamente |
| AFIP como mock | Hasta investigar la mejor forma de integrar ARCA WebServices directamente |

---

## Credenciales de prueba

| Rol | Email | Password |
|-----|-------|----------|
| Admin | admin@codiciadas.com | admin123 |
| Empleado | empleado@codiciadas.com | emp12345 |
