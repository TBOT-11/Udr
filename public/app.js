/* Dwaar app logic. No framework, no build step. */
(async () => {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* materials → CSS variables */
  const root = document.documentElement.style;
  const noise = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="5"/><feColorMatrix values="0 0 0 0 .2  0 0 0 0 .08  0 0 0 0 .04  0 0 0 .55 -.12"/></filter><rect width="200" height="200" filter="url(#n)"/></svg>')}")`;
  const marble = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="420" height="420"><filter id="m"><feTurbulence type="fractalNoise" baseFrequency=".004 .011" numOctaves="6" seed="11"/><feColorMatrix values="0 0 0 0 .45  0 0 0 0 .43  0 0 0 0 .38  0 0 0 -9 4.6"/></filter><rect width="420" height="420" filter="url(#m)" opacity=".32"/></svg>')}")`;
  root.setProperty('--fresco-url', Art.fresco());
  root.setProperty('--mandana-url', Art.mandana());
  root.setProperty('--bandhej-url', Art.bandhej('#f6dfa4', '#8f2a2e'));
  root.setProperty('--bandhej-gold-url', Art.bandhej('#E7C468'));
  root.setProperty('--leheriya', Art.leheriya);
  root.setProperty('--clay-noise', noise);
  root.setProperty('--marble-url', marble);

  /* logo + favicon */
  $('#logo').innerHTML = Art.logo({ size: 44 });

  /* ───── Six-arch Mewar marble entrance ───── */
  const portal = $('#portal');
  const seen = (() => { try { return sessionStorage.getItem('dwaar-in') === '1'; } catch { return false; } })();
  const enter = () => { portal.classList.add('gone'); try { sessionStorage.setItem('dwaar-in','1'); } catch {} };
  if (seen || reduce) portal.classList.add('gone');
  else {
    const flower = (x,y,s=1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0-12C4-8 8-8 12 0C8 8 4 8 0 12C-4 8-8 8-12 0C-8-8-4-8 0-12Z" fill="#173e6d" stroke="#d5a65d" stroke-width="1.5"/><circle r="3" fill="#b72d32" stroke="#f4dca8"/></g>`;
    const layer = (i) => `<div class="portal-arch" style="--depth:${i};--scale:${1 - i * .085}"><svg viewBox="0 0 400 600" aria-hidden="true">
      <defs><linearGradient id="marble${i}" x2="1" y2="1"><stop stop-color="#fff8e9"/><stop offset=".5" stop-color="#d7c4a4"/><stop offset="1" stop-color="#fff0d3"/></linearGradient></defs>
      <path d="M25 600V220Q25 34 200 18Q375 34 375 220V600" fill="none" stroke="#9c6d37" stroke-width="34"/>
      <path d="M25 600V220Q25 34 200 18Q375 34 375 220V600" fill="none" stroke="url(#marble${i})" stroke-width="29"/>
      <path d="M43 600V224Q43 55 200 38Q357 55 357 224V600" fill="none" stroke="#bd8c4a" stroke-width="3"/>
      <path d="M55 600V230Q55 72 200 55Q345 72 345 230V600" fill="none" stroke="#173e6d" stroke-width="2"/>
      <g>${Array.from({length:8},(_,k)=>flower(43,250+k*43,.7)+flower(357,250+k*43,.7)).join('')}${flower(200,82,.9)}${flower(200,570,.9)}</g>
      <g fill="none" stroke="#c28d45" stroke-width="3"><path d="M12 600V220Q12 20 200 3Q388 20 388 220V600"/><path d="M70 600V238Q70 105 200 88Q330 105 330 238V600"/></g>
      <g fill="#f2dfbd" stroke="#a7773e" stroke-width="2"><path d="M0 570h55v30H0zM345 570h55v30h-55z"/><path d="M0 205h55v18H0zM345 205h55v18h-55z"/></g>
    </svg></div>`;
    $('#stage').innerHTML = `${Array.from({length:6},(_,i)=>layer(i)).join('')}
      <div class="portal-front"><div class="portal-leaf left"><b>द्वार</b><span>❋</span><em>♛</em><small>✿</small></div><div class="portal-leaf right"><b>द्वार</b><span>❋</span><em>♛</em><small>✿</small></div></div>`;
    portal.classList.remove('gone');
    setTimeout(enter, 10500);
  }
  $('#enter').onclick = enter;
  $('#skip').onclick = enter;

  /* ───── Content: Neon via the Worker (edge cached). Falls back to data.js if it is slow or down. ───── */
  const DATA = { places: PLACES, news: NEWS, offers: OFFERS, events: EVENTS };
  try {
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 1800);
    const r = await fetch('/api/content', { signal: ctl.signal }); clearTimeout(t);
    if (r.ok) { const c = await r.json(); for (const k of Object.keys(DATA)) if (Array.isArray(c[k]) && c[k].length) DATA[k] = c[k]; }
  } catch {}
  const track = (kind, id) => { try { navigator.sendBeacon('/api/hit', new Blob([JSON.stringify({ kind, id })], { type: 'application/json' })); } catch {} };

  /* ───── Date, sunset ───── */
  const now = new Date();
  $('#today').textContent = now.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
  function sunsetIST(d, lat, lng) {
    const rad = Math.PI / 180, N = Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5), lh = lng / 15;
    const t = N + (18 - lh) / 24, M = 0.9856 * t - 3.289;
    let L = (M + 1.916 * Math.sin(M * rad) + 0.02 * Math.sin(2 * M * rad) + 282.634) % 360;
    let RA = Math.atan(0.91764 * Math.tan(L * rad)) / rad; RA = (RA + 360) % 360;
    RA += Math.floor(L / 90) * 90 - Math.floor(RA / 90) * 90; RA /= 15;
    const sd = 0.39782 * Math.sin(L * rad), cd = Math.cos(Math.asin(sd));
    const cH = (Math.cos(90.833 * rad) - sd * Math.sin(lat * rad)) / (cd * Math.cos(lat * rad));
    if (cH < -1 || cH > 1) return '';
    const H = Math.acos(cH) / rad / 15, T = H + RA - 0.06571 * t - 6.622;
    let UT = (T - lh) % 24; if (UT < 0) UT += 24;
    const loc = (UT + 5.5) % 24, h = Math.floor(loc), m = Math.round((loc - h) * 60);
    return `${h % 12 || 12}:${String(m === 60 ? 0 : m).padStart(2, '0')} pm`;
  }
  $('#sunset').textContent = sunsetIST(now, 24.58, 73.68);

  /* ───── Helpers ───── */
  const P = DATA.places.map(([id, name, cat, lat, lng, tag, price, blurb, ok]) => ({ id, name, cat, lat, lng, tag, price, blurb, ok }));
  const byId = Object.fromEntries(P.map((p) => [p.id, p]));
  let cat = 'all';
  const visible = () => P.filter((p) => cat === 'all' || p.cat === cat);
  const wa = (text) => `https://wa.me/${CONFIG.WA_NUMBER.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`;
  $('#waMain').href = wa('Hi Dwaar! I am planning a trip to Udaipur. Dates: ___  Group: ___');

  /* ───── Chips ───── */
  const chipRow = $('#chips');
  chipRow.innerHTML = [['all', 'All drops', '#E7C468']].concat(Object.entries(CATS).map(([k, v]) => [k, v.label, v.color]))
    .map(([k, l, c]) => `<button class="chip" aria-pressed="${k === 'all'}" data-c="${k}"><i style="background:${c}"></i>${l}</button>`).join('');
  chipRow.onclick = (e) => {
    const b = e.target.closest('.chip'); if (!b) return;
    cat = b.dataset.c;
    chipRow.querySelectorAll('.chip').forEach((x) => x.setAttribute('aria-pressed', x === b));
    applyFilter(true); renderList();
  };

  /* ───── Cards, rows, lists ───── */
  const card = (p, live) => `<button class="card" data-id="${p.id}"><div class="win"><div class="card-scene" aria-hidden="true">${Art.scene(p.cat, 'c' + p.id)}</div><span class="card-atmosphere" aria-hidden="true"></span></div><h3>${esc(p.name)}</h3><p>${esc(p.blurb)}</p><span class="tag">${CATS[p.cat].label}</span><span class="tag${live ? ' live' : ''}">${esc(p.tag)}</span></button>`;
  const row = (p) => `<button class="row" data-id="${p.id}"><span class="th">${Art.scene(p.cat, 'r' + p.id)}</span><span><h3>${esc(p.name)}</h3><p>${esc(p.blurb)}</p><div class="meta">${CATS[p.cat].label} · ${esc(p.price)}</div></span><svg class="go" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 5l7 7-7 7"/></svg></button>`;
  const KIND = { restaurant: 'Restaurant', cafe: 'Café', fast_food: 'Quick bite', bar: 'Bar', bakery: 'Bakery', confectionery: 'Sweets', hotel: 'Hotel', guest_house: 'Guest house', hostel: 'Hostel', apartment: 'Apartment', museum: 'Museum', gallery: 'Gallery', attraction: 'Attraction', castle: 'Fort', monument: 'Monument', viewpoint: 'Viewpoint', park: 'Park', garden: 'Garden', marketplace: 'Market', artwork: 'Artwork', place_of_worship: 'Temple or shrine', ruins: 'Ruins', city_gate: 'City gate', jewelry: 'Jewellery', gift: 'Gifts' };
  let X = [], xshown = 30, q = '';
  const xrow = (d) => `<button class="row xr" data-x="${d.id}"><span><h3>${esc(d.name)}</h3><div class="meta">${CATS[d.cat].label} · ${esc(d.kind)}${d.hours ? ' · ' + esc(d.hours) : ''}</div></span><svg class="go" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 6l6 6-6 6"/></svg></button>`;
  const hit = (s) => !q || s.toLowerCase().includes(q);
  function renderList() {
    const f = visible().filter((p) => hit(p.name) || hit(p.tag));
    const xf = X.filter((d) => (cat === 'all' || d.cat === cat) && (hit(d.name) || hit(d.kind)));
    $('#list').innerHTML = f.map(row).join('') + xf.slice(0, xshown).map(xrow).join('') || '<p class="dnote">Nothing matches.</p>';
    $('#count').textContent = (f.length + xf.length) + ' places';
    $('#dmore').hidden = xf.length <= xshown;
  }
  $('#dq').oninput = (e) => { q = e.target.value.trim().toLowerCase(); xshown = 30; renderList(); };
  $('#dmore').onclick = () => { xshown += 40; renderList(); };
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-x]'); if (!b) return; const d = X.find((x) => x.id === b.dataset.x); if (!d) return;
    byId[d.id] = { id: d.id, name: d.name, cat: d.cat, lat: d.lat, lng: d.lng, tag: d.kind, price: 'Ask for price', ok: 1, extra: d, blurb: 'Listed on OpenStreetMap. Check hours and prices with the place before you go.' };
    openSheet(d.id, true); });
  function addDots() {
    if (!map || !X.length || map.getSource('xp')) return;
    map.addSource('xp', { type: 'geojson', data: { type: 'FeatureCollection', features: X.map((d) => ({ type: 'Feature', properties: { id: d.id, cat: d.cat }, geometry: { type: 'Point', coordinates: [d.lng, d.lat] } })) } });
    const col = ['match', ['get', 'cat'], ...Object.entries(CATS).flatMap(([k, v]) => [k, v.color]), '#E7C468'];
    map.addLayer({ id: 'xdots', type: 'circle', source: 'xp', minzoom: 13, paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 13, 1.4, 15, 2.8, 17, 6], 'circle-color': col, 'circle-opacity': ['interpolate', ['linear'], ['zoom'], 13, 0.35, 15.5, 0.9], 'circle-stroke-color': '#0f1511', 'circle-stroke-width': 1 } });
    map.on('click', 'xdots', (e) => { const f = e.features[0]; if (!f) return; const d = X.find((x) => x.id === f.properties.id); if (d) { byId[d.id] = { id: d.id, name: d.name, cat: d.cat, lat: d.lat, lng: d.lng, tag: d.kind, price: 'Ask for price', ok: 1, extra: d, blurb: 'Listed on OpenStreetMap. Check hours and prices with the place before you go.' }; openSheet(d.id, true); } });
    map.on('mouseenter', 'xdots', () => { map.getCanvas().style.cursor = 'pointer'; });
    map.on('mouseleave', 'xdots', () => { map.getCanvas().style.cursor = ''; });
    applyFilter(false);
  }
  fetch('/directory.json').then((r) => r.json()).then((rows) => {
    X = rows.map(([id, name, c, lat, lng, k, web, phone, hours]) => ({ id: 'd' + id, name, cat: c, lat, lng, kind: KIND[k] || 'Place', web, phone, hours }));
    renderList(); addDots();
  }).catch(() => {});
  $('#newrow').innerHTML = DATA.news.filter((id) => byId[id]).map((id) => card(byId[id], true)).join('');
  $('#offerlist').innerHTML = DATA.offers.map((o) => `<div class="offer"><b>${esc(o[0])}</b><div>${esc(o[1])}<span>${esc(o[2])}</span></div></div>`).join('');
  document.addEventListener('click', (e) => { const c = e.target.closest('[data-id].card,[data-id].row'); if (c) openSheet(c.dataset.id, true); });
  renderList();


  /* ───── Sheet (marble) ───── */
  const sheet = $('#sheet'), scrim = $('#scrim');
  let current = null;
  function openSheet(id, fly) {
    const p = byId[id]; if (!p) return;
    current = id; track('open', id);
    const osm = `https://www.openstreetmap.org/?mlat=${p.lat}&mlon=${p.lng}#map=18/${p.lat}/${p.lng}`;
    const dir = `https://www.openstreetmap.org/directions?engine=fossgis_osrm_foot&route=%3B${p.lat}%2C${p.lng}`;
    const geo = `geo:${p.lat},${p.lng}?q=${p.lat},${p.lng}(${encodeURIComponent(p.name)})`;
    const ask = ['stay', 'quest', 'event', 'eat'].includes(p.cat);
    sheet.innerHTML = `<div class="inlay"><div class="grab"></div>${Art.inlay()}</div><div class="in">
      <div class="scene">${Art.scene(p.cat, 's')}</div>
      <h2>${esc(p.name)}</h2><p class="blurb">${esc(p.blurb)}</p>
      <div class="tags"><span class="tag">${CATS[p.cat].label}</span><span class="tag live">${esc(p.tag)}</span><span class="tag">${esc(p.price)}</span></div>
      ${p.extra ? `<div class="two">${p.extra.web ? `<a class="btn" target="_blank" rel="noopener" href="${esc(p.extra.web)}">Website</a>` : ''}${p.extra.phone ? `<a class="btn" href="tel:${esc(p.extra.phone.replace(/[^+\d]/g, ''))}">Call</a>` : ''}</div>` : ''}
      ${p.ok ? '' : '<p class="approx">Pin position is approximate until we confirm it on OpenStreetMap.</p>'}
      ${ask ? `<a class="btn wa" target="_blank" rel="noopener" href="${wa(`Hi! I found ${p.name} on Dwaar Udaipur. Can you share availability and price?`)}">Ask on WhatsApp</a>` : ''}
      <a class="btn p" target="_blank" rel="noopener" href="${dir}">Walking directions</a>
      <div class="two"><a class="btn" target="_blank" rel="noopener" href="${osm}">OpenStreetMap</a><a class="btn" href="${geo}">My maps app</a></div></div>
      <button class="x" id="close" aria-label="Close">×</button>`;
    sheet.classList.add('open'); scrim.classList.add('on'); sheet.scrollTop = 0;
    $('#close').onclick = closeSheet;
    const waBtn = sheet.querySelector('.btn.wa'); if (waBtn) waBtn.addEventListener('click', () => track('whatsapp', id));
    markers.forEach((m, k) => m.el.classList.toggle('on', k === id));
    if (fly && map) map.easeTo({ center: [p.lng, p.lat], zoom: Math.max(map.getZoom(), 15), pitch: 60, duration: 1100, padding: { bottom: 300, top: 0, left: 0, right: 0 } });
    if (fly) $('#top').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }
  function closeSheet() {
    sheet.classList.remove('open'); scrim.classList.remove('on'); current = null;
    markers.forEach((m) => m.el.classList.remove('on'));
    if (map) map.easeTo({ padding: { bottom: 0, top: 0, left: 0, right: 0 }, duration: 500 });
  }
  scrim.onclick = closeSheet;
  addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSheet(); });

  /* ───── Map: real OpenStreetMap data via OpenFreeMap vector tiles, our own style ───── */
  const markers = new Map();
  let map = null;
  const note = $('#mapnote');
  function mapStyle() {
    const L = (id, type, source, layer, paint, extra = {}) => ({ id, type, source, 'source-layer': layer, paint, ...extra });
    const font = ['Noto Sans Regular'];
    return {
      version: 8,
      glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
      sources: { osm: { type: 'vector', url: 'https://tiles.openfreemap.org/planet', attribution: '<a href="https://openfreemap.org" target="_blank">OpenFreeMap</a> © <a href="https://www.openmaptiles.org/" target="_blank">OpenMapTiles</a> Data from <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a>' } },
      layers: [
        { id: 'bg', type: 'background', paint: { 'background-color': '#0f1511' } },
        L('wood', 'fill', 'osm', 'landcover', { 'fill-color': '#121b14', 'fill-opacity': 0.9 }, { filter: ['in', 'class', 'wood', 'forest'] }),
        L('grass', 'fill', 'osm', 'landcover', { 'fill-color': '#111811' }, { filter: ['in', 'class', 'grass', 'farmland'] }),
        L('landuse', 'fill', 'osm', 'landuse', { 'fill-color': '#131a14' }, { filter: ['in', 'class', 'residential', 'suburb', 'neighbourhood', 'commercial', 'retail'] }),
        L('park', 'fill', 'osm', 'park', { 'fill-color': '#17251a', 'fill-opacity': 0.85 }),
        L('water', 'fill', 'osm', 'water', { 'fill-color': '#14262a' }),
        L('waterway', 'line', 'osm', 'waterway', { 'line-color': '#1b3337', 'line-width': 1.2 }),
        L('road-minor', 'line', 'osm', 'transportation', { 'line-color': '#222a22', 'line-width': ['interpolate', ['linear'], ['zoom'], 13, 0.3, 17, 3] }, { filter: ['in', 'class', 'minor', 'service', 'track', 'path'] }),
        L('road-main', 'line', 'osm', 'transportation', { 'line-color': '#6b5c38', 'line-opacity': 0.75, 'line-width': ['interpolate', ['linear'], ['zoom'], 11, 0.6, 17, 5] }, { filter: ['in', 'class', 'tertiary', 'secondary', 'primary', 'trunk', 'motorway'] }),
        L('bldg', 'fill-extrusion', 'osm', 'building', {
          'fill-extrusion-color': ['interpolate', ['linear'], ['get', 'render_height'], 0, '#1c231d', 30, '#2a3329', 80, '#3e4a3b'],
          'fill-extrusion-height': ['coalesce', ['get', 'render_height'], 6],
          'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
          'fill-extrusion-opacity': 0.92
        }, { minzoom: 13.2 }),
        L('water-name', 'symbol', 'osm', 'water_name', { 'text-color': '#86a6a6', 'text-halo-color': '#0d1516', 'text-halo-width': 1.2 }, { layout: { 'text-field': ['coalesce', ['get', 'name:en'], ['get', 'name']], 'text-font': font, 'text-size': 13, 'text-letter-spacing': 0.2 } }),
        L('road-name', 'symbol', 'osm', 'transportation_name', { 'text-color': '#a99a78', 'text-halo-color': '#0f1511', 'text-halo-width': 1.3 }, { minzoom: 14.5, layout: { 'symbol-placement': 'line', 'text-field': ['coalesce', ['get', 'name:en'], ['get', 'name']], 'text-font': font, 'text-size': 11 } }),
        L('place', 'symbol', 'osm', 'place', { 'text-color': '#e2d6b8', 'text-halo-color': '#0f1511', 'text-halo-width': 1.6 }, { filter: ['in', 'class', 'city', 'town', 'suburb', 'village', 'neighbourhood', 'quarter'], layout: { 'text-field': ['coalesce', ['get', 'name:en'], ['get', 'name']], 'text-font': font, 'text-size': ['interpolate', ['linear'], ['zoom'], 11, 11, 16, 15], 'text-transform': 'uppercase', 'text-letter-spacing': 0.14, 'text-max-width': 8 } })
      ]
    };
  }
  function addMarkers() {
    P.forEach((p, i) => {
      const el = document.createElement('button');
      el.className = 'pin'; el.type = 'button'; el.dataset.n = p.name; el.setAttribute('aria-label', p.name);
      el.style.animationDelay = 0.4 + i * 0.03 + 's';
      el.innerHTML = Art.pin(CATS[p.cat].color);
      el.onclick = (e) => { e.stopPropagation(); openSheet(p.id, true); };
      const m = new maplibregl.Marker({ element: el, anchor: 'bottom' }).setLngLat([p.lng, p.lat]).addTo(map);
      markers.set(p.id, { el, m });
    });
  }
  function applyFilter(fit) {
    const f = new Set(visible().map((p) => p.id));
    markers.forEach((o, id) => { o.el.style.display = f.has(id) ? '' : 'none'; });
    if (map && map.getLayer('xdots')) map.setFilter('xdots', cat === 'all' ? null : ['==', ['get', 'cat'], cat]);
    if (fit && map) {
      const list = visible();
      if (cat === 'all') return map.easeTo({ center: [73.6815, 24.5815], zoom: 14.1, pitch: 58, bearing: -20, duration: 1200 });
      const b = new maplibregl.LngLatBounds();
      list.forEach((p) => b.extend([p.lng, p.lat]));
      map.fitBounds(b, { padding: { top: 90, bottom: 70, left: 50, right: 50 }, maxZoom: 15.2, pitch: 58, duration: 1300 });
    }
  }
  function initMap() {
    try {
      if (typeof maplibregl === 'undefined') throw new Error('maplibre missing');
      map = new maplibregl.Map({
        container: 'map', style: mapStyle(), center: [73.6815, 24.5815], zoom: 14.1, pitch: 58, bearing: -20,
        minZoom: 10.5, maxZoom: 18, maxPitch: 75, maxBounds: [[73.45, 24.4], [73.9, 24.78]],
        attributionControl: false, dragRotate: true, cooperativeGestures: false
      });
      map.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-right');
      map.on('load', () => { addMarkers(); addDots(); applyFilter(false); });
      map.on('rotate', () => { $('#compass svg').style.transform = `rotate(${-map.getBearing()}deg)`; });
      let tileFail = 0;
      map.on('error', (e) => {
        if (e && e.error && /Failed to fetch|NetworkError|Load failed|AJAX/i.test(String(e.error.message || e.error))) {
          if (++tileFail > 3) { note.textContent = 'The map tiles could not load right now. The place list below still works, and pins will return when you are back online.'; note.classList.add('on'); }
        }
      });
      map.on('idle', () => { if (!tileFail) note.classList.remove('on'); });
      $('#compass').onclick = () => map.easeTo({ bearing: 0, pitch: 58, duration: 700 });
    } catch (err) {
      note.textContent = 'This browser cannot draw the 3D map. Use the list below to explore.'; note.classList.add('on');
    }
  }
  initMap();

  /* ───── Date-aware events ───── */
  const day = 864e5, tdy = new Date(now.toDateString());
  const EV = DATA.events.map(([name, s, e, blurb]) => {
    let a = new Date(tdy.getFullYear(), s[0] - 1, s[1]), b = new Date(tdy.getFullYear(), e[0] - 1, e[1]);
    if (b < tdy) { a = new Date(a.getFullYear() + 1, a.getMonth(), a.getDate()); b = new Date(b.getFullYear() + 1, b.getMonth(), b.getDate()); }
    return { name, a, b, blurb };
  }).sort((x, y) => x.a - y.a);
  const lab = (e) => { const d = Math.round((e.a - tdy) / day), n = Math.round((e.b - tdy) / day); return d <= 0 && n >= 0 ? 'Live now' : d === 1 ? 'Tomorrow' : `In ${d} days`; };
  const fmt = (d) => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  const live = EV.filter((e) => e.a <= tdy && e.b >= tdy), next = EV.filter((e) => e.a > tdy);
  $('#nowdate').textContent = now.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });
  const hero = live[0] || next[0];
  const fair = EV.find((e) => e.name.startsWith('Shilpgram'));
  const plan = `<svg viewBox="0 0 300 200" role="img" aria-label="Sketch layout of the Shilpgram fair"><defs><pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M0 6L6 0" stroke="#E7C468" stroke-opacity=".25"/></pattern></defs>
    <rect x="8" y="8" width="284" height="184" rx="14" fill="#0a120d" stroke="#b58a35" stroke-opacity=".6"/>
    <path d="M150 192V132" stroke="#E7C468" stroke-width="2" stroke-dasharray="3 4"/><path d="M60 132H240" stroke="#E7C468" stroke-opacity=".5" stroke-dasharray="3 4"/>
    <path d="M96 118V80Q96 52 150 44Q204 52 204 80V118Z" fill="url(#hatch)" stroke="#E8703F" stroke-width="2"/>
    <g fill="#E7C46822" stroke="#E7C468"><rect x="24" y="34" width="46" height="34" rx="6"/><rect x="24" y="82" width="46" height="34" rx="6"/><rect x="230" y="34" width="46" height="34" rx="6"/><rect x="230" y="82" width="46" height="34" rx="6"/></g>
    <circle cx="150" cy="22" r="0" fill="none"/>
    <g font-size="10" fill="#F1E8D2" font-family="Figtree,sans-serif" text-anchor="middle" font-weight="600"><text x="150" y="88">Main stage</text><text x="47" y="55">Crafts</text><text x="47" y="103">Textiles</text><text x="253" y="55">Food</text><text x="253" y="103">Rural huts</text><text x="150" y="176">Entry gate</text></g></svg>`;
  $('#nowbox').innerHTML = `<div class="band"></div><div class="body"><span class="cd">${lab(hero)}</span><h3>${esc(hero.name)}</h3><p class="sub">${esc(hero.blurb)} · ${fmt(hero.a)}${hero.b > hero.a ? '–' + fmt(hero.b) : ''}</p>
    ${fair ? `<div class="plan">${plan}</div><p class="plan-note">Sketch layout of Shilpgram, not to scale. Dates are typical, confirm before you go.</p><button class="btn p" data-id="sg" id="fairgo">Show Shilpgram on the map</button>` : ''}
    <div style="margin-top:14px">${next.filter((e) => e !== hero).slice(0, 4).map((e) => `<div class="upc"><b>${esc(e.name)}</b><em>${lab(e)}</em></div>`).join('')}</div></div>`;
  const fg = $('#fairgo'); if (fg) fg.onclick = () => openSheet('sg', true);

  /* ───── Surprise: a Kathputli drops in with the pick ───── */
  const pup = $('#puppet'); pup.innerHTML = Art.kathputli();
  $('#spin').onclick = () => {
    const f = visible(); if (!f.length) return;
    const p = f[Math.floor(Math.random() * f.length)];
    pup.classList.remove('go'); void pup.offsetWidth; pup.classList.add('go');
    track('surprise', p.id);
    setTimeout(() => openSheet(p.id, true), reduce ? 0 : 1100);
  };

  /* ───── Bottom nav ───── */
  const links = [...document.querySelectorAll('nav.bar a[data-s]')];
  links.forEach((a) => a.onclick = (e) => { e.preventDefault(); const s = a.dataset.s; (s === 'top' ? document.body : document.getElementById(s)).scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); });
  const io = new IntersectionObserver((es) => es.forEach((en) => { if (en.isIntersecting) links.forEach((a) => a.classList.toggle('on', a.dataset.s === (en.target.id === 'top' ? 'top' : en.target.id))); }), { rootMargin: '-35% 0px -55% 0px' });
  ['top', 'new', 'now', 'offers'].forEach((id) => { const el = document.getElementById(id); if (el) io.observe(el); });
})();
