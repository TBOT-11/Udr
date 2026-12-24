"""Score, sound design and voice for the Bhairavi reel. 30 s, 80 BPM, Sa = E flat, raag Bhairavi (flat re ga dha ni).
   python3 audio/mix_bhairavi.py -> out/bhairavi.wav (voice), out/bhairavi_novoice.wav. Recordings: Freesound CC0, see audio/bh/SOURCES.txt"""
import os
_p = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'mix.py'); _s = open(_p).read(); _s = _s.replace("D = 19.0", "D = 30.0").replace("/src/{f}", "/bh/{f}").replace("here + '/src'", "here + '/bh'").replace("os.listdir(here + '/bh')}", "os.listdir(here + '/bh') if f[-3:] in ('ogg', 'wav')}")
exec(compile(_s[:_s.index('def dhol()')].replace('default_rng(7)', 'default_rng(9)'), _p, 'exec')); exec(compile(_s[_s.index('def kick('):_s.index('# ------------------------------------------------ music')], _p, 'exec')); exec(compile(_s[_s.index('def master'):_s.index('rms = lambda')].replace('g * .95) / np.tanh(1.0)', 'g * .6)'), _p, 'exec'))
C = lambda f: f / 24                                        # picture frames to seconds
GHAT, YAN, FLARE, VEIL, SUN, FACE, OPEN, S1, S2, S3, S4, HANDS, CARD = map(C, (72, 126, 196, 216, 252, 288, 302, 360, 405, 450, 504, 558, 636))
def pitch(y, r): return np.stack([np.interp(np.arange(0, len(y) - 1, r), np.arange(len(y)), y[:, c]) for c in (0, 1)], 1)
def env(y, pts): t = np.arange(len(y)) / R; return y * np.interp(t, *zip(*pts))[:, None]
mus, fx, deep, wet, vox = (bus() for _ in range(5))
# ---- drone: a real tanpura already tuned to Sa, om sung on Sa, a dark string bed
tp = norm(load('tanpe', 6, 32)); put(mus, env(tp[:N], [(0, .5), (3, .8), (8, 1), (11.7, .9), (12, .35), (15, .8), (21, .9), (26.5, 1), (28.6, .8), (29.8, 0)]), 0, .34)
om = norm(filt(pitch(load('om2', 1, 28), 155.56 / 136.1), 'low', 2600)); om = om[:int(8 * R)]
for t, g, d in ((GHAT, .20, 5.4), (FLARE + .2, .55, 3.6), (HANDS, .34, 4), (CARD, .5, 3.2)): put(mus, fade(om[:int(d * R)], .8, 1.4), t, g)
def bed(freqs, sec, a, r, lp):
    t = np.arange(int(sec * R)) / R; y = np.zeros((len(t), 2))
    for f in freqs:
        for k in range(5):
            d = f * 2 ** ((k - 2) * 7 / 1200); ph = rng.uniform(0, 6.28); w = sum(np.sin(2 * np.pi * d * n * t + ph * n + .12 * np.sin(2 * np.pi * 4.7 * t + k)) / n for n in range(1, 11)); y += st(w, (k - 2) * .35)
    return norm(fade(filt(y, 'low', lp), a, r))
Eb = 77.78; SA, PA, dha, ma, ga, re = Eb, Eb * 1.5, Eb * 1.6, Eb * 4 / 3, Eb * 1.2, Eb * 16 / 15
for t, fr, sec, g, lp, a in ((GHAT, (SA, PA), 5.4, .16, 420, 1.6), (YAN, (SA, PA, dha), 3.8, .30, 900, 2.6), (VEIL, (SA / 2, SA, PA, SA * 2), 1.6, .62, 1500, .12), (SUN, (ma / 2, ma, dha, SA * 2), 1.6, .62, 1500, .10), (OPEN + .02, (SA / 2, SA, PA), 2.5, .5, 1100, .10),
    (S1, (SA / 2, SA, PA), 1.95, .5, 1000, .05), (S2, (re, re * 2, ma * 2), 1.95, .5, 1000, .05), (S3, (dha / 2, dha, ga * 2), 2.3, .56, 1200, .05), (S4, (SA / 2, SA, PA, ga * 2), 2.5, .42, 800, .3), (HANDS, (ma / 2, ma, dha, SA * 2), 1.7, .32, 800, .5), (HANDS + 1.6, (PA / 2, PA, re * 2, SA * 2), 1.8, .32, 800, .4), (CARD, (SA / 2, SA, PA, SA * 2, ga * 2), 3.3, .72, 1700, .06)): put(mus, bed(fr, sec, a, min(1.2, sec * .4), lp), t, g * .55)
# ---- one sarangi, bowed notes built from a real G3 stroke
sg = load('sarG'); sg = norm(sg[onset(sg) - int(.02 * R):]); G3 = 196.0
def sar(semi, sec, t, g): f = 155.56 * 2 ** (semi / 12); y = pitch(sg, f / G3)[:int(sec * R)]; y = fade(y, .06, .25); put(mus, y, t, g); put(wet, y, t, g * .5)
for semi, sec, t in ((12, 1.0, 5.4), (13, .5, 6.3), (12, .45, 6.75), (10, .5, 7.15), (8, .9, 7.55)): sar(semi, sec, t, .20)
for semi, sec, t in ((7, .9, 23.4), (8, .5, 24.2), (7, .6, 24.65), (5, .6, 25.2), (3, .55, 25.7), (1, .45, 26.15), (0, 1.6, 26.55)): sar(semi + 12, sec, t, .17)
# ---- drums: one real taiko, tuned by speed, plus a skin-and-sub layer
tk = load('taiko'); ts = [.58, 2.0, 3.07, 3.6]; hits = [norm(fade(tk[int((x - .015) * R):int((x + .85) * R)], .002, .5)) for x in ts]
def drum(t, g, p=1., k=0): y = pitch(hits[k % 4], p); put(deep, y, t - onset(y) / R, g); put(wet, y, t, g * .22)
def boom(t, g, sec=2.2): put(deep, sub(sec, 84, 29), t, g); drum(t, g * .9, .72); drum(t + .004, g * .6, .95, 2)
for t in (0, 1.5): drum(t, .34, .8); drum(t + .19, .2, .8, 1)                                  # heartbeat: dhak
for i, t in enumerate(np.arange(YAN, FLARE - .05, .375)): drum(t, .10 + .30 * (i / 8) ** 1.6, .85 + .02 * i, i)
for t in (VEIL, SUN): boom(t, .85)
for t in (VEIL + .75, SUN + .75): drum(t, .4, .9, 1); drum(t + .375, .3, 1.05, 2)
boom(OPEN, .95, 2.6); drum(C(309), .42, 1.1, 3)
for t in np.arange(13.5, 14.95, .75): drum(t, .3, .8, 1); drum(t + .19, .18, .8, 2)
for t0, t1, g in ((S1, S2, .95), (S2, S3, .95), (S3, S4, 1.05)):
    boom(t0, g, 1.6)
    for x, v, p in ((.375, .26, 1.15), (.75, .5, .9), (1.125, .3, 1.15), (1.3125, .24, 1.25), (1.5, .42, .95)):
        if t0 + x < t1 - .12: drum(t0 + x, v, p, int(x * 8))
for i, t in enumerate(np.arange(20.25, 20.98, .125)): drum(t, .14 + .07 * i, 1 + .05 * i, i)
boom(S4, .6, 2.0); boom(CARD, 1.0, 3.0); drum(CARD + .75, .4, .8, 1); drum(CARD + 1.5, .5, .75, 2)
# ---- temple: bell, bowl, conch
bl = load('bell2'); bl = norm(bl[max(0, onset(bl) - 200):]); 
def bell(t, g, p=1., sec=5): y = fade(pitch(bl, p)[:int(sec * R)], .001, sec * .6); put(fx, y, t, g); put(wet, y, t, g * .5)
bell(0, .42); bell(GHAT + .1, .13, 1.0, 3); bell(OPEN, .5, .5, 4); bell(C(309), .22, 2.0, 2.5); bell(S4, .22, 1.0, 3); bell(VEIL, .30, .84, 3); bell(SUN, .26, .8, 3);
for i in range(26): bell(YAN + .1 + 2.6 * (i / 26) ** .85, .020 + .03 * (i / 26), [3.2, 3.6, 4.27, 4.8, 5.4][i * 7 % 5], .5)      # gold pieces ringing as they land
bell(CARD, .55, .5, 3.4); bell(28.95, .34, 1.0, 1.0)
ch = pitch(load('conch', .35, 6), 311.1 / 323); ch = norm(filt(ch, 'high', 160)); y = fade(ch[:int(3.0 * R)], .10, 1.3); put(fx, y, CARD - .05, .34); put(wet, y, CARD - .05, .4)
# ---- places and matter: breath, water, hot metal, fire
put(fx, fade(norm(load('inh', 0, 2.2)), .2, .5), .1, .06)
lp = norm(load('lap', 8, 4)); put(fx, fade(lp, .5, 1.2), GHAT - .1, .22)
cr = norm(filt(load('crack', 2, 30), 'high', 700)); cr = np.tanh(cr * 5) * .5; 
for a, b, g in ((0, 3, .10), (GHAT, 5.4, .06), (YAN, VEIL, .34), (VEIL, FACE, .20), (FACE, S1, .12), (S1, S2, .28), (S3, S4, .3), (S4, HANDS, .1), (CARD, 29.6, .16)): put(fx, fade(cr[int(a * R) % (20 * R):][:int((b - a) * R)], .08, .35), a, g)
for g, a, d in ((.55, 17.75, 1.1), (.4, 18.3, .7)): put(fx, fade(cr[int(9 * R):][:int(d * R)], .06, .4), a, g)      # the palace catching fire
lv = norm(filt(load('lava', 10, 14), 'band', [90, 3200])); put(fx, env(lv[:int(3.8 * R)], [(0, .1), (2.7, .8), (3.1, 1), (3.8, 0)]), YAN, .30); put(fx, fade(lv[int(5 * R):int(8.2 * R)], .02, 1.4), VEIL, .22); put(fx, fade(lv[int(8 * R):int(10.2 * R)], .02, .4), S3, .30)
sz = filt(rng.normal(size=(int(3.4 * R), 2)), 'band', [3800, 11000]) * (.4 + .6 * np.abs(filt(rng.normal(size=(int(3.4 * R), 2)), 'low', 22)) * 60).clip(0, 1.4); put(fx, env(norm(sz), [(0, 0), (.15, .8), (2.9, 1), (3.4, 0)]), YAN + .05, .035)   # ghee on hot copper
vl = norm(load('volc', .0, 4)); put(fx, fade(vl, .01, 2), FLARE - .02, .42); put(deep, sub(1.6, 60, 26), FLARE, .8); put(fx, fade(vl[int(1 * R):int(3 * R)], .02, 1.2), CARD, .18)
# ---- the voice: deepened, close, in a stone hall
v = load('vo'); v = filt(v, 'high', 55); cut = lambda a, b: fade(v[int(a / 1.08 * R):int(b / 1.08 * R)], .012, .06)
LINES = [(.20, 1.95, .35), (2.10, 3.72, 1.92), (4.76, 7.66, 3.65), (7.88, 9.42, 6.48), (9.57, 11.3, 8.25), (11.80, 14.02, 9.95), (16.45, 17.76, 12.12), (17.88, 20.15, 13.28), (20.60, 21.50, 15.30), (21.64, 22.85, 15.98), (23.02, 23.98, 17.08), (24.12, 25.15, 17.86), (25.26, 26.55, 18.95), (26.68, 27.98, 20.02), (28.50, 30.00, 21.25), (30.12, 31.95, 22.56), (36.28, 37.42, 24.35), (37.56, 39.45, 25.28), (39.80, 41.24, 27.45)]
for a, b, t in LINES: put(vox, cut(a, b), t)
vox = norm(vox); e = np.sqrt(ss.sosfiltfilt(ss.butter(1, 9, 'low', fs=R, output='sos'), (vox ** 2).mean(1)).clip(1e-9)); th = .09; vox *= np.where(e > th, (e / th) ** -.42, 1.)[:, None]
vox = norm(vox + .75 * filt(vox, 'low', 190) + .28 * filt(vox, 'band', [2600, 5200])); vox = np.tanh(vox * 1.5) / np.tanh(1.5)
strike = np.interp(np.arange(N) / R, [15.1, 15.25, 21.0, 21.2], [0, 1, 1, 0])      # the three 'bhasm' lines sit over the loudest drums
vox *= (1 + .35 * strike)[:, None]
hall = rev(filt(vox, 'high', 170), 2.6, 3000, 5); V = vox + hall * .26
duck = 1 - .52 * np.clip(ss.sosfiltfilt(ss.butter(1, 3, 'low', fs=R, output='sos'), np.minimum(1, e * 9)), 0, 1)
hush = np.interp(np.arange(N) / R, [0, FACE - .02, FACE + .05, OPEN - .02, OPEN, 29.2, 29.95], [1, 1, .22, .22, 1, 1, 0])[:, None]
tail = rev(wet, 3.4, 4200, 9) * .5
back = (mus * 1.0 + fx * .9 + tail) * duck[:, None] * hush + deep * .8 * ((.45 + .55 * duck) * (1 - .38 * strike * (duck < .85)))[:, None] * hush
if __name__ == '__main__':
    if os.environ.get('STEM'): sf.write(os.environ['STEM'], V / np.abs(V).max() * .8, R); raise SystemExit
    r = lambda x: round(float(20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9)), 1); print('rms voice', r(V), 'music', r(mus), 'fx', r(fx), 'drums', r(deep)); end = np.interp(np.arange(N) / R, [0, 29.6, 29.98], [1, 1, 0])[:, None]
    master((back * .62 + V * 1.0) * end, 'bhairavi'); master((mus + fx * .9 + tail + deep * .8) * hush * end, 'bhairavi_novoice')
