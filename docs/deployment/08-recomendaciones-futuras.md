# Recomendaciones para Futuras Mejoras

## Infraestructura

### 1. Backups externos
Subir backups a un storage externo (Backblaze B2, AWS S3, o similar). Un backup solo en la VPS no protege contra fallo del disco.

### 2. Monitoreo
Instalar Uptime Kuma (self-hosted, liviano) para health checks y alertas por Telegram/email si el sistema cae. Se puede correr como otro container en la misma VPS.

### 3. Logs centralizados
Agregar un stack de logging (Loki + Grafana, o simplemente `docker compose logs` con rotacion). Los logs se pierden si el container se recrea sin volumes.

### 4. Rate limiting
Agregar rate limiting en Caddy o en Express para proteger la API contra abuso. Especialmente en `/api/auth/login` y endpoints AFIP.

### 5. Redis
No esta en el compose de produccion actual. Cuando se necesite cache de sesiones, colas de trabajo (emails async, PDFs), o rate limiting, agregarlo a la red `internal`.

---

## Backend

### 6. Tests
El proyecto no tiene tests. Priorizar:
- Tests de integracion para el flujo de facturacion AFIP (el mas critico)
- Tests unitarios para validadores de factura (`invoice-validator.ts`)
- Tests de los use-cases principales (create-sale, issue-invoice)

### 7. Queue para tareas pesadas
La generacion de PDF (Puppeteer) y envio de email son operaciones lentas. Moverlas a un job queue (BullMQ + Redis) evitaria bloquear el proceso principal y permitiria reintentos automaticos.

### 8. Health check endpoint
Crear `GET /api/health` que verifique conexion a la base de datos. El CI/CD ya lo espera pero no existe. Ejemplo:
```typescript
router.get("/health", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: "ok" });
  } catch {
    res.status(503).json({ status: "error", message: "DB unreachable" });
  }
});
```

### 9. Migrations versionadas
Usar `prisma migrate dev` en desarrollo y `prisma migrate deploy` en produccion. Nunca usar `db push` en produccion — no genera archivos de migracion y puede perder datos.

---

## Frontend

### 10. React Query / TanStack Query
Reemplazar los `useState` + `useEffect` para fetching por React Query. Ventajas: cache automatico, revalidacion, retry, deduplicacion de requests, y loading/error states sin boilerplate.

### 11. Error boundaries
Agregar error boundaries para que un error en un componente no rompa toda la pagina. Especialmente importante en la vista de ventas.

### 12. Standalone output
Configurar `output: "standalone"` en `next.config.js` para optimizar el build de Docker. Reduce el tamano de la imagen de ~1GB a ~100MB.

---

## Seguridad

### 13. Refresh tokens
El JWT actual no tiene rotacion. Implementar refresh token flow:
- Access token: 15-30 minutos de duracion
- Refresh token: 7 dias, almacenado en httpOnly cookie
- Reduce la ventana de exposicion si un token se filtra

### 14. Audit log
El modelo `AuditLog` existe en Prisma pero no esta en uso activo. Logear acciones criticas:
- Login/logout
- Cambio de credenciales AFIP
- Emision de facturas
- Eliminacion de datos
- Cambios de configuracion

### 15. CORS estricto
Verificar que CORS solo permita el dominio de produccion y localhost en desarrollo. No usar `*` en produccion.

---

## Producto

### 16. Multi-punto de venta
Cuando AFIP este en produccion, permitir elegir punto de venta al crear factura. El modelo `AfipPointOfSale` ya existe y se sincroniza.

### 17. Dashboard de metricas
Ventas por dia/semana/mes, productos mas vendidos, stock critico. Los modelos `DailySummary` y `StockMovement` ya existen en Prisma.

### 18. Exportar a Excel
El frontend viejo lo tenia. Agregar export de ventas, productos y movimientos de stock.

### 19. Notificaciones de stock bajo
El toggle existe en configuracion pero la logica de notificacion no esta implementada. Enviar email o mostrar alerta en dashboard cuando un producto baje del minimo.

### 20. PWA / Modo offline
Para negocios con conexion inestable, convertir el frontend en una PWA que cachee la vista de ventas y sincronice cuando vuelva la conexion.
