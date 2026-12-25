"""Live quiz: the drone of a pupil and the towers of the winners. One file, live.glb
usage: blender -b --factory-startup --python nx_live.py -- OUT export | look"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from nx_kit import *
from nx_cities import one_skin, APART


def ring(parent, R, r, z, c, m='led', n=22, k=5, x=0, y=0):
    """a torus of light or of colour"""
    V = [((R + r * cos(2 * pi * j / k)) * cos(2 * pi * i / n), (R + r * cos(2 * pi * j / k)) * sin(2 * pi * i / n), r * sin(2 * pi * j / k)) for i in range(n) for j in range(k)]; F = [(i * k + j, ((i + 1) % n) * k + j, ((i + 1) % n) * k + (j + 1) % k, i * k + (j + 1) % k) for i in range(n) for j in range(k)]
    return mesh_v('Ring', V, F, c, parent, (x, y, z), m=m, rough=.25, sm=70)


def ldrone(parent, loc=(0, 0, 0)):
    """a show drone, one unit from ring to ring: a coloured shell (it is tinted in the browser), four guarded rotors, a ring of light below"""
    e = empty('LDrone', loc, parent)
    lathe_v([(0, -.085), (.1, -.08), (.165, -.045), (.18, 0), (.15, .05), (.085, .082), (0, .092)], e, 'white2', 20, m='gloss')
    lathe_v([(0, -.13), (.05, -.125), (.07, -.1), (.07, -.07)], e, 'ink', 12, m='paint'); ring(e, .135, .017, -.075, 'FFFFFF', n=24, k=5)
    for sx in (-1, 1):
        for sy in (-1, 1):
            x, y = sx * .3, sy * .3; tube_v([(sx * .1, sy * .1, .01), (sx * .2, sy * .2, .035), (x, y, .03)], .02, e, 'graph', 5)
            lathe_v([(.032, -.03), (.036, .02), (.02, .05), (0, .055)], e, 'graph', 8, (x, y, .02)); ring(e, .165, .013, .05, 'white2', 'paint', 20, 4, x, y)
            lathe_v([(.152, .052), (0, .056)], e, 'BFD4FF', 18, (x, y, 0), m='paint'); ball_v(.02, (x, y, -.02), e, '9FF0FF' if sx > 0 else 'FF8A76', m='led', sub=1)
    return e


def tower(parent):
    """the tower of a winner: a shaft of unit height that is pulled up, and a crown on it"""
    s = empty('PodShaft', (3, 0, 0), parent); P = rrect(1.3, 1.3, .34, 6); loft(P, 1, s, 'G', rows=1, bay=.217, fh=.25, col='white2', tint='sky', cap=False)
    c = empty('PodCrown', (6, 0, 0), parent); slab(rrect(1.42, 1.42, .38, 6), 0, .1, 'white2', c, m='gloss', rough=.2, ch=.03); slab(rrect(1.1, 1.1, .3, 6), .1, .16, 'graph', c, m='paint'); edge(rrect(1.45, 1.45, .39, 6), .05, c, 'E4FF9A', .026); edge(rrect(.8, .8, .24, 5), .175, c, 'FFFFFF', .02)
    b = empty('PodBase', (9, 0, 0), parent); slab(rrect(1.9, 1.9, .46, 6), 0, .09, 'white2', b, m='gloss', rough=.25, ch=.03); slab(rrect(1.6, 1.6, .4, 6), .09, .2, 'E3E9F6', b, m='gloss', rough=.25, ch=.03); edge(rrect(1.93, 1.93, .47, 6), .045, b, '8CF0FF', .022)


def build():
    r = empty('Live'); ldrone(r); tower(r); return r, ('LDrone', 'PodShaft', 'PodCrown', 'PodBase')


if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:]; reset(); root, keep = build()
    if a[1] == 'look':
        plaza(root); daylight((1100, 620), 16, night=len(a) > 2); camera((1.1, -1.7, 1.0) if len(a) < 4 else (6, -9, 4), (0, 0, 0) if len(a) < 4 else (6, 0, .6), 34); shot(os.path.join(a[0], 'look_live.png')); sys.exit()
    for o in list(descend(root)):
        for md in list(o.modifiers): bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier=md.name)
    fewer_materials(root, APART); one_skin(root); bpy.context.view_layer.update()
    for k in root.children:
        for o in descend(k):
            if o.type == 'MESH':
                if o.data.users > 1: o.data = o.data.copy()
                pop_attr(o.data, (0, 0, 0, 0))
    merge_static(root, keep); orient(root, keep, cut=False); print('TRIS', tris(root)); export(root, os.path.join(a[0], 'live.glb'), colours='ACTIVE')
