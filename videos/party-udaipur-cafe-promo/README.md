# Party Udaipur: one free café promotion

18.4 s seamless loop, 1080x1920, 60 fps. Separate from the Dwaar site in this repo.

- `index.html`: the whole film, drawn in code. `seek(t)` draws any moment. Silent preview: open `index.html#play`.
- `node render.mjs stills <dir> 0,7.5,17.6` for checks; `node render.mjs video out/pic.mkv 4` for the picture (4 sub-frames per frame give real motion blur).
- `python3 mix.py` builds `out/mix.wav` (needs numpy, scipy, ffmpeg).
- Encode: `ffmpeg -i out/pic.mkv -i out/mix.wav -vf "noise=alls=4:allf=t,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" -c:v libx264 -preset medium -crf 16 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 320k -movflags +faststart out/party-udaipur-master.mp4`

Credits: voice by ElevenLabs ("Bhavesh", made on a free plan: non-commercial use with attribution, see their terms); sounds from [SFX Kit](https://github.com/wyzowl/sfx-kit) (CC0); Anton and Poppins (OFL). Style guided by the silkscreen-poster notes in [lemo-opuscar](https://github.com/lemomo-ai/lemo-opuscar). Music is synthesised in `mix.py`.

The master is not in git; rebuild it with the commands above.
