# ShipOS — multi-stage, non-root, health-checked image.
# Base images are pinned to a minor tag; bump deliberately.
# syntax=docker/dockerfile:1

# ── deps: install with the committed lockfile ────────────────────────────────
FROM oven/bun:1.2-alpine AS deps
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install

# ── build: prisma client + next standalone build ─────────────────────────────
FROM deps AS build
WORKDIR /app
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
# A throwaway database so prisma generate + the build have a valid URL.
ENV DATABASE_URL="file:/app/db/build.db"
RUN mkdir -p db \
 && bunx prisma generate \
 && bun run db:push \
 && cp db/build.db db/template.db \
 && bun run build

# ── runtime: standalone server, non-root, no build tooling ───────────────────
FROM oven/bun:1.2-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    DATABASE_URL="file:/data/shipos.db"

RUN addgroup -S app && adduser -S -G app app \
 && mkdir -p /data && chown -R app:app /data

# `bun run build` already copies .next/static and public into .next/standalone.
COPY --chown=app:app --from=build /app/.next/standalone ./
COPY --chown=app:app --from=build /app/.next/static ./.next/static
COPY --chown=app:app --from=build /app/public ./public
COPY --chown=app:app --from=build /app/db/template.db ./db/template.db
COPY --chown=app:app docker-entrypoint.sh ./docker-entrypoint.sh
RUN chmod +x ./docker-entrypoint.sh

USER app
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=25s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/ >/dev/null 2>&1 || exit 1

ENTRYPOINT ["./docker-entrypoint.sh"]
