# ADR-0007: Who Am I — AI Mode Optional, Embedded Words

- **Status**: Accepted
- **Date**: 2026-09-08

## Context

Who Am I has 4 word modes (`RoomConfig.wordMode`): `HOST_INPUT`, `RANDOM`, `PLAYER_INPUT`, `AI_GENERATED`. Today `RANDOM` and the category list read from `prisma.word` (seeded from `words.json`, 738 words / 14 categories), and `AI_GENERATED` calls Google Gemini (`@google/genai`, `gemini-2.5-flash`, 15s timeout), falling back to DB words when the key is missing or the call fails, and asynchronously inserting generated words into Prisma. With the DB removed (ADR-0002), both paths need a new data source.

## Decision

- **Embed the word bank in code**: the 738 words / 14 categories from `words.json` become a static TypeScript module in the Who Am I package. `RANDOM` mode and the category list (`WHO_AM_I_GET_CATEGORIES` / `WHO_AM_I_CATEGORIES_LIST`) read from this module — no DB.
- **`AI_GENERATED` stays optional**: when `GEMINI_API_KEY` is present, Gemini generates words as today (minus the Prisma insert); when absent (or on API error), it **falls back to the embedded words** so the game always works.
- `HOST_INPUT` and `PLAYER_INPUT` are unchanged (already DB-free).

## Consequences

- Who Am I works with zero configuration out of the box; Gemini is a pure enhancement.
- The word bank is versioned in code — PR-based additions.
- `GEMINI_API_KEY` becomes the only optional external service in the whole hub.
- The async Gemini→Prisma insert is removed entirely.