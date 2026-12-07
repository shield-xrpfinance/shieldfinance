// Generates the Cloud Run --env-vars-file for the governance (vote) app from
// local dotfiles + the main app's .env, without any secret value transiting a
// terminal or chat. Usage: node scripts/make-env-yaml.mjs <output.yaml>
// Cloud Run supplies DATABASE_URL from the shield-vote-database-url secret.
import { readFileSync, writeFileSync, existsSync, chmodSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const out = process.argv[2];
if (!out) throw new Error('usage: make-env-yaml.mjs <output.yaml>');

const home = homedir();
const read = (p) => readFileSync(p, 'utf8').trim();

// Reused from the main app's .env (same XUMM app + walletconnect project).
const mainEnv = {};
const mainEnvPath = join(home, 'Documents/shield-finance/.env');
if (existsSync(mainEnvPath)) {
  for (const line of readFileSync(mainEnvPath, 'utf8').split('\n')) {
    const m = line.match(/^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);
    if (m) mainEnv[m[1]] = m[2].replace(/^"(.*)"$/, '$1');
  }
}

const vars = {
  NODE_ENV: 'production',
  BRIDGE_SECRET: read(join(home, '.shield-vote-bridge-secret')),
  ADMIN_TOKEN: read(join(home, '.shield-vote-admin-token')),
};
// Optional reused secrets — only include if present in the main app's .env.
for (const k of ['XUMM_API_KEY', 'XUMM_API_SECRET']) {
  if (mainEnv[k]) vars[k] = mainEnv[k];
}
// Optional, only if the owner has dropped them in later (github integration).
for (const [k, f] of [['GITHUB_TOKEN', '.shield-vote-github-token'],
                       ['GITHUB_WEBHOOK_SECRET', '.shield-vote-github-webhook-secret']]) {
  const p = join(home, f);
  if (existsSync(p)) vars[k] = read(p);
}

const yaml = Object.entries(vars).map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join('\n');
writeFileSync(out, yaml + '\n');
chmodSync(out, 0o600);
console.log(`wrote ${out} with ${Object.keys(vars).length} vars (values not shown)`);
