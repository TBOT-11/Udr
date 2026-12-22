"""python3 scripts/finish.py <workdir>: average the shutter positions, add the sound, encode both versions and the cover."""
import cv2, glob, os, subprocess, sys, numpy as np
from concurrent.futures import ThreadPoolExecutor
W = sys.argv[1]; NAME = sys.argv[2] if len(sys.argv) > 2 else 'party-udaipur-reel'; COVER = int(sys.argv[3]) if len(sys.argv) > 3 else 236; MIX = sys.argv[4] if len(sys.argv) > 4 else 'mix'; F = W + '/final'; os.makedirs(F, exist_ok=True); os.makedirs('out', exist_ok=True)
yy, xx = np.mgrid[0:1920, 0:1080].astype(np.float32)
def between(a, b, out, dis):
    """Fill the gap between two shutter positions with flow-warped in-betweens, so the blur is a smear and not five ghosts."""
    g = [cv2.resize(cv2.cvtColor(x, cv2.COLOR_BGR2GRAY), (540, 960), interpolation=cv2.INTER_AREA) for x in (a, b)]
    up = lambda f: cv2.resize(f, (1080, 1920)) * 2
    fw, bw = up(dis.calc(g[0], g[1], None)), up(dis.calc(g[1], g[0], None))
    n = int(np.clip(np.ceil(np.percentile(np.hypot(fw[..., 0], fw[..., 1]), 99) / 2.5), 1, 8))
    lin = lambda x: LUT[x]
    A, B = lin(a), lin(b); acc = np.zeros_like(A)
    for i in range(n):
        k = i / n
        if i == 0: acc += A; continue
        p = cv2.remap(A, xx - fw[..., 0] * k, yy - fw[..., 1] * k, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        q = cv2.remap(B, xx - bw[..., 0] * (1 - k), yy - bw[..., 1] * (1 - k), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        acc += p * (1 - k) + q * k
    out += acc / n
LUT = ((np.arange(256) / 255) ** 2.2).astype(np.float32)
def one(f):
    o = f'{F}/{f:04d}.jpg'; p = [f'{W}/base/f{f:07.3f}.jpeg'] + sorted(glob.glob(f'{W}/blur/f{f:03d}.*.jpeg'))
    a = [cv2.imread(x) for x in p]
    if len(a) == 1: r = a[0]
    else:
        dis = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); acc = np.zeros((1920, 1080, 3), np.float32)
        for x, y in zip(a, a[1:]): between(x, y, acc, dis)
        r = np.clip((acc / (len(a) - 1)) ** (1 / 2.2) * 255 + .5, 0, 255).astype(np.uint8)
    cv2.imwrite(o, r, [cv2.IMWRITE_JPEG_QUALITY, 97]); return len(p)
cv2.setNumThreads(1)
with ThreadPoolExecutor(4) as ex: n = list(ex.map(one, range(570)))
print('frames', len(n), 'blurred', sum(k > 1 for k in n))
def enc(wav, out): subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', '30', '-i', f'{F}/%04d.jpg', '-i', wav, '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-maxrate', '14M', '-bufsize', '20M', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:a', 'aac', '-b:a', '320k', '-t', '19', '-movflags', '+faststart', out], check=True)
enc(f'out/{MIX}.wav', f'out/{NAME}.mp4')
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'out/{NAME}.mp4', '-i', f'out/{MIX}_nomusic.wav', '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '320k', '-t', '19', '-movflags', '+faststart', f'out/{NAME}-no-music.mp4'], check=True)
subprocess.run(['cp', f'{F}/{COVER:04d}.jpg', 'out/cover.jpg' if COVER == 236 else f'out/{NAME}-cover.jpg'], check=True)
