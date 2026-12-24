import * as THREE from 'three';
/** The end card artwork (941x1672). The yantra lights from its bindu, the lettering is poured left to right and cools to gold,
 *  the lotus opens the line below, silk and smoke keep moving behind. */
export const titleMat = (map: THREE.Texture) => new THREE.ShaderMaterial({
  depthTest: false, depthWrite: false, uniforms: {map: {value: map}, yan: {value: 0}, on: {value: 0}, lot: {value: 0}, t: {value: 0}, sweep: {value: -1}, zoom: {value: 1}, fadeOut: {value: 0}},
  vertexShader: `varying vec2 v; void main(){v=uv; gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader: `varying vec2 v; uniform sampler2D map; uniform float yan,on,lot,t,sweep,zoom,fadeOut;
    float h1(vec2 p){p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y);}
    float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
    vec2 curl(vec2 p){float e=.12;float a=vn(p+vec2(0,e))-vn(p-vec2(0,e)),b=vn(p+vec2(e,0))-vn(p-vec2(e,0));return vec2(a,-b)/(2.*e);}
    vec3 T(vec2 P){return texture2D(map,clamp(vec2(P.x/941.,1.-P.y/1672.),.002,.998)).rgb;}
    float box(vec2 P,vec2 a,vec2 b,float s){vec2 q=smoothstep(a-s,a+s,P)*smoothstep(b+s,b-s,P);return q.x*q.y;}
    void main(){
      vec2 P=vec2(v.x,1.-v.y)*vec2(941.,1672.); P=(P-vec2(470.,790.))/zoom+vec2(470.,790.);
      vec3 c=T(P); float gold=smoothstep(.05,.16,c.g)*smoothstep(1.9,1.2,c.r/max(c.g,.001)*.42);
      // regions of the artwork
      float letters=max(box(P,vec2(15.,480.),vec2(300.,740.),8.),box(P,vec2(15.,655.),vec2(930.,1050.),10.)); letters=max(letters,box(P,vec2(650.,560.),vec2(930.,740.),6.)); letters=max(letters,box(P,vec2(360.,1040.),vec2(730.,1148.),8.)*smoothstep(20.,-20.,P.x*-.62+P.y-830.+40.)); 
      float lotus=box(P,vec2(70.,1140.),vec2(860.,1290.),8.), metal=smoothstep(.035,.14,c.g);
      float yant=box(P,vec2(175.,92.),vec2(765.,695.),6.)*(1.-letters*metal), low=smoothstep(1290.,1330.,P.y), out_=1.-max(max(letters,lotus),yant);
      // ribbon under the name breathes, smoke streams
      float rib=max(box(P,vec2(-40.,900.),vec2(360.,1180.),20.),box(P,vec2(560.,990.),vec2(880.,1215.),20.))*(1.-metal)*step(c.g*3.,c.r+.02);
      vec2 o=vec2(sin(P.y*.024+t*2.1),sin(P.x*.019-t*2.5)+.4*sin(P.x*.05+t*3.))*4.5*rib; vec3 r=T(P+o); c=mix(c,r,rib*step(r.g*3.,r.r+.03));
      float sm=out_*(1.-rib); float a=fract(t*.18),b=fract(t*.18+.5); vec2 fl=(curl(P*.006+3.)*.9+vec2(.5,-.4))*34.; vec3 s=mix(T(P-fl*(a-.5)),T(P-fl*(b-.5)),abs(2.*a-1.)); c=mix(c,min(s,s*vec3(1.,.6,.6)+.0),sm);
      metal=mix(metal,smoothstep(.010,.05,c.g),letters); float n=vn(P*.028)*.6+vn(P*.085)*.4, l=dot(c,vec3(.3,.59,.11));
      float ky=yan*1.45-(length(P-vec2(473.,406.))/390.*.95+n*.12), kl=on*1.55-(P.x/941.*.95+n*.32), ko=lot*1.4-(abs(P.x-476.)/420.*.9+n*.1);
      vec3 hy=c*(1.+4.*exp(-max(ky,0.)*7.))*smoothstep(0.,.05,ky); hy*=1.+.25*sin(t*3.-length(P-vec2(473.,406.))*.03); hy=mix(c*.62*smoothstep(0.,.8,yan),hy,max(smoothstep(.10,.28,c.r),smoothstep(0.,.35,ky)));
      float hot=exp(-max(kl,0.)*4.); vec3 mol=vec3(1.5,.34,.04)*(.35+l*2.2)+vec3(1.,.72,.3)*hot*.55; float sw=exp(-pow((v.x+v.y*.18-sweep)/.08,2.)); vec3 cl=c*1.2; cl+=cl*sw*2.2; cl=mix(cl,mol*1.3,hot)*smoothstep(0.,.06,kl)+vec3(1.,.17,.03)*l*.16*smoothstep(.2,.9,yan)*(1.-smoothstep(0.,.06,kl)); cl=mix(c*smoothstep(0.,.3,kl)*step(ky*0.,1.),cl,metal);
      vec3 co=c*(1.+3.*exp(-max(ko,0.)*5.))*smoothstep(0.,.06,ko); co=mix(c*.62*smoothstep(0.,.8,yan),co,smoothstep(.05,.16,c.r));
      vec3 z=c*.62*smoothstep(0.,.8,yan)*(1.-low*.55); z=mix(z,hy,yant); z=mix(z,co,lotus); z=mix(z,mix(hy*yant+z*(1.-yant),cl,max(metal,.0)),letters); z*=mix(1.,smoothstep(0.,.4,kl),max(rib,box(P,vec2(-60.,1050.),vec2(1000.,1135.),6.)));
      z.g*=1.-.1*smoothstep(.6,1.2,z.r); z=mix(z,.62+.75*(1.-exp(-(z-.62)/.75)),step(.62,z)); gl_FragColor=vec4(z*(1.-fadeOut),1.); }`});
