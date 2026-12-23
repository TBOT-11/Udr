"""Downloads the CC0 Poly Haven scans used by the film into assets/3d (not kept in git)."""
import json,os,subprocess,sys
H=os.path.dirname(os.path.abspath(__file__))+'/assets/3d'
HDRI={'qwantani_dusk_2_puresky':'2k','warm_restaurant_night':'4k'}
TEX={k:'2k' for k in ['white_sandstone_blocks_02','sandstone_blocks_08','red_sandstone_pavement','marble_01','stone_tiles_02','cobblestone_floor_08','white_plaster_rough_01','medieval_wood']}
MOD={k:'1k' for k in ['brass_diya_lantern','tea_set_01','gallinera_table','gallinera_chair','potted_plant_01','potted_plant_02','potted_plant_04','Lantern_01','standing_chalkboard_01','brass_candleholders','lantern_chandelier_01','planter_pot_clay']}
def get(u,p):
    if os.path.exists(p) and os.path.getsize(p):return
    os.makedirs(os.path.dirname(p),exist_ok=True);subprocess.run(['curl','-sSf','-m','120','--retry','3','-o',p,u],check=True)
def files(k):return json.loads(subprocess.run(['curl','-sSf','-m','30','--retry','3','https://api.polyhaven.com/files/'+k],capture_output=True,check=True).stdout)
for k,r in HDRI.items():get(files(k)['hdri'][r]['hdr']['url'],f'{H}/{k}.hdr')
for k,r in TEX.items():
    f=files(k)
    for m,n in(('Diffuse','diff'),('nor_gl','nor'),('arm','arm')):
        if m in f:get(f[m][r]['jpg']['url'],f'{H}/tex/{k}_{n}.jpg')
        else:print('missing',k,m)
for k,r in MOD.items():
    g=files(k)['gltf'][r]['gltf'];get(g['url'],f'{H}/{k}/{k}.gltf')
    for n,v in g['include'].items():
        if n.startswith('/') or '..' in n:sys.exit('odd path '+n)
        get(v['url'],f'{H}/{k}/{n}')
