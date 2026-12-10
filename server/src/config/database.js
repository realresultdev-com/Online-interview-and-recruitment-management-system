const fs = require('fs');
const path = require('path');
const env = require('./env');

function buildDbConfig(isProduction = false) {
  if (env.db.dialect === 'mysql') {
    return {
      username: env.db.user,
      password: env.db.password,
      database: env.db.name,
      host: env.db.host,
      port: env.db.port,
      dialect: 'mysql',
      logging: false,
      pool: {
        max: isProduction ? 20 : 10,
        min: isProduction ? 2 : 0,
        acquire: 30000,
        idle: 10000,
      },
      define: {
        underscored: true,
        timestamps: true,
      },
    };
  }

  const dbDir = path.dirname(env.db.storage);
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }

  return {
    dialect: 'sqlite',
    storage: env.db.storage,
    logging: false,
    define: {
      underscored: true,
      timestamps: true,
    },
  };
}

module.exports = {
  development: buildDbConfig(false),
  test: {
    dialect: 'sqlite',
    storage: ':memory:',
    logging: false,
    define: {
      underscored: true,
      timestamps: true,
    },
  },
  production: buildDbConfig(true),
};
