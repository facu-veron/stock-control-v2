# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

Stock Control is a multi-tenant inventory and sales management SaaS for Argentine businesses, with AFIP (Argentine tax agency) electronic invoice integration, MercadoPago/Stripe payments, and role-based access (ADMIN, EMPLOYEE).

## Monorepo Structure

pnpm workspace with two packages:
- `stockcontrol-api/` — Express.js 5 + Prisma + PostgreSQL backend
- `stockcontrol-web/` — Next.js 16 (App Router) + React 19 frontend

## Commands

### Backend (`stockcontrol-api/`)
```bash
npm run dev              # tsx watch hot reload
npm run build            # compile TypeScript to dist/
npm run test             # Jest with coverage
npm run type-check       # tsc --noEmit

npm run prisma:generate  # regenerate Prisma client after schema changes
npm run prisma:migrate   # create + apply migrations
npm run prisma:studio    # open Prisma Studio GUI
npm run prisma:seed      # run seed script
```

### Frontend (`stockcontrol-web/`)
```bash
npm run dev              # Next.js dev server
npm run build            # production bundle
npm run lint             # ESLint
```

## Architecture

### Backend

Feature-based module structure under `src/modules/`: each module (auth, products, sales, customers, suppliers, employees, categories, afip, dashboard, settings) contains controllers, use-cases, and repositories.

Key layers:
- **Controllers**: parse HTTP requests, call use-cases, return responses
- **Use-cases**: business logic, orchestrate repositories
- **Repositories**: Prisma queries, always scope by `tenantId` for multi-tenant isolation

Auth uses JWT. All protected routes go through auth middleware that extracts `tenantId` and `userId` from the token.

### Frontend

Next.js App Router under `src/app/`. Two main route groups:
- `(public)/` — landing page, auth
- `(app)/dashboard/` — protected app routes (products, sales, customers, suppliers, employees, categories, settings/afip)

Key patterns:
- Server components by default; client components use `"use client"` where needed (forms, interactive tables)
- API calls go through a centralized fetch wrapper in `src/lib/`
- Forms: React Hook Form + Zod validation
- Tables: TanStack React Table
- UI components: shadcn/ui (Radix UI primitives + Tailwind)
- Global state: Zustand
- Notifications: Sonner toasts

### Database

PostgreSQL via Prisma ORM. Core models:

| Model | Purpose |
|---|---|
| `Tenant` | Root multi-tenant entity; holds currency, AFIP, payment configs |
| `User` | ADMIN or EMPLOYEE role, scoped to a Tenant |
| `Product` | Inventory items with stock tracking, categories, suppliers, tags |
| `Sale / SaleItem` | Sales transactions and line items |
| `Customer` | Buyers with tax status and credit terms |
| `AfipCredential / AfipToken` | AFIP WSAA/WSFE certificate-based auth for electronic invoices |
| `MPCredential / MPPayment` | MercadoPago payment integration |
| `StockMovement` | Audit log for inventory changes |
| `DailySummary` | Pre-computed daily metrics for the dashboard |

Every query that touches business data must include `tenantId` in the `where` clause.

### AFIP Integration

Uses SOAP clients (`soap` package) against WSAA (authentication) and WSFE (electronic invoicing) services. Certificates are managed via `node-forge`. Invoice PDFs are generated with Puppeteer.

## Environment Variables

Required in `stockcontrol-api/.env` (see `.env.example`):
- `DATABASE_URL` — PostgreSQL connection string
- `JWT_SECRET`
- `RESEND_API_KEY` — transactional email
- AFIP, Stripe, and MercadoPago credentials as needed

## TypeScript Config

Both packages use strict TypeScript (ES2023 target) with path alias `@/*` mapping to `src/*`.
