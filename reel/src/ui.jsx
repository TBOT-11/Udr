import React from 'react';
import { spring, random } from 'remotion';
import { C, FPS } from './constants.js';

export const SPR = { mass: 0.65, damping: 13, stiffness: 240 };
export const sp = (frame, start, config = SPR) =>
  spring({ frame: frame - start, fps: FPS, config });

// segment helper: from -> to with spring starting at `start`
export const seg = (frame, start, from, to) => from + (to - from) * sp(frame, start);

// Frosted glass with a 1px specular rim (gradient border), no backdrop-filter so it survives motion blur stacking.
export const Glass = ({ children, style, radius = 44, hue = C.pink }) => (
  <div style={{ padding: 1.5, borderRadius: radius,
    background: `linear-gradient(135deg, rgba(255,255,255,.85) 0%, ${hue}99 22%, rgba(255,255,255,.06) 52%, ${C.violet}88 100%)`,
    boxShadow: `0 40px 90px rgba(0,0,0,.65), 0 0 60px ${hue}22`, ...style }}>
    <div style={{ borderRadius: radius - 1.5, height: '100%', position: 'relative', overflow: 'hidden',
      background: 'linear-gradient(160deg, rgba(40,36,60,.78) 0%, rgba(14,12,24,.9) 55%, rgba(24,18,40,.88) 100%)' }}>
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(115deg, rgba(255,255,255,.10) 0%, rgba(255,255,255,0) 38%)', pointerEvents: 'none' }} />
      {children}
    </div>
  </div>
);

export const Orb = ({ x, y, size, color, opacity = 0.5 }) => (
  <div style={{ position: 'absolute', left: x - size / 2, top: y - size / 2, width: size, height: size, borderRadius: '50%',
    background: `radial-gradient(circle, ${color} 0%, ${color}00 68%)`, opacity, mixBlendMode: 'screen' }} />
);

export const Sparkles = ({ frame, start, cx, cy, n = 28, color = C.pink, life = 50 }) => {
  const f = frame - start;
  if (f < 0 || f > life) return null;
  return (
    <>
      {Array.from({ length: n }).map((_, i) => {
        const a = random(`a${i}`) * Math.PI * 2;
        const v = 120 + random(`v${i}`) * 420;
        const t = f / life;
        const e = 1 - Math.pow(1 - t, 3);
        const s = 4 + random(`s${i}`) * 9;
        return (
          <div key={i} style={{ position: 'absolute', width: s, height: s, borderRadius: '50%',
            left: cx + Math.cos(a) * v * e - s / 2, top: cy + Math.sin(a) * v * e + 80 * t * t - s / 2,
            background: i % 3 === 0 ? C.lime : color, opacity: 1 - t, boxShadow: `0 0 14px ${color}` }} />
        );
      })}
    </>
  );
};
