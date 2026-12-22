import React from 'react';
import { AbsoluteFill, Img, staticFile, useCurrentFrame, interpolate, Easing, random } from 'remotion';
import { CameraMotionBlur } from '@remotion/motion-blur';
import { C, W, H, DURATION, PHONE } from './constants.js';
import { F } from './fonts.js';
import { Glass, Orb, Sparkles, sp } from './ui.jsx';

const CX = W / 2, CY = H / 2;
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' };
const shake = (f, start, amp = 9, len = 14) => {
  const t = f - start; if (t < 0 || t > len) return [0, 0];
  const d = 1 - t / len;
  return [Math.sin(t * 7.1) * amp * d, Math.cos(t * 5.3) * amp * d];
};
const RING = [C.pink, C.violet, C.lime, C.blue];

/* ---------------- background: the site's violet-black with pink/violet/blue light ---------------- */
const Background = ({ f }) => (
  <AbsoluteFill style={{ background: C.bg }}>
    <AbsoluteFill style={{ background:
      'radial-gradient(1500px 1000px at 88% -6%, rgba(138,92,255,.42), transparent 62%),' +
      'radial-gradient(1300px 1000px at -14% 32%, rgba(255,61,154,.24), transparent 62%),' +
      'radial-gradient(1400px 1000px at 108% 94%, rgba(42,50,214,.30), transparent 60%)' }} />
    <Orb x={200 + Math.sin(f / 70) * 90} y={380 + Math.cos(f / 90) * 80} size={1000} color={C.pink} opacity={0.18} />
    <Orb x={900 + Math.cos(f / 80) * 90} y={1480 + Math.sin(f / 60) * 90} size={1100} color={C.violet} opacity={0.32} />
    <AbsoluteFill style={{ background: 'radial-gradient(ellipse at center, rgba(14,6,32,0) 40%, rgba(8,3,20,.78) 100%)' }} />
  </AbsoluteFill>
);
const Embers = ({ f }) => (
  <AbsoluteFill style={{ pointerEvents: 'none' }}>
    {Array.from({ length: 34 }).map((_, i) => {
      const sp0 = 0.6 + random('es' + i) * 1.6, size = 4 + random('ez' + i) * 10;
      const x = random('ex' + i) * W + Math.sin((f + i * 30) / (40 + i)) * 40;
      const y = (H + 100 - ((f * sp0 * 1.6 + random('ey' + i) * H) % (H + 200)));
      const col = [C.pink, C.lime, C.violet, '#fff'][i % 4];
      return <div key={i} style={{ position: 'absolute', left: x, top: y, width: size, height: size, borderRadius: '50%', background: col,
        opacity: 0.22 + random('eo' + i) * 0.5, boxShadow: `0 0 ${size * 3}px ${col}`, filter: size > 9 ? 'blur(2px)' : 'none' }} />;
    })}
  </AbsoluteFill>
);
const Grain = ({ f }) => (
  <AbsoluteFill style={{ mixBlendMode: 'overlay', opacity: 0.16, pointerEvents: 'none' }}>
    <svg width={W} height={H} viewBox="0 0 540 960" preserveAspectRatio="none">
      <filter id="g"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed={f % 9} stitchTiles="stitch" />
        <feColorMatrix type="saturate" values="0" /></filter>
      <rect width="540" height="960" filter="url(#g)" />
    </svg>
  </AbsoluteFill>
);

/* ---------------- portal ---------------- */
const Portal = ({ f, scale = 1, glow = 1 }) => {
  const rot = f * 0.9;
  return (
    <div style={{ position: 'absolute', left: CX, top: CY, width: 0, height: 0, transform: `scale(${scale})` }}>
      {[0, 1, 2, 3].map((i) => {
        const r = 150 + i * 105; const col = RING[i];
        return (
          <div key={i} style={{ position: 'absolute', width: r * 2, height: r * 2, left: -r, top: -r, borderRadius: '50%',
            border: `${4 - i * 0.6}px ${i === 1 ? 'dashed' : 'solid'} ${col}`, opacity: (0.95 - i * 0.15) * glow,
            boxShadow: `0 0 ${50 + i * 18}px ${col}, inset 0 0 60px ${col}66`,
            transform: `rotate(${rot * (i % 2 ? -1 : 1) * (1 + i * 0.3)}deg) scaleY(${1 - i * 0.02})` }} />
        );
      })}
      <div style={{ position: 'absolute', width: 540, height: 540, left: -270, top: -270, borderRadius: '50%', opacity: glow, mixBlendMode: 'screen',
        background: `radial-gradient(circle, #fff 0%, ${C.pink} 20%, ${C.violet}aa 48%, ${C.violet}00 72%)` }} />
    </div>
  );
};

/* poster type: white heavy caps with a hard offset colour shadow (the site's attitude) */
const poster = (color, shadow, off = 10) => ({ color, textShadow: `${off}px ${off}px 0 ${shadow}` });

/* ---------------- hook: 0–108 ---------------- */
const Hook = ({ f }) => {
  const out = interpolate(f, [88, 112], [1, 0], clamp);
  const s1 = sp(f, 8), s2 = sp(f, 36);
  const [sx1, sy1] = shake(f, 10), [sx2, sy2] = shake(f, 38, 11);
  const camZ = interpolate(f, [0, 34], [16, 1], { ...clamp, easing: Easing.bezier(0.16, 1, 0.3, 1) });
  const portalScale = camZ * interpolate(f, [34, 108], [1, 0.72], clamp);
  return (
    <AbsoluteFill style={{ opacity: out }}>
      <Portal f={f} scale={portalScale} glow={interpolate(f, [60, 110], [1, 0.4], clamp)} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: 610, textAlign: 'center',
        transform: `translate(${sx1}px,${sy1}px) scale(${interpolate(s1, [0, 1], [2.6, 1])})`, opacity: interpolate(f, [8, 12], [0, 1], clamp) }}>
        <div style={{ fontFamily: F.big, fontWeight: 900, fontSize: 290, lineHeight: 0.88, letterSpacing: 2, ...poster(C.white, C.pink, 12) }}>UDAIPUR</div>
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 930, textAlign: 'center',
        transform: `translate(${sx2}px,${sy2}px) scale(${interpolate(s2, [0, 1], [2.2, 1])}) rotate(${interpolate(s2, [0, 1], [-4, 0])}deg)`,
        opacity: interpolate(f, [36, 40], [0, 1], clamp) }}>
        <div style={{ fontFamily: F.big, fontWeight: 900, fontSize: 250, lineHeight: 0.92, letterSpacing: 2, ...poster(C.lime, C.violet, 12) }}>TONIGHT?</div>
      </div>
    </AbsoluteFill>
  );
};

/* ---------------- cards: 108–312 (the site's gig rows) ---------------- */
const CARDS = [
  { t: 'LAKEVIEW NYE', meta: '9 PM, Fateh Sagar', d: '31', wd: 'THU', mo: 'DEC', y: 360, start: 108, cta: 'BOOK TICKETS' },
  { t: 'NEW YEAR PARTY', meta: '10 PM, Old City', d: '31', wd: 'THU', mo: 'DEC', y: 790, start: 150, cta: 'GET FREE TICKET' },
  { t: 'ROOFTOP SUNDOWNER', meta: '5 PM, Shobhagpura', d: '27', wd: 'SUN', mo: 'DEC', y: 1220, start: 192, cta: 'BOOK TICKETS', fs: 78 },
];
const Cards = ({ f }) => {
  const exit = interpolate(f, [284, 312], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) });
  return (
    <AbsoluteFill style={{ perspective: 1400, perspectiveOrigin: '50% 50%', opacity: 1 - interpolate(f, [300, 312], [0, 1], clamp) }}>
      <div style={{ position: 'absolute', left: 70, top: 150, display: 'flex', alignItems: 'center', gap: 0, opacity: interpolate(f, [112, 132], [0, 1], clamp) }}>
        <div style={{ background: C.lime, color: C.bg, fontFamily: F.big, fontWeight: 900, fontSize: 70, padding: '4px 36px', letterSpacing: 2 }}>EVENTS</div>
        <div style={{ color: C.white, fontFamily: F.big, fontWeight: 900, fontSize: 70, padding: '4px 36px', letterSpacing: 2 }}>OFFERS</div>
      </div>
      <div style={{ position: 'absolute', left: 70, top: 262, width: 940, height: 6, background: 'rgba(244,240,255,.16)', opacity: interpolate(f, [112, 132], [0, 1], clamp) }} />
      {CARDS.map((c, i) => {
        const p = sp(f, c.start);
        const z = interpolate(p, [0, 1], [-2600, 0]);
        const rx = interpolate(p, [0, 1], [26, 0]);
        const ry = interpolate(p, [0, 1], [i % 2 ? 24 : -24, 0]);
        const float = Math.sin((f + i * 20) / 22) * 8;
        const zEx = exit * 1900 * (1 + i * 0.15);
        const yEx = exit * (i - 1) * 520;
        if (f < c.start) return null;
        return (
          <div key={i} style={{ position: 'absolute', left: 70, top: c.y + float + yEx, width: 940, height: 390,
            transform: `translateZ(${z + zEx}px) rotateX(${rx}deg) rotateY(${ry}deg)`, opacity: interpolate(p, [0, 0.25], [0, 1], clamp) }}>
            <Glass hue={C.pink} radius={10} style={{ height: '100%' }}>
              <div style={{ position: 'absolute', left: 44, top: 34, width: 200, textAlign: 'center', fontFamily: F.big, fontWeight: 900 }}>
                <div style={{ fontSize: 190, lineHeight: 0.85, color: C.lime }}>{c.d}</div>
                <div style={{ fontSize: 44, lineHeight: 1.1, color: C.white, letterSpacing: 3 }}>{c.wd}<br />{c.mo}</div>
              </div>
              <div style={{ position: 'absolute', left: 290, top: 40, right: 24 }}>
                <div style={{ fontFamily: F.big, fontWeight: 900, fontSize: c.fs || 100, whiteSpace: 'nowrap', lineHeight: 0.95, color: C.white }}>{c.t}</div>
                <div style={{ fontFamily: F.ui, fontWeight: 600, fontSize: 38, marginTop: 14, color: C.white, opacity: 0.9 }}>{c.meta}</div>
              </div>
              <div style={{ position: 'absolute', left: 290, bottom: 40, padding: '10px 40px', fontFamily: F.ui, fontWeight: 700, fontSize: 38, color: C.bg, background: C.lime }}>{c.cta}</div>
            </Glass>
          </div>
        );
      })}
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 130, textAlign: 'center', fontFamily: F.ui, fontWeight: 600, fontSize: 28, letterSpacing: 6, color: 'rgba(244,240,255,.5)', opacity: interpolate(f, [210, 230], [0, 1], clamp) }}>SAMPLE LISTINGS</div>
    </AbsoluteFill>
  );
};

/* ---------------- phone: 312–660 (faithful to the live site) ---------------- */
const NAME = 'Aarav Mehta', PHONE_NO = '98290 12345';
const Gig = ({ top, d, wd, mo, t, meta, cta, cardBtn = 1, dim = 1, fs = 70 }) => (
  <div style={{ position: 'absolute', left: 30, top, width: 700, borderTop: '2px solid rgba(244,240,255,.16)', opacity: dim }}>
    <div style={{ position: 'absolute', left: 0, top: 22, width: 120, fontFamily: F.big, fontWeight: 900, textAlign: 'left' }}>
      <div style={{ fontSize: 132, lineHeight: 0.85, color: C.lime }}>{d}</div>
      <div style={{ fontSize: 28, lineHeight: 1.15, color: C.white }}>{wd}<br />{mo}</div>
    </div>
    <div style={{ position: 'absolute', left: 150, top: 22 }}>
      <div style={{ fontFamily: F.big, fontWeight: 900, fontSize: fs, lineHeight: 0.92, color: C.white, whiteSpace: 'nowrap' }}>{t}</div>
      <div style={{ fontFamily: F.ui, fontWeight: 400, fontSize: 28, color: C.white, marginTop: 12 }}>{meta}</div>
      {cta && <div style={{ display: 'inline-block', marginTop: 20, padding: '0 34px', height: 72, lineHeight: '72px', fontFamily: F.ui, fontWeight: 700, fontSize: 30, color: C.bg, background: C.lime, transform: `scale(${cardBtn})`, transformOrigin: '0 50%' }}>{cta}</div>}
    </div>
  </div>
);
const Phone = ({ f }) => {
  const { in: tIn, tapCard, modal, tapPill, fill, tapBook, stamp, ticket, out } = PHONE;
  const pIn = sp(f, tIn);
  const pOut = interpolate(f, [out, out + 24], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) });
  if (f < tIn) return null;
  const tilt = { rx: interpolate(pIn, [0, 1], [38, 9]) + Math.sin(f / 40) * 1.2, ry: interpolate(pIn, [0, 1], [-60, -13]) + Math.cos(f / 50) * 1.5 };
  const typed = (txt, start, cps = 0.55) => txt.slice(0, Math.max(0, Math.floor((f - start) * cps)));
  const picked = f >= tapPill;
  const press = (t0, lo) => f < t0 ? 1 : (f < t0 + 5 ? interpolate(f, [t0, t0 + 5], [1, lo], clamp) : interpolate(sp(f, t0 + 5), [0, 1], [lo, 1]));
  const pillSc = f < tapPill ? 1 : (f < tapPill + 5 ? press(tapPill, 0.86) : interpolate(sp(f, tapPill + 5), [0, 1], [0.86, 1.06]));
  const cardBtn = press(tapCard, 0.9), bookP = press(tapBook, 0.94);
  const mSp = sp(f, modal), showModal = f >= modal && f < ticket + 6;
  const dim = interpolate(f, [modal, modal + 12], [0, 0.86], clamp);
  const booked = f >= stamp && f < ticket + 14;
  const P = { card: { x: 290, y: 975 }, p4: { x: 418, y: 830 }, book: { x: 380, y: 960 } };
  const cur = (() => {
    const A = { x: 700, y: 1420 };
    if (f < tapCard - 26) return { ...A, o: interpolate(f, [tIn + 14, tIn + 34], [0, 1], clamp) };
    if (f < tapPill - 26) { const k = sp(f, tapCard - 26); return { x: A.x + (P.card.x - A.x) * k, y: A.y + (P.card.y - A.y) * k, o: 1 }; }
    if (f < tapBook - 30) { const k = sp(f, tapPill - 26); return { x: P.card.x + (P.p4.x - P.card.x) * k, y: P.card.y + (P.p4.y - P.card.y) * k, o: 1 }; }
    const k = sp(f, tapBook - 30); return { x: P.p4.x + (P.book.x - P.p4.x) * k, y: P.p4.y + (P.book.y - P.p4.y) * k, o: interpolate(f, [stamp + 10, stamp + 24], [1, 0], clamp) };
  })();
  const rip = (t0) => interpolate(f, [t0, t0 + 22], [0, 1], clamp);
  const tSp = sp(f, ticket, { mass: 0.7, damping: 12, stiffness: 190 });
  const sweep = ((f - ticket) * 7) % 300;
  const lbl = { position: 'absolute', left: 36, fontFamily: F.ui, fontWeight: 700, fontSize: 28, color: C.purple };
  const inp = { position: 'absolute', left: 36, width: 568, height: 84, border: `3px solid ${C.purple}`, background: '#fff', display: 'flex', alignItems: 'center', padding: '0 22px', boxSizing: 'border-box', fontFamily: F.ui, fontSize: 34, color: C.purple };

  return (
    <AbsoluteFill style={{ perspective: 2200 }}>
      <div style={{ position: 'absolute', left: (W - 800) / 2, top: 210, width: 800, height: 1540,
        transform: `translateY(${pOut * -1500}px) translateZ(${-pOut * 800}px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) scale(${interpolate(pIn, [0, 1], [0.55, 1])})`,
        opacity: interpolate(pIn, [0, 0.2], [0, 1], clamp) * (1 - pOut * 0.6) }}>
        <Glass radius={86} hue={C.pink} style={{ height: '100%', boxShadow: `0 60px 140px rgba(0,0,0,.75), 0 0 120px ${C.violet}55` }}>
          <div style={{ position: 'absolute', inset: 20, borderRadius: 68, overflow: 'hidden', background: C.bg }}>
            <AbsoluteFill style={{ background: 'radial-gradient(700px 450px at 88% -8%, rgba(138,92,255,.4), transparent 62%), radial-gradient(600px 450px at -12% 28%, rgba(255,61,154,.22), transparent 62%)' }} />
            <div style={{ width: 160, height: 34, borderRadius: 20, background: '#000', margin: '18px auto 0', position: 'relative' }} />
            {/* header */}
            <div style={{ position: 'absolute', left: 30, top: 70, width: 700, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <Img src={staticFile('assets/logo.png')} style={{ width: 62, height: 62 }} />
                <div style={{ fontFamily: F.big, fontWeight: 900, fontSize: 44, color: C.white }}>PARTY UDAIPUR</div>
              </div>
              <div style={{ background: C.pink, color: C.purple, fontFamily: F.ui, fontWeight: 700, fontSize: 28, padding: '0 22px', height: 62, lineHeight: '62px' }}>List yours</div>
            </div>
            {/* mast */}
            <div style={{ position: 'absolute', left: 30, top: 140, fontFamily: F.big, fontWeight: 900, fontSize: 270, lineHeight: 0.82, color: C.white }}>PARTY</div>
            <div style={{ position: 'absolute', right: 30, top: 352, fontFamily: F.hindi, fontSize: 104, lineHeight: 1, color: C.pink }}>उदयपुर</div>
            <div style={{ position: 'absolute', left: 0, top: 468, width: 760, height: 56, background: `linear-gradient(90deg,#4a1fa8,${C.blue})`, display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 30px', fontFamily: F.big, fontWeight: 800, fontSize: 34, color: '#fff', letterSpacing: 2 }}>
              <span>MUSIC</span><span>·</span><span>NIGHTLIFE</span><span>·</span><span>EXPERIENCES</span></div>
            {/* switch + tabs */}
            <div style={{ position: 'absolute', left: 0, top: 540, width: 760, height: 78, display: 'flex', borderBottom: '2px solid rgba(244,240,255,.16)' }}>
              <div style={{ margin: '0 0 0 30px', width: 350, background: C.lime, color: C.bg, fontFamily: F.big, fontWeight: 900, fontSize: 52, textAlign: 'center', lineHeight: '78px' }}>EVENTS</div>
              <div style={{ width: 380, color: C.white, fontFamily: F.big, fontWeight: 900, fontSize: 52, textAlign: 'center', lineHeight: '78px' }}>OFFERS</div>
            </div>
            <div style={{ position: 'absolute', left: 30, top: 640, display: 'flex', gap: 36, fontFamily: F.ui, fontWeight: 700, fontSize: 32, color: C.white }}>
              <div style={{ borderBottom: `5px solid ${C.pink}`, paddingBottom: 8 }}>Parties</div><div style={{ paddingBottom: 8 }}>Events</div>
            </div>
            <Gig top={715} d="31" wd="THU" mo="DEC" t="NEW YEAR PARTY" meta="10 PM, Old City" cta="BOOK TICKETS" cardBtn={cardBtn} />
            <Gig top={1075} d="31" wd="THU" mo="DEC" t="LAKEVIEW NYE" meta="9 PM, Fateh Sagar" fs={70} />
            {/* dimmed backdrop (the real dialog::backdrop) */}
            <AbsoluteFill style={{ background: 'rgba(20,4,48,1)', opacity: dim }} />
            {/* booking dialog: white card, purple type, pink Book button — as on the site */}
            {showModal && (
              <div style={{ position: 'absolute', left: 60, top: 300, width: 640, height: 780, background: '#fff', color: C.purple,
                transform: `translateY(${interpolate(mSp, [0, 1], [1300, 0]) + interpolate(f, [ticket, ticket + 10], [0, 40], clamp)}px)`,
                opacity: 1 - interpolate(f, [ticket, ticket + 10], [0, 1], clamp), boxShadow: '0 30px 80px rgba(0,0,0,.6)' }}>
                <div style={{ position: 'absolute', left: 36, top: 28, fontFamily: F.big, fontWeight: 900, fontSize: 84, lineHeight: 0.95, color: C.purple }}>NEW YEAR PARTY</div>
                <div style={{ ...lbl, top: 150 }}>Your name</div>
                <div style={{ ...inp, top: 192 }}>{typed(NAME, fill)}{f >= fill && typed(NAME, fill).length < NAME.length ? <span style={{ color: C.pink }}>|</span> : null}</div>
                <div style={{ ...lbl, top: 300 }}>Phone number</div>
                <div style={{ ...inp, top: 342 }}>{typed(PHONE_NO, fill + 22)}{f >= fill + 22 && typed(PHONE_NO, fill + 22).length < PHONE_NO.length ? <span style={{ color: C.pink }}>|</span> : null}</div>
                <div style={{ ...lbl, top: 450 }}>Tickets</div>
                {[1, 2, 3, 4, 5, 6].map((n) => {
                  const sel = n === 4 && picked; const flare = n === 4 ? interpolate(f, [tapPill, tapPill + 14, tapPill + 40], [0, 1, 0.35], clamp) : 0;
                  return (
                    <div key={n} style={{ position: 'absolute', left: 36 + (n - 1) * 94, top: 492, width: 80, height: 80, display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontFamily: F.big, fontWeight: 900, fontSize: 50, border: `3px solid ${C.purple}`, transform: `scale(${n === 4 ? pillSc : 1})`,
                      background: sel ? C.pink : '#fff', color: C.purple, boxShadow: sel ? `0 0 ${20 + flare * 40}px ${C.pink}, 0 0 0 ${flare * 8}px ${C.pink}44` : 'none' }}>{n}</div>
                  );
                })}
                <div style={{ position: 'absolute', left: 36, top: 612, width: 568, height: 100, background: C.pink, color: C.purple, fontFamily: F.ui, fontWeight: 700, fontSize: 40,
                  display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${bookP})` }}>Book</div>
              </div>
            )}
            {/* PASSES LOCKED stamp */}
            {booked && (() => {
              const s = sp(f, stamp, { mass: 0.6, damping: 9, stiffness: 300 });
              const flash = interpolate(f, [stamp, stamp + 10], [0.7, 0], clamp);
              return (<>
                <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 55%, ${C.lime}, transparent 60%)`, opacity: flash }} />
                <div style={{ position: 'absolute', left: 30, right: 30, top: 640, opacity: interpolate(s, [0, 0.2], [0, 1], clamp) * (1 - interpolate(f, [ticket - 4, ticket + 10], [0, 1], clamp)),
                  transform: `scale(${interpolate(s, [0, 1], [3.2, 1])}) rotate(${interpolate(s, [0, 1], [-14, -6])}deg)` }}>
                  <div style={{ padding: '30px 10px', textAlign: 'center', background: C.lime, color: C.purple, fontFamily: F.big, fontWeight: 900, fontSize: 116, lineHeight: 1,
                    boxShadow: `14px 14px 0 ${C.pink}`, border: `6px solid ${C.purple}` }}>PASSES LOCKED ✓</div>
                </div>
              </>);
            })()}
            {/* dark, hot-foil-stamped holographic ticket */}
            {f >= ticket && (() => {
              const tf = f - ticket;
              const foilBg = (shift) => ({ backgroundImage: 'repeating-linear-gradient(115deg,#ff3d9a 0,#d4ff3a 8%,#3df0ff 16%,#8a5cff 24%,#ff3d9a 32%)', backgroundSize: '300% 300%',
                backgroundPosition: `${(tf * 3 + shift) % 300}% ${40 + Math.sin((tf + shift) / 15) * 30}%` });
              const foilText = (shift = 0) => ({ ...foilBg(shift), WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent',
                filter: 'drop-shadow(0 -1px 0 rgba(255,255,255,.55)) drop-shadow(0 3px 2px rgba(0,0,0,.9))' });
              const sealP = sp(f, ticket + 22, { mass: 0.6, damping: 8, stiffness: 320 });
              const ring = interpolate(f, [ticket + 22, ticket + 44], [0, 1], clamp);
              const tx = 30 + (((tf * 7) % 300) / 300) * 60;
              return (
              <div style={{ position: 'absolute', left: 85, top: 300, width: 590, transform: `scale(${interpolate(tSp, [0, 1], [0.5, 1])}) rotateY(${interpolate(tSp, [0, 1], [90, -6])}deg) rotateX(${Math.sin(f / 18) * 3}deg)`, opacity: interpolate(tSp, [0, 0.25], [0, 1], clamp), perspective: 1200 }}>
                {/* foil edge */}
                <div style={{ padding: 4, ...foilBg(0), clipPath: 'polygon(30px 0, calc(100% - 30px) 0, 100% 30px, 100% 100%, 0 100%, 0 30px)', boxShadow: `0 40px 100px ${C.violet}77` }}>
                  <div style={{ position: 'relative', overflow: 'hidden', background: 'linear-gradient(170deg,#120a24 0%,#07040d 55%,#0d0618 100%)',
                    clipPath: 'polygon(27px 0, calc(100% - 27px) 0, 100% 27px, 100% 100%, 0 100%, 0 27px)' }}>
                    {/* guilloche-style fine-line security pattern */}
                    <div style={{ position: 'absolute', inset: 0, opacity: 0.35, backgroundImage: 'repeating-radial-gradient(circle at 20% 30%, transparent 0 7px, rgba(138,92,255,.35) 7px 8px), repeating-radial-gradient(circle at 85% 75%, transparent 0 9px, rgba(255,61,154,.28) 9px 10px)' }} />
                    <div style={{ position: 'relative', padding: '34px 34px 0' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ fontFamily: F.ui, fontWeight: 700, fontSize: 24, letterSpacing: 8, ...foilText(40) }}>PARTY UDAIPUR · ADMIT</div>
                        <Img src={staticFile('assets/logo.png')} style={{ width: 70, height: 70, boxShadow: '0 0 0 3px #222' }} />
                      </div>
                      <div style={{ marginTop: 44, fontFamily: F.big, fontWeight: 900, fontSize: 168, lineHeight: 0.82, letterSpacing: 2, ...foilText(0) }}>NEW<br />YEAR<br />PARTY</div>
                      <div style={{ marginTop: 28, fontFamily: F.ui, fontWeight: 700, fontSize: 34, letterSpacing: 3, ...foilText(90) }}>THU 31 DEC · 10 PM</div>
                      <div style={{ marginTop: 4, fontFamily: F.ui, fontWeight: 400, fontSize: 28, color: 'rgba(244,240,255,.7)' }}>Old City, Udaipur</div>
                    </div>
                    {/* perforation */}
                    <div style={{ position: 'relative', margin: '26px 0 0', borderTop: '4px dashed rgba(244,240,255,.55)' }}>
                      <div style={{ position: 'absolute', left: -20, top: -22, width: 40, height: 40, borderRadius: '50%', background: C.bg }} />
                      <div style={{ position: 'absolute', right: -20, top: -22, width: 40, height: 40, borderRadius: '50%', background: C.bg }} />
                    </div>
                    <div style={{ position: 'relative', padding: '20px 34px 30px', fontFamily: F.ui, color: '#fff' }}>
                      <div style={{ fontWeight: 700, fontSize: 34 }}>{NAME} <span style={{ opacity: 0.65, fontWeight: 400 }}>× 4</span></div>
                      <div style={{ fontFamily: F.big, fontWeight: 900, fontSize: 84, letterSpacing: 12, marginTop: 4, ...foilText(150) }}>PU-7K3Q</div>
                      <div style={{ display: 'flex', gap: 3, marginTop: 10, height: 46 }}>
                        {Array.from({ length: 46 }).map((_, i) => <div key={i} style={{ width: 2 + Math.floor(random('bc' + i) * 6), background: 'rgba(244,240,255,.85)' }} />)}
                      </div>
                    </div>
                    {/* hot-foil hologram seal, stamped onto the ticket */}
                    <div style={{ position: 'absolute', right: 40, top: 150, width: 150, height: 150, transform: `scale(${interpolate(sealP, [0, 1], [3.4, 1])}) rotate(${interpolate(sealP, [0, 1], [-30, -12])}deg)`, opacity: interpolate(sealP, [0, 0.2], [0, 1], clamp) }}>
                      <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: `conic-gradient(from ${tf * 4}deg, #ff3d9a, #d4ff3a, #3df0ff, #8a5cff, #ff3d9a)`, boxShadow: '0 0 30px rgba(255,61,154,.7), inset 0 0 0 4px rgba(255,255,255,.35)' }} />
                      <div style={{ position: 'absolute', inset: 14, borderRadius: '50%', background: '#0a0612', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', boxShadow: 'inset 0 0 0 3px rgba(255,255,255,.25)' }}>
                        <div style={{ fontFamily: F.big, fontWeight: 900, fontSize: 46, lineHeight: 0.9, letterSpacing: 2, ...foilText(30) }}>VALID</div>
                        <div style={{ fontFamily: F.ui, fontWeight: 700, fontSize: 15, letterSpacing: 3, ...foilText(60) }}>NYE · 2026</div>
                      </div>
                    </div>
                    <div style={{ position: 'absolute', right: 40 + 75 - 150 * (0.5 + ring * 1.2) / 2, top: 150 + 75 - 150 * (0.5 + ring * 1.2) / 2, width: 150 * (0.5 + ring * 1.2), height: 150 * (0.5 + ring * 1.2), borderRadius: '50%', border: '4px solid #fff', opacity: ring > 0 ? (1 - ring) * 0.8 : 0 }} />
                    {/* holographic sheen sweeping across the whole ticket */}
                    <div style={{ position: 'absolute', inset: 0, mixBlendMode: 'color-dodge', opacity: 0.13, pointerEvents: 'none', ...foilBg(20) }} />
                    <div style={{ position: 'absolute', inset: 0, mixBlendMode: 'overlay', pointerEvents: 'none', background: `radial-gradient(circle at ${tx}% ${35 + Math.sin(f / 12) * 15}%, rgba(255,255,255,.85), transparent 42%)` }} />
                  </div>
                </div>
              </div>);
            })()}
            {/* cursor + ripples */}
            {[[tapCard, P.card], [tapPill, P.p4], [tapBook, P.book]].map(([t0, p], i) => f >= t0 && f < t0 + 22 && (
              <div key={i} style={{ position: 'absolute', left: p.x - 70, top: p.y - 70, width: 140, height: 140, borderRadius: '50%', border: `4px solid ${C.lime}`, transform: `scale(${0.3 + rip(t0) * 1.4})`, opacity: 1 - rip(t0) }} />
            ))}
            <div style={{ position: 'absolute', left: cur.x - 6, top: cur.y - 4, opacity: cur.o, filter: 'drop-shadow(0 6px 10px rgba(0,0,0,.6))' }}>
              <svg width="70" height="86" viewBox="0 0 24 30"><path d="M3 2 L3 23 L8.4 18.4 L12.2 27 L15.6 25.5 L11.9 17 L19 16.6 Z" fill="#fff" stroke="#111" strokeWidth="1.4" strokeLinejoin="round" /></svg>
            </div>
            <Sparkles frame={f} start={stamp} cx={380} cy={720} n={34} color={C.pink} life={56} />
          </div>
        </Glass>
      </div>
    </AbsoluteFill>
  );
};

/* ---------------- hero lockup: 660–900 ---------------- */
const Hero = ({ f }) => {
  const p = sp(f, 664), pLogo = sp(f, 676), pName = sp(f, 692), pBand = sp(f, 716), pLine = sp(f, 730), pUrl = sp(f, 744), pCta = sp(f, 764);
  const dive = interpolate(f, [870, 900], [0, 1], { ...clamp, easing: Easing.in(Easing.exp) });
  const [sx, sy] = shake(f, 692, 7, 12);
  if (f < 664) return null;
  return (
    <AbsoluteFill style={{ transform: `scale(${1 + dive * 17})`, transformOrigin: '50% 50%', opacity: interpolate(p, [0, 0.3], [0, 1], clamp) }}>
      <Portal f={f} scale={interpolate(p, [0, 1], [3, 0.95])} glow={0.5} />
      <div style={{ position: 'absolute', left: CX - 120, top: 270, width: 240, height: 240, transform: `scale(${interpolate(pLogo, [0, 1], [0.2, 1])}) rotate(${interpolate(pLogo, [0, 1], [-30, 0])}deg)`, opacity: pLogo,
        boxShadow: `0 0 70px ${C.pink}99, 10px 10px 0 ${C.pink}` }}>
        <Img src={staticFile('assets/logo.png')} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 540, transform: `translate(${sx}px,${sy}px) scale(${interpolate(pName, [0, 1], [2.2, 1])})`, opacity: interpolate(pName, [0, 0.2], [0, 1], clamp) }}>
        <div style={{ textAlign: 'center', fontFamily: F.big, fontWeight: 900, fontSize: 400, lineHeight: 0.82, ...poster(C.white, C.violet, 12) }}>PARTY</div>
        <div style={{ textAlign: 'right', paddingRight: 90, fontFamily: F.hindi, fontSize: 210, lineHeight: 1, marginTop: 6, color: C.pink, textShadow: `0 0 40px ${C.pink}77` }}>उदयपुर</div>
      </div>
      <div style={{ position: 'absolute', left: 0, top: 1150, width: W, height: 100, background: `linear-gradient(90deg,#4a1fa8,${C.blue})`, display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 60px',
        fontFamily: F.big, fontWeight: 800, fontSize: 56, color: '#fff', letterSpacing: 3, transform: `translateX(${interpolate(pBand, [0, 1], [-1100, 0])}px)` }}>
        <span>MUSIC</span><span>·</span><span>NIGHTLIFE</span><span>·</span><span>EXPERIENCES</span>
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 1290, textAlign: 'center', opacity: pLine, fontFamily: F.ui, fontWeight: 600, fontSize: 36, color: C.white, letterSpacing: 2 }}>Parties · Events · Shop offers · Ticket on your phone</div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 1380, display: 'flex', justifyContent: 'center', opacity: pUrl, transform: `scale(${interpolate(pUrl, [0, 1], [0.6, 1])})` }}>
        <div style={{ padding: 3, background: `linear-gradient(90deg, ${C.pink}, ${C.lime})`, boxShadow: `0 0 ${50 + Math.sin(f / 9) * 18}px ${C.pink}99` }}>
          <div style={{ padding: '26px 48px', background: C.bg, fontFamily: F.big, fontWeight: 900, fontSize: 66, letterSpacing: 4, color: C.white, whiteSpace: 'nowrap' }}>FOLLOW FOR THE <span style={{ color: C.lime }}>BEST PARTIES</span></div>
        </div>
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 1530, display: 'flex', justifyContent: 'center', opacity: pCta, transform: `translateY(${interpolate(pCta, [0, 1], [40, 0])}px)` }}>
        <div style={{ background: C.lime, color: C.bg, fontFamily: F.big, fontWeight: 900, fontSize: 64, letterSpacing: 3, padding: '8px 50px', boxShadow: `12px 12px 0 ${C.pink}` }}>NEW YEAR · 31 DEC</div>
      </div>
    </AbsoluteFill>
  );
};

/* ---------------- master ---------------- */
export const Reel = () => {
  const f = useCurrentFrame();
  // seamless loop flash: frame 0 == frame 900 (opaque portal-light), so the cut is invisible
  const flash = f < 26 ? interpolate(f, [0, 26], [1, 0], { ...clamp, easing: Easing.out(Easing.cubic) })
    : f >= 872 ? interpolate(f, [872, 892], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) }) : 0;
  return (
    <AbsoluteFill style={{ background: C.bg }}>
      <Background f={f} />
      <Embers f={f} />
      <CameraMotionBlur samples={5} shutterAngle={200}>
        <AbsoluteFill>
          {f < 112 && <Hook f={f} />}
          {f >= 108 && f < 316 && <Cards f={f} />}
          {f >= 312 && f < 690 && <Phone f={f} />}
          {f >= 660 && <Hero f={f} />}
        </AbsoluteFill>
      </CameraMotionBlur>
      <AbsoluteFill style={{ opacity: flash, background: `radial-gradient(circle at 50% 50%, #fff 0%, ${C.pink} 24%, ${C.violet} 58%, #1b0a3a 100%)` }} />
      <Grain f={f} />
    </AbsoluteFill>
  );
};
