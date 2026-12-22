import * as THREE from 'three';
import {Reflector} from 'three/examples/jsm/objects/Reflector.js';
import type {Font} from 'three/examples/jsm/loaders/FontLoader.js';
import {T, BEAT, clamp, prog, lerp, expoOut, cubicIn, cubicOut, inOut, spring, hit, rnd} from './time';
import {photoMat, skyMat, lakeShader, RINGS} from './mats';
import {slab, word, archWall, carved, envScene, MARIGOLD, type Msg} from './build';

export type Assets = {font: Font; tex: Record<string, THREE.Texture>; clips: Record<string, THREE.Texture[]>};
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const NIGHT = '#14244a', IVORY = '#fbf1de';

const CHAT: (Msg & {at: number; rot: number})[] = [
  {at: 0, who: 'Rohit', whoCol: '#ff8f6b', text: 'Goa plan\ncancelled.', time: '11:42 pm', side: 'l', size: 0.62, bg: NIGHT, fg: IVORY, rot: -0.018},
  {at: 15, who: 'Aman', whoCol: '#6fd3c0', text: 'boss ne leave nahi di', time: '11:42 pm', side: 'l', size: 0.27, bg: NIGHT, fg: IVORY, rot: 0.02},
  {at: 30, who: 'Simran', whoCol: '#f3a6d2', text: 'budget nahi hai yaar', time: '11:43 pm', side: 'l', size: 0.27, bg: NIGHT, fg: IVORY, rot: -0.014},
  {at: 45, who: 'Kabir', whoCol: '#9db7ff', text: 'next year pakka', time: '11:43 pm', side: 'l', size: 0.31, bg: NIGHT, fg: IVORY, rot: 0.024},
  {at: 60, text: 'Rohit left the group', side: 'c', size: 0.19, bg: '#24386b', fg: '#c9d2e6', rot: -0.01},
  {at: 75, text: 'good.', time: '11:44 pm', side: 'r', size: 0.78, bg: MARIGOLD, fg: '#1c0f02', rot: -0.03},
];
const BACK: (Msg & {at: number; rot: number})[] = [
  {at: 480, text: 'You named the group “Party Udaipur”', side: 'c', size: 0.17, bg: '#24386b', fg: '#dfe6f6', rot: 0.008},
  {at: 487, text: 'Udaipur\nchalein?', time: '12:01 am', side: 'r', size: 0.5, bg: MARIGOLD, fg: '#1c0f02', rot: -0.02},
  {at: 502, who: 'Aman', whoCol: '#6fd3c0', text: 'boss ne leave de di', time: '12:01 am', side: 'l', size: 0.28, bg: NIGHT, fg: IVORY, rot: 0.018},
  {at: 517, text: 'Rohit joined using invite link', side: 'c', size: 0.19, bg: '#24386b', fg: '#dfe6f6', rot: 0.01},
];
const GAP = 0.13;

export class World {
  root = new THREE.Group();
  night = new THREE.Group(); day = new THREE.Group(); air = new THREE.Group(); arches = new THREE.Group();
  chat = new THREE.Group(); back = new THREE.Group(); digits = new THREE.Group();
  sky = skyMat(); palace; fwPlane; landM; boat; lake: any; daySky = skyMat();
  slabs: THREE.Group[]; slabs2: THREE.Group[]; drops: THREE.InstancedMesh; bubbles: THREE.InstancedMesh;
  italy; spain; udaipur; guess; guess2; waitTxt; sendTxt; airM: THREE.ShaderMaterial[] = []; airGlow = 0;
  portals: {g: THREE.Group; vid: THREE.Mesh; frames: THREE.Texture[]; txt: THREE.Mesh; at: number; lamp: THREE.PointLight}[] = [];
  flaps: {g: THREE.Group; faces: THREE.Mesh[]}[] = []; fire: THREE.Points; key; warm; rim; amb; flashL; veil: THREE.Mesh;
  gold: THREE.MeshPhysicalMaterial;

  constructor(a: Assets, gl: THREE.WebGLRenderer, public scene: THREE.Scene) {
    const pm = new THREE.PMREMGenerator(gl); scene.environment = pm.fromScene(envScene(), 0.02).texture;
    const plane = (w: number, h: number, m: THREE.Material) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
    // ---------- lights
    this.key = new THREE.DirectionalLight('#dfe7ff', 1.6); this.key.position.set(-3, 9, 9);
    this.warm = new THREE.DirectionalLight('#ff9a3d', 2.2); this.warm.position.set(5, 1, -6);
    this.rim = new THREE.DirectionalLight('#ffb95e', 1.4); this.rim.position.set(-7, 3, -4);
    this.amb = new THREE.HemisphereLight('#6f86c9', '#3a1c0a', 0.6);
    this.flashL = new THREE.DirectionalLight('#ffd9a0', 0); this.flashL.position.set(0, 12, -3);
    this.root.add(this.key, this.warm, this.rim, this.amb, this.flashL);

    // ---------- night lake world (chat, midnight, ending all live here)
    const sk = plane(110, 80, this.sky); sk.position.set(0, 34, -95); sk.renderOrder = -10;
    this.fwPlane = plane(46, 25.9, new THREE.MeshBasicMaterial({map: a.clips.fw[0], blending: THREE.AdditiveBlending, transparent: true, depthWrite: false}));
    this.fwPlane.position.set(1, 20, -88); this.fwPlane.renderOrder = -9;
    const pw = 66, ph = (pw * 716) / 3840;
    this.palace = photoMat(a.tex.night, {map2: a.tex.night_bokeh, pad2: 0});
    const pal = plane(pw, ph, this.palace); pal.position.set(8.5, ph / 2 - 0.12, -60); pal.renderOrder = -5;
    // the bokeh map carries 60px of headroom above the photo
    const bk = plane(pw, (ph * 418) / 358, photoMat(a.tex.night_bokeh)); bk.position.set(8.5, (ph * 418) / 358 / 2 - 0.12, -60.1); bk.renderOrder = -4; bk.name = 'bokeh';
    this.night.add(sk, this.fwPlane, pal, bk);

    const L = lakeShader();
    this.lake = new Reflector(new THREE.PlaneGeometry(240, 140), {shader: L as any, textureWidth: 540, textureHeight: 960, clipBias: 0.002, multisample: 0} as any);
    this.lake.rotation.x = -Math.PI / 2; this.lake.position.z = -52; this.lake.renderOrder = -3;
    this.root.add(this.lake);

    // ---------- fireworks: every spark is a function of time, so any frame renders alone
    this.fire = this.makeFire(); this.night.add(this.fire);

    // ---------- chat slabs
    this.slabs = CHAT.map(slab); this.slabs.forEach((s) => this.chat.add(s));
    this.slabs2 = BACK.map(slab); this.slabs2.forEach((s) => this.back.add(s));
    // give the glaze its own map: envMapIntensity is ignored for scene.environment
    [...this.slabs, ...this.slabs2].forEach((g) => {((g.children[0] as THREE.Mesh).material as THREE.MeshPhysicalMaterial).envMap = scene.environment;});
    const dm = new THREE.MeshPhysicalMaterial({color: '#ffffff', metalness: 1, roughness: 0.06, envMapIntensity: 1.5});
    this.drops = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), dm, 900); this.drops.frustumCulled = false;
    const bm = new THREE.MeshPhysicalMaterial({color: '#bfe6ff', metalness: 0.9, roughness: 0.05, envMapIntensity: 1.6});
    this.bubbles = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 10), bm, 160); this.bubbles.frustumCulled = false;
    this.night.add(this.chat, this.back, this.drops);

    // ---------- type materials
    this.gold = new THREE.MeshPhysicalMaterial({color: '#ffb347', metalness: 1, roughness: 0.2, clearcoat: 0.6, envMapIntensity: 2.6, emissive: '#7a3300', emissiveIntensity: 0.55});
    const ivory = new THREE.MeshPhysicalMaterial({color: '#fff4df', roughness: 0.5, emissive: '#ffe9c8', emissiveIntensity: 0.32, envMapIntensity: 0.6});
    const side = new THREE.MeshPhysicalMaterial({color: '#8c4a16', roughness: 0.5, envMapIntensity: 0.6});
    const mg = new THREE.MeshPhysicalMaterial({color: MARIGOLD, roughness: 0.4, emissive: '#ff8a00', emissiveIntensity: 0.55, envMapIntensity: 0.7});
    const flat = new THREE.MeshBasicMaterial({color: new THREE.Color('#fff3df').multiplyScalar(1.3)});

    // ---------- day: Lake Palace
    this.landM = photoMat(a.tex.day_land, {crop: [0, 1 - 751 / 1277, 1, 1]});
    const lw = 50, lh = (lw * 751) / 1920; const land = plane(lw, lh, this.landM); land.position.set(8.2, lh / 2 - 0.05, -60); land.renderOrder = -5;
    const dsk = plane(110, 80, this.daySky); dsk.position.set(0, 34, -95); dsk.renderOrder = -10;
    const bh = 442, cut = 268; const bw = 6.4; this.boat = plane(bw, (bw * cut) / 685, photoMat(a.tex.day_boat, {crop: [0, 1 - cut / bh, 1, 1]}));
    this.boat.renderOrder = 2;
    this.italy = word(a.font, 'Italy?', 9.6, 1.4, [ivory, side], 0.12); this.day.add(dsk, land, this.boat, this.italy);

    // ---------- dusk aerial, four planes deep
    const A = (n: string, z: number, tr = true) => {
      const base = 1280 / 1920, dist = -z, hh = 2 * dist * Math.tan((36 * Math.PI) / 360) * 1.06, m = photoMat(a.tex[n], {transparent: tr});
      const p = plane(hh / base, hh, m); p.position.set((0.5 - 0.452) * (hh / base), 0, z); this.air.add(p); this.airM.push(m); return p;
    };
    A('air_bg', -100, false).renderOrder = 0; A('air_fg', -78).renderOrder = 3; A('air_tree', -64).renderOrder = 4;
    this.spain = word(a.font, 'Spain?', 8.6, 1.6, [ivory, side], 0.12); this.udaipur = word(a.font, 'Udaipur', 6.9, 2.2, [mg, side], 0.12);
    [this.spain, this.udaipur].forEach((w) => {w.renderOrder = 2; this.air.add(w);});

    // ---------- small lines
    this.guess = word(a.font, 'Guess the city.', 0.4, 0.02, flat, 0.002);
    this.guess2 = this.guess.clone(); this.waitTxt = word(a.font, 'Wait for midnight.', 0.4, 0.02, flat, 0.002);
    this.sendTxt = new THREE.Group(); const l1 = word(a.font, 'Send this to', 0.42, 0.02, flat, 0.002), l2 = word(a.font, 'your Goa group.', 0.42, 0.02, flat, 0.002); l1.position.y = 0.52; this.sendTxt.add(l1, l2);
    this.root.add(this.guess, this.waitTxt, this.sendTxt);

    // ---------- arches
    const bump = carved();
    const stone = new THREE.MeshPhysicalMaterial({color: '#e2b99a', roughness: 0.62, bumpMap: bump, bumpScale: 5, envMapIntensity: 0.35});
    const trim = new THREE.MeshPhysicalMaterial({color: '#ffb24a', metalness: 1, roughness: 0.32, envMapIntensity: 1.1});
    ([['6 pm', 'roof', T.six], ['9 pm', 'drink', T.nine], ['11 pm', 'dj', T.eleven]] as const).forEach(([txt, clip, at], i) => {
      const g = new THREE.Group(); const frames = a.clips[clip];
      const st = stone.clone(); st.color.set(['#e9bd9a', '#d99a86', '#b9a6d6'][i]);
      g.add(archWall(st, trim));
      const vid = plane(5.0, 8.89, photoMat(frames[0], {transparent: false})); vid.position.set(0, 0.12, -3); g.add(vid);
      const tx = word(a.font, txt, 1.12, 0.24, [ivory, side], 0.02); tx.position.set(0, -2, -2); g.add(tx);
      const lamp = new THREE.PointLight(['#ffb066', '#ff7d3a', '#7f8bff'][i], 90, 30, 1.6); lamp.position.set(0, 1.5, 2.6); g.add(lamp);
      this.arches.add(g); this.portals.push({g, vid, frames, txt: tx, at, lamp});
    });

    // ---------- the clock: split-flap digits standing in the lake
    const rows = ['11:59', '12:00', '2027']; const step = 0.86;
    for (let i = 0; i < 5; i++) {
      const g = new THREE.Group(); const x = [-1.62, -0.76, 0, 0.76, 1.62][i]; g.position.x = x; const faces: THREE.Mesh[] = [];
      rows.forEach((r, k) => {
        const chars = k === 2 ? ['2', '0', '', '2', '7'] : r.split(''); const ch = chars[i]; if (!ch) {faces.push(new THREE.Mesh()); return;}
        const m = word(a.font, ch, 1.32, 0.26, [this.gold, this.gold], 0.03); faces.push(m); g.add(m);
      });
      this.flaps.push({g, faces}); this.digits.add(g);
    }
    void step; this.night.add(this.digits);

    // ---------- waterline veil in front of the lens
    this.veil = plane(2, 2, new THREE.ShaderMaterial({transparent: true, depthTest: false, depthWrite: false,
      uniforms: {lvl: {value: 0}, t: {value: 0}, tone: {value: 0}},
      vertexShader: `varying vec2 v; void main(){v=uv; gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader: `varying vec2 v; uniform float lvl,t,tone;
        float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
        float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
        void main(){ if(lvl<=0.) discard;
          float w=lvl+.018*sin(v.x*7.+t*.55)+.010*sin(v.x*17.-t*.8)+.012*(n(vec2(v.x*22.,t*.5))-.5); float d=w-v.y; if(d<-.004) discard;
          vec3 deepC=mix(vec3(.004,.02,.05),vec3(.008,.05,.08),tone), top=mix(vec3(.05,.12,.2),vec3(.07,.22,.28),tone);
          vec3 c=mix(top,deepC,smoothstep(0.,.75,d));
          float ray=n(vec2(v.x*9.+d*2.5,t*.14))*n(vec2(v.x*23.-d*3.,t*.2)); c+=top*ray*1.5*exp(-d*3.);
          c+=vec3(1.,.55,.2)*pow(n(vec2(v.x*14.+t*.1,d*9.-t*.2)),6.)*.5*(1.-tone);
          float edge=smoothstep(.016,.0,abs(d)); c+=vec3(1.,.95,.85)*edge*.9;
          float a=smoothstep(-.004,.002,d)*mix(.86,.985,smoothstep(0.,.25,d));
          gl_FragColor=vec4(c,a);}`}));
    this.veil.frustumCulled = false; this.veil.renderOrder = 50; this.root.add(this.veil, this.bubbles);
    this.root.add(this.night, this.day, this.air, this.arches);
  }

  makeFire() {
    const B: [number, number, number, number, number, string, number][] = []; // t, x, y, power, count, colour, z
    const add = (t: number, x: number, y: number, p: number, n: number, c: string, z = -72) => B.push([t, x, y, p, n, c, z]);
    add(420, 0, 21, 11.5, 230, '#ffc46b'); add(421, -8, 15, 7, 130, '#ff6f91'); add(423, 8.5, 16, 7.5, 140, '#fff0d0');
    add(432, 5, 25, 9, 170, '#ffd98f'); add(437, -7, 24, 8.5, 160, '#fff1d8'); add(444, 1, 17, 6.5, 120, '#ff7a5c');
    add(450, -5, 21, 11, 220, '#ffc05a'); add(451, 7, 22, 10, 190, '#ff86a8'); add(459, 0, 26, 8, 150, '#ffffff');
    for (let i = 0; i < 9; i++) add(466 + i * 11, (rnd(i) - 0.5) * 19, 17 + rnd(i + 40) * 9, 6.5 + rnd(i + 9) * 4, 140, ['#ffc46b', '#fff0d0', '#ff7f8f'][i % 3]);
    const pos: number[] = [], vel: number[] = [], inf: number[] = [], col: number[] = []; const TR = 13; let id = 0; const c = new THREE.Color();
    for (const [t, x, y, p, n, cs, z] of B) for (let i = 0; i < n; i++) {
      id++; const u = rnd(id) * 2 - 1, ph = rnd(id + 0.37) * 6.283, s = Math.sqrt(1 - u * u), sp = p * (0.86 + 0.2 * rnd(id + 0.71)); c.set(cs);
      const life = 34 + rnd(id + 0.13) * 22;
      for (let k = 0; k < TR; k++) {pos.push(x, y, z); vel.push(Math.cos(ph) * s * sp, u * sp, Math.sin(ph) * s * sp); inf.push(t, k / TR, life, rnd(id + 0.9)); col.push(c.r, c.g, c.b);}
    }
    // three shells climbing in the last beat before midnight
    [[0, 21], [-8, 15], [8.5, 16]].forEach(([x, y], r) => {for (let k = 0; k < 60; k++) {pos.push(x, y, -72); vel.push(0, 0, 0); inf.push(420 + r, k / 60, -1, rnd(k + r * 77)); col.push(1, 0.75, 0.4);}});
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('vel', new THREE.Float32BufferAttribute(vel, 3));
    g.setAttribute('inf', new THREE.Float32BufferAttribute(inf, 4)); g.setAttribute('col', new THREE.Float32BufferAttribute(col, 3));
    const m = new THREE.ShaderMaterial({transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: {t: {value: 0}, px: {value: 1}},
      vertexShader: `attribute vec3 vel,col; attribute vec4 inf; uniform float t,px; varying vec3 vC; varying float vA;
        void main(){ vec3 p=position; float a=0.,sz=1.;
          if(inf.z<0.){ float e=(t-(inf.x-14.))/14.-inf.y*.3; if(e<0.||t>inf.x+3.){gl_Position=vec4(9.);gl_PointSize=0.;return;} e=min(e,1.); float k=1.-pow(1.-e,1.8); p.y=mix(0.5,position.y,k); p.x+=sin(k*9.+inf.w)*.12+(inf.w-.5)*.25*inf.y; a=(1.-inf.y)*1.3*(.5+.5*inf.w); sz=2.4*(1.-inf.y*.6); }
          else { float age=t-inf.x-inf.y*9.*smoothstep(0.,14.,t-inf.x); if(t<inf.x||age<0.){gl_Position=vec4(9.);gl_PointSize=0.;return;}
            float s=age/30.; float d=(1.-exp(-2.9*s))/2.9*2.6; p+=vel*d; p.y-=2.6*s*s*1.6;
            float l=(t-inf.x)/inf.z; a=pow(max(0.,1.-l),1.4)*pow(1.-inf.y,1.7)*(.75+.5*sin(t*1.7+inf.w*60.)*smoothstep(.35,.8,l)); sz=(2.9-inf.y*1.9)*(1.+.8*exp(-(t-inf.x)*.4)); }
          vA=a; vC=mix(col*2.3,vec3(3.),exp(-(t-inf.x)*.28)*.5); vA*=mix(.12,1.,smoothstep(0.,7.,t-inf.x));
          vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; gl_PointSize=sz*px*78./-mv.z; }`,
      fragmentShader: `varying vec3 vC; varying float vA; void main(){float d=length(gl_PointCoord-.5); float k=smoothstep(.5,.05,d); gl_FragColor=vec4(vC*vA*k,1.);}`});
    const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = -7; return p;
  }

  /** newest message slams in from the lens; everything above it is shoved up, on a spring */
  stack(t: number, defs: {at: number; rot: number}[], S: THREE.Group[], baseY: number, fall?: number) {
    S.forEach((s, i) => {
      const d = defs[i], {w, h, side} = s.userData; s.visible = t >= d.at; if (!s.visible) return;
      let y = baseY + h / 2; for (let j = i + 1; j < S.length; j++) y += (S[j].userData.h + GAP) * spring(t - defs[j].at + 1, 0.42, 0.24);
      const k = expoOut((t - d.at + 1.4) / 9), first = i === 0 && d.at === 0;
      const x = side === 'l' ? -1.78 + w / 2 : side === 'r' ? 1.78 - w / 2 : 0;
      let z = lerp(first ? 3.4 : 5.6, 0, k), rx = lerp(first ? 0.22 : 0.75, 0, k), ry = lerp((side === 'r' ? -1 : 1) * 0.3, 0, k), rz = d.rot * spring(t - d.at, 0.5, 0.16);
      for (let j = i + 1; j < S.length; j++) {const q = t - defs[j].at; if (q > 0) {const e = Math.exp(-q * 0.2) * Math.sin(q * 0.75) / (j - i); z -= e * 0.22; rx += e * 0.05;}}
      s.position.set(x, y, z);
      if (fall !== undefined && t > fall) {
        const f = (t - fall - (S.length - 1 - i) * 1.1 + 3) / 30;
        if (f > 0) {const r = rnd(i + 3) - 0.5; s.position.y = y + 2.0 * f - 0.5 * 34 * f * f; s.position.z += f * (0.8 + rnd(i) * 1.6); s.position.x += r * f * 2.4; rx += f * (3.2 + r * 5); rz += r * f * 6; ry += r * f * 3;}
      }
      s.rotation.set(rx, ry, rz);
    });
  }

  update(t: number, cam: THREE.PerspectiveCamera, dpr: number) {
    const L = this.lake.material.uniforms, sk = this.sky.uniforms, P = this.palace.uniforms; const set = (o: THREE.Object3D, v: boolean) => {o.visible = v;};
    const isChat = t < T.italy, isDay = t >= T.italy && t < T.spain, isAir = t >= T.spain && t < T.six, isArch = t >= T.six && t < T.wait, isMid = t >= T.wait;
    set(this.night, isChat || isMid); set(this.day, isDay); set(this.air, isAir); set(this.arches, isArch); set(this.lake, isChat || isDay || isMid);
    set(this.guess, isDay || (isAir && t < T.udaipur)); set(this.waitTxt, isMid && t < T.midnight - 3); set(this.sendTxt, t >= 505); set(this.bubbles, false); set(this.veil, false);
    set(this.chat, isChat); set(this.back, t >= T.back); set(this.digits, isMid && t < T.back + 12); set(this.drops, isChat && t > T.drop);
    const bk = this.night.getObjectByName('bokeh') as THREE.Mesh<any, THREE.ShaderMaterial>;
    L.t.value = t; sk.t.value = t; (this.fire.material as THREE.ShaderMaterial).uniforms.t.value = t; (this.fire.material as THREE.ShaderMaterial).uniforms.px.value = dpr;
    set(this.fire, isMid); set(this.fwPlane, t >= T.midnight);
    for (let i = 0; i < RINGS; i++) L.rings.value[i].w = 0;
    this.key.intensity = 4; this.warm.intensity = 2.2; this.rim.intensity = 1.4; this.amb.intensity = 0.6; this.flashL.intensity = 0;
    cam.fov = 40; cam.up.set(0, 1, 0); let px = 0, py = 2.4, pz = 10, lx = 0, ly = 2.4, lz = 0, roll = 0;

    if (isChat) {
      this.stack(t, CHAT, this.slabs, 1.05, T.drop);
      // camera: tiny drift, a knock on every arrival, then it follows them down
      const k = CHAT.reduce((s, m) => s + (t > m.at ? Math.exp(-(t - m.at) * 0.3) * Math.sin((t - m.at) * 1.25) : 0), 0);
      const big = hit(t, T.good, 0.16) * Math.sin((t - T.good) * 1.3);
      py = 2.45 + k * 0.03 + big * 0.07; ly = 2.75 + k * 0.05 + big * 0.12; pz = 10.1 - t * 0.006 + k * 0.05; px = Math.sin(t * 0.03) * 0.16; roll = k * 0.004 + big * 0.012;
      const hold = prog(t, T.good + 8, T.drop); pz -= hold * 0.25;
      const f = prog(t, T.drop + 4, T.dunk + 5); py = lerp(py, 0.16, cubicIn(f)); ly = lerp(ly, -0.1, inOut(f)); pz = lerp(pz, 8.2, inOut(f)); roll += Math.sin(f * 3.14) * 0.05;
      P.gain.value = 0; (bk.material.uniforms).gain.value = 0.62 + 0.25 * hit(t, T.good, 0.12); bk.material.uniforms.sat.value = 0.8; bk.material.uniforms.tint.value.set('#ffc48a'); bk.material.uniforms.con.value = 1.25; bk.visible = true; bk.material.uniforms.lift.value = 0.9;
      sk.top.value.set('#04060f'); sk.mid.value.set('#101c40'); sk.low.value.set('#4b2c30'); sk.star.value = 0; sk.cloud.value = 0.5; sk.flash.value.setRGB(0, 0, 0);
      L.deep.value.set('#02050c'); L.amp.value = 0.75; L.streak.value = 1.3; L.refl.value = 1;
      this.splash(t, L);
      const lvl = prog(t, T.dunk, T.italy - 1); if (lvl > 0) {set(this.veil, true); this.setVeil(lerp(0.0, 1.25, cubicOut(lvl)), t, 0.15); this.bub(t, cam, lvl);}
    }
    if (isDay) {
      const q = t - T.italy; py = lerp(1.0, 2.1, cubicOut(prog(q, 0, 30))); ly = py + lerp(1.5, 0.9, cubicOut(prog(q, 0, 30))); pz = 10 - q * 0.02; px = lerp(-0.8, 0.5, q / 45); lx = px * 0.4;
      const S = this.daySky.uniforms; S.top.value.set('#1f4a86'); S.mid.value.set('#c06f62'); S.low.value.set('#ffab5c'); S.star.value = 0; S.cloud.value = 0.35; S.t.value = t;
      const U = this.landM.uniforms; U.tint.value.set('#ffd9b0'); U.gain.value = 0.92; U.con.value = 1.3; U.lift.value = 0.25; U.sat.value = 1.25;
      const b = (this.boat.material as THREE.ShaderMaterial).uniforms; b.con.value = 1.25; b.tint.value.set('#ffe2c4'); b.lift.value = 0.2; b.sat.value = 1.15;
      this.boat.position.set(-3.6 + q * 0.098, 1.2 + Math.sin(t * 0.16) * 0.025, -5); this.boat.rotation.z = Math.sin(t * 0.13) * 0.008;
      L.deep.value.set('#0d2b3a'); L.amp.value = 0.8; L.streak.value = 0.7; L.refl.value = 0.95;
      const up = spring(q + 2, 0.24, 0.17), out = cubicIn(prog(t, T.spain - 9, T.spain)); this.italy.position.set(0.3, lerp(-9, 6.3, up) - out * 11, -66); this.italy.rotation.set(0, 0.05, -out * 0.55);
      this.key.intensity = 2.4; this.key.color.set('#fff0dd'); this.amb.intensity = 1.2;
      const v = 1.12 * (1 - expoOut(prog(q, -1, 12))) - 0.02; if (v > 0) {set(this.veil, true); this.setVeil(v, t, 1);}
    } else this.key.color.set('#dfe7ff');
    if (isAir) {
      cam.fov = 36; const q = t - T.spain, r = t - T.udaipur; const pu = expoOut(prog(r, 0, 26));
      px = lerp(-3.2, 1.2, prog(t, T.spain, T.six)); py = lerp(-2.2, 1.0, prog(t, T.spain, T.six)); pz = -lerp(0, 5, prog(q, 0, 45)) - 5 * pu - (r > 0 ? r * 0.045 : 0) - cubicIn(prog(t, T.six - 7, T.six)) * 18; lx = px * 0.35; ly = py * 0.35 + 0.6 * pu; lz = -100;
      const kick = r > 0 ? Math.exp(-r * 0.2) * Math.sin(r * 1.2) : 0; ly += kick * 0.9; roll = kick * 0.012;
      const g = r > 0 ? 0.55 + 0.6 * Math.exp(-r * 0.09) : 0; this.airM.forEach((m, i) => {const u = m.uniforms; u.gain.value = (i === 0 ? 0.92 - (r > 0 ? 0.3 * pu : 0) : 1.12); u.con.value = 1.12; u.sat.value = 1.2; u.lift.value = 1.3; u.glow.value.setRGB(1, 0.5, 0.12).multiplyScalar(g * (i === 0 ? 0.10 : 0.24));});
      const up = spring(q + 4, 0.3, 0.18), out = cubicIn(prog(t, T.udaipur - 12, T.udaipur - 3)); this.spain.visible = t < T.udaipur; this.spain.position.set(0.6, lerp(-12, 7.6, up) - out * 16, -86); this.spain.rotation.set(0, 0, out * 0.5);
      const u2 = spring(r + 5, 0.34, 0.2); this.udaipur.visible = r >= -5; this.udaipur.position.set(0.4, lerp(-10, 8.0, u2), -86); this.udaipur.scale.setScalar(lerp(1.25, 0.9, clamp(u2)));
      this.key.intensity = 2.0; this.amb.intensity = 1.0; this.warm.intensity = 3;
    }
    if (isArch) {
      this.portals.forEach((p) => {const q = t - p.at; p.g.visible = q >= 0 && q < 30; if (!p.g.visible) return;
        const u = (p.vid.material as THREE.ShaderMaterial).uniforms; u.map.value = u.map2.value = p.frames[Math.min(39, Math.floor(q + 4))]; u.gain.value = 1.45; u.con.value = 1.1; u.sat.value = 1.12; u.lift.value = 0.9;
        const k = inOut(prog(q, -9, 19)); pz = lerp(17, 7.1, k) - q * 0.012 - cubicIn(prog(q, 23, 30)) * 4.2; py = ly = lerp(-0.9, -0.15, k); lz = pz - 10; px = lerp((p.at / 30) % 2 ? 1.6 : -1.6, 0, k); lx = 0; roll = lerp((p.at / 30) % 2 ? 0.07 : -0.07, 0, k);
        const s = spring(q - 1, 0.5, 0.2); p.txt.position.y = lerp(-5, -2.3, s); p.txt.rotation.x = lerp(-0.9, 0, s);
        const beat = hit(q % 15, 0, 0.16); p.lamp.intensity = 90 + 70 * beat; u.gain.value *= 0.92 + 0.22 * beat;});
      this.key.intensity = 0.9; this.warm.intensity = 0.4; this.amb.intensity = 0.55;
    }
    if (isMid) {
      const q = t - T.wait, m = t - T.midnight, b = t - T.back; bk.visible = false; const def = expoOut(prog(b, 0, 14)); // rack focus when the chat returns
      py = lerp(1.35, 1.55, prog(q, 0, 60)); ly = lerp(1.35, 1.6, prog(q, 0, 60)); pz = lerp(11.2, 9.6, inOut(prog(q, 0, 60) * 0.5) * 2);
      const blow = expoOut(prog(m, 0, 22)); pz += blow * 1.5 - (m > 0 ? m * 0.008 : 0); ly += blow * 0.35; const kick = m > 0 ? Math.exp(-m * 0.16) * Math.sin(m * 1.25) : 0; ly += kick * 0.13; roll = kick * 0.014;
      const ky = t > T.year ? Math.exp(-(t - T.year) * 0.2) * Math.sin((t - T.year) * 1.25) : 0; ly += ky * 0.06;
      px = Math.sin(t * 0.02) * 0.3;
      const e = (a: number, d: number) => hit(t, a, d), F = clamp(e(420, 0.07) * 1.1 + e(432, 0.1) * 0.5 + e(437, 0.1) * 0.5 + e(450, 0.07) * 0.95 + e(459, 0.1) * 0.5 + (t > 466 ? 0.35 * Math.exp(-(((t - 466) % 11) * 0.12)) : 0) + (m > 0 ? 0.12 : 0), 0, 1.3);
      const dim = q < 0 ? 1 : lerp(0.75, 0.5, prog(q, 0, 50)); P.gain.value = (m < 0 ? dim : 0.84) + F * 0.2; P.sat.value = 0.95; P.con.value = 1.18; P.lift.value = 1.1; P.glow.value.setRGB(1, 0.62, 0.42).multiplyScalar(F * 0.2); P.tint.value.set('#ffe6cf');
      sk.top.value.set('#040612'); sk.mid.value.set('#0d1636'); sk.low.value.set('#3a2028'); sk.star.value = m < 0 ? 0.9 : 0.25; sk.cloud.value = 0.35; sk.flash.value.setRGB(0.55, 0.3, 0.2).multiplyScalar(F * 0.36);
      const fm = this.fwPlane.material as THREE.MeshBasicMaterial; if (m >= 0) {fm.map = this.fw(Math.min(149, Math.floor(m))); const on = prog(m, 3, 16) * (1 - def * 0.45); fm.color.setRGB(0.95, 0.62, 0.42).multiplyScalar(on * 0.75);}
      if (b >= 0) {bk.visible = true; bk.material.uniforms.op.value = def; bk.material.uniforms.gain.value = 0.6; bk.material.uniforms.con.value = 1.25; bk.material.uniforms.lift.value = 0.9; P.op.value = 1 - def;} else P.op.value = 1;
      L.deep.value.set('#02040b'); L.amp.value = 0.6; L.streak.value = 1.35; L.refl.value = 1;
      this.flashL.intensity = F * 5; this.warm.intensity = 2.6; this.key.intensity = m < 0 ? 0.9 : 1.3;
      // the clock ticks on the beat; it turns at midnight
      const tick = q < 60 ? hit(q % 15, 0, 0.35) * Math.sin((q % 15) * 1.4) : 0;
      this.flaps.forEach((f, i) => {const r1 = spring(m - i * 1.1 + 2, 0.34, 0.2), r2 = spring(t - T.year - i * 1.1 + 2, 0.34, 0.2);
        f.faces.forEach((o, k) => {const s = r1 + r2 - k; o.rotation.x = -s * Math.PI * 0.5; o.visible = Math.abs(s) < 0.9; o.position.set(0, 0, 0); const c = Math.cos(s * Math.PI * 0.5); o.scale.y = Math.max(0.02, c);});
        f.g.position.y = 0.04 + tick * 0.018; f.g.scale.setScalar(1);
        const zf = t > T.year ? spring(t - T.year + 2, 0.34, 0.2) : 0; f.g.position.x = lerp([-1.62, -0.76, 0, 0.76, 1.62][i], [-1.38, -0.46, 0, 0.46, 1.38][i], clamp(zf));});
      const sink = cubicIn(prog(t, T.back - 9, T.back + 1)); this.digits.position.set(0, -sink * 1.8, 0.6); this.digits.scale.setScalar(lerp(0.88, 0.93, spring(m + 2, 0.3, 0.16)));
      if (m > 0) {L.rings.value[0].set(0, 0.6, m * 0.16, 0.5 * Math.exp(-m * 0.05)); L.rings.value[1].set(0, 0.6, Math.max(0, m - 30) * 0.16, m > 30 ? 0.5 * Math.exp(-(m - 30) * 0.05) : 0);}
      if (b >= 0) {this.stack(t, BACK, this.slabs2, 0.42); const k = BACK.reduce((s, d) => s + (t > d.at ? Math.exp(-(t - d.at) * 0.3) * Math.sin((t - d.at) * 1.25) : 0), 0);
        const a = inOut(prog(b, 0, 16)); py = lerp(py, 2.45, a); ly = lerp(ly, 2.75, a) + k * 0.05; pz = lerp(pz, 10.1, a) + k * 0.05; roll += k * 0.004;
        const z = cubicIn(prog(t, T.end - 7, T.end)); this.slabs2.forEach((s) => {s.position.y += z * 5; s.position.z += z * 3;}); this.sendTxt.position.y += 0;}
    }
    cam.position.set(px, py, pz); cam.lookAt(lx, ly, lz); cam.rotateZ(roll); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
    L.eye.value.copy(cam.position);
    // lens-locked lines: parented by hand so they inherit nothing but the camera
    const pin = (o: THREE.Object3D, x: number, y: number, s = 1) => {const d = 9, k = Math.tan((cam.fov * Math.PI) / 360) / Math.tan((40 * Math.PI) / 360); o.position.set(x * k, y * k, -d).applyMatrix4(cam.matrixWorld); o.quaternion.copy(cam.quaternion); o.scale.setScalar(s * k); o.renderOrder = 40; o.traverse((c: any) => {if (c.material && !Array.isArray(c.material)) c.renderOrder = 40;});};
    if (this.guess.visible) pin(this.guess, 0, 2.02 + (1 - spring(t - T.italy - 3, 0.4, 0.24)) * 1.6, 1);
    if (this.waitTxt.visible) pin(this.waitTxt, 0, 1.72 + (1 - spring(t - T.wait - 3, 0.4, 0.24)) * 1.8, 0.88);
    if (this.sendTxt.visible) pin(this.sendTxt, 0, 1.95 + (1 - spring(t - 505, 0.36, 0.24)) * 2 + cubicIn(prog(t, T.end - 7, T.end)) * 3, 1);
  }
  fwFrames: THREE.Texture[] = []; fw(i: number) {return this.fwFrames[i];}
  setVeil(l: number, t: number, tone: number) {const u = (this.veil.material as THREE.ShaderMaterial).uniforms; u.lvl.value = l; u.t.value = t; u.tone.value = tone;}

  o = new THREE.Object3D();
  splash(t: number, L: any) {
    let n = 0; const O = this.o, up = V(0, 1, 0), v = V(0, 0, 0);
    // impact times solved from the same fall equation the slabs use
    const H = [0, 1, 2, 3, 4, 5].map((i) => {const s = this.slabs[i]; const y = [4.9, 3.75, 3.0, 2.3, 1.95, 1.0][i]; const f = (2 + Math.sqrt(4 + 2 * 34 * y)) / 34; return {t: T.drop + 5 - i * 1.1 - 3 + 1.1 * 0 + f * 30, x: s.position.x, z: s.position.z, w: s.userData.w};});
    H.forEach((h, i) => {
      const q = t - h.t; if (q < 0) {if (i < RINGS) L.rings.value[i].w = 0; return;}
      L.rings.value[i].set(h.x, h.z * 0.5 + 0.6, q * 0.17, 0.62 * Math.exp(-q * 0.05));
      for (let j = 0; j < 140 && n < 900; j++) {const id = i * 200 + j, a = rnd(id) * 6.283, sp = 0.6 + rnd(id + 0.3) * 2.4, vy = 3.5 + rnd(id + 0.6) * 7.5 * (1 - sp / 5), s = q / 30;
        const y = vy * s - 0.5 * 20 * s * s; if (y < 0) continue; v.set(Math.cos(a) * sp, vy - 20 * s, Math.sin(a) * sp);
        O.position.set(h.x + (rnd(id + 0.8) - 0.5) * h.w * 0.9 + v.x * s, y, h.z * 0.5 + 0.6 + v.z * s); O.quaternion.setFromUnitVectors(up, v.clone().normalize());
        const r = (0.008 + 0.034 * rnd(id + 0.5) ** 3) * (1.2 - s * 0.6); O.scale.set(r, r * (1 + v.length() * 0.22), r); O.updateMatrix(); this.drops.setMatrixAt(n++, O.matrix);}
    });
    this.drops.count = n; this.drops.instanceMatrix.needsUpdate = true;
  }
  bub(t: number, cam: THREE.PerspectiveCamera, k: number) {void t; void cam; void k;}
}
export {BEAT};
