import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseEnv, patchEnv, guardExistingEnv, localCredentials } from '../scripts/setup-lib.mjs';
test('setup preserves unrelated local settings and never replaces hosted configuration', () => {
  const source = '# Local settings\nAPP_URL=\nRESEND_API_KEY="fixture-provider-value"\n';
  const updated = patchEnv(source, { APP_URL: 'http://127.0.0.1:3000' });
  assert.equal(parseEnv(updated).RESEND_API_KEY, 'fixture-provider-value');
  assert.equal(parseEnv(updated).APP_URL, 'http://127.0.0.1:3000');
  assert.throws(
    () => guardExistingEnv('NEXT_PUBLIC_SUPABASE_URL=https://project.supabase.co\n', 'local'),
    /hosted/,
  );
  assert.throws(
    () => guardExistingEnv('NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321\n', 'demo'),
    /preserved/,
  );
  assert.throws(
    () => guardExistingEnv('SUPABASE_SERVICE_ROLE_KEY=fixture-server-value\n', 'local'),
    /preserved/,
  );
  assert.throws(() => parseEnv('APP_URL=a\nAPP_URL=b'), /Duplicate/);
});
test('setup only accepts complete local Supabase status and handles quoted values', () => {
  assert.deepEqual(
    localCredentials({
      API_URL: 'http://127.0.0.1:54321',
      ANON_KEY: 'fixture-public',
      SERVICE_ROLE_KEY: 'fixture-private',
    }),
    {
      NEXT_PUBLIC_SUPABASE_URL: 'http://127.0.0.1:54321',
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'fixture-public',
      SUPABASE_SERVICE_ROLE_KEY: 'fixture-private',
    },
  );
  assert.throws(
    () =>
      localCredentials({ API_URL: 'https://remote.example', ANON_KEY: 'x', SERVICE_ROLE_KEY: 'y' }),
    /local/,
  );
  assert.throws(() => localCredentials({ API_URL: 'http://127.0.0.1:54321' }), /required/);
  assert.equal(parseEnv("A='value with space'\nB=plain # comment").A, 'value with space');
  assert.equal(parseEnv("A='value with space'\nB=plain # comment").B, 'plain');
});
