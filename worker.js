// Dwaar Worker. Static files come from ./public (free, unlimited). This code only runs for:
//   /api/content  -> places, offers, events, news from Neon, cached at the edge for 1 hour
//   /api/hit      -> privacy-friendly tap counter (Cloudflare Analytics Engine, no cookies, no IPs)
//   /api/enquiry  -> saved to Neon Postgres over HTTPS
//   /media/*      -> photos from the R2 bucket, edge-cached for a day (never pending/ uploads)
//   /api/listing  -> café listing form: validated, photos to R2 under pending/, row saved to Neon as 'pending'
//   /api/form-token -> signed timestamp used as a time-trap against bots
// Secrets: DATABASE_URL (Neon connection string) and TURNSTILE_SECRET are Worker secrets, never in code.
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

// ───── Café listing form ─────
const AMENITIES = new Set(['Lake view', 'Rooftop', 'Wi-Fi', 'Parking', 'Live music', 'Pet friendly', 'Air conditioning', 'Outdoor seating', 'Kid friendly', 'UPI / cards accepted', 'Serves alcohol', 'Wheelchair access']);
const PRICES = new Set(['₹', '₹₹', '₹₹₹', '₹₹₹₹']);
const DIETS = new Set(['veg', 'nonveg', 'both']);
const MAX_FILE = 3_500_000, MAX_FORM = 14_000_000;
const enc = new TextEncoder();
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
async function hmac(secret, msg) {
  const k = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', k, enc.encode(msg)));
}
async function sha(s) { return hex(await crypto.subtle.digest('SHA-256', enc.encode(s))); }

async function formToken(env) {
  const t = String(Date.now());
  return json({ t: env.TURNSTILE_SECRET ? `${t}.${await hmac(env.TURNSTILE_SECRET, 'form:' + t)}` : t });
}
async function tokenOk(env, tok) {
  if (!env.TURNSTILE_SECRET) return true;
  const [t, sig] = String(tok || '').split('.');
  if (!t || !sig || sig !== (await hmac(env.TURNSTILE_SECRET, 'form:' + t))) return false;
  const age = Date.now() - Number(t);
  return age >= 6000 && age <= 4 * 3600 * 1000;
}
async function turnstileOk(env, token, ip) {
  if (!env.TURNSTILE_SECRET) return true;
  if (!token) return false;
  try {
    const fd = new FormData(); fd.append('secret', env.TURNSTILE_SECRET); fd.append('response', token); if (ip) fd.append('remoteip', ip);
    const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: fd });
    return !!(await r.json()).success;
  } catch { return false; }
}
function imageKind(u8) {
  if (u8.length > 12 && u8[0] === 0xff && u8[1] === 0xd8 && u8[2] === 0xff) return ['jpg', 'image/jpeg'];
  if (u8.length > 12 && u8[0] === 0x89 && u8[1] === 0x50 && u8[2] === 0x4e && u8[3] === 0x47) return ['png', 'image/png'];
  if (u8.length > 12 && u8[0] === 0x52 && u8[1] === 0x49 && u8[2] === 0x46 && u8[3] === 0x46 && u8[8] === 0x57 && u8[9] === 0x45 && u8[10] === 0x42 && u8[11] === 0x50) return ['webp', 'image/webp'];
  return null;
}
const fail = (msg, s = 400) => json({ ok: false, error: msg }, s);

async function listing(request, env) {
  if (request.method !== 'POST') return fail('Method not allowed.', 405);
  if (!(request.headers.get('content-type') || '').includes('multipart/form-data')) return fail('We could not read that form.');
  if (Number(request.headers.get('content-length') || 0) > MAX_FORM) return fail('The photos are too large. Please send smaller ones.', 413);
  let f;
  try { f = await request.formData(); } catch { return fail('We could not read that form.'); }
  if (clean(f.get('website'), 200)) return json({ ok: true, ref: 'ok' });                       // honeypot: pretend success
  const ip = request.headers.get('CF-Connecting-IP') || '';
  if (!(await tokenOk(env, f.get('ft')))) return fail('Please wait a few seconds and send the form again.', 429);
  if (!(await turnstileOk(env, f.get('cf-turnstile-response'), ip))) return fail('The spam check did not pass. Please refresh and try again.', 403);

  const v = {
    cafe_name: clean(f.get('cafe_name'), 80), contact_name: clean(f.get('contact_name'), 80),
    email: clean(f.get('email'), 160), area: clean(f.get('area'), 60), address: clean(f.get('address'), 240),
    hours: clean(f.get('hours'), 200), signature: clean(f.get('signature'), 300), description: clean(f.get('description'), 500), offer: clean(f.get('offer'), 200)
  };
  let wa = clean(f.get('whatsapp'), 24).replace(/\D/g, ''); if (wa.length === 10) wa = '91' + wa;
  let ig = clean(f.get('instagram'), 120).replace(/^https?:\/\/(www\.)?instagram\.com\//i, '').replace(/^@/, '').replace(/[/?#].*$/, '');
  if (ig && !/^[A-Za-z0-9._]{1,30}$/.test(ig)) return fail('That Instagram handle does not look right.');
  if (!v.cafe_name || !v.contact_name || !v.address) return fail('Please fill in the café name, your name and the address.');
  if (wa.length < 11 || wa.length > 14) return fail('Please enter a WhatsApp number we can reach, with the country code or a 10 digit Indian number.');
  if (v.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) return fail('That email address does not look right.');
  const map = clean(f.get('map_link'), 300);
  if (map && !/^https?:\/\/[^\s]+$/i.test(map)) return fail('Please paste the map location as a link that starts with https://');
  let lat = parseFloat(f.get('lat')), lng = parseFloat(f.get('lng'));
  if (!(lat > 24.3 && lat < 24.9 && lng > 73.3 && lng < 74.0)) lat = lng = null;
  const price = PRICES.has(f.get('price_range')) ? f.get('price_range') : '';
  const diet = DIETS.has(f.get('diet')) ? f.get('diet') : '';
  const amen = [...new Set(f.getAll('amenities').map((a) => String(a)).filter((a) => AMENITIES.has(a)))];
  if (f.get('rights') !== 'on') return fail('Please confirm that you own the photos and allow Dwaar to show them.');

  // photos: validate everything before storing anything
  const cover = f.get('cover'), menu = f.getAll('menu').filter((x) => typeof x !== 'string' && x.size), gallery = f.getAll('gallery').filter((x) => typeof x !== 'string' && x.size);
  if (!cover || typeof cover === 'string' || !cover.size) return fail('Please add a cover photo.');
  if (menu.length > 3 || gallery.length > 5) return fail('Too many photos. Up to 3 menu photos and 5 gallery photos.');
  const files = [['cover', cover], ...menu.map((m, i) => ['menu' + (i + 1), m]), ...gallery.map((g, i) => ['gallery' + (i + 1), g])];
  const ready = [];
  for (const [name, file] of files) {
    if (file.size > MAX_FILE) return fail('One of the photos is too large. Please use photos under 3 MB.', 413);
    const bytes = new Uint8Array(await file.arrayBuffer());
    const kind = imageKind(bytes);
    if (!kind) return fail('Photos must be JPG, PNG or WebP images.');
    ready.push({ name, bytes, ext: kind[0], type: kind[1] });
  }

  // rate limits: per visitor (hashed, never stored raw) and overall
  const ipHash = (await sha('dwaar:' + ip)).slice(0, 24);
  try {
    const r = await neon(env, "SELECT (SELECT count(*) FROM listings WHERE ip_hash = $1 AND created_at > now() - interval '1 hour') AS mine, (SELECT count(*) FROM listings WHERE created_at > now() - interval '1 day') AS day", [ipHash]);
    const row = r.rows[0]; const mine = Number(row.mine ?? row[0]), day = Number(row.day ?? row[1]);
    if (mine >= 3) return fail('You have sent a few already. Please try again in an hour.', 429);
    if (day >= 200) return fail('We are receiving a lot of listings today. Please try again tomorrow.', 503);
  } catch (e) { console.error('limit check failed', e); return fail('We could not save your listing just now. Please try again later.', 503); }

  const id = crypto.randomUUID(); const photos = {}; const keys = [];
  try {
    for (const p of ready) {
      const key = `pending/${id}/${p.name}.${p.ext}`;
      await env.MEDIA.put(key, p.bytes, { httpMetadata: { contentType: p.type } });
      keys.push(key); photos[p.name] = key;
    }
    await neon(env, `INSERT INTO listings (id, cafe_name, contact_name, whatsapp, email, instagram, area, address, map_link, lat, lng, hours, price_range, diet, signature, description, amenities, offer, photos, rights_confirmed, ip_hash)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17::jsonb,$18,$19::jsonb,true,$20)`,
      [id, v.cafe_name, v.contact_name, wa, v.email || null, ig || null, v.area || null, v.address, map || null, lat, lng, v.hours || null, price || null, diet || null, v.signature || null, v.description || null, JSON.stringify(amen), v.offer || null, JSON.stringify(photos), ipHash]);
  } catch (e) {
    console.error('listing save failed', e);
    try { if (keys.length) await env.MEDIA.delete(keys); } catch {}
    return fail('We could not save your listing just now. Please try again later.', 503);
  }
  return json({ ok: true, ref: id.slice(0, 8).toUpperCase() });
}

const MEDIA = /\.(avif|webp|jpe?g|png|svg|mp4|webm)$/i;
async function media(request, env, ctx, url) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Method not allowed', { status: 405 });
  const key = decodeURIComponent(url.pathname.slice('/media/'.length));
  if (!key || key.includes('..') || key.startsWith('pending/') || !MEDIA.test(key)) return new Response('Not found', { status: 404 });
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
const FILES = { '/': 'index.html', '/index.html': 'index.html', '/app.js': 'app.js', '/app.css': 'app.css', '/art.js': 'art.js', '/data.js': 'data.js', '/directory.json': 'directory.json', '/list': 'list.html', '/list.html': 'list.html', '/list.css': 'list.css', '/list.js': 'list.js', '/favicon.svg': 'favicon.svg' };
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json; charset=utf-8', svg: 'image/svg+xml' };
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
  h.set('Content-Type', TYPES[ext]); h.set('Cache-Control', 'public, max-age=120, stale-while-revalidate=3600');
  return new Response(request.method === 'HEAD' ? null : body, { headers: h });
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const p = url.pathname;
    if (p === '/api/content') return request.method === 'GET' ? content(request, env, ctx) : json({ ok: false }, 405);
    if (p === '/api/hit') return hit(request, env);
    if (p === '/api/enquiry') return enquiry(request, env);
    if (p === '/api/listing') return listing(request, env);
    if (p === '/api/form-token') return request.method === 'GET' ? formToken(env) : json({ ok: false }, 405);
    if (p.startsWith('/media/')) return media(request, env, ctx, url);
    if (p === '/api/health') return json({ ok: true });
    if (p.startsWith('/api/')) return json({ ok: false, error: 'Not found.' }, 404);
    if (FILES[p] && (request.method === 'GET' || request.method === 'HEAD')) return site(request, env, ctx, FILES[p]);
    return env.ASSETS.fetch(request);
  }
};
