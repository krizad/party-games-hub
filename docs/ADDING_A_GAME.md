# Adding a new game

This guide walks you through adding a game to Party Games Hub. Thanks to the central **game registry**, the whole process is mechanical — a new game is a self-contained module plus one registry entry.

If you prefer, the `create-new-game` agent skill (`.agents/skills/create-new-game/SKILL.md`) automates this exact checklist.

## Overview

Every game touches **4 areas**:

1. **`packages/types`** — the shared types + your registry entry.
2. **`apps/api`** — the game engine (server-authoritative state + logic).
3. **`apps/web`** — the view component (+ rules modal, + settings if your game has options).
4. **i18n + tests** — English/Thai strings, an engine spec, and an E2E spec.

Because the lobby grid, view routing, and settings are all driven by `GAME_REGISTRY`, you do **not** touch `HomeView`, `GameViewManager`, or `GameSettingsManager`.

## 1. Shared types (`packages/types`)

- `src/core.ts` — add a value to the `GameType` enum and any `SOCKET_EVENTS` your game uses.
- `src/<game>.ts` — define your game's state interface (e.g. `<Game>State`).
- `src/index.ts` — export the new file.
- `src/registry.ts` — add an entry to `GAME_REGISTRY`:

```ts
{
  gameType: GameType.YOUR_GAME,
  slug: 'your-game',
  nameKey: 'yourGame',            // lobby.gameNames.yourGame
  rulesTabKey: 'yourGame',        // rules.modal.tabs.yourGame
  descKey: 'yourGameDesc',        // rules.lobby.yourGameDesc
  icon: '🎲',
  color: '#f472b6',
  hoverColor: '#ec4899',
  textColor: 'text-white',
  order: 5,                       // position in the lobby grid
  minPlayers: 2,
  hasSettings: false,             // true if you render a settings panel in the lobby
  apiService: 'YourGameService',
  webView: 'YourGameView',
  webSettings: 'YourGameSettings', // only when hasSettings
  rulesComponent: 'YourGameRules',
}
```

> **Variants**: if your game has variants (like Tic-Tac-Toe → Classic / Gobbler / Ultimate), declare a `variants` array on the entry — each `{ id, gameType, nameKey, slug, apiService, webView }`. The lobby automatically shows a variant picker at room creation.

> **Important**: after changing any file in `packages/types`, run `pnpm build --filter=@repo/types` so both apps see the new types.

## 2. API engine (`apps/api`)

- Create `apps/api/src/games/<slug>/<slug>.service.ts` — a class implementing `init`/`handle`/`reset` logic operating on your state field inside `RoomState`. It is **injected** into `GamesService`.
- Add `@SubscribeMessage` handlers in `apps/api/src/games/games.gateway.ts` for each of your events.
- Wire it into `apps/api/src/games/games.service.ts` (constructor param, `createRoom` init, `assignRoles`, `resetGame`, `remapSocketId` on reconnect, `runDisconnectHooks`).
- Register the service provider in `apps/api/src/games/games.module.ts`.

**Rules**:
- State is **server-authoritative** and in-memory. Do not touch a database.
- Private data (roles, secret words) must go through `PrivateStateService` and be emitted to the individual socket — never in the broadcast `room_state_updated`.
- Room timers use `RoomTimerService`.

## 3. Web view (`apps/web`)

- Create `apps/web/src/components/games/<slug>/<slug>View.tsx` (+ `<slug>Rules.tsx`, + `<slug>Settings.tsx` when `hasSettings`). Look at an existing game (e.g. `rps`) for the pattern.
- Add emit actions + socket listeners in `apps/web/src/store/useGameStore.ts` for each of your events.

That's it — the registry wires the view into `GameViewManager` and settings into `GameSettingsManager` automatically.

## 4. i18n + tests

- **i18n**: add your strings to `apps/web/src/i18n/dictionaries/schema.ts` (the `Dictionary` interface), `en.ts` (primary) and `th.ts` (secondary). At minimum: `lobby.gameNames.<key>`, `rules.modal.tabs.<key>`, `rules.lobby.<key>Desc`, and a `game<Game>` block.
- **Unit test**: `apps/api/src/games/<slug>/<slug>.service.spec.ts` covering your engine logic.
- **E2E**: `apps/web/e2e/<slug>.spec.ts` using the `createRoom`/`joinRoom` helpers in `apps/web/e2e/helpers.ts` (use `createRoomWithVariant` if your game is a variant).

## Verify

```bash
pnpm build --filter=@repo/types && pnpm -F api test   # includes registry integrity test
pnpm -F web build
pnpm test:e2e
```

The registry integrity test (`apps/api/src/games/game-registry.spec.ts`) checks that every registered game has a view component, settings (when declared), an API service, matching i18n keys, and that every declared variant resolves to a real engine — so if you forgot a step, it will tell you.