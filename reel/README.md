# Party Udaipur reel

19 s, 1080x1920, 30 fps, 120 BPM (one beat = 15 frames, every cut is on a beat). Rendered on CPU.

- `out/party-udaipur-reel.mp4`: with the original dhol track
- `out/party-udaipur-reel-no-music.mp4`: sound effects only, for adding a trending track inside Instagram
- `out/cover.jpg`, `CAPTION.md`

## Story and hooks

| Time | Hook | What happens |
|---|---|---|
| 0:00 | "Goa plan cancelled." | The excuses slam in on the beat, one answer: "good." The whole chat falls into Lake Pichola |
| 0:04 | "Guess the city." | Italy? Spain? Udaipur rises behind City Palace |
| 0:09 | | 6 pm, 9 pm, 11 pm through carved arches |
| 0:12 | "Wait for midnight." | Music stops, one clock ticks, 12:00, fireworks, 2027 |
| 0:16 | | The chat returns: "Udaipur chalein?", Rohit rejoins, "Send this to your Goa group." |

## Rebuild

```bash
npm install
pip install numpy scipy soundfile librosa opencv-python-headless
export CHROME=/path/to/chrome-headless-shell   # optional, Remotion finds its own otherwise
python3 audio/mix.py
node scripts/render.mjs base work/base
node scripts/render.mjs blur work/blur
python3 scripts/finish.py work
```

`npm run studio` opens it for live editing. Copy, timing and colours are in `src/time.ts` and the top of `src/World.ts`.

## What came from where

Code running in the film: Remotion, three.js, React Three Fiber and pmndrs/react-postprocessing (bloom, tone mapping, lens fringing, vignette, grain).

Rules and technique followed, no code copied: motionmaxxing (one idea, built world, no page furniture, cut on motion), claude-remotion-skill (springs, layers, render then look then fix), video-shotcraft (beat grid, sound placement, CC0 sourcing). The other cloned repos (motion-graphics-skill, iart-ai motion-skills, charlie947 motion-graphics-skills, reanimate, cinema-skills, manim-skills) were reviewed or available but contribute no code.

## Credits and licences

- City Palace aerial: "Evening view, City Palace, Udaipur" by Geri, Biel, CC BY-SA 2.0. City Palace at night: "Ambrai Ghat Night Life" by Imsourabh1996, CC BY-SA 4.0. Lake Palace: "Lake Palace Beauty" by Shivani28g, CC BY-SA 4.0. All Wikimedia Commons; cut out, graded and animated. Share-alike applies, so keep the credit line in the caption.
- Rooftop, drink, DJ and fireworks clips: Pexels licence. They are stock, not filmed in Udaipur.
- Sounds: Freesound, all CC0: 418780, 712286 (dhol), 50623, 524524 (splash), 117617, 158727 (fireworks), 264377, 451354 (crowd), 42139 (clock), 760370, 879790 (message). Kick, bass, tumbi, claps and impacts are synthesised in `audio/mix.py`.
- Fonts: Rozha One and Inter, SIL OFL.
- Remotion is free for individuals and companies of up to three people; larger companies need a licence.
