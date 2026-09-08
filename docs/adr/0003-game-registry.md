# ADR-0003: Central Game Registry

- **Status**: Accepted
- **Date**: 2026-09-08

## Context

Today, adding a game requires editing 8–10 scattered locations:

1. `packages/types/src/core.ts` — `GameType` enum, `SOCKET_EVENTS`, `RoomState` field
2. `apps/api/src/games/games.gateway.ts` — `@SubscribeMessage` handlers
3. `apps/api/src/games/games.service.ts` — inject, `createRoom` init, `assignRoles`, `resetGame`, `remapSocketId`, `runDisconnectHooks`
4. `apps/api/src/games/games.module.ts` — provider registration
5. `apps/web/src/store/useGameStore.ts` — emits + listeners
6. `apps/web/src/components/lobby/HomeView.tsx` — hardcoded button grid + `getGameName()` switch
7. `apps/web/src/components/lobby/GameViewManager.tsx` — gameType → view map
8. `apps/web/src/components/lobby/GameSettingsManager.tsx` — settings map
9. `apps/web/src/i18n/dictionaries/{schema,th,en}.ts` — game names, rule tabs, per-game sections
10. E2E helpers

This makes "add a game" a memorized checklist with high chance of missing a spot.

## Decision

- Create a **central game registry** in `packages/types` — the single import point for both web and api.
- The registry defines, per game: the `GameType`, display metadata (name keys, tagline, description, icon), lobby ordering, **variants** (per ADR-0004), whether it supports settings, and which view/settings components map to it (web) plus which service module implements it (api).
- The lobby (`HomeView`) renders the game grid from the registry instead of hardcoded buttons; `GameViewManager` and `GameSettingsManager` look up the registry.
- i18n stays keyed by stable registry IDs, not by a hand-maintained parallel list.
- New games register once in the registry; wiring docs live in `docs/ADDING_A_GAME.md`.

## Consequences

- Adding a game collapses to one declaration plus the game's own module/view/store files.
- The registry is the authoritative list — no more stale game lists across AGENTS.md/views/i18n drifting apart.
- Removing the DB-cut games (ADR-0001) becomes a registry edit rather than surgical deletion across 8 files.
- Existing per-game engines stay untouched; the registry only groups and exposes them.