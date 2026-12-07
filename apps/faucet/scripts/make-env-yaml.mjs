// Generates the Cloud Run --env-vars-file for the faucet app from local
// dotfiles, without any secret value transiting a terminal or chat.
// Usage: node scripts/make-env-yaml.mjs <output.yaml>
// Cloud Run supplies DATABASE_URL from the shield-faucet-database-url secret.
// The faucet degrades gracefully: without ADMIN_PRIVATE_KEY it runs in DEMO
// dispensing mode; without RECAPTCHA_* it skips bot verification.
import { readFileSync, writeFileSync, existsSync, chmodSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const out = process.argv[2];
if (!out) throw new Error('usage: make-env-yaml.mjs <output.yaml>');

const home = homedir();
const read = (p) => readFileSync(p, 'utf8').trim();

const vars = {
  NODE_ENV: 'production',
  FAUCET_API_KEY: read(join(home, '.shield-faucet-api-key')),
  FLARE_RPC_URL: 'https://coston2-api.flare.network/ext/C/rpc',
};
// Owner-supplied secrets for full function — included only when present.
for (const [k, f] of [
  ['ADMIN_PRIVATE_KEY', '.shield-faucet-admin-private-key'],
  ['RECAPTCHA_API_KEY', '.shield-faucet-recaptcha-api-key'],
  ['RECAPTCHA_PROJECT_ID', '.shield-faucet-recaptcha-project-id'],
]) {
  const p = join(home, f);
  if (existsSync(p)) vars[k] = read(p);
}

const yaml = Object.entries(vars).map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join('\n');
writeFileSync(out, yaml + '\n');
chmodSync(out, 0o600);
console.log(`wrote ${out} with ${Object.keys(vars).length} vars (values not shown)`);
