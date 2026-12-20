# Dwaar · Udaipur

Mobile-first Udaipur guide. Static site in `public/`, one small Worker (`worker.js`).
Free tiers only: Cloudflare Workers + static assets, R2 (`dwaar-media`), Neon (`enquiries`).

- Map: real OpenStreetMap data via OpenFreeMap vector tiles, drawn with MapLibre GL (bundled in `public/vendor`). No API key, no Google.
- Content lives in `public/data.js`. Set `CONFIG.WA_NUMBER` there for WhatsApp.
- Pins with the last field `1` were checked against OpenStreetMap (Nominatim); `0` are approximate and say so in the app.
- Deploy: `npx wrangler deploy`.
