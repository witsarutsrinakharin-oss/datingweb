# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

ConnectNear — location-based dating and social discovery web app. Web-only, no ads.

## Monorepo

pnpm workspaces. Two apps, one planned package:

```
apps/backend/    NestJS modular monolith
apps/frontend/   Next.js 14 App Router
packages/        (shared-types — not yet scaffolded)
infra/           Docker Compose + Nginx config
```

## Commands

```bash
# Infrastructure (run first — DB, Redis, MinIO must be up before backend starts)
docker compose -f infra/docker-compose.yml -f infra/docker-compose.dev.yml up db redis minio -d

# Install all workspace deps
pnpm install

# Database migrations
pnpm --filter backend migration:run
# Generate requires -d flag and output path:
pnpm --filter backend migration:generate -- -d src/shared/database/data-source.ts migrations/<MigrationName>
pnpm --filter backend migration:revert

# Dev servers (both apps)
pnpm dev

# Individual apps
pnpm --filter backend dev   # :4000
pnpm --filter frontend dev  # :3000

# Lint
pnpm lint                          # all workspaces
pnpm --filter backend lint         # backend only (eslint --fix)
pnpm --filter frontend lint        # frontend only (next lint)

# Tests
pnpm --filter backend test                    # unit (jest, rootDir=src, *.spec.ts)
pnpm --filter backend test:e2e               # e2e (test/jest-e2e.json)
pnpm --filter backend test -- --testPathPattern=auth   # single module

# Production build (Docker)
docker compose -f infra/docker-compose.yml up --build -d
```

Dev services:
- Frontend: http://localhost:3000
- Backend API: http://localhost:4000/api/v1
- MinIO console: http://localhost:9001 (credentials from `.env`)

## Backend Architecture

NestJS modular monolith. Every module follows: `controller → service → repository (TypeORM)`.

```
src/
├── modules/
│   ├── auth/          JWT + OAuth. Strategies: jwt, google, facebook (Passport)
│   ├── users/         User entity, UserSettings entity, profile CRUD
│   ├── location/      Upsert/remove coords, nearby discovery
│   ├── chat/          Conversation + Message entities, 1:1 messaging
│   ├── global-chat/   Channel + GlobalChatMessage entities, 5 channels auto-seeded
│   ├── photos/        Photo + PhotoRequest entities, MinIO upload
│   ├── notifications/ Notification entity, list/mark-read
│   ├── safety/        Block + Report entities
│   └── admin/         Orchestrates users/safety/global-chat for moderation
├── gateway/
│   └── socket.gateway.ts   Single Socket.io gateway for all real-time events
└── shared/
    ├── database/      TypeORM config + DataSource (for CLI migrations)
    ├── redis/         Global REDIS_CLIENT token (ioredis), inject with @Inject(REDIS_CLIENT)
    ├── storage/       StorageService wrapping MinIO client
    ├── guards/        JwtAuthGuard, RolesGuard
    ├── decorators/    @CurrentUser(), @Roles()
    └── filters/       GlobalExceptionFilter
```

**Auth token storage in Redis:**
- `refresh:<userId>` → refresh token string (7d TTL) — checked on every token refresh, deleted on logout
- `reset:<token>` → userId (1h TTL) — used for password reset flow

**Known gaps:**
- `forgotPassword()` in `auth.service.ts` — stores reset token in Redis, returns it, but does **not** send email. Wire up SMTP here.
- `user:<id>` Socket.io room is **not** auto-joined on connect. Clients must emit a `join` to `user:<userId>` after connect to receive personal notifications via `emitToUser()`.
- `migration:generate` script in `package.json` is missing the `-d` flag — use the corrected command above.

## Frontend Architecture

Next.js 14 App Router. UI: Radix UI primitives + Tailwind CSS + `class-variance-authority`/`clsx`/`tailwind-merge` (shadcn-style). Icons: `lucide-react`. Dates: `date-fns`.

Route groups:

```
src/app/
├── (auth)/        login, register, forgot-password — no auth required, shared auth layout
├── (main)/        dashboard, nearby, chat, global-chat, profile/[id], settings, notifications
│                  — auth-gated in (main)/layout.tsx, shared Navbar
├── auth/          oauth-callback — reads ?token=&refresh= from OAuth redirect
└── admin/         admin-only reports queue, role check done client-side
```

**State management (Zustand):**
- `src/store/auth.store.ts` — user, accessToken, refreshToken. Uses `persist` middleware (key `auth-store`) **and** manually duplicates tokens to `localStorage` keys `access_token`/`refresh_token` so the Axios and Socket.io clients can read them outside React.
- `src/store/notifications.store.ts` — notifications list + unreadCount, fed by Socket.io `notification` event.

**API client** (`src/lib/api.ts`): Axios instance, reads `access_token` from localStorage on every request, auto-refreshes on 401 via interceptor.

**Socket client** (`src/lib/socket.ts`): singleton `io()` instance, reads `access_token` from localStorage for `auth.token` in handshake. Call `connectSocket()` after login, `disconnectSocket()` on logout.

## API Conventions

- Prefix: `/api/v1/`
- Auth: `Authorization: Bearer <access_token>`
- Response envelope: `{ success: true, data: {...} }` / `{ success: false, error: { code, message } }`
- Pagination (cursor-based): `?cursor=<ISO date>` for messages
- Dates: ISO 8601 UTC

## Real-time (Socket.io)

Single gateway at `apps/backend/src/gateway/socket.gateway.ts`. Authenticated via JWT on handshake.

Room naming conventions:
- `conversation:<id>` — 1:1 chat, joined by client with `join_conversation` event
- `channel:<id>` — global chat channel, joined by client with `join_channel` event
- `user:<id>` — personal notifications room (used by `emitToUser()` helper), **not yet auto-joined on connect** — clients must join this room explicitly or use direct socket targeting

Redis adapter (`@socket.io/redis-adapter`) is initialised in `afterInit`. The single Redis client is `.duplicate()`d for pub/sub.

## Database

PostgreSQL 16 + PostGIS 3.4. TypeORM with explicit migrations — `synchronize` is always `false`.

Migration file: `apps/backend/migrations/1700000000000-InitialSchema.ts` — creates all 14 tables.

DataSource for CLI: `apps/backend/src/shared/database/data-source.ts` (loads `.env` from repo root).

All tables: `uuid` PK via `gen_random_uuid()`, `created_at`, `updated_at`, `snake_case` column names.

## Privacy Rules (non-negotiable)

- **Never** return raw `lat`/`lng` to any client response.
- Distance is always a bucketed string: `"< 1 km"`, `"~2 km"`, `"~5 km"`, `"~10 km"`, `"> 10 km"`. Logic lives in `location.service.ts` (`bucketDistance`).
- Coordinates stored rounded to 4 decimal places (~11 m precision).
- Private photos (`photos.is_private = true`) are only served to a viewer who has an `approved` row in `photo_requests` for that owner. The check is in `PhotosService.getUserPhotos()`.

## i18n

`next-intl`. Locale resolved from `locale` cookie (falls back to `en`).
Message files: `apps/frontend/src/i18n/messages/en.json` and `th.json`.
Config: `apps/frontend/src/i18n/request.ts`.

## Environment

Copy `.env.example` → `.env`. Required variables documented there. Key groups: `POSTGRES_*`, `REDIS_*`, `JWT_SECRET`, `JWT_REFRESH_SECRET`, `GOOGLE_*`, `FACEBOOK_*`, `MINIO_*`, `SMTP_*`.

**Frontend env vars** (prefix `NEXT_PUBLIC_`, set in `apps/frontend/.env.local` for local dev):
- `NEXT_PUBLIC_API_URL` — backend base URL (defaults to `http://localhost:4000`)
- `NEXT_PUBLIC_WS_URL` — Socket.io server URL (defaults to `http://localhost:4000`)

**OAuth prerequisite:** `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET` require a GCP Console project. `FACEBOOK_APP_ID`/`FACEBOOK_APP_SECRET` require a Meta for Developers app. Neither works until credentials are registered externally.


## Object Storage

`StorageService` (`shared/storage/storage.service.ts`) wraps MinIO. Public files go under `public/` prefix (bucket policy allows `s3:GetObject`), private files under `private/`. Private photo URLs must go through `getPresignedUrl()` — never expose the raw key to clients.
