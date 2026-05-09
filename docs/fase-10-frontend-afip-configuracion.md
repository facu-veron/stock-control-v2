# Fase 10 — Frontend: Configuración AFIP / ARCA

## Estado: Completado

---

## Contexto

Con el backend AFIP completo (Fases 07-09), esta fase implementa la interfaz frontend para que los administradores configuren la facturación electrónica: subir certificados, probar la autenticación, y sincronizar puntos de venta desde ARCA.

---

## Estructura de archivos

```
features/afip/
  types/afip.types.ts              — interfaces y labels
  services/afip.service.ts         — llamadas HTTP al backend
  hooks/use-afip.ts                — estado, CRUD, toast notifications

components/features/afip/
  afip-status-card.tsx             — resumen del estado AFIP (4 KPIs)
  afip-credentials-card.tsx        — upload/delete de certificado + clave
  afip-auth-test-card.tsx          — botón para probar conexión WSAA
  afip-points-of-sale-card.tsx     — tabla + sincronización de puntos de venta

app/dashboard/settings/afip/page.tsx — página principal (protegida con RoleGuard ADMIN)
```

---

## Tareas completadas

### Feature Layer
- [x] `afip.types.ts` — Interfaces: `AfipStatus`, `AfipCredentialInfo`, `AfipPointOfSale`, `AfipAuthResult`. Labels y variants para badges (modo, token status)
- [x] `afip.service.ts` — 7 endpoints: getStatus, getCredentials, uploadCredentials, deleteCredentials, testAuth, getPointsOfSale, syncPointsOfSale
- [x] `use-afip.ts` — Hook que carga todo en paralelo (`Promise.all`), maneja estados de loading por operación (uploading, testing, syncing), toast notifications

### Componentes
- [x] `afip-status-card.tsx` — Card con 4 KPIs en grid: Entorno (Homologación/Producción), Credenciales (badge), Token WSAA (badge con color), Puntos de venta (activos/total)
- [x] `afip-credentials-card.tsx` — Upload de archivos .crt/.pem y .key con FileReader, indicador visual de archivo cargado, botón submit con loading. Si ya hay credenciales muestra banner verde con fecha de última actualización y botón eliminar con AlertDialog de confirmación
- [x] `afip-auth-test-card.tsx` — Botón "Probar conexión" que llama testAuth, disabled si no hay credenciales, muestra toast con fecha de expiración del token
- [x] `afip-points-of-sale-card.tsx` — Tabla de puntos de venta (Nro padded, tipo emisión, badge activo/inactivo). Botón "Sincronizar" que llama a ARCA. Empty state si no hay puntos

### Páginas
- [x] `/dashboard/settings/afip` — Página AFIP con RoleGuard ADMIN, integra los 4 componentes
- [x] `/dashboard/settings` — Reemplazado placeholder AFIP por link real a la nueva página

### Navegación
- [x] Sidebar — Agregado "AFIP / ARCA" con icono FileText en nav secundario (solo ADMIN)

---

## Decisiones técnicas

| Decisión | Motivo |
|----------|--------|
| Página separada `/settings/afip` | AFIP tiene suficiente complejidad para su propia página (no mezclar con settings generales) |
| FileReader para PEM files | Los archivos PEM son texto plano, no necesitan upload al servidor — se leen en el browser |
| Loading states granulares | Cada operación (upload, test, sync) tiene su propio loading para no bloquear la UI |
| AlertDialog para eliminar | Eliminar credenciales es destructivo — requiere confirmación explícita |
| Badge con colores para token | Visual rápido: verde=válido, rojo=expirado, gris=sin token |
