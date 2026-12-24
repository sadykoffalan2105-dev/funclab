"""The function machine alone, on a transparent background. usage: blender -b --factory-startup --python render_machine.py -- OUT_DIR"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fl_cities import *
from bpy_extras.object_utils import world_to_camera_view
out = sys.argv[sys.argv.index('--') + 1]
reset(); root, keep, poster = CITIES['toshkent'](); m = bpy.data.objects['Machine']; keepers = set(descend(m)) | {m, root}
for o in list(bpy.data.objects):
    if o not in keepers: bpy.data.objects.remove(o, do_unlink=True)
studio('12A0A6', res=(1000, 860), samples=64, engine='BLENDER_EEVEE', transparent=True)
camera((1.35, -9.2, 2.35), (.93, -.85, 1.08), 100); sc = bpy.context.scene; bpy.context.view_layer.update()
from mathutils import Vector
for n, p in (('funnel', (.38, -.85, G + 1.7)), ('dial', (.38, -1.32, G + .72)), ('chute', (2.02, -.85, G + .42)), ('floor', (2.3, -.95, G)), ('left', (-.1, -1.28, G)), ('right', (1.48, -1.28, G))):
    v = world_to_camera_view(sc, sc.camera, Vector(p)); print('PT', n, round(v.x, 4), round(1 - v.y, 4))
shot(os.path.join(out, 'machine.webp'), True)
