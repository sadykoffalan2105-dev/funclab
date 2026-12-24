"""usage: blender -b --factory-startup --python build_chars.py -- OUT export|poses [name,name]"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fl_chars import *
a = sys.argv[sys.argv.index('--') + 1:]; out, mode = a[0], a[1]; only = a[2].split(',') if len(a) > 2 else None
WHO = dict(iks=(iks, animate_iks), igrek=(igrek, animate_igrek))
if mode == 'export':
    for nm in only or WHO:
        reset(); fn, an = WHO[nm]; c = fn(); an(c); bpy.context.scene.frame_set(1); export(c['root'], os.path.join(out, nm + '.glb'), True); print('TRIS', nm, sum(len(p.vertices) - 2 for o in bpy.data.objects if o.type == 'MESH' for p in o.data.polygons), flush=True)
else:
    P = dict(  # name: (character, clip, frame, yaw)
        iks_hello=('iks', 'Hello', 31, -58), iks_think=('iks', 'Think', 50, -40), iks_joy=('iks', 'Joy', 6, -48), iks_walk=('iks', 'Walk', 8, -28), iks_sad=('iks', 'Sad', 20, -50), iks_dance=('iks', 'Dance', 9, -60),
        igrek_fly=('igrek', 'Fly', 6, -32), igrek_glide=('igrek', 'Glide', 20, -56), igrek_clap=('igrek', 'Clap', 40, -38))
    last = None
    for nm, (who, clip, fr, yaw) in P.items():
        if only and nm not in only: continue
        if who != last: reset(); fn, an = WHO[who]; c = fn(); an(c); last = who; studio(res=(600, 600), samples=64, transparent=True, strength=.95, sun=3.0); camera((0, -7.6, 2.3), (.06, 0, 1.1), 86) if who == 'iks' else camera((0, -7.6, 1.5), (.02, 0, .1), 68)
        play(c['root'], clip); c['root'].rotation_euler = (0, 0, radians(yaw)); bpy.context.scene.frame_set(fr); bpy.context.scene.camera.data.lens = 60; fit(c['root']); shot(os.path.join(out, nm + '.webp'), True)
