const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const port = parseInt(process.env.PORT, 10) || 5000;
const rootDir = path.resolve(__dirname, '../../..');
const defaultSqlitePath = path.join(rootDir, 'database', 'oirms.sqlite');

const rawDbStorage = process.env.DB_STORAGE;
const dbStorage = rawDbStorage
  ? path.isAbsolute(rawDbStorage)
    ? rawDbStorage
    : path.resolve(rootDir, rawDbStorage)
  : defaultSqlitePath;

const env = {
  rootDir,
  nodeEnv: process.env.NODE_ENV || 'development',
  port,
  clientUrl: process.env.CLIENT_URL || `http://localhost:${port}`,
  serverUrl: process.env.SERVER_URL || `http://localhost:${port}`,
  serveClient: process.env.SERVE_CLIENT !== 'false',
  db: {
    dialect: (process.env.DB_DIALECT || 'sqlite').toLowerCase(),
    storage: dbStorage,
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT, 10) || 3306,
    name: process.env.DB_NAME || 'oirms_db',
    user: process.env.DB_USER || 'oirms_user',
    password: process.env.DB_PASSWORD || 'oirms_strong_password_123',
  },
  jwt: {
    accessSecret:
      process.env.JWT_ACCESS_SECRET || 'dev_only_access_secret_change_in_production_64chars',
    refreshSecret:
      process.env.JWT_REFRESH_SECRET || 'dev_only_refresh_secret_change_in_production_64chars',
    accessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  },
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: parseInt(process.env.SMTP_PORT, 10) || 587,
    secure: process.env.SMTP_SECURE === 'true',
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.EMAIL_FROM || 'OIRMS Recruitment <no-reply@oirms.local>',
  },
  upload: {
    dir: path.resolve(__dirname, '../../', process.env.UPLOAD_DIR || 'uploads'),
    maxFileSizeMb: parseInt(process.env.MAX_FILE_SIZE_MB, 10) || 5,
  },
  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS, 10) || 15 * 60 * 1000,
    maxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS, 10) || 300,
    authMax: parseInt(process.env.AUTH_RATE_LIMIT_MAX, 10) || 20,
  },
  judge0: {
    apiUrl: process.env.JUDGE0_API_URL || '',
    apiKey: process.env.JUDGE0_API_KEY || '',
    apiHost: process.env.JUDGE0_API_HOST || '',
  },
  ai: {
    geminiApiKey: process.env.GEMINI_API_KEY || '',
    openaiApiKey: process.env.OPENAI_API_KEY || '',
  },
};

module.exports = env;
