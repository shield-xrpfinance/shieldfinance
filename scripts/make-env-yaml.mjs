// Generates the Cloud Run --env-vars-file from the local .env without any
// secret value ever passing through a terminal or chat transcript.
// Usage: node scripts/make-env-yaml.mjs <output.yaml>
// Cloud Run supplies DATABASE_URL from the shield-main-database-url secret.
import { readFileSync, writeFileSync, chmodSync } from 'node:fs';

const out = process.argv[2];
if (!out) throw new Error('usage: make-env-yaml.mjs <output.yaml>');

const SKIP = new Set(['PORT', 'DATABASE_URL']); // Cloud Run injects both values.

const vars = {};
for (const line of readFileSync('.env', 'utf8').split('\n')) {
  const m = line.match(/^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);
  if (!m) continue;
  const [, k, raw] = m;
  if (SKIP.has(k)) continue;
  vars[k] = raw.replace(/^"(.*)"$/, '$1');
}

// JSON string quoting is valid YAML — safe for arbitrary values.
const yaml = Object.entries(vars)
  .map(([k, v]) => `${k}: ${JSON.stringify(v)}`)
  .join('\n');
writeFileSync(out, yaml + '\n');
chmodSync(out, 0o600);
console.log(`wrote ${out} with ${Object.keys(vars).length} vars (values not shown)`);
