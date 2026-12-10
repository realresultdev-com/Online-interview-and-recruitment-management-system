/**
 * Standardized API JSON response envelope:
 * { success, data, message, errors }
 */
function sendSuccess(res, { statusCode = 200, data = null, message = 'Success' } = {}) {
  return res.status(statusCode).json({
    success: true,
    data,
    message,
    errors: null,
  });
}

function sendError(res, { statusCode = 500, message = 'Internal server error', errors = null } = {}) {
  return res.status(statusCode).json({
    success: false,
    data: null,
    message,
    errors,
  });
}

module.exports = { sendSuccess, sendError };
