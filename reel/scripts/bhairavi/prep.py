"""python3 prep.py <workDir> <name>  -> public/bh/<name>.jpg + <name>_m.png  (R sun plasma, G silk and hair sway, B sky drift, separate <name>_d.jpg depth)"""
import cv2, sys, numpy as np, torch, os; from PIL import Image; os.environ['HF_HUB_OFFLINE'] = '1'
from transformers import SamModel, SamProcessor, AutoModelForDepthEstimation as DM, AutoImageProcessor as DP
W, n = sys.argv[1:3]; torch.set_num_threads(2); a = cv2.imread(f'{W}/{sys.argv[3]}'); h, w = a.shape[:2]; f = 1024 / max(h, w); s = cv2.resize(a, None, fx=f, fy=f, interpolation=cv2.INTER_AREA); H, V = s.shape[:2]; im = Image.fromarray(s[..., ::-1])
# points and circles are fractions of the plate: person on/off points, sun (cx, cy, r in widths), still = ellipse kept perfectly steady
HANDS = [(.30, .455, .13, .12), (.90, .71, .14, .11), (.09, .30, .15, .13), (.90, .33, .17, .13)]
C = dict(open=dict(on=[(.5, .35), (.5, .75), (.5, .1), (.2, .75), (.8, .75)], off=[(.06, .05), (.95, .06)], sun=(.50, .262, .465), still=[(.51, .31, .22, .24)]),
 hands=dict(on=[(.5, .22), (.5, .5), (.3, .42), (.87, .73), (.5, .8), (.09, .27), (.9, .3)], off=[(.2, .12), (.8, .12), (.03, .1)], sun=(.495, .155, .347), still=[(.52, .19, .20, .16)] + HANDS),
 back=dict(on=[(.5, .70), (.5, .73)], off=[(.5, .3), (.5, .85), (.1, .7)], sun=(.497, .247, .35), still=[(.5, .665, .09, .07), (.5, .745, .3, .03)]),
 KEY=dict(on=[(.32, .75), (.30, .57), (.34, .47), (.12, .65), (.45, .85)], off=[(.03, .4), (.6, .55), (.8, .8)], sun=(.86, .10, .35), still=[(.34, .56, .13, .14), (.47, .69, .06, .08)]),
 yogi=dict(on=[(.45, .3), (.45, .5), (.6, .72), (.35, .7)], off=[(.8, .2), (.1, .3), (.2, .92)], sun=(-9, 0, .1), still=[(.45, .3, .2, .16), (.55, .55, .3, .16), (.85, .63, .15, .08)]),
 ruby=dict(on=[(.05, .3)], off=[(.5, .5)], sun=(-9, 0, .1), still=[(.5, .5, 9, 9)]), throne=dict(on=[(.5, .5)], off=[(.5, .1)], sun=(-9, 0, .1), still=[(.5, .5, 9, 9)]), ghat=dict(on=[(.5, .58)], off=[(.5, .1)], sun=(-9, 0, .1), still=[(.5, .5, 9, 9)]))[n]
P = SamProcessor.from_pretrained('facebook/sam-vit-base'); M = SamModel.from_pretrained('facebook/sam-vit-base').eval(); q = C['on'] + C['off']
x = P(im, input_points=[[[[u * V, v * H] for u, v in q]]], input_labels=[[[1] * len(C['on']) + [0] * len(C['off'])]], return_tensors='pt')
with torch.no_grad(): o = M(**x)
ms = P.image_processor.post_process_masks(o.pred_masks, x['original_sizes'], x['reshaped_input_sizes'])[0][0].numpy(); k = int(o.iou_scores[0, 0].argmax()); per = ms[k].astype(np.uint8); per = cv2.morphologyEx(per, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8)); print(n, 'person', per.mean(), o.iou_scores[0, 0].tolist())
yy, xx = np.mgrid[0:H, 0:V].astype(np.float32); cx, cy, r = C['sun']; d = np.hypot(xx - cx * V, yy - cy * H) / (r * V); g = s.astype(np.float32) / 255; L = g.max(2); R, G, B = g[..., 2], g[..., 1], g[..., 0]
fire = np.clip((R - .45) * 3, 0, 1); ps = cv2.GaussianBlur(cv2.dilate(per, np.ones((7, 7))).astype(np.float32), (0, 0), 4)
sun = np.clip((1.22 - d) * 5, 0, 1) * (1 - ps) * np.clip(fire + (d < 1), 0, 1)
if n == 'yogi': sun = cv2.GaussianBlur(np.clip((R - .5) * 3, 0, 1) * np.clip((R - B * 1.5 - .25) * 4, 0, 1) * (1 - ps) * (xx < V * .33) * (yy > H * .25) * (yy < H * .68), (0, 0), 3)  # the red fire along the spine
if n in ('KEY', 'back'): sun = np.maximum(sun, cv2.GaussianBlur(fire * np.clip(G * 3 - .3, 0, 1), (0, 0), 2) * (1 - ps) * (yy < H * (.62 if n == 'KEY' else .6)))
st = np.ones((H, V), np.float32)
for ex, ey, ew, eh in C['still']: st *= np.clip((np.sqrt(((xx - ex * V) / (ew * V)) ** 2 + ((yy - ey * H) / (eh * H)) ** 2) - 1) * 1.8, 0, 1)
red = np.clip((R - np.maximum(G, B) - .12) * 4, 0, 1); hair = np.clip((.42 - L) * 4, 0, 1); near = cv2.GaussianBlur(cv2.dilate(per, np.ones((41, 41))).astype(np.float32), (0, 0), 12)
sway = near * st * np.clip(red * (.35 if n in ('open', 'hands') else 1) + hair * (.9 if n in ('open', 'hands') else .2), 0, 1); sway = cv2.GaussianBlur(sway, (0, 0), 9)
sky = np.clip((H * {'KEY': .66, 'back': .60}.get(n, 0) - yy) / (H * .12), 0, 1) * (1 - ps) * (1 - np.clip(sun, 0, 1))
if n == 'KEY': pil = np.clip((V * .19 - xx) / (V * .02), 0, 1) ; sky *= 1 - pil; sun *= 1 - pil * 1.
if n == 'back': pil = ((xx < V * .22) & (yy > H * .15)).astype(np.float32); pil = cv2.GaussianBlur(pil, (0, 0), 5); sky *= 1 - pil; sun *= 1 - pil
m = np.dstack([sky, sway, cv2.GaussianBlur(sun, (0, 0), 3)]); cv2.imwrite(f'public/bh/{n}_m.png', (m.clip(0, 1) * 255).astype(np.uint8))
z = DP.from_pretrained('depth-anything/Depth-Anything-V2-Small-hf'); D = DM.from_pretrained('depth-anything/Depth-Anything-V2-Small-hf').eval()
with torch.no_grad(): dp = D(**z(images=im, return_tensors='pt')).predicted_depth[0].numpy()
dp = cv2.resize(dp, (V, H), interpolation=cv2.INTER_CUBIC); dp = (dp - dp.min()) / np.ptp(dp); dp = cv2.GaussianBlur(cv2.dilate(dp, np.ones((9, 9))), (0, 0), 5); cv2.imwrite(f'public/bh/{n}_d.jpg', (dp * 255).astype(np.uint8), [1, 95])
cv2.imwrite(f'public/bh/{n}.jpg', a, [1, 95]); v = np.hstack([s, (m.clip(0, 1) * 255).astype(np.uint8), cv2.merge([(dp * 255).astype(np.uint8)] * 3)]); cv2.imwrite(f'{W}/pv_{n}.jpg', cv2.resize(v, None, fx=.6, fy=.6))
