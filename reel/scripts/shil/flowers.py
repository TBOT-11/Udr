"""python3 scripts/shil/flowers.py <uploads dir> <preview dir>: lift single flower heads out of the bouquet photo with Segment Anything."""
import cv2, glob, sys, numpy as np, torch
from transformers import SamModel, SamProcessor
im = cv2.imread(glob.glob(sys.argv[1] + '/87c2b1ef*')[0]); k = im.shape[1] / 1500; rgb = cv2.cvtColor(im, cv2.COLOR_BGR2RGB)
P = SamProcessor.from_pretrained('facebook/sam-vit-base'); M = SamModel.from_pretrained('facebook/sam-vit-base').eval()
F = [([660, 605, 1065, 1030], [[700, 780], [860, 660], [1010, 830], [860, 970], [866, 810]]), ([585, 1025, 970, 1435], [[640, 1160], [780, 1090], [900, 1180], [780, 1340], [785, 1175]]), ([1045, 275, 1390, 715], [[1090, 480], [1190, 330], [1310, 560], [1190, 620], [1185, 468]]), ([495, 160, 850, 465], [[560, 260], [700, 200], [800, 280], [660, 390]]), ([1220, 205, 1500, 470], [[1300, 300], [1450, 330], [1390, 310], [1380, 390]]), ([230, 940, 530, 1140], [[290, 1050], [380, 1000], [480, 1030], [370, 1090]])]
out = []
for i, (b, pts) in enumerate(F):
    x = P(rgb, input_boxes=[[[v * k for v in b]]], input_points=[[[[a * k, c * k] for a, c in pts]]], input_labels=[[[1] * len(pts)]], return_tensors='pt')
    with torch.no_grad(): r = M(**x)
    ms = P.image_processor.post_process_masks(r.pred_masks, x['original_sizes'], x['reshaped_input_sizes'])[0][0].numpy(); m = ms[int(r.iou_scores[0, 0].argmax())].astype(np.uint8)
    e = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15)); m = cv2.morphologyEx(cv2.morphologyEx(m, cv2.MORPH_CLOSE, e), cv2.MORPH_OPEN, e); cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); m[:] = 0; cv2.drawContours(m, [max(cs, key=cv2.contourArea)], -1, 1, -1); m = cv2.erode(m, np.ones((3, 3), np.uint8))
    ys, xs = np.nonzero(m); s = int(max(np.ptp(xs), np.ptp(ys)) * 1.06); cx, cy = (xs.min() + xs.max()) // 2, (ys.min() + ys.max()) // 2; T = np.float32([[1, 0, s / 2 - cx], [0, 1, s / 2 - cy]])
    a = cv2.GaussianBlur(cv2.warpAffine(m * 255, T, (s, s)), (0, 0), 1.1); c = cv2.warpAffine(im, T, (s, s)); o = cv2.resize(np.dstack([c, a]), (640, 640), interpolation=cv2.INTER_CUBIC)
    cv2.imwrite(f'public/shil/flower{i}.webp', o, [cv2.IMWRITE_WEBP_QUALITY, 92]); q = o[..., 3:] / 255.; out.append((o[..., :3] * q + 60 * (1 - q)).astype(np.uint8))
cv2.imwrite(sys.argv[2] + '/flw.jpg', np.vstack([np.hstack(out[:3]), np.hstack(out[3:])]))
