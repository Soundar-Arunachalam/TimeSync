---
sidebar_position: 7
title: Socket.IO Events
---

# Socket.IO Events

TimeSync uses [Socket.IO](https://socket.io/) for real-time bidirectional communication. Authentication is via JWT in the `auth.token` handshake parameter.

## Connection

```javascript
import { io } from 'socket.io-client';

const socket = io('http://localhost:3000', {
  auth: { token: 'jwt-token-here' }
});
```

## Client → Server Events

### Room Management

| Event | Payload | Who | Description |
|-------|---------|-----|-------------|
| `contest:join` | `contestId: string` | Creator | Join a contest room. Returns `timer:fullSync`. |

### Timer Controls (Creator only)

| Event | Payload | Description |
|-------|---------|-------------|
| `timer:enable` | `{ teamId }` | IDLE → ENABLED. Enable the start button. |
| `timer:pause` | `{ teamId }` | RUNNING → PAUSED. |
| `timer:resume` | `{ teamId }` | PAUSED → RUNNING. |
| `timer:stop` | `{ teamId }` | RUNNING/PAUSED → STOPPED. |
| `timer:reset` | `{ teamId }` | ANY → IDLE (zeros everything). |

### Timer Controls (Contestant only)

| Event | Payload | Description |
|-------|---------|-------------|
| `timer:start` | *(none)* | ENABLED → RUNNING. Contestant starts their own timer. |

### Bonus Time (Creator only)

| Event | Payload | Description |
|-------|---------|-------------|
| `timer:addBonus` | `{ teamId, minutes }` | Add individual bonus time to a team. |
| `contest:addGroupBonus` | `{ contestId, minutes }` | Add bonus time to ALL teams. |

### Duration Editing (Creator only)

| Event | Payload | Description |
|-------|---------|-------------|
| `contest:editDuration` | `{ contestId, durationMs }` | Update the contest duration. |

### Team Management (Creator only)

| Event | Payload | Description |
|-------|---------|-------------|
| `team:delete` | `{ teamId }` | Remove a team from the contest. |
| `team:edit` | `{ teamId, name?, email? }` | Edit team details. |

---

## Server → Client Events

### Timer Sync

| Event | Payload | Description |
|-------|---------|-------------|
| `timer:fullSync` | `{ teams: TimerPayload[], contest: { durationMs, groupBonusMs } }` | Full state sync on join. |
| `timer:sync` | `TimerPayload` | Single team timer update (every 1s for RUNNING, or on state change). |
| `timer:error` | `{ teamId?, error: string }` | Error message for a failed action. |

### Team Events

| Event | Payload | Description |
|-------|---------|-------------|
| `team:added` | Team object | A new team was invited. |
| `team:removed` | `{ teamId }` | A team was deleted. |
| `team:updated` | `{ teamId, name, email }` | Team details were edited. |
| `team:kicked` | `{ message }` | Sent to the removed team. |

### Notifications

| Event | Payload | Description |
|-------|---------|-------------|
| `contest:notification` | `{ type, message }` | Notification for time extensions, duration edits, auto-stop. |
| `contest:durationUpdated` | `{ durationMs, groupBonusMs }` | Contest duration/bonus was changed. |

### TimerPayload Shape

```typescript
interface TimerPayload {
  teamId: string;
  teamName: string;
  state: 'IDLE' | 'ENABLED' | 'RUNNING' | 'PAUSED' | 'STOPPED';
  elapsedMs: number;
  remainingMs: number;
  totalMs: number;
  durationMs: number;
  groupBonusMs: number;
  bonusMs: number;
  accumulatedMs: number;
  lastStartedAt: number | null;
  serverTime: number;
}
```
