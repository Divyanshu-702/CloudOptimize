import http from 'http';
import express from 'express';
import cors from 'cors';
import { createServer as createViteServer } from 'vite';
import { Server as SocketIOServer } from 'socket.io';
import dotenv from 'dotenv';
import { apiRouter } from './server/routes/api';
import { errorHandler } from './server/middleware';
import { loadDatabase } from './server/db/database';
import { initializeMonitoring } from './server/services/monitoringService';

dotenv.config();

// Ensure initial database & seed is loaded
loadDatabase();

const app = express();
const server = http.createServer(app);

const isAllowedOrigin = (origin?: string): boolean => {
  if (!origin) return true;
  try {
    const { hostname } = new URL(origin);
    return (
      hostname === 'localhost' ||
      hostname === '127.0.0.1' ||
      hostname.endsWith('.run.app')
    );
  } catch {
    return false;
  }
};

// Setup Socket.IO for real-time VM monitoring simulation
const io = new SocketIOServer(server, {
  cors: {
    origin: (origin, callback) => callback(null, isAllowedOrigin(origin)),
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE'],
    credentials: true,
  },
});

initializeMonitoring(io);

app.set('trust proxy', 1);
app.use(
  cors({
    origin: (origin, callback) => callback(null, isAllowedOrigin(origin)),
    credentials: true,
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Mount Backend REST API routes
app.use('/api', apiRouter);

// Global Error Handler for API routes
app.use('/api', errorHandler);

const PORT = process.env.PORT || 3000;

async function start() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static('dist'));
  }

  server.listen(PORT, () => {
    console.log(`CloudOptimize Full-Stack Server running on port ${PORT}`);
  });
}

start();
