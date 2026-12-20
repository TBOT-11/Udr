// Dwaar Worker. Static files come from ./public (free, unlimited). This code only runs for:
//   /api/content  -> places, offers, events, news from Neon, cached at the edge for 1 hour
//   /api/hit      -> privacy-friendly tap counter (Cloudflare Analytics Engine, no cookies, no IPs)
//   /api/enquiry  -> saved to Neon Postgres over HTTPS
//   /media/*      -> photos from the R2 bucket, edge-cached for a day
// Secret: DATABASE_URL (Neon connection string) is a Worker secret, never in code.
const MAX_BODY = 10_000;
const json = (d, s = 200, h = {}) => new Response(JSON.stringify(d), { status: s, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...h } });
const clean = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : '');

async function neon(env, query, params = []) {
  const host = new URL(env.DATABASE_URL).hostname;
  const r = await fetch(`https://${host}/sql`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Neon-Connection-String': env.DATABASE_URL, 'Neon-Raw-Text-Output': 'true' }, body: JSON.stringify({ query, params }) });
  if (!r.ok) throw new Error(`neon ${r.status}`);
  return r.json();
}

// Content lives in Neon so it can be edited with plain SQL, no redeploy. One hour at the edge keeps the free
// database asleep almost all day; if Neon is down the page falls back to the copy built into data.js.
async function content(request, env, ctx) {
  const key = new Request(new URL('/api/content', request.url).toString());
  const hit = await caches.default.match(key);
  if (hit) return hit;
  try {
    const res = await neon(env, 'SELECT key, data FROM content');
    const out = {};
    for (const row of res.rows) {
      const k = row.key ?? row[0], v = row.data ?? row[1];
      out[k] = typeof v === 'string' ? JSON.parse(v) : v;
    }
    if (!out.places || !out.places.length) throw new Error('empty content');
    const r = json(out, 200, { 'Cache-Control': 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400' });
    ctx.waitUntil(caches.default.put(key, r.clone()));
    return r;
  } catch (e) {
    console.error('content failed', e);
    return json({ ok: false }, 503);
  }
}

const HIT_KINDS = new Set(['open', 'whatsapp', 'surprise']);
async function hit(request, env) {
  if (request.method !== 'POST') return json({ ok: false }, 405);
  try {
    const t = await request.text();
    if (t.length > 300) return json({ ok: false }, 413);
    const b = JSON.parse(t);
    if (!HIT_KINDS.has(b.kind) || !/^[a-z0-9]{2,6}$/.test(String(b.id))) return json({ ok: false }, 400);
    if (env.HITS) env.HITS.writeDataPoint({ blobs: [b.kind, b.id], doubles: [1], indexes: [b.id] });
    return new Response(null, { status: 204 });
  } catch { return json({ ok: false }, 400); }
}

async function enquiry(request, env) {
  if (request.method !== 'POST') return json({ ok: false, error: 'Method not allowed.' }, 405);
  let b;
  try { const t = await request.text(); if (t.length > MAX_BODY) return json({ ok: false, error: 'That message is too long.' }, 413); b = JSON.parse(t); }
  catch { return json({ ok: false, error: 'We could not read that form.' }, 400); }
  if (clean(b.website, 200)) return json({ ok: true }); // honeypot
  const name = clean(b.name, 100), email = clean(b.email, 200), phone = clean(b.phone, 30), month = clean(b.travel_month, 20), msg = clean(b.message, 2000);
  const group = Math.max(1, Math.min(100, parseInt(b.group_size, 10) || 1));
  if (!name || !msg || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ ok: false, error: 'Please fill in your name, a valid email and a message.' }, 400);
  try { await neon(env, 'INSERT INTO enquiries (name, email, phone, travel_month, group_size, message) VALUES ($1,$2,$3,$4,$5,$6)', [name, email, phone, month, group, msg]); }
  catch (e) { console.error('enquiry insert failed', e); return json({ ok: false, error: 'We could not save your enquiry just now. Please try again later.' }, 503); }
  return json({ ok: true });
}

const MEDIA = /\.(avif|webp|jpe?g|png|svg|mp4|webm)$/i;
async function media(request, env, ctx, url) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Method not allowed', { status: 405 });
  const key = decodeURIComponent(url.pathname.slice('/media/'.length));
  if (!key || key.includes('..') || !MEDIA.test(key)) return new Response('Not found', { status: 404 });
  const cached = await caches.default.match(request);
  if (cached) return cached;
  const obj = await env.MEDIA.get(key);
  if (!obj) return new Response('Not found', { status: 404 });
  const h = new Headers(); obj.writeHttpMetadata(h); h.set('ETag', obj.httpEtag); h.set('Cache-Control', 'public, max-age=86400, immutable');
  const res = new Response(request.method === 'HEAD' ? null : obj.body, { headers: h });
  if (request.method === 'GET') ctx.waitUntil(caches.default.put(request, res.clone()));
  return res;
}

// Site files are read from GitHub (public/ on main) and cached at the edge, so `git push` is the deploy.
// If GitHub is slow or down, the copy bundled with the Worker (ASSETS) is served instead.
const RAW = 'https://raw.githubusercontent.com/TBOT-11/Udr/main/public';
const FILES = { '/': 'index.html', '/index.html': 'index.html', '/app.js': 'app.js', '/app.css': 'app.css', '/art.js': 'art.js', '/data.js': 'data.js', '/directory.json': 'directory.json', '/favicon.svg': 'favicon.svg' };
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json; charset=utf-8', svg: 'image/svg+xml', webp: 'image/webp' };
const SEC = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin', 'Permissions-Policy': 'camera=(), microphone=(), geolocation=(self)' };
async function site(request, env, ctx, name) {
  const ext = name.split('.').pop();
  let body = null;
  try {
    const r = await fetch(`${RAW}/${name}`, { cf: { cacheTtl: 120, cacheEverything: true } });
    if (r.ok) body = await r.arrayBuffer();
  } catch (e) { console.error('github fetch failed', name, e); }
  if (!body) return env.ASSETS.fetch(request);
  const h = new Headers(SEC);
  h.set('Content-Type', TYPES[ext]); h.set('Cache-Control', ext === 'webp' ? 'public, max-age=86400' : 'public, max-age=120, stale-while-revalidate=3600');
  return new Response(request.method === 'HEAD' ? null : body, { headers: h });
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const p = url.pathname;
    if (p === '/api/content') return request.method === 'GET' ? content(request, env, ctx) : json({ ok: false }, 405);
    if (p === '/api/hit') return hit(request, env);
    if (p === '/api/enquiry') return enquiry(request, env);
    if (p.startsWith('/media/')) return media(request, env, ctx, url);
    if (p === '/api/health') return json({ ok: true });
    if (p.startsWith('/api/')) return json({ ok: false, error: 'Not found.' }, 404);
    if ((request.method === 'GET' || request.method === 'HEAD') && (FILES[p] || /^\/img\/[a-z0-9-]+\.webp$/.test(p))) return site(request, env, ctx, FILES[p] || p.slice(1));
    return env.ASSETS.fetch(request);
  }
};
