# ADR-0002: Remove the Database

- **Status**: Accepted
- **Date**: 2026-09-08

## Context

`packages/database` (Prisma + PostgreSQL/MariaDB) is consumed by exactly 4 source files:

- `apps/api/src/health/health.controller.ts` — `prisma.$connect()` health probe
- `apps/api/src/games/leaderboard/leaderboard.service.ts` — `gameResult` CRUD
- `apps/api/src/games/sounds-fishy/sounds-fishy.service.ts` — questions + `query_count`
- `apps/api/src/games/who-am-i/who-am-i.service.ts` — words + Gemini word insert

Sound Fishy and Leaderboard are removed by ADR-0001. Who Am I is kept and needs its word bank. `packages/database` build (`prisma generate && tsc`) runs on any `pnpm build`/`pnpm dev` via turbo `dependsOn: ["^build"]`, and importing `@repo/database` eagerly instantiates `PrismaClient` at import time — a heavy, blocking dependency for a fork-friendly project.

## Decision

- **Delete** `packages/database` entirely (schema, seed, `words.json`, `sounds-fishy-seed.json`, sync scripts).
- Remove `@repo/database` from `apps/api` dependencies and its consumers.
- Remove the DB probe from the health controller (health = process up + `GET /health` responds).
- **Embed the Who Am I word bank in code**: the 738 words / 14 categories from `words.json` become a static TypeScript data module (imported, not fetched). `RANDOM` mode and the category list read from this module instead of Prisma.
- Who Am I `AI_GENERATED` mode stays optional — when `GEMINI_API_KEY` is absent it falls back to the embedded words (ADR-0007). Gemini inserts to Prisma are removed.
- Remove `DATABASE_URL` from `.env.example` and all `db:*` scripts.
- Gameplay remains fully in-memory as today — only the question/word sources change.

## Consequences

- No DB to provision on any platform; docker-compose drops the Postgres service.
- Faster installs/builds; `@prisma/client` no longer generated.
- The Who Am I word bank is now versioned in code — additions go through a PR rather than a seed script.
- `scripts/deploy-api-ftp.mjs` and `scripts/diag-server.js` (which vendor/require the database package) are deleted with ADR-0006.