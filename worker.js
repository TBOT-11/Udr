// Dwaar Worker. Static files come from ./public (free, unlimited). This code only runs for
//   /api/enquiry  -> saved to Neon Postgres over HTTPS
//   /media/*      -> photos from the R2 bucket, edge-cached for a day
// Secret: DATABASE_URL (Neon connection string) is a Worker secret, never in code.
const MAX_BODY = 10_000;
const json = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
const clean = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : '');

async function neon(env, query, params = []) {
  const host = new URL(env.DATABASE_URL).hostname;
  const r = await fetch(`https://${host}/sql`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Neon-Connection-String': env.DATABASE_URL, 'Neon-Raw-Text-Output': 'true' }, body: JSON.stringify({ query, params }) });
  if (!r.ok) throw new Error(`neon ${r.status}`);
  return r.json();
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
  const hit = await caches.default.match(request);
  if (hit) return hit;
  const obj = await env.MEDIA.get(key);
  if (!obj) return new Response('Not found', { status: 404 });
  const h = new Headers(); obj.writeHttpMetadata(h); h.set('ETag', obj.httpEtag); h.set('Cache-Control', 'public, max-age=86400, immutable');
  const res = new Response(request.method === 'HEAD' ? null : obj.body, { headers: h });
  if (request.method === 'GET') ctx.waitUntil(caches.default.put(request, res.clone()));
  return res;
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === '/api/enquiry') return enquiry(request, env);
    if (url.pathname.startsWith('/media/')) return media(request, env, ctx, url);
    if (url.pathname === '/api/health') return json({ ok: true });
    if (url.pathname.startsWith('/api/')) return json({ ok: false, error: 'Not found.' }, 404);
    return env.ASSETS.fetch(request);
  }
};
