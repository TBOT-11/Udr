"""python3 scripts/shil/refs.py <uploads dir> <preview dir>: dancers, jali window and the Fateh Sagar hills."""
import cv2, glob, sys, numpy as np, torch
from transformers import SamModel, SamProcessor
U = sys.argv[1]; ph = lambda n: cv2.imread(glob.glob(f'{U}/{n}*')[0]); O = 'public/shil/'; w = lambda n, im: cv2.imwrite(O + n, im, [cv2.IMWRITE_WEBP_QUALITY, 93])
E = lambda r: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1)); prev = []
def show(o, h=700): q = o[..., 3:] / 255.; v = (o[..., :3] * q + np.array([90, 60, 90]) * (1 - q)).astype(np.uint8); prev.append(cv2.resize(v, (int(v.shape[1] * h / v.shape[0]), h)))
P = SamProcessor.from_pretrained('facebook/sam-vit-base'); M = SamModel.from_pretrained('facebook/sam-vit-base').eval()
D = [('e5f5c2f1', [488, 680, 648, 988], [[520, 735], [530, 790], [545, 850], [550, 950], [605, 732], [560, 780]]), ('e5f5c2f1', [1108, 724, 1286, 1046], [[1135, 755], [1150, 810], [1175, 900], [1180, 1010], [1235, 778], [1180, 830]]), ('e5f5c2f1', [1708, 720, 1895, 1062], [[1745, 750], [1755, 820], [1770, 900], [1780, 1020], [1842, 780], [1800, 820]]), ('e3d21c84', [1110, 700, 1325, 1026], [[1245, 735], [1240, 800], [1230, 900], [1225, 990], [1165, 778], [1290, 980]])]
NEG = {0: [[540, 690], [575, 715], [590, 830], [596, 870], [500, 690]], 1: [[1262, 735]], 3: [[1300, 740], [1295, 830], [1300, 900], [1270, 740], [1285, 780], [1280, 860]]}
for i, (n, b, pts) in enumerate(D):
    im = ph(n); k = im.shape[1] / 2000; x0, y0, x1, y1 = [int(v * k) for v in b]; pad = int(60 * k); X, Y = max(0, x0 - pad), max(0, y0 - pad); c = im[Y:y1 + pad, X:x1 + pad]; up = 3 if k < 1.3 else 2
    if i == 0: print('photo', im.shape)
    c = cv2.resize(c, None, fx=up, fy=up, interpolation=cv2.INTER_LANCZOS4); f = lambda q: [(q[0] * k - X) * up, (q[1] * k - Y) * up]
    x = P(cv2.cvtColor(c, cv2.COLOR_BGR2RGB), input_boxes=[[f(b[:2]) + f(b[2:])]], input_points=[[[f(p) for p in pts + NEG.get(i, [])]]], input_labels=[[[1] * len(pts) + [0] * len(NEG.get(i, []))]], return_tensors='pt')
    with torch.no_grad(): r = M(**x)
    ms = P.image_processor.post_process_masks(r.pred_masks, x['original_sizes'], x['reshaped_input_sizes'])[0][0].numpy(); m = ms[int(r.iou_scores[0, 0].argmax()) if i in (0, 3) else int(np.argmax([q.sum() for q in ms]))].astype(np.uint8)
    m = cv2.morphologyEx(cv2.morphologyEx(m, cv2.MORPH_CLOSE, E(6)), cv2.MORPH_OPEN, E(9)); n_, l, st, _ = cv2.connectedComponentsWithStats(m); m = (l == 1 + st[1:, 4].argmax()).astype(np.uint8); m = cv2.erode(m, E(1)); ys, xs = np.nonzero(m)
    c = cv2.bilateralFilter(c, 7, 14, 3); c = np.clip(c.astype(np.float32) + .7 * (c.astype(np.float32) - cv2.GaussianBlur(c, (0, 0), 2.5)), 0, 255).astype(np.uint8)
    o = np.dstack([c, cv2.GaussianBlur(m * 255, (0, 0), 1.4)])[ys.min():ys.max() + 1, max(0, xs.min() - 4):xs.max() + 5]; w(f'dancer{i}.webp', o); show(o); print(o.shape)
# jali: the white openings become real holes
j = ph('8574cfb6'); g = cv2.cvtColor(j, cv2.COLOR_BGR2GRAY).astype(np.float32); k = j.shape[1] / 1500; a = 255 - np.clip((cv2.GaussianBlur(g, (0, 0), 1.0) - 120) / 90, 0, 1) * 255; a[int(1300 * k):] = 255
jj = np.clip(j.astype(np.float32) * 1.7 + 6, 0, 150).astype(np.uint8); o = np.dstack([jj, a.astype(np.uint8)]); w('jali.webp', o); show(o); print('jali', o.shape)
# hills: everything between the sky and the shore road
h = ph('669901c8'); k = h.shape[1] / 2000; y1 = int(1112 * k); c = h[int(380 * k):y1]; hs = cv2.cvtColor(c, cv2.COLOR_BGR2HSV).astype(np.float32); lab = cv2.cvtColor(cv2.GaussianBlur(c, (0, 0), 1.2), cv2.COLOR_BGR2LAB).astype(np.float32); H, W = c.shape[:2]
gc = np.full((H, W), cv2.GC_PR_BGD, np.uint8); xs = np.arange(W) / k; ridge = np.interp(xs, [0, 160, 290, 440, 540, 640, 725, 850, 1000, 1200, 1500, 1800, 2000], [1020, 965, 885, 795, 768, 790, 832, 785, 720, 610, 520, 440, 425]) * k - 380 * k; yy = np.mgrid[0:H, 0:W][0]
gc[yy < ridge - 26 * k] = cv2.GC_BGD; gc[yy > ridge + 0 * k] = cv2.GC_PR_FGD; gc[yy > ridge + 22 * k] = cv2.GC_FGD; sm = cv2.resize(c, None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA); g2 = cv2.resize(gc, (sm.shape[1], sm.shape[0]), interpolation=cv2.INTER_NEAREST); cv2.grabCut(sm, g2, None, np.zeros((1, 65)), np.zeros((1, 65)), 4, cv2.GC_INIT_WITH_MASK)
m = cv2.resize(((g2 == 1) | (g2 == 3)).astype(np.uint8) * 255, (W, H), interpolation=cv2.INTER_CUBIC); o = np.dstack([c, cv2.GaussianBlur(m, (0, 0), 1)]); w('hills.webp', o); show(o); print('hills', o.shape)
cv2.imwrite(sys.argv[2] + '/refs.jpg', np.hstack(prev))
