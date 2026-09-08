---
name: create-new-game
description: Use this skill when the user asks to "create a new game", "add a game", or "build a new mini-game" for the Party Games Hub platform. It guides you through the full-stack process of scaffolding and wiring up a new game using the established Socket.io + Zustand architecture, including privacy hardening and server-authoritative state.
---

# Create New Game - Party Games Hub

> Before writing code, ALWAYS use the create-implementation-plan skill to plan the specific game logic with the user.

This project is a monorepo with 3 packages: `apps/web` (Next.js), `apps/api` (NestJS + Socket.io), `packages/types` (shared types + `GAME_REGISTRY`). All game state is **in-memory — no database**.

## File structure

```
packages/types/
  core.ts                  (Modify) Add GameType + SOCKET_EVENTS + RoomState optional field
  registry.ts              (Modify) Register your game in GAME_REGISTRY — drives lobby + views + settings
  <game>.ts                (Create) Game-specific state interface

apps/api/src/games/
  games.gateway.ts         (Modify) Add @SubscribeMessage handlers for your events
  games.service.ts         (Modify) Inject + delegate to your service (create/assignRoles/reset/remap/hooks)
  <game>/                  (Create) <game>.service.ts + <game>.service.spec.ts engine

apps/web/src/
  store/useGameStore.ts    (Modify) Add emit actions + socket listeners
  components/games/<game>/ (Create) <Game>View.tsx + <Game>Rules.tsx + <Game>Settings.tsx (if settings)
  i18n/dictionaries/       (Modify) schema.ts (interface) + en.ts (primary) + th.ts (secondary)
```

## Step 1 — Types & registry

1. Create `packages/types/src/<game>.ts` with your game's state interface.
2. Edit `packages/types/src/core.ts`:
   - Add your game to the `GameType` enum.
   - Add an optional `<game>State` field to `RoomState`.
   - Add your events to `SOCKET_EVENTS`.
3. Edit `packages/types/src/registry.ts` — **this is the key step**:
   - Add an entry to `GAME_REGISTRY` with `gameType`, `slug`, `nameKey`, `rulesTabKey`, `descKey`, `icon`, `color`/`hoverColor`/`textColor`, `order`, `minPlayers`, `hasSettings`, `apiService`, `webView`, `webSettings` (if `hasSettings`), `rulesComponent`.
   - Optional `variants` array (see Tic-Tac-Toe: `normal`/`gobbler`/`ultimate`) → the lobby automatically shows a variant picker.
   - The registry is the single source of truth: `HomeView` renders the lobby grid, `GameViewManager` resolves `gameType` → view via `getGameViewName`, `GameSettingsManager` renders settings via `webSettings`.
4. Run `pnpm build --filter=@repo/types`.

## Step 2 — Server-side engine

1. Create `apps/api/src/games/<game>/<game>.service.ts` + `*.spec.ts`.
   - **MUST USE** `PrivateStateService` for sensitive/private data — emit via `server.to(socketId)`, NEVER in broadcast `RoomState`.
   - **MUST USE** `RoomTimerService` for timers — never raw `setInterval`/`setTimeout`.
2. Inject your service into `apps/api/src/games/games.service.ts` and wire it:
   - `createRoom` — init state.
   - `assignRoles` — delegate role assignment.
   - `resetGame` — reset state.
   - `joinRoom`/`remapSocketId` — remap reconnecting players across your state.
   - `runDisconnectHooks` — handle mid-game disconnects.
3. Add `@SubscribeMessage` handlers in `apps/api/src/games/games.gateway.ts` (extract `socket.data.roomId` + `socket.id`).
4. Register the service in `apps/api/src/games/games.module.ts`.

## Step 3 — Client-side state

1. In `apps/web/src/store/useGameStore.ts`:
   - Add emit actions: `myGameMakeMove(data) → socket.emit(SOCKET_EVENTS.MY_GAME_MAKE_MOVE, data)`.
   - Add listeners in `setupListeners()` for private events (e.g. role assigned). Public `RoomState` is auto-mirrored to the store.

## Step 4 — Client-side UI

1. Create `<Game>View.tsx` reading `room.<game>State` from `useGameStore()` — Tailwind + Framer Motion + lucide-react.
2. Create `<Game>Rules.tsx` for the rules modal.
3. Create `<Game>Settings.tsx` only if your game has configurable settings — set `hasSettings: true` + `webSettings` in the registry.
4. **No wiring needed in HomeView / GameViewManager / GameSettingsManager** — the registry does it automatically.

## Step 5 — Localization

1. `apps/web/src/i18n/dictionaries/schema.ts` — add keys to the `Dictionary` interface (`lobby.gameNames`, `rules.modal.tabs`, `rules.lobby` desc, and a `game<Game>` block).
2. `en.ts` (primary) + `th.ts` (secondary) — add the matching translations. Keep `en.ts` in sync with `schema.ts` exactly (TypeScript enforces it).

## Step 6 — Tests

1. Unit: `apps/api/src/games/<game>/<game>.service.spec.ts` for the engine.
2. E2E: `apps/web/e2e/<game>.spec.ts` using `createRoom(page, name, 'Your Game')` (or `createRoomWithVariant` for variants) + `joinRoom`.
3. The registry integrity test `apps/api/src/games/game-registry.spec.ts` asserts every registered game has a view, settings (if declared), api service, and matching i18n keys — run it after registering.

## Constraints & Rules

- **Server-Authoritative**: client NEVER mutates state directly. Emit action → server processes → broadcasts `room_state_updated` / private emits.
- **No Direct API calls**: WebSocket-only for game logic — no new REST `@Controller` classes.
- **Single Root `.env`**: one root `.env` feeds all apps — do NOT create per-app `.env` files.
- **PrivateStateService + RoomTimerService**: MUST USE both — never broadcast secrets, never manage raw timers.
- **No database**: all game state is in-memory. No Prisma, no persistence.
- After any `packages/types` change, rebuild: `pnpm build --filter=@repo/types`.