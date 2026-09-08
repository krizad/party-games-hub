# AGENTS.md — Party Games Hub

## Quick commands

```bash
pnpm install            # pnpm@9.1.0 required, Node >=20.19.0
docker compose up -d --build   # runs web (3000) + api (3001) — no database needed
pnpm dev                # turbo dev (web:3000 + api:3001)
pnpm build              # turbo build (types → api → web)
pnpm -F api test        # run all API tests (Jest)
pnpm -F api test -- --testPathPattern=rps   # single test file
pnpm test:e2e           # run all E2E tests (Playwright)
pnpm test:e2e:ui        # run E2E tests with Playwright UI
pnpm format             # Prettier
```

## Env loading gotcha

A single root `.env` feeds ALL apps. Do NOT create per-app `.env` files — the code won't read them:

| Consumer            | Loading code                                                 |
| ------------------- | ------------------------------------------------------------ |
| `apps/web`          | `next.config.mjs` → `dotenv.config({ path: '../../.env' })`  |
| `apps/api`          | `src/main.ts` → `dotenv.config({ path: '../../../.env' })`   |

Copy `.env.example` to `.env` at the repo root.

## Build order matters

`pnpm dev` depends on `^build` in turbo.json. This means packages build first, then apps. When you change `@repo/types`, run `pnpm build --filter=@repo/types` before the apps will see the changes.

## Architecture constraints

- **WebSocket-only backend**: All communication is via Socket.io events through `GamesGateway`. The only REST endpoint is `GET /health` (with Swagger UI at `/api` in dev). Do not add new `@Controller` classes.
- **In-memory game state**: Room state lives in `Map<string, RoomState>` inside `GamesService`. All game state is fully in-memory — no database. Do not persist game state during play.
- **Server-authoritative**: Client never mutates state directly. Client emits actions → server processes → broadcasts `room_state_updated`. Zustand store (`useGameStore`) is a read-only mirror of server state.
- **Private data**: Roles and secret words are sent via `server.to(socketId).emit('role_assigned')`, NOT in broadcasted `RoomState`. Do not add sensitive fields to broadcast payloads.
- **Single-page frontend**: `apps/web/src/app/page.tsx` is a `"use client"` component that conditionally renders the correct game view based on `room.gameType`. There are no separate routes per game.
- **Reconnection**: `GamesService.joinRoom` remaps socket IDs across ALL game state fields when a player reconnects. `UserState.connected` and `UserState.hasBeenHost` support reconnection and host rotation.

## Adding or changing Socket events — update all 4 locations

1. `packages/types/src/core.ts` — add to `SOCKET_EVENTS` constant
2. `apps/api/src/games/games.gateway.ts` — add `@SubscribeMessage` handler
3. `apps/api/src/games/games.service.ts` — add business logic method
4. `apps/web/src/store/useGameStore.ts` — add listener + action

Missing any one breaks the chain. Also rebuild `@repo/types` after changing event constants.

## Monorepo boundaries

| Package          | What it contains                         | Import rules                     |
| ---------------- | ---------------------------------------- | -------------------------------- |
| `@repo/types`    | All shared types, enums, `SOCKET_EVENTS`, `GAME_REGISTRY` | Imported by both `api` and `web` |
| `apps/web`       | Next.js frontend                         | Must NOT import from `apps/api`  |
| `apps/api`       | NestJS backend                           | Must NOT import from `apps/web`  |

## i18n

Supports `en` (English, default) and `th` (Thai). Key files:

| File                                        | Purpose                                                   |
| ------------------------------------------- | --------------------------------------------------------- |
| `apps/web/src/i18n/dictionaries/schema.ts`  | `Dictionary` interface                                    |
| `apps/web/src/i18n/dictionaries/{th,en}.ts` | Translation dictionaries                                  |
| `apps/web/src/store/useI18nStore.ts`        | Zustand store + persist middleware                        |
| `apps/web/src/hooks/useTranslate.ts`        | `useTranslate()` hook, dot-path keys, param interpolation |

`RoomConfig.language` passes language preference to server for language-aware logic (Who Am I word generation).

## Game module pattern

Each game (`who-know`, `tic-tac-toe`, `rps`, `gobbler`, `who-am-i`, `who-first`, `ultimate-tic-tac-toe`) follows:

- `apps/api/src/games/<game>/` — service class with init/handle/reset logic, plus `*.spec.ts`
- `apps/web/src/components/games/<game>/` — view components + rules modal
- `packages/types/src/<game>.ts` — game-specific state interfaces

`GamesService` delegates to per-game services. `GamesGateway` routes Socket events to `GamesService` methods.

### Game registry

`packages/types/src/registry.ts` exports `GAME_REGISTRY` — the single source of truth for lobby display, game views, and settings. The lobby (`HomeView.tsx`), `GameViewManager.tsx`, and `GameSettingsManager.tsx` all render from the registry; no per-game hardcoding. Variants (e.g. Classic/Gobbler/Ultimate Tic-Tac-Toe) are declared per entry and drive the variant picker. `apps/api/src/games/game-registry.spec.ts` is an integrity test asserting every registered game has a view, settings (if declared), API service, and i18n keys.

### Who Am I — special patterns

Who Am I uses a **generic `game_action` event** with a `GameActionType` discriminator (`SUBMIT_GUESS`, `VOTE_GUESS`, etc.), unlike other games which use per-action events (e.g., `ttt_make_move`). Two category events — `WHO_AM_I_GET_CATEGORIES` / `WHO_AM_I_CATEGORIES_LIST` — use a request-response pattern sent directly to the requesting socket.

4 word modes via `RoomConfig.wordMode`: `HOST_INPUT`, `RANDOM`, `PLAYER_INPUT`, `AI_GENERATED`. The `AI_GENERATED` mode uses Google Gemini (`GEMINI_API_KEY` in `.env`, `@google/genai` package) and falls back to the embedded word bank when the key is absent.

## Tests

API tests use Jest + `@nestjs/testing` `Test.createTestingModule`. Run from `apps/api`:

```bash
pnpm -F api test                          # all tests
pnpm -F api test -- --testPathPattern=rps  # single game
```

No frontend tests exist.

E2E tests use Playwright with Chromium. Config at `apps/web/playwright.config.ts`. Tests live in `apps/web/e2e/`. The config auto-starts the API (port 3001) and web (port 3000) dev servers, or reuses existing ones. Multi-player tests use separate browser contexts to simulate different players in a room.

## Existing agent docs

Detailed docs live in `.agents/rules/`:

- `.agents/rules/agent.md` — identity, behavior guidelines, key file refs
- `.agents/rules/architecture.md` — full architecture with data flow diagram
- `.agents/rules/infrastructure.md` — scripts, ports, deployment
- `.agents/rules/rules.md` — naming, style, do's/don'ts

## AI Agent Workflows & Temp Scripts

- If an AI agent needs to create a temporary script (e.g., Python scripts for bulk finding/replacing code or doing complex modifications), the agent **must create it in the `tmp-script/` directory** at the root of the repository.
- The agent **must also ensure that the `tmp-script/` folder is ignored** by Git.

## Git conventions

- Conventional Commits (`feat:`, `fix:`, `refactor:`, `docs:`, `chore:`)
- Branches: `feature/<name>`, `fix/<name>`, `docs/<name>`

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

When the user types `/graphify`, use the installed graphify skill or instructions before doing anything else.

Rules:

- For codebase questions, first run `graphify query "<question>"` when graphify-out/graph.json exists. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- Dirty graphify-out/ files are expected after hooks or incremental updates; dirty graph files are not a reason to skip graphify. Only skip graphify if the task is about stale or incorrect graph output, or the user explicitly says not to use it.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).

## Agent skills

### Issue tracker

Issues and specs live as local markdown files under `.scratch/<feature-slug>/`. See `docs/agents/issue-tracker.md`.

### Domain docs

Single-context — one CONTEXT.md at the repo root plus docs/adr/. See `docs/agents/domain.md`.
