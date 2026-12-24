"""Doubling: the stands of four quantities, a reel for the ribbons, a flat bread, a table for the guests. The ribbons, tiles, boxes and guests are put on them by src/three/four.ts.
usage: blender -b --factory-startup --python fl_four.py -- OUT_DIR export[,atlas,samples] | view:WIDTH:HEIGHT:SAMPLES"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fl_machine import *
import fl_more

G = fl_more.G
KEEP = ('Base', 'Board', 'Cloth', 'Reel', 'Bread')


def slab(n, w, d, top, r, x=0, y=0):
    """a stand: carved wood, a band of glazed tiles, a top; the upper side lies at zero"""
    e = empty(n, (x, y, 0), r); wd = mat('wood', .5, 'carved'); b = lambda s, m, p, v=.04, **k: box(n + 'B', s, m, p, v, e, **k)
    b((w + .5, d + .5, .2), wd, (0, 0, -.5), .08, uvscale=.5); b((w + .3, d + .3, .3), mat('turq', .25, 'tiles'), (0, 0, -.28), .03, uvscale=.42, seg=1); b((w + .42, d + .42, .12), mat('gold', .3), (0, 0, -.12), .05); b((w + .2, d + .2, .14), top, (0, 0, -.07), .04, uvscale=.3)
    for sx in (-1, 1):
        for sy in (-1, 1): ball(n + 'F', .2, mat('cobalt', .2), (sx * (w / 2 + .02), sy * (d / 2 + .02), -.68), (1, 1, .8), e, 2)
    return e


def four3():
    r = empty('Four'); wh = mat('white', .45); slab('Base', 6.2, 6.2, wh, r, 0, 0); b = slab('Board', 6.6, 3.9, mat('ivory', .5), r, 0, 9)
    c = slab('Cloth', 7.2, 4.4, mat('anor', .85, 'carpet'), r, 0, -9); q = box('Dast', (6.9, 1.75, .03), mat('white', .7), (0, -.95, .015), .012, c, seg=1); [box('DastE', (6.9, .13, .034), mat('cobalt', .7), (0, -.95 + s * .8, .016), .012, c, seg=1) for s in (-1, 1)]
    # a reel with a hub of five petals
    e = empty('Reel', (0, 14, 0), r); wd = mat('wood', .45)
    for s in (-1, 1): d = lathe('Rl', [(0, .0), (.6, .0), (.64, .03), (.6, .07), (.3, .08), (.3, .1), (0, .1)], wd, 28, parent=e, loc=(0, 0, 0)); d.rotation_euler = (radians(90) * s, 0, 0); d.location = (0, -s * .62, 0); ball('RlB', .13, mat('gold', .25), (0, -s * .73, 0), (1, .5, 1), e, 2); [ball('RlD', .075, mat('turq', .2), (.43 * cos(2 * pi * k / 6), -s * .695, .43 * sin(2 * pi * k / 6)), (1, .5, 1), e, 1) for k in range(6)]
    # flat bread with a stamped middle and sesame
    n = empty('Bread', (0, 17, 0), r); lathe_v([(0, .1), (.1, .085), (.19, .07), (.24, .085), (.32, .15), (.42, .165), (.5, .12), (.52, .05), (.47, 0), (0, 0)], n, 'bread', 30, c2='bread2'); rng = random.Random(4)
    [ball_v(.022, (.36 * cos(a) * rng.uniform(.86, 1.12), .36 * sin(a) * rng.uniform(.86, 1.12), .163), n, 'cream', scale=(1.5, 1, .6), sub=1, rot=(0, 0, a)) for a in [2 * pi * k / 13 for k in range(13)]]; [ball_v(.02, (.1 * cos(a), .1 * sin(a), .08), n, 'wood', scale=(1, 1, .5), sub=1) for a in [2 * pi * k / 6 for k in range(6)]]
    return r


if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:]; out, mode = a[0], a[1]; reset(); root = four3()
    if mode.startswith('export'): ship(root, KEEP, os.path.join(out, 'four.glb'), mode)
    else: _, w, h, smp = mode.split(':'); studio('ECF1FD', res=(int(w), int(h)), samples=int(smp), strength=.9, sun=3.0); camera((9, -26, 24), (0, 3.5, 0), 34); shot(os.path.join(out, 'four.png'))
