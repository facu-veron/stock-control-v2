# Fase 2 — Dockerfiles

## Archivos a crear

| Archivo | Descripcion |
|---------|-------------|
| `stockcontrol-api/Dockerfile` | Backend: Node 24 Alpine, multi-stage, Prisma, Puppeteer, OpenSSL AFIP |
| `stockcontrol-web/Dockerfile` | Frontend: Node 24 Alpine, multi-stage, Next.js standalone |
| `caddy/Caddyfile` | Reverse proxy con auto-HTTPS y headers de seguridad |
| `docker-compose.prod.yml` | Orquestacion de todos los servicios |

## Backend Dockerfile (`stockcontrol-api/Dockerfile`)

```dockerfile
# ── Stage 1: deps ──
FROM node:24-alpine AS deps
RUN corepack enable && corepack prepare pnpm@latest --activate
WORKDIR /app
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

# ── Stage 2: builder ──
FROM node:24-alpine AS builder
RUN corepack enable && corepack prepare pnpm@latest --activate
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npx prisma generate
RUN pnpm build

# ── Stage 3: runner ──
FROM node:24-alpine AS runner

# Chromium para Puppeteer (generacion de PDFs)
RUN apk add --no-cache \
    chromium nss freetype harfbuzz ca-certificates ttf-freefont

ENV PUPPETEER_SKIP_CHROMIUM_DOWNLOAD=true
ENV PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium-browser

# OpenSSL config para AFIP (SECLEVEL=1, DH 1024-bit)
COPY openssl.cnf /app/openssl-afip.cnf
ENV OPENSSL_CONF=/app/openssl-afip.cnf
ENV NODE_OPTIONS="--tls-cipher-list=DEFAULT:@SECLEVEL=1"

WORKDIR /app

# Copiar solo lo necesario
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./
COPY --from=builder /app/prisma ./prisma

RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001 && \
    chown -R nodejs:nodejs /app
USER nodejs

EXPOSE 4000

CMD ["sh", "-c", "npx prisma migrate deploy && node dist/index.js"]
```

## Frontend Dockerfile (`stockcontrol-web/Dockerfile`)

```dockerfile
# ── Stage 1: deps ──
FROM node:24-alpine AS deps
RUN corepack enable && corepack prepare pnpm@latest --activate
WORKDIR /app
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

# ── Stage 2: builder ──
FROM node:24-alpine AS builder
RUN corepack enable && corepack prepare pnpm@latest --activate
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

ARG NEXT_PUBLIC_API_URL=/api
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL

RUN pnpm build

# ── Stage 3: runner ──
FROM node:24-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

RUN addgroup -g 1001 -S nodejs && \
    adduser -S nextjs -u 1001

COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/public ./public

USER nextjs
EXPOSE 3000

CMD ["node", "server.js"]
```

> **Nota:** El frontend necesita `output: "standalone"` en `next.config.js` para que el build genere un servidor independiente optimizado para Docker.

## Caddyfile (`caddy/Caddyfile`)

```
{
    email {$CADDY_EMAIL}
}

{$DOMAIN} {
    # Security headers
    header {
        Strict-Transport-Security "max-age=31536000; includeSubDomains; preload"
        X-Content-Type-Options "nosniff"
        X-Frame-Options "DENY"
        Referrer-Policy "strict-origin-when-cross-origin"
        Permissions-Policy "geolocation=(), microphone=(), camera=()"
        -Server
    }

    # API → Backend
    handle /api/* {
        reverse_proxy backend:4000
    }

    # Static assets → Frontend (con cache)
    handle /_next/static/* {
        reverse_proxy frontend:3000
        header Cache-Control "public, max-age=31536000, immutable"
    }

    # Todo lo demas → Frontend
    handle {
        reverse_proxy frontend:3000
    }

    encode gzip
}

# Redirect www → apex
www.{$DOMAIN} {
    redir https://{$DOMAIN}{uri} permanent
}
```

## docker-compose.prod.yml

```yaml
services:
  postgres:
    image: postgres:16-alpine
    restart: unless-stopped
    environment:
      POSTGRES_USER: admin
      POSTGRES_PASSWORD: ${DB_PASSWORD}
      POSTGRES_DB: stock_control_db
    volumes:
      - postgres_data:/var/lib/postgresql/data
      - /home/deploy/backups:/backups
    networks:
      - internal
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U admin -d stock_control_db"]
      interval: 5s
      timeout: 5s
      retries: 10

  backend:
    image: ghcr.io/${DOCKER_USERNAME}/stockcontrol-api:${IMAGE_TAG:-latest}
    restart: unless-stopped
    depends_on:
      postgres:
        condition: service_healthy
    environment:
      NODE_ENV: production
      PORT: 4000
      DATABASE_URL: postgresql://admin:${DB_PASSWORD}@postgres:5432/stock_control_db
      JWT_SECRET: ${JWT_SECRET}
      AFIP_MODE: ${AFIP_MODE:-HOMOLOGACION}
      RESEND_API_KEY: ${RESEND_API_KEY:-}
      EMAIL_FROM: ${EMAIL_FROM:-}
      FRONTEND_URL: https://${DOMAIN}
    volumes:
      - /home/deploy/uploads:/app/uploads
      - /home/deploy/certs:/app/certs:ro
    networks:
      - edge
      - internal
    security_opt:
      - no-new-privileges:true
    cap_drop:
      - ALL

  frontend:
    image: ghcr.io/${DOCKER_USERNAME}/stockcontrol-web:${IMAGE_TAG:-latest}
    restart: unless-stopped
    environment:
      NEXT_PUBLIC_API_URL: /api
    networks:
      - edge
    security_opt:
      - no-new-privileges:true
    cap_drop:
      - ALL

  caddy:
    image: caddy:2-alpine
    restart: unless-stopped
    ports:
      - "80:80"
      - "443:443"
    environment:
      DOMAIN: ${DOMAIN}
      CADDY_EMAIL: ${CADDY_EMAIL:-admin@${DOMAIN}}
    volumes:
      - ./caddy/Caddyfile:/etc/caddy/Caddyfile:ro
      - caddy_data:/data
      - caddy_config:/config
    networks:
      - edge

volumes:
  postgres_data:
  caddy_data:
  caddy_config:

networks:
  edge:
  internal:
```
