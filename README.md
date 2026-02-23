<h1 align="center">⏱️ TimeSync</h1>

<p align="center">
  <strong>A real-time, server-authoritative contest timer platform</strong><br>
  Host contests · Invite teams · Manage countdown timers · All in perfect sync
</p>

<p align="center">
  <img alt="Node.js" src="https://img.shields.io/badge/Node.js-18+-339933?logo=node.js&logoColor=white" />
  <img alt="Express" src="https://img.shields.io/badge/Express-4.x-000000?logo=express&logoColor=white" />
  <img alt="Socket.IO" src="https://img.shields.io/badge/Socket.IO-4.x-010101?logo=socketdotio&logoColor=white" />
  <img alt="Prisma" src="https://img.shields.io/badge/Prisma-5.x-2D3748?logo=prisma&logoColor=white" />
  <img alt="Vite" src="https://img.shields.io/badge/Vite-5.x-646CFF?logo=vite&logoColor=white" />
  <img alt="License" src="https://img.shields.io/badge/License-MIT-blue" />
</p>

---

## 🎯 Overview

TimeSync lets a **Creator** host a timed contest and manage countdown timers for multiple teams from a real-time dashboard. The server is the **absolute source of truth** — no client-side tampering is possible.

### Key Features

- **Countdown Timer** — Set a duration (e.g. 2 hours) when creating a contest; timers count down to `00:00:00` and auto-stop
- **Two-Step Start** — Creator enables a team → team clicks "Start" → countdown begins
- **Role-Based Controls** — Only the Creator can pause, stop, reset, or extend timers
- **Type-to-Confirm** — Destructive actions (Stop, Reset, Delete) require typing a confirmation word
- **Time Extensions** — Add bonus time to individual teams or all teams at once
- **Real-Time Sync** — Socket.IO heartbeat keeps all clients within ±1 second of server time
- **Tamper-Proof** — All time calculations happen server-side; client clocks are never trusted
- **Invite via Email** — Send invite emails from the Creator's own Gmail (App Password)
- **Duplicate Prevention** — Same email can't be invited twice to the same contest

## 📸 Screenshots

<!-- Add screenshots here after deployment -->

## 🚀 Quick Start

### Prerequisites

- **Node.js** ≥ 18
- **npm** ≥ 9

### 1. Clone

```bash
git clone https://github.com/your-username/TimeSync.git
cd TimeSync
```

### 2. Backend

```bash
cd server
cp .env.example .env         # edit .env if needed
npm install
npx prisma db push           # creates SQLite database
npm run dev                   # starts on http://localhost:3000
```

### 3. Frontend

```bash
cd client
npm install
npx vite --port 5173         # starts on http://localhost:5173
```

### 4. Open

Navigate to **http://localhost:5173** → Register → Create Contest → Invite Teams → Go!

## 🏗️ Project Structure

```
TimeSync/
├── server/                     # Backend (Node.js + Express + Socket.IO)
│   ├── prisma/
│   │   └── schema.prisma       # Database schema (SQLite)
│   ├── src/
│   │   ├── index.js            # Express + Socket.IO entry point
│   │   ├── timerEngine.js      # Server-authoritative timer state machine
│   │   ├── socketHandler.js    # Real-time WebSocket event handlers
│   │   ├── emailService.js     # Nodemailer (per-creator SMTP)
│   │   ├── middleware/
│   │   │   └── auth.js         # JWT auth for REST + WebSocket
│   │   └── routes/
│   │       ├── auth.js         # Register, Login, Join
│   │       └── contest.js      # CRUD, Invite, Team management
│   ├── .env.example
│   └── package.json
│
├── client/                     # Frontend (Vite + Vanilla JS)
│   ├── src/
│   │   ├── main.js             # Hash router
│   │   ├── api.js              # REST helper with JWT
│   │   ├── socket.js           # Socket.IO singleton
│   │   ├── timerRenderer.js    # Countdown display (60fps)
│   │   ├── confirmModal.js     # Confirm / type-to-confirm modals
│   │   ├── toast.js            # Toast notifications
│   │   ├── styles/index.css    # Design system (dark theme)
│   │   └── pages/
│   │       ├── login.js        # Creator login / register
│   │       ├── contests.js     # Contest list + create
│   │       ├── dashboard.js    # Real-time team management
│   │       └── contestantTimer.js  # Team countdown view
│   └── package.json
│
├── docs/                       # Developer documentation (Docusaurus)
└── README.md
```

## ⚙️ Tech Stack

| Layer | Technology | Why |
|-------|-----------|-----|
| **Runtime** | Node.js 18+ | Non-blocking I/O for real-time apps |
| **Server** | Express 4 | Lightweight HTTP framework |
| **Real-Time** | Socket.IO 4 | WebSocket with automatic fallback |
| **Database** | SQLite via Prisma 5 | Zero-config, swap to PostgreSQL for production |
| **Auth** | JWT (jsonwebtoken) | Stateless authentication |
| **Email** | Nodemailer | SMTP email sending |
| **Frontend** | Vanilla JS + Vite | Zero framework overhead, fast HMR |

## 🔧 Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `DATABASE_URL` | `file:./dev.db` | Database connection string |
| `JWT_SECRET` | — | Secret for signing JWTs (change in production!) |
| `PORT` | `3000` | Backend server port |
| `CLIENT_URL` | `http://localhost:5173` | Frontend URL (for invite links) |

> SMTP credentials are entered by the Creator in the UI, not in `.env`.

## 🤝 Contributing

We welcome contributions! Please see the [Developer Documentation](docs/) for:

- **Architecture deep-dive** — timer state machine, sync protocol, security model
- **API Reference** — all REST endpoints and Socket.IO events
- **Contributing Guide** — coding standards, PR workflow, local dev setup

### Quick Contributing Steps

1. Fork the repo
2. Create a feature branch: `git checkout -b feat/your-feature`
3. Make your changes
4. Run the dev servers and test manually
5. Commit with a descriptive message
6. Open a PR against `main`

## 📄 License

MIT © TimeSync Contributors
