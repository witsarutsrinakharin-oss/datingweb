FROM node:20-alpine AS deps
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml* ./
COPY apps/backend/package.json ./apps/backend/
RUN pnpm install --frozen-lockfile --filter backend

FROM node:20-alpine AS build
WORKDIR /app
RUN corepack enable
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/apps/backend/node_modules ./apps/backend/node_modules
COPY apps/backend ./apps/backend
COPY package.json pnpm-workspace.yaml ./
RUN pnpm --filter backend build

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
RUN addgroup -S appgroup && adduser -S appuser -G appgroup
COPY --from=build /app/apps/backend/dist ./dist
COPY --from=build /app/apps/backend/migrations ./migrations
COPY --from=deps /app/apps/backend/node_modules ./node_modules
COPY apps/backend/package.json ./
COPY apps/backend/entrypoint.sh ./entrypoint.sh
RUN chmod +x entrypoint.sh
USER appuser
EXPOSE 4000
CMD ["sh", "entrypoint.sh"]
