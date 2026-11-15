import { execFileSync } from 'node:child_process';
const names = execFileSync('git', ['diff', '--cached', '--name-only', '-z'], { encoding: 'utf8' })
  .split('\0')
  .filter(Boolean);
const patterns = [
  /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
  /AKIA[A-Z0-9]{16}/,
  /gh[pousr]_[A-Za-z0-9]{30,}/,
  /sb_secret_[A-Za-z0-9_-]{20,}/,
  /re_[A-Za-z0-9]{28,}/,
  /whsec_[A-Za-z0-9+/]{32,}/,
  /eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}/,
];
let flagged = false;
for (const name of names) {
  if (/(^|\/)\.env/.test(name) && name !== '.env.example') {
    console.error('Environment file staged: ' + name);
    flagged = true;
    continue;
  }
  if (/\.(jpg|png|webp|woff2?)$/.test(name)) continue;
  let content;
  try {
    content = execFileSync('git', ['show', `:${name}`], {
      encoding: 'utf8',
      maxBuffer: 5 * 1024 * 1024,
    });
  } catch {
    continue;
  }
  if (patterns.some((p) => p.test(content))) {
    console.error('Potential secret pattern in: ' + name);
    flagged = true;
  }
}
if (flagged) process.exit(1);
console.log(
  `Staged secret-pattern scan passed (${names.length} files). This heuristic is not a substitute for review.`,
);
