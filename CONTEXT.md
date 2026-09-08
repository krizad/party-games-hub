# CONTEXT — Party Games Hub

Open-source, real-time multiplayer party games you play online with friends. A fork-ready evolution of the private "KZ Game Hub" (see ADR-0001).

## Glossary

- **Party Games Hub** — the public name of this project. Replacement for the private name "KZ Game Hub".
- **Game** — a playable real-time party game. Games are server-authoritative: clients emit actions, the server processes them, and a broadcast `room_state_updated` mirrors the state back. Games never persist state during play.
- **Game variant** — an alternate ruleset of an existing game (e.g. Tic-Tac-Toe vs Gobbler vs Ultimate Tic-Tac-Toe). A variant keeps its own engine; it is only grouped with its parent game in the lobby/registry.
- **Game registry** — the single source of truth in `packages/types` that lists every game, its metadata, variants, and the config both web and api consume (see ADR-0003).
- **Room** — a unit of play. One room runs one game type (with a chosen variant). Identified by a join code.
- **Host** — the player who creates the room. Host rotation and reconnection are supported via `UserState.hasBeenHost` / `connected`.
- **Private data** — role/secret-word payloads sent only to the owning socket via `role_assigned`, never in the broadcast `RoomState`.
- **DB-less** — the project runs without a database; all game data is in-memory or embedded in code (see ADR-0002).

## Kept games

| Game | Type key | Notes |
| --- | --- | --- |
| Who Know? | `who-know` | Host-input word game, roles Host/Know/Unknow, ≥4 players |
| Tic-Tac-Toe | `tic-tac-toe` | 1 game with variants: `normal`, `gobbler`, `ultimate` (see ADR-0004) |
| Rock Paper Scissors | `rps` | In-memory, rounds |
| Who Am I | `who-am-i` | 4 word modes; AI mode optional (see ADR-0007) |
| Who First | `who-first` | In-memory |

## Removed games

Sounds Fishy, Detective Club, Music Trivia, The Mind, Saboteur, Coup. Leaderboard module (not a game) removed. See ADR-0001.

## Architecture invariants

- **WebSocket-only backend**: Socket.io events via `GamesGateway`. Only REST endpoint is `GET /health`.
- **In-memory game state**: `Map<string, RoomState>` inside `GamesService`. No DB persistence during play.
- **Server-authoritative**: Zustand store (`useGameStore`) is a read-only mirror.
- **Adding a game** touches the registry, gateway, service, module, store, and views — see `docs/ADDING_A_GAME.md`.

## ADRs

- `docs/adr/0001-open-source-conversion.md` — name, license, game cuts
- `docs/adr/0002-remove-database.md` — Prisma/PostgreSQL removal, embedded data
- `docs/adr/0003-game-registry.md` — central registry in `packages/types`
- `docs/adr/0004-tic-tac-toe-variants.md` — TTT family as one game with variants
- `docs/adr/0005-i18n-english-primary.md` — en default, th secondary
- `docs/adr/0006-deployment.md` — docker compose + Railway/Render/Fly split
- `docs/adr/0007-who-am-i-ai-optional.md` — Gemini optional, embedded words