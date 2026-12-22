"""python3 scripts/shil/clips.py <uploads dir>: the parts of the festival footage below (or without) the burned-in titles, as frame sequences."""
import glob, os, subprocess, sys
U = sys.argv[1]; O = 'public/shil/clips'; os.makedirs(O, exist_ok=True); g = lambda n: glob.glob(f'{U}/{n}*')[0]
A, B, C, D, E = g('7667bdb3'), g('ec940c72'), g('82b1d5e6'), g('ece61c81'), g('ea5397e0')
# name: file, start, frames, source fps to read, crop
for n, (f, ss, k, fps, crop) in {
    'rider': (A, .15, 40, 30, '1080:1080:0:515'), 'face': (B, 2.12, 40, 30, '700:700:0:382'), 'jump': (B, 8.13, 44, 30, '700:698:10:384'),
    'hats': (C, 29.2, 70, 60, '700:700:40:20'), 'hats2': (C, 34.6, 50, 60, '700:700:200:20'), 'pots': (A, 6.95, 50, 30, '1080:1080:0:515'), 'gold': (A, 22.3, 50, 30, '1080:1080:0:515'), 'horse': (A, 4.65, 50, 30, '1080:1080:0:515'),
    'men': (A, 17.25, 44, 30, '1080:1080:0:515'), 'gate': (B, .05, 60, 30, '700:698:10:384')}.items():
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(ss), '-i', f, '-vf', f'fps={fps},crop={crop},scale=768:768:flags=lanczos,unsharp=5:5:0.5', '-frames:v', str(k), '-q:v', '3', f'{O}/{n}_%03d.jpg'], check=True)
