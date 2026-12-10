const { AuditLog } = require('../models');
const logger = require('../config/logger');

async function logAudit({ userId = null, action, entityType, entityId = null, details = null, req = null }) {
  try {
    await AuditLog.create({
      user_id: userId,
      action,
      entity_type: entityType,
      entity_id: entityId,
      details,
      ip_address: req ? req.ip || req.connection?.remoteAddress || null : null,
      user_agent: req ? String(req.headers['user-agent'] || '').slice(0, 255) : null,
    });
  } catch (err) {
    logger.error('Failed to write audit log', { error: err.message, action, entityType });
  }
}

module.exports = { logAudit };
