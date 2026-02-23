---
sidebar_position: 6
title: REST API Endpoints
---

# REST API Endpoints

Base URL: `http://localhost:3000/api`

All authenticated endpoints require `Authorization: Bearer <JWT>` header.

---

## Authentication

### `POST /api/auth/register`

Register a new Creator account.

**Body:**
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "securepassword"
}
```

**Response:** `201`
```json
{
  "token": "jwt...",
  "user": { "id": "uuid", "name": "John Doe", "email": "john@example.com", "role": "creator" }
}
```

---

### `POST /api/auth/login`

Log in as a Creator.

**Body:**
```json
{
  "email": "john@example.com",
  "password": "securepassword"
}
```

**Response:** `200` — Same shape as register.

---

### `POST /api/auth/join/:joinToken`

Join a contest as a team (no body required).

**Response:** `200`
```json
{
  "token": "jwt...",
  "team": { "id": "uuid", "name": "Alpha Team", "role": "team", "contestId": "uuid", "contestName": "Hackathon" }
}
```

---

## Contests

### `POST /api/contests`

Create a new contest. **Requires Creator auth.**

**Body:**
```json
{
  "name": "Hackathon 2026",
  "hours": 2,
  "minutes": 30,
  "seconds": 0
}
```

**Response:** `201` — Contest object with `durationMs: 9000000`.

---

### `GET /api/contests`

List all contests owned by the authenticated Creator.

**Response:** `200` — Array of contests with teams.

---

### `GET /api/contests/:id`

Get contest details with all teams and computed timer values.

**Response:** `200` — Contest with `teams[]`, each having `elapsedMs`, `remainingMs`, `totalMs`.

---

## Team Management

### `POST /api/contests/:id/invite`

Invite a team. **Requires Creator auth.** Enforces duplicate email prevention.

**Body:**
```json
{
  "teamName": "Alpha Team",
  "email": "alpha@example.com",
  "smtpEmail": "creator@gmail.com",
  "smtpPass": "app-password"
}
```

**Response:** `201`
```json
{
  "team": { "id": "uuid", "name": "Alpha Team", "email": "alpha@example.com" },
  "joinUrl": "http://localhost:5173/#/join/uuid-token",
  "emailSent": true
}
```

**Error:** `409` if email already invited to this contest.

---

### `PUT /api/contests/:id/teams/:teamId`

Edit team details. **Requires Creator auth.**

**Body:**
```json
{
  "name": "Alpha Team v2",
  "email": "alpha-new@example.com"
}
```

---

### `DELETE /api/contests/:id/teams/:teamId`

Delete a team. **Requires Creator auth.** The team receives a `team:kicked` event.

---

### `POST /api/contests/:id/teams/:teamId/resend-email`

Re-send invite email to a team. **Requires Creator auth + SMTP configured.**
