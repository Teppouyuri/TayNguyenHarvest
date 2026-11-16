import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync, mkdirSync, chmodSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';
import { randomBytes } from 'node:crypto';
import { guardExistingEnv, localCredentials, patchEnv } from './setup-lib.mjs';
const root = dirname(dirname(fileURLToPath(import.meta.url)));
process.chdir(root);
const flag = process.argv[2];
if (!['--local', '--demo'].includes(flag)) {
  console.log(
    'Usage: node scripts/setup.mjs --local | --demo\nRequires Node 22.13+. Local mode also needs Docker Desktop running.\nInstalls locked dependencies; never resets databases or prints keys.',
  );
  process.exit(flag === '--help' || !flag ? 0 : 1);
}
const mode = flag.slice(2);
function npm(args, options = {}) {
  // npm_execpath is set by npm run; direct node invocation uses the installed npm command.
  const cli = process.env.npm_execpath;
  return cli && existsSync(cli)
    ? spawnSync(process.execPath, [cli, ...args], options)
    : spawnSync(process.platform === 'win32' ? 'npm.cmd' : 'npm', args, {
        ...options,
        shell: process.platform === 'win32',
      });
}
function privateLog(name, result) {
  mkdirSync('.data', { recursive: true });
  const path = join('.data', name);
  writeFileSync(path, `${result.stdout ?? ''}\n${result.stderr ?? ''}`, { mode: 0o600 });
  if (process.platform !== 'win32') chmodSync(path, 0o600);
}
function cli(args, logName) {
  const result = npm(['exec', '--no', '--', 'supabase', ...args], {
    encoding: 'utf8',
    maxBuffer: 32 * 1024 * 1024,
  });
  privateLog(logName, result);
  if (result.status !== 0)
    throw Error(
      `Supabase step failed. Inspect .data/${logName} locally; it may contain local credentials. Nothing was reset.`,
    );
  return result.stdout;
}
try {
  const [major, minor] = process.versions.node.split('.').map(Number);
  if (major < 22 || (major === 22 && minor < 13))
    throw Error('Install Node.js 22.13+ and reopen the terminal before running setup.');
  const envPath = join(root, '.env.local');
  const text = existsSync(envPath)
    ? readFileSync(envPath, 'utf8')
    : readFileSync('.env.example', 'utf8');
  const existing = guardExistingEnv(text, mode);
  if (mode === 'local') {
    const docker = spawnSync('docker', ['info', '--format', '{{.ServerVersion}}'], {
      encoding: 'utf8',
    });
    if (docker.status !== 0)
      throw Error(
        'Docker is not ready. Open Docker Desktop, wait until it is running, then rerun setup.',
      );
  }
  console.log('Installing dependencies from package-lock.json...');
  const install = npm(['ci'], { stdio: 'inherit' });
  if (install.status !== 0)
    throw Error(
      'Dependency installation failed. Resolve the package-manager error and rerun setup.',
    );
  const changes = { APP_URL: existing.APP_URL || 'http://127.0.0.1:3000' };
  if (mode === 'local') {
    console.log(
      'Starting local Supabase. First startup downloads Docker images and may take several minutes.',
    );
    cli(['start'], 'supabase-start.log');
    console.log('Applying pending local migrations without resetting data...');
    cli(['migration', 'up'], 'supabase-migrations.log');
    const raw = cli(['status', '-o', 'json'], 'supabase-status.log');
    let status;
    try {
      status = JSON.parse(raw);
    } catch {
      throw Error(
        'Cannot read Supabase status. Inspect the private local status log; do not share its keys.',
      );
    }
    Object.assign(changes, localCredentials(status));
    if (!existing.CRON_SECRET) changes.CRON_SECRET = randomBytes(32).toString('base64url');
  }
  writeFileSync(envPath, patchEnv(text, changes), { mode: 0o600 });
  if (process.platform !== 'win32') chmodSync(envPath, 0o600);
  console.log(
    mode === 'local'
      ? 'Local database connection saved privately to .env.local.'
      : 'Simulator configuration is ready. No database or email provider is used.',
  );
  console.log('Run npm run dev, then open http://127.0.0.1:3000');
  if (mode === 'local')
    console.log(
      'Studio: http://127.0.0.1:54323\nLocal Auth email inbox: http://127.0.0.1:54324\nNo admin password is created. See docs/OTHER_COMPUTER.md for trusted role setup.',
    );
} catch (error) {
  console.error(error instanceof Error ? error.message : 'Setup failed.');
  process.exitCode = 1;
}
