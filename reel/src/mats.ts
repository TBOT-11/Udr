import * as THREE from 'three';

/** Photo layer: HDR lift so real lights bloom, tint/desat grade, crop, crossfade to a second (defocused) map. */
export const photoMat = (map: THREE.Texture, o: {map2?: THREE.Texture; crop?: number[]; transparent?: boolean; pad2?: number} = {}) =>
  new THREE.ShaderMaterial({
    transparent: o.transparent ?? true, depthWrite: false,
    uniforms: {
      map: {value: map}, map2: {value: o.map2 ?? map}, mixv: {value: 0}, pad2: {value: o.pad2 ?? 0},
      crop: {value: new THREE.Vector4(...((o.crop ?? [0, 0, 1, 1]) as [number, number, number, number]))},
      gain: {value: 1}, tint: {value: new THREE.Color(1, 1, 1)}, sat: {value: 1}, lift: {value: 1.5}, op: {value: 1},
      glow: {value: new THREE.Color(0, 0, 0)}, con: {value: 1}, feather: {value: new THREE.Vector3(0, 0, 0)}, // sides, top, bottom
    },
    vertexShader: `varying vec2 vUv; void main(){vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `
      varying vec2 vUv; uniform sampler2D map,map2; uniform vec4 crop; uniform float gain,sat,lift,op,mixv,con,pad2; uniform vec3 tint,glow,feather;
      void main(){
        vec2 u=mix(crop.xy,crop.zw,vUv);
        vec4 c=texture2D(map,u);
        if(mixv>0.){ vec4 d=texture2D(map2,vec2(vUv.x,vUv.y*(1.-pad2))); c=mix(c,d,mixv);}
        float l=dot(c.rgb,vec3(.3,.59,.11));
        vec3 k=mix(vec3(l),c.rgb,sat); k=pow(max(k,0.),vec3(con));
        k*=1.+lift*smoothstep(.45,1.,l);
        k=k*tint*gain+glow*(.12+l)*1.6;
        float fe=1.; if(feather.x>0.) fe*=smoothstep(0.,feather.x,min(vUv.x,1.-vUv.x)); if(feather.y>0.) fe*=smoothstep(0.,feather.y,1.-vUv.y); if(feather.z>0.) fe*=smoothstep(0.,feather.z,vUv.y);
        gl_FragColor=vec4(k,c.a*op*fe);
      }`,
  });

export const skyMat = () =>
  new THREE.ShaderMaterial({
    depthWrite: false,
    uniforms: {top: {value: new THREE.Color('#050713')}, mid: {value: new THREE.Color('#121a3a')}, low: {value: new THREE.Color('#4a2a2c')},
      flash: {value: new THREE.Color(0, 0, 0)}, t: {value: 0}, star: {value: 1}, cloud: {value: 0.5}},
    vertexShader: `varying vec2 vUv; void main(){vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `
      varying vec2 vUv; uniform vec3 top,mid,low,flash; uniform float t,star,cloud;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+17.;a*=.5;}return s;}
      void main(){
        float y=vUv.y; vec3 c=mix(low,mid,smoothstep(0.,.28,y)); c=mix(c,top,smoothstep(.2,.8,y));
        float cl=smoothstep(.40,.95,fbm(vec2(vUv.x*9.+t*.003,y*9.+vUv.x*2.)));
        c+=cl*cloud*(mid*.7+low*.35)*(1.-y*.8);
        c+=flash*(.25+cl*1.4)*smoothstep(1.1,.1,y);
        vec2 g=floor(vUv*vec2(260.,300.)); float s=h(g); vec2 q=fract(vUv*vec2(260.,300.))-.5;
        c+=star*step(.9965,s)*smoothstep(.35,.0,length(q))*(.5+.5*sin(t*.2+s*900.))*smoothstep(.2,.5,y)*.8;
        gl_FragColor=vec4(c,1.);
      }`,
  });

/** Lake surface: samples the true planar reflection, stretched and broken by travelling waves and impact rings. */
export const RINGS = 8;
export const lakeShader = () => ({
  name: 'Lake',
  uniforms: {
    color: {value: null}, tDiffuse: {value: null}, textureMatrix: {value: null},
    t: {value: 0}, deep: {value: new THREE.Color('#03060d')}, amp: {value: 1}, streak: {value: 1}, refl: {value: 1},
    rings: {value: Array.from({length: RINGS}, () => new THREE.Vector4(0, 0, -1, 0))}, eye: {value: new THREE.Vector3()},
  },
  vertexShader: `uniform mat4 textureMatrix; varying vec4 vP; varying vec3 vW;
    void main(){vP=textureMatrix*vec4(position,1.); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform vec3 deep,eye; uniform float t,amp,streak,refl; uniform vec4 rings[${RINGS}];
    varying vec4 vP; varying vec3 vW;
    float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    vec2 gn(vec2 p){ // value-noise gradient
      vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f),du=6.*f*(1.-f);
      float a=h(i),b=h(i+vec2(1,0)),c=h(i+vec2(0,1)),d=h(i+vec2(1,1));
      return du*(vec2(b-a,c-a)+(a-b-c+d)*u.yx);
    }
    void main(){
      vec2 p=vW.xz; float dist=length(eye-vW); float s=t*.04;
      vec2 g=vec2(0.); float a=.5; vec2 q=p*vec2(.55,1.25);
      for(int i=0;i<5;i++){ g+=a*gn(q+vec2(s*(1.+float(i)*.35),s*.8)); q=mat2(.8,.6,-.6,.8)*q*2.05+9.; a*=.62; }
      g*=amp;
      for(int i=0;i<${RINGS};i++){ vec4 r=rings[i]; if(r.w>0.){ vec2 d=p-r.xy; float l=length(d)+1e-3; float w=exp(-pow((l-r.z)/(.22+r.z*.07),2.))*sin((l-r.z)*7.)*smoothstep(26.,9.,dist); g+=normalize(d)*w*r.w; } }
      float far=1./(1.+dist*.05);
      vec2 uv=vP.xy/vP.w; vec2 o=vec2(g.x*.030,g.y*.085)*(.25+far);
      vec3 c=vec3(0.); float tw=0.;
      for(int i=-4;i<=4;i++){ float k=float(i)/4.; float w=1.-abs(k)*.72; vec2 u=uv+o+vec2(0.,k*.028*streak*(.4+far)); u=clamp(u,.001,.999); c+=texture2D(tDiffuse,u).rgb*w; tw+=w; }
      c/=tw;
      vec3 V=normalize(eye-vW); vec3 N=normalize(vec3(-g.x*.35,1.,-g.y*.35));
      float fr=.10+.90*pow(1.-max(dot(V,N),0.),3.2);
      gl_FragColor=vec4(mix(deep,c,clamp(fr*refl,0.,1.)),1.);
    }`,
});
