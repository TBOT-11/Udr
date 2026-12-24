"""python3 scripts/bhairavi/finish.py <workdir>: motion blur from the extra shutter positions, then a 1080p file for Instagram and a 4K master."""
import cv2, glob, os, subprocess, sys, numpy as np; from concurrent.futures import ThreadPoolExecutor
sys.argv, W = ['x', sys.argv[1]], sys.argv[1]; src = open('scripts/finish.py').read(); exec(src[src.index('yy, xx ='):src.index('def one(f)')])
for d in ('hd', 'uhd'): os.makedirs(f'{W}/{d}', exist_ok=True)
Q = [cv2.IMWRITE_JPEG_QUALITY, 97]; cv2.setNumThreads(1)
def one(f):
    if os.path.exists(f'{W}/uhd/{f:04d}.jpg'): return 0
    b = cv2.imread(f'{W}/base/f{f:07.3f}.jpeg'); h = cv2.resize(b, (1080, 1920), interpolation=cv2.INTER_AREA); s = sorted(glob.glob(f'{W}/blur/f{f:03d}.*.jpeg'))
    if s:
        a = [h] + [cv2.imread(x) for x in s]; dis = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); acc = np.zeros((1920, 1080, 3), np.float32)
        for x, y in zip(a, a[1:]): between(x, y, acc, dis)
        r = np.clip((acc / (len(a) - 1)) ** (1 / 2.2) * 255 + .5, 0, 255).astype(np.uint8)
        # keep the 4K detail wherever the picture is not actually smeared
        d = cv2.GaussianBlur(cv2.absdiff(r, h).max(2).astype(np.float32), (0, 0), 5); k = np.clip((d - 3) / 9, 0, 1)[..., None]; k = cv2.resize(k, (2160, 3840))[..., None]
        b = (cv2.resize(r, (2160, 3840), interpolation=cv2.INTER_CUBIC) * k + b * (1 - k) + .5).astype(np.uint8); h = r
    cv2.imwrite(f'{W}/hd/{f:04d}.jpg', h, Q); cv2.imwrite(f'{W}/uhd/{f:04d}.jpg', b, Q); return len(s) > 0
if __name__ == '__main__':
    with ThreadPoolExecutor(4) as ex: n = list(ex.map(one, range(720)))
    print('blurred', sum(n))
    def enc(d, wav, out, crf, rate): subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', '24', '-i', f'{W}/{d}/%04d.jpg', '-i', wav, '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', crf, '-maxrate', rate, '-bufsize', rate, '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:a', 'aac', '-b:a', '320k', '-t', '30', '-movflags', '+faststart', out], check=True)
    enc('hd', 'out/bhairavi.wav', 'out/maa-bhairavi-reel.mp4', '17', '16M')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', 'out/maa-bhairavi-reel.mp4', '-i', 'out/bhairavi_novoice.wav', '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '320k', '-t', '30', '-movflags', '+faststart', 'out/maa-bhairavi-reel-no-voice.mp4'], check=True)
    subprocess.run(['cp', f'{W}/hd/0388.jpg', 'out/maa-bhairavi-cover.jpg'], check=True)
