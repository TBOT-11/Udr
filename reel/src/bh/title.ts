import * as THREE from 'three';
/** The glowing yantra artwork on black: it wakes from the bindu, breathes, then draws back into the bindu. No lettering. */
export const sealMat = (map: THREE.Texture) => new THREE.ShaderMaterial({
  depthTest: false, depthWrite: false, uniforms: {map: {value: map}, on: {value: 0}, off: {value: 0}, t: {value: 0}, zoom: {value: 1}, roll: {value: 0}},
  vertexShader: `varying vec2 v; void main(){v=uv; gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader: `varying vec2 v; uniform sampler2D map; uniform float on,off,t,zoom,roll;
    float h1(vec2 p){p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y);}
    float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
    float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=mat2(.8,.6,-.6,.8)*p*2.03+17.;a*=.5;}return s;}
    void main(){ // art pixels: the yantra is centred on (1172,330) and about 270 px in half-width
      vec2 s=(v-.5)*vec2(9./16.,1.); s=mat2(cos(roll),-sin(roll),sin(roll),cos(roll))*s; vec2 q=s*1140./zoom; float r=length(q); vec2 P=vec2(1172.,330.)+vec2(q.x,-q.y);
      vec3 c=texture2D(map,vec2(P.x/2000.,1.-P.y/667.)).rgb; vec2 b=smoothstep(vec2(287.,288.),vec2(272.,276.),abs(q)); c*=b.x*b.y; c=max(c-.004,0.);
      float n=vn(q*.03)*30.+vn(q*.09)*12., k=on*400.-(r+n), g=(1.-off)*400.-(r+n);
      float vis=smoothstep(0.,10.,k)*smoothstep(0.,10.,g), hot=exp(-max(k,0.)/45.)+exp(-max(g,0.)/38.)*step(.001,off);
      c*=1.35*vis*(1.+3.2*hot)*(1.+.28*sin(t*4.2-r*.035));
      float sm=fb(q*.006+vec2(0.,-t*.35)+fb(q*.012-t*.1)); c+=vec3(.55,.035,.006)*pow(sm,3.)*1.1*exp(-r*r/160000.)*smoothstep(0.,120.,on*400.)*(1.-off*.8);
      c+=vec3(1.,.36,.07)*exp(-r*r/(180.+700.*hot*step(r,60.)))*(on+.2)*1.6; gl_FragColor=vec4(c,1.); }`});
