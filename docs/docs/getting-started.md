---
sidebar_position: 2
title: Getting Started
---

# Getting Started

Get TimeSync running locally in under 2 minutes.

## Prerequisites

- **Node.js** ≥ 18 ([download](https://nodejs.org/))
- **npm** ≥ 9 (comes with Node.js)

## 1. Clone the Repository

```bash
git clone https://github.com/your-username/TimeSync.git
cd TimeSync
```

## 2. Start the Backend

```bash
cd server
cp .env.example .env
npm install
npx prisma db push    # creates the SQLite database
npm run dev            # → http://localhost:3000
```

You should see:
```
⚡ TimeSync server running on port 3000
🔌 Socket.IO ready for connections
```

## 3. Start the Frontend

Open a **second terminal**:

```bash
cd client
npm install
npx vite --port 5173   # → http://localhost:5173
```

## 4. Test the Flow

1. Open **http://localhost:5173**
2. Click **"Create one"** → Register as a Creator
3. Create a contest (set duration, e.g., 0h 2m 0s for testing)
4. Invite a team (enter name + email)
5. Copy the **join link** → open in a new tab / incognito window
6. Back on the dashboard: click **Enable Start** for the team
7. On the team tab: click **Start**
8. Watch the countdown tick in sync on both screens! ⏱

## Environment Variables

Edit `server/.env` as needed:

```env
DATABASE_URL="file:./dev.db"       # SQLite path
JWT_SECRET="your-secret-here"       # Change in production!
PORT=3000                           # Backend port
CLIENT_URL=http://localhost:5173    # Frontend URL (for invite links)
```

:::tip
SMTP credentials (Gmail + App Password) are entered by the Creator in the dashboard UI — no `.env` configuration needed for email.
:::

## What's Next?

- Read the [Architecture](./architecture) guide to understand how the system works
- Check the [API Reference](./api/rest-endpoints) for endpoint details
- See [Contributing](./contributing) to start making changes
