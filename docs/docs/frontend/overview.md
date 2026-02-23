---
sidebar_position: 8
title: Frontend Overview
---

# Frontend Overview

The frontend is built with **Vanilla JavaScript** and **Vite** — no frameworks. This keeps the bundle tiny and contribution-friendly.

## File Map

| File | Purpose |
|------|---------|
| `main.js` | Hash router — maps `#/login`, `#/contests`, `#/dashboard/:id`, `#/join/:token`, `#/timer` to page renderers |
| `api.js` | REST helper — wraps `fetch()` with JWT auth and JSON parsing |
| `socket.js` | Socket.IO singleton — `connectSocket(token)`, `getSocket()`, `disconnectSocket()` |
| `timerRenderer.js` | Countdown renderer — uses `requestAnimationFrame` for 60fps display, syncs to server on each `timer:sync` |
| `confirmModal.js` | Modal system — simple confirm, type-to-confirm, prompt input, edit form |
| `toast.js` | Toast notifications — success, error, info variants with auto-dismiss |
| `styles/index.css` | Design system — CSS variables, glassmorphism, animations |

## Router

The app uses a simple hash-based router in `main.js`:

```
#/login          → renderLogin()
#/contests       → renderContests()
#/dashboard/:id  → renderDashboard()
#/join/:token    → renderContestantJoin()
#/timer          → renderContestantTimer()
```

## Design System

All styling uses CSS custom properties defined in `:root`. Key tokens:

- **Colors:** `--accent-purple`, `--accent-green`, `--accent-red`, etc.
- **Spacing:** `--radius-sm` through `--radius-xl`
- **Typography:** `--font-sans` (Inter), `--font-mono` (JetBrains Mono)
- **Animations:** `fadeSlideUp`, `slideInRight`, `pulse`, `blink`

## Adding a New Page

1. Create `src/pages/myPage.js` with an exported `renderMyPage(appEl, router)` function
2. Add a route in `main.js`
3. The function receives the `#app` element and the router object
4. Use `router.navigate('/path')` for navigation
