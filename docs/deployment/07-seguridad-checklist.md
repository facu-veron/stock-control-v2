# Checklist de Seguridad

## Pre-despliegue

- [ ] `.env` NO esta en git (verificar `.gitignore`)
- [ ] Solo existe `.env.example` en el repositorio (sin valores reales)
- [ ] `DB_PASSWORD` generado con `openssl rand -base64 32`
- [ ] `JWT_SECRET` generado con `openssl rand -base64 48`
- [ ] SSH keys generadas (no passwords)

## VPS

- [ ] `PermitRootLogin no` en sshd_config
- [ ] `PasswordAuthentication no` en sshd_config
- [ ] Usuario `deploy` sin sudo
- [ ] UFW habilitado — solo puertos 22, 80, 443
- [ ] `fail2ban` instalado y activo
- [ ] `unattended-upgrades` configurado
- [ ] Docker log rotation configurado

## Docker / Contenedores

- [ ] Puertos de Postgres NO expuestos al host
- [ ] Red `internal` sin acceso externo
- [ ] Contenedores con `cap_drop: ALL`
- [ ] Contenedores con `no-new-privileges: true`
- [ ] Imagenes usan usuario no-root (nodejs/nextjs)
- [ ] Certs AFIP montados como read-only

## Caddy / HTTPS

- [ ] HTTPS automatico funcionando
- [ ] Header `Strict-Transport-Security` presente
- [ ] Header `X-Content-Type-Options: nosniff` presente
- [ ] Header `X-Frame-Options: DENY` presente
- [ ] Header `Referrer-Policy` presente
- [ ] Header `Server` removido
- [ ] Redirect HTTP → HTTPS
- [ ] Redirect www → apex

## Aplicacion

- [ ] CORS configurado solo para el dominio de produccion
- [ ] JWT con expiracion razonable
- [ ] Passwords hasheados con bcrypt
- [ ] Queries con `tenantId` (multitenancy)
- [ ] Rate limiting en endpoints criticos (login, AFIP)

## Backups

- [ ] Backup diario de PostgreSQL programado (cron)
- [ ] Backups almacenados fuera del directorio de Docker
- [ ] Restore probado al menos una vez
- [ ] Plan de rotacion (7 diarios, 4 semanales)

## Respuesta a incidentes

Si se compromete un secret:

```bash
# 1. Regenerar el secret
openssl rand -base64 48  # nuevo JWT_SECRET

# 2. Actualizar .env en la VPS
ssh deploy@<VPS>
nano ~/apps/stock-control/.env

# 3. Reiniciar servicios
docker compose -f docker-compose.prod.yml restart backend

# 4. Si fue DB_PASSWORD, tambien cambiar en Postgres:
docker compose -f docker-compose.prod.yml exec postgres \
  psql -U admin -c "ALTER USER admin PASSWORD 'nuevo_password';"
```
