"""Pictures of the eight show drones for the phone of a pupil: one strip, transparent. usage: blender -b --factory-startup --python nx_dronpic.py -- OUT"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from nx_kit import *
from nx_live import ldrone

COLS = ['c5f04a', 'ffc02e', 'ff7a62', '4fd3dd', '8fb2ff', 'ffffff', 'ff9ad5', 'ffa94d']
out = sys.argv[sys.argv.index('--') + 1]; reset(); root = empty('Pics')
for i, c in enumerate(COLS):
    d = ldrone(root, ((i - 3.5) * 1.5, 0, 0)); d.rotation_euler = (radians(8), radians(-7), radians(24))
    for o in descend(d):
        if o.type == 'MESH' and any('gloss' in m.name for m in o.data.materials):
            for q in o.data.color_attributes['Col'].data: q.color = lin(c)
daylight((1920, 240), 48, sun=(42, 8, -30), transparent=True, energy=3.0); s = bpy.context.scene
cam = bpy.data.objects.new('C', bpy.data.cameras.new('C')); s.collection.objects.link(cam); cam.data.type = 'ORTHO'; cam.data.ortho_scale = 12; cam.location = (0, -10, 6.2); cam.rotation_euler = (radians(58), 0, 0); s.camera = cam
shot(os.path.join(out, 'dron.png'))
