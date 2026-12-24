"""Quick look at a city. usage: blender -b --factory-startup --python preview.py -- OUT_DIR keys [res] [samples]"""
import sys, os, time, traceback
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fl_cities import *
a = sys.argv[sys.argv.index('--') + 1:]; out, keys = a[0], a[1].split(','); res = int(a[2]) if len(a) > 2 else 900; smp = int(a[3]) if len(a) > 3 else 20
for k in keys:
    t = time.time(); reset()
    try:
        root, keep, poster = CITIES[k](); p = empty('Poster'); poster(p); merge_static(p, ()) if k != 'raboti' else None; pl = finish(root, (p,)); n = tris(root)
        studio('DCE5F8', res=(res, res), samples=smp); camera((4.2, -12.9, 7.4), (0, -.1, 1.45), 57); bpy.context.scene.frame_set(9); print('TRIS', k, n, 'objects', len(bpy.data.objects), flush=True); shot(os.path.join(out, f'pv_{k}.png'))
        print('CITY', k, round(time.time() - t, 1), 's', flush=True)
    except Exception: traceback.print_exc()
