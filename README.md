# 🎮 Party Games Hub

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue.svg)](https://www.typescriptlang.org/)
[![pnpm](https://img.shields.io/badge/pnpm-9-orange.svg)](https://pnpm.io)
[![Next.js](https://img.shields.io/badge/Next.js-14-black.svg)](https://nextjs.org)
[![Socket.io](https://img.shields.io/badge/Socket.io-4-white.svg)](https://socket.io)

> **▶ Live demo:** [game-hub.krizad.com](https://game-hub.krizad.com) — open a room, share the code, and play with friends.

A collection of real-time party games you can play with friends over the internet — no accounts, no database, just open a room and share the code.

Built as a **fork-friendly open-source project**: every game is registered in one central registry, so adding a new game touches a small, predictable set of files.

## 🎲 Games

| Game | Players | Description |
| --- | --- | --- |
| 🕵️ **Who Know?** | 4+ | The host picks a word; others guess who knows the true meaning. Vote out the bluffer! |
| ❌⭕️ **Tic-Tac-Toe** | 2 | Classic 3×3. Pick a version at room creation: **Classic**, **Gobbler** (stack pieces of different sizes), or **Ultimate** (9 boards inside a board). |
| ✌️✊✋ **Hand Duel** | 2 | Rock–Paper–Scissors with round-robin or all-at-once modes and configurable "best of". |
| 🤔❓ **Who Am I** | 2+ | Guess the word on your head. Host, random, or player-written words — plus an optional AI-generated mode. |
| 🛎️ **Who First** | 2+ | Race to press the button first when the prompt matches. |

## ✨ Features

- **No accounts, no database** — room code + display name is all you need. All game state is in-memory.
- **Real-time** via Socket.io (WebSocket-only backend, server-authoritative).
- **Bilingual** — English (default) and Thai.
- **One-click deploy** — Docker Compose, or split web/API on Vercel + any Node platform (Railway, Render, Fly.io).

## 🧱 Project structure

```
├── apps/
│   ├── web/            # Next.js frontend (single-page lobby + per-game views)
│   └── api/            # NestJS + Socket.io backend (in-memory game engines)
├── packages/
│   └── types/          # Shared types + the central game registry (GAME_REGISTRY)
├── docs/               # ADRs + contributor docs (ADDING_A_GAME.md)
└── docker-compose.yml  # Runs web + api together
```

## 🚀 Getting started

Requirements: **Node ≥ 20.19**, **pnpm 9.1** (`corepack enable`).

```bash
# 1. Install dependencies
pnpm install

# 2. Configure environment (optional — everything works with defaults)
cp .env.example .env

# 3. Run both apps in dev mode
pnpm dev
```

- **Web:** http://localhost:3000
- **API:** http://localhost:3001 (Swagger UI at `/api` in dev)

Create a room, share the 6-character code, and your friends join at `/?room=CODE`.

### 🐳 Docker Compose

Runs the web + API without any local Node setup:

```bash
docker compose up -d --build
# Web: http://localhost:3000
```

## 🚢 Deployment

The frontend is a static Next.js app; the API is a stateless Node service — deploy them anywhere.

### Option A — Docker Compose (single host)

The included `docker-compose.yml` builds and runs both services. Point `CORS_ORIGIN` at your web origin and `NEXT_PUBLIC_API_URL` at the public API URL.

### Option B — Split (recommended for free tiers)

- **Web → Vercel:** the repo's `vercel.json` already configures `pnpm build` with `outputDirectory: apps/web/.next`. Set `NEXT_PUBLIC_API_URL` to your deployed API.
- **API → Railway / Render / Fly.io:** one Node service, start command `node dist/main`, port `3001`. The Dockerfile is included; set `CORS_ORIGIN` to your Vercel URL and `PORT=3001`.

### Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | web | URL of the API (e.g. `http://localhost:3001`) |
| `PORT` | api | API port (default `3001`) |
| `CORS_ORIGIN` | api | Comma-separated list of allowed web origins |
| `GEMINI_API_KEY` | optional | Enables the AI-generated word mode in Who Am I (falls back to the built-in word bank) |

## ➕ Adding a new game

Every game is registered in `packages/types/src/registry.ts` (`GAME_REGISTRY`), which drives the lobby grid, view routing, and settings. See **[docs/ADDING_A_GAME.md](docs/ADDING_A_GAME.md)** for the step-by-step guide, and `apps/api/src/games/game-registry.spec.ts` for the test that keeps the registry consistent.

## 🧪 Tests

```bash
pnpm -F api test     # API unit tests (Jest) — incl. the game-registry integrity test
pnpm test:e2e        # E2E tests (Playwright) — auto-starts api + web
```

## 🤝 Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Found a security issue? Report it via [SECURITY.md](SECURITY.md).

## 📄 License

[MIT](LICENSE) © 2026 Party Games Hub contributors