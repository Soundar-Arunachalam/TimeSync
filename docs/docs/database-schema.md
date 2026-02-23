---
sidebar_position: 10
title: Database Schema
---

# Database Schema

TimeSync uses **Prisma ORM** with **SQLite** (swappable to PostgreSQL). The schema lives in `server/prisma/schema.prisma`.

## Entity Relationship Diagram

```mermaid
erDiagram
    Creator ||--o{ Contest : creates
    Contest ||--o{ Team : has

    Creator {
        string id PK
        string name
        string email UK
        string passwordHash
        string smtpEmail
        string smtpPass
        datetime createdAt
    }

    Contest {
        string id PK
        string name
        int durationMs
        int groupBonusMs
        string creatorId FK
        datetime createdAt
    }

    Team {
        string id PK
        string name
        string email
        string joinToken UK
        string contestId FK
        string timerState
        int accumulatedMs
        bigint lastStartedAt
        int bonusMs
        datetime createdAt
    }
```

## Models

### Creator

The contest administrator.

| Field | Type | Description |
|-------|------|-------------|
| `id` | `String` (UUID) | Primary key |
| `name` | `String` | Display name |
| `email` | `String` (unique) | Login email |
| `passwordHash` | `String` | bcrypt hash |
| `smtpEmail` | `String?` | Gmail address for sending invites |
| `smtpPass` | `String?` | Gmail App Password |

### Contest

A timed competition.

| Field | Type | Description |
|-------|------|-------------|
| `id` | `String` (UUID) | Primary key |
| `name` | `String` | Contest name |
| `durationMs` | `Int` | Total contest time in milliseconds |
| `groupBonusMs` | `Int` | Bonus time added to ALL teams (default: 0) |
| `creatorId` | `String` (FK) | References Creator |

### Team

A contestant participating in a contest.

| Field | Type | Description |
|-------|------|-------------|
| `id` | `String` (UUID) | Primary key |
| `name` | `String` | Team name |
| `email` | `String` | Invite email |
| `joinToken` | `String` (UUID, unique) | URL token for joining |
| `contestId` | `String` (FK) | References Contest |
| `timerState` | `String` | State machine: `IDLE`, `ENABLED`, `RUNNING`, `PAUSED`, `STOPPED` |
| `accumulatedMs` | `Int` | Elapsed ms accumulated before current session |
| `lastStartedAt` | `BigInt?` | Server timestamp when current running session began |
| `bonusMs` | `Int` | Individual bonus time (default: 0) |

## Migrations

TimeSync uses `prisma db push` for schema sync (no migration files). For production, switch to `prisma migrate`:

```bash
npx prisma migrate dev --name init     # Create migration
npx prisma migrate deploy              # Apply in production
```
