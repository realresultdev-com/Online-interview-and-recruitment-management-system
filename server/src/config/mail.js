const nodemailer = require('nodemailer');
const env = require('./env');
const logger = require('./logger');

let transporter = null;

/**
 * Lazily initializes and returns the Nodemailer transporter.
 * Falls back to JSON transport in test/unconfigured environments so emails never crash requests.
 */
async function getTransporter() {
  if (transporter) return transporter;

  if (env.nodeEnv === 'test' || !env.smtp.host || !env.smtp.user) {
    transporter = nodemailer.createTransport({
      jsonTransport: true,
    });
    if (env.nodeEnv !== 'test') {
      logger.warn('SMTP credentials not configured; using JSON transport (emails logged, not sent).');
    }
    return transporter;
  }

  transporter = nodemailer.createTransport({
    host: env.smtp.host,
    port: env.smtp.port,
    secure: env.smtp.secure,
    auth: {
      user: env.smtp.user,
      pass: env.smtp.pass,
    },
  });

  return transporter;
}

module.exports = { getTransporter };
