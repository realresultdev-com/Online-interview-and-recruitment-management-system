#!/usr/bin/env node
/**
 * OIRMS One-Click Bootstrap & Launcher
 * Uses only Node.js built-in modules so it runs before npm dependencies exist.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const http = require('http');
const net = require('net');
const dns = require('dns');
const { spawn, spawnSync } = require('child_process');

const ROOT_DIR = path.resolve(__dirname, '..');
const SERVER_DIR = path.join(ROOT_DIR, 'server');
const CLIENT_DIR = path.join(ROOT_DIR, 'client');
const LOGS_DIR = path.join(ROOT_DIR, 'logs');
const DB_DIR = path.join(ROOT_DIR, 'database');
const ENV_PATH = path.join(ROOT_DIR, '.env');
const ENV_EXAMPLE_PATH = path.join(ROOT_DIR, '.env.example');
const MARKER_PATH = path.join(ROOT_DIR, '.oirms_initialized');
const PID_FILE = path.join(LOGS_DIR, 'server.pid');
const STARTUP_LOG = path.join(LOGS_DIR, 'startup.log');
const SERVER_LOG = path.join(LOGS_DIR, 'server.log');

if (!fs.existsSync(LOGS_DIR)) fs.mkdirSync(LOGS_DIR, { recursive: true });

function log(message, level = 'INFO') {
  const line = `[${new Date().toISOString()}] [${level}] ${message}`;
  fs.appendFileSync(STARTUP_LOG, line + '\n');
  if (level === 'ERROR') {
    console.error(message);
  } else {
    console.log(message);
  }
}

function failPlainEnglish(title, explanation, tip) {
  log(`ERROR: ${title} - ${explanation}`, 'ERROR');
  console.error('\n================================================================');
  console.error(`  PROBLEM: ${title}`);
  console.error('================================================================');
  console.error(`  ${explanation}`);
  if (tip) {
    console.error(`\n  WHAT TO DO: ${tip}`);
  }
  console.error(`\n  Detailed logs saved to: ${STARTUP_LOG}`);
  console.error('================================================================\n');
  process.exit(1);
}

function parseEnvFile(filePath) {
  const map = {};
  if (!fs.existsSync(filePath)) return map;
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    const val = line.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, '');
    map[key] = val;
  }
  return map;
}

function ensureEnvFile() {
  if (fs.existsSync(ENV_PATH)) {
    log('  -> Existing .env configuration found.');
    return parseEnvFile(ENV_PATH);
  }

  if (!fs.existsSync(ENV_EXAMPLE_PATH)) {
    failPlainEnglish(
      'Missing configuration template (.env.example)',
      'The .env.example file is missing from the application folder.',
      'Re-extract the original ZIP package or restore .env.example.'
    );
  }

  let content = fs.readFileSync(ENV_EXAMPLE_PATH, 'utf8');
  const accessSecret = crypto.randomBytes(32).toString('hex');
  const refreshSecret = crypto.randomBytes(32).toString('hex');

  content = content.replace(
    /JWT_ACCESS_SECRET=.*/,
    `JWT_ACCESS_SECRET=${accessSecret}`
  );
  content = content.replace(
    /JWT_REFRESH_SECRET=.*/,
    `JWT_REFRESH_SECRET=${refreshSecret}`
  );

  fs.writeFileSync(ENV_PATH, content, 'utf8');
  log('  -> Created .env with new cryptographically random JWT secrets.');
  return parseEnvFile(ENV_PATH);
}

function checkInternet() {
  return new Promise((resolve) => {
    dns.lookup('registry.npmjs.org', (err) => {
      resolve(!err);
    });
  });
}

function runCommandSync(command, args, cwd, label) {
  log(`  -> Running: ${command} ${args.join(' ')} (in ${path.basename(cwd)})`);
  const result = spawnSync(command, args, {
    cwd,
    shell: process.platform === 'win32',
    encoding: 'utf8',
    env: process.env,
  });

  if (result.stdout) fs.appendFileSync(STARTUP_LOG, result.stdout + '\n');
  if (result.stderr) fs.appendFileSync(STARTUP_LOG, result.stderr + '\n');

  if (result.status !== 0) {
    return {
      ok: false,
      output: (result.stderr || result.stdout || '').slice(-800),
      label,
    };
  }
  return { ok: true };
}

function isDirHealthy(dirPath, requiredMarkers) {
  if (!fs.existsSync(dirPath)) return false;
  return requiredMarkers.every((m) => fs.existsSync(path.join(dirPath, m)));
}

function isPortInUse(port) {
  return new Promise((resolve) => {
    const tester = net
      .createServer()
      .once('error', (err) => {
        if (err.code === 'EADDRINUSE') resolve(true);
        else resolve(false);
      })
      .once('listening', () => {
        tester.close(() => resolve(false));
      })
      .listen(port, '0.0.0.0');
  });
}

function checkHealthEndpoint(port) {
  return new Promise((resolve) => {
    const req = http.get(`http://127.0.0.1:${port}/api/v1/health`, (res) => {
      let body = '';
      res.on('data', (chunk) => (body += chunk));
      res.on('end', () => {
        resolve(res.statusCode === 200 && body.includes('"success":true'));
      });
    });
    req.on('error', () => resolve(false));
    req.setTimeout(2000, () => {
      req.destroy();
      resolve(false);
    });
  });
}

function openBrowser(url) {
  if (process.env.OIRMS_NO_BROWSER === '1') return;
  try {
    if (process.platform === 'win32') {
      spawn('cmd', ['/c', 'start', '', url], { detached: true, stdio: 'ignore' }).unref();
    } else if (process.platform === 'darwin') {
      spawn('open', [url], { detached: true, stdio: 'ignore' }).unref();
    } else {
      spawn('xdg-open', [url], { detached: true, stdio: 'ignore' }).unref();
    }
  } catch {
    log(`Please open your browser manually to: ${url}`);
  }
}

async function ensureDependenciesAndBuild(envMap) {
  const serverNm = path.join(SERVER_DIR, 'node_modules');
  const clientNm = path.join(CLIENT_DIR, 'node_modules');
  const clientDist = path.join(CLIENT_DIR, 'dist', 'index.html');
  const dbDialect = (envMap.DB_DIALECT || 'sqlite').toLowerCase();
  const dbPath = path.resolve(ROOT_DIR, envMap.DB_STORAGE || 'database/oirms.sqlite');

  const serverOk = isDirHealthy(serverNm, ['express', 'sequelize', 'sqlite3']);
  const clientOk = isDirHealthy(clientNm, ['react', 'vite']);
  const buildOk = fs.existsSync(clientDist);
  const dbOk = dbDialect === 'mysql' ? true : fs.existsSync(dbPath);
  const initialized = fs.existsSync(MARKER_PATH);

  if (initialized && serverOk && clientOk && buildOk && dbOk) {
    log('[Setup] Existing installation verified. Skipping first-time setup.');
    return;
  }

  log('\n[Step 2/7] Configuring environment & secrets...');
  ensureEnvFile();

  if (!serverOk || !clientOk) {
    const online = await checkInternet();
    if (!online) {
      failPlainEnglish(
        'No Internet Connection Detected',
        'Required application packages have not been downloaded yet, and your computer cannot reach npmjs.org.',
        'Connect to the internet (Wi-Fi or Ethernet) and run start again.'
      );
    }
  }

  const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  const npxCmd = process.platform === 'win32' ? 'npx.cmd' : 'npx';

  if (!serverOk) {
    log('[Step 3/7] Installing backend packages (this takes ~1 minute on first launch)...');
    if (fs.existsSync(serverNm)) {
      log('  -> Cleaning up incomplete backend node_modules...');
      fs.rmSync(serverNm, { recursive: true, force: true });
    }
    const res = runCommandSync(npmCmd, ['install', '--no-audit', '--no-fund'], SERVER_DIR, 'Backend npm install');
    if (!res.ok || !isDirHealthy(serverNm, ['express', 'sequelize', 'sqlite3'])) {
      failPlainEnglish(
        'Backend Package Installation Failed',
        'Could not install server dependencies cleanly (network drop, disk full, or antivirus lock).',
        'Check your internet connection, close any file locks, delete server/node_modules, and run start again.'
      );
    }
  } else {
    log('[Step 3/7] Backend dependencies already installed.');
  }

  if (!clientOk) {
    log('[Step 4/7] Installing frontend packages...');
    if (fs.existsSync(clientNm)) {
      log('  -> Cleaning up incomplete frontend node_modules...');
      fs.rmSync(clientNm, { recursive: true, force: true });
    }
    const res = runCommandSync(npmCmd, ['install', '--no-audit', '--no-fund'], CLIENT_DIR, 'Frontend npm install');
    if (!res.ok || !isDirHealthy(clientNm, ['react', 'vite'])) {
      failPlainEnglish(
        'Frontend Package Installation Failed',
        'Could not install client dependencies cleanly.',
        'Check your internet connection, delete client/node_modules, and run start again.'
      );
    }
  } else {
    log('[Step 4/7] Frontend dependencies already installed.');
  }

  if (!buildOk) {
    log('[Step 5/7] Building frontend user interface...');
    const buildRes = runCommandSync(npmCmd, ['run', 'build'], CLIENT_DIR, 'Frontend build');
    if (!buildRes.ok || !fs.existsSync(clientDist)) {
      failPlainEnglish(
        'Frontend Build Failed',
        'The React user interface failed to compile.',
        'Inspect logs/startup.log for details or delete client/node_modules and retry.'
      );
    }
  } else {
    log('[Step 5/7] Frontend build already ready.');
  }

  log('[Step 6/7] Initializing database tables and demo data...');
  if (dbDialect === 'sqlite' && !fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }

  const migrateRes = runCommandSync(npxCmd, ['sequelize-cli', 'db:migrate'], SERVER_DIR, 'Database migration');
  if (!migrateRes.ok) {
    failPlainEnglish(
      'Database Migration Failed',
      dbDialect === 'mysql'
        ? 'Could not connect to MySQL or apply database tables. Check DB_HOST/DB_USER/DB_PASSWORD in .env.'
        : 'Could not initialize the local SQLite database file.',
      dbDialect === 'mysql'
        ? 'Verify MySQL 8 is running and credentials in .env match, or switch DB_DIALECT=sqlite in .env.'
        : 'Ensure the folder is writable and not blocked by antivirus.'
    );
  }

  if (!initialized) {
    const seedRes = runCommandSync(npxCmd, ['sequelize-cli', 'db:seed:all'], SERVER_DIR, 'Database seeding');
    if (!seedRes.ok) {
      log('  -> Note: Demo seeders reported an issue (may already be seeded). Check startup.log if unexpected.');
    } else {
      log('  -> Demo accounts and sample jobs seeded successfully.');
    }
  }

  fs.writeFileSync(MARKER_PATH, `Initialized at ${new Date().toISOString()}\n`, 'utf8');
  log('  -> First-time setup completed!');
}

async function main() {
  log('================================================================');
  log('  Online Interview & Recruitment Management System (OIRMS)');
  log('================================================================');

  const envMap = ensureEnvFile();
  const port = parseInt(envMap.PORT || '5000', 10) || 5000;
  const appUrl = `http://localhost:${port}`;

  // Check if already running before setup/launch
  const portBusy = await isPortInUse(port);
  if (portBusy) {
    const isOirmsHealthy = await checkHealthEndpoint(port);
    if (isOirmsHealthy) {
      log(`OIRMS is already running at ${appUrl}. Opening your browser...`);
      openBrowser(appUrl);
      process.exit(0);
    } else {
      failPlainEnglish(
        `Port ${port} Is Already Busy`,
        `Another program on your computer is currently using port ${port}.`,
        `Close that program, or open .env in Notepad and change PORT=${port} to another number like PORT=5050, then run start again.`
      );
    }
  }

  await ensureDependenciesAndBuild(envMap);

  log(`[Step 7/7] Starting OIRMS server on ${appUrl}...`);
  const outFd = fs.openSync(SERVER_LOG, 'a');
  const serverProc = spawn(process.execPath, ['src/server.js'], {
    cwd: SERVER_DIR,
    detached: true,
    stdio: ['ignore', outFd, outFd],
    env: { ...process.env, PORT: String(port) },
  });

  fs.writeFileSync(PID_FILE, String(serverProc.pid), 'utf8');
  serverProc.unref();

  let ready = false;
  for (let i = 0; i < 30; i++) {
    await new Promise((r) => setTimeout(r, 1000));
    if (await checkHealthEndpoint(port)) {
      ready = true;
      break;
    }
  }

  if (!ready) {
    let logTail = '';
    if (fs.existsSync(SERVER_LOG)) {
      const lines = fs.readFileSync(SERVER_LOG, 'utf8').split(/\r?\n/);
      logTail = lines.slice(-15).join('\n');
    }
    failPlainEnglish(
      'Server Did Not Respond in Time',
      `The OIRMS server started (PID ${serverProc.pid}) but did not pass its health check within 30 seconds.\n${logTail}`,
      'Open logs/server.log to see the exact error.'
    );
  }

  log(`\nSUCCESS! OIRMS is running at ${appUrl}`);
  log(`  -> Logs folder : ${LOGS_DIR}`);
  log(`  -> Demo logins : admin@oirms.dev / recruiter1@oirms.dev / candidate1@oirms.dev (Password@123)`);
  log('  -> To stop OIRMS later, double-click stop.bat (or run ./stop.sh).\n');

  openBrowser(appUrl);
}

main().catch((err) => {
  failPlainEnglish('Unexpected Startup Error', err.message, 'Check logs/startup.log for details.');
});
