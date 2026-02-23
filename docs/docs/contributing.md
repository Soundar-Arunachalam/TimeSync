---
sidebar_position: 12
title: Contributing
---

# Contributing to TimeSync

Thank you for your interest in contributing! This guide will help you set up your environment and understand our workflow.

## Development Setup

### 1. Fork & Clone

```bash
git clone https://github.com/YOUR-USERNAME/TimeSync.git
cd TimeSync
```

### 2. Backend

```bash
cd server
cp .env.example .env
npm install
npx prisma db push
npm run dev                    # http://localhost:3000
```

### 3. Frontend

```bash
cd client
npm install
npx vite --port 5173           # http://localhost:5173
```

### 4. Documentation

```bash
cd docs
npm install
npm start                      # http://localhost:3002
```

## Project Layout

```
server/src/
├── index.js           # Entry point
├── timerEngine.js     # Timer state machine (core logic)
├── socketHandler.js   # WebSocket events
├── emailService.js    # Nodemailer
├── middleware/auth.js  # JWT verification
└── routes/
    ├── auth.js        # Registration, login, join
    └── contest.js     # Contest + team CRUD

client/src/
├── main.js            # Router
├── api.js             # REST helper
├── socket.js          # Socket.IO client
├── timerRenderer.js   # Countdown renderer
├── confirmModal.js    # Modal system
├── toast.js           # Notifications
├── styles/index.css   # Design system
└── pages/             # Page components
```

## Coding Standards

### General
- **ES Modules** (`import`/`export`) — no CommonJS in app code
- **No TypeScript** (yet) — but JSDoc comments are encouraged
- **No frameworks** on the frontend — keep it vanilla JS
- Single quotes for strings, 2-space indentation

### Backend
- All timer calculations go in `timerEngine.js`
- All socket events go in `socketHandler.js`
- REST routes go in `routes/` — use Express Router
- Always validate input before processing
- Use Prisma for all database operations

### Frontend
- Each page is a function exported from `pages/*.js`
- The function receives `(appEl, router, ...params)`
- Use `createTimerRenderer()` for any timer display
- Styles use CSS variables from `index.css` — no inline colors

## Pull Request Workflow

### 1. Create a Feature Branch

```bash
git checkout -b feat/your-feature-name
```

### 2. Make Changes

- Follow the coding standards above
- Test manually with both Creator and Contestant flows
- Update docs if you're changing API surface

### 3. Commit

Use descriptive commit messages:

```
feat: add countdown timer with auto-stop
fix: prevent duplicate team invites
docs: add Socket.IO events reference
refactor: extract timer state machine
```

### 4. Push & PR

```bash
git push origin feat/your-feature-name
```

Open a PR against `main` with:
- **What** changed
- **Why** it changed
- **How** to test

## Good First Issues

Looking for something to work on? Here are areas that would benefit from contributions:

- [ ] **Test suite** — add Jest/Vitest unit tests for `timerEngine.js`
- [ ] **E2E tests** — Playwright tests for Creator and Contestant flows
- [ ] **PostgreSQL support** — test and document PostgreSQL deployment
- [ ] **Docker** — add `Dockerfile` and `docker-compose.yml`
- [ ] **OAuth2 for Gmail** — replace App Passwords with proper OAuth2 flow
- [ ] **Multiple contests** — allow teams to join multiple contests
- [ ] **Timer sounds** — audio alerts when countdown reaches 0
- [ ] **Export results** — CSV/PDF download of final standings
- [ ] **Dark/light theme toggle** — frontend theme switcher
- [ ] **i18n** — internationalization support

## Code of Conduct

Be respectful, inclusive, and constructive. We follow the [Contributor Covenant](https://www.contributor-covenant.org/version/2/1/code_of_conduct/).

## Questions?

Open a [GitHub Discussion](https://github.com/your-username/TimeSync/discussions) or file an [Issue](https://github.com/your-username/TimeSync/issues).
