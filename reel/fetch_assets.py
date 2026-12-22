"""Fetch real (non-synthetic) assets for the Party Udaipur reel.
- Logo: the live site.
- Audio: real recorded/produced samples from the 'Drum Loop 9' pack on archive.org
  (tagged Public Domain Mark by the uploader). Wikimedia Commons was tried first but rate-limits
  this network entirely (HTTP 429), so archive.org is the source.
All audio -> 48 kHz stereo WAV, leading silence trimmed, loudness-normalised."""
import json, os, subprocess, sys, time, urllib.parse, urllib.request

UA = "PartyUdaipurReel/1.0 (promo video asset fetch)"
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "public", "assets")
RAW = os.path.join(OUT, "_raw"); os.makedirs(RAW, exist_ok=True)
PACK = "drum-loop-9"
FILES = {
  "sub_drop":  "4 Sub Drops/Sub Drops Short/Sub Drop Short 1 (C).wav",
  "click":     "4 Snaps/Snap 1.wav",
  "swish":     "11 Sweep Transitions/Sweep Transition 1.wav",
  "beat_loop": "XLNT-Skrilla - Perc Loop 01 - House Groove - 124bpm.wav",
}
MAXLEN = {"sub_drop": 3.0, "click": 0.6, "swish": 1.4, "beat_loop": 40}

def get(url, tries=5):
    for i in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=90) as r:
                return r.read()
        except Exception as e:
            print(f"  retry {i+1}: {e}", flush=True); time.sleep(4 * (i + 1))
    raise RuntimeError("failed " + url)

def dur(p):
    return float(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration","-of","default=nw=1:nk=1",p]))

def main():
    logo = os.path.join(OUT, "logo.png")
    open(os.path.join(RAW, "logo.orig"), "wb").write(get("https://party-udaipur.udaipur-dwaar.workers.dev/logo.png"))
    # the site serves a 128px JPEG under a .png name: re-encode to a true PNG
    subprocess.run(["ffmpeg","-y","-loglevel","error","-i",os.path.join(RAW,"logo.orig"),"-frames:v","1",logo], check=True)
    print("logo ok", os.path.getsize(logo), "bytes")
    credits = {"pack": f"https://archive.org/details/{PACK}", "licence": "Public Domain Mark 1.0 (as tagged by uploader)"}
    for name, path in FILES.items():
        raw = os.path.join(RAW, name + ".wav")
        url = f"https://archive.org/download/{PACK}/" + urllib.parse.quote(path)
        open(raw, "wb").write(get(url))
        dst = os.path.join(OUT, name + ".wav")
        af = ("silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.005,"
              "loudnorm=I=-14:TP=-1.5:LRA=11")
        subprocess.run(["ffmpeg","-y","-loglevel","error","-i",raw,"-t",str(MAXLEN[name]),"-af",af,"-ar","48000","-ac","2",dst], check=True)
        d = dur(dst)
        if d <= 0.05: sys.exit(f"{name}: zero duration")
        credits[name] = {"source_file": path, "duration_s": round(d, 3)}
        print(f"{name} OK {d:.2f}s", flush=True)
    json.dump(credits, open(os.path.join(OUT, "CREDITS.json"), "w"), indent=2)
    print("all assets ready")
main()
