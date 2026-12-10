const logger = require('../config/logger');

function setupNotificationSocket(io) {
  const nsp = io.of('/notifications');

  nsp.on('connection', (socket) => {
    const userId = socket.user?.id;
    if (!userId) {
      socket.disconnect(true);
      return;
    }

    socket.join(`user:${userId}`);
    logger.debug(`User ${userId} connected to /notifications`);

    socket.on('disconnect', () => {
      logger.debug(`User ${userId} disconnected from /notifications`);
    });
  });
}

module.exports = setupNotificationSocket;
