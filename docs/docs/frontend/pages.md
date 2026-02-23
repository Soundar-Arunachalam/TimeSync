---
sidebar_position: 9
title: Page Components
---

# Page Components

Each page is a function that renders HTML into the `#app` element and sets up event listeners.

## Login (`login.js`)

Handles both Creator **registration** and **login** with a toggle between forms.

- On success, stores JWT + user object in `localStorage`
- Redirects to `#/contests`

## Contests (`contests.js`)

Creator's contest management page.

- Lists all owned contests as cards showing name, duration, team count
- "New Contest" form with **name** and **duration** (hours/min/sec) fields
- Clicking a contest card navigates to its dashboard

## Dashboard (`dashboard.js`)

The Creator's real-time command center. This is the most complex page.

### Header
- Contest name, duration display, team count
- **Search** bar to filter teams
- **Edit Duration** button → modal with hours/min/sec
- **+ Group Time** button → prompt for minutes → adds to all teams

### Invite Section
- Team name + email fields
- Collapsible **Email Settings** for SMTP credentials
- Duplicate email prevention (server rejects with `409`)

### Teams Table
Each row shows:
| Column | Content |
|--------|---------|
| # | Row number |
| Team Name | Name + bonus time indicator |
| Email | Invite email |
| Remaining Time | Live countdown (`createTimerRenderer`) |
| Status | Badge: IDLE / ENABLED / RUNNING / PAUSED / STOPPED |
| Actions | Timer controls + Edit / Resend / Delete / +Time buttons |

### Confirmation Dialogs
| Action | Type |
|--------|------|
| Enable Start | Simple confirm |
| Pause | Simple confirm |
| Stop | **Type "STOP"** to confirm |
| Reset | **Type "RESET"** to confirm |
| Delete Team | **Type "DELETE"** to confirm |

## Contestant Timer (`contestantTimer.js`)

The team's countdown view.

- Shows contest name, team name, large countdown display
- Status badge: WAITING → READY → RUNNING → PAUSED → STOPPED
- **Start** button appears only in ENABLED state
- **Notification banner** for time extensions and auto-stop
- Connection status indicator
