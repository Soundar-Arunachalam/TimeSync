---
slug: /
sidebar_position: 1
title: Introduction
---

# Welcome to TimeSync

**TimeSync** is a real-time, server-authoritative contest timer platform. It lets a **Creator** host a timed contest, invite teams, and manage countdown timers from a centralized dashboard.

## Why TimeSync?

Most timer apps trust the client. TimeSync doesn't. Every time calculation happens on the server — contestants can't cheat by changing their system clock, modifying JavaScript, or disconnecting.

## Core Concepts

| Concept | Description |
|---------|-------------|
| **Creator** | The contest administrator who creates contests, invites teams, and controls timers |
| **Contestant (Team)** | A participant who joins via an invite link and watches their countdown |
| **Countdown Timer** | Counts down from the contest duration to `00:00:00` |
| **Server Authority** | All time math happens on the server; clients only render |
| **Two-Step Start** | Creator enables → Contestant clicks Start |

## Features at a Glance

- ⏱ **Countdown timers** with configurable duration
- 🔒 **Tamper-proof** — server-authoritative time
- 🔄 **Real-time sync** via Socket.IO (±1 second accuracy)
- ⏸ **Pause / Stop / Reset / Resume** — creator-only controls
- ⏳ **Bonus time** — individual or group-wide extensions
- 📧 **Email invites** from the creator's own Gmail
- 🛡 **Type-to-confirm** for destructive actions
- 🚫 **Duplicate prevention** — same email can't be invited twice

## Tech Stack

- **Backend:** Node.js, Express, Socket.IO, Prisma (SQLite)
- **Frontend:** Vanilla JavaScript, Vite
- **Auth:** JWT (stateless)

## Next Steps

- [Getting Started](./getting-started) — run TimeSync locally in 2 minutes
- [Architecture](./architecture) — understand the system design
- [API Reference](./api/rest-endpoints) — explore all endpoints
