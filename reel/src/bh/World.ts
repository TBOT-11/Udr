import * as THREE from 'three';
import {clamp, cubicOut, expoOut, hit, inOut, lerp, prog, rnd} from '../time';
import {plateMat, yantraMat} from './mats';
import {titleMat} from './title';
import {BELL, Drift, pieces, swing} from './fx';
// 24 fps, 80 BPM: one beat is 18 frames and every cut sits on a beat
export const S = {ghat: 72, yantra: 126, flare: 196, veil: 216, sun: 252, face: 288, open: 302, s1: 360, s2: 405, burnt: 426, s3: 450, s4: 504, hands: 558, abhaya: 588, title: 636, end: 720};
// One continuous flight: before a cut the camera dives into a point of the picture, after it the next picture is left the same way.
// [cut, frames in, x, y, zoom gain, frames out, x, y, zoom gain]; x and y are plate fractions, y up
const LINKS = [[0, 0, 0, 0, 0, 46, .504, .70, 1.5], [S.yantra, 16, .61, .425, 6, 0, 0, 0, 0], [S.sun, 14, .86, .87, 2.4, 18, .5, .753, 2.4], [S.face, 11, .5, .41, 3, 0, 0, 0, 0], [S.s1, 14, .504, .715, 7, 15, .37, .76, 2.4],
  [S.s2, 11, .25, .5, 3, 14, .5, .5, .5], [S.s3, 24, .5, .53, 2.6, 14, .625, .81, 2], [S.s4, 12, .625, .81, 4, 18, .5, .88, 1.6], [S.hands, 11, .5, .5, 3, 18, .5, .78, 1.7]];
const fly = (t: number, x: number, y: number, z: number): [number, number, number] => {
  for (const [c, n, ax, ay, ag, m, bx, by, bg] of LINKS) {
    if (n && t >= c - n && t < c) {const g = Math.pow((t - c + n) / n, 2.6), k = 1 - g * .97; return [ax + (x - ax) * k, ay + (y - ay) * k, z * (1 + ag * g)];}
    if (m && t >= c && t < c + m) {const g = Math.pow(1 - (t - c) / m, 3), k = 1 - g * .97; return [bx + (x - bx) * k, by + (y - by) * k, z * (1 + bg * g)];}
  }
  return [x, y, z];
};
/** how far the camera has flown, in petal space: forward on every dive in, back on every pull out */
const travel = (t: number) => LINKS.reduce((s, [c, n, , , ag, m, , , bg]) => {if (n && t > c - n) s += Math.min(1.5, .5 + ag * .22) * Math.pow(clamp((t - c + n) / n), 2.6); if (m && t > c) s -= Math.min(.9, bg * .35) * (1 - Math.pow(1 - clamp((t - c) / m), 3)); return s;}, 0) + t / 24 * .42 + 1.6 * Math.pow(prog(t, S.title - 20, S.title), 3);
/** petals, ash, light colour on them, and the part of the frame kept clear for her face */
const air = (t: number): [number, number, [number, number, number], [number, number, number]?] =>
  t < S.ghat ? [.55, 0, [1, .55, .35], [0, 60, 330]] : t < S.yantra ? [.45, 0, [.42, .46, .62]] : t < S.veil ? [0, 0, [1, 1, 1]] : t < S.sun ? [1, 0, [1.25, .85, .5]] : t < S.face ? [1, .15, [1.25, .6, .35]] : t < S.s1 ? [.7, .1, [1.1, .62, .4], [0, 40, 360]]
  : t < S.s2 ? [.3, .25 + .75 * prog(t, 380, 388), [1.05, .6, .4]] : t < S.s3 ? [.2, .3 + .7 * prog(t, S.burnt, S.burnt + 8), [1.1, .7, .4]] : t < S.s4 ? [.15, 1, [1.3, .6, .3]] : t < S.hands ? [1, .2, [1.15, .8, .55]] : t < S.title ? [.9, .1, [1.1, .65, .42], [0, 330, 330]] : [.35, .25, [.8, .4, .25]];
export type Assets = {tex: Record<string, THREE.Texture>; asp: Record<string, number>};
type U = Record<string, {value: any}>;

export class World {
  root = new THREE.Group(); private quad = new THREE.PlaneGeometry(2, 2); private P: Record<string, THREE.Mesh> = {}; private emb!: THREE.InstancedMesh; private title: THREE.Mesh; private drift = new Drift(); private bits: THREE.InstancedMesh; private dim: THREE.Mesh;
  constructor(private a: Assets) {
    const {tex, asp} = a; const plate = (n: string, map: string, map2?: string) => {const mk = n === 'closed' ? 'open' : n; const m = plateMat({map: tex[map], map2: map2 ? tex[map2] : undefined, dep: tex[mk + '_d'], mask: tex[mk + '_m'], aspect: asp[n]}); this.add(n, m, 0);};
    plate('open', 'open', 'closed'); ['ghat', 'KEY', 'back', 'yogi', 'ruby', 'throne', 'hands'].forEach((n) => plate(n, n)); this.add('yantra', yantraMat(tex.yantra, tex.yglow), 0);
    this.title = new THREE.Mesh(this.quad, titleMat(tex.title)); this.title.renderOrder = 0; this.title.frustumCulled = false; this.root.add(this.title);
    this.embers(); this.root.add(this.drift.mesh); this.bits = pieces(tex.yantra, (this.P.yantra.material as THREE.ShaderMaterial).uniforms); this.root.add(this.bits); this.P.ruby.renderOrder = 1;
    for (const n of ['KEY', 'back']) {const u = (this.P[n].material as THREE.ShaderMaterial).uniforms; u.bell.value = tex['bell_' + n]; u.bBox.value.set(...(BELL[n].box as [number, number, number, number])); u.bPiv.value.set(BELL[n].piv[0], BELL[n].piv[1]); u.bOn.value = 1;}
    this.dim = new THREE.Mesh(this.quad, new THREE.ShaderMaterial({transparent: true, depthTest: false, depthWrite: false, uniforms: {k: {value: 0}}, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform float k; void main(){gl_FragColor=vec4(0.,0.,0.,k);}'})); this.dim.renderOrder = 20; this.dim.frustumCulled = false; this.root.add(this.dim);
  }
  private add(n: string, m: THREE.ShaderMaterial, order: number) {const M = new THREE.Mesh(this.quad, m); M.frustumCulled = false; M.renderOrder = order; M.visible = false; this.P[n] = M; this.root.add(M);}
  private embers() {
    const N = 90, g = new THREE.PlaneGeometry(1, 1); g.setAttribute('k', new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4));
    const m = new THREE.ShaderMaterial({transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: `attribute vec4 k; varying vec4 vk; varying vec2 v; void main(){vk=k; v=uv-.5; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec4 vk; varying vec2 v; void main(){float r=length(v)*2.; float soft=vk.y; float core=1.-smoothstep(mix(.15,.72,soft),mix(.95,1.,soft),r); float rim=soft*smoothstep(.5,.85,r)*core*.5; vec3 c=mix(vec3(1.,.20,.03),vec3(1.,.55,.18),vk.z); gl_FragColor=vec4(c*(core+rim)*vk.x,1.);}`});
    this.emb = new THREE.InstancedMesh(g, m, N); this.emb.frustumCulled = false; this.emb.renderOrder = 4; this.root.add(this.emb);
  }
  /** embers leave a real source, curl on the updraught, cool and die; near ones are large and out of focus */
  private setEmbers(sec: number, amt: number, src: (i: number) => [number, number], up: number, spread: number) {
    const k = this.emb.geometry.getAttribute('k') as THREE.InstancedBufferAttribute, M = new THREE.Matrix4(), q = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1), n = this.emb.count, show = Math.round(n * amt); this.emb.visible = amt > 0;
    for (let i = 0; i < n; i++) {
      const life = 1.6 + rnd(i) * 2.6, ph = (sec / life + rnd(i + 50)) % 1, near = rnd(i + 9) ** 5, sc = 1 + near * 3.2; const at = (p: number): [number, number] => {const s = src(i), T = p * life; return [s[0] + (rnd(i + 3) - .5) * spread + (Math.sin(T * (1.7 + rnd(i + 5) * 2) + i) * 46 + Math.sin(T * 5.3 + i * 2.1) * 15 + (rnd(i + 7) - .5) * 190 * p) * sc, s[1] + up * T * (.6 + rnd(i + 11)) * sc];};
      const [x, y] = at(ph), [x1, y1] = at(ph + .010 / life), dx = x1 - x, dy = y1 - y, sp = Math.hypot(dx, dy) * 2.2, r = near > .25 ? 16 + 46 * near : 3 + 6 * rnd(i + 21) ** 2; q.setFromAxisAngle(Z, Math.atan2(dy, dx));
      const on = i < show ? Math.min(1, ph * 9) * (1 - ph) ** 1.4 : 0; M.compose(new THREE.Vector3(x, y, .5), q, new THREE.Vector3(r + sp, r, 1)); this.emb.setMatrixAt(i, M); k.setXYZW(i, on * (near > .25 ? .16 : 2.6 + 2 * Math.sin(sec * 17 + i * 4)), near > .25 ? 1 : 0, 1 - ph, 0);
    } this.emb.instanceMatrix.needsUpdate = true; k.needsUpdate = true;
  }
  update(t: number) {
    const sec = t / 24, vis = (n: string) => {Object.entries(this.P).forEach(([k, m]) => {m.visible = k === n;}); return n ? ((this.P[n].material as THREE.ShaderMaterial).uniforms as U) : null;}; let emb: [number, (i: number) => [number, number], number, number] = [0, () => [0, 0], 0, 0]; let dim = 0;
    let camT = t; const cam = (u: U, x: number, y: number, z: number, d: number, px = 0, py = 0, roll = 0) => {[x, y, z] = fly(camT, x, y, z); px *= 1.5; const g = 1 + d * u.focus.value, hy = .5 / z * g + .006 + Math.abs(py), hx = 9 / 32 / (z * u.asp.value) * g + (.006 + Math.abs(px)) / u.asp.value; x = hx >= .5 ? .5 : clamp(x, hx, 1 - hx); y = hy >= .5 ? .5 : clamp(y, hy, 1 - hy); u.cen.value.set(x, y); u.zoom.value = z; u.dolly.value = d; u.par.value.set(px, py); u.roll.value = roll; u.t.value = sec;};
    const inside = (T: number) => { const u = vis('back')!, k = prog(T, S.s3, S.s4); u.focus.value = .2; cam(u, lerp(.545, .52, k), lerp(.745, .755, k), lerp(2.0, 2.32, k) + .3 * (1 - expoOut(prog(T, S.s3, S.s3 + 12))), .0, 0, 0, lerp(-.05, .05, k));  u.sunC.value.set(.497, .753); u.floorY.value = -1; u.burn.value = 1; u.haze.value = 2; u.sunGain.value = 1.5; u.expo.value = 1 + .9 * (t < S.s3 ? 0 : hit(T, S.s3, .35) * .4); u.bOn.value = 0; };
    this.title.visible = t >= S.title;
    if (t < S.ghat) { // eyes closed, one lamp finding her face in the dark
      const u = vis('open')!, k = t / S.ghat; u.focus.value = .75; cam(u, .508, lerp(.592, .60, k), lerp(1.26, 1.42, k), .10, lerp(-.012, .012, k));  u.eyes.value = 0; u.eye3.value = 0; u.iris.value = 0; u.sunC.value.set(.5, .738); u.sunGain.value = .5; u.haze.value = .8;
      u.amb.value = lerp(.50, .62, k); u.lamp.value.set(lerp(.18, .78, inOut(k)), lerp(.62, .66, k), .24, 1.15); u.expo.value = 1; dim = t < 3 ? .0 : 0; emb = [.35, (i) => [(rnd(i + 31) - .5) * 1300, -900], 260, 300]; if (t > 68) dim = prog(t, 67, 72) * .9;
    } else if (t < S.yantra) {
      const u = vis('ghat')!, k = prog(t, S.ghat, S.yantra); u.focus.value = .6; cam(u, lerp(.53, .57, k), lerp(.55, .45, cubicOut(k)), lerp(1.05, 1.24, k), .16, 0, lerp(-.02, .03, k));  u.burn.value = 0; u.sway.value = 0; u.drift.value = 1; u.floorY.value = .30; u.rip.value = 1.2; u.flick.value = 1.3; u.lift.value = 1.15; u.lamp.value.set(.61, .41, .16, .8); u.amb.value = 1.0; dim = (1 - prog(t, S.ghat, S.ghat + 4)) * .8;
    } else if (t < S.veil) {
      const u = vis('yantra')!, k = prog(t, S.yantra, S.veil), e = inOut(prog(t, S.yantra, S.flare)); u.t.value = sec; u.flow.value = lerp(.10, 1.0, Math.pow(prog(t, S.yantra - 4, S.flare), .92)); u.flare.value = prog(t, S.flare, S.veil) ** 2.2 * 1.05;
      const f = prog(t, S.flare, S.veil), lx = lerp(-.42, 0, e), ly = lerp(.60, 0, e), h = lerp(.46, 1.42, e) - f * f * .62; u.eye.value.set(lx + lerp(.16, 0, e), ly - lerp(.42, .30, e) * (1 - f), h); u.look.value.set(lx, ly); u.roll.value = lerp(-.30, .0, e); u.lampP.value.set(lerp(-.9, .6, k), lerp(1.0, .7, k), .55); u.expo.value = 1; emb = [.6 * prog(t, 150, 190), () => [0, 0], 420, 700];
    } else if (t < S.sun) { // the red veil and the sun of the key artwork
      const u = vis('KEY')!, k = prog(t, S.veil, S.sun); u.bAng.value = swing((t - S.veil) / 24 + .15, .16); u.focus.value = .55; cam(u, lerp(.47, .53, inOut(k)), lerp(.52, .56, k), lerp(1.12, 1.22, k), .20, lerp(-.02, .02, k));  u.sunC.value.set(.86, .90); u.sway.value = 2.6; u.haze.value = 1; u.expo.value = 1 + 2.2 * hit(t, S.veil, .28); u.sunGain.value = 1.0; u.lift.value = .3; emb = [.55, (i) => [(rnd(i + 31) - .3) * 1300, -700], 330, 500];
    } else if (t < S.face) {
      const u = vis('back')!, k = prog(t, S.sun, S.face); u.bOn.value = 1; u.bAng.value = swing((t - S.sun) / 24 + .15, -.17); const e = k * k * (3 - 2 * k); u.focus.value = .35; cam(u, lerp(.5, .5, e), lerp(.5, .585, e), lerp(1.18, 1.55, e), .34, lerp(-.012, .012, k));  u.sunC.value.set(.497, .753); u.haze.value = 1; u.floorY.value = .15; u.sway.value = 1.5; u.sunGain.value = 1.2 + prog(t, S.face - 12, S.face) * .8; u.flick.value = 1.2; u.expo.value = 1 + .5 * hit(t, S.sun, .3); emb = [.5, (i) => [(rnd(i + 31) - .5) * 1100, -820], 360, 400];
    } else if (t < S.s1) { // the eyes
      const u = vis('open')!, k = prog(t, S.face, S.s1), p = hit(t, S.open, .14); u.focus.value = .75; cam(u, .508, lerp(.565, .60, k), lerp(1.16, 1.36, cubicOut(k)) + p * .02, .14, lerp(.014, -.012, k));  u.sunC.value.set(.5, .738);
      const o = (a: number, n: number) => {const x = prog(t, a, a + n); return x * x * (3 - 2 * x);}; u.eyes.value = o(S.open, 13); u.eye3.value = o(S.open + 7, 14); u.iris.value = prog(t, S.open + 6, S.open + 18) * .55 + hit(t, S.open + 12, .10) * .8 * (t > S.open + 12 ? 1 : 0); u.haze.value = 1; u.sunGain.value = 1.05 + p * .9; u.amb.value = lerp(.72, 1.06, o(S.open, 12)) + p * .14; u.lamp.value.set(.5, .6, .4, .15); emb = [.6, (i) => [(rnd(i + 31) - .5) * 1300, -900], 360, 400];
    } else if (t < S.s2) {
      const u = vis('yogi')!, k = prog(t, S.s1, S.s2); u.focus.value = .5; cam(u, .5, lerp(.52, .535, k), lerp(1.30, 1.17, expoOut(prog(t, S.s1, S.s1 + 14))) + k * .04, .24, lerp(-.015, .015, k));  u.sunC.value.set(.24, .30); u.burn.value = 1; u.sunGain.value = 1.35 + 1.3 * hit(t, 382, .07); u.sway.value = 0; u.haze.value = .8; u.beam.value = .20; u.expo.value = 1 + .9 * hit(t, S.s1, .35); u.flick.value = 1.2; emb = [.6, (i) => [-280 + (rnd(i + 31) - .5) * 260, -420], 330, 260];
    } else if (t < S.s3) {
      const u = vis('ruby')!, k = prog(t, S.s2, S.s3); u.focus.value = .1; cam(u, .5, .51, lerp(1.08, 1.75, k) + .20 * (1 - expoOut(prog(t, S.s2, S.s2 + 12))), .75, 0, 0);  u.burn.value = 0; u.sway.value = 0; u.drift.value = 0; u.floorY.value = .455; u.rip.value = .55; u.expo.value = 1 + .9 * hit(t, S.s2, .35); u.flick.value = 1.3; const a = prog(t, S.burnt, S.s3 - 1); u.ash.value = a > 0 ? .17 + .40 * a : 0; u.ashC.value.set(.5, .53); emb = [0, () => [0, 0], 0, 0];
      const rm = this.P.ruby.material as THREE.ShaderMaterial; rm.transparent = a > 0; if (a > 0) {camT = S.s3; inside(S.s3); this.P.ruby.visible = true; emb = [1, (i) => [(rnd(i + 31) - .5) * 1000, -500 + 900 * rnd(i + 77)], 420, 500];}
    } else if (t < S.s4) { // inside the sun
      inside(t); emb = [.5, (i) => [(rnd(i + 31) - .5) * 1100, -900], 700, 400];
    } else if (t < S.hands) {
      const u = vis('throne')!, k = prog(t, S.s4, S.hands); u.focus.value = .35; cam(u, .5, lerp(.50, .515, k), lerp(1.13, 1.25, k) + .16 * (1 - expoOut(prog(t, S.s4, S.s4 + 12))), .26, lerp(-.02, .02, k));  u.burn.value = 0; u.sway.value = 0; u.drift.value = 0; u.beam.value = .28; u.floorY.value = .10; u.rip.value = .5; u.expo.value = 1 + .8 * hit(t, S.s4, .35); u.flick.value = 1.4;
    } else if (t < S.title) {
      const u = vis('hands')!, k = prog(t, S.hands, S.title), e = .5 - .5 * Math.cos(Math.PI * prog(t, S.hands + 4, S.title - 22)), g = Math.pow(prog(t, S.title - 20, S.title), 3); u.focus.value = .35; cam(u, lerp(lerp(.5, .43, e), .289, g), lerp(lerp(.60, .615, e), .523, g), (lerp(1.13, 1.42, e) + k * .10) * (1 + g * 3.2), .22, lerp(-.01, .01, k)); u.sunC.value.set(.495, .845); u.haze.value = 1; u.sway.value = 1.7; u.expo.value = 1 + .8 * hit(t, S.hands, .3); u.sunGain.value = 1.1;
      u.pal.value.set(.289, .523, .055, .35 + .85 * prog(t, S.abhaya - 4, S.abhaya + 14)); emb = [.45, (i) => [(rnd(i + 31) - .5) * 1200, -850], 240, 400]; dim = prog(t, S.title - 5, S.title);
    } else { vis(''); const u = (this.title.material as THREE.ShaderMaterial).uniforms as U, k = t - S.title; u.t.value = sec; u.yan.value = cubicOut(clamp((k - 1) / 24)); u.on.value = inOut(clamp((k - 4) / 38)) * .5 + clamp((k - 4) / 38) * .5; u.lot.value = cubicOut(clamp((k - 30) / 18)); u.sweep.value = lerp(-.3, 1.4, clamp((k - 48) / 24)); u.zoom.value = lerp(1.06, 1.0, cubicOut(k / 90)); u.fadeOut.value = prog(t, S.end - 10, S.end - 2); emb = [.4 * (1 - prog(t, S.end - 20, S.end - 6)), (i) => [(rnd(i + 31) - .5) * 700, -120], 260, 300]; }
    this.bits.visible = t >= S.yantra && t < S.veil; const [pet, ashes, key, clear] = air(t); this.drift.set(sec, travel(t), pet, ashes, key, clear); this.setEmbers(sec, ...emb); (this.dim.material as THREE.ShaderMaterial).uniforms.k.value = dim; this.dim.visible = dim > 0;
  }
}
