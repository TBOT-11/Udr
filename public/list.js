/* Café listing form. Photos are shrunk in the browser, then everything is sent to /api/listing (reviewed before it goes live). */
(() => {
  const $ = (s, a = document) => a.querySelector(s);
  const SITEKEY = '0x4AAAAAAG5Wu9YiY3hgKhiF';
  const AMEN = ['Lake view', 'Rooftop', 'Wi-Fi', 'Parking', 'Live music', 'Pet friendly', 'Air conditioning', 'Outdoor seating', 'Kid friendly', 'UPI / cards accepted', 'Serves alcohol', 'Wheelchair access'];
  const root = document.documentElement.style;
  if (typeof Art !== 'undefined') {
    root.setProperty('--fresco-url', Art.fresco()); root.setProperty('--mandana-url', Art.mandana());
    root.setProperty('--bandhej-url', Art.bandhej('#f6dfa4', '#8f2a2e')); root.setProperty('--bandhej-gold-url', Art.bandhej('#E7C468'));
    $('#logo').innerHTML = Art.logo({ size: 38 });
  }
  $('#amen').innerHTML = AMEN.map((a) => `<label><input type="checkbox" name="amenities" value="${a}">${a}</label>`).join('');
  $('#desc').addEventListener('input', (e) => { $('#dcnt').textContent = e.target.value.length + ' / 500'; });

  /* time-trap token */
  const form = $('#lf'), err = $('#err'), go = $('#go');
  fetch('/api/form-token').then((r) => r.json()).then((j) => { $('#ft').value = j.t || ''; }).catch(() => {});

  /* Turnstile */
  let tsId = null;
  const mountTs = () => {
    if (tsId !== null || !window.turnstile) return;
    tsId = turnstile.render('#ts', { sitekey: SITEKEY, theme: 'dark', language: 'en' });
  };
  const tsTimer = setInterval(() => { if (window.turnstile) { clearInterval(tsTimer); mountTs(); } }, 300);

  /* location */
  $('#locate').onclick = () => {
    const msg = $('#locmsg');
    if (!navigator.geolocation) { msg.textContent = 'This browser cannot share a location. Paste a map link instead.'; return; }
    msg.textContent = 'Finding you…';
    navigator.geolocation.getCurrentPosition((p) => {
      $('#lat').value = p.coords.latitude.toFixed(6); $('#lng').value = p.coords.longitude.toFixed(6);
      msg.textContent = 'Location saved. Please stand at your café when you do this.';
    }, () => { msg.textContent = 'We could not get your location. Paste a map link instead.'; }, { enableHighAccuracy: true, timeout: 12000 });
  };

  /* photos */
  const store = { cover: [], menu: [], gallery: [] };
  const LIMIT = { cover: 1, menu: 3, gallery: 5 };
  async function shrink(file) {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const s = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(bmp, 0, 0, c.width, c.height);
    return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('encode'))), 'image/jpeg', 0.82));
  }
  function draw(kind) {
    const box = $('#t-' + kind);
    box.innerHTML = '';
    store[kind].forEach((item, i) => {
      const fig = document.createElement('figure');
      const img = document.createElement('img'); img.src = item.url; img.alt = '';
      const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', 'Remove photo'); b.textContent = '×';
      b.onclick = () => { URL.revokeObjectURL(item.url); store[kind].splice(i, 1); draw(kind); };
      fig.append(img, b); box.append(fig);
    });
    $('#a-' + kind).hidden = store[kind].length >= LIMIT[kind];
  }
  ['cover', 'menu', 'gallery'].forEach((kind) => {
    $('#i-' + kind).addEventListener('change', async (e) => {
      const files = [...e.target.files]; e.target.value = '';
      for (const f of files) {
        if (store[kind].length >= LIMIT[kind]) { if (kind === 'cover') store.cover = []; else break; }
        try { const blob = await shrink(f); store[kind].push({ blob, url: URL.createObjectURL(blob) }); }
        catch { show('We could not read one of those photos. Please use a JPG, PNG or WebP image.'); }
      }
      draw(kind);
    });
  });

  /* submit */
  function show(msg) { err.textContent = msg; err.hidden = !msg; if (msg) err.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
  const need = (name) => form.elements[name];
  form.addEventListener('submit', async (e) => {
    e.preventDefault(); show('');
    form.querySelectorAll('.bad').forEach((n) => n.classList.remove('bad'));
    const missing = ['cafe_name', 'contact_name', 'whatsapp', 'address'].filter((n) => !need(n).value.trim());
    if (missing.length) { missing.forEach((n) => need(n).classList.add('bad')); need(missing[0]).focus(); show('Please fill in the highlighted fields.'); return; }
    const digits = need('whatsapp').value.replace(/\D/g, '');
    if (digits.length < 10) { need('whatsapp').classList.add('bad'); need('whatsapp').focus(); show('Please enter a WhatsApp number with at least 10 digits.'); return; }
    if (!store.cover.length) { $('#t-cover').scrollIntoView({ block: 'center', behavior: 'smooth' }); show('Please add a cover photo.'); return; }
    if (!$('#rights').checked) { show('Please confirm the photo permission box.'); return; }
    go.disabled = true; go.textContent = 'Sending…';
    try {
      const fd = new FormData(form);
      fd.delete('rights'); fd.append('rights', 'on');
      fd.append('cover', store.cover[0].blob, 'cover.jpg');
      store.menu.forEach((m, i) => fd.append('menu', m.blob, `menu${i + 1}.jpg`));
      store.gallery.forEach((g, i) => fd.append('gallery', g.blob, `gallery${i + 1}.jpg`));
      const r = await fetch('/api/listing', { method: 'POST', body: fd });
      const j = await r.json().catch(() => ({}));
      if (r.ok && j.ok) {
        form.hidden = true; $('.lf-hero').hidden = true; $('#ref').textContent = j.ref || '';
        $('#done').hidden = false; window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        show(j.error || 'Something went wrong. Please try again.');
        if (window.turnstile && tsId !== null) turnstile.reset(tsId);
      }
    } catch { show('We could not reach the server. Check your connection and try again.'); }
    go.disabled = false; go.textContent = 'Send my listing';
  });
})();
