# Fase 3 — GitHub Actions CI/CD

## Flujo de despliegue

```
Push a main → Build images → Push a GHCR → SSH a VPS → Pull + Migrate + Restart
```

## Secrets necesarios en GitHub

Configurar en **Settings > Secrets and variables > Actions**:

| Secret | Descripcion | Ejemplo |
|--------|-------------|---------|
| `VPS_HOST` | IP de la VPS Hostinger | `123.45.67.89` |
| `SSH_PRIVATE_KEY` | Clave SSH privada del usuario deploy | Contenido de `~/.ssh/id_ed25519` |
| `DOCKER_USERNAME` | Usuario para tags de imagen GHCR | `facu-veron` |
| `DOMAIN` | Dominio de produccion | `stock.codiciadas.com` |

> `GITHUB_TOKEN` se genera automaticamente por GitHub Actions — no necesita configuracion.

## Workflow: `.github/workflows/deploy.yml`

```yaml
name: Build & Deploy

on:
  push:
    branches: [main]
  workflow_dispatch:

env:
  REGISTRY: ghcr.io
  IMAGE_SHA: ${{ github.sha }}

jobs:
  build-and-push:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      packages: write

    steps:
      - uses: actions/checkout@v4

      - uses: docker/setup-buildx-action@v3

      - name: Login to GHCR
        uses: docker/login-action@v3
        with:
          registry: ghcr.io
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}

      - name: Build & push backend
        uses: docker/build-push-action@v6
        with:
          context: ./stockcontrol-api
          push: true
          tags: |
            ghcr.io/${{ secrets.DOCKER_USERNAME }}/stockcontrol-api:${{ env.IMAGE_SHA }}
            ghcr.io/${{ secrets.DOCKER_USERNAME }}/stockcontrol-api:latest
          cache-from: type=gha
          cache-to: type=gha,mode=max

      - name: Build & push frontend
        uses: docker/build-push-action@v6
        with:
          context: ./stockcontrol-web
          push: true
          tags: |
            ghcr.io/${{ secrets.DOCKER_USERNAME }}/stockcontrol-web:${{ env.IMAGE_SHA }}
            ghcr.io/${{ secrets.DOCKER_USERNAME }}/stockcontrol-web:latest
          build-args: |
            NEXT_PUBLIC_API_URL=/api
          cache-from: type=gha
          cache-to: type=gha,mode=max

  deploy:
    needs: build-and-push
    runs-on: ubuntu-latest
    environment: production

    steps:
      - name: Deploy via SSH
        uses: appleboy/ssh-action@v1
        with:
          host: ${{ secrets.VPS_HOST }}
          username: deploy
          key: ${{ secrets.SSH_PRIVATE_KEY }}
          script: |
            set -e
            cd ~/apps/stock-control

            # Validar que .env existe
            if [ ! -f .env ]; then
              echo "ERROR: .env no existe. Crear manualmente primero."
              exit 1
            fi

            # Actualizar IMAGE_TAG en .env
            sed -i "s/^IMAGE_TAG=.*/IMAGE_TAG=${{ env.IMAGE_SHA }}/" .env
            grep -q "^IMAGE_TAG=" .env || echo "IMAGE_TAG=${{ env.IMAGE_SHA }}" >> .env

            # Login a GHCR
            echo "${{ secrets.GITHUB_TOKEN }}" | docker login ghcr.io -u ${{ secrets.DOCKER_USERNAME }} --password-stdin

            # Pull nuevas imagenes
            docker compose -f docker-compose.prod.yml pull backend frontend

            # Restart (postgres sigue corriendo)
            docker compose -f docker-compose.prod.yml up -d --no-deps backend frontend caddy

            # Limpiar imagenes viejas
            docker image prune -af --filter "until=168h"

            # Health check
            echo "Esperando que el backend responda..."
            for i in $(seq 1 15); do
              if curl -sf http://localhost:4000/api/health > /dev/null 2>&1; then
                echo "Backend OK"
                exit 0
              fi
              echo "Intento $i/15..."
              sleep 5
            done
            echo "WARN: Health check no respondio, verificar logs"
            docker compose -f docker-compose.prod.yml logs --tail=50 backend
```

## Notas importantes

1. **Environment `production`**: Puedes configurar "Required reviewers" en GitHub para aprobar deploys manualmente si lo deseas.

2. **Primer despliegue**: El `.env` debe crearse manualmente en la VPS antes del primer deploy. El CI/CD solo actualiza `IMAGE_TAG`.

3. **Rollback**: Para volver a una version anterior:
   ```bash
   ssh deploy@<VPS>
   cd ~/apps/stock-control
   sed -i "s/^IMAGE_TAG=.*/IMAGE_TAG=<SHA_ANTERIOR>/" .env
   docker compose -f docker-compose.prod.yml pull backend frontend
   docker compose -f docker-compose.prod.yml up -d --no-deps backend frontend
   ```

4. **Migrations**: Se ejecutan automaticamente al iniciar el backend (`npx prisma migrate deploy` en el CMD del Dockerfile). Si una migracion falla, el container no arranca y los logs mostraran el error.
