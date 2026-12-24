"""python3 scripts/bhairavi/parts.py  -> cuts the temple bells out of the two sun plates (bell_<n>.png + clean plate) and maps the yantra lines into pieces (src/bh/cells.json)"""
import cv2, json, os, shutil, numpy as np, torch; from PIL import Image; os.environ['HF_HUB_OFFLINE'] = '1'
from transformers import SamModel, SamProcessor
torch.set_num_threads(4); P = SamProcessor.from_pretrained('facebook/sam-vit-base'); M = SamModel.from_pretrained('facebook/sam-vit-base').eval(); out = {}; pv = []
# in pixels of the 941x1672 originals: crop, bell body box, chain (x, top y, half width)
B = dict(KEY=((20, 440, 260, 760), (66, 586, 186, 732), (125, 478, 13)), back=((20, 430, 260, 740), (60, 572, 187, 708), (121, 468, 13)))
for n, (cr, bx, ch) in B.items():
    src = f'public/bh/{n}_whole.jpg'
    if not os.path.exists(src): shutil.copy(f'public/bh/{n}.jpg', src)
    a = cv2.imread(src); k = a.shape[1] / 941; x0, y0, x1, y1 = [int(v * k) for v in cr]; c = a[y0:y1, x0:x1].copy(); im = Image.fromarray(c[..., ::-1]); q = [[(v - (cr[0], cr[1])[i % 2]) * k for i, v in enumerate(bx)]]
    x = P(im, input_boxes=[q], return_tensors='pt')
    with torch.no_grad(): o = M(**x)
    ms = P.image_processor.post_process_masks(o.pred_masks, x['original_sizes'], x['reshaped_input_sizes'])[0][0].numpy(); body = ms[int(o.iou_scores[0, 0].argmax())].astype(np.uint8)
    x = P(im, input_boxes=[[[(ch[0] - ch[2] - cr[0]) * k, (ch[1] - cr[1]) * k, (ch[0] + ch[2] - cr[0]) * k, (bx[1] + 12 - cr[1]) * k]]], return_tensors='pt')
    with torch.no_grad(): o = M(**x)
    ms = P.image_processor.post_process_masks(o.pred_masks, x['original_sizes'], x['reshaped_input_sizes'])[0][0].numpy(); chain = ms[int(o.iou_scores[0, 0].argmax())].astype(np.uint8); yy, xx = np.mgrid[0:c.shape[0], 0:c.shape[1]]
    chain &= ((abs(xx - (ch[0] - cr[0]) * k) < (ch[2] + 3) * k) & (yy > (ch[1] - cr[1]) * k) & (yy < (bx[1] + 14 - cr[1]) * k)).astype(np.uint8)
    m = cv2.morphologyEx(body | chain, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8)); al = cv2.GaussianBlur(cv2.erode(m, np.ones((3, 3))).astype(np.float32), (0, 0), 1.3)
    hole = cv2.dilate(m, np.ones((int(9 * k) | 1,) * 2)); s = .25; f = cv2.inpaint(cv2.resize(c, None, fx=s, fy=s, interpolation=cv2.INTER_AREA), (cv2.resize(hole, None, fx=s, fy=s) > 0).astype(np.uint8), 5, cv2.INPAINT_TELEA)
    f = cv2.resize(f, (c.shape[1], c.shape[0]), interpolation=cv2.INTER_CUBIC).astype(np.float32); f = cv2.GaussianBlur(f, (0, 0), 7); g = c.astype(np.float32); f += np.random.default_rng(3).normal(0, 2.2, f.shape)
    w = cv2.GaussianBlur(hole.astype(np.float32), (0, 0), 4)[..., None]; w = np.clip(w * 2, 0, 1) * 1.; clean = (g * (1 - w) + f * w).clip(0, 255).astype(np.uint8); d = a.copy(); d[y0:y1, x0:x1] = clean; cv2.imwrite(f'public/bh/{n}.jpg', d, [1, 95])
    cv2.imwrite(f'public/bh/bell_{n}.png', np.dstack([c, (al * 255).clip(0, 255).astype(np.uint8)])); H, W = a.shape[:2]
    out[n] = dict(box=[x0 / W, 1 - y1 / H, (x1 - x0) / W, (y1 - y0) / H], piv=[ch[0] / 941, 1 - ch[1] / 1672]); print(n, m.mean(), out[n])
    pv.append(cv2.resize(np.hstack([c, clean, (c * al[..., None]).astype(np.uint8)]), (1080, 480)))
y = cv2.imread('public/bh/yantra.png'); G = 56; N = y.shape[0]; h = N // G; cells = []   # file channels: hammer, arrival, line
for j in range(G):
    for i in range(G):
        t = y[int(j * N / G):int((j + 1) * N / G), int(i * N / G):int((i + 1) * N / G)].astype(np.float32) / 255; w = t[..., 2]
        if w.max() > .3: cells += [i, j, round(float((t[..., 1] * w).sum() / w.sum()), 3)]
json.dump(dict(grid=G, cells=cells, bell=out), open('src/bh/cells.json', 'w'), separators=(',', ':')); print('pieces', len(cells) // 3); cv2.imwrite(os.environ['PV'], np.vstack(pv))
