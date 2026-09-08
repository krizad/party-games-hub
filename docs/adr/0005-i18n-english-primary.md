# ADR-0005: i18n English Primary

- **Status**: Accepted
- **Date**: 2026-09-08

## Context

The app supports `th` (default) and `en`. The dictionaries live at `apps/web/src/i18n/dictionaries/` (`schema.ts`, `th.ts`, `en.ts`), with the default language persisted via `useI18nStore` + `useTranslate`. As a public open-source project, the default experience and all documentation should be English; Thai remains a supported secondary language.

## Decision

- `en` becomes the **default and primary** UI language; `th` becomes secondary.
- All public docs (`README.md`, `CONTRIBUTING.md`, `docs/ADDING_A_GAME.md`, `CONTEXT.md`, ADRs) are written in English.
- The registry (ADR-0003) references i18n keys; primary display strings resolve to `en`.
- The default language flag and dictionary shape flip so a fresh visitor lands on English with Thai as an option.

## Consequences

- First-time open-source users see English by default.
- Thai translations remain and are maintained secondarily.
- Any leftover keys with no corresponding game (e.g. `handDuel`) are removed during cleanup (ADR-0001).