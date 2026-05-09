# Arquitectura de Produccion

## Stack

| Componente | Tecnologia | Puerto |
|------------|-----------|--------|
| Reverse Proxy / TLS | Caddy 2 (Alpine) | 80, 443 |
| Backend | Node 24 + Express 5 + Prisma | 4000 (interno) |
| Frontend | Next.js 16 (standalone) | 3000 (interno) |
| Base de datos | PostgreSQL 16 (Alpine) | 5432 (interno) |
| Container Registry | GitHub Container Registry (GHCR) | — |
| CI/CD | GitHub Actions | — |
| VPS | Hostinger KVM2, Ubuntu | — |

## Diagrama de red

```
Internet
   │
   ▼
┌──────────┐
│  Caddy    │  :80/:443  (auto-HTTPS, reverse proxy)
│  (edge)   │
└────┬──────┘
     │
     ├── /api/*  ──►  Backend  :4000  (Node + Express + Prisma)
     │                   │
     └── /*      ──►  Frontend :3000  (Next.js standalone)
                         │
                    ┌────┴─────┐
                    │ Postgres  │  :5432  (red interna, sin acceso publico)
                    │   16      │
                    └──────────┘
```

## Redes Docker

| Red | Servicios | Acceso publico |
|-----|-----------|---------------|
| `edge` | Caddy, Backend, Frontend | Si (solo via Caddy) |
| `internal` | Backend, Postgres | No |

- Caddy es el unico servicio expuesto a Internet.
- Postgres solo es accesible desde la red `internal`.
- Backend esta en ambas redes: recibe requests de Caddy y se conecta a Postgres.

## Volumenes

| Volumen | Contenedor | Path en VPS |
|---------|-----------|-------------|
| `postgres_data` | Postgres | Docker managed |
| Backups | Postgres (bind) | `/home/deploy/backups` |
| Uploads | Backend (bind) | `/home/deploy/uploads` |
| Certs AFIP | Backend (bind, read-only) | `/home/deploy/certs` |
