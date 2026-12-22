import * as THREE from 'three';
import {Reflector} from 'three/examples/jsm/objects/Reflector.js';
import type {Font} from 'three/examples/jsm/loaders/FontLoader.js';
import {clamp, prog, lerp, expoOut, cubicIn, cubicOut, inOut, spring, hit, rnd} from '../time';
import {photoMat, skyMat, lakeShader, RINGS} from '../mats';
import {word, envScene, MARIGOLD} from '../build';
import BIRDS from './birds.json';

export type Assets = {font: Font; tex: Record<string, THREE.Texture>; birds: THREE.Texture[]; clips: Record<string, THREE.Texture[]>};
export const DURATION = 570;
/** 120 BPM, 15 frames a beat. Every cut below is on a beat. */
export const S = {tree: 0, off: 57, flowers: 90, wood: 120, shiva: 150, parvati: 172, gates: 195, jump: 285, drop: 330, end: 435, home: 525};
export const SHOTS: {clip: string; at: number; to: number; n: number; rate?: number; cy?: number}[] = [
  {clip: 'face', at: 195, to: 225, n: 40}, {clip: 'rider', at: 225, to: 255, n: 36}, {clip: 'horse', at: 255, to: 285, n: 36}, {clip: 'jump', at: 285, to: 330, n: 44},
  {clip: 'hats', at: 330, to: 360, n: 40}, {clip: 'pots', at: 360, to: 390, n: 38}, {clip: 'men', at: 390, to: 405, n: 24}, {clip: 'gold', at: 405, to: 435, n: 40}, {clip: 'gate', at: 435, to: 525, n: 60, rate: 0.6}];
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const CW = 6, CH = (CW * 3400) / 1080, U = CW / 1080; // painted canvas in world units
const HERO = 17; // the big blue one: it owns both lens wipes

type Bird = {g: THREE.Group; body: THREE.Mesh<any, THREE.ShaderMaterial>; wl: THREE.Group; wr: THREE.Group; mats: THREE.ShaderMaterial[]; shadow: THREE.Mesh<any, THREE.MeshBasicMaterial>; home: THREE.Vector3; rot: number; s: number};
const birdMat = (map: THREE.Texture, top: number, bot: number, bx: number, wing: boolean) => new THREE.ShaderMaterial({
  side: THREE.DoubleSide, transparent: true,
  uniforms: {map: {value: map}, fold: {value: 0}, gain: {value: 1}, cutT: {value: wing ? top : -1}, bx: {value: bx}, dim: {value: wing ? 0.86 : 1}, warm: {value: 0}},
  vertexShader: `uniform float fold,bx; varying vec2 vUv; varying float vS; void main(){vUv=uv; vec3 p=position; float x=p.x-(bx-.5); float k=smoothstep(.62,.45,uv.y); float a=fold*k; p.z+=abs(x)*sin(a); p.x=(bx-.5)+x*cos(a); vS=1.-.28*sin(a)*sign(x);
    vec4 w=modelMatrix*vec4(p,1.); gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader: `uniform sampler2D map; uniform float gain,cutT,dim,warm; varying vec2 vUv; varying float vS; void main(){vec4 c=texture2D(map,vUv); if(cutT>0.&&1.-vUv.y<cutT-.012) discard; if(c.a<.35) discard;
    vec3 k=mix(vec3(dot(c.rgb,vec3(.3,.59,.11))),c.rgb,1.22); k*=mix(vec3(1.),vec3(1.12,.97,.82),warm); gl_FragColor=vec4(k*gain*vS*dim*(gl_FrontFacing?1.:.72),smoothstep(.35,.7,c.a));}`});
const cutMat = (map: THREE.Texture) => {const m = photoMat(map); m.side = THREE.DoubleSide; return m;};

export class World {
  far!: THREE.Mesh[]; root = new THREE.Group(); treeG = new THREE.Group(); lakeG = new THREE.Group(); flowerG = new THREE.Group(); gatesG = new THREE.Group(); dancersG = new THREE.Group(); endG = new THREE.Group();
  sky = skyMat(); hills: THREE.ShaderMaterial; lake: any; tree: THREE.Mesh<any, THREE.ShaderMaterial>; birds: Bird[] = []; key; warm; amb; rim;
  flowers: {g: THREE.Group; head: THREE.Mesh<any, THREE.ShaderMaterial>; x: number; y: number; z: number; at: number; s: number; r: number}[] = [];
  shiva: THREE.Group; shivaM: THREE.ShaderMaterial; gates: {g: THREE.Group; vid: THREE.Mesh<any, THREE.ShaderMaterial>; s: (typeof SHOTS)[number]; yaw: number}[] = []; dancers: THREE.Mesh<any, THREE.ShaderMaterial>[] = [];
  lamps: THREE.Points; words: Record<string, THREE.Object3D> = {}; shade: THREE.Mesh<any, THREE.ShaderMaterial>;

  constructor(private a: Assets, gl: THREE.WebGLRenderer, public scene: THREE.Scene) {
    const pm = new THREE.PMREMGenerator(gl); scene.environment = pm.fromScene(envScene(), 0.02).texture;
    const plane = <M extends THREE.Material>(w: number, h: number, m: M, sx = 1, sy = 1) => new THREE.Mesh(new THREE.PlaneGeometry(w, h, sx, sy), m);
    this.key = new THREE.DirectionalLight('#ffe9cf', 2.4); this.key.position.set(-4, 7, 9); this.warm = new THREE.DirectionalLight('#ff9a3d', 1.8); this.warm.position.set(6, 2, -5);
    this.rim = new THREE.DirectionalLight('#ffb95e', 1.2); this.rim.position.set(-7, 3, -4); this.amb = new THREE.HemisphereLight('#8a9bd6', '#4a2a12', 0.8); this.root.add(this.key, this.warm, this.rim, this.amb);

    // ---------- the painting
    this.tree = plane(CW, CH, photoMat(a.tex.tree_empty, {transparent: false})); this.treeG.add(this.tree);
    const sh = new THREE.CanvasTexture(this.blob()); 
    BIRDS.forEach((b, i) => {
      const s = b.s * U, g = new THREE.Group(), m = birdMat(a.birds[i], b.top, b.bot, b.bx, false), w1 = birdMat(a.birds[i], b.top, b.bot, b.bx, true), w2 = w1.clone(); w2.uniforms.map.value = a.birds[i];
      const body = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 24, 6), m); body.scale.setScalar(s);
      // a wing is a second cut of the same painted leaf, hinged at the shoulder and hidden behind the body until take-off
      const wing = (mat: THREE.ShaderMaterial) => {const h = new THREE.Group(), p = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat); p.scale.setScalar(s); p.position.set(-(b.bx - 0.5) * s, (b.top + 0.03 - 0.5) * s, 0); h.position.set((b.bx - 0.5) * s, -(b.top + 0.03 - 0.5) * s, -0.012); h.add(p); g.add(h); return h;};
      const wl = wing(w1), wr = wing(w2); g.add(body);
      const home = V((b.x - 540) * U, (1700 - b.y) * U, 0.02); const shadow = plane(s * 0.42, s * 0.8, new THREE.MeshBasicMaterial({map: sh, color: '#000', transparent: true, depthWrite: false, opacity: 0})); shadow.position.copy(home); shadow.rotation.z = -b.a; shadow.renderOrder = 1; this.treeG.add(shadow);
      g.traverse((o) => {o.renderOrder = 6;}); this.root.add(g); this.birds.push({g, body, wl, wr, mats: [m, w1, w2], shadow, home, rot: -b.a, s});
    });

    // ---------- Fateh Sagar at blue hour: sky, the Monsoon Palace hill, water, floating lamps
    const sk = plane(150, 90, this.sky); sk.position.set(0, 36, -95); sk.renderOrder = -10; this.far = [sk]; const hw = 74; this.hills = photoMat(a.tex.hills); const hl = plane(hw, (hw * 809) / 2212, this.hills); hl.position.set(11, (hw * 809) / 2212 / 2 - 0.4, -64); hl.renderOrder = -5; this.lakeG.add(sk, hl); this.far.push(hl);
    this.lake = new Reflector(new THREE.PlaneGeometry(260, 140), {shader: lakeShader() as any, textureWidth: 540, textureHeight: 960, clipBias: 0.002, multisample: 0} as any); this.lake.rotation.x = -Math.PI / 2; this.lake.position.z = -52; this.lake.renderOrder = -3; this.lakeG.add(this.lake);
    this.lamps = this.makeLamps(); this.lakeG.add(this.lamps);

    // ---------- type
    const ivory = new THREE.MeshPhysicalMaterial({color: '#fff4df', roughness: 0.5, emissive: '#ffe9c8', emissiveIntensity: 0.32, envMapIntensity: 0.6}), side = new THREE.MeshPhysicalMaterial({color: '#7a2a16', roughness: 0.5, envMapIntensity: 0.6});
    const mg = new THREE.MeshPhysicalMaterial({color: MARIGOLD, roughness: 0.4, emissive: '#ff8a00', emissiveIntensity: 0.55, envMapIntensity: 0.7}), gold = new THREE.MeshPhysicalMaterial({color: '#ffb347', metalness: 1, roughness: 0.2, clearcoat: 0.6, envMapIntensity: 2.6, emissive: '#7a3300', emissiveIntensity: 0.55});
    const flat = new THREE.MeshBasicMaterial({color: new THREE.Color('#fff3df').multiplyScalar(1.08)});
    const line = (t: string, s: number) => word(a.font, t, s, 0.02, flat, 0.002), big = (t: string, s: number, m: THREE.Material[]) => word(a.font, t, s, s * 0.2, m, s * 0.016);
    const stackOf = (...l: THREE.Mesh[]) => {const g = new THREE.Group(); let y = 0; l.forEach((o, i) => {if (i) y -= o.userData.h * 1.25; o.position.y = y; g.add(o);}); return g;};
    const W = this.words; W.how = stackOf(big('How many', 0.62, [ivory, side]), big('birds?', 0.95, [mg, side])); W.again = stackOf(big('Count them', 0.5, [ivory, side]), big('again.', 0.8, [mg, side]));
    W.fl1 = line('These flowers', 0.4); W.fl2 = line('Every petal', 0.4); W.never = big('never die.', 0.78, [gold, gold]); W.wood = big('is handmade.', 0.49, [gold, gold]); W.sh = line('Half Shiva.', 0.46); W.pa = line('Half Parvati.', 0.46); W.wait = big('Wait for the jump.', 0.37, [ivory, side]);
    W.date = line('Udaipur, 21 to 30 December', 0.33); W.shil = big('Shilpgram', 1.0, [gold, gold]); W.uts = big('Utsav', 1.0, [gold, gold]);
    this.root.add(...Object.values(W)); this.shade = plane(1, 1, new THREE.ShaderMaterial({transparent: true, depthWrite: false, uniforms: {o: {value: 0}}, vertexShader: `varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, fragmentShader: `varying vec2 v; uniform float o; void main(){float d=length((v-.5)*2.); gl_FragColor=vec4(.03,.01,.0,o*smoothstep(1.,.15,d));}`})); this.root.add(this.shade);

    // ---------- flowers standing in the lake: real heads, bowled so they turn like objects
    const stem = new THREE.MeshPhysicalMaterial({color: '#4a2a18', roughness: 0.7, envMapIntensity: 0.5});
    ([[0, 0.15, 3.75, 0, 90, 2.5], [1, -1.2, 2.3, 0.7, 94, 1.9], [3, 1.3, 2.25, 0.9, 98, 1.8], [2, -1.25, 5.2, -1.6, 101, 1.8], [5, 1.45, 5.0, -1.4, 104, 1.8], [0, -2.9, 3.6, -4.5, 100, 1.9], [1, 3.1, 3.5, -5, 103, 2.0], [3, 0.5, 6.7, -5, 106, 1.9], [2, -3.9, 5.7, -8, 108, 2.0], [1, 4.4, 6.0, -9, 109, 2.1], [0, -1.8, 1.2, -5, 105, 1.4], [5, 2.3, 1.3, -4, 107, 1.4]] as number[][]).forEach(([k, x, y, z, at, s], i) => {
      const geo = new THREE.PlaneGeometry(1, 1, 20, 20), p = geo.attributes.position as THREE.BufferAttribute; for (let j = 0; j < p.count; j++) {const r = Math.hypot(p.getX(j), p.getY(j)); p.setZ(j, r * r * 0.75 - 0.08 * Math.exp(-r * r * 60) * -1);}
      const head = new THREE.Mesh(geo, cutMat(a.tex['flower' + k])); head.renderOrder = 3 + Math.round(z); const g = new THREE.Group(); const c = new THREE.QuadraticBezierCurve3(V(rnd(i) - 0.5, -y - 0.5, -0.4), V((rnd(i + 5) - 0.5) * 0.9, -y * 0.45, -0.5), V(0, 0, -0.03)); const st = new THREE.Mesh(new THREE.TubeGeometry(c, 16, 0.035, 6), stem); g.add(st, head); this.flowerG.add(g); this.flowers.push({g, head, x, y, z, at, s, r: (rnd(i + 20) - 0.5) * 1.2});
    });

    // ---------- the framed Ardhanarishvara, lit one half at a time
    const sw = 2.55, sh2 = (sw * 2000) / 960; this.shivaM = new THREE.ShaderMaterial({uniforms: {map: {value: a.tex.shiva}, L: {value: 0}, R: {value: 0}, gl: {value: -1}}, vertexShader: `varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 v; uniform sampler2D map; uniform float L,R,gl; void main(){vec3 c=texture2D(map,v).rgb; float s=smoothstep(.505,.52,v.x); float g=mix(L,R,s); float f=smoothstep(.0,.02,v.x)*smoothstep(1.,.98,v.x); c=pow(c,vec3(1.12))*g*1.02; float b=exp(-pow((v.x+v.y*.35-gl)*9.,2.)); gl_FragColor=vec4(c+b*.16*f,1.);}`});
    this.shiva = new THREE.Group(); const box = new THREE.Mesh(new THREE.BoxGeometry(sw, sh2, 0.2), new THREE.MeshPhysicalMaterial({color: '#14110f', roughness: 0.35, envMapIntensity: 0.9})), face = plane(sw, sh2, this.shivaM); face.position.z = 0.102; this.shiva.add(box, face); this.shiva.position.y = sh2 / 2 + 0.25; 

    // ---------- the festival, standing on the far edge of the lake: no frames, it melts into the sky and reflects in the water
    SHOTS.forEach((s, i) => {
      const g = new THREE.Group(), vm = photoMat(a.clips[s.clip][0]), j = i === 3, w = i === 8 ? 5.4 : 6.6, h = j ? 8.2 : w; if (j) vm.uniforms.crop.value.set(0, 0, 1, h / w); vm.uniforms.feather.value.set(i === 8 ? 0.14 : 0.05, i === 8 ? 0.3 : 0.2, 0.012);
      const vid = plane(w, h, vm); vid.position.set(0, h / 2 - 0.12, 0); vid.renderOrder = 2; g.add(vid);
      g.position.set(i * 10.5, 0, i === 8 ? -4 : i % 2 ? -2.5 : 0); const yaw = i === 8 ? 0 : (i % 2 ? -1 : 1) * 0.06; g.rotation.y = yaw; this.gatesG.add(g); this.gates.push({g, vid, s, yaw});
    });
    [1, 2].forEach((k) => {const t = a.tex['dancer' + k], im = t.image as HTMLImageElement, h = 3.75, o = plane((h * im.width) / im.height, h, photoMat(t)); o.renderOrder = 8; this.dancers.push(o); this.dancersG.add(o);});
    this.root.add(this.treeG, this.lakeG, this.flowerG, this.shiva, this.gatesG, this.dancersG);
  }

  blob() {const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d')!, g = x.createRadialGradient(64, 64, 4, 64, 64, 62); g.addColorStop(0, 'rgba(0,0,0,.9)'); g.addColorStop(0.5, 'rgba(0,0,0,.5)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return c;}
  makeLamps() {
    const n = 420, p: number[] = [], r: number[] = []; for (let i = 0; i < n; i++) {const z = 2 - Math.pow(rnd(i), 0.7) * 56; p.push(-14 + rnd(i + 0.4) * 116 - (z < -20 ? 10 : 0), 0.1, z); r.push(rnd(i + 0.8));}
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('r', new THREE.Float32BufferAttribute(r, 1));
    const m = new THREE.ShaderMaterial({transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: {t: {value: 0}, px: {value: 1}, k: {value: 1}}, vertexShader: `attribute float r; uniform float t,px,k; varying float a; void main(){vec3 p=position; p.x+=sin(t*.012+r*40.)*.3; p.y+=sin(t*.09+r*20.)*.02; vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; gl_PointSize=px*(70.+60.*r)/-mv.z; a=k*(.75+.25*sin(t*.5+r*90.))*smoothstep(1.5,5.,-mv.z);}`,
      fragmentShader: `varying float a; void main(){vec2 q=gl_PointCoord-.5; float d=length(q*vec2(1.,.85)); float c=smoothstep(.16,.02,d),h=smoothstep(.5,.0,d); gl_FragColor=vec4((vec3(1.,.8,.5)*c*3.+vec3(1.,.42,.1)*h*h*.7)*a,1.);}`});
    const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 1; return o;
  }

  q1 = new THREE.Quaternion(); q2 = new THREE.Quaternion(); m4 = new THREE.Matrix4();
  /** put a bird at p, heading along v, back towards `up`; open 0..1 unfolds the wings; ph is the flap clock */
  fly(i: number, p: THREE.Vector3, v: THREE.Vector3, up: THREE.Vector3, open: number, ph: number, k = 1, scale = 1) {
    const b = this.birds[i]; b.g.visible = true; b.g.position.copy(p); const y = v.clone().normalize(), z = up.clone().sub(y.clone().multiplyScalar(up.dot(y))).normalize(), x = y.clone().cross(z); this.q2.setFromRotationMatrix(this.m4.makeBasis(x, y, z)); this.q1.setFromAxisAngle(V(0, 0, 1), b.rot); b.g.quaternion.copy(this.q1).slerp(this.q2, k); this.wings(b, open, ph, scale);
  }
  wings(b: Bird, open: number, ph: number, scale = 1) {const f = Math.sin(ph) * open; b.g.scale.setScalar(scale); b.body.material.uniforms.fold.value = 0.25 * open; b.wl.rotation.set(0, f * 0.95 - 0.1 * open, -1.35 * open, 'YXZ'); b.wr.rotation.set(0, -f * 0.95 + 0.1 * open, 1.35 * open, 'YXZ'); b.wl.visible = b.wr.visible = open > 0.01; [b.wl, b.wr].forEach((w) => w.scale.setScalar(1 + 0.45 * open));}

  update(t: number, cam: THREE.PerspectiveCamera, dpr: number) {
    const set = (o: THREE.Object3D, v: boolean) => {o.visible = v;}, L = this.lake.material.uniforms, sk = this.sky.uniforms, W = this.words;
    const isTree = t < S.flowers || t >= S.home, isFl = t >= S.flowers && t < S.shiva, isSh = t >= S.shiva && t < S.gates, isG = t >= S.gates && t < S.end, isEnd = t >= S.end && t < S.home;
    set(this.treeG, isTree); set(this.lakeG, !isTree); set(this.flowerG, isFl); set(this.shiva, isSh); set(this.gatesG, isG || isEnd); set(this.dancersG, t >= S.drop && t < 366); Object.values(W).forEach((o) => set(o, false)); set(this.shade, false); this.birds.forEach((b) => {b.g.visible = false; b.mats.forEach((m) => {m.uniforms.gain.value = 1.05; m.uniforms.warm.value = isTree ? 0 : 1;});});
    L.t.value = t; sk.t.value = t; for (let i = 0; i < RINGS; i++) L.rings.value[i].w = 0; const lu = (this.lamps.material as THREE.ShaderMaterial).uniforms; lu.t.value = t; lu.px.value = dpr * 3;
    sk.top.value.set('#0a1230'); sk.mid.value.set('#2b3a78'); sk.low.value.set('#c9663f'); sk.star.value = 0.7; sk.cloud.value = 0.55; sk.flash.value.setRGB(0, 0, 0);
    const H = this.hills.uniforms; H.tint.value.set('#7f86c4'); H.gain.value = 0.5; H.con.value = 1.35; H.lift.value = 0; H.sat.value = 0.8; H.glow.value.setRGB(0.10, 0.045, 0.02); L.deep.value.set('#050a1a'); L.amp.value = 0.7; L.streak.value = 1.2; L.refl.value = 1;
    this.key.intensity = isG ? 1.0 : 2.4; this.warm.intensity = 1.8; this.amb.intensity = isG ? 0.5 : 0.8; cam.fov = 40; cam.up.set(0, 1, 0); let px = 0, py = 2.4, pz = 10, lx = 0, ly = 2.4, lz = 0, roll = 0;
    const kick = (at: number, d = 0.2, w = 1.25) => (t >= at ? Math.exp(-(t - at) * d) * Math.sin((t - at) * w) : 0);

    if (isTree) {
      const back = t >= S.home, u = back ? t - DURATION : t; this.tree.material.uniforms.gain.value = 1.08; this.tree.material.uniforms.lift.value = 0; this.tree.material.uniforms.con.value = 1.05; this.tree.material.uniforms.sat.value = 1.1;
      // one continuous climb across the loop point: the last second and the first two seconds are the same move
      const y = (f: number) => lerp(-4.7, 3.4, inOut(prog(f, -34, 78) * 0.94 + 0.03)); py = ly = y(u); const push = cubicIn(prog(t, 60, 90)); pz = 13.1 - 0.012 * (u + 45) - (back ? 0 : push * 5.2); lz = 0; px = Math.sin(u * 0.045) * 0.35; lx = px * 0.4; roll = Math.sin(u * 0.03) * 0.012 + (back ? 0 : push * 0.09);
      [0, 15, 30, 45].forEach((b) => {pz -= 0.10 * hit(t, b, 0.25) * (t >= b ? 1 : 0);});
      const C = V(px, py, pz);
      this.birds.forEach((b, i) => {
        const r = rnd(i + 3), r2 = rnd(i + 31), r3 = rnd(i + 57); let e: number, inn = false; // e: 0 on the canvas .. 1 gone
        if (back) {inn = true; const land = 538 + r * 25 + (i === HERO ? -6 : 0); e = 1 - prog(t, land - 24, land);} else {const t0 = i === HERO ? 64 : S.off + r * 13; e = (t - t0) / (i === HERO ? 25 : 21 + r2 * 6);}
        // on the beat they look round before they go
        const nod = !back && t < S.off ? 0.05 * hit(t, 15 * (1 + (i % 3)), 0.18) * Math.sin((t - 15 * (1 + (i % 3))) * 0.9) * (t > 15 * (1 + (i % 3)) ? 1 : 0) : 0;
        if (e <= 0) {b.g.visible = true; b.g.position.copy(b.home); b.g.quaternion.setFromAxisAngle(V(0, 0, 1), b.rot + nod); this.wings(b, 0, 0); const lift = back ? hit(t, 538 + r * 25, 0.3) : 0; b.g.position.z += lift * 0.12; b.shadow.material.opacity = 0.35 * lift; return;}
        if (e >= 1 && !(i === HERO)) {b.shadow.material.opacity = 0; return;}
        const sgn = b.home.x < 0 ? -1 : 1, P0 = b.home, P1 = b.home.clone().add(V(-sgn * 0.3, 0.9, 2.6)), P2 = V(sgn * (0.6 + r2 * 2.6), y(74) + (r3 - 0.4) * 5, 7), P3 = V(sgn * (1.6 + r2 * 2.6), y(80) + (r3 - 0.35) * 5, 14);
        if (i === HERO && !back) {P2.set(0.8, y(84) - 0.6, 5); P3.set(px + 0.05, py - 0.02, pz - 1.15);} if (back) {const g = y(-20); P2.set(sgn * (0.8 + r2 * 2.2), g + (r3 - 0.4) * 5, 7); P3.set(sgn * (1.2 + r2 * 2.6), g + (r3 - 0.4) * 6, 14); if (i === HERO) {P3.set(C.x, C.y, C.z - 1.1); P2.set(1, g, 6);}}
        const c = new THREE.CubicBezierCurve3(P0, P1, P2, P3), q = clamp(inn ? Math.pow(e, 1.5) : Math.pow(clamp(e), 1.6)); const p = c.getPoint(q), v = c.getTangent(Math.max(0.02, q)); if (inn) v.multiplyScalar(-1); const near = clamp(q * 5); v.lerp(V(0, 1, 0), inn ? 0 : 0.25);
        const up = V(0, 0.25, 1).lerp(C.clone().sub(p).normalize(), 0.75); this.fly(i, p, v, up, clamp(e * 5), t * 0.95 + r * 9, near); b.shadow.material.opacity = 0.42 * (1 - near) * clamp(e * 12); b.shadow.position.set(b.home.x + p.z * 0.12, b.home.y - p.z * 0.25, 0.012);
        if (i === HERO) {const cov = inn ? prog(t, 531, 525) : prog(t, 84, 89); if (cov > 0) {b.g.quaternion.slerp(cam.quaternion.clone().identity(), 1); this.wings(b, 1 - cov, t); b.g.scale.setScalar(1 + cov * 2.4); const bx = (BIRDS[i].bx - 0.5) * b.s * (1 + cov * 2.4); b.g.position.x -= bx * cov; b.g.position.y += ((BIRDS[i].top + BIRDS[i].bot) / 2 - 0.47) * b.s * (1 + cov * 2.4) * cov;}}
      });
      if (!back && t < 72) {const o = cubicIn(prog(t, 56, 66)); set(W.how, true); this.pin(cam, W.how, 0, 0.62 + 0.03 * kick(0, 0.2) - o * 4.6, 1, [px, py, pz, lx, ly, lz, roll]); W.how.rotateX(-o * 0.9); set(this.shade, true); this.pin(cam, this.shade, 0, 0.42, 1, [px, py, pz, lx, ly, lz, roll]); this.shade.scale.set(5.4, 3.2, 1); this.shade.material.uniforms.o.value = 0.8 * (1 - prog(t, 52, 60));}
      if (back && t >= 536) {const s = spring(t - 536, 0.4, 0.24), o = cubicIn(prog(t, 561, 569)); set(W.again, true); this.pin(cam, W.again, 0, 0.62 + (1 - s) * 3.4 - o * 4.6, 1, [px, py, pz, lx, ly, lz, roll]); set(this.shade, true); this.pin(cam, this.shade, 0, 0.42, 1, [px, py, pz, lx, ly, lz, roll]); this.shade.scale.set(5.4, 3.2, 1); this.shade.material.uniforms.o.value = 0.8 * s;}
    }
    if (isFl) {
      const q = t - S.flowers, k = q / 60; pz = lerp(8.8, 12.6, expoOut(prog(q, 0, 40))) - q * 0.01; py = lerp(1.0, 2.6, cubicOut(k)); ly = lerp(4.6, 4.75, k); px = lerp(-1.4, 1.0, k); lx = px * 0.2; roll = lerp(0.03, -0.02, k) + kick(S.wood, 0.2) * 0.012; const out = cubicIn(prog(t, S.shiva - 7, S.shiva)); lx += out * 5.5; px += out * 1.5;
      this.flowers.forEach((f, i) => {const s = spring(t - f.at + 6, 0.26, 0.17), sway = Math.sin(t * 0.07 + i) * 0.05, u = f.head.material.uniforms; f.g.position.set(f.x + sway, lerp(-1.5, f.y, s), f.z); const o = spring(t - f.at + 2, 0.3, 0.15); f.head.scale.setScalar(f.s * lerp(0.25, 1, o)); f.head.rotation.set(-0.12 + 0.1 * Math.sin(t * 0.05 + i * 2) + (1 - o) * 0.9, (rnd(i + 2) - 0.5) * 0.7 + Math.sin(t * 0.045 + i) * 0.12, f.r + (1 - o) * -2.4 + t * 0.004); u.gain.value = (f.z < -3 ? 0.62 : 0.98) + 0.25 * hit(t, S.wood, 0.12); u.con.value = 1.12; u.lift.value = 0.15; u.tint.value.set('#fff0dc'); if (i < RINGS) {const a = t - f.at + 4; L.rings.value[i].set(f.x, f.z, Math.max(0, a) * 0.13, a > 0 ? 0.45 * Math.exp(-a * 0.06) : 0);}});
      this.flock(t, S.flowers, 26, 11, (i, e, r) => V((r - 0.5) * 3 + (rnd(i + 8) - 0.5) * e * 26, 3 + e * (3 + 7 * rnd(i + 4)) + Math.sin(e * 5 + r * 6) * 0.5, 9.5 - e * 44));
      {const c = [px, py, pz, lx, ly, lz, roll], a = t < S.wood, o = a ? W.never : W.wood, n = spring(t - (a ? 101 : S.wood), 0.34, 0.26); set(o, t >= (a ? 102 : S.wood)); this.pin(cam, o, 0, lerp(0.7, 1.42, n), lerp(0.5, 1, n), c); o.rotateX((1 - n) * 1.4);}
      if (t >= 93) {const a = t < S.wood; set(a ? W.fl1 : W.fl2, true); this.pin(cam, a ? W.fl1 : W.fl2, 0, 2.3 + (1 - spring(t - (a ? 92 : S.wood - 1), 0.42, 0.25)) * 1.6, 1, [px, py, pz, lx, ly, lz, roll]);}
    }
    if (isSh) {
      const q = t - S.shiva, k = q / 45; const sw = spring(t - S.parvati + 2, 0.28, 0.2); px = lerp(-3.4, -1.5, expoOut(prog(q, 0, 18))) + sw * 3.0; py = 2.6; pz = 13.4 - q * 0.03 - cubicIn(prog(t, S.gates - 8, S.gates)) * 3; const wp = cubicIn(prog(t, S.gates - 11, S.gates - 1)); ly = 3.75; lx = px * 0.08; roll = (px < 0 ? 0.02 : -0.02) * 1; void k;
      const L0 = 0.16 + 1.0 * spring(q + 2, 0.4, 0.3), R0 = 0.16 + 1.0 * spring(t - S.parvati, 0.4, 0.3) * (t >= S.parvati ? 1 : 0); this.shivaM.uniforms.L.value = lerp(L0, 0.95, prog(t, S.parvati, S.parvati + 5)); this.shivaM.uniforms.R.value = R0; this.shivaM.uniforms.gl.value = lerp(-0.3, 1.8, prog(q, 2, 44)); L.rings.value[0].set(0, 0, q * 0.15, 0.4 * Math.exp(-q * 0.04));
      this.shiva.rotation.y = 0; this.key.intensity = 1.6; this.flock(t, 152, 40, 4, (i, e, r) => V(lerp(-7, 8, e) + r, 1.2 + r * 4 + Math.sin(e * 6 + i) * 0.7, -3.5 - r * 4));
      if (wp > 0) this.wipe(cam, 0, wp, t, [px, py, pz, lx, ly, lz, roll]);
      const a = t < S.parvati; set(a ? W.sh : W.pa, true); this.pin(cam, a ? W.sh : W.pa, 0, 2.2 + (1 - spring(t - (a ? S.shiva : S.parvati) + 1, 0.42, 0.25)) * 1.6, 1, [px, py, pz, lx, ly, lz, roll]);
    }
    if (isG || isEnd) {
      let gi = SHOTS.findIndex((s) => t >= s.at && t < s.to); const pose = (i: number, tt: number): number[] => { // camera for gate i at time tt
        const G = this.gates[i], s = SHOTS[i], q = tt - s.at, x = G.g.position.x, z = G.g.position.z, sd = i % 2 ? 1 : -1, len = s.to - s.at; if (i === 8) {const k = expoOut(prog(q, 0, 30)); return [x + lerp(-1.6, 0.3, prog(q, 0, 90)), lerp(1.2, 2.2, k), z + lerp(13.0, 15.6, k) - q * 0.012, x, lerp(3.5, 3.95, k), z, 0];}
        const k = expoOut(prog(q, -4, len)); let d = lerp(14.6, 13.2, k) - q * 0.03; if (i === 3) d = lerp(13.4, 8.6, inOut(prog(q, 0, 26))) - q * 0.012; if (i === 4) d = lerp(11, 14.2, expoOut(prog(q, 0, 16))) - q * 0.02;
        return [x + sd * lerp(1.7, 0.6, k) - Math.sin(-G.yaw) * 1.2 * 0, i === 3 ? lerp(2.4, 3.3, k) : 2.3, z + d, x, i === 3 ? lerp(3.4, 4.3, k) : 3.55, z - 0.7, sd * lerp(0.05, 0.012, k)];};
      let p = pose(gi, t); const s = SHOTS[gi]; if (gi > 0 && t < s.at + 7 && gi !== 4 && gi !== 8) {const o = pose(gi - 1, t), k = 1 - Math.pow(1 - prog(t, s.at - 4, s.at + 7), 2.6); p = p.map((v, i) => lerp(o[i], v, k));} const nx = SHOTS[gi + 1]; if (nx && t > nx.at - 4 && ![4, 8].includes(gi + 1)) {const o = pose(gi + 1, t), k = 1 - Math.pow(1 - prog(t, nx.at - 4, nx.at + 7), 2.6); p = p.map((v, i) => lerp(v, o[i], k));}
      [px, py, pz, lx, ly, lz, roll] = p;
      this.gates.forEach((G, i) => {const q = t - G.s.at; G.g.visible = Math.abs(i - gi) <= 1 && !(i === 8 && !isEnd) && !(gi === 8 && i !== 8); const u = G.vid.material.uniforms, fr = this.a.clips[G.s.clip]; u.map.value = u.map2.value = fr[clamp(Math.floor((q + 5) * (G.s.rate ?? 1)), 0, fr.length - 1)]; const b = hit(((q % 15) + 15) % 15, 0, 0.16); u.gain.value = 1.0 + (i === 3 ? 0 : 0.12 * b); u.con.value = 1.12; u.sat.value = 1.14; u.lift.value = 0.12; u.tint.value.set('#fff1e2');});
      if (t < S.gates + 8) this.wipe(cam, 0, 1 - cubicOut(prog(t, S.gates - 1, S.gates + 7)), t, p);
      if (t > S.gates + 4 && t < S.jump + 30) {const o = cubicIn(prog(t, S.jump + 20, S.jump + 30)), y = 2.05 + (1 - spring(t - S.gates - 4, 0.4, 0.3)) * 1.6 + o * 1.6; set(W.wait, true); this.pin(cam, W.wait, 0, y, 1, p); set(this.shade, true); this.pin(cam, this.shade, 0, y + 0.12, 1, p); this.shade.scale.set(4.4, 1.5, 1); this.shade.material.uniforms.o.value = 0.78 * (1 - o) * prog(t, S.gates + 4, S.gates + 9);}
      if (this.dancersG.visible) {const G = this.gates[4].g.position; this.dancers.forEach((o, i) => {const a = S.drop + i * 8 - 2, s = spring(t - a, 0.32, 0.17), b = Math.sin(((t - S.drop) / 15) * Math.PI) * 0.05, sd = i ? 1 : -1; o.position.set(G.x + sd * 1.08 + b * 2, lerp(-2.4, 1.8, s), G.z + 2.2 + i * 0.3); o.rotation.set(0, (1 - s) * sd * 0.9, b * sd * 0.8); const u = o.material.uniforms; u.gain.value = 1.0; u.con.value = 1.06; u.lift.value = 0.1; u.tint.value.set('#fff0e0'); const r = t - a; if (r > 0) L.rings.value[i].set(o.position.x, o.position.z, r * 0.15, 0.6 * Math.exp(-r * 0.05));});}
      roll += kick(S.drop, 0.17) * 0.016; ly += kick(S.drop, 0.17) * 0.12;
      if (isG) this.flock(t, 330, 105, 5, (i, e, r) => {const x = lerp(px - 5, px + 7, (e * 2.4 + r) % 1); return V(x, 5.3 + r * 0.9 + Math.sin(t * 0.09 + i * 2) * 0.3, pz - 9.4 + r * 1.2);}, 0.5);
      if (isEnd) {
        const q = t - S.end, G = this.gates[8].g.position; [W.shil, W.uts].forEach((o, i) => {const s = spring(t - S.end - i * 7 + 4, 0.32, 0.26), b = hit(((q % 15) + 15) % 15, 0, 0.18); set(o, true); o.scale.setScalar(((i ? 3.2 : 5.0) / o.userData.w) * (1 + 0.012 * b)); o.position.set(G.x, lerp(5.7, i ? 6.15 : 7.3, s), G.z + 0.5); o.rotation.set((1 - s) * 1.3, 0, 0);}); ly += kick(S.end, 0.17) * 0.14;
        {const n = spring(t - 456, 0.4, 0.28); set(W.date, t > 456); W.date.scale.setScalar(4.75 / W.date.userData.w * lerp(0.6, 1, n)); W.date.position.set(G.x, 5.3, G.z + 0.5);}
        this.flock(t, 446, 96, 6, (i, e, r) => {const an = e * 7 + r * 6.283, R = lerp(9, 3.6, cubicOut(clamp(e * 2.2))); return V(G.x + Math.cos(an) * R * 0.95, 8.1 + Math.sin(an * 0.7 + r * 9) * 1.1, G.z - 3.2 + Math.sin(an) * R * 0.5);}, 0.55);
        const c = cubicIn(prog(t, 512, 524)); if (c > 0) this.wipe(cam, HERO, c, t, [px, py, pz, lx, ly, lz, roll]);
      }
    }
    if (isG || isEnd) {this.far[0].position.x = px; this.far[1].position.x = px * 0.9 + 6;} else {this.far[0].position.x = 0; this.far[1].position.x = 11;}
    this.look(cam, [px, py, pz, lx, ly, lz, roll]); L.eye.value.copy(cam.position);
  }
  /** a painted bird flies into the lens: k 0 (out there) .. 1 (its colour fills the frame) */
  wipe(cam: THREE.PerspectiveCamera, i: number, k: number, t: number, p: number[]) {
    if (k <= 0.01) return; const b = this.birds[i], m = BIRDS[i], C = V(p[0], p[1], p[2]), dir = V(p[3], p[4], p[5]).sub(C).normalize(), z = prog(k, 0.55, 0.96), sc = 1 + 2.4 * z; this.look(cam, p);
    b.g.visible = true; b.g.position.copy(C).addScaledVector(dir, lerp(9, 1.1, k)); b.g.quaternion.copy(cam.quaternion); this.wings(b, 1 - z, t * 0.9, sc); b.g.translateX(-(m.bx - 0.5) * b.s * sc * k); b.g.translateY(((m.top + m.bot) / 2 - 0.47) * b.s * sc * k - 1.2 * (1 - k));
  }
  /** loose flock of n birds along path f(i, e, r) between t0 and t0+len */
  flock(t: number, t0: number, len: number, n: number, f: (i: number, e: number, r: number) => THREE.Vector3, sc = 0.75) {
    for (let j = 0; j < n; j++) {const i = (j * 4 + 1) % 27; if (i === HERO) continue; const r = (j + rnd(i + 11) * 0.7) / n, e = (t - t0) / len - r * 0.12; if (e < 0 || e > 1) continue; const p = f(i, e, r), q = f(i, e + 0.006, r), v = q.sub(p); if (v.lengthSq() < 1e-7) continue; if (v.length() > 2) v.set(1, 0, 0); this.fly(i, p, v, V(0, 0.45, 1), 1, t * 0.85 + r * 20, 1, sc);}
  }
  look(cam: THREE.PerspectiveCamera, p: number[]) {cam.position.set(p[0], p[1], p[2]); cam.lookAt(p[3], p[4], p[5]); cam.rotateZ(p[6]); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);}
  pin(cam: THREE.PerspectiveCamera, o: THREE.Object3D, x: number, y: number, s: number, p: number[]) {this.look(cam, p); const d = o === this.shade ? 6.35 : 6; const k = d / 9; o.position.set(x * k, y * k, -d).applyMatrix4(cam.matrixWorld); o.quaternion.copy(cam.quaternion); o.scale.setScalar(s * k); o.traverse((c: any) => {c.renderOrder = o === this.shade ? 39 : 40; if (c.material && o !== this.shade) (Array.isArray(c.material) ? c.material : [c.material]).forEach((m: any) => {void m;});});}
}
