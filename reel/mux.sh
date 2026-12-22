#!/usr/bin/env bash
# Mux silent Remotion render + mixed audio -> final MP4 (1080x1920, 60fps, H.264 yuv420p, 48 kHz AAC)
set -euo pipefail
cd "$(dirname "$0")"
python3 mix_audio.py
ffmpeg -y -loglevel error -i out/video_silent.mp4 -i public/assets/mix.wav \
  -map 0:v -map 1:a -vf "scale=in_range=full:out_range=tv,format=yuv420p" -c:v libx264 -preset slow -crf 14 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -af "loudnorm=I=-14:TP=-1.0:LRA=11,aresample=48000" \
  -c:a aac -b:a 256k -ar 48000 -ac 2 -t 15 -movflags +faststart party_udaipur_master.mp4
ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate,pix_fmt,sample_rate,channels,duration,nb_frames -of default=nw=1 party_udaipur_master.mp4
