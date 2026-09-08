# ADR-0006: Deployment — Docker Compose + Platform Split

- **Status**: Accepted
- **Date**: 2026-09-08

## Context

Current deploy tooling is Plesk/FTP-specific: `.github/workflows/deploy.yml` pushes to `main`, runs `scripts/deploy-api-ftp.mjs` (vendors `@repo/database` + `@repo/types`, installs prod deps, copies `.prisma`, zips, FTP uploads, force-pushes a flat bundle to `dist-plesk`), and `scripts/diag-server.js` requires `@repo/database`. `vercel.json` currently ignores Vercel builds on `main`. `docker-compose.yml` only runs a Postgres container. With the DB removed (ADR-0002), all of this is obsolete or broken.

## Decision

- **Delete** the Plesk/FTP workflow, `scripts/deploy-api-ftp.mjs`, `scripts/diag-server.js`, and the `dist-plesk` strategy.
- **`docker-compose.yml`** runs the two apps: `web` (Next.js) + `api` (NestJS/Socket.io) — no Postgres. One `docker compose up` runs the whole hub. Add Dockerfiles for both apps.
- **Split deploy (primary reference)**:
  - `api` → **Railway** (Socket.io is long-lived; a container platform is required — same concept applies to Render or Fly.io). `PORT` and `CORS_ORIGIN` env-driven.
  - `web` → **Vercel** (or any static/Next host) pointed at `NEXT_PUBLIC_API_URL`.
  - `vercel.json` updated so the frontend builds/deploys; the API is NOT expected on Vercel.
- `.env.example` drops `DATABASE_URL`, `SPOTIFY_*`, `YOUTUBE_API_KEY` (Music Trivia removed); keeps `NEXT_PUBLIC_API_URL`, `PORT`, `CORS_ORIGIN`, optional `GEMINI_API_KEY`.
- Docs: `README.md` quickstart covers both paths (docker compose + split deploy).

## Consequences

- Forkers deploy without a DB or FTP host.
- Socket.io on Railway/Render/Fly works with a single container + public port; CORS must include the web origin.
- Vercel handles only the static/Next frontend; the Socket.io server stays on a container platform.
- Removes the vendor/copy-`.prisma`/zip complexity entirely.