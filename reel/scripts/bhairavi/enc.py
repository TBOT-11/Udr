"""python3 enc.py <modelDir> <outDir> [names]  -> prompt embeddings, so the text encoder and the image model never share memory"""
import sys, torch; sys.path.insert(0, __file__.rsplit('/', 1)[0]); from frames import P
from transformers import AutoModelForCausalLM, AutoTokenizer; from diffusers import Flux2KleinPipeline as F
M, O = sys.argv[1:3]; names = sys.argv[3].split(',') if len(sys.argv) > 3 else list(P)
te = AutoModelForCausalLM.from_pretrained(M + '/text_encoder', dtype=torch.bfloat16).eval(); tk = AutoTokenizer.from_pretrained(M + '/tokenizer')
pipe = F.from_pretrained(M, text_encoder=te, tokenizer=tk, transformer=None, vae=None)
for n in names:
    with torch.no_grad(): e = pipe.encode_prompt(P[n][0], device='cpu')[0]
    torch.save(e.to(torch.bfloat16).clone(), f'{O}/{n}.pt'); print(n, tuple(e.shape), flush=True)
