# Dwaar · Udaipur

Mobile-first Udaipur guide. Static site in `public/`, one small Worker (`worker.js`). Free tiers only.

| Piece | What it does | Free-tier note |
|---|---|---|
| Cloudflare Workers + static assets | Serves the site; Worker handles `/api/*` and `/media/*` | Static files are free and unlimited |
| Cloudflare R2 `dwaar-media` | Photos at `/media/<file>` (edge cached 1 day) | Stay under 5 GB |
| Cloudflare Analytics Engine `dwaar_hits` | Cookie-free counts of pin opens, Surprise and WhatsApp taps | 100k points/day |
| Cloudflare Workers Logs | `observability` in `wrangler.toml` | Free quota |
| Neon `content` table | Places, offers, events, news, editable with SQL, no redeploy | Edge cache (1 h) keeps the DB asleep |
| Neon `enquiries` table | Enquiry form posts | |
| GitHub Actions | `check` on every push/PR, `deploy` on `main` | Needs 2 secrets, see `deploy.yml` |

- Map: real OpenStreetMap data via OpenFreeMap vector tiles, drawn with MapLibre GL 5.24.2 from jsDelivr (pinned). No API key, no Google.
- Content: edit rows in Neon (`UPDATE content SET data = ... WHERE key = 'offers'`) and it shows within an hour. If Neon is down, the page uses the copy in `public/data.js`. Reseed Neon from the file with `node scripts/make-seed.mjs`.
- WhatsApp: set `CONFIG.WA_NUMBER` in `public/data.js`.
- Pins whose last field is `1` were checked against OpenStreetMap; `0` are approximate and say so in the app.
- Read the counts: Cloudflare dashboard > Analytics Engine, SQL `SELECT blob1 AS kind, blob2 AS place, SUM(_sample_interval) n FROM dwaar_hits GROUP BY 1,2 ORDER BY n DESC`.

## Deploying

The Worker serves `public/*` straight from this repo (`raw.githubusercontent.com`, cached at the edge for about 2 minutes), so **`git push` to `main` is the deploy** for the page, styles, scripts and `public/directory.json`. The copy bundled with the Worker is only a fallback. Changes to `worker.js` or `wrangler.toml` still need a Worker deploy (the GitHub Action, or `npx wrangler deploy`).

`public/directory.json` holds the OpenStreetMap listings (ODbL, © OpenStreetMap contributors). Rebuild it with `node scripts/make-directory.mjs` after refreshing `data/osm_places.json`.
