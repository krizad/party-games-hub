# Contributing to Party Games Hub

Thanks for your interest in contributing! This project is intentionally small and fork-friendly — every game is registered in one place, so contributing a new game or improving an existing one should feel mechanical.

## Code of conduct

Be kind and constructive. This is a hobby project for playing games with friends — keep it fun for everyone.

## What we welcome

- **New games** — follow [docs/ADDING_A_GAME.md](docs/ADDING_A_GAME.md). If your game needs an external API, prefer making it optional (like Who Am I's AI mode) so the project still runs without keys.
- **Bug fixes** — small, focused fixes with a test where practical.
- **Polish** — translations, UI, docs.

## Project conventions

- **Monorepo** with pnpm workspaces + Turborepo. Only 3 packages: `apps/web`, `apps/api`, `packages/types`.
- **Server-authoritative**: clients never mutate state directly. They emit Socket.io events → the server processes → broadcasts `room_state_updated`.
- **No database**: all game state is in-memory. Don't introduce persistence during play.
- **Central registry**: a game isn't "added" until it has an entry in `GAME_REGISTRY` (`packages/types/src/registry.ts`), and the integrity test in `apps/api/src/games/game-registry.spec.ts` must pass.
- **i18n**: English is primary, Thai secondary. Add all new strings to both `en.ts` and `th.ts` (and `schema.ts`).

## Getting started

```bash
pnpm install
pnpm dev          # web :3000 + api :3001
```

Copy `.env.example` to `.env` first if you need custom ports or the optional Gemini key.

## Branch + commit style

- Conventional Commits: `feat:`, `fix:`, `refactor:`, `docs:`, `chore:`.
- Branch names: `feature/<name>`, `fix/<name>`, `docs/<name>`.

## Before opening a PR

```bash
pnpm build                # types + api (typechecks specs) + web
pnpm -F api test          # unit tests + registry integrity test
pnpm test:e2e             # Playwright E2E (needs ports 3000/3001 free)
pnpm format               # Prettier
```

## Reviewing

Keep changes scoped. A new game should ship with: an engine service + spec, a view component (+ rules, and settings only if the game has options), registry entry, i18n keys, and at least one E2E spec. The registry integrity test will remind you if you missed one.