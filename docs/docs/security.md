---
sidebar_position: 11
title: Security Model
---

# Security Model

TimeSync is designed to be tamper-proof. Here's how every attack vector is mitigated.

## Server-Authoritative Time

**The golden rule:** All time is computed on the server. The client is a dumb renderer.

```
remaining = (durationMs + groupBonusMs + bonusMs) - (accumulatedMs + (Date.now() - lastStartedAt))
```

This calculation runs on the server. The client only receives the result.

## Attack Vectors & Mitigations

| Attack | How | Prevention |
|--------|-----|-----------|
| **Modify system clock** | Change OS clock to slow down timer | `Date.now()` is called on the **server**, not client |
| **Edit JS variables** | Use DevTools to change timer state | No writable timer state exists on the client |
| **Pause via DevTools** | Throttle JavaScript execution | Timer runs on server; client just renders |
| **Disconnect network** | Unplug internet to "freeze" timer | Server keeps ticking; reconnect shows real remaining time |
| **Replay WebSocket messages** | Replay old `timer:sync` events | Each payload includes `serverTime` — client uses latest |
| **Send fake socket events** | Emit `timer:pause` as a contestant | Server checks `user.role` before processing any event |
| **Forge JWT** | Create a fake auth token | JWT signed with `JWT_SECRET`; invalid tokens are rejected |
| **Brute force join tokens** | Guess UUIDs | Join tokens are random UUIDs — 2¹²² possible values |

## Authentication

- **Creators** authenticate via email + password → JWT
- **Teams** authenticate via unique `joinToken` → JWT
- All Socket.IO connections require JWT in `auth.token`
- All REST endpoints require `Authorization: Bearer <JWT>` header
- Password hashing uses `bcryptjs` with 10 salt rounds

## Role-Based Authorization

| Action | Creator | Contestant |
|--------|---------|------------|
| Create/list contests | ✅ | ❌ |
| Invite teams | ✅ | ❌ |
| Enable / Pause / Stop / Reset | ✅ | ❌ |
| Add bonus time | ✅ | ❌ |
| Start own timer | ❌ | ✅ (when ENABLED) |
| View own timer | ❌ | ✅ |

## Confirmation Safety

Destructive actions require **type-to-confirm** — the creator must type the exact word (e.g., `STOP`, `RESET`, `DELETE`) before the action is sent to the server. This prevents accidental clicks.
