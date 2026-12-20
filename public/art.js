/* Dwaar art: every ornament is generated here, so the whole site ships as plain SVG (no image files). */
const Art = (() => {
  const R = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');

  /* ---- Mewari cusped (multifoil) arch, as one outline path ---------------
     cx,base: centre-x and ground line; w,h: width and total height; n: number of cusps */
  function foilArch(cx, base, w, h, n = 9, sweep = 0, sp = 0.52) {
    const spring = base - h * sp, rise = h * (1 - sp), L = cx - w / 2;
    const pts = [];
    const steps = n;
    for (let i = 0; i <= steps; i++) {
      const u = -1 + (2 * i) / steps;               // -1 .. 1 across the arch
      const y = spring - rise * Math.pow(1 - Math.abs(u), 0.58);
      pts.push([cx + (u * w) / 2, y]);
    }
    let d = `M${L.toFixed(2)} ${base}V${spring.toFixed(2)}`;
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
      const c = Math.hypot(x1 - x0, y1 - y0);
      d += `A${(c * 0.52).toFixed(2)} ${(c * 0.52).toFixed(2)} 0 0 ${sweep} ${x1.toFixed(2)} ${y1.toFixed(2)}`;
    }
    d += `V${base}`;
    return d;
  }

  /* ---- Logo: 7 interlaced Mewari arches, one gold line on near-black green ---- */
  function logo({ size = 44, line = '#E7C468', bg = '#0A130E', sw = 2.2, withBg = true } = {}) {
    const N = 7, step = 17, W = 34, H = 76, base = 86, x0 = 22;
    // each arch is drawn on a dark halo so later arches pass over earlier ones; a second pass re-lays
    // alternate legs on top, which gives the over/under weave of one continuous ribbon.
    const arch = (i, extra = '') => {
      const d = foilArch(x0 + i * step, base, W, H, 8, 0, 0.52);
      return `<path d="${d}" fill="none" stroke="${bg}" stroke-width="${sw * 2.6}" stroke-linejoin="round" ${extra}/>` +
             `<path d="${d}" fill="none" stroke="${line}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round" ${extra}/>`;
    };
    let g = '';
    for (let i = 0; i < N; i++) g += arch(i);
    // the single ribbon that ties the base together
    let rib = `M${x0 - W / 2} ${base}`;
    for (let i = 0; i < N; i++) rib += `H${x0 + i * step + W / 2}${i < N - 1 ? `Q${x0 + i * step + W / 2 + 2} ${base + 6} ${x0 + (i + 1) * step - W / 2 + 0} ${base}` : ''}`;
    g += `<path d="${rib}" fill="none" stroke="${line}" stroke-width="${sw}" stroke-linecap="round"/>`;
    const vb = '0 0 ' + (x0 * 2 + (N - 1) * step) + ' 96';
    return `<svg viewBox="${vb}" width="${size * 1.4}" height="${size}" role="img" aria-label="Dwaar logo: seven interlaced Mewari arches">${withBg ? `<rect width="100%" height="100%" rx="14" fill="${bg}"/>` : ''}<g transform="translate(0 4)">${g}</g></svg>`;
  }

  /* ---- Portal: 7 nested Mewari arches in liquid 24K gold ---------------- */
  const GOLD_DEFS = `
   <linearGradient id="au" x1="0" y1="0" x2="1" y2="1">
     <stop offset="0" stop-color="#6a4a12"/><stop offset=".16" stop-color="#d9ab4a"/><stop offset=".30" stop-color="#fff3bf"/>
     <stop offset=".42" stop-color="#c4912f"/><stop offset=".58" stop-color="#8b6119"/><stop offset=".72" stop-color="#f6d57a"/>
     <stop offset=".86" stop-color="#b98428"/><stop offset="1" stop-color="#5d400d"/></linearGradient>
   <radialGradient id="core" cx=".5" cy=".42" r=".75"><stop offset="0" stop-color="#fffbe6"/><stop offset=".35" stop-color="#ffe9a0"/><stop offset=".7" stop-color="#c8962f"/><stop offset="1" stop-color="#5d400d"/></radialGradient>
   <linearGradient id="bgp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#10201a"/><stop offset="1" stop-color="#070d09"/></linearGradient>
   <filter id="liq" x="-8%" y="-8%" width="116%" height="116%" color-interpolation-filters="sRGB">
     <feTurbulence type="fractalNoise" baseFrequency=".006 .011" numOctaves="2" seed="7" result="n"/>
     <feDisplacementMap in="SourceGraphic" in2="n" scale="2.6" xChannelSelector="R" yChannelSelector="G" result="d"/>
     <feOffset in="d" dx="0" dy="0" result="b"/>
     <feSpecularLighting in="n" surfaceScale="3" specularConstant="1.1" specularExponent="30" lighting-color="#fff4c8" result="s"><feDistantLight azimuth="232" elevation="46"/></feSpecularLighting>
     <feComposite in="s" in2="b" operator="in" result="sp"/>
     <feComposite in="b" in2="sp" operator="arithmetic" k1="0" k2="1" k3=".95" k4="0"/>
   </filter>`;
  const GD = 'url(#au)';
  // Mewari jali / engraved bands, one tile per gap
  const TILE = [
    () => `<path d="M4 .3L7.7 4L4 7.7L.3 4Z"/><path d="M4 2L6 4L4 6L2 4Z"/><circle cx="4" cy="4" r=".5" fill="${GD}"/>`,
    () => R(8, i => `<ellipse cx="4" cy="2.3" rx=".7" ry="1.5" transform="rotate(${i * 45} 4 4)"/>`) + `<circle cx="4" cy="4" r=".6" fill="${GD}"/>`,
    () => `<path d="M-4 8Q0 -.5 4 8M0 8Q4 -.5 8 8M4 8Q8 -.5 12 8M-2 8Q2 2.5 6 8"/><circle cx="4" cy="6.5" r=".4" fill="${GD}"/>`,
    () => `<path d="M4 .3L5.1 2.6L7.6 2.1L6.2 4.2L7.6 6.3L5.1 5.8L4 8L2.9 5.8L.4 6.3L1.8 4.2L.4 2.1L2.9 2.6Z"/>`,
    () => `<path d="M0 2.5Q2 .5 4 2.5T8 2.5M0 5.5Q2 3.5 4 5.5T8 5.5M0 8.5Q2 6.5 4 8.5T8 8.5"/>`,
    () => `<path d="M4 8V4.5M4 4.5C2 4.5 1 3 2 1.5C3.2 2 4 3 4 4.5C4 3 4.8 2 6 1.5C7 3 6 4.5 4 4.5Z"/><circle cx="4" cy="7.4" r=".5" fill="${GD}"/>`
  ];
  const CREST = [
    () => R(5, i => `<path d="M0 0Q-3 -4.5 0 -9Q3 -4.5 0 0Z" transform="rotate(${-60 + i * 30})"/>`) + `<circle r=".9" fill="${GD}"/>`,
    () => `<circle r="3"/><circle r="1.4" fill="${GD}"/>` + R(16, i => `<path d="M0 -4.2V${i % 2 ? -6 : -8.2}" transform="rotate(${i * 22.5})"/>`),
    () => R(7, i => `<path d="M0 0V-5" transform="rotate(${-63 + i * 21})"/><ellipse cy="-6.8" rx="1.3" ry="2" transform="rotate(${-63 + i * 21} 0 0)"/>`) + `<circle r="1.3" fill="${GD}"/>`,
    () => `<path d="M-3 4Q-6.5 -1 -2 -3L-2 -5H2L2 -3Q6.5 -1 3 4Z"/><path d="M0 -5Q-4 -8 -6 -6M0 -5Q4 -8 6 -6"/><circle cy="-6.5" r="1.6" fill="${GD}"/>`,
    () => R(4, i => `<rect x="-4" y="-4" width="8" height="8" transform="rotate(${i * 22.5})"/>`) + `<circle r="1.5" fill="${GD}"/>`,
    () => R(6, i => `<path d="M0 0C-2 -3 -1 -6 0 -8C1 -6 2 -3 0 0Z" transform="rotate(${i * 60})"/>`) + `<circle r="1.1" fill="${GD}"/>`
  ];

  // portal arches live in a 100 x 150 box, base at y=130
  const BASEY = 130, N = 7;
  const archD = (i) => {
    const s = 1 - i * 0.125, w = 84 * s, h = 126 * s;
    return foilArch(50, BASEY, w, h, 8, 0) + 'Z';
  };

  /* Returns the HTML for the 7 depth layers (each its own SVG so they can fly past at different speeds). */
  function portalLayers() {
    let out = '';
    for (let i = 0; i < N; i++) {
      const last = i === N - 1;
      let defs = i === 0 ? GOLD_DEFS : '';
      if (!last) defs += `<pattern id="pt${i}" viewBox="0 0 8 8" width="3.6" height="3.6" patternUnits="userSpaceOnUse"><g fill="none" stroke="${GD}" stroke-width=".34">${TILE[i % TILE.length]()}</g></pattern>
        <mask id="mk${i}" maskUnits="userSpaceOnUse" x="-20" y="-20" width="140" height="180"><path d="${archD(i)}" fill="#fff"/><path d="${archD(i + 1)}" fill="#000"/></mask>`;
      let body = '';
      if (!last) {
        const s0 = 1 - i * 0.125, s1 = 1 - (i + 1) * 0.125;
        const mid = BASEY - 126 * ((s0 + s1) / 2) + 6;
        body += `<g mask="url(#mk${i})"><rect x="-20" y="-20" width="140" height="180" fill="url(#bgp)"/>
          <rect x="-20" y="-20" width="140" height="180" fill="url(#pt${i})" opacity=".95"/>
          <circle cx="50" cy="${mid}" r="9.4" fill="#070d09" stroke="${GD}" stroke-width=".5"/>
          <g transform="translate(50 ${mid + 1}) scale(.95)" fill="none" stroke="${GD}" stroke-width=".45">${CREST[i % CREST.length]()}</g></g>`;
      }
      body += `<path d="${archD(i)}" fill="${last ? 'url(#core)' : 'none'}" stroke="${GD}" stroke-width="${last ? 1.2 : 2.6}" stroke-linejoin="round"/>`;
      // a second hairline just inside every arch = engraved rim
      if (!last) body += `<path d="${archD(i + 1)}" fill="none" stroke="${GD}" stroke-width=".9" opacity=".9"/>`;
      out += `<div class="pl" style="--z:${i}"><svg viewBox="0 -10 100 150" aria-hidden="true"><defs>${defs}</defs><g filter="url(#liq)">${body}</g></svg></div>`;
    }
    return out;
  }

  /* ---- Small motifs used as materials around the site ------------------- */
  // Mandana (Mewar floor art): ivory lines on terracotta, chowk of triangles + lotus
  const mandana = () => {
    const s = `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48" fill="none" stroke="#f3e3c8" stroke-width="1.1" stroke-linecap="round"><path d="M24 4L44 24L24 44L4 24Z"/><path d="M24 12L36 24L24 36L12 24Z"/><path d="M4 4l6 6M44 4l-6 6M4 44l6-6M44 44l-6-6"/>${R(8, i => `<path d="M24 24Q27 18 24 14Q21 18 24 24Z" transform="rotate(${i * 45} 24 24)"/>`)}<circle cx="24" cy="24" r="1.6" fill="#f3e3c8"/></svg>`;
    return `url("data:image/svg+xml,${encodeURIComponent(s)}")`;
  };
  // Bandhej: tie-dye dot clusters
  const bandhej = (dot = '#f1d79a', bg = 'transparent') => {
    const c = (x, y) => `<circle cx="${x}" cy="${y}" r="1.1" fill="${dot}"/><circle cx="${x - 2.4}" cy="${y}" r=".9" fill="${dot}"/><circle cx="${x + 2.4}" cy="${y}" r=".9" fill="${dot}"/><circle cx="${x}" cy="${y - 2.4}" r=".9" fill="${dot}"/><circle cx="${x}" cy="${y + 2.4}" r=".9" fill="${dot}"/>`;
    const s = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24"><rect width="24" height="24" fill="${bg}"/>${c(6, 6)}${c(18, 18)}</svg>`;
    return `url("data:image/svg+xml,${encodeURIComponent(s)}")`;
  };
  // Fresco vine: Mewar miniature border (leaf scroll + blossoms) in ochre and verdigris
  const fresco = () => {
    const s = `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="22" viewBox="0 0 120 22" fill="none"><path d="M0 11Q15 0 30 11T60 11T90 11T120 11" stroke="#7da08a" stroke-width="1.3"/>${R(4, i => { const x = 15 + i * 30, up = i % 2 === 0; return `<path d="M${x} ${up ? 5 : 17}c-5 ${up ? -4 : 4} -9 ${up ? 0 : 0} -8 ${up ? 4 : -4}c4 ${up ? -1 : 1} 6 ${up ? 1 : -1} 8 ${up ? -4 : 4}Z" fill="#6f8f7a" opacity=".85"/><circle cx="${x + 15}" cy="11" r="2.6" fill="#c9893a"/><circle cx="${x + 15}" cy="11" r="1" fill="#f1d79a"/>`; })}</svg>`;
    return `url("data:image/svg+xml,${encodeURIComponent(s)}")`;
  };
  // Leheriya: diagonal wave stripes (used for LIVE / active states)
  const leheriya = 'repeating-linear-gradient(135deg,#c4302b 0 6px,#f2b134 6px 12px,#1f8a8a 12px 18px,#f3e6c8 18px 21px)';

  /* Kathputli (Rajasthani string puppet) – drops in on Surprise */
  const kathputli = () => `<svg viewBox="0 0 90 190" width="90" height="190" aria-hidden="true">
    <g stroke="#e7c468" stroke-width="1" opacity=".9"><path d="M30 0V58M60 0V58M45 0V40M14 0V120M76 0V120"/></g>
    <rect x="22" y="38" width="46" height="9" rx="4" fill="#4a2f12" stroke="#e7c468" stroke-width="1"/>
    <path d="M45 6C30 6 26 20 29 31H61C64 20 60 6 45 6Z" fill="#b5322e" stroke="#e7c468" stroke-width="1.2"/>
    <path d="M29 31Q45 40 61 31" fill="none" stroke="#e7c468" stroke-width="1"/><path d="M45 6V0" stroke="#e7c468" stroke-width="1.5"/><circle cx="45" cy="9" r="2" fill="#e7c468"/>
    <ellipse cx="45" cy="42" rx="10" ry="11" fill="#e8b98a" stroke="#4a2f12"/><path d="M40 40q2-2 4 0M47 40q2-2 4 0" stroke="#2a1a0a" fill="none"/><path d="M41 47q4 3 8 0" stroke="#8a2a20" fill="none"/>
    <path d="M25 58C25 54 65 54 65 58L72 120H18Z" fill="#1f8a8a" stroke="#e7c468" stroke-width="1.2"/>
    <path d="M30 70H60M27 84H63M24 98H66" stroke="#f2b134" stroke-width="2" stroke-dasharray="2 3"/>
    <path d="M25 60L14 100M65 60L76 100" stroke="#e8b98a" stroke-width="5" stroke-linecap="round"/><circle cx="14" cy="102" r="3.5" fill="#e8b98a"/><circle cx="76" cy="102" r="3.5" fill="#e8b98a"/>
    <path d="M30 120H60L66 150H24Z" fill="#c4302b" stroke="#e7c468" stroke-width="1.2"/><path d="M28 130H62M26 140H64" stroke="#f3e6c8" stroke-width="1.5" stroke-dasharray="1 3"/></svg>`;

  /* Pietra-dura inlay strip for the marble sheet: carnelian, lapis, malachite flowers on a vine */
  const inlay = () => {
    const f = (x, c) => `<g transform="translate(${x} 11)">${R(6, i => `<ellipse cy="-4.4" rx="1.9" ry="3.3" fill="${c}" transform="rotate(${i * 60})"/>`)}<circle r="1.7" fill="#e7c468"/></g>`;
    const leaf = (x, up) => `<path d="M${x} 11q4 ${up ? -7 : 7} 9 ${up ? -2 : 2}q-4 ${up ? 6 : -6} -9 ${up ? 2 : -2}Z" fill="#2f7d5b"/>`;
    return `<svg viewBox="0 0 360 22" preserveAspectRatio="xMidYMid slice" width="100%" height="22" aria-hidden="true"><path d="M0 11Q22 4 45 11T90 11T135 11T180 11T225 11T270 11T315 11T360 11" stroke="#2f7d5b" stroke-width="1.4" fill="none"/>${R(8, i => f(22 + i * 45, i % 3 === 0 ? '#c0392b' : i % 3 === 1 ? '#2a4d9b' : '#d98a2b'))}${R(8, i => leaf(36 + i * 45, i % 2))}</svg>`;
  };

  /* Category illustrations drawn inside arch-shaped card windows */
  function scene(cat, id = '') {
    const sky = { see: ['#f2a65a', '#7a2d3a'], eat: ['#e56b3c', '#4a1c1a'], stay: ['#e8c070', '#2b4a58'], quest: ['#56c3b8', '#10323a'], gem: ['#b9a2ff', '#241a46'], event: ['#ee5d8d', '#321132'] }[cat];
    const g = `g${cat}${id}`;
    const art = {
      see: `<path d="M0 78H100V100H0Z" fill="#12303a"/><path d="M14 78V50h72v28" fill="#f4e7cf" opacity=".95"/><path d="M20 50V38h10V50M44 50V30h12V50M70 50V38h10V50" fill="#f4e7cf"/><path d="M44 30Q50 18 56 30" fill="#f4e7cf"/><path d="M26 38Q30 31 34 38M66 38Q70 31 74 38" fill="#f4e7cf" transform="translate(-2 0)"/>${R(5, i => `<path d="M${22 + i * 14} 78V62Q${27 + i * 14} 54 ${32 + i * 14} 62V78" fill="#7a2d3a" opacity=".8"/>`)}`,
      eat: `<path d="M0 82H100V100H0Z" fill="#2a120e"/><ellipse cx="50" cy="74" rx="30" ry="7" fill="#d9ab4a"/><ellipse cx="50" cy="71" rx="24" ry="4.5" fill="#7a2d1a"/>${R(5, i => `<circle cx="${34 + i * 8}" cy="${71 - (i % 2)}" r="3.4" fill="${['#e56b3c', '#f2b134', '#c4302b', '#7da08a', '#f3e6c8'][i]}"/>`)}<path d="M50 40q-7 -8 0 -16q7 8 0 16Z" fill="#ffd36a"/><path d="M50 38q-3 -5 0 -9q3 4 0 9Z" fill="#fff4c8"/><rect x="46" y="40" width="8" height="12" rx="2" fill="#d9ab4a"/>`,
      stay: `<path d="M0 74H100V100H0Z" fill="#102a33"/><path d="M0 74Q25 70 50 74T100 74" stroke="#9fd4d0" stroke-width=".8" fill="none" opacity=".7"/><path d="M18 74V56h64v18" fill="#f6efe0"/><path d="M34 56Q50 28 66 56" fill="#f6efe0"/><circle cx="50" cy="32" r="2.2" fill="#f6efe0"/><path d="M50 30V24" stroke="#e8c070"/>${R(4, i => `<path d="M${26 + i * 15} 74V64Q${30 + i * 15} 58 ${34 + i * 15} 64V74" fill="#2b4a58"/>`)}<path d="M18 80Q50 90 82 80" stroke="#f6efe0" stroke-width=".8" opacity=".35" fill="none"/>`,
      quest: `<path d="M0 66H100V100H0Z" fill="#0c2a30"/><path d="M0 72Q12 66 25 72T50 72T75 72T100 72" stroke="#56c3b8" fill="none" stroke-width="1"/><path d="M0 82Q12 76 25 82T50 82T75 82T100 82" stroke="#56c3b8" fill="none" opacity=".5"/><path d="M26 62H74L66 72H34Z" fill="#7a3a1a"/><path d="M50 60V28L68 58Z" fill="#f3e6c8"/><path d="M50 60V34L36 58Z" fill="#e7c468"/>`,
      gem: `<path d="M0 70L22 44L38 60L58 32L82 62L100 50V100H0Z" fill="#1a1236"/><path d="M58 32L66 44L58 42L52 46Z" fill="#cbbdff" opacity=".7"/><circle cx="78" cy="26" r="8" fill="#f6e4b0" opacity=".9"/>${R(5, i => `<circle cx="${12 + i * 18}" cy="${14 + (i * 7) % 18}" r=".9" fill="#fff"/>`)}`,
      event: `<path d="M0 84H100V100H0Z" fill="#240a24"/>${R(7, i => `<path d="M${6 + i * 14} 84V${52 - (i % 3) * 8}" stroke="#e7c468" stroke-width="1"/><path d="M${6 + i * 14} ${52 - (i % 3) * 8}l-5 -9h10Z" fill="${['#c4302b', '#f2b134', '#1f8a8a'][i % 3]}"/>`)}<circle cx="50" cy="40" r="10" fill="#ffd36a" opacity=".25"/><circle cx="50" cy="40" r="4" fill="#ffd36a"/>`
    }[cat];
    return `<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient></defs><rect width="100" height="100" fill="url(#${g})"/>${art}</svg>`;
  }

  /* pin: little arch-shaped pin */
  const pin = (color) => `<svg viewBox="0 0 34 44" width="34" height="44" aria-hidden="true"><ellipse cx="17" cy="41" rx="8" ry="2.4" fill="#000" opacity=".45"/><path d="${foilArch(17, 38, 26, 36, 4, 0, .45)}Z" fill="${color}" stroke="#0a130e" stroke-width="1.6" stroke-linejoin="round"/><path d="${foilArch(17, 38, 26, 36, 4, 0, .45)}Z" fill="none" stroke="#f6e4b0" stroke-width=".7" transform="translate(17 38) scale(.86) translate(-17 -38)"/><circle cx="17" cy="22" r="3.6" fill="#0a130e"/><circle cx="17" cy="22" r="1.4" fill="#f6e4b0"/></svg>`;

  return { foilArch, logo, portalLayers, mandana, bandhej, fresco, leheriya, kathputli, inlay, scene, pin };
})();
