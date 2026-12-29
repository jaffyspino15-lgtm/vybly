import { spawn } from 'node:child_process';
import readline from 'node:readline';

const isWindows = process.platform === 'win32';
const npmCmd = isWindows ? 'npm.cmd' : 'npm';

const services = [
  {
    name: 'backend',
    color: '\x1b[36m', // cyan
    args: ['--prefix', 'backend', 'run', 'dev'],
  },
  {
    name: 'frontend',
    color: '\x1b[35m', // magenta
    args: ['--prefix', 'frontend', 'run', 'dev'],
  },
];

const reset = '\x1b[0m';
const dim = '\x1b[2m';
const padWidth = Math.max(...services.map((s) => s.name.length));
const children = [];
let shuttingDown = false;

function prefixStream(stream, label, color, isError = false) {
  if (!stream) return;
  const rl = readline.createInterface({ input: stream });
  rl.on('line', (line) => {
    const out = `${color}[${label.padEnd(padWidth)}]${reset} ${line}`;
    if (isError) process.stderr.write(`${out}\n`);
    else process.stdout.write(`${out}\n`);
  });
}

function killChild(child) {
  if (!child || child.exitCode !== null || child.killed) return;
  if (isWindows && child.pid) {
    spawn('taskkill', ['/pid', String(child.pid), '/t', '/f'], { stdio: 'ignore' });
  } else {
    try {
      child.kill('SIGTERM');
    } catch {
      // ignore if already exited
    }
  }
}

function shutdown(exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  process.stdout.write(`\n${dim}Stopping backend and frontend...${reset}\n`);
  for (const child of children) killChild(child);
  setTimeout(() => process.exit(exitCode), 300);
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

process.stdout.write(`${dim}Starting VYBLY backend (4000) and frontend (5173)... Press Ctrl+C to stop both.${reset}\n\n`);

for (const svc of services) {
  const child = isWindows
    ? spawn('cmd.exe', ['/d', '/s', '/c', 'npm', ...svc.args], {
        cwd: process.cwd(),
        env: process.env,
        stdio: ['ignore', 'pipe', 'pipe'],
      })
    : spawn(npmCmd, svc.args, {
        cwd: process.cwd(),
        env: process.env,
        stdio: ['ignore', 'pipe', 'pipe'],
      });

  prefixStream(child.stdout, svc.name, svc.color, false);
  prefixStream(child.stderr, svc.name, svc.color, true);

  child.on('error', (err) => {
    process.stderr.write(`${svc.color}[${svc.name.padEnd(padWidth)}]${reset} Failed to start: ${err.message}\n`);
    shutdown(1);
  });

  child.on('exit', (code) => {
    if (!shuttingDown) {
      process.stdout.write(`${svc.color}[${svc.name.padEnd(padWidth)}]${reset} exited with code ${code ?? 0}\n`);
      shutdown(code ?? 0);
    }
  });

  children.push(child);
}
