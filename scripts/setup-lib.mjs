export function parseEnv(text) {
  /** @type {Record<string,string>} */
  const values = {};
  for (const line of text.split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z][A-Z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (!match) continue;
    let value = match[2];
    if (value.startsWith('"') && value.endsWith('"')) {
      try {
        value = JSON.parse(value);
      } catch {
        throw Error('An environment value has invalid quoting.');
      }
    } else if (value.startsWith("'") && value.endsWith("'")) value = value.slice(1, -1);
    else value = value.replace(/\s+#.*$/, '').trim();
    if (Object.hasOwn(values, match[1]))
      throw Error(`Duplicate environment variable ${match[1]}; fix the local file before setup.`);
    values[match[1]] = value;
  }
  return values;
}
export function localCredentials(status) {
  const url = status.API_URL || status.api_url;
  const publicKey = status.ANON_KEY || status.PUBLISHABLE_KEY || status.anon_key;
  const secret = status.SERVICE_ROLE_KEY || status.SECRET_KEY || status.service_role_key;
  if (
    typeof url !== 'string' ||
    typeof publicKey !== 'string' ||
    !publicKey ||
    typeof secret !== 'string' ||
    !secret
  )
    throw Error('Supabase did not return the required local URL and keys.');
  const parsed = new URL(url);
  if (!['127.0.0.1', 'localhost', '[::1]'].includes(parsed.hostname))
    throw Error('Setup accepts only a local Supabase URL.');
  return {
    NEXT_PUBLIC_SUPABASE_URL: parsed.origin,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: publicKey,
    SUPABASE_SERVICE_ROLE_KEY: secret,
  };
}
export function guardExistingEnv(text, mode) {
  const env = parseEnv(text);
  const configured = env.NEXT_PUBLIC_SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (mode === 'demo' && configured)
    throw Error(
      'Existing Supabase settings were preserved. Use a separate clone for demo mode, or change your local configuration yourself.',
    );
  if (
    mode === 'local' &&
    !env.NEXT_PUBLIC_SUPABASE_URL &&
    (env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || env.SUPABASE_SERVICE_ROLE_KEY)
  )
    throw Error(
      'Existing keys have no Supabase URL. Fix the local configuration before setup; keys were preserved.',
    );
  if (env.APP_URL && !['127.0.0.1', 'localhost', '[::1]'].includes(new URL(env.APP_URL).hostname))
    throw Error(
      'Existing APP_URL is not local. Setup will not replace a hosted app configuration.',
    );
  if (env.NEXT_PUBLIC_SUPABASE_URL) {
    let url;
    try {
      url = new URL(env.NEXT_PUBLIC_SUPABASE_URL);
    } catch {
      throw Error('Existing Supabase URL is invalid; fix it locally before setup.');
    }
    if (!['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname))
      throw Error('A hosted Supabase configuration already exists. Setup will not overwrite it.');
  }
  return env;
}
export function patchEnv(text, changes) {
  const remaining = new Set(Object.keys(changes));
  const lines = text
    .trimEnd()
    .split(/\r?\n/)
    .map((line) => {
      const key = line.match(/^\s*([A-Z][A-Z0-9_]*)\s*=/)?.[1];
      if (!key || !remaining.has(key)) return line;
      remaining.delete(key);
      return `${key}=${JSON.stringify(changes[key])}`;
    });
  for (const key of remaining) lines.push(`${key}=${JSON.stringify(changes[key])}`);
  return lines.join('\n') + '\n';
}
