/**
 * Saves the current Strapi content to src/data/strapi-snapshot.json and its media to public/uploads.
 *
 *   npm run strapi:snapshot
 *
 * The site always reads Strapi first. The snapshot is only used when Strapi cannot be reached at
 * build time (e.g. a demo deploy without a hosted Strapi). Re-run it after editing content.
 * Reads STRAPI_URL / STRAPI_TOKEN from the environment or from .env.
 */
import { existsSync, readFileSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fetchCollection, QUERIES } from '../src/lib/strapi-queries.mjs';

const root = path.join(import.meta.dirname, '..');
const env = { ...process.env };
const envFile = path.join(root, '.env');
if (existsSync(envFile)) {
  for (const line of readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    const m = /^\s*([A-Z_]+)\s*=\s*(.*)\s*$/.exec(line);
    if (m && env[m[1]] === undefined) env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}
const base = (env.STRAPI_URL || 'http://localhost:1337').replace(/\/+$/, '');

const snapshot = {};
for (const endpoint of Object.keys(QUERIES)) {
  snapshot[endpoint] = await fetchCollection(base, endpoint, env.STRAPI_TOKEN || undefined);
  console.log(`✓ ${endpoint}: ${snapshot[endpoint].length}`);
}
await mkdir(path.join(root, 'src', 'data'), { recursive: true });
await writeFile(path.join(root, 'src', 'data', 'strapi-snapshot.json'), JSON.stringify(snapshot, null, 2) + '\n');

// every media URL (originals and generated formats) referenced by the snapshot
const urls = new Set();
JSON.stringify(snapshot, (key, value) => {
  if (key === 'url' && typeof value === 'string' && /\.(webp|png|jpe?g|gif|avif|svg)$/i.test(value)) urls.add(value);
  return value;
});
const dir = path.join(root, 'public', 'uploads');
await mkdir(dir, { recursive: true });
let n = 0;
for (const url of urls) {
  const absolute = /^https?:\/\//.test(url) ? url : base + url;
  const file = path.join(dir, decodeURIComponent(new URL(absolute).pathname.split('/').pop()));
  if (existsSync(file)) continue;
  const res = await fetch(absolute);
  if (!res.ok) throw new Error(`Could not download ${absolute}: ${res.status}`);
  await writeFile(file, Buffer.from(await res.arrayBuffer()));
  n++;
}
console.log(`✓ snapshot written; ${urls.size} media files (${n} downloaded) in public/uploads`);
