"""python3 scripts/shil/art.py <uploads dir>: cut the 27 painted birds, the flowers and the framed painting out of the photos."""
import cv2, glob, json, sys, numpy as np
U = sys.argv[1]; O = 'public/shil/'; ph = lambda n: cv2.imread(glob.glob(f'{U}/{n}*')[0])
def rect(im, pts, W, H):
    k = im.shape[1] / 1500; M = cv2.getPerspectiveTransform(np.float32(pts) * k, np.float32([[0, 0], [W, 0], [W, H], [0, H]])); return cv2.warpPerspective(im, M, (W, H), flags=cv2.INTER_LANCZOS4)
W, H = 1080, 3400
t = rect(ph('d7ac61ab'), [[556, 50], [1099, 56], [1106, 1786], [545, 1796]], W, H)
t = np.clip(t.astype(np.float32) * 1.12, 0, 255); t = np.clip(t + .5 * (t - cv2.GaussianBlur(t, (0, 0), 2.2)), 0, 255).astype(np.uint8)
B = [(132,204,240,370),(384,146,510,260),(760,122,660,250),(934,266,860,390),(386,562,460,710),(768,560,710,690),(126,642,230,760),(936,768,830,920),(350,968,430,1100),(786,1096,680,1210),(126,1120,230,1270),(926,1322,830,1440),(280,1490,400,1620),(960,1546,860,1620),(692,1654,670,1800),(118,1736,180,1850),(946,1902,840,2030),(280,2046,370,2220),(708,2184,640,2290),(104,2318,190,2440),(924,2356,790,2520),(320,2624,400,2770),(828,2668,690,2790),(120,2864,180,3010),(922,2964,820,3110),(122,3236,270,3270),(952,3194,840,3290)]
lab = cv2.cvtColor(cv2.bilateralFilter(t, 9, 40, 9), cv2.COLOR_BGR2LAB).astype(np.float32); hsv = cv2.cvtColor(t, cv2.COLOR_BGR2HSV)
E = lambda r: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1)); allm = np.zeros((H, W), np.uint8); meta = []; yy, xx = np.mgrid[0:H, 0:W]
def comp(m, x, y):
    n, l = cv2.connectedComponents(m.astype(np.uint8)); w = l[max(0, y - 14):y + 14, max(0, x - 14):x + 14]; w = w[w > 0]; return l == np.bincount(w).argmax() if len(w) else np.zeros_like(m, bool)
for i, (hx, hy, bx, by) in enumerate(B):
    c = np.median(lab[by - 14:by + 14, bx - 14:bx + 14].reshape(-1, 3), 0); d = np.hypot(lab[..., 1] - c[1], lab[..., 2] - c[2]); near = np.hypot(xx - (hx + bx) / 2, yy - (hy + by) / 2) < 330
    body = comp(cv2.morphologyEx(((d < 24) & near & (hsv[..., 1] > 90) & (hsv[..., 2] > 60)).astype(np.uint8), cv2.MORPH_OPEN, E(5)), bx, by)
    white = (hsv[..., 1] < 85) & (hsv[..., 2] > 100) & (np.hypot(xx - hx, yy - hy) < 92) & (cv2.dilate(body.astype(np.uint8), E(1)) == 0)
    n, l = cv2.connectedComponents(cv2.morphologyEx(white.astype(np.uint8), cv2.MORPH_OPEN, E(2))); ring = np.zeros((H, W), np.uint8)
    for j in range(1, n):
        q = l == j; ys, xs = np.nonzero(q)
        if len(xs) > 150 and np.hypot(xs - hx, ys - hy).min() < 40: ring |= q.astype(np.uint8)
    cs, _ = cv2.findContours(ring, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); core = max(cs, key=cv2.contourArea); (cx, cy), r = cv2.minEnclosingCircle(core); head = np.zeros((H, W), np.uint8)
    if r > 66 or i == 26: cx, cy, r = hx, hy, 40; core = cv2.ellipse2Poly((hx, hy), (40, 38), 0, 0, 360, 6)[:, None]
    cv2.drawContours(head, [cv2.convexHull(core)], -1, 1, -1)
    # the white collar between head and body
    ty, tx = np.nonzero(body); nb = np.argmin(np.hypot(tx - cx, ty - cy)); collar = white & (np.hypot(xx - tx[nb], yy - ty[nb]) < 62); link = np.zeros((H, W), np.uint8); cv2.line(link, (int(cx), int(cy)), (int(.7 * tx[nb] + .3 * bx), int(.7 * ty[nb] + .3 * by)), 1, 30)
    red = (np.hypot(lab[..., 1] - 178, lab[..., 2] - 155) < 36) & (hsv[..., 1] > 110) & (hsv[..., 2] > 60) & ~cv2.dilate(body.astype(np.uint8), E(5)).astype(bool)
    n, l = cv2.connectedComponents(cv2.morphologyEx(red.astype(np.uint8), cv2.MORPH_OPEN, E(3))); hd = cv2.distanceTransform(1 - head, cv2.DIST_L2, 5); beak = np.zeros((H, W), bool); best = None
    for j in np.unique(l[(hd < 26)]):
        if j == 0: continue
        q = l == j; A = q.sum(); far = hd[q].max()
        if 120 < A < 4200 and far < 75 and (best is None or A > best): best = A; beak = q
    m = (body | (head > 0) | collar | beak | (link > 0)).astype(np.uint8)
    if beak.any(): ys, xs = np.nonzero(beak); cv2.line(m, (int(cx), int(cy)), (int(xs.mean()), int(ys.mean())), 1, 16)
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, E(8)) | body.astype(np.uint8) | (cv2.erode(beak.astype(np.uint8), E(1))); m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, E(6)); m = cv2.dilate(m, E(7)); m = comp(m, int(cx), int(cy)).astype(np.uint8)
    cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); m[:] = 0; cv2.drawContours(m, cs, -1, 1, -1); allm |= m
    ys, xs = np.nonzero(m); x0, x1, y0, y1 = xs.min() - 6, xs.max() + 7, ys.min() - 6, ys.max() + 7
    # sprite is turned so the beak end points up (+y): flight direction = tail -> head
    bys, bxs = np.nonzero(body); far = np.argmax(np.hypot(bxs - cx, bys - cy)); ax = np.array([cx - bxs[far], cy - bys[far]]); ang = np.arctan2(ax[0], -ax[1])
    S = 512; k = S / 560; mx, my = (x0 + x1) / 2, (y0 + y1) / 2; M = cv2.getRotationMatrix2D((mx, my), np.degrees(ang), k); M[:, 2] += [S / 2 - mx, S / 2 - my]
    # solid colour under the cut edge, so no yellow fringe
    a = cv2.GaussianBlur(cv2.warpAffine(cv2.dilate(m, E(2)) * 255, M, (S, S), flags=cv2.INTER_CUBIC), (0, 0), .9); rgb = cv2.warpAffine(t, M, (S, S), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    cv2.imwrite(f'{O}bird{i:02d}.webp', np.dstack([rgb, a]), [cv2.IMWRITE_WEBP_QUALITY, 92]); q = M @ np.array([tx[nb], ty[nb], 1.]); g = M @ np.array([bxs.mean(), bys.mean(), 1.]); meta.append(dict(x=float(mx), y=float(my), a=float(ang), s=560, nx=float(q[0] / S), ny=float(q[1] / S), bx=float(g[0] / S), top=float((M[1, 0] * bxs + M[1, 1] * bys + M[1, 2]).min() / S), bot=float((M[1, 0] * bxs + M[1, 1] * bys + M[1, 2]).max() / S)))
json.dump(meta, open('src/shil/birds.json', 'w'))
# the canvas without its birds: hatch where the paint was, trunk where the branch was
hole = cv2.erode(allm, E(1)); black = ((hsv[..., 2] < 62) & (hole == 0)).astype(np.float32); solid = cv2.erode(cv2.morphologyEx(black.astype(np.uint8), cv2.MORPH_CLOSE, E(1)), E(9)); solid = cv2.dilate(solid, E(9))
rng = np.random.default_rng(4); hat = np.zeros((H, W, 3), np.float32); base = np.array([66, 168, 226.]); wob = np.cumsum(rng.normal(0, .05, (H, 1)), 0)
u = xx + 5 * np.sin(yy / 210.) + 3 * np.sin(yy / 57. + xx / 90.); f = (u / 15.5) % 1; n = cv2.GaussianBlur(rng.normal(size=(H, W)).astype(np.float32), (0, 0), 7) * 6; ink = np.clip((np.abs(f - .5) - .15 - .05 * n) * 6, 0, 1)
hat = base * (1 - .0) * np.clip(ink, .09, 1)[..., None] * (1 + .10 * n[..., None])
weave = (t.astype(np.float32).mean(2) - cv2.GaussianBlur(t, (0, 0), 3).astype(np.float32).mean(2))
dist = cv2.distanceTransform((solid == 0).astype(np.uint8), cv2.DIST_L2, 5)
e = t.astype(np.float32); hs = cv2.GaussianBlur(hole.astype(np.float32), (0, 0), 1.5)[..., None]; e = e * (1 - hs) + np.clip(hat, 0, 255) * hs
cv2.imwrite(O + 'tree_empty.jpg', np.clip(e, 0, 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 93]); cv2.imwrite(O + 'tree.jpg', t, [cv2.IMWRITE_JPEG_QUALITY, 93])
p = rect(ph('27996d83'), [[290, 124], [1071, 114], [1290, 1800], [268, 1922]], 960, 2000); cv2.imwrite(O + 'shiva.jpg', p, [cv2.IMWRITE_JPEG_QUALITY, 93])
v = t.copy(); v[allm > 0] = v[allm > 0] // 2 + np.array([127, 0, 127], np.uint8); cv2.imwrite(sys.argv[2] + '/art1.jpg', np.hstack([cv2.resize(x, (432, 1360)) for x in (v, e.astype(np.uint8), t)] + [cv2.resize(p, (653, 1360))]))
s = []; 
for i in range(27): b = cv2.imread(f'{O}bird{i:02d}.webp', -1).astype(np.float32); a = b[..., 3:] / 255; s.append(cv2.resize((b[..., :3] * a + np.array([180, 180, 180.]) * (1 - a)).astype(np.uint8), (200, 200)))
s.append(s[0] * 0); cv2.imwrite(sys.argv[2] + '/art2.jpg', np.vstack([np.hstack(s[r * 7:r * 7 + 7]) for r in range(4)]))
