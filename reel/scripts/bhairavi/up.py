"""python3 up.py in.png out.png <finalHeight> [strength]  Real-ESRGAN x4 in tiles, then blended with the original so skin and silk keep their real grain"""
import sys, cv2, numpy as np, torch; from spandrel import ModelLoader
m = ModelLoader().load_from_file('/root/models/up/esr.pth').eval().model.to(torch.bfloat16); a = cv2.imread(sys.argv[1]); H = int(sys.argv[3]); k = float(sys.argv[4]) if len(sys.argv) > 4 else .75; torch.set_num_threads(4)
h, w = a.shape[:2]; o = np.zeros((h * 4, w * 4, 3), np.float32); wt = np.zeros((h * 4, w * 4, 1), np.float32); T, V = 288, 24
for y in range(0, h, T - 2 * V):
    for x in range(0, w, T - 2 * V):
        y0, x0 = max(0, min(y, h - T)), max(0, min(x, w - T)); p = a[y0:y0 + T, x0:x0 + T]
        with torch.no_grad(): r = m(torch.from_numpy(p[..., ::-1].copy()).permute(2, 0, 1)[None].to(torch.bfloat16) / 255)[0].float().clamp(0, 1).permute(1, 2, 0).numpy()[..., ::-1] * 255
        g = np.ones(r.shape[:2], np.float32); g = np.pad(g[8:-8, 8:-8], 8); g = cv2.GaussianBlur(g, (0, 0), 24)[..., None] + 1e-4
        o[y0 * 4:y0 * 4 + r.shape[0], x0 * 4:x0 * 4 + r.shape[1]] += r * g; wt[y0 * 4:y0 * 4 + r.shape[0], x0 * 4:x0 * 4 + r.shape[1]] += g
o /= wt; W = round(w * H / h); b = cv2.resize(a, (W, H), interpolation=cv2.INTER_LANCZOS4).astype(np.float32); o = cv2.resize(o, (W, H), interpolation=cv2.INTER_AREA)
cv2.imwrite(sys.argv[2], np.clip(o * k + b * (1 - k), 0, 255).astype(np.uint8)); print(W, H)
