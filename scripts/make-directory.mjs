// Builds the Directory from OpenStreetMap data (ODbL) saved in data/osm_places.json.
//   node scripts/make-directory.mjs > /tmp/directory.sql   (SQL for Neon `content` key "directory")
// Row: [osmId, name, cat, lat, lng, kind, website, phone, hours]
import { readFileSync, writeFileSync } from 'node:fs';
const src = readFileSync(new URL('../public/data.js', import.meta.url), 'utf8');
const { places } = new Function(src + ';return {places:PLACES}')();
const osm = JSON.parse(readFileSync(new URL('../data/osm_places.json', import.meta.url), 'utf8'));
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '');
const km = (a, b, c, d) => Math.hypot((a - c) * 111, (b - d) * 101);
const seen = new Set(places.map((p) => norm(p[1])));
const out = [];
for (const r of osm) {
  const k = norm(r.name);
  if (k.length < 3 || seen.has(k)) continue;
  if (places.some((p) => km(p[3], p[4], r.lat, r.lng) < 0.05 && (norm(p[1]).includes(k) || k.includes(norm(p[1]))))) continue;
  seen.add(k);
  const web = r.web && /^https?:\/\//.test(r.web) ? r.web : null;
  out.push([r.osm, r.name.slice(0, 80), r.cat, r.lat, r.lng, r.kind, web, r.phone || null, (r.hours || '').slice(0, 80) || null]);
}
const q = "'" + JSON.stringify(out).replace(/'/g, "''") + "'::jsonb";
console.log(`INSERT INTO content(key,data) VALUES ('directory',${q}) ON CONFLICT (key) DO UPDATE SET data=EXCLUDED.data, updated_at=now();`);
console.error('directory rows:', out.length);
writeFileSync(new URL('../data/directory.json', import.meta.url), JSON.stringify(out));
