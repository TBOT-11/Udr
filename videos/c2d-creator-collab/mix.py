"""Builds out/mix.wav: voice + SFX Kit effects + synthesised 125 BPM bed. Everything wraps modulo 19.2 s, so it loops."""
import json,subprocess,sys,os,numpy as np
from scipy.io import wavfile
from scipy.signal import butter,sosfilt,sosfiltfilt
H=os.path.dirname(os.path.abspath(__file__));SR=48000;T=19.2;N=round(T*SR);B=.48
rng=np.random.default_rng(7);db=lambda v:10**(v/20)
def load(p,af=None):
    c=['ffmpeg','-v','error','-i',p]+(['-af',af] if af else [])+['-f','f32le','-ac','2','-ar',str(SR),'-']
    return np.frombuffer(subprocess.run(c,capture_output=True,check=True).stdout,np.float32).reshape(-1,2).astype(float)
def put(bus,x,t,g=0.,pan=0.):
    x=np.stack([x,x],1) if x.ndim==1 else x
    x=x*db(g)*np.array([min(1,1-pan),min(1,1+pan)]);i=round(t*SR);idx=(np.arange(len(x))+i)%N;np.add.at(bus,idx,x)
# --- voice: two pauses opened inside existing silences
v=load(f'{H}/assets/voice.mp3','highpass=f=75,equalizer=f=280:t=q:w=1:g=-2,equalizer=f=3800:t=q:w=1:g=2.5,acompressor=threshold=-24dB:ratio=3:attack=6:release=90:makeup=5dB')
voice=np.zeros((N,2));f=int(.008*SR)
for a,b,off in((0,14.25,.1),(14.25,17.3,.4),(17.3,99,1.0)):
    s=v[int(a*SR):int(min(b*SR,len(v)))].copy();r=np.linspace(0,1,f)[:,None];s[:f]*=r;s[-f:]*=r[::-1];put(voice,s,(a+off))
# --- effects: (time to meet, sound, dB, pan)
FX=[(.0,'bass-sub-drop-short',-7),(.0,'swish-hard',-12),(.74,'whoosh-medium-hard',-7),(.84,'boom-hit-medium',-9),(1.16,'swish-medium',-11),
(1.72,'swipe-medium-soft',-10,-.5),(2.05,'swipe-medium-soft',-11,.5),(2.4,'swipe-medium-soft',-12,-.4),(1.55,'bass-rumble-medium',-13),(3.44,'reverse-whoosh-short-soft',-10),
(3.48,'impact-heavy-hard',-7,-.35),(3.74,'impact-heavy-hard',-6),(4.0,'impact-deep-hard',-6,.25),(4.02,'cinematic-metal-big',-19),(4.6,'whoosh-medium-soft',-13),
(5.12,'pop-large-in',-9),(5.32,'pop-medium-in',-9),(5.88,'pop-medium-bubble',-11),(6.67,'whoosh-medium-hard',-9),(6.95,'swish-soft',-13),(7.26,'impact-deep-firm',-7),(7.41,'appear-flip-quick',-7),(7.44,'shimmer-medium-bright',-13),(7.97,'whoosh-medium-medium',-9),
(8.3,'pop-small-in',-12,-.4),(8.42,'pop-small-in',-12,.4),(8.54,'pop-small-bubble',-12,-.2),(8.68,'pop-small-in',-12,.3),(8.82,'pop-small-bubble',-12,0),(8.98,'pop-small-in',-12,-.3),
(9.44,'whoosh-fast-medium',-12,-.4),(9.52,'pop-medium-in',-8),(10.48,'whoosh-fast-medium',-12,.4),(10.56,'pop-medium-in',-8),(11.66,'whoosh-fast-medium',-12,-.4),(11.74,'pop-medium-in',-8),
(12.7,'whoosh-fast-soft',-10),(13.7,'riser-1s-soft',-13),(13.72,'boom-hit-strong',-9),(13.74,'shimmer-long-sparkle',-15),(14.74,'reverse-whoosh-medium-soft',-10),(14.98,'impact-medium-hard',-8),
(15.6,'whoosh-medium-medium',-12),(16.18,'click-latch-firm',-9),(16.44,'click-latch-medium',-9),(16.7,'click-latch-firm',-9),(16.9,'click-button-firm',-6),(16.97,'notification-message-out-clear',-8,.2),
(17.43,'reverse-whoosh-short-strong',-9),(17.45,'boom-drop-medium',-5),(17.45,'impact-heavy-hard',-6),(17.46,'click-latch-firm',-7),(17.55,'shimmer-long-bright',-12),
(18.72,'move-zoom-in',-9),(19.14,'reverse-whoosh-medium-strong',-11)]
PITCH={9.52:1.0,10.56:1.122,11.74:1.26}
if '--list' in sys.argv: print('\n'.join(sorted({x[1] for x in FX})));sys.exit()
meta={s['id']:s for s in json.load(open(f'{H}/assets/sfx/sync.json'))}
sfx=np.zeros((N,2))
for t,k,g,*p in FX:
    r=PITCH.get(t,1.);x=load(f'{H}/assets/sfx/{k}.wav',f'asetrate={int(SR*r)},aresample={SR}' if r!=1 else None)
    if k.startswith(('pop','click')) and t<17: g+=4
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
drums=np.zeros((N,2));mus=np.zeros((N,2));CH=[(36,(60,63,67)),(32,(56,60,63)),(39,(58,63,67)),(34,(58,62,65))]
full=lambda t:3.8<t<14.3 or 15.3<t<17.0
for b in range(10):
    root,ch=CH[b%4] if b not in(0,9) else CH[0];t0=b*4*B;put(mus,pad([m(n) for n in ch],4*B+.5),t0-.25,0)
    for s in range(16):
        t=t0+s*B/4
        if s%4==0 and full(t):put(drums,kick(),t,-3)
        if s%8==4 and full(t):put(drums,clap(),t,-5,.1)
        if s%4==2 and full(t):put(drums,hat(.05),t,-6,-.25)
        elif s%2==1 and 7.6<t<14.3:put(drums,hat(.022),t,-13,.3)
        if (t<3 or t>17.7) and s%4==0:put(drums,hat(.02),t,-14)
        if full(t) and s in(0,3,6,8,11,14):put(mus,bass(m(root),B*.62),t,-4)
        if 7.6<t<17.0 and full(t) and s%2==0:put(mus,pluck(m(ch[(s//2)%3]+12*(1+(s//2)%2))),t,-9,.45*(-1)**(s//2))
        if t<3.4 and s in(0,6,10):put(mus,pluck(m(ch[(s//3)%3]+12)),t,-10,.3)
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
g=db(float(os.environ.get('GAIN','3')));x=np.tile(mix*g,(3,1))        # limit three laps, keep the middle: no seam
x=np.where(np.abs(x)>.7,np.sign(x)*(.7+.17*np.tanh((np.abs(x)-.7)/.17)),x)[N:2*N]
wavfile.write(f'{H}/out/mix.wav',SR,(x*2**31*.999).astype(np.int32))
