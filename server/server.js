const dns = require('dns');
dns.setServers(['8.8.8.8', '8.8.4.4']);

const http = require('http');
const jwt = require('jsonwebtoken');
const { Server } = require('socket.io');

const app = require('./app');
const connectDB = require('./config/db');
const { setIO } = require('./utils/socketManager');
const User = require('./models/User');

/* ========================================================================
   HTTP + Socket.io server
   ======================================================================== */

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:3000',
    credentials: true,
  },
});

// Store io instance globally so controllers can emit events
setIO(io);

/* ---------- Socket.io JWT auth middleware ---------- */
io.use((socket, next) => {
  const token = socket.handshake.auth.token;

  if (!token) {
    return next(new Error('Authentication error: No token provided.'));
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
    socket.userId = decoded.userId;
    next();
  } catch (err) {
    return next(new Error('Authentication error: Invalid token.'));
  }
});

/* ---------- Socket.io connection handling ---------- */
io.on('connection', async (socket) => {
  const { userId } = socket;

  console.log(`🔌 Socket connected: user ${userId}`);

  // Join a user-specific room so controllers can emit to this user
  socket.join(userId);

  // Set user online
  try {
    await User.findByIdAndUpdate(userId, { isOnline: true });
  } catch (err) {
    console.error('Error setting user online:', err.message);
  }

  socket.on('disconnect', async () => {
    console.log(`🔌 Socket disconnected: user ${userId}`);

    try {
      await User.findByIdAndUpdate(userId, {
        isOnline: false,
        lastSeen: new Date(),
      });
    } catch (err) {
      console.error('Error setting user offline:', err.message);
    }
  });
});

/* ========================================================================
   Start
   ======================================================================== */

const PORT = process.env.PORT || 3000;

const startServer = async () => {
  await connectDB();

  server.listen(PORT, () => {
    console.log(`🚀 Flavour server running on port ${PORT}`);
    console.log(`   Environment: ${process.env.NODE_ENV || 'development'}`);
  });
};

startServer();
