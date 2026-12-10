const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const env = require('./config/env');
const { User, Role } = require('./models');
const setupNotificationSocket = require('./sockets/notificationSocket');
const setupInterviewSocket = require('./sockets/interviewSocket');
const { registerNotificationSocketIO } = require('./services/notificationService');

async function authenticateSocket(socket, next) {
  try {
    const token =
      socket.handshake.auth?.token ||
      (socket.handshake.headers?.authorization || '').replace('Bearer ', '');

    if (!token) {
      return next(new Error('Authentication token required'));
    }

    const decoded = jwt.verify(token, env.jwt.accessSecret);
    const user = await User.findByPk(decoded.sub, {
      include: [{ model: Role, as: 'role', attributes: ['name'] }],
    });

    if (!user || !user.is_active) {
      return next(new Error('Unauthorized user'));
    }

    socket.user = {
      id: user.id,
      email: user.email,
      first_name: user.first_name,
      last_name: user.last_name,
      role: user.role.name,
      company_id: user.company_id,
    };

    return next();
  } catch {
    return next(new Error('Invalid authentication token'));
  }
}

function initSockets(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: (origin, cb) => cb(null, true),
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  io.of('/notifications').use(authenticateSocket);
  io.of('/interview').use(authenticateSocket);

  setupNotificationSocket(io);
  setupInterviewSocket(io);
  registerNotificationSocketIO(io);

  return io;
}

module.exports = { initSockets };
