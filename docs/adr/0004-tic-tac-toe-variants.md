# ADR-0004: Tic-Tac-Toe Family as One Game with Variants

- **Status**: Accepted
- **Date**: 2026-09-08

## Context

The repo ships three Tic-Tac-Toe variants as separate `GameType`s with separate engines, states, and events:

- `tic-tac-toe` — classic 3x3 (`TTT_*` events)
- `gobbler` — `GOBBLER_TIC_TAC_TOE`, 3x3 board, SMALL/MEDIUM/LARGE pieces that cover smaller ones, `place` + `movePiece` + `checkWin`
- `ultimate-tic-tac-toe` — `ULTIMATE_TIC_TAC_TOE`, own service, `UTTT_JOIN_SIDE` / `UTTT_MAKE_MOVE` / `UTTT_RESET`

Showing them as three separate lobby entries is redundant for players ("three tic-tac-toe games").

## Decision

- Present the family as **one lobby entry, "Tic-Tac-Toe"**, with a **variant selector** chosen at room creation: `normal` | `gobbler` | `ultimate`.
- This is a **registry/UI grouping only** (ADR-0003). The underlying engines, states, and events of each variant stay separate — **do not refactor or merge the variant logic**. The registry knows each variant and routes creation to the right module.
- Code-structure cleanup is allowed (per user confirmation) — e.g. relocating files into a shared `tic-tac-toe/` directory tree — as long as each variant's logic/events remain intact.

## Consequences

- Cleaner lobby; one entry, three rulesets.
- Room creation passes the variant through `RoomConfig`/registry to the correct engine.
- E2E/i18n/game-name updates are limited to the grouped entry, not three parallel sets.
- Future variants (e.g. 4x4) are added to the registry, not as a new lobby game.