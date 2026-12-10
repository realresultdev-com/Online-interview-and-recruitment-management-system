const { spawn } = require('child_process');
const vm = require('vm');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');

/**
 * Code Execution Service
 *
 * Strategy:
 * 1. If JUDGE0_API_URL is configured in .env, submits code to Judge0 CE REST API
 *    for full multi-language sandboxed execution (JavaScript, Python, Java, C++).
 * 2. Otherwise, uses an isolated local sandbox:
 *    - JavaScript: executed inside Node's `vm` context with a strict 3000ms CPU timeout and captured stdout.
 *    - Python: executed via `python` / `python3` subprocess if installed on host with 5000ms timeout and no shell.
 *    - Java/C++: requires JUDGE0_API_URL (or local compiler) and returns a clear configuration notice if unavailable.
 */

const JUDGE0_LANGUAGE_IDS = {
  javascript: 63, // Node.js
  python: 71, // Python 3
  java: 62, // OpenJDK
  cpp: 54, // C++ (GCC)
};

async function executeViaJudge0({ language, code, stdin = '' }) {
  const languageId = JUDGE0_LANGUAGE_IDS[language];
  if (!languageId) {
    throw new ApiError(400, `Unsupported language: ${language}`);
  }

  const headers = { 'Content-Type': 'application/json' };
  if (env.judge0.apiKey) {
    headers['X-RapidAPI-Key'] = env.judge0.apiKey;
  }
  if (env.judge0.apiHost) {
    headers['X-RapidAPI-Host'] = env.judge0.apiHost;
  }

  const baseUrl = env.judge0.apiUrl.replace(/\/$/, '');
  const response = await fetch(`${baseUrl}/submissions?base64_encoded=false&wait=true`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      source_code: code,
      language_id: languageId,
      stdin,
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new ApiError(502, `Judge0 execution error: ${errText}`);
  }

  const result = await response.json();
  return {
    stdout: result.stdout || '',
    stderr: result.stderr || result.compile_output || '',
    status: result.status?.description || 'Completed',
    executionTime: result.time ? `${result.time}s` : null,
    runner: 'judge0',
  };
}

function executeJavaScriptLocal(code, stdin = '') {
  const startTime = Date.now();
  const stdoutLines = [];
  const stderrLines = [];

  const sandboxConsole = {
    log: (...args) => stdoutLines.push(args.map((a) => (typeof a === 'object' ? JSON.stringify(a) : String(a))).join(' ')),
    info: (...args) => stdoutLines.push(args.map(String).join(' ')),
    warn: (...args) => stderrLines.push(args.map(String).join(' ')),
    error: (...args) => stderrLines.push(args.map(String).join(' ')),
  };

  const sandbox = {
    console: sandboxConsole,
    STDIN: stdin,
    Math,
    JSON,
    Date,
    Array,
    Object,
    String,
    Number,
    Boolean,
    Map,
    Set,
    RegExp,
    parseInt,
    parseFloat,
  };

  try {
    const context = vm.createContext(sandbox);
    const script = new vm.Script(code, { filename: 'interview-solution.js' });
    const returnValue = script.runInContext(context, { timeout: 3000 });
    if (returnValue !== undefined && stdoutLines.length === 0) {
      stdoutLines.push(typeof returnValue === 'object' ? JSON.stringify(returnValue) : String(returnValue));
    }
    return {
      stdout: stdoutLines.join('\n'),
      stderr: stderrLines.join('\n'),
      status: 'Accepted',
      executionTime: `${Date.now() - startTime}ms`,
      runner: 'local-node-vm',
    };
  } catch (err) {
    return {
      stdout: stdoutLines.join('\n'),
      stderr: err.message,
      status: 'Runtime Error',
      executionTime: `${Date.now() - startTime}ms`,
      runner: 'local-node-vm',
    };
  }
}

function executePythonLocal(code, stdin = '') {
  return new Promise((resolve) => {
    const startTime = Date.now();
    const cmd = process.platform === 'win32' ? 'python' : 'python3';
    const child = spawn(cmd, ['-I', '-c', code], {
      timeout: 5000,
      shell: false,
    });

    let stdout = '';
    let stderr = '';

    child.stdout.on('data', (d) => {
      stdout += d.toString();
    });
    child.stderr.on('data', (d) => {
      stderr += d.toString();
    });

    child.on('error', (err) => {
      resolve({
        stdout: '',
        stderr: `Python runtime unavailable on host (${err.message}). Configure JUDGE0_API_URL in .env for remote Python execution.`,
        status: 'Runner Unavailable',
        executionTime: `${Date.now() - startTime}ms`,
        runner: 'local-python',
      });
    });

    child.on('close', (exitCode) => {
      resolve({
        stdout: stdout.trimEnd(),
        stderr: stderr.trimEnd(),
        status: exitCode === 0 ? 'Accepted' : 'Runtime Error',
        executionTime: `${Date.now() - startTime}ms`,
        runner: 'local-python',
      });
    });

    if (stdin) {
      child.stdin.write(stdin);
    }
    child.stdin.end();
  });
}

async function executeCode({ language, code, stdin = '' }) {
  if (!code || !code.trim()) {
    throw new ApiError(400, 'Code snippet cannot be empty');
  }

  if (env.judge0.apiUrl) {
    return executeViaJudge0({ language, code, stdin });
  }

  if (language === 'javascript') {
    return executeJavaScriptLocal(code, stdin);
  }
  if (language === 'python') {
    return executePythonLocal(code, stdin);
  }

  return {
    stdout: '',
    stderr: `Compiled language "${language}" requires JUDGE0_API_URL to be configured in server .env (see README). JavaScript runs natively via isolated Node VM.`,
    status: 'Judge0 Required',
    executionTime: '0ms',
    runner: 'none',
  };
}

module.exports = { executeCode };
