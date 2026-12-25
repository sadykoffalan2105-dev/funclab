"""Things that move in every city: cars, a bus, trains, a plane, a drone, a boat. One file for the whole site.
usage: blender -b --factory-startup --python nx_things.py -- OUT export | look"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from nx_kit import *
import nx_kit
from nx_cities import one_skin, APART


def plane(parent, name='Plane', s=1.0, loc=(0, 0, 0)):
    """a passenger plane that looks to +X, two units long"""
    e = empty(name, loc, parent); e.scale = (s,) * 3; k = 14; st = [(-1, .035, .1), (-.82, .075, .07), (-.55, .115, .02), (-.2, .125, 0), (.55, .125, 0), (.78, .105, -.01), (.93, .06, -.03), (1, .012, -.04)]; V = [(x, r * cos(2 * pi * j / k), z + r * sin(2 * pi * j / k)) for x, r, z in st for j in range(k)]; F = [(i * k + j, (i + 1) * k + j, (i + 1) * k + (j + 1) % k, i * k + (j + 1) % k)[::-1] for i in range(len(st) - 1) for j in range(k)] + [tuple(range(k)), tuple(range((len(st) - 1) * k, len(st) * k))[::-1]]; o = mesh_v('Fus', V, F, 'white2', e, m='gloss', rough=.2, sm=60); a = o.data.color_attributes['Col']
    for i, v in enumerate(V):
        if v[2] - st[i // k][2] < -.05: a.data[i].color = lin('azure')
    for s_ in (-1, 1):
        mesh_v('Wing', [(.22, s_ * .1, -.05), (-.14, s_ * .1, -.05), (-.44, s_ * 1.0, .06), (-.28, s_ * 1.0, .06), (.22, s_ * .1, -.03), (-.14, s_ * .1, -.02), (-.44, s_ * 1.0, .07), (-.28, s_ * 1.0, .07)], [(0, 1, 2, 3)[::s_], (4, 7, 6, 5)[::s_], (0, 3, 7, 4)[::s_], (1, 5, 6, 2)[::s_], (3, 2, 6, 7)[::s_]], 'white2', e, m='gloss', rough=.25, sm=20); mesh_v('Tail', [(-.72, s_ * .04, .1), (-.92, s_ * .04, .1), (-1.04, s_ * .36, .13), (-.94, s_ * .36, .13), (-.72, s_ * .04, .115), (-.92, s_ * .04, .115), (-1.04, s_ * .36, .138), (-.94, s_ * .36, .138)], [(0, 1, 2, 3)[::s_], (4, 7, 6, 5)[::s_], (0, 3, 7, 4)[::s_], (1, 5, 6, 2)[::s_]], 'white2', e, m='gloss', rough=.25, sm=20)
        lathe_v([(0, -.13), (.05, -.12), (.058, .02), (.045, .13), (0, .14)], e, 'azure', 12, m='gloss').location = (0, 0, 0); q = bpy.context.scene.collection.objects[-1]; q.location = (.06, s_ * .36, -.085); q.rotation_euler = (0, pi / 2, 0); ball_v(.014, (-.36, s_ * 1.0, .066), e, 'FF4B4B' if s_ > 0 else '5BE88A', m='led', sub=1)
    mesh_v('Fin', [(-.68, .008, .1), (-.94, .008, .1), (-1.06, .006, .42), (-.95, .006, .42), (-.68, -.008, .1), (-.94, -.008, .1), (-1.06, -.006, .42), (-.95, -.006, .42)], [(0, 1, 2, 3), (4, 7, 6, 5), (0, 3, 7, 4), (3, 2, 6, 7), (1, 5, 6, 2)], 'azure', e, m='gloss', rough=.2, sm=10)
    for s_ in (-1, 1): mesh_v('PWin', [(-.5, s_ * .1255, .012), (.6, s_ * .1255, .012), (.6, s_ * .121, .038), (-.5, s_ * .121, .038)], [(0, 1, 2, 3)[::-s_]], 'ink', e, m='trainwin', rough=.1)
    mesh_v('PGl', [(.87, -.05, .03), (.87, .05, .03), (.79, .07, .062), (.79, -.07, .062)], [(0, 1, 2, 3)], 'ink', e, m='gloss', rough=.1); return e


def metro(parent, name, loc=(0, 0, 0), nose=False, c='white2', c2='cyan'):
    e = empty(name, loc, parent); L, w, h = 1.05, .27, .3; P = rrect(L, w, .05, 3); slab(P, .05, .09, 'graph', e); slab(P, .09, .09 + h, c, e, m='gloss', rough=.22, ch=.04)
    for s_ in (-1, 1): mesh_v('MW', [(-L * .45, s_ * (w / 2 + .003), .2), (L * .45, s_ * (w / 2 + .003), .2), (L * .45, s_ * (w / 2 + .003), .31), (-L * .45, s_ * (w / 2 + .003), .31)], [(0, 1, 2, 3)[::-s_]], 'ink', e, m='trainwin'); box_v((L * .96, .006, .035), (0, s_ * (w / 2 + .002), .15), e, c2, 0, m='gloss')
    if nose: mesh_v('MF', [(L / 2 + .003, -w * .4, .2), (L / 2 + .003, w * .4, .2), (L / 2 + .003, w * .36, .34), (L / 2 + .003, -w * .36, .34)], [(0, 1, 2, 3)], 'ink', e, m='gloss'); [box_v((.01, .04, .02), (L / 2 + .004, s_ * w * .33, .14), e, 'F6FBFF', 0, m='led') for s_ in (-1, 1)]
    return e


def boat(parent, name='Boat', loc=(0, 0, 0), c='coral'):
    """a rowing shell with two people; the oars are drawn as one piece"""
    e = empty(name, loc, parent); st = [(-.7, .005, .07), (-.45, .055, .03), (0, .075, .02), (.45, .055, .03), (.7, .005, .07)]; V = [q for x, w, z in st for q in ((x, -w, .09), (x, 0, z), (x, w, .09))]; mesh_v('Hull', V, [f for i in range(4) for f in ((i * 3, i * 3 + 1, i * 3 + 4, i * 3 + 3), (i * 3 + 1, i * 3 + 2, i * 3 + 5, i * 3 + 4))] + [(i * 3 + 2, i * 3, i * 3 + 3, i * 3 + 5) for i in range(4)], c, e, m='gloss', sm=60)
    for x in (-.18, .16): ball_v(.045, (x, 0, .25), e, 'E8B48C', sub=2); lathe_v([(.04, .09), (.055, .16), (.035, .21)], e, 'azure' if x < 0 else 'white2', 9, (x, 0, 0)); [tube_v([(x + .03, s_ * .03, .16), (x + .1, s_ * .3, .11), (x + .13, s_ * .42, .05)], .008, e, 'white2', 4) for s_ in (-1, 1)]
    return e


def build():
    r = empty('Things')
    car('white2', r, (0, 0, 0), name='Car'); car('lime', r, (0, 1, 0), name='Bus', kind='bus'); wagon(r, 'Loco', (0, 2, 0), True); wagon(r, 'Wagon', (-2, 2, 0)); metro(r, 'MetroA', (0, 3, 0), True); metro(r, 'MetroB', (-1.5, 3, 0)); plane(r, 'Plane', 1, (0, 5, 0)); drone(r, 'Drone', 1.0, loc=(2, 0, 0)); boat(r, 'Boat', (2, 1, 0))
    return r, ('Car', 'Bus', 'Loco', 'Wagon', 'MetroA', 'MetroB', 'Plane', 'Drone', 'Boat')


if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:]; reset(); root, keep = build()
    if a[1] == 'look': plaza(root); daylight((1200, 700), 16); camera((3, -5, 4), (0, 2, 0), 34); shot(os.path.join(a[0], 'look_things.png')); sys.exit()
    for o in list(descend(root)):
        for md in list(o.modifiers): bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier=md.name)
    fewer_materials(root, APART); one_skin(root); bpy.context.view_layer.update()
    for k in root.children:
        for o in descend(k):
            if o.type == 'MESH':
                if o.data.users > 1: o.data = o.data.copy()
                pop_attr(o.data, (0, 0, 0, 0))
    merge_static(root, keep); orient(root, keep, cut=False); print('TRIS', tris(root)); export(root, os.path.join(a[0], 'things.glb'), colours='ACTIVE')
