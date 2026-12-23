"""Builds out/mix.wav: voice + SFX Kit effects + synthesised 104 BPM bed (plucked string, tabla-like drums, D minor). Everything wraps modulo 18.4 s, so it loops."""
import json,subprocess,sys,os,numpy as np
from scipy.io import wavfile
from scipy.signal import butter,sosfilt,sosfiltfilt
H=os.path.dirname(os.path.abspath(__file__));SR=48000;T=18.4;N=round(T*SR);B=.575
rng=np.random.default_rng(7);db=lambda v:10**(v/20)
def load(p,af=None):
    c=['ffmpeg','-v','error','-i',p]+(['-af',af] if af else [])+['-f','f32le','-ac','2','-ar',str(SR),'-']
    return np.frombuffer(subprocess.run(c,capture_output=True,check=True).stdout,np.float32).reshape(-1,2).astype(float)
def put(bus,x,t,g=0.,pan=0.):
    x=np.stack([x,x],1) if x.ndim==1 else x
    x=x*db(g)*np.array([min(1,1-pan),min(1,1+pan)]);i=round(t*SR);idx=(np.arange(len(x))+i)%N;np.add.at(bus,idx,x)
# --- voice: one take, picture was timed to it
v=load(f'{H}/assets/voice.mp3','highpass=f=75,equalizer=f=280:t=q:w=1:g=-2,equalizer=f=3800:t=q:w=1:g=2.5,acompressor=threshold=-24dB:ratio=3:attack=6:release=90:makeup=5dB')
voice=np.zeros((N,2));put(voice,v,0)
# --- effects: (time to meet, sound, dB, pan)
FX=[(.02,'boom-hit-soft',-10),(1.74,'whoosh-medium-soft',-13),(1.95,'swipe-medium-firm',-12,-.3),(2.2,'swipe-medium-firm',-10,.3),(2.22,'impact-medium-firm',-11),(2.9,'swipe-slow-soft',-12),
(4.45,'riser-1s-soft',-12),(4.48,'whoosh-slow-hard',-6),(4.98,'impact-deep-firm',-7),(4.99,'click-rocker-firm',-5),(5.08,'click-hover-firm',-6),(5.17,'click-hover-firm',-6),(5.3,'click-latch-firm',-5),(5.31,'shimmer-medium-bright',-14),
(6.2,'swish-soft',-12,-.4),(6.42,'swish-medium',-11,.4),(6.7,'whoosh-medium-medium',-9),(6.94,'impact-heavy-firm',-7),(6.98,'swipe-medium-firm',-12),
(7.7,'whoosh-fast-medium',-8),(7.94,'riser-1s-strong',-11),(7.97,'cinematic-slam-big',-7),(8.0,'shimmer-long-sparkle',-14),(8.56,'swipe-medium-firm',-9),(8.7,'impact-medium-firm',-11),
(8.99,'whoosh-medium-hard',-8,-.2),(9.06,'impact-heavy-hard',-5),(9.24,'pop-large-in',-9,.3),(9.28,'swipe-fast-firm',-11),
(9.86,'whoosh-medium-hard',-8,.2),(9.94,'impact-heavy-hard',-5),(10.18,'swipe-fast-firm',-11),
(10.78,'whoosh-medium-hard',-8,-.2),(10.98,'faller-1s-soft',-16),(11.2,'impact-deep-hard',-6),(11.21,'click-snap-firm',-7),(11.5,'swipe-medium-firm',-10),
(12.25,'whoosh-medium-hard',-8,.2),(12.36,'boom-hit-medium',-7),(12.72,'swipe-medium-firm',-11),(12.9,'swish-medium',-13),(13.48,'impact-heavy-hard',-5),(13.49,'click-clap-firm',-9),
(13.9,'click-rocker-firm',-7,-.5),(14.19,'click-rocker-firm',-7,.5),(14.475,'click-rocker-firm',-7,0),(14.76,'click-rocker-firm',-7,.5),(14.86,'impact-heavy-firm',-7,.4),
(15.68,'reverse-whoosh-short-soft',-10),(15.9,'impact-medium-soft',-8),(16.0,'pop-medium-in',-10,-.4),(16.24,'pop-medium-in',-10,.4),
(17.68,'whoosh-slow-hard',-7),(18.34,'reverse-whoosh-medium-strong',-10)]
PITCH={}
if '--list' in sys.argv: print('\n'.join(sorted({x[1] for x in FX})));sys.exit()
meta={s['id']:s for s in json.load(open(f'{H}/assets/sfx/sync.json'))}
sfx=np.zeros((N,2))
for t,k,g,*p in FX:
    r=PITCH.get(t,1.);x=load(f'{H}/assets/sfx/{k}.wav',f'asetrate={int(SR*r)},aresample={SR}' if r!=1 else None)
    if k.startswith(('pop','click')): g+=4
    put(sfx,x,t-meta[k]['sync']/r,g,p[0] if p else 0)
# --- bed, C minor
t_=lambda d:np.arange(int(d*SR))/SR
def kick():
    t=t_(.34);return np.sin(2*np.pi*(46*t+(120/28)*(1-np.exp(-28*t))))*np.exp(-t*11)*np.minimum(1,t*900)
def hat(d=.05):
    t=t_(d*3);return sosfilt(butter(4,7500,'high',fs=SR,output='sos'),rng.standard_normal(len(t)))*np.exp(-t/d*2.2)*.35
def clap():
    t=t_(.22);e=sum(np.exp(-np.maximum(t-o,0)*(60 if o<.02 else 22))*(t>=o) for o in(0,.011,.022));return sosfilt(butter(2,[900,5200],'band',fs=SR,output='sos'),rng.standard_normal(len(t)))*e*.3
def bass(f,d):
    t=t_(d);x=np.sin(2*np.pi*f*t)+.45*np.tanh(3*np.sin(2*np.pi*f*2*t))*np.exp(-t*7);return x*np.minimum(1,t*300)*np.minimum(1,(d-t)*60)*.5
def pluck(f):
    t=t_(.5);return sum(np.sin(2*np.pi*f*k*t)/k**1.6*np.exp(-t*(7+4*k)) for k in range(1,7))*np.minimum(1,t*700)*.25
def pad(fr,d):
    t=t_(d);x=np.zeros((len(t),2))
    for i,f in enumerate(fr):
        for s,dt in((0,.997),(1,1.003)):x[:,s]+=sum(np.sin(2*np.pi*f*dt*k*t+i)/k**1.7 for k in range(1,6))
    return x*(np.sin(np.pi*np.minimum(1,np.minimum(t,d-t)/.5)/2)**2)[:,None]*.07
m=lambda n:440*2**((n-69)/12)
def sitar(f,d=1.1): # bright, buzzing plucked string with a small bend into the note
    t=t_(d);ph=2*np.pi*f*(t-.004*(1-np.exp(-t*30))/1.0);x=sum(np.sin(k*ph)/k**1.05*np.exp(-t*(2.6+.75*k)) for k in range(1,15));return np.tanh(x*1.3)*np.minimum(1,t*900)*.22
def dha(f=92): # tabla-like low hit with a pitch bend
    t=t_(.4);return np.sin(2*np.pi*(f*t+2.2*(1-np.exp(-16*t))))*np.exp(-t*9)*np.minimum(1,t*700)*.7
def na():
    t=t_(.16);return sum(np.sin(2*np.pi*q*t)*w for q,w in((372,1),(744,.6),(1120,.35)))*np.exp(-t*30)*np.minimum(1,t*1200)*.35
drums=np.zeros((N,2));mus=np.zeros((N,2))
CH=[(38,(62,65,69)),(38,(62,65,69)),(34,(58,62,65)),(38,(62,65,69)),(34,(58,62,65)),(36,(60,64,67)),(43,(58,62,67)),(45,(57,61,64))]
RIFF=[(0,74),(3,77),(6,76),(8,74),(11,69),(14,72)]
full=lambda t:7.9<t<15.4
half=lambda t:5.6<t<7.4
for b in range(8):
    root,ch=CH[b];t0=b*4*B;put(mus,pad([m(n) for n in ch]+[m(50)],4*B+.5),t0-.25,1)
    for s in range(16):
        t=t0+s*B/4
        if (full(t) or half(t)) and s%4==0:put(drums,kick(),t,-3)
        if full(t) and s%8==4:put(drums,clap(),t,-5,.1)
        if full(t) and s%4==2:put(drums,hat(.05),t,-7,-.25)
        elif full(t) and s%2==1:put(drums,hat(.022),t,-13,.3)
        if (full(t) or half(t) or t<4) and s in(0,6,10):put(drums,dha(),t,-7,-.2)
        if (full(t) or half(t)) and s in(3,5,11,13,14):put(drums,na(),t,-10,.3)
        if full(t) and s in(0,3,6,8,11,14):put(mus,bass(m(root),B*.62),t,-4)
    for s,n in RIFF:
        t=t0+s*B/4
        if full(t) or t<4.2 or t>15.9:
            if root in(34,43) and n in(76,69):n={76:77,69:70}[n]
            if root==36 and n in(77,74,69):n={77:79,74:72,69:67}[n]
            if root==45:n={74:73,77:76,76:76,69:69,72:73}[n]
            put(mus,sitar(m(n)),t,-7 if full(t) else -5,.35*(-1)**s)
# kick pumps the bed; voice ducks bed and (less) effects. Envelopes are circular.
def env(x,sm):
    e=np.abs(x).mean(1);sos=butter(1,sm,fs=SR,output='sos');return sosfiltfilt(sos,np.tile(e,3))[N:2*N].clip(0)
k=env(drums,9);mus*=(1-.45*np.clip(k/(k.max()+1e-9),0,1))[:,None]
ve=np.clip(env(voice,5)/np.percentile(env(voice,5),85),0,1)[:,None]
lv=lambda x:x/ (np.sqrt((x**2).mean())+1e-9)
voice*=.12/np.sqrt((voice[np.abs(voice).max(1)>.02]**2).mean())
bed=(drums*.55+mus*.75);bed*=.048/np.sqrt((bed**2).mean());bed*=1-.42*ve
sfx*=2.3*(1-.28*ve)
if '--stems' in sys.argv:
    for n,x in(('voice',voice),('bed',bed),('sfx',sfx)):print(n,'rms dB',round(20*np.log10(np.sqrt((x**2).mean())),1),'peak',round(20*np.log10(np.abs(x).max()),1))
mix=voice+bed+sfx
g=db(float(os.environ.get('GAIN','4.7')));x=np.tile(mix*g,(3,1))        # limit three laps, keep the middle: no seam
x=np.where(np.abs(x)>.7,np.sign(x)*(.7+.14*np.tanh((np.abs(x)-.7)/.14)),x)[N:2*N]
wavfile.write(f'{H}/out/mix.wav',SR,(x*2**31*.999).astype(np.int32))
