import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import cors from 'cors';
import mongoose from 'mongoose';
import { Server as SocketIOServer } from 'socket.io';
import { connectDB } from './config/db.js';
import { ensureSeedData } from './seed/seedData.js';
import authRoutes from './routes/authRoutes.js';
import complaintRoutes from './routes/complaintRoutes.js';
import departmentRoutes from './routes/departmentRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import uploadRoutes from './routes/uploadRoutes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.set('trust proxy', 1);
const server = http.createServer(app);

let dbReady = false;
let lastDbError = 'Connecting to MongoDB...';

const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
        return cb(null, true);
      }
      return cb(null, true); // Allow Render/Vercel origin headers cleanly while JWT protects private routes
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '5mb' }));
app.use('/uploads', express.static(path.resolve(__dirname, '../uploads')));

const io = new SocketIOServer(server, {
  cors: {
    origin: allowedOrigins.length ? allowedOrigins : '*',
    methods: ['GET', 'POST', 'PATCH', 'PUT'],
  },
});

io.on('connection', () => {});
app.set('io', io);

app.get('/api/health', (_req, res) => {
  res.json({
    status: dbReady ? 'ok' : 'waiting_for_db',
    dbConnected: dbReady && mongoose.connection.readyState === 1,
    dbError: dbReady ? null : lastDbError,
    publicUrl: process.env.PUBLIC_URL || process.env.RENDER_EXTERNAL_URL || null,
    service: 'CivicPulse Backend (MongoDB)',
  });
});

app.use('/api', (req, res, next) => {
  if (req.path === '/health') return next();
  if (!dbReady || mongoose.connection.readyState !== 1) {
    return res.status(503).json({
      error:
        'Database not connected yet. In MongoDB Atlas -> Security -> Network Access, add 0.0.0.0/0 (Allow Access From Anywhere). The server retries automatically.',
    });
  }
  next();
});

app.use('/api/auth', authRoutes);
app.use('/api/complaints', complaintRoutes);
app.use('/api/departments', departmentRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/upload', uploadRoutes);

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(400).json({ error: err.message || 'Server error' });
});

// Serve built frontend in single-service production deployments (e.g. Render)
const frontendDist = path.resolve(__dirname, '../../frontend/dist');
if ((process.env.SERVE_FRONTEND === 'true' || process.env.NODE_ENV === 'production') && fs.existsSync(frontendDist)) {
  app.use(express.static(frontendDist));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(frontendDist, 'index.html'));
  });
}

const PORT = Number(process.env.PORT || 5000);

async function initDatabaseWithRetry() {
  try {
    await connectDB();
    await ensureSeedData();
    dbReady = true;
    lastDbError = null;
    io.emit('complaints:changed', { action: 'db_connected' });
  } catch (err) {
    dbReady = false;
    lastDbError = err.message || 'MongoDB connection failed.';
    setTimeout(initDatabaseWithRetry, 5000);
  }
}

server.listen(PORT, '0.0.0.0', () => {
  console.log(`CivicPulse backend listening on http://0.0.0.0:${PORT}`);
  initDatabaseWithRetry();
});
