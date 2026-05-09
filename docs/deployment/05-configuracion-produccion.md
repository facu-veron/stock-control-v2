# Fase 4 — Configuracion en la VPS

## 5.1 Crear `.env` de produccion

Este archivo se crea **una sola vez** manualmente en la VPS. El CI/CD solo actualiza `IMAGE_TAG`.

```bash
ssh deploy@<IP_VPS>
cd ~/apps/stock-control
nano .env
```

### Contenido del `.env`

```bash
# ── Docker ──
DOCKER_USERNAME=tu-usuario-github
IMAGE_TAG=latest
DOMAIN=tudominio.com
CADDY_EMAIL=admin@tudominio.com

# ── Base de datos ──
# Generar password seguro: openssl rand -base64 32
DB_PASSWORD=CAMBIAR_POR_PASSWORD_GENERADO

# ── Backend ──
NODE_ENV=production
PORT=4000
DATABASE_URL=postgresql://admin:${DB_PASSWORD}@postgres:5432/stock_control_db

# Generar JWT secret: openssl rand -base64 48
JWT_SECRET=CAMBIAR_POR_SECRET_GENERADO

# ── AFIP ──
AFIP_MODE=HOMOLOGACION
# Cambiar a PRODUCCION cuando el cliente active los certificados de produccion

# ── Email (opcional) ──
RESEND_API_KEY=re_xxxxx
EMAIL_FROM=ventas@tudominio.com

# ── Frontend ──
NEXT_PUBLIC_API_URL=/api
```

### Generar secrets seguros

```bash
# Password de base de datos
openssl rand -base64 32

# JWT Secret
openssl rand -base64 48
```

## 5.2 Copiar archivos de despliegue

```bash
# Desde tu maquina local
scp docker-compose.prod.yml deploy@<IP_VPS>:~/apps/stock-control/
scp -r caddy/ deploy@<IP_VPS>:~/apps/stock-control/
```

O alternativamente, clonar el repo en la VPS:
```bash
ssh deploy@<IP_VPS>
cd ~/apps
git clone https://github.com/tu-usuario/stock-control.git
cd stock-control
# El .env ya debe existir
```

## 5.3 Configurar backup automatico de PostgreSQL

Crear script `/home/deploy/backup-db.sh`:

```bash
#!/bin/bash
BACKUP_DIR=/home/deploy/backups
DATE=$(date +%Y%m%d_%H%M%S)
CONTAINER=$(docker ps -qf "name=postgres")

docker exec $CONTAINER pg_dump -U admin stock_control_db | gzip > "$BACKUP_DIR/db_$DATE.sql.gz"

# Mantener solo los ultimos 7 backups diarios
ls -t "$BACKUP_DIR"/db_*.sql.gz | tail -n +8 | xargs -r rm
```

```bash
chmod +x ~/backup-db.sh

# Programar backup diario a las 3:00 AM
crontab -e
# Agregar:
0 3 * * * /home/deploy/backup-db.sh
```

## 5.4 Verificar permisos de directorios

```bash
# Uploads (el backend escribe PDFs aqui)
chmod 755 /home/deploy/uploads

# Certs AFIP (read-only para el backend)
chmod 444 /home/deploy/certs/*.crt /home/deploy/certs/*.key 2>/dev/null || true
chmod 555 /home/deploy/certs

# Backups
chmod 700 /home/deploy/backups
```
