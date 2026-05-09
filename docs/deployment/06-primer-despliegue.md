# Fase 5 — Primer Despliegue

## Prerequisitos

- [ ] VPS preparada (Fase 1 completada)
- [ ] `.env` creado en `/home/deploy/apps/stock-control/.env`
- [ ] `docker-compose.prod.yml` y `caddy/Caddyfile` en la VPS
- [ ] Dominio apuntando a la IP de la VPS (registro A en DNS)
- [ ] GitHub Secrets configurados (VPS_HOST, SSH_PRIVATE_KEY, DOCKER_USERNAME, DOMAIN)

## Opcion A: Despliegue via GitHub Actions (recomendado)

1. Hacer push a `main`:
   ```bash
   git push origin main
   ```
2. Ir a **Actions** en GitHub y verificar que el workflow se ejecute correctamente.
3. Verificar en la VPS:
   ```bash
   ssh deploy@<IP_VPS>
   cd ~/apps/stock-control
   docker compose -f docker-compose.prod.yml ps
   curl -s http://localhost:4000/api/health
   ```

## Opcion B: Despliegue manual (primera vez)

```bash
ssh deploy@<IP_VPS>
cd ~/apps/stock-control

# Login a GHCR
echo "<GITHUB_TOKEN>" | docker login ghcr.io -u <USERNAME> --password-stdin

# Pull imagenes
docker compose -f docker-compose.prod.yml pull

# Arrancar todo
docker compose -f docker-compose.prod.yml up -d

# Ver logs
docker compose -f docker-compose.prod.yml logs -f

# Verificar
docker compose -f docker-compose.prod.yml ps
```

## Verificaciones post-despliegue

### 1. Servicios corriendo
```bash
docker compose -f docker-compose.prod.yml ps
# Deben estar: postgres (healthy), backend, frontend, caddy
```

### 2. HTTPS funcionando
```bash
curl -I https://tudominio.com
# Debe devolver 200 y headers de seguridad
```

### 3. API respondiendo
```bash
curl https://tudominio.com/api/health
# Debe devolver {"status":"ok"}
```

### 4. Base de datos migrada
```bash
docker compose -f docker-compose.prod.yml logs backend | grep -i "migration"
# Debe mostrar migraciones aplicadas exitosamente
```

### 5. Certificado SSL
Abrir `https://tudominio.com` en el navegador y verificar el candado verde.

## Troubleshooting

### Backend no arranca
```bash
docker compose -f docker-compose.prod.yml logs --tail=100 backend
```
- Si dice "migration failed": verificar DATABASE_URL en .env
- Si dice "ECONNREFUSED": postgres no esta healthy, esperar o verificar DB_PASSWORD

### 502 Bad Gateway
Caddy no puede conectar al backend/frontend:
```bash
docker compose -f docker-compose.prod.yml logs caddy
docker compose -f docker-compose.prod.yml restart caddy
```

### HTTPS no funciona
- Verificar que el dominio apunte a la IP correcta: `dig tudominio.com`
- Verificar que puertos 80/443 esten abiertos: `ufw status`
- Ver logs de Caddy: `docker compose -f docker-compose.prod.yml logs caddy`

### "dh key too small" (AFIP)
Verificar que el backend tenga la config de OpenSSL:
```bash
docker compose -f docker-compose.prod.yml exec backend cat /app/openssl-afip.cnf
```
