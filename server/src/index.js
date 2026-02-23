import 'dotenv/config';
import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import { PrismaClient } from '@prisma/client';
import authRoutes from './routes/auth.js';
import contestRoutes from './routes/contest.js';
import { setupSocketHandlers } from './socketHandler.js';

const app = express();
const httpServer = createServer(app);
const prisma = new PrismaClient();
const PORT = process.env.PORT || 3001;

// Socket.IO server
const io = new Server(httpServer, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    methods: ['GET', 'POST'],
    credentials: true
  }
});

// Middleware
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true
}));
app.use(express.json());

// Make prisma and io accessible to routes
app.set('prisma', prisma);
app.set('io', io);

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/contests', contestRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', time: Date.now() });
});

// Setup Socket.IO handlers
setupSocketHandlers(io, prisma);

// Start server
httpServer.listen(PORT, () => {
  console.log(`⚡ TimeSync server running on port ${PORT}`);
  console.log(`🔌 Socket.IO ready for connections`);
});

// Graceful shutdown
process.on('SIGINT', async () => {
  await prisma.$disconnect();
  process.exit(0);
});
