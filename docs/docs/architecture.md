---
sidebar_position: 3
title: Architecture Overview
---

# Architecture Overview

TimeSync follows a **server-authoritative** architecture where all time calculations happen on the backend. Clients are thin renderers that interpolate between server sync events.

## System Diagram

```mermaid
graph TB
    subgraph Frontend["Frontend (Vite + Vanilla JS)"]
        CR["Creator Dashboard"]
        CT["Contestant Timer"]
    end

    subgraph Backend["Backend (Node.js)"]
        EXP["Express REST API"]
        SIO["Socket.IO Server"]
        TE["Timer Engine"]
        DB["SQLite via Prisma"]
    end

    CR <-->|WebSocket| SIO
    CT <-->|WebSocket| SIO
    CR -->|HTTP| EXP
    CT -->|HTTP| EXP
    EXP --> DB
    SIO --> TE
    TE --> DB
```

## Data Flow

### 1. Creator Creates a Contest

```
Creator → POST /api/contests → Prisma creates Contest with durationMs → Response
```

### 2. Creator Invites a Team

```
Creator → POST /api/contests/:id/invite
    → Check duplicate email
    → Create Team with unique joinToken
    → Send invite email (if SMTP configured)
    → Socket.IO broadcasts team:added
```

### 3. Contestant Joins

```
Contestant opens invite link → POST /api/auth/join/:token
    → Lookup team by joinToken
    → Return JWT with role=team
    → Socket.IO auto-joins contest room
```

### 4. Timer Lifecycle

```
Creator clicks Enable → Socket emits timer:enable
    → Server: IDLE → ENABLED
    → Broadcast timer:sync to all clients

Contestant clicks Start → Socket emits timer:start
    → Server: ENABLED → RUNNING, lastStartedAt = Date.now()
    → Broadcast timer:sync

Server heartbeat (every 1s) → Compute remaining time
    → If remaining ≤ 0 → auto-STOP
    → Broadcast timer:sync to all RUNNING teams
```

## Key Design Decisions

### Server as Source of Truth

The client **never** calculates elapsed time autonomously. Every second, the server broadcasts the authoritative `remainingMs` value. The client uses `requestAnimationFrame` to interpolate smoothly between server updates, but always **snaps** to the server value on each sync.

### Why Not Client-Side Timers?

| Attack | Prevention |
|--------|-----------|
| Modify `Date.now()` in DevTools | Server computes time, not client |
| Change JS timer variables | Client only receives/renders, no writable timer state |
| Change system clock | `lastStartedAt` is a server-side `Date.now()` |
| Go offline | Timer keeps running on server; auto-catches up on reconnect |
| Replay old WebSocket messages | Each sync includes `serverTime` for freshness check |

### SQLite → PostgreSQL Migration Path

The app uses SQLite for zero-config local development. To scale to production:

1. Change `provider` in `schema.prisma` to `postgresql`
2. Update `DATABASE_URL` to a PostgreSQL connection string
3. Run `npx prisma db push`

No code changes needed — Prisma abstracts the database layer.
