---
sidebar_position: 5
title: Sync Protocol
---

# Real-Time Sync Protocol

TimeSync uses Socket.IO to keep all connected clients in near-perfect synchronization with the server.

## How It Works

### Server Heartbeat

Every **1 second**, the server iterates over all teams with `timerState === 'RUNNING'` and broadcasts a `timer:sync` event containing the authoritative state.

```javascript
// Server heartbeat (every 1000ms)
const runningTeams = await prisma.team.findMany({
  where: { timerState: 'RUNNING' },
  include: { contest: true }
});

for (const team of runningTeams) {
  const payload = buildTimerPayload(team, team.contest);
  io.to(`contest:${team.contestId}`).emit('timer:sync', payload);
  io.to(`team:${team.id}`).emit('timer:sync', payload);
}
```

### Client Interpolation

Between server sync events, the client uses `requestAnimationFrame` to smoothly update the display at ~60fps:

```javascript
function tick() {
  if (state === 'RUNNING') {
    // Local delta since last server sync
    const localDelta = Date.now() - receiveTime;
    displayMs = Math.max(0, serverRemainingMs - localDelta);
  }
  element.textContent = formatTime(displayMs);
  requestAnimationFrame(tick);
}
```

On every `timer:sync` event, the client **snaps** to the server's value, correcting any local drift.

### Sync Payload

```json
{
  "teamId": "uuid",
  "teamName": "Alpha Team",
  "state": "RUNNING",
  "elapsedMs": 30000,
  "remainingMs": 90000,
  "totalMs": 120000,
  "durationMs": 120000,
  "groupBonusMs": 0,
  "bonusMs": 0,
  "accumulatedMs": 0,
  "lastStartedAt": 1708700000000,
  "serverTime": 1708700030000
}
```

## Connection Lifecycle

```mermaid
sequenceDiagram
    participant C as Client
    participant S as Server

    C->>S: connect (JWT in auth)
    S->>S: Verify JWT
    S->>C: connection acknowledged
    C->>S: contest:join (contestId)
    S->>C: timer:fullSync (all teams)
    
    loop Every 1 second
        S->>C: timer:sync (each RUNNING team)
    end

    C->>S: timer:enable / pause / stop / etc.
    S->>C: timer:sync (updated state)
```

## Handling Disconnection

- When a client disconnects, the server keeps running. The timer doesn't pause.
- On reconnect, the client re-joins the contest room and receives a fresh `timer:fullSync`.
- The gap is invisible — the countdown snaps to the current remaining time.
