"""python3 gen.py <modelDir> <workDir> <keyart> name:seed[:WxH] ...  -> <workDir>/<name>_<seed>.png (a ref named X uses <workDir>/X.png)"""
import sys, time, torch; sys.path.insert(0, __file__.rsplit('/', 1)[0]); from frames import P; from PIL import Image
from diffusers import Flux2KleinPipeline as F, Flux2Transformer2DModel as T
M, O, KEY = sys.argv[1:4]; torch.set_num_threads(4)
tr = T.from_pretrained(M + '/transformer', torch_dtype=torch.bfloat16); pipe = F.from_pretrained(M, transformer=tr, text_encoder=None, tokenizer=None, torch_dtype=torch.bfloat16); pipe.vae.to(torch.float32) if False else None
for j in sys.argv[4:]:
    a = j.split(':'); n, s = a[0], int(a[1]); w, h = map(int, (a[2] if len(a) > 2 else '864x1536').split('x')); t = time.time()
    refs = [Image.open(KEY if r == 'KEY' else f'{O}/{r}.png').convert('RGB') for r in P[n][1]]
    for r in refs: r.thumbnail((1024, 1024) if w > 600 else (640, 640))
    im = pipe(image=refs or None, prompt_embeds=torch.load(f'{O}/{n}.pt'), width=w, height=h, num_inference_steps=4, guidance_scale=1.0, generator=torch.Generator().manual_seed(s)).images[0]
    im.save(f'{O}/{n}_{s}.png'); print(n, s, f'{time.time() - t:.0f}s', flush=True)
