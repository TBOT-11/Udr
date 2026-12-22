"""Voice-over via Microsoft Edge neural TTS (edge-tts). Each line -> 48k stereo WAV, silence trimmed."""
import asyncio, os, subprocess, certifi
certifi.where = lambda: '/root/.ccr/ca-bundle.crt'   # trust the sandbox proxy CA (verification stays ON)
import edge_tts
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "public", "assets")
VOICE = "en-IN-PrabhatNeural"
LINES = {   # name: (text, start_frame)
  "vo_hook":  ("Udaipur... tonight?", 14),
  "vo_cards": ("Parties, events, shop offers.", 140),
  "vo_phone": ("Book tickets. Pick four.", 384),
  "vo_lock":  ("Ticket on your phone.", 604),
  "vo_brand": ("Party Udaipur. Link coming soon.", 706),
}
async def main():
    for name, (text, _) in LINES.items():
        mp3 = os.path.join(OUT, "_raw", name + ".mp3")
        for attempt in range(6):
            try:
                await edge_tts.Communicate(text, VOICE, rate="+22%", proxy=os.environ.get("HTTPS_PROXY")).save(mp3)
                break
            except Exception as e:
                print("  retry", name, attempt, type(e).__name__); await asyncio.sleep(3 * (attempt + 1))
        else:
            raise SystemExit("TTS failed for " + name)
        subprocess.run(["ffmpeg","-y","-loglevel","error","-i",mp3,"-af",
          "silenceremove=start_periods=1:start_threshold=-45dB,loudnorm=I=-16:TP=-1.5","-ar","48000","-ac","2",
          os.path.join(OUT, name + ".wav")], check=True)
        print("ok", name)
asyncio.run(main())
