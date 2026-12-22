"""Score + sound design for the Shilpgram reel. Same recordings and instruments as mix.py, new tune (Desh-style), new hits.
   python3 audio/mix_shil.py  ->  out/shil.wav, out/shil_nomusic.wav"""
import os
_p = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'mix.py'); _s = open(_p).read()
exec(compile(_s[:_s.index('# ------------------------------------------------ music')].replace('default_rng(7)', 'default_rng(21)'), _p, 'exec'))
exec(compile(_s[_s.index('def master'):_s.index('rms = lambda')], _p, 'exec'))
drums, low, mel, crowd, sfx, wet = (bus() for _ in range(6)); K = np.ones(N)
loop = filt(dhol(), 'high', 75); hit1 = fade(loop[:int(.42 * R)], .001, .2); loop2 = np.concatenate([loop, loop])
def groove(a, b, a0, kicks=True, claps=True, bs=True, g=1.):
    put(drums, fade(loop2[int((a - a0) * R):][:int((b - a) * R)], .002, .02), a, g)
    for i, t in enumerate(np.arange(a, b - .01, .5)):
        if kicks:
            put(drums, kick(), t, .62); k = int(t * R); m = min(N - k, int(.24 * R)); K[k:k + m] = np.minimum(K[k:k + m], 1 - .6 * np.exp(-np.arange(m) / R * 13))
        if claps and i % 2: put(drums, clap(), t, .32)
        for o in (.125, .25, .375): put(drums, shaker(), t + o, .14 if o != .25 else .24)
    if bs:
        for t in np.arange(a, b - .01, .25):
            q = int(round((t - a0) * 4)); r = [36, 36, 41, 43][(q // 4) % 4]
            if q % 4: put(low, bass(r + (12 if q % 8 == 7 else 0), .23), t, .6)
# Sa Re Ma Pa Ni going up, komal ni on the way down: the monsoon-evening colour of Rajasthani folk
RIFF = [72, None, 74, 77, None, 79, 77, None, 83, 84, None, 82, 81, 79, 77, 74, 76, None, 74, 72, None, 74, 77, 79, None, 82, 81, None, 79, 77, 76, 74]
def riff(a, b, a0, v=1.):
    for t in np.arange(a, b - .01, .125):
        i = int(round((t - a0) * 8)); n = RIFF[i % 32]
        if n: put(mel, tumbi(n - 5, .42, .8 if i % 4 else 1., -.25 if i % 2 else .25), t, .56 * v)
def roll(t0, t1, g0, g1):
    ts = np.arange(t0, t1 - .01, .125)
    for k, t in enumerate(ts): put(drums, hit1[:int(.11 * R)], t, g0 + (g1 - g0) * k / max(1, len(ts) - 1))
# hook 1: four hits you can count, a roll as they lift off
for f, g in ((0, .6), (15, .4), (30, .45), (45, .5)): put(drums, hit1, F(f), g)
roll(2.0, 3.0, .16, .62)
# hook 2: half-time, the tune alone; hook 3: everything in; the jump: everything out
groove(3.0, 5.0, 3.0, claps=False, bs=False, g=.55); riff(3.0, 5.0, 3.0, .85); groove(5.0, 6.25, 3.0, claps=False, g=.7); riff(5.0, 6.25, 3.0, .95); roll(6.0, 6.5, .25, .55)
groove(6.5, 9.5, 6.5); riff(6.5, 9.5, 6.5); roll(10.5, 11.0, .22, .7)
groove(11.0, 14.5, 11.0); riff(11.0, 14.5, 11.0, 1.1); groove(14.5, 17.5, 11.0); riff(14.5, 17.5, 11.0, 1.05)
for f, g in ((525, .55), (540, .4), (555, .45)): put(drums, hit1, F(f), g)
for f, g, d in ((195, .5, 1.6), (330, 1., 2.2), (435, .8, 2.2)): put(crowd, fade(load('indcrowd', 1.7, d), .02, .6), F(f) - .06, g)
mel += rev(mel, 1.2, 5200, 3) * .18; drums += rev(filt(drums, 'high', 250), .7, 6000, 4) * .07; music = drums + (low + mel) * K[:, None]

# ------------------------------------------------ sound design
pop = norm(load('msgpop')); lake = filt(load('splash2', 6, 3.4), 'low', 5000); lk = np.concatenate([fade(lake, .3, .3)] * 7)[:N]; g = np.interp(np.arange(N) / R, [0, 2.95, 3.0, 17.45, 17.5, 19], [0, 0, 1, 1, 0, 0]); put(sfx, lk * g[:, None], 0, .5)
for i, f in enumerate((0, 15, 30, 45)):
    seg = load('clock', .7 + .8 * i - .08, .42); o = onset(seg); put(sfx, fade(norm(filt(seg, 'high', 180)), .001, .15), F(f) - o / R, .55); put(sfx, knock(84 + 6 * i), F(f), .4)
def flap(v, pan, p):  # one beat of a stiff painted-cloth wing: a dry snap with a short body, never a sweep
    n = int(.055 * R); t = np.arange(n) / R; y = filt(rng.normal(size=(n, 1)), 'band', [260 * p, 2300 * p])[:, 0] * np.exp(-((t - .010) / .009) ** 2) + .35 * filt(rng.normal(size=(n, 1)), 'high', 3000)[:, 0] * np.exp(-t * 260); return st(norm(y) * v, pan)
def birds(t0, t1, n, v, sh=lambda x: np.sin(np.pi * x) ** .6, rate=11):
    for k in range(n):
        pan, p, r, s, e = rng.uniform(-.9, .9), rng.uniform(.7, 1.6), rate * rng.uniform(.8, 1.25), t0 + rng.uniform(0, .3) * (t1 - t0), t1 - rng.uniform(0, .3) * (t1 - t0); t = s
        while t < e: put(sfx, flap(v * sh((t - t0) / (t1 - t0)) * rng.uniform(.6, 1), np.clip(pan * (1 + (t - s)), -1, 1), p), t); t += 1 / r * rng.uniform(.9, 1.1)
birds(1.9, 3.15, 13, .30, lambda x: .25 + .75 * x if x < .85 else 1 - (x - .85) * 5); birds(3.05, 3.9, 6, .12, lambda x: 1 - x)
birds(6.1, 6.75, 2, .5, rate=9); birds(17.0, 17.55, 2, .5, rate=9); birds(17.5, 18.75, 12, .24, lambda x: 1 - .8 * x); birds(11.0, 14.3, 2, .08, rate=8)
for t, g in ((3.0, .8), (6.5, .8), (17.5, .7)): put(sfx, sub(.8, 74, 38), t, g * .6); put(sfx, knock(60), t, g * .7)
s1, s2, s3 = load('splash1', 1.4, 2.0), load('splash2', 3.2, 2.2), load('splash1', 11.8, 2.0)
def splash(y, t, g, p):
    y = fade(norm(ss.resample(y, int(len(y) / p), axis=0)), .002, .3); put(sfx, y, t - onset(y) / R, g)
for f, y, g, p in ((90, s1, .5, 1.0), (96, s3, .3, 1.25), (101, s2, .3, 1.1), (106, s1, .2, 1.4), (330, s1, .85, .75), (338, s3, .7, .9), (435, s2, .45, .7)): splash(y, F(f), g, p)
def creak(v, p):  # dry stems: a run of tiny stick-slip knocks
    y = np.zeros(int(.24 * R)); t = .0
    while t < .2: i = int(t * R); m = min(len(y) - i, 700); y[i:i + m] += np.sin(2 * np.pi * 620 * p * np.arange(m) / R) * np.exp(-np.arange(m) / R * 190) * rng.uniform(.4, 1); t += rng.uniform(.010, .022) * (1 + t * 3)
    return st(norm(y) * v)
for f, p in ((94, 1), (98, 1.25), (103, .85), (107, 1.4)): put(sfx, creak(.16, p), F(f))
put(sfx, knock(118, 1), F(120), .8); put(sfx, knock(240, .6), F(120), .5); put(sfx, sub(.8), F(120), .45)          # "is handmade": a knuckle on a craft bench
for f in (150, 172): put(sfx, knock(66), F(f), .85); put(sfx, sub(1.0, 66, 40), F(f), .55); put(sfx, pop, F(f), .25)   # each half lights up
for f in (225, 255): put(sfx, knock(74), F(f), .45)
# the jump: music gone, crowd holds its breath, one heartbeat a beat, then the drop
put(sfx, sub(1.3, 80, 30), 9.5, .9); put(sfx, knock(56), 9.5, .7); amb = filt(load('indcrowd', 1.7, 1.5), 'low', 900); put(sfx, fade(norm(amb), .3, .35), 9.55, .16)
for i, t in enumerate((9.5, 10.0, 10.5)): 
    for d, g in ((.0, 1), (.17, .65)): put(sfx, sub(.3, 62, 44), t + .02 + d, (.55 + .15 * i) * g)
    seg = load('clock', .7 + .8 * i - .08, .42); o = onset(seg); seg = fade(norm(filt(seg, 'high', 180)), .001, .15); put(sfx, seg, t - o / R, .42); put(wet, seg, t - o / R, .5)
put(sfx, sub(2.0, 88, 30), 11.0, 1.0); put(sfx, knock(54), 11.0, .9)
for f in (360, 390, 405): put(sfx, knock(74), F(f), .55); put(sfx, sub(.6, 70, 40), F(f), .35)
A = load('fwclose'); e = np.abs(filt(A, 'low', 900)).max(1); i = int(np.argmax(e)); boom = fade(norm(A[max(0, i - int(.012 * R)):i + int(1.4 * R)]), .001, .6)
put(sfx, boom, 14.5 - .012, .6); put(wet, boom, 14.5, .3); put(sfx, sub(2.0, 85, 30), 14.5, .95); put(sfx, knock(58), F(441), .8); put(sfx, fade(filt(load('scheer', 2.2, 4), 'high', 250), .12, 1.6), 14.48, .26)
put(sfx, pop, F(457), .4); put(sfx, knock(100), F(457), .45)
for i in range(9): put(sfx, knock(190 + 22 * (i % 4), .7), 17.94 + i * .085, .16)      # birds landing on the cloth
put(sfx, knock(80), F(536), .5); sfx += rev(wet, 2.4, 4200, 9) * .55
master(music * .8 + crowd * .8 + sfx, 'shil'); master(crowd * .8 + sfx, 'shil_nomusic')
