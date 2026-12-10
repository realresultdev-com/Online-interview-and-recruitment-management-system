const { Notification } = require('../models');
const logger = require('../config/logger');

let ioInstance = null;

function registerNotificationSocketIO(io) {
  ioInstance = io;
}

/**
 * Persists a notification in MySQL and pushes it in real time over the /notifications Socket.io namespace.
 */
async function createNotification({ userId, type, title, message, link = null, metadata = null }) {
  try {
    const notification = await Notification.create({
      user_id: userId,
      type,
      title,
      message,
      link,
      metadata,
    });

    if (ioInstance) {
      ioInstance.of('/notifications').to(`user:${userId}`).emit('notification:new', notification.toJSON());
    }

    return notification;
  } catch (err) {
    logger.error('Failed to create notification', { error: err.message, userId, type });
    return null;
  }
}

module.exports = { registerNotificationSocketIO, createNotification };
