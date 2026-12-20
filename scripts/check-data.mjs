// CI check: unique ids, pins inside the Udaipur box, every NEWS id exists. Exit 1 on problems.
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../public/data.js', import.meta.url), 'utf8');
const d = new Function(src + ';return {PLACES,NEWS,CATS}')();
const bad = [], ids = new Set();
for (const [id, name, cat, lat, lng] of d.PLACES) {
  if (ids.has(id)) bad.push('duplicate id ' + id); ids.add(id);
  if (!d.CATS[cat]) bad.push(`${id}: unknown category ${cat}`);
  if (!(lat > 24.45 && lat < 24.72 && lng > 73.5 && lng < 73.85)) bad.push(`${id} ${name}: pin outside Udaipur (${lat},${lng})`);
}
for (const n of d.NEWS) if (!ids.has(n)) bad.push('NEWS references missing id ' + n);
if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
console.log(`ok: ${d.PLACES.length} places`);
