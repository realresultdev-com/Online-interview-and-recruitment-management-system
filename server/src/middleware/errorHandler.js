const multer = require('multer');
const env = require('../config/env');
const logger = require('../config/logger');
const { sendError } = require('../utils/apiResponse');

function notFoundHandler(req, res) {
  return sendError(res, {
    statusCode: 404,
    message: `Route ${req.method} ${req.originalUrl} not found`,
  });
}

function errorHandler(err, req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let errors = err.errors || null;

  if (err instanceof multer.MulterError) {
    statusCode = 400;
    if (err.code === 'LIMIT_FILE_SIZE') {
      message = `File exceeds maximum size limit of ${env.upload.maxFileSizeMb} MB`;
    }
  } else if (err.name === 'SequelizeUniqueConstraintError') {
    statusCode = 409;
    message = 'A record with this value already exists';
    errors = err.errors?.map((e) => ({ field: e.path, message: e.message })) || null;
  } else if (err.name === 'SequelizeValidationError') {
    statusCode = 400;
    message = 'Database validation failed';
    errors = err.errors?.map((e) => ({ field: e.path, message: e.message })) || null;
  } else if (err.name === 'SequelizeForeignKeyConstraintError') {
    statusCode = 400;
    message = 'Referenced resource does not exist or cannot be modified';
  }

  if (statusCode >= 500) {
    logger.error(`${req.method} ${req.originalUrl} - ${message}`, {
      stack: err.stack,
      userId: req.user?.id,
    });
    if (env.nodeEnv === 'production') {
      message = 'An unexpected server error occurred';
      errors = null;
    }
  }

  return sendError(res, { statusCode, message, errors });
}

module.exports = { notFoundHandler, errorHandler };
