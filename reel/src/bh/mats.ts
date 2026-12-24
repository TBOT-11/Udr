import * as THREE from 'three';
const VERT = `varying vec2 v; void main(){v=uv; gl_Position=vec4(position.xy,0.,1.);}`;
const NOISE = `
  float h1(vec2 p){p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y);}
  float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
  float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=mat2(.8,.6,-.6,.8)*p*2.03+17.;a*=.5;}return s;}
  vec3 film(vec3 c){c=vec3(c.r>=0.?min(c.r,40.):0.,c.g>=0.?min(c.g,40.):0.,c.b>=0.?min(c.b,40.):0.); c.g*=1.-.14*smoothstep(.6,1.2,c.r); return mix(c,.62+.75*(1.-exp(-(c-.62)/.75)),step(.62,c));} // per channel: hot red rolls to orange and gold, never to pink
  vec2 curl(vec2 p){float e=.12;float a=vn(p+vec2(0,e))-vn(p-vec2(0,e)),b=vn(p+vec2(e,0))-vn(p-vec2(e,0));return vec2(a,-b)/(2.*e);}`;
const V2 = (x = 0, y = 0) => new THREE.Vector2(x, y), V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), V4 = (x = 0, y = 0, z = 0, w = 0) => new THREE.Vector4(x, y, z, w);

/** One painted plate brought to life. Screen height is 1; the plate is seen through a camera at `cen` (plate uv) with zoom `zoom`.
 *  depth -> parallax, mask.r -> burning plasma, mask.g -> silk and hair, mask.b -> drifting cloud, flames -> flicker, floor -> wet reflections. */
export const plateMat = (o: {map: THREE.Texture; map2?: THREE.Texture; dep: THREE.Texture; mask: THREE.Texture; aspect: number}) => new THREE.ShaderMaterial({
  depthTest: false, depthWrite: false, vertexShader: VERT,
  uniforms: {
    map: {value: o.map}, map2: {value: o.map2 ?? o.map}, dep: {value: o.dep}, mask: {value: o.mask}, asp: {value: o.aspect}, t: {value: 0},
    cen: {value: V2(.5, .5)}, zoom: {value: 1}, roll: {value: 0}, par: {value: V2()}, dolly: {value: 0}, focus: {value: .5},
    burn: {value: 1}, sway: {value: 1}, drift: {value: 1}, sunC: {value: V2(.5, .7)}, flick: {value: 1}, floorY: {value: -1}, rip: {value: 1},
    expo: {value: 1}, lift: {value: .55}, amb: {value: 1}, lamp: {value: V4(.5, .5, .5, 0)}, lampCol: {value: V3(1, .62, .3)}, haze: {value: 0}, sat: {value: 1}, sunGain: {value: 1},
    eyes: {value: -1}, eye3: {value: -1}, iris: {value: 0}, pal: {value: V4(0, 0, 0, 0)}, beam: {value: 0}, dof: {value: 0}, bell: {value: null}, bBox: {value: V4()}, bPiv: {value: V2()}, bAng: {value: 0}, bOn: {value: 0}, ash: {value: 0}, ashC: {value: V2(.5, .5)},
  },
  fragmentShader: `
    varying vec2 v; uniform sampler2D map,map2,dep,mask; uniform float asp,t,zoom,roll,dolly,focus,burn,sway,drift,flick,floorY,rip,expo,lift,amb,haze,sat,sunGain,eyes,eye3,iris,beam,dof;
    uniform sampler2D bell; uniform vec4 bBox; uniform vec2 bPiv,ashC; uniform float bAng,bOn,ash; uniform vec2 cen,par,sunC; uniform vec4 lamp,pal; uniform vec3 lampCol;
    ${NOISE}
    const float SC=9./16.;
    float lag(float x,vec3 X,vec3 Y){return Y.x*(x-X.y)*(x-X.z)/((X.x-X.y)*(X.x-X.z))+Y.y*(x-X.x)*(x-X.z)/((X.y-X.x)*(X.y-X.z))+Y.z*(x-X.x)*(x-X.y)/((X.z-X.x)*(X.z-X.y));}
    vec3 L(sampler2D s,vec2 u){return texture2D(s,clamp(u,.002,.998)).rgb;}
    vec3 face(vec2 u){ // plate pixels of the 941x1672 original, y down
      vec3 o=L(map,u); vec2 p=vec2(u.x*941.,(1.-u.y)*1672.); vec3 c=o;
      #define U(q) vec2((q).x/941.,1.-(q).y/1672.)
      float X=abs(p.x-481.), Ec=lag(X,vec3(42.,86.,128.),vec3(595.,603.,589.)), Eo=lag(X,vec3(42.,85.,128.),vec3(592.,561.,582.));
      float m=1.-smoothstep(.72,1.,length(vec2((X-86.)/66.,(p.y-585.)/48.)));
      if(m>0.){ float k=clamp(eyes,0.,1.), E=mix(Ec,Eo,k), B=mix(540.,552.,smoothstep(100.,30.,X));
        vec3 lid=L(map2,U(vec2(p.x,p.y<E?B+(p.y-B)*(Ec-B)/max(E-B,1.):Ec+(p.y-E)))); float below=smoothstep(-1.2,1.6,p.y-E);
        float dark=1.-smoothstep(.012,.09,dot(lid,vec3(.3,.59,.11))), reach=1.-smoothstep(8.,mix(22.,10.,k),p.y-E);
        vec3 ball=o*mix(1.,mix(.35,1.,smoothstep(0.,13.,p.y-E)),1.-k*.7); // lid shadow falls on the eyeball
        vec3 e=mix(lid,mix(ball,lid*.8,dark*reach),below); e=mix(e,L(map2,u),1.-smoothstep(0.,.06,k)); e=mix(e,o,smoothstep(.78,1.,k));
        c=mix(o,e,m); }
      vec2 q=p-vec2(479.5,476.); float w=25.*pow(max(0.,1.-pow(abs(q.y)/56.,2.)),1.05); float m3=1.-smoothstep(.8,1.,length(q/vec2(46.,72.)));
      if(m3>0.){ float k=clamp(eye3,0.,1.), s=w*k, a=abs(q.x); float x=a>s?(a-s)/max(w-s,.5)*w:0.; if(a>w) x=a;
        vec3 cl=L(map2,U(vec2(479.5+sign(q.x)*x,p.y))); float in3=1.-smoothstep(s-1.4,s+.6,a); vec3 bl=o*mix(.3,1.,smoothstep(0.,7.,s-a));
        vec3 e=mix(cl*(1.-.75*k*exp(-pow((a-s)/2.2,2.))*(1.-k)*step(1.,w)),bl,in3*step(.02,k)); e=mix(e,o,smoothstep(.82,1.,k)); c=mix(c,e,m3); }
      // catchlight and ember in the three irises
      if(iris>0.){ float i=max(max(1.-smoothstep(6.,17.,length(p-vec2(396.,580.))),1.-smoothstep(6.,17.,length(p-vec2(567.,577.)))),1.-smoothstep(6.,18.,length(p-vec2(480.,487.)))); c+=c*i*iris*vec3(3.2,1.6,.5); }
      return c; }
    vec3 tex(vec2 u){ return eyes>=0.?face(u):L(map,u); }
    void main(){
      vec2 p=(v-.5)*vec2(SC,1.); p=mat2(cos(roll),-sin(roll),sin(roll),cos(roll))*p; p/=zoom;
      vec2 b=cen+vec2(p.x/asp,p.y), u=b; float d=0.;
      for(int i=0;i<5;i++){ d=texture2D(dep,clamp(u,.002,.998)).r-focus; u=mix(u,cen+(b-cen)*(1.-dolly*d)+par*vec2(1./asp,1.)*d,.75); }
      float sec=t; vec3 m=texture2D(mask,clamp(u,.002,.998)).rgb; vec2 A=vec2(asp,1.);
      // silk and hair: slow travelling waves, each strand a little late
      vec2 w=vec2(sin(u.y*19.+sec*2.1+u.x*7.)+.5*sin(u.y*43.-sec*3.3+u.x*17.),.7*sin(u.x*17.-sec*2.6+u.y*9.)+.35*sin(u.x*41.+sec*3.7));
      u+=w*m.g*sway*vec2(.0042/asp*.6,.0036);
      // refractive heat above anything burning
      if(haze>0.){ u+=curl(vec2(u.x*asp*16.,u.y*13.-sec*1.6))*haze*.0009*(1.-smoothstep(.0,.3,abs(d)*0.)); }
      if(floorY>0.){ float f=smoothstep(floorY,floorY-.05,u.y); float s=max(floorY-u.y,0.)*2.+.3; u.x+=f*rip*.0035*s*(sin(u.y*210./s+sec*3.1)+.6*sin(u.y*330./s-sec*4.3+u.x*20.)); u.y+=f*rip*.0018*s*sin(u.y*150./s+sec*2.3+u.x*31.); }
      vec3 c=tex(u);
      // plasma: two overlapping advected copies so it streams without ever smearing
      if(burn>0.&&m.r>.004){ vec2 r=(u-sunC)*A; vec2 q=u*A; vec2 rn=r/(length(r)+.12); vec2 fl=rn*.55+curl(q*7.+sec*.12)*.55+curl(q*19.-sec*.2)*.28; fl*=vec2(1./asp,1.);
        float a=fract(sec*.42),bb=fract(sec*.42+.5); vec3 c1=L(map,u-fl*(a-.5)*.034),c2=L(map,u-fl*(bb-.5)*.034); vec3 pl=mix(c1,c2,abs(2.*a-1.));
        float gr=fb(q*26.+curl(q*6.+sec*.3)*1.2-rn*.9+vec2(sec*.5,-sec*.8)); pl*=.55+.8*smoothstep(.25,.75,gr); c=mix(c,pl*sunGain,min(1.,m.r*burn)); }
      if(drift>0.&&m.b>.004){ float a=fract(sec*.16),bb=fract(sec*.16+.5); vec2 fl=(vec2(.8,.12)+curl(u*A*5.)*.35)*vec2(1./asp,1.)*.03; c=mix(c,mix(L(map,u-fl*(a-.5)),L(map,u-fl*(bb-.5)),abs(2.*a-1.)),m.b); }
      if(bOn>0.){ vec2 r=(u-bPiv)*A; r=mat2(cos(bAng),-sin(bAng),sin(bAng),cos(bAng))*r; vec2 q=(bPiv+r/A-bBox.xy)/bBox.zw; if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){ vec4 s=texture2D(bell,q); c=mix(c,s.rgb*(1.+.5*bAng),s.a); } }
      float l=dot(c,vec3(.3,.59,.11));
      if(dof>0.){ float k=clamp(abs(d)*dof,0.,1.)*.012; vec3 s=c; for(int i=0;i<12;i++){ float an=float(i)*2.399, rr=sqrt((float(i)+.5)/12.)*k; vec3 x=L(map,u+vec2(cos(an)/asp,sin(an))*rr); s+=x*(1.+2.*dot(x,x)); } float wsum=13.; c=mix(c,s/wsum,smoothstep(.0008,.003,k)); }
      c=mix(vec3(l),c,sat);
      // living flame light: every lamp breathes on its own
      float fk=vn(vec2(floor(u.x*7.)*3.1+sec*6.,floor(u.y*5.)*5.7))*.6+vn(vec2(sec*13.,floor(u.x*7.)*9.))*.4; c*=1.+flick*(fk-.5)*.55*smoothstep(.10,.7,l)*step(c.b*1.3,c.r);
      c*=1.+lift*smoothstep(.42,1.,max(c.r*.55+c.g*.55,l));
      float lm=lamp.w*exp(-dot((u-lamp.xy)*A,(u-lamp.xy)*A)/(lamp.z*lamp.z)); c*=amb+lm*lampCol;
      if(pal.w>0.){ float r=length((u-pal.xy)*A)/pal.z; float g=max(0.,c.g*1.25-.12*c.r-.22)*(1.-smoothstep(.7,1.1,r)); c+=vec3(1.,.42,.10)*(g*7.+exp(-r*r*2.2)*.10)*pal.w; }
      if(beam>0.){ float sh=fb(vec2((u.x-.5)*asp/(1.35-u.y)*16.,sec*.10)); c+=vec3(1.,.52,.2)*beam*sh*sh*smoothstep(.55,1.,u.y)*exp(-pow((u.x-.5)*asp*3.4/(1.5-u.y),2.)); }
      float al=1.;
      if(ash>0.){ // paper-thin picture burning away from ashC: glowing rim, charred border, then nothing
        vec2 q=(u-ashC)*A; float n1=fb(u*A*7.+3.)*.62+vn(u*A*46.)*.16+vn(u*A*120.)*.06, k=ash*1.24-(n1*.62+length(q)*1.75); al=1.-smoothstep(0.,.010,k); float o=-k;
        c*=mix(.03,1.,smoothstep(.015,.17,o)); c+=vec3(1.,.24,.03)*(exp(-max(o,0.)*80.)*2.7+exp(-max(o,0.)*24.)*.16)*(.65+.7*vn(u*A*60.+vec2(0.,-sec*5.)))*smoothstep(0.,.06,ash); }
      gl_FragColor=vec4(film(c*expo),al);
    }`,
});

/** Hammered copper plate with cut channels. Molten metal races in from the gates and arrives at the bindu at flow=1. */
export const yantraMat = (map: THREE.Texture, glow: THREE.Texture) => new THREE.ShaderMaterial({
  depthTest: false, depthWrite: false, vertexShader: VERT,
  uniforms: {map: {value: map}, glow: {value: glow}, t: {value: 0}, flow: {value: 0}, flare: {value: 0}, eye: {value: V3(0, -1, 1)}, look: {value: V2()}, roll: {value: 0}, fov: {value: 1}, lampP: {value: V3(-.6, .8, .7)}, expo: {value: 1}},
  fragmentShader: `
    varying vec2 v; uniform sampler2D map,glow; uniform float t,flow,flare,roll,fov,expo; uniform vec3 eye,lampP; uniform vec2 look; ${NOISE}
    vec3 T(vec2 p){return texture2D(map,p*.5+.5).bgr;} // r hammer, g arrival, b channel (canvas y down in file, flipped on load)
    float H(vec2 p){vec3 s=T(p);return s.r*.006+fb(p*70.)*.0010-s.b*.015;}
    vec3 env(vec3 d){float s=smoothstep(.55,.98,dot(d,normalize(vec3(-.5,.6,.62)))),k=smoothstep(.75,1.,dot(d,normalize(vec3(.8,-.2,.5))));return vec3(1.,.55,.26)*s*2.2+vec3(.9,.16,.05)*k*1.3+vec3(.030,.016,.012)*(1.+d.z);}
    void main(){
      vec2 s=(v-.5)*vec2(9./16.,1.)*fov; s=mat2(cos(roll),-sin(roll),sin(roll),cos(roll))*s;
      vec3 f=normalize(vec3(look,0.)-eye), r=normalize(cross(f,vec3(0,1,0))), up=cross(r,f), rd=normalize(f+r*s.x*2.+up*s.y*2.);
      vec2 p=eye.xy-rd.xy*eye.z/rd.z; float D=length(vec3(p,0.)-eye);
      for(int i=0;i<3;i++){ float h=H(p); p=eye.xy-rd.xy*(eye.z-h)/rd.z; }
      float e=.0014*max(1.,D*.8); float hx=H(p+vec2(e,0))-H(p-vec2(e,0)), hy=H(p+vec2(0,e))-H(p-vec2(0,e)); vec3 n=normalize(vec3(-hx,-hy,2.*e*.9));
      vec3 m=T(p); vec3 lp=lampP+vec3(.02*sin(t*9.),.02*cos(t*7.),0.); vec3 l=lp-vec3(p,0.); float ld=length(l); l/=ld; vec3 vd=-rd, hv=normalize(l+vd);
      float pat=smoothstep(.35,.75,fb(p*5.+3.)); vec3 base=mix(vec3(.62,.24,.10),vec3(.13,.075,.05),pat*.75); base*=1.-.55*m.b;
      float dif=max(dot(n,l),0.)/(.35+ld*ld), sp=pow(max(dot(n,hv),0.),48.)*2.6/(.35+ld*ld);
      vec3 c=base*(dif*.075*vec3(1.,.62,.34)+.006)+mix(vec3(1.,.55,.28),vec3(1.),.1)*base*(sp*.6+env(reflect(rd,n))*.22);
      // molten metal
      float rag=(vn(p*22.)-.5)*.030, k=flow*1.06-(m.g+rag), on=smoothstep(0.,.010,k)*smoothstep(.12,.5,m.b); float age=max(k,0.);
      float cr=fb(p*34.+vec2(t*.25,-t*.4)+fb(p*14.-t*.3)*2.); float heat=mix(1.7,.62,smoothstep(0.,.42,age))*(.55+.75*cr)+1.6*exp(-age*60.);
      vec3 mol=vec3(1.,.21,.025)*heat*2.0+vec3(1.,.62,.16)*pow(heat,2.6)*.8; vec3 mn=normalize(vec3((cr-.5)*.6,(vn(p*40.+t*.4)-.5)*.6,1.)); mol+=env(reflect(rd,mn))*.35;
      c=mix(c,mol,on);
      vec3 g=texture2D(glow,p*.5+.5).bgr; float lit=smoothstep(-.02,.10,flow*1.06-g.g); c+=(base*1.3+.02)*vec3(1.,.27,.05)*(g.r*.22+g.b*.6)*lit*(1.-on*.8)*(.9+.2*vn(vec2(t*7.,2.)));
      // the bindu opens like the face of the sun
      float R=length(p), rr=flare*1.9; float lim=rr+(fb(vec2(atan(p.y,p.x)*3.,t*1.4-R*4.))-.5)*.35*flare; float disk=1.-smoothstep(lim*.72,lim+.001,R); vec2 q=p*7./(1.+flare*2.); vec2 qq=q*2.2+curl(q*.9+t*.35)*1.1-p/(R+.2)*1.2+vec2(t*.6,-t*.9); float pl=fb(qq+curl(qq*1.6)*.5); pl=pl*.7+.3*abs(vn(qq*2.6)*2.-1.);
      vec3 sun=mix(vec3(.42,.016,.002),mix(vec3(1.25,.17,.012),vec3(2.4,1.05,.24),smoothstep(.52,.72,pl)),smoothstep(.26,.54,pl))*(1.+1.2*exp(-R*R*30./(rr*rr+.02))); c=mix(c,sun,disk*step(.001,flare)); c+=vec3(1.,.27,.04)*flare*1.1*exp(-max(R-rr*.8,0.)*4.);
      float edge=smoothstep(1.005,.985,max(abs(p.x),abs(p.y))); vec3 floor_=vec3(.05,.030,.024)*(dif*.8+.03)*(.4+.9*fb(p*9.)); float under=.35+.65*smoothstep(1.,1.25,max(abs(p.x),abs(p.y))); floor_=floor_*under+vec3(1.,.30,.05)*(.05+fb(p*9.)*.12)*flare*2.; c=mix(floor_,c,max(edge,disk)); c=mix(c,vec3(2.2,1.35,.55),smoothstep(.55,1.0,flare)*.92); gl_FragColor=vec4(film(c*expo),1.);
    }`,
});

