"""Score + sound design for the reel. Real recordings (Freesound CC0) + synthesised bass, kick and tumbi.
   python3 audio/mix.py  ->  out/mix.wav (full), out/mix_nomusic.wav (sound design only, for a trending track in-app)"""
import numpy as np, soundfile as sf, scipy.signal as ss, subprocess, os
R = 48000; D = 19.0; N = int(R * D); here = os.path.dirname(os.path.abspath(__file__)); rng = np.random.default_rng(7)
src = {f[:-4]: sf.read(f'{here}/src/{f}', always_2d=True) for f in os.listdir(here + '/src')}
def load(n, a=0, d=None):
    y, sr = src[n]; y = y if sr == R else ss.resample_poly(y, R, sr, axis=0)
    if y.shape[1] == 1: y = np.repeat(y, 2, 1)
    return y[int(a * R): None if d is None else int((a + d) * R)].copy()
def filt(y, kind, f, o=2): return ss.sosfilt(ss.butter(o, f, kind, fs=R, output='sos'), y, axis=0)
def fade(y, i=.003, o=.05):
    y = y.copy(); a, b = max(1, int(i * R)), max(1, int(o * R)); b = min(b, len(y)); a = min(a, len(y))
    y[:a] *= np.linspace(0, 1, a)[:, None]; y[-b:] *= np.linspace(1, 0, b)[:, None] ** 1.5; return y
def st(y, pan=0): y = np.asarray(y); return np.stack([y * np.cos((pan + 1) * np.pi / 4), y * np.sin((pan + 1) * np.pi / 4)], 1) * 1.2
def norm(y, p=1.): return y * p / (np.abs(y).max() + 1e-9)
def bus(): return np.zeros((N, 2))
def put(b, y, t, g=1.):
    i = int(round(t * R)); j = 0
    if i < 0: j = -i; i = 0
    n = min(len(y) - j, N - i)
    if n > 0: b[i:i + n] += y[j:j + n] * g
def onset(y):  # index of the loudest attack, so the hit (not the file start) lands on the frame
    e = np.abs(y).max(1); return int(np.argmax(e > e.max() * .6))
F = lambda f: f / 30
def ir(sec, lp, seed=1):
    r = np.random.default_rng(seed); n = int(sec * R); t = np.arange(n) / R; y = r.normal(size=(n, 2)) * np.exp(-t * 6.9 / sec)[:, None]; y = filt(filt(y, 'low', lp), 'high', 180); return y / np.sqrt((y ** 2).sum(0))
def rev(y, sec, lp, seed=1): h = ir(sec, lp, seed); return np.stack([ss.fftconvolve(y[:, c], h[:, c])[:N] for c in (0, 1)], 1)

# ------------------------------------------------ instruments
def dhol():  # 16 real beats from a wedding procession, warped beat by beat onto the grid
    y = load('dholwed', 1.076 - .02, 7.9); m = y.mean(1); bt = np.arange(17) * 60 / 128.797
    e = np.convolve(np.maximum(0, np.diff(np.abs(filt(m[:, None], 'low', 2500)[:, 0]), prepend=0)), np.ones(240), 'same')
    pts = []
    for b in bt:
        c = int((b + .02) * R); w = int(.045 * R); a = max(0, c - w); pts.append(a + int(np.argmax(e[a:c + w])))
    L = int(.5 * R); out = []
    for k in range(16):
        x = np.linspace(pts[k], pts[k + 1], L, endpoint=False); out.append(np.stack([np.interp(x, np.arange(len(y)), y[:, c]) for c in (0, 1)], 1))
    y = np.concatenate(out)
    # the procession has a brass band in the background: keep the drums, drop the tune, so it cannot clash with the riff
    import librosa; y = np.stack([librosa.effects.percussive(y[:, c].astype(np.float32), margin=1.6, kernel_size=(31, 17)) for c in (0, 1)], 1)
    return norm(y, .9)
def kick(p=1.):
    t = np.arange(int(.42 * R)) / R; f = 46 + 130 * np.exp(-t * 34); y = np.sin(2 * np.pi * np.cumsum(f) / R) * np.exp(-t * 8.5); y += .35 * np.exp(-t * 400) * rng.normal(size=len(t)); return st(np.tanh(y * 1.8) * .8 * p)
def sub(sec=1.4, f0=78, f1=32):
    t = np.arange(int(sec * R)) / R; f = f1 + (f0 - f1) * np.exp(-t * 5); y = np.sin(2 * np.pi * np.cumsum(f) / R) * np.exp(-t * 3.2 / sec); return fade(st(np.tanh(y * 1.5)), .002, .2)
def bass(note, sec):
    f = 440 * 2 ** ((note - 69) / 12); t = np.arange(int(sec * R)) / R; saw = sum(np.sin(2 * np.pi * f * k * t + k) / k for k in range(1, 14)); env = np.exp(-t * 5) * .8 + .2
    y = filt(saw[:, None], 'low', 420, 2)[:, 0] * env + .9 * np.sin(2 * np.pi * f * t); return fade(st(np.tanh(y * 1.1) * .6), .004, .03)
def tumbi(note, sec=.42, v=1., pan=0.):  # one plucked steel string: Karplus-Strong + gourd resonance
    f = 440 * 2 ** ((note - 69) / 12); n = int(sec * R); per = R / f; M = int(per); fr = per - M; ex = rng.uniform(-1, 1, M); ex = np.convolve(ex, [.6, .4], 'same'); ex -= ex.mean(); b = np.zeros(n + M + 2); b[1:M + 1] = ex; 
    for i in range(M + 1, n + M + 2):
        d = b[i - M] * (1 - fr) + b[i - M - 1] * fr; b[i] = d
        if i > M + 1: b[i] = .9955 * (.86 * d + .14 * (b[i - M - 1]))
    y = b[M:M + n]; y = y + .5 * filt(y[:, None], 'band', [700, 1500])[:, 0] + .35 * filt(y[:, None], 'band', [2400, 4200])[:, 0]
    return fade(st(np.tanh(norm(y) * 1.4) * v, pan), .0005, .08)
def clap(v=1.):
    n = int(.22 * R); t = np.arange(n) / R; y = rng.normal(size=(n, 2)); y = filt(y, 'band', [900, 5200]); e = sum(np.where(t >= d, np.exp(-(t - d) * (260 if d < .02 else 24)), 0) for d in (0, .009, .019, .028)); return norm(y * e[:, None], v)
def knock(f=95, v=1.):  # a heavy glazed slab landing: body + ceramic click
    t = np.arange(int(.3 * R)) / R; y = np.sin(2 * np.pi * np.cumsum(f * (1 + 1.2 * np.exp(-t * 60))) / R) * np.exp(-t * 20) + .22 * np.sin(2 * np.pi * 1870 * t) * np.exp(-t * 85) + .12 * np.sin(2 * np.pi * 2930 * t) * np.exp(-t * 120)
    y += .5 * filt(rng.normal(size=(len(t), 1)), 'band', [250, 2400])[:, 0] * np.exp(-t * 75); return fade(st(np.tanh(y * 1.3) * v), .0005, .05)
def shaker():
    n = int(.07 * R); y = filt(rng.normal(size=(n, 2)), 'high', 6500); return norm(y * np.exp(-np.arange(n) / R * 60)[:, None], .5)

# ------------------------------------------------ music
drums, low, mel, crowd = bus(), bus(), bus(), bus(); K = np.ones(N)
loop = filt(dhol(), 'high', 75); H = 8 * R
hit1 = fade(loop[:int(.42 * R)], .001, .2)
tas = load('dholtasha', .722, 4.2)
def groove(a, b, full=True):
    seg = np.concatenate([loop, loop])[int(((a - 4) % 8) * R):][:int((b - a) * R)]; put(drums, fade(seg, .002, .02), a, 1.0)
    for i, t in enumerate(np.arange(a, b - .01, .5)):
        put(drums, kick(), t, .62); k = int(t * R); m = min(N - k, int(.24 * R)); K[k:k + m] = np.minimum(K[k:k + m], 1 - .6 * np.exp(-np.arange(m) / R * 13))
        if i % 2: put(drums, clap(), t, .34)
        for o in (.125, .25, .375): put(drums, shaker(), t + o, .16 if o != .25 else .26)
    if full:
        roots = [38, 38, 34, 36]
        for i, t in enumerate(np.arange(a, b - .01, .25)):
            r = roots[int((t - 4) // 1) % 4]; pat = [0, 1, 1, 1, 0, 1, 1, 1][int(round((t - 4) * 4)) % 8]
            if pat: put(low, bass(r + (12 if int(round((t - 4) * 4)) % 8 == 7 else 0), .23), t, .62)
RIFF = [74, None, 74, 77, None, 74, 72, 74, None, 74, 77, 79, None, 77, 74, 72]  # D minor pentatonic ostinato, 16ths
def riff(a, b, v=1.):
    for i, t in enumerate(np.arange(a, b - .01, .125)):
        n = RIFF[int(round((t - 4) * 8)) % 16]
        if n: put(mel, tumbi(n, .4, .8 if i % 4 else 1., -.25 if i % 2 else .25), t, .56 * v)
# a dhol answers each excuse, then silence before the turn
for f, g in ((0, .55), (15, .35), (30, .4), (45, .45), (60, .35)): put(drums, hit1, F(f), g)
for k in range(8): put(drums, hit1[:int(.11 * R)], 3.0 + k * .125, .18 + .075 * k)      # roll through the fall
groove(4.0, 11.75); riff(5.5, 11.75)
for t in (11.0, 11.25, 11.5, 11.625): put(drums, hit1, t, .3)
for k, t in enumerate(np.arange(13.5, 13.99, .125)): put(drums, hit1[:int(.12 * R)], t, .2 + .14 * k)
groove(14.0, 18.0); riff(14.0, 18.0, 1.1); groove(18.0, 18.75, False)
for f, g in ((210, .5), (270, .28), (300, .28), (330, .3), (420, .9), (450, .4)):
    c = load('indcrowd', 1.7, 2.2 if f in (210, 420) else .8); put(crowd, fade(c, .02, .5), F(f) - .06, g)
mel += rev(mel, 1.1, 5200, 3) * .16; drums += rev(filt(drums, 'high', 250), .7, 6000, 4) * .07
music = drums + (low + mel) * K[:, None]
# under water the record goes dull
def dunk(b):
    lo = filt(b, 'low', 420, 4); w = np.interp(np.arange(N) / R, [3.70, 3.80, 3.96, 4.0], [0, 1, 1, 0])[:, None]; return b * (1 - w) + lo * w * 1.3
music = dunk(music)

# ------------------------------------------------ sound design
sfx, wet = bus(), bus()
pop, sent = norm(load('msgpop')), norm(load('msgsent'))
for i, f in enumerate((0, 15, 30, 45, 60)):
    put(sfx, knock(92 + 7 * i), F(f), .62 if f != 60 else .4); put(sfx, pop, F(f) - .01, .30)
put(sfx, knock(62), F(75), 1.0); put(sfx, sent, F(75) - .02, .5); put(sfx, sub(1.0, 70, 38), F(75), .5)
lake = filt(load('splash2', 6, 3.4), 'low', 5000); lk = np.concatenate([fade(lake, .3, .3)] * 7)[:N]; put(sfx, lk, 0, .5)
s1, s2 = load('splash1', 1.4, 2.0), load('splash2', 3.2, 2.2); s1b = load('splash1', 11.8, 2.0)
for i, (t, y, g, p) in enumerate(((3.17, s1, .55, 1.15), (3.30, s1b, .5, .92), (3.42, s2, .6, 1.), (3.52, s1, .7, .8), (3.62, s2, .8, .78), (3.74, s1b, 1.0, .62))):
    y = ss.resample(y, int(len(y) / p), axis=0); y = fade(norm(y), .002, .3); put(sfx, y, t - onset(y) / R, g * .8)
put(sfx, sub(.9, 60, 30), 3.76, .8)
b = filt(rng.normal(size=(int(.5 * R), 2)), 'low', 500); put(sfx, fade(norm(b), .05, .2), 3.72, .35)
for k in range(9):  # bubbles
    n = int(.05 * R); t = np.arange(n) / R; f = 380 + 90 * k + 2600 * t * (3 + rng.random()); put(sfx, st(np.sin(2 * np.pi * np.cumsum(f) / R) * np.hanning(n), rng.uniform(-.6, .6)), 3.77 + k * .025, .14)
put(sfx, fade(filt(norm(s1), 'high', 500), .002, .4), 3.98, .55)   # surfacing
for f, g in ((120, .45), (165, .45), (210, 1.)): put(sfx, knock(58, 1.), F(f), g * .6); put(sfx, sub(.8 if g < 1 else 1.6), F(f), g * .5)
for f in (270, 300, 330): put(sfx, knock(74), F(f) + .05, .55); put(sfx, sub(.6, 70, 40), F(f), .35)
# hook three: everything stops, one old clock over the water
ck = load('clock'); 
for i, t in enumerate((12.0, 12.5, 13.0, 13.5)):
    a = .7 + .8 * i; seg = load('clock', a - .08, .42); o = onset(seg); seg = fade(norm(filt(seg, 'high', 180)), .001, .15); put(sfx, seg, t - o / R, .62 + .08 * i); put(wet, seg, t - o / R, .5); put(sfx, sub(.35, 58, 44), t, .34 + .06 * i)
for k, (d, p) in enumerate(((0, -.1), (.033, -.6), (.1, .6))):  # three shells climbing
    n = int(.46 * R); t = np.arange(n) / R; f = 1150 + 900 * (t / .46) ** 1.6 + 26 * np.sin(2 * np.pi * 23 * t); y = np.sin(2 * np.pi * np.cumsum(f) / R + k) * .16 + filt(rng.normal(size=(n, 1)), 'band', [1200, 5200])[:, 0] * .35
    y = st(y * (t / .46) ** .7 * (1 - (t / .46) ** 9), p); put(sfx, y, 13.52 + d, .3); put(wet, y, 13.52 + d, .3)
# midnight: real shells, each cut to its burst on screen
A = load('fwclose'); B = load('fw2', 0, 29)
def shells(y, a, k):
    e = np.abs(filt(y, 'low', 900)).max(1); h = R // 50; q = np.array([e[i:i + h].max() for i in range(0, len(e) - h, h)]); d = q[1:] - q[:-1]; pk, _ = ss.find_peaks(d, distance=30); pk = pk[np.argsort(-d[pk])][:k]; return [y[max(0, (p + 1) * h - int(.012 * R)): (p + 1) * h + int(a * R)] for p in pk]
S = [fade(norm(x), .001, .5) for x in shells(A, 1.3, 6) + shells(B, 1.2, 8)]
for i, (f, g, x) in enumerate(((420, 1., 0), (421, .5, -.6), (423, .5, .6), (432, .6, .3), (437, .5, -.5), (444, .45, .1), (450, .9, -.3), (451, .5, .5), (459, .5, 0), *[(466 + j * 11, .34 - .02 * j, rng.uniform(-.6, .6)) for j in range(8)])):
    y = S[i % len(S)] * np.array([1 - max(0, x) * .6, 1 + min(0, x) * .6]); put(sfx, y, F(f) - .012, g * .62); put(wet, y, F(f), g * .3)
put(sfx, sub(2.2, 85, 30), 14.0, 1.0); put(sfx, sub(1.6, 80, 32), 15.0, .75); put(sfx, knock(55), 14.0, .8)
for i in range(5): put(sfx, knock(150 + 14 * i, .8), 14.0 + i * .037, .22); put(sfx, knock(150 + 14 * i, .8), 15.0 + i * .037, .22)   # split-flap digits
ch = load('scheer', 2.2, 5); put(sfx, fade(filt(ch, 'high', 250), .12, 1.8), 13.98, .30)
for f, big in ((480, 0), (487, 1), (502, 0), (517, 0)):
    put(sfx, knock(66 if big else 100), F(f), .9 if big else .55); put(sfx, sent if big else pop, F(f) - .01, .5 if big else .34)
sfx += rev(wet, 2.6, 4200, 9) * .55

# ------------------------------------------------ master
os.makedirs(here + '/../out', exist_ok=True)
def master(x, name):
    x = filt(x, 'high', 28); 
    g = .9 / np.percentile(np.abs(x).max(1), 99.5); x = np.tanh(x * g * .95) / np.tanh(1.0)
    x[-int(.012 * R):] *= np.linspace(1, 0, int(.012 * R))[:, None]; tmp = f'{here}/../out/_t.wav'; sf.write(tmp, x * .7, R, 'PCM_24'); out = f'{here}/../out/{name}.wav'
    r = subprocess.run(['ffmpeg', '-hide_banner', '-i', tmp, '-af', 'loudnorm=I=-14:TP=-1.2:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr; import json; j = json.loads(r[r.rindex('{'):])
    gain = -14 - float(j['input_i']); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp, '-af', f'volume={gain}dB,aresample=192000,alimiter=limit=0.85:attack=1:release=60:level=0,aresample=48000', '-c:a', 'pcm_s24le', out]); os.remove(tmp)
    r = subprocess.run(['ffmpeg', '-hide_banner', '-i', out, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr; print(name, [l.strip() for l in r[r.rindex('Summary'):].splitlines() if 'I:' in l or 'Peak:' in l or 'LRA:' in l])
rms = lambda b: round(float(20 * np.log10(np.sqrt((b[4 * R:12 * R] ** 2).mean()) + 1e-9)), 1)
print({k: rms(v) for k, v in dict(drums=drums, low=low, mel=mel, crowd=crowd, sfx=sfx).items()})
master(music * .8 + crowd * .8 + sfx, 'mix'); master(crowd * .8 + sfx, 'mix_nomusic')
