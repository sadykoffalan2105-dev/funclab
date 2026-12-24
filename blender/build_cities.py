"""usage: blender -b --factory-startup --python build_cities.py -- OUT keys export[,atlas,samples] | poster,res,samples,(C|E)[T]"""
import sys, os, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fl_cities import *
from fl_folk import crowd
a = sys.argv[sys.argv.index('--') + 1:]; out, keys, mode = a[0], a[1].split(','), a[2].split(',')
BG = dict(toshkent='12A0A6', margilon='F2AC2A', raboti='1A3A9C', urganch='12A0A6', buxoro='F2AC2A', xiva='CB2840', samarqand='1A3A9C', shahrisabz='12A0A6', moynoq='1A3A9C')
VIEW = dict(buxoro=((5.6, -13.4, 8.2), (0, -.1, 1.75)), xiva=((5.6, -13.2, 8.2), (0, -.1, 1.6)), toshkent=((5.6, -13.2, 8.2), (0, -.1, 1.6)))
for k in keys:
    t = time.time(); reset(); root, keep, poster = CITIES[k]()
    if mode[0] == 'export':
        for o in list(descend(root)):
            for md in list(o.modifiers): bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier=md.name)
        fewer_materials(root); tag_pop(root, keep); merge_static(root, keep); orient(root, keep); pl = finish(root); top = empty('Scene'); root.parent = top; pl.parent = top; n = tris(top)
        pop_attr(pl.data, (0, 0, 0, 0)); bake_shade(top, keep, int(mode[1]) if len(mode) > 1 else 1024, int(mode[2]) if len(mode) > 2 else 96)
        export(top, os.path.join(out, f'city_{k}.glb')); print('CITY', k, n, 'tris', round(time.time() - t, 1), 's', flush=True); continue
    _, res, smp, eng = mode; p = empty('Poster'); poster(p); crowd(k, p); finish(root, (p,)); transparent = eng.endswith('T')
    studio(BG[k], res=(int(res), int(res)), samples=int(smp), engine='CYCLES' if eng[0] == 'C' else 'BLENDER_EEVEE', transparent=transparent, strength=.9, sun=3.0)
    v = VIEW.get(k, ((5.6, -12.9, 8.0), (0, -.1, 1.25))); camera(*v, 57); bpy.context.scene.frame_set(9)
    shot(os.path.join(out, f'city_{k}.' + ('webp' if transparent else 'png')), transparent); print('POSTER', k, round(time.time() - t, 1), 's', flush=True)
