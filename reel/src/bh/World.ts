import * as THREE from 'three';
import {clamp, cubicOut, expoOut, hit, inOut, lerp, prog, rnd} from '../time';
import {plateMat, yantraMat} from './mats';
import {titleMat} from './title';
// 24 fps, 80 BPM: one beat is 18 frames and every cut sits on a beat
// the story: one lamp in the dark, fire answers, the seeker trembles, she opens her eyes, fear / attachment / ego burn, he does not
export const S = {ghat: 81, yantra: 153, flare: 189, veil: 207, s1: 261, sun: 297, face: 342, open: 357, burn: 396, fear: 432, s2: 459, s3: 486, s4: 522, hands: 567, abhaya: 597, title: 651, end: 720};
export type Assets = {tex: Record<string, THREE.Texture>; asp: Record<string, number>};
type U = Record<string, {value: any}>;

export class World {
  root = new THREE.Group(); private quad = new THREE.PlaneGeometry(2, 2); private P: Record<string, THREE.Mesh> = {}; private emb!: THREE.InstancedMesh; private title: THREE.Mesh; private dim: THREE.Mesh;
  constructor(private a: Assets) {
    const {tex, asp} = a; const plate = (n: string, map: string, map2?: string) => {const mk = n === 'closed' ? 'open' : n; const m = plateMat({map: tex[map], map2: map2 ? tex[map2] : undefined, dep: tex[mk + '_d'], mask: tex[mk + '_m'], aspect: asp[n]}); this.add(n, m, 0);};
    plate('open', 'open', 'closed'); ['ghat', 'KEY', 'back', 'yogi', 'ruby', 'throne', 'hands'].forEach((n) => plate(n, n)); this.add('yantra', yantraMat(tex.yantra, tex.yglow), 0);
    this.title = new THREE.Mesh(this.quad, titleMat(tex.title)); this.title.renderOrder = 0; this.title.frustumCulled = false; this.root.add(this.title);
    this.embers();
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
    const cam = (u: U, x: number, y: number, z: number, d: number, px = 0, py = 0, roll = 0) => {const g = 1 + d * u.focus.value, hy = .5 / z * g + .006 + Math.abs(py), hx = 9 / 32 / (z * u.asp.value) * g + (.006 + Math.abs(px)) / u.asp.value; x = hx >= .5 ? .5 : clamp(x, hx, 1 - hx); y = hy >= .5 ? .5 : clamp(y, hy, 1 - hy); u.cen.value.set(x, y); u.zoom.value = z; u.dolly.value = d; u.par.value.set(px, py); u.roll.value = roll; u.t.value = sec;};
    this.title.visible = t >= S.title;
    if (t < S.ghat) { // eyes closed, one lamp finding her face in the dark
      const u = vis('open')!, k = t / S.ghat; u.focus.value = .75; cam(u, .508, lerp(.592, .60, k), lerp(1.26, 1.42, k), .10, lerp(-.012, .012, k));  u.eyes.value = 0; u.eye3.value = 0; u.iris.value = 0; u.sunC.value.set(.5, .738); u.sunGain.value = .5; u.haze.value = .8;
      u.amb.value = lerp(.50, .62, k); u.lamp.value.set(lerp(.18, .78, inOut(k)), lerp(.62, .66, k), .24, 1.15); u.expo.value = 1; dim = t < 3 ? .0 : 0; emb = [.35, (i) => [(rnd(i + 31) - .5) * 1300, -900], 260, 300]; if (t > S.ghat - 5) dim = prog(t, S.ghat - 5, S.ghat) * .9;
    } else if (t < S.yantra) {
      const u = vis('ghat')!, k = prog(t, S.ghat, S.yantra); u.focus.value = .6; cam(u, lerp(.53, .57, k), lerp(.55, .45, cubicOut(k)), lerp(1.05, 1.24, k), .16, 0, lerp(-.02, .03, k));  u.burn.value = 0; u.sway.value = 0; u.drift.value = 1; u.floorY.value = .30; u.rip.value = 1.2; u.flick.value = 1.3; u.lift.value = 1.15; u.lamp.value.set(.61, .41, .16, .8); u.amb.value = 1.0; dim = (1 - prog(t, S.ghat, S.ghat + 4)) * .8;
    } else if (t < S.veil) {
      const u = vis('yantra')!, k = prog(t, S.yantra, S.veil), e = inOut(prog(t, S.yantra, S.flare)); u.t.value = sec; u.flow.value = lerp(.10, 1.0, Math.pow(prog(t, S.yantra - 4, S.flare), .92)); u.flare.value = prog(t, S.flare, S.veil) ** 2.2 * 1.05;
      const f = prog(t, S.flare, S.veil), lx = lerp(-.42, 0, e), ly = lerp(.60, 0, e), h = lerp(.46, 1.42, e) - f * f * .62; u.eye.value.set(lx + lerp(.16, 0, e), ly - lerp(.42, .30, e) * (1 - f), h); u.look.value.set(lx, ly); u.roll.value = lerp(-.30, .0, e); u.lampP.value.set(lerp(-.9, .6, k), lerp(1.0, .7, k), .55); u.expo.value = 1; emb = [.6 * prog(t, S.yantra + 12, S.flare), () => [0, 0], 420, 700];
    } else if (t < S.s1) { // the red veil and the sun of the key artwork
      const u = vis('KEY')!, k = prog(t, S.veil, S.s1); u.focus.value = .55; cam(u, lerp(.47, .53, inOut(k)), lerp(.52, .56, k), lerp(1.12, 1.22, k), .20, lerp(-.02, .02, k));  u.sunC.value.set(.86, .90); u.sway.value = 2.6; u.haze.value = 1; u.expo.value = 1 + 2.2 * hit(t, S.veil, .28); u.sunGain.value = 1.0; u.lift.value = .3; emb = [.55, (i) => [(rnd(i + 31) - .3) * 1300, -700], 330, 500];
    } else if (t < S.sun) {
      const u = vis('yogi')!, k = prog(t, S.s1, S.sun); u.focus.value = .5; cam(u, .5, lerp(.52, .535, k), lerp(1.30, 1.17, expoOut(prog(t, S.s1, S.s1 + 14))) + k * .04, .24, lerp(-.015, .015, k));  u.sunC.value.set(.24, .30); u.burn.value = 1; u.sunGain.value = 1.35; u.sway.value = 0; u.haze.value = .8; u.beam.value = .20; u.expo.value = 1 + .9 * hit(t, S.s1, .35); u.flick.value = 1.2; emb = [.6, (i) => [-280 + (rnd(i + 31) - .5) * 260, -420], 330, 260];
    } else if (t < S.face) {
      const u = vis('back')!, k = prog(t, S.sun, S.face), e = k * k * (3 - 2 * k); u.focus.value = .35; cam(u, lerp(.5, .5, e), lerp(.5, .585, e), lerp(1.18, 1.55, e), .34, lerp(-.012, .012, k));  u.sunC.value.set(.497, .753); u.haze.value = 1; u.floorY.value = .15; u.sway.value = 1.5; u.sunGain.value = 1.2 + prog(t, S.face - 12, S.face) * .8; u.flick.value = 1.2; u.expo.value = 1 + .5 * hit(t, S.sun, .3); emb = [.5, (i) => [(rnd(i + 31) - .5) * 1100, -820], 360, 400];
    } else if (t < S.burn) { // the eyes
      const u = vis('open')!, k = prog(t, S.face, S.burn), p = hit(t, S.open, .14); u.focus.value = .75; cam(u, .508, lerp(.565, .60, k), lerp(1.16, 1.36, cubicOut(k)) + p * .02, .14, lerp(.014, -.012, k));  u.sunC.value.set(.5, .738);
      const o = (a: number, n: number) => {const x = prog(t, a, a + n); return x * x * (3 - 2 * x);}; u.eyes.value = o(S.open, 13); u.eye3.value = o(S.open + 7, 14); u.iris.value = prog(t, S.open + 6, S.open + 18) * .55 + hit(t, S.open + 12, .10) * .8 * (t > S.open + 12 ? 1 : 0); u.haze.value = 1; u.sunGain.value = 1.05 + p * .9; u.amb.value = lerp(.72, 1.06, o(S.open, 12)) + p * .14; u.lamp.value.set(.5, .6, .4, .15); emb = [.6, (i) => [(rnd(i + 31) - .5) * 1300, -900], 360, 400];
    } else if (t < S.fear) { // inside the sun
      const u = vis('back')!, k = prog(t, S.burn, S.fear); u.focus.value = .2; cam(u, lerp(.545, .52, k), lerp(.745, .755, k), lerp(1.62, 1.86, k) + .3 * (1 - expoOut(prog(t, S.burn, S.burn + 12))), .0, 0, 0, lerp(.05, -.03, k));  u.sunC.value.set(.497, .753); u.floorY.value = -1; u.burn.value = 1; u.haze.value = 2; u.sunGain.value = 1.5; u.expo.value = 1 + .9 * hit(t, S.burn, .35); emb = [.5, (i) => [(rnd(i + 31) - .5) * 1100, -900], 700, 400];
    } else if (t < S.s2) {
      const u = vis('yogi')!, k = prog(t, S.fear, S.s2); u.focus.value = .5; cam(u, .43, lerp(.655, .67, k), lerp(1.86, 1.62, expoOut(prog(t, S.fear, S.fear + 14))) + k * .04, .24, lerp(-.015, .015, k));  u.sunC.value.set(.24, .30); u.burn.value = 1; u.sunGain.value = 1.35; u.sway.value = 0; u.haze.value = .8; u.beam.value = .20; u.expo.value = 1 + .9 * hit(t, S.fear, .35); u.flick.value = 1.2; emb = [.6, (i) => [-280 + (rnd(i + 31) - .5) * 260, -420], 330, 260];
    } else if (t < S.s3) {
      const u = vis('ruby')!, k = prog(t, S.s2, S.s3); u.focus.value = .1; cam(u, .5, .50, lerp(1.10, 1.40, k) + .20 * (1 - expoOut(prog(t, S.s2, S.s2 + 12))), .75, 0, 0);  u.burn.value = 0; u.sway.value = 0; u.drift.value = 0; u.floorY.value = .455; u.rip.value = .55; u.expo.value = 1 + .9 * hit(t, S.s2, .35); u.flick.value = 1.3; emb = [0, () => [0, 0], 0, 0];
    } else if (t < S.s4) { // inside the sun
      const u = vis('back')!, k = prog(t, S.s3, S.s4); u.focus.value = .2; cam(u, lerp(.545, .52, k), lerp(.745, .755, k), lerp(2.0, 2.32, k) + .3 * (1 - expoOut(prog(t, S.s3, S.s3 + 12))), .0, 0, 0, lerp(-.05, .05, k));  u.sunC.value.set(.497, .753); u.floorY.value = -1; u.burn.value = 1; u.haze.value = 2; u.sunGain.value = 1.5; u.expo.value = 1 + .9 * hit(t, S.s3, .35); emb = [.5, (i) => [(rnd(i + 31) - .5) * 1100, -900], 700, 400];
    } else if (t < S.hands) {
      const u = vis('throne')!, k = prog(t, S.s4, S.hands); u.focus.value = .35; cam(u, .5, lerp(.50, .515, k), lerp(1.13, 1.25, k) + .16 * (1 - expoOut(prog(t, S.s4, S.s4 + 12))), .26, lerp(-.02, .02, k));  u.burn.value = 0; u.sway.value = 0; u.drift.value = 0; u.beam.value = .28; u.floorY.value = .10; u.rip.value = .5; u.expo.value = 1 + .8 * hit(t, S.s4, .35); u.flick.value = 1.4;
    } else if (t < S.title) {
      const u = vis('hands')!, k = prog(t, S.hands, S.title), e = inOut(prog(t, S.hands + 24, S.abhaya + 8)), g = Math.pow(prog(t, S.title - 20, S.title), 3); u.focus.value = .35; cam(u, lerp(lerp(.5, .43, e), .289, g), lerp(lerp(.60, .615, e), .523, g), (lerp(1.13, 1.42, e) + k * .10) * (1 + g * 3.2), .22, lerp(-.01, .01, k)); u.sunC.value.set(.495, .845); u.haze.value = 1; u.sway.value = 1.7; u.expo.value = 1 + .8 * hit(t, S.hands, .3); u.sunGain.value = 1.1;
      u.pal.value.set(.289, .523, .055, .35 + .85 * prog(t, S.abhaya - 4, S.abhaya + 14)); emb = [.45, (i) => [(rnd(i + 31) - .5) * 1200, -850], 240, 400]; dim = prog(t, S.title - 5, S.title);
    } else { vis(''); const u = (this.title.material as THREE.ShaderMaterial).uniforms as U, k = (t - S.title) * 1.25; u.t.value = sec; u.yan.value = cubicOut(clamp((k - 1) / 24)); u.on.value = inOut(clamp((k - 4) / 38)) * .5 + clamp((k - 4) / 38) * .5; u.lot.value = cubicOut(clamp((k - 30) / 18)); u.sweep.value = lerp(-.3, 1.4, clamp((k - 48) / 24)); u.zoom.value = lerp(1.06, 1.0, cubicOut(k / 90)); u.fadeOut.value = prog(t, S.end - 10, S.end - 2); emb = [.4 * (1 - prog(t, S.end - 20, S.end - 6)), (i) => [(rnd(i + 31) - .5) * 700, -120], 260, 300]; }
    this.setEmbers(sec, ...emb); (this.dim.material as THREE.ShaderMaterial).uniforms.k.value = dim; this.dim.visible = dim > 0;
  }
}
