const dotenv = require('dotenv');
dotenv.config();

const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');
const path = require('path');

const errorHandler = require('./middleware/errorHandler');

// Route imports
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const postRoutes = require('./routes/postRoutes');
const commentRoutes = require('./routes/commentRoutes');
const likeRoutes = require('./routes/likeRoutes');
const notificationRoutes = require('./routes/notificationRoutes');

/* ========================================================================
   Express app
   ======================================================================== */

const app = express();

/* ---------- Security ---------- */
app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:3000',
    credentials: true,
  })
);

// Custom Request Logger
app.use((req, _res, next) => {
  console.log(`[HTTP] ${req.method} ${req.originalUrl}`);
  next();
});

/* ---------- Body parsing ---------- */
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());

/* ---------- Static files ---------- */
// Serve client directory at root
app.use(express.static(path.join(__dirname, '..', 'client')));
// Serve uploaded files
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

/* ---------- Rate limiting ---------- */
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    status: 'fail',
    message: 'Too many requests, please try again later.',
  },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    status: 'fail',
    message: 'Too many authentication attempts, please try again later.',
  },
});

app.use('/api/', generalLimiter);
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);

/* ---------- API routes ---------- */
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/comments', commentRoutes);
app.use('/api/likes', likeRoutes);
app.use('/api/notifications', notificationRoutes);

/* ---------- Serve HTML pages ---------- */
app.get('/', (_req, res) => {
  res.sendFile(path.join(__dirname, '..', 'client', 'index.html'));
});

// Catch-all for client-side routes — serve index.html for any unmatched route
app.get('*', (req, res, next) => {
  // Don't intercept API routes
  if (req.originalUrl.startsWith('/api/')) {
    return next();
  }

  const requestedFile = path.join(__dirname, '..', 'client', req.path);
  const ext = path.extname(requestedFile);

  // If a specific file extension is requested, let Express static handle 404
  if (ext && ext !== '.html') {
    return next();
  }

  // Try to serve the exact HTML file, otherwise fall back to index.html
  res.sendFile(
    requestedFile.endsWith('.html')
      ? requestedFile
      : path.join(__dirname, '..', 'client', 'index.html'),
    (err) => {
      if (err) {
        res.sendFile(path.join(__dirname, '..', 'client', 'index.html'));
      }
    }
  );
});

/* ---------- Global error handler ---------- */
app.use(errorHandler);

module.exports = app;
