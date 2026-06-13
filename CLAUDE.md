# ConnectNear — Developer Guide

## Project Overview
Location-based dating and social discovery web app. Web-only (no mobile apps), no advertisements.

## Monorepo Structure
```
datingweb/
├── apps/
│   ├── frontend/     # Next.js 14 App Router + TailwindCSS + shadcn/ui
│   └── backend/      # NestJS modular monolith
├── packages/
│   └── shared-types/ # Shared TypeScript interfaces
├── infra/
│   ├── nginx/
│   └── docker-compose.yml
├── .env.example      # Copy to .env and fill values
└── CLAUDE.md
```

## Tech Stack
- **Frontend**: Next.js 14, React, TypeScript, TailwindCSS, shadcn/ui, Zustand, next-intl, socket.io-client
- **Backend**: NestJS, TypeORM, PostgreSQL + PostGIS, Redis, Socket.io, Passport.js
- **Storage**: MinIO (S3-compatible)
- **Infra**: Docker Compose, Nginx

## Local Development

### Prerequisites
- Docker Desktop
- Node.js 20+
- pnpm 9+

### First-time setup
```bash
cp .env.example .env
# Edit .env with your values

# Start infrastructure (db, redis, minio)
docker compose -f infra/docker-compose.yml up db redis minio -d

# Install dependencies
pnpm install

# Run migrations
pnpm --filter backend migration:run

# Start dev servers
pnpm dev
```

### Dev servers
- Frontend: http://localhost:3000
- Backend API: http://localhost:4000
- MinIO console: http://localhost:9001

## Backend Module Layout
```
apps/backend/src/modules/
├── auth/         JWT + OAuth (Google, Facebook)
├── users/        Profile CRUD, settings
├── location/     Geolocation, nearby discovery (PostGIS)
├── chat/         1:1 messaging
├── global-chat/  Public channels
├── photos/       Upload, private photo requests
├── notifications/ Real-time + history
├── safety/       Block, report, mute
└── admin/        Dashboard, moderation
```

## API Conventions
- Base URL: `/api/v1/`
- Auth: Bearer JWT in `Authorization` header
- Response envelope: `{ success: true, data: {...} }` or `{ success: false, error: {...} }`
- Dates: ISO 8601 UTC

## Privacy Rules (non-negotiable)
- Never return raw lat/lng coordinates to clients
- Distance is returned as bucketed strings: "< 1 km", "~2 km", "~5 km", "> 10 km"
- Private photos require an approved `photo_request` record to be visible

## Database
- Engine: PostgreSQL 16 + PostGIS 3.4
- ORM: TypeORM with migrations (never `synchronize: true` in production)
- All tables: `uuid` PK, `created_at`, `updated_at`, `snake_case`
- Run migrations: `pnpm --filter backend migration:run`
- Generate migration: `pnpm --filter backend migration:generate -- -n MigrationName`

## WebSocket (Socket.io)
- Gateway: `apps/backend/src/gateway/socket.gateway.ts`
- Redis adapter for pub/sub presence
- Auth: JWT token passed as `auth.token` in socket handshake

## i18n
- Library: `next-intl`
- Locales: `en` (English), `th` (Thai)
- Message files: `apps/frontend/src/i18n/messages/en.json`, `th.json`

## Testing
```bash
pnpm --filter backend test          # unit tests
pnpm --filter backend test:e2e      # e2e tests
```

## Docker (production)
```bash
docker compose -f infra/docker-compose.yml up --build -d
```
