# C2D creator collab reel

19.2 s seamless loop, 1080x1920, 60 fps. Separate from the Dwaar site in this repo.

- `index.html`: the whole film. `seek(t)` draws any moment. Preview (no sound): open `index.html#play`.
- `node render.mjs stills <dir> 0,7.4,18` for checks; `node render.mjs video pic.mkv 4` for the picture (4 sub-frames per frame give real motion blur).
- `python3 mix.py` builds `out/mix.wav` (needs numpy, scipy, ffmpeg).
- Encode: `ffmpeg -i pic.mkv -i out/mix.wav -vf "noise=alls=4:allf=t,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" -c:v libx264 -preset slow -crf 16 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 320k -movflags +faststart out/c2d-collab-master.mp4`

Credits: voice by ElevenLabs ("Liam", made on a free plan: non-commercial use with attribution, see their terms); sounds from [SFX Kit](https://github.com/wyzowl/sfx-kit) (CC0); [GSAP](https://gsap.com); Barlow Condensed (OFL). Music is synthesised in `mix.py`. The logo belongs to C2D.

The 67 MB master is not in git; rebuild it with the commands above.
