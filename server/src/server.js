const http = require('http');
const env = require('./config/env');
const logger = require('./config/logger');
const { sequelize } = require('./models');
const app = require('./app');
const { initSockets } = require('./socketSetup');
const { startReminderCron } = require('./services/reminderCronService');

async function startServer() {
  try {
    await sequelize.authenticate();
    logger.info('Database connection established successfully.');

    const httpServer = http.createServer(app);
    initSockets(httpServer);
    startReminderCron();

    httpServer.listen(env.port, () => {
      logger.info(`OIRMS Server listening on port ${env.port} (${env.nodeEnv})`);
      logger.info(`Swagger API Docs available at ${env.serverUrl}/api/docs`);
    });
  } catch (err) {
    logger.error('Failed to start server', { error: err.message, stack: err.stack });
    process.exit(1);
  }
}

startServer();
