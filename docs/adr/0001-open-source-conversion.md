# ADR-0001: Open-Source Conversion

- **Status**: Accepted
- **Date**: 2026-09-08

## Context

The private "KZ Game Hub" (a Turborepo/pnpm monorepo: `apps/web` Next.js, `apps/api` NestJS + Socket.io, `packages/types`, `packages/database` Prisma, `packages/config`) is being released publicly so others can fork, deploy, and add their own games. It currently ships 13 game types plus a leaderboard module, depends on PostgreSQL for Sounds Fishy questions and Who Am I words, carries ~35MB of detective-club image assets, and has a Plesk/FTP-specific deploy pipeline. The goal is a lighter, DB-less, easy-to-deploy, easy-to-extend codebase.

## Decision

- Rename the project **Party Games Hub** (MIT license).
- Ship **5 games**: Who Know?, Tic-Tac-Toe (with variants, see ADR-0004), Rock Paper Scissors, Who Am I, Who First.
- **Remove**: Sounds Fishy, Detective Club, Music Trivia, The Mind, Saboteur, Coup, the Leaderboard module, and the unused `handDuel` i18n key.
- **Remove the database** (ADR-0002) and **rework deployment** (ADR-0006).
- Restructure to **3 packages**: `apps/web`, `apps/api`, `packages/types` (delete `packages/database` and `packages/config`).
- Introduce a **central game registry** in `packages/types` (ADR-0003).
- **English primary** i18n (ADR-0005).
- Public-facing docs: `README.md` quickstart, `CONTRIBUTING.md`, `docs/ADDING_A_GAME.md`, `SECURITY.md`, keep `AGENTS.md` and `.agents/skills/create-new-game` (updated to new structure), keep `CONTEXT.md` and ADRs.
- Keep E2E specs only for the 5 kept games plus create/join/lobby flows.
- Full flow: this ADR set → `CONTEXT.md` → spec → tickets → implementation.

## Consequences

- Public contributors can run the project with just Docker or a split deploy — no DB provisioning.
- Removing games/assets shrinks the repo dramatically (detective-club JPGs alone are ~35MB).
- The Plesk/FTP workflow and `dist-plesk` branch strategy are deleted.
- AGENTS.md game lists and skill docs must be updated to reflect the 5-game reality (they are currently stale).