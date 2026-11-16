import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseEnv } from './setup-lib.mjs';
const root = dirname(dirname(fileURLToPath(import.meta.url)));
try {
  const env = parseEnv(readFileSync(join(root, '.env.local'), 'utf8'));
  const origin = new URL(env.APP_URL || 'http://127.0.0.1:3000');
  if (!['127.0.0.1', 'localhost', '[::1]'].includes(origin.hostname))
    throw Error('This worker only calls a local app origin.');
  if (!env.CRON_SECRET)
    throw Error('Configure CRON_SECRET locally, or run npm run setup:local first.');
  async function tick() {
    for (const path of ['/api/cron/expire', '/api/cron/email']) {
      try {
        const r = await fetch(new URL(path, origin), {
          method: 'POST',
          headers: { Authorization: `Bearer ${env.CRON_SECRET}` },
          signal: AbortSignal.timeout(30000),
        });
        console.log(`${new Date().toISOString()} ${path}: HTTP ${r.status}`);
      } catch {
        console.error('Local app job could not run; check that npm run dev is running.');
      }
    }
  }
  await tick();
  if (process.argv.includes('--watch')) {
    console.log('Local jobs run every minute. Ctrl+C to stop.');
    setInterval(() => {
      void tick();
    }, 60000);
  }
} catch (e) {
  console.error(e instanceof Error ? e.message : 'Cannot start local jobs.');
  process.exitCode = 1;
}
