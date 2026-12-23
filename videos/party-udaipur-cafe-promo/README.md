# Party Udaipur: one free café promotion

18.4 s seamless loop, 1080x1920, 60 fps, real-time-3D style. Separate from the Dwaar site in this repo.

- `film.js`: the whole film (three.js). Physically based materials, HDRI sky, planar reflections, soft shadows, depth of field, bloom, motion blur. `seek(t)` renders any moment.
- `python3 fetch3d.py` downloads the scanned models, materials and skies into `assets/3d` (about 100 MB, not in git).
- `npm i three esbuild opentype.js`, then `npx esbuild film.js --bundle --minify --outfile=film.bundle.js`
- `node render.mjs stills <dir> 0,7.2,14.6` for checks; `node render.mjs frames out/frames 0 1104` for the film (resumable).
- `python3 mix.py` builds `out/mix.wav` (needs numpy, scipy, ffmpeg).
- Encode: `ffmpeg -framerate 60 -i out/frames/f_%04d.jpg -i out/mix.wav -vf "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" -c:v libx264 -preset medium -crf 16 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 320k -movflags +faststart out/party-udaipur-master.mp4`

Credits: models, materials and skies from [Poly Haven](https://polyhaven.com) (CC0); [three.js](https://threejs.org) (MIT); voice by ElevenLabs ("Bhavesh", made on a free plan: non-commercial use with attribution, see their terms); sounds from [SFX Kit](https://github.com/wyzowl/sfx-kit) (CC0); Anton (OFL). Music is synthesised in `mix.py`.
