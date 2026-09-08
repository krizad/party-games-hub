# Security Policy

## Supported versions

This project is a hobby/open-source project maintained on a best-effort basis. Only the latest commit on the default branch is supported.

## Reporting a vulnerability

Please **do not open a public issue** for security problems. Instead, report privately so it can be addressed before disclosure:

- Open a GitHub Security Advisory on the repository (**Security → Report a vulnerability**), or
- Email the maintainers (see the repository owner profile).

Please include:

- The affected component (web / api / a specific game module).
- A minimal reproduction (room setup + steps).
- Impact and any suggested fix, if known.

## What to expect

- An acknowledgement within **72 hours**.
- A fix or a mitigation plan within a reasonable timeframe, depending on severity.
- Credit in the release notes / advisory once the issue is resolved, if you'd like it.

## Scope

This project is a real-time multiplayer game platform. Sensitive surfaces to watch for:

- **Socket.io event handlers** (`apps/api/src/games/games.gateway.ts`) — authz gaps, viewers performing host actions, room-code guessing.
- **Room state leakage** — private data (roles, secret words) must never appear in broadcast `room_state_updated`.
- **Client-trusted input** — display names, room config, words. All state mutations must be validated server-side.

The project intentionally uses **no database and no user accounts**, which keeps the attack surface small.

## Safe harbor

We consider good-faith security research on your own deployed instance to be welcome. Please avoid denial-of-service against shared/third-party deployments, and avoid exposing other users' private data beyond what's needed to demonstrate an issue.