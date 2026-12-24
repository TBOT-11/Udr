"""Bhairavi yantra as an engraved plate: downward triangle + bindu, lotus petals, gated earth square (bhupura).
   public/bh/yantra.png  R = channel depth, G = time the molten gold arrives (0 outer gate .. 1 bindu), B = hammer marks"""
import cv2, numpy as np
N = 3072; A = np.full((N, N), 1.0, np.float32); D = np.full((N, N), 1e3, np.float32); c = N / 2; rng = np.random.default_rng(5)
def line(pts, w, t0, t1, closed=False, k=N / 2048):
    """draw a polyline; the flow runs along it from t0 to t1"""
    w *= k; p = np.array(pts, float) * c + c; p = np.vstack([p, p[:1]]) if closed else p; seg = np.hypot(*np.diff(p, axis=0).T); L = np.r_[0, np.cumsum(seg)]; n = int(L[-1] / 3); s = np.linspace(0, L[-1], n); x, y = np.interp(s, L, p[:, 0]), np.interp(s, L, p[:, 1]); R = int(w * 3)
    for i in range(n):
        x0, y0 = int(x[i]) - R, int(y[i]) - R; X0, Y0, X1, Y1 = max(0, x0), max(0, y0), min(N, x0 + 2 * R), min(N, y0 + 2 * R)
        if X1 <= X0 or Y1 <= Y0: continue
        yy, xx = np.mgrid[Y0:Y1, X0:X1]; d = np.hypot(xx - x[i], yy - y[i]) / w; m = d < D[Y0:Y1, X0:X1]; D[Y0:Y1, X0:X1][m] = d[m]; A[Y0:Y1, X0:X1][m] = t0 + (t1 - t0) * s[i] / L[-1]
def sq(r, g, h):  # square with four T-gates
    q = [(-g, -r), (-g, -r - h * .5), (-g * 1.9, -r - h * .5), (-g * 1.9, -r - h), (g * 1.9, -r - h), (g * 1.9, -r - h * .5), (g, -r - h * .5), (g, -r), (r, -r)]; o = []
    for k in range(4): a = k * np.pi / 2; o += [(x * np.cos(a) - y * np.sin(a), x * np.sin(a) + y * np.cos(a)) for x, y in q]
    return o
for i, (r, w) in enumerate(((.80, 7), (.755, 5), (.715, 5))): line(sq(r, .15 - .02 * i, .12), w, .0 + .03 * i, .30 + .03 * i, True)
th = np.linspace(-np.pi / 2, 1.5 * np.pi, 181); circ = lambda r: np.c_[np.cos(th) * r, np.sin(th) * r]
for i, r in enumerate((.665, .64)): line(circ(r), 5, .22 + .02 * i, .42)
def petals(n, r0, r1, w, t0, t1):
    for k in range(n):
        a = 2 * np.pi * (k + .5) / n - np.pi / 2; h = np.pi / n; u = np.linspace(0, 1, 40); L = [((r0 + (r1 - r0) * v), a - h * (1 - v ** 2.2)) for v in u]; M = [((r0 + (r1 - r0) * v), a + h * (1 - v ** 2.2)) for v in u]
        for S in (L, M): line([(r * np.cos(b), r * np.sin(b)) for r, b in S], w, t1, t0)
petals(16, .52, .635, 4, .34, .46); line(circ(.515), 5, .42, .54); petals(8, .37, .51, 5, .46, .58); line(circ(.365), 6, .52, .64)
tri = lambda r: [(np.cos(a) * r, np.sin(a) * r) for a in (np.pi / 2, np.pi / 2 + 2 * np.pi / 3, np.pi / 2 + 4 * np.pi / 3)]  # y grows down: apex points down
line(tri(.335), 10, .60, .84, True); line(tri(.23), 6, .72, .90, True)
yy, xx = np.mgrid[0:N, 0:N]; r = np.hypot(xx - c, yy - c) / c; b = r / .034; m = b < D; D[m] = b[m]; A[m] = .93 + .05 * b[m].clip(0, 1); 
H = np.clip(1.25 - D, 0, 1); H = H * H * (3 - 2 * H); A = np.where(D < 6, A, 1)
A = cv2.GaussianBlur(A, (0, 0), 1.2); B = np.zeros((N, N), np.float32)
for _ in range(2700):  # hammered copper: overlapping shallow dents
    x, y, q = rng.uniform(0, N), rng.uniform(0, N), rng.uniform(40, 92); X0, Y0, X1, Y1 = int(max(0, x - q)), int(max(0, y - q)), int(min(N, x + q)), int(min(N, y + q)); g = np.mgrid[Y0:Y1, X0:X1]; d = np.hypot(g[1] - x, g[0] - y) / q; B[Y0:Y1, X0:X1] = np.where(d < 1, B[Y0:Y1, X0:X1] * .55 + .45 * (1 - (1 - d ** 2)), B[Y0:Y1, X0:X1])
S = cv2.GaussianBlur(H * 1., (0, 0), 1)
cv2.imwrite('public/bh/yantra.png', np.dstack([B, A, S]).clip(0, 1) * 255)
cv2.imwrite('public/bh/yglow.png', np.dstack([cv2.GaussianBlur(H, (0, 0), 69) * 3.2, cv2.GaussianBlur(A * (H + 1e-4), (0, 0), 69) / cv2.GaussianBlur(H + 1e-4, (0, 0), 69), cv2.GaussianBlur(H, (0, 0), 21) * 1.6])[::6, ::6].clip(0, 1) * 255)
