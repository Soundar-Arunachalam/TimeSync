---
sidebar_position: 4
title: Timer State Machine
---

# Timer State Machine

Each team's timer follows a strict state machine. Only valid transitions are allowed; the server rejects anything else.

## States

| State | Description |
|-------|-------------|
| `IDLE` | Timer hasn't been enabled yet. Default state. |
| `ENABLED` | Creator enabled the start button. Waiting for contestant to click Start. |
| `RUNNING` | Timer is actively counting down. |
| `PAUSED` | Creator paused the timer. Elapsed time is frozen. |
| `STOPPED` | Timer is permanently stopped (manually or auto-stop at 0). |

## Transition Diagram

```mermaid
stateDiagram-v2
    [*] --> IDLE
    IDLE --> ENABLED: Creator clicks "Enable Start"
    ENABLED --> RUNNING: Contestant clicks "Start"
    RUNNING --> PAUSED: Creator clicks "Pause"
    RUNNING --> STOPPED: Creator clicks "Stop" OR timer reaches 0
    PAUSED --> RUNNING: Creator clicks "Resume"
    PAUSED --> STOPPED: Creator clicks "Stop"
    ENABLED --> IDLE: Creator clicks "Reset"
    RUNNING --> IDLE: Creator clicks "Reset"
    PAUSED --> IDLE: Creator clicks "Reset"
    STOPPED --> IDLE: Creator clicks "Reset"
```

## Time Calculation

```javascript
// Elapsed time (how much time has been consumed)
if (state === 'RUNNING') {
  elapsedMs = accumulatedMs + (Date.now() - lastStartedAt);
} else {
  elapsedMs = accumulatedMs;
}

// Remaining time (what the countdown displays)
totalMs = contest.durationMs + contest.groupBonusMs + team.bonusMs;
remainingMs = Math.max(0, totalMs - elapsedMs);
```

## Database Fields

| Field | Type | Description |
|-------|------|-------------|
| `timerState` | `String` | Current state: `IDLE`, `ENABLED`, `RUNNING`, `PAUSED`, `STOPPED` |
| `accumulatedMs` | `Int` | Total elapsed ms accumulated before the current running session |
| `lastStartedAt` | `BigInt?` | Server `Date.now()` when the current running session began. `null` when not running. |
| `bonusMs` | `Int` | Individual bonus time added by the creator |

## What Happens on Each Transition

| Transition | `accumulatedMs` | `lastStartedAt` |
|-----------|-----------------|------------------|
| IDLE → ENABLED | unchanged (0) | unchanged (null) |
| ENABLED → RUNNING | unchanged (0) | set to `Date.now()` |
| RUNNING → PAUSED | set to current elapsed | set to `null` |
| PAUSED → RUNNING | unchanged | set to `Date.now()` |
| RUNNING → STOPPED | set to current elapsed | set to `null` |
| ANY → IDLE (reset) | set to `0` | set to `null` |
