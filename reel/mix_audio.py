"""Mix the reel's audio (48 kHz stereo) with numpy.
- beat_loop (124 BPM, real drum groove) runs the full 15 s, ducked -10 dB around every SFX/VO hit,
  with an equal-power crossfade at the loop seam so the repeat has no click.
- SFX fire on the exact cue frames from src/constants.js; anything ringing past 15 s wraps around to 0 s
  so the looped video/audio join is continuous.
- Edge-TTS voice-over lines sit on their frames, ducking the music a little further."""
import json, re, subprocess, sys, wave, os
import numpy as np

SR, FPS, DUR = 48000, 60, 15.0
N = int(SR * DUR)
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), "public", "assets")

def load(name):
    p = os.path.join(A, name + ".wav")
    raw = subprocess.check_output(["ffmpeg", "-v", "error", "-i", p, "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"])
    return np.frombuffer(raw, dtype=np.float32).reshape(-1, 2).copy()

# ---- cues from the single source of truth
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "src", "constants.js")).read()
cues = {k: [int(x) for x in v.split(",") if x.strip()] for k, v in
        re.findall(r"(\w+):\s*\[([\d,\s]+)\]", src.split("export const CUES")[1].split("};")[0])}
vo_lines = {"vo_hook": 14, "vo_cards": 140, "vo_phone": 384, "vo_lock": 604, "vo_brand": 706}
print("cues", cues)

mix = np.zeros((N, 2), np.float32)
duck_hits = []   # (start_sample, end_sample, depth_db)

def place(buf, frame, gain, wrap=True, duck=None):
    s = int(round(frame / FPS * SR))
    for off in (0, -N) if wrap else (0,):
        a = s + off
        lo, hi = max(a, 0), min(a + len(buf), N)
        if hi > lo: mix[lo:hi] += buf[lo - a:hi - a] * gain
    if duck: duck_hits.append((s, min(s + int(duck[0] * SR), N), duck[1]))

sfx_gain = {"sub_drop": 0.95, "swish": 0.55, "click": 0.9}
sfx_duck = {"sub_drop": (0.9, -10), "swish": (0.45, -10), "click": (0.18, -10)}
VO_ONLY = os.environ.get('VO_ONLY') == '1'
for name, frames in ([] if VO_ONLY else cues.items()):
    buf = load(name)
    for fr in frames: place(buf, fr, sfx_gain[name], duck=sfx_duck[name])

# ---- voice-over: the owner records their own. Slots are fixed; with VO_DIR set we place + duck, without it the bed stays clean.
VO_SLOTS = {"vo_hook": (8, 105), "vo_cards": (140, 300), "vo_phone": (384, 540), "vo_lock": (604, 700), "vo_brand": (698, 885)}
vo_dir = os.environ.get("VO_DIR")
if vo_dir:
    for name, (a, b) in VO_SLOTS.items():
        p = os.path.join(vo_dir, name + ".wav")
        if not os.path.exists(p): continue
        raw = subprocess.check_output(["ffmpeg", "-v", "error", "-i", p, "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"])
        buf = np.frombuffer(raw, dtype=np.float32).reshape(-1, 2).copy()
        place(buf, a, 1.0, wrap=False, duck=(len(buf) / SR + 0.1, -6))

# ---- music bed
loop = load("beat_loop")
bed = np.tile(loop, (int(np.ceil((N + SR) / len(loop))) + 1, 1))
x = int(0.25 * SR)
body = bed[:N + x]
head = body[:x] * np.sin(np.linspace(0, np.pi / 2, x))[:, None]
tail = body[N:N + x] * np.cos(np.linspace(0, np.pi / 2, x))[:, None]
music = body[:N].copy(); music[:x] = head + tail            # seam: end flows into start
env = np.ones(N, np.float32)
for s, e, db in duck_hits:
    g = 10 ** (db / 20)
    a = max(s - int(0.004 * SR), 0)
    env[a:e] = np.minimum(env[a:e], g)
# smooth envelope (attack ~8 ms, release ~220 ms) circularly
def smooth(e, ms_a, ms_r):
    out = np.empty_like(e); cur = 1.0
    ca, cr = np.exp(-1 / (SR * ms_a / 1000)), np.exp(-1 / (SR * ms_r / 1000))
    for _ in range(2):  # two passes so the circular start is settled
        for i in range(len(e)):
            c = ca if e[i] < cur else cr
            cur = c * cur + (1 - c) * e[i]; out[i] = cur
    return out
env = smooth(env, 8, 220)
if not VO_ONLY: mix += music * env[:, None] * 0.55

# ---- fades, limiter, write
mix *= (1.0 if VO_ONLY else 0.62)
peak = np.abs(mix).max()
mix = np.tanh(mix * 0.9) / np.tanh(0.9) if peak > 1.6 else mix
out = os.path.join(A, "mix.wav")
pcm = (np.clip(mix, -1, 1) * 32767).astype(np.int16)
with wave.open(out, "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
print("mix peak", float(peak), "->", out)
