/**
 * Checks the build output (dist/) is detected as Astro only:
 *  - no Webflow signals: data-wf-site, a window.Webflow global, a Webflow generator meta,
 *    Webflow-hosted assets (website-files.com / webflow.com / Webflow's cloudfront)
 *  - Astro signals on every page: <meta name="generator" content="Astro …"> and an external /_astro/*.css
 *
 *   npm run build && npm run check:fingerprints
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

const dist = path.join(import.meta.dirname, '..', 'dist');
const files = [];
(function walk(dir) {
  for (const f of readdirSync(dir)) {
    const p = path.join(dir, f);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.(html|js|css)$/.test(f)) files.push(p);
  }
})(dist);

const problems = [];
const rules = [
  [/data-wf-site/, 'data-wf-site attribute'],
  [/window\.Webflow\b|(?<![\w."'-])Webflow\.(push|require|env)\b/, 'window.Webflow global'],
  [/<meta[^>]+content="Webflow"[^>]*name="generator"|<meta[^>]+name="generator"[^>]+content="Webflow/i, 'Webflow generator meta'],
  [/website-files\.com|d3e54v103j8qbb\.cloudfront\.net|https?:\/\/(www\.)?webflow\.com\/(?!templates\/designers)/, 'Webflow-hosted asset or link'],
  [/This site was created in Webflow|Last Published:/, 'Webflow export comment'],
];
let pages = 0;
for (const file of files) {
  const s = readFileSync(file, 'utf8');
  const rel = path.relative(dist, file);
  for (const [re, label] of rules) if (re.test(s)) problems.push(`${rel}: ${label}`);
  if (file.endsWith('.html')) {
    pages++;
    if (!/<meta name="generator" content="Astro v[\d.]+"/.test(s)) problems.push(`${rel}: missing Astro generator meta`);
    if (!/<link rel="stylesheet" href="\/_astro\/[^"]+\.css"/.test(s)) problems.push(`${rel}: missing external /_astro/*.css`);
  }
}
if (problems.length) {
  console.error(`✗ ${problems.length} fingerprint problem(s):\n  ` + problems.join('\n  '));
  process.exit(1);
}
console.log(`✓ ${pages} pages and ${files.length - pages} assets: Astro signals present, no Webflow signals`);
