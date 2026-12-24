"""usage: blender -b --factory-startup --python preview_chars.py -- OUT_DIR iks|igrek clip:frame:yaw[,clip:frame:yaw...] [res]   -> ch_<who>_<n>.png"""
import sys, os, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fl_chars import *
a = sys.argv[sys.argv.index('--') + 1:]; out, who, L = a[0], a[1], a[2].split(','); res = int(a[3]) if len(a) > 3 else 620; reset(); t = time.time()
c = iks() if who == 'iks' else igrek(); print('BUILT', who, round(time.time() - t, 1), 's', sum(len(p.vertices) - 2 for o in bpy.data.objects if o.type == 'MESH' for p in o.data.polygons), 'tris', flush=True)
(animate_iks if who == 'iks' else animate_igrek)(c); print('MOVES', round(time.time() - t, 1), flush=True); studio('D6E2FA', res=(res, res), samples=24, strength=.95, sun=3.0)
camera((0, -7.6, 2.2), (.1, 0, 1.1), 84) if who == 'iks' else camera((0, -7.6, 1.6), (.1, 0, .1), 62)
for i, q in enumerate(L):
    clip, f, yaw = q.split(':'); play(c['root'], clip); c['root'].rotation_euler = (0, 0, radians(float(yaw))); bpy.context.scene.frame_set(int(f)); shot(os.path.join(out, f'ch_{who}_{i}.png'))
