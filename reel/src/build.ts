import * as THREE from 'three';
import {TextGeometry} from 'three/examples/jsm/geometries/TextGeometry.js';
import type {Font} from 'three/examples/jsm/loaders/FontLoader.js';

export const MARIGOLD = '#ffa012';
export const rr = (w: number, h: number, r: number, tail?: 'l' | 'r') => {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2, tl = tail === 'l' ? 0.07 : r, tr = tail === 'r' ? 0.07 : r;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x + w, y + h - tr); s.absarc(x + w - tr, y + h - tr, tr, 0, Math.PI / 2, false);
  s.lineTo(x + tl, y + h); s.absarc(x + tl, y + h - tl, tl, Math.PI / 2, Math.PI, false);
  s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, 1.5 * Math.PI, false);
  return s;
};
export type Msg = {who?: string; whoCol?: string; text: string; time?: string; side: 'l' | 'r' | 'c'; size: number; bg: string; fg: string};
const PX = 300; // canvas px per world unit
/** A chat message as a thick glazed slab. Width follows the words, like a real bubble. */
export const slab = (m: Msg) => {
  const g = new THREE.Group(); const sys = m.side === 'c';
  const cv = document.createElement('canvas'), c = cv.getContext('2d')!;
  const f = `${sys ? 600 : 600} ${m.size * PX}px InterR`; c.font = f;
  const lines = m.text.split('\n'); const tw = Math.max(...lines.map((l) => c.measureText(l).width)) / PX;
  const padX = sys ? 0.2 : 0.24, lh = m.size * 1.18, head = m.who ? 0.27 : 0;
  const foot = m.time ? 0.2 : 0;
  const w = Math.max(tw + padX * 2, 1.3), h = (sys ? 0.13 : 0.17) * 2 + head + lines.length * lh + foot;
  cv.width = Math.round(w * PX); cv.height = Math.round(h * PX); c.textBaseline = 'middle';
  let y = (sys ? 0.13 : 0.17);
  if (m.who) {c.font = `700 ${0.165 * PX}px InterR`; c.fillStyle = m.whoCol!; c.fillText(m.who, padX * PX, (y + 0.09) * PX); y += head;}
  c.font = f; c.fillStyle = m.fg;
  for (const l of lines) {c.fillText(l, padX * PX, (y + lh / 2) * PX); y += lh;}
  if (m.time) {c.font = `500 ${0.13 * PX}px InterR`; c.globalAlpha = 0.6; c.textAlign = 'right'; c.fillText(m.time, (w - 0.2) * PX, (y + 0.09) * PX);}
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const depth = 0.16;
  const geo = new THREE.ExtrudeGeometry(rr(w, h, Math.min(0.3, h / 2), sys ? undefined : (m.side as 'l' | 'r')), {depth, bevelEnabled: true, bevelThickness: 0.045, bevelSize: 0.045, bevelSegments: 6, curveSegments: 20});
  geo.translate(0, 0, -depth);
  const mat = new THREE.MeshPhysicalMaterial({color: m.bg, roughness: 0.34, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12, envMapIntensity: m.side === 'r' ? 0.6 : 0.3, emissive: m.bg, emissiveIntensity: m.side === 'r' ? 0.38 : 0.55});
  const body = new THREE.Mesh(geo, mat);
  const label = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({map: tex, transparent: true, depthWrite: false}));
  label.position.z = 0.05; label.renderOrder = 5;
  g.add(body, label); g.userData = {w, h, side: m.side};
  return g;
};

export const word = (font: Font, text: string, size: number, depth: number, mat: THREE.Material | THREE.Material[], bevel = 0.02) => {
  const geo = new TextGeometry(text, {font, size, depth, curveSegments: 10, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 0.6, bevelSegments: 4});
  geo.computeBoundingBox(); const b = geo.boundingBox!;
  geo.translate(-(b.max.x + b.min.x) / 2, 0, -depth / 2);
  const m = new THREE.Mesh(geo, mat); m.userData = {w: b.max.x - b.min.x, h: b.max.y};
  return m;
};

/** Rajasthani multifoil (cusped) arch outline. */
export const archPath = (w: number, spring: number, bottom: number, cusps = 7) => {
  const pts: THREE.Vector2[] = [new THREE.Vector2(-w / 2, bottom), new THREE.Vector2(w / 2, bottom), new THREE.Vector2(w / 2, spring)];
  const R = w / 2, rise = w * 0.66;
  const outer = (a: number) => new THREE.Vector2(Math.cos(a) * R, spring + Math.sin(a) * rise * (1 + 0.16 * Math.pow(Math.sin(a), 14)));
  for (let i = 0; i < cusps; i++) {
    const a = outer((i / cusps) * Math.PI), b = outer(((i + 1) / cusps) * Math.PI);
    const mid = a.clone().add(b).multiplyScalar(0.5), dir = b.clone().sub(a), len = dir.length(), nrm = new THREE.Vector2(dir.y, -dir.x).normalize();
    const peak = i === (cusps - 1) / 2;
    for (let k = 1; k <= 12; k++) {
      const u = k / 12, bul = Math.sin(u * Math.PI) * len * (peak ? 0.52 : 0.4);
      const p = a.clone().lerp(b, u).add(nrm.clone().multiplyScalar(bul));
      if (peak) p.y += Math.pow(1 - Math.abs(u - 0.5) * 2, 3) * len * 0.35;
      pts.push(p);
    }
    void mid;
  }
  return pts;
};
export const archWall = (stone: THREE.Material, trim: THREE.Material) => {
  const g = new THREE.Group();
  const layer = (W: number, H: number, w: number, z: number, d: number, mat: THREE.Material, grow = 0) => {
    const s = new THREE.Shape([new THREE.Vector2(-W, -H), new THREE.Vector2(W, -H), new THREE.Vector2(W, H), new THREE.Vector2(-W, H)]);
    s.holes.push(new THREE.Path(archPath(w, 0.9 + grow * 0.2, -4.2 - grow)));
    const geo = new THREE.ExtrudeGeometry(s, {depth: d, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 4, curveSegments: 8});
    const m = new THREE.Mesh(geo, mat); m.position.z = z; g.add(m); return m;
  };
  layer(9, 11, 5.0, -1.1, 1.1, stone, 0.5);
  layer(9, 11, 4.3, -1.7, 0.6, trim, 0.2);
  layer(9, 11, 3.7, -2.4, 0.7, stone, 0);
  return g;
};
/** Carved floral jali used as a bump map, drawn once on a canvas. */
export const carved = () => {
  const N = 512, cv = document.createElement('canvas'); cv.width = cv.height = N; const c = cv.getContext('2d')!;
  c.fillStyle = '#8a8a8a'; c.fillRect(0, 0, N, N);
  const petal = (x: number, y: number, r: number, n: number, col: string) => {c.fillStyle = col; for (let i = 0; i < n; i++) {c.save(); c.translate(x, y); c.rotate((i / n) * Math.PI * 2); c.beginPath(); c.ellipse(0, -r * 0.6, r * 0.24, r * 0.45, 0, 0, 7); c.fill(); c.restore();}};
  for (const [x, y] of [[256, 256], [0, 0], [512, 0], [0, 512], [512, 512]]) {
    c.strokeStyle = '#e8e8e8'; c.lineWidth = 12; c.beginPath(); c.arc(x, y, 172, 0, 7); c.stroke();
    c.strokeStyle = '#3c3c3c'; c.lineWidth = 6; c.beginPath(); c.arc(x, y, 156, 0, 7); c.stroke();
    petal(x, y, 140, 12, '#f2f2f2'); petal(x, y, 78, 8, '#555'); petal(x, y, 60, 8, '#fff'); c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, 14, 0, 7); c.fill();
  }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.62, 0.62); t.anisotropy = 8; return t;
};
/** Studio for reflections: warm strips and a cool sky, so glaze and gold have something real to mirror. */
export const envScene = () => {
  const s = new THREE.Scene(); s.background = new THREE.Color('#070a14');
  const card = (w: number, h: number, x: number, y: number, z: number, col: string, k: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide}));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  card(9, 2.2, 0, 9, 3, '#dfe8ff', 6); card(2, 9, -9, 2, 3, '#ffb45a', 7); card(1.2, 8, 9, 1, 4, '#ff7a3c', 5);
  card(12, 1, 0, -2, -9, '#ffb650', 5); card(5, 1, 0, 3, 10, '#8fa8ff', 2); card(16, 3.4, 0, 0.6, 11, '#ffce8a', 1.5); card(16, 1.2, 0, -3.4, 10, '#ff8a3a', 1.6);
  return s;
};
