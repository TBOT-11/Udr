// Prints SQL that (re)seeds Neon `content` from public/data.js:  node scripts/make-seed.mjs | psql "$DATABASE_URL"
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../public/data.js', import.meta.url), 'utf8');
const d = new Function(src + ';return {places:PLACES,news:NEWS,offers:OFFERS,events:EVENTS}')();
const q = (v) => "'" + JSON.stringify(v).replace(/'/g, "''") + "'::jsonb";
for (const [k, v] of Object.entries(d))
  console.log(`INSERT INTO content(key,data) VALUES ('${k}',${q(v)}) ON CONFLICT (key) DO UPDATE SET data=EXCLUDED.data, updated_at=now();`);
