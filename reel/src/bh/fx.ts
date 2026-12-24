import * as THREE from 'three';
import {clamp, lerp, rnd} from '../time';
import CELLS from './cells.json';

/** Hibiscus petals and burnt flakes hanging in real depth. `trav` is how far the camera has flown, so they stream past on every dive. */
export class Drift {
  mesh: THREE.InstancedMesh; private N = 190; private k: THREE.InstancedBufferAttribute; private u: Record<string, {value: any}>;
  constructor() {
    const g = new THREE.PlaneGeometry(1, 1.2, 8, 10), p = g.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {const x = p.getX(i), y = p.getY(i); p.setZ(i, .55 * x * x - .30 * y * y + .10 * Math.sin(y * 7) * x);} g.computeVertexNormals();
    this.k = new THREE.InstancedBufferAttribute(new Float32Array(this.N * 4), 4); g.setAttribute('k', this.k); this.u = {key: {value: new THREE.Vector3(1, .6, .35)}, face: {value: new THREE.Vector4(0, 0, 0, 0)}, t: {value: 0}};
    const m = new THREE.ShaderMaterial({transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, uniforms: this.u,
      vertexShader: `attribute vec4 k; varying vec4 vk; varying vec2 v; varying vec3 n; varying vec2 q; void main(){vk=k; v=uv; mat3 R=mat3(instanceMatrix); n=normalize(R*normal); vec4 w=instanceMatrix*vec4(position,1.); q=w.xy; w.z=.5; gl_Position=projectionMatrix*modelViewMatrix*w;}`,
      fragmentShader: `varying vec4 vk; varying vec2 v; varying vec3 n; varying vec2 q; uniform vec3 key; uniform vec4 face; uniform float t;
        float h(vec2 p){p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y);} float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
        void main(){ vec2 p=(v-.5)*2.; float s=vk.y*37., soft=vk.z; vec3 N=normalize(n); float a; vec3 c; float up=abs(dot(N,normalize(vec3(.35,.6,.7))));
          if(vk.w<.5){ // petal: narrow at the stem, wide ruffled lip, veins fanning out
            float y=p.y*.5+.5, w=mix(.16,.92,smoothstep(0.,.62,y))*sqrt(max(0.,1.-pow(max(0.,(y-.55)/.45),2.4))); w*=1.+.07*sin(y*21.+s)*y; float d=(w-abs(p.x))*.5; a=smoothstep(-.02-soft*.35,.03+soft*.35,d)*smoothstep(0.,.05+soft*.2,y);
            float vein=pow(.5+.5*cos(p.x/max(w,.05)*17.+vn(vec2(y*6.,s))*2.),5.)*smoothstep(0.,.3,y)*(1.-soft); c=mix(vec3(.30,.004,.012),vec3(.82,.022,.030),y*.8+.2*vn(p*5.+s)); c*=1.-.42*vein; c*=.16+.95*up; c+=vec3(.55,.03,.01)*(1.-up)*.45; c*=key; c+=vec3(1.,.55,.32)*pow(up,22.)*.20*key; }
          else { float r=length(p)+(vn(p*3.+s)-.5)*.9+(vn(p*9.+s)-.5)*.35; a=1.-smoothstep(.55-soft*.4,.62+soft*.4,r); float e=smoothstep(.30,.56,r)*(.6+.4*sin(t*9.+s)); c=vec3(.030,.024,.022)*(.4+up*1.6)*key+vec3(1.,.22,.03)*e*2.2*smoothstep(.35,.8,vn(p*4.+s+t*.6)); }
          if(face.w>0.) a*=smoothstep(.75,1.25,length((q-face.xy)/vec2(face.z,face.z*1.3)));
          gl_FragColor=vec4(c,a*vk.x); }`});
    this.mesh = new THREE.InstancedMesh(g, m, this.N); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5;
  }
  set(sec: number, trav: number, petals: number, ash: number, key: [number, number, number], face?: [number, number, number]) {
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), V = new THREE.Vector3(), Q = new THREE.Vector3(), F = 1750, NP = 80; this.u.key.value.set(...key); this.u.t.value = sec; this.u.face.value.set(face?.[0] ?? 0, face?.[1] ?? 0, face?.[2] ?? 1, face ? 1 : 0);
    const fold = (x: number, r: number) => ((x % r) + r) % r;
    for (let i = 0; i < this.N; i++) {
      const pet = i < NP, r = (n: number) => rnd(i * 7 + n), deep = 6.2, z = .28 + fold(r(1) * deep - trav * (pet ? 1 : 1.25), deep), fall = pet ? -.16 - .12 * r(2) : .22 + .35 * r(2);
      const x = (r(3) - .5) * 3 + Math.sin(sec * (.5 + r(4)) + i) * .16 + sec * (pet ? .05 : .03), wrap = 4.2, yy = fold(r(5) * wrap + fall * sec, wrap), y = yy - wrap / 2 + Math.sin(sec * (.7 + r(6)) + i * 2) * .06, X = ((x + 1.5 + 30) % 3) - 1.5;
      const show = pet ? clamp(petals * NP - i) : clamp(ash * (this.N - NP) - (i - NP)), a = show * clamp((z - .30) / .32) * clamp((deep - z) / 1.6) * clamp(yy / .3) * clamp((wrap - yy) / .3), s = (pet ? .075 + .05 * r(8) : .018 + .062 * r(8) ** 2) * F / z;
      e.set(sec * (.8 + 1.6 * r(9)) + i, sec * (.6 + 1.3 * r(10)) + i * 3, sec * (.3 + .6 * r(11)) + i * 5); q.setFromEuler(e); M.compose(V.set(X * F / z, y * F / z, 0), q, Q.set(s, s, s)); this.mesh.setMatrixAt(i, M);
      this.k.setXYZW(i, a, r(12), clamp((1.15 - z) / .9) * .9 + clamp((z - 4.2) / 4) * .4, pet ? 0 : 1);
    } this.mesh.visible = petals + ash > 0; this.mesh.instanceMatrix.needsUpdate = true; this.k.needsUpdate = true;
  }
}

/** The yantra in 1600 pieces of gold. Each piece hangs in the dark, then flies into its own place in the cut line just as the molten front gets there. */
export const pieces = (map: THREE.Texture, plate: Record<string, {value: any}>) => {
  const n = CELLS.cells.length / 3, G = CELLS.grid, g = new THREE.PlaneGeometry(1, 1), c = new Float32Array(n * 3), d = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {c.set([CELLS.cells[i * 3], CELLS.cells[i * 3 + 1], CELLS.cells[i * 3 + 2]], i * 3); d.set([rnd(i), rnd(i + 5000), rnd(i + 9000), rnd(i + 13000)], i * 4);}
  g.setAttribute('c', new THREE.InstancedBufferAttribute(c, 3)); g.setAttribute('d', new THREE.InstancedBufferAttribute(d, 4));
  const m = new THREE.ShaderMaterial({transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, uniforms: {map: {value: map}, eye: plate.eye, look: plate.look, roll: plate.roll, flow: plate.flow, t: plate.t, flare: plate.flare},
    vertexShader: `attribute vec3 c; attribute vec4 d; uniform vec3 eye; uniform vec2 look; uniform float roll,flow,t; varying vec2 U; varying vec3 n; varying float P,far; varying vec2 b;
      mat3 rot(vec3 a,float w){float s=sin(w),k=cos(w),o=1.-k; return mat3(o*a.x*a.x+k,o*a.x*a.y+a.z*s,o*a.z*a.x-a.y*s,o*a.x*a.y-a.z*s,o*a.y*a.y+k,o*a.y*a.z+a.x*s,o*a.z*a.x+a.y*s,o*a.y*a.z-a.x*s,o*a.z*a.z+k);}
      void main(){ const float G=${G}.; vec2 cell=vec2((c.x+.5)/G*2.-1.,1.-(c.y+.5)/G*2.); b=position.xy; U=vec2((c.x+.5+position.x)/G,1.-(c.y+.5-position.y)/G);
        P=clamp((flow*1.06-c.z)/.46+1.,0.,1.); float e=P*P*P*(P*(P*6.-15.)+10.), q=1.-e; vec3 ax=normalize(d.xyz-.5+.001);
        vec3 l=rot(ax,q*(5.+7.*d.w)+q*t*1.3)*vec3(position.xy*2./G,0.); n=rot(ax,q*(5.+7.*d.w)+q*t*1.3)*vec3(0.,0.,1.);
        float an=q*(1.6+d.x); vec2 sw=mat2(cos(an),sin(an),-sin(an),cos(an))*cell; vec3 w=vec3(sw+(d.yz-.5)*q*1.5,q*(.12+.95*d.w)+.004+q*.05*sin(t*2.+d.x*9.))+l;
        vec3 f=normalize(vec3(look,0.)-eye), r=normalize(cross(f,vec3(0,1,0))), up=cross(r,f), D=w-eye; float z=dot(D,f); vec2 s=vec2(dot(D,r),dot(D,up))/max(z,.02)/2.; s=mat2(cos(roll),sin(roll),-sin(roll),cos(roll))*s; far=z;
        gl_Position=z<.10?vec4(9.,9.,9.,1.):vec4(s/vec2(9./16.,1.)*2.,0.,1.); }`,
    fragmentShader: `uniform sampler2D map; uniform float flow,flare,t; varying vec2 U; varying vec3 n; varying float P,far; varying vec2 b;
      void main(){ float s=texture2D(map,U).r; vec2 e=vec2(.0009,0.); float hx=texture2D(map,U+e.xy).r-texture2D(map,U-e.xy).r, hy=texture2D(map,U+e.yx).r-texture2D(map,U-e.yx).r; float a=smoothstep(.22,.5,s); if(a<.01) discard;
        vec3 N=normalize(n*(n.z<0.?-1.:1.)+vec3(-hx,-hy,0.)*1.1); float k=pow(max(dot(N,normalize(vec3(-.45,.55,.7))),0.),14.), k2=pow(max(dot(N,normalize(vec3(.75,-.1,.6))),0.),9.);
        vec3 c=vec3(.62,.27,.055)*(.30+.7*max(N.z,0.))+vec3(1.6,.86,.28)*k*1.8+vec3(1.,.32,.06)*k2; float hot=smoothstep(.80,1.,P); c+=vec3(1.4,.42,.07)*hot*hot*1.3;
        gl_FragColor=vec4(c,a*(1.-smoothstep(.985,1.,P))*smoothstep(.1,.35,far)*(1.-smoothstep(.02,.15,flare))); }`});
  const I = new THREE.InstancedMesh(g, m, n); const id = new THREE.Matrix4(); for (let i = 0; i < n; i++) I.setMatrixAt(i, id); I.frustumCulled = false; I.renderOrder = 3; I.visible = false; return I;
};
export const BELL = CELLS.bell as Record<string, {box: number[]; piv: number[]}>;
/** a struck bell: swings on its chain and settles */
export const swing = (dt: number, amp: number) => (dt < 0 ? 0 : amp * Math.exp(-dt * .38) * Math.sin(dt * 4.6 + .25)); export {lerp};
