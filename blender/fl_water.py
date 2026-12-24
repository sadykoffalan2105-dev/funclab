"""Water and vessel: a merry-go-round with ten glasses, a stand for the vessel and a ruler. The glasses, the vessels and the water are drawn by src/three/water.ts.
usage: blender -b --factory-startup --python fl_water.py -- OUT_DIR export[,atlas,samples] | view:WIDTH:HEIGHT:SAMPLES"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fl_machine import *

KEEP = ('Ring', 'Ptr')
C, RR, ZG = (0, .75), 1.75, 3.46            # axis of the ring, radius and height of the hinges
VS, VZ, VH = -1.37, .52, 2.35               # the vessel: y, foot, height


def fan(nm, prof, n, ms, p, inset=0):
    """a tent of n strips, colours in turn; the edge of every strip hangs down like a scallop"""
    for i in range(n):
        V, F = [], []; S = 6
        for a in range(S + 1):
            q = 2 * pi * (i + a / S) / n; sag = sin(pi * a / S)
            for j, (r, z) in enumerate(prof): V.append(((r + .02 * sag) * cos(q), (r + .02 * sag) * sin(q), z - (.13 * sag if j == 0 else 0)))
        m = len(prof); F = [(a * m + j, (a + 1) * m + j, (a + 1) * m + j + 1, a * m + j + 1) for a in range(S) for j in range(m - 1)]
        o = mesh_obj(nm, V, F, ms[i % len(ms)], None, 50, p); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .03; s.offset = -1


def water3():
    r = empty('Water'); sf, tq, an, wh, gd, dp, co = mat('saffron', .22), mat('turq', .2), mat('anor', .22), mat('white', .3), mat('gold', .25), mat('deep', .3), mat('cobalt', .18); wd = mat('wood', .5, 'carved')
    # podium
    lathe('Pod', [(2.6, .24), (2.66, .18), (2.66, .06), (2.58, .0), (2.4, -.04), (0, -.04)], mat('wood', .45), 72, parent=r); lathe('PodT', [(0, .3), (2.5, .3), (2.6, .24)], mat('white', .4, 'girih'), 72, uv='top', parent=r); lathe('PodB', [(2.668, .165), (2.672, .165), (2.672, .075), (2.668, .075)], mat('white', .25, 'tiles'), 72, uvs=(26, 1), parent=r)
    for k in range(24): a = 2 * pi * k / 24; ball('Stud', .035, gd, (2.62 * cos(a), 2.62 * sin(a), .235), (1, 1, .7), r, 2)
    # carved column that carries the ring
    x, y = C; lathe('Col', [(.0, .3), (.42, .3), (.42, .4), (.34, .46), (.3, .56), (.36, .74), (.3, .95), (.17, 1.1), (.155, 1.3), (.13, 3.8), (.2, 3.95), (.26, 4.1), (0, 4.1)], wd, 40, uvs=(4, 3), parent=r, loc=(x, y, 0)); lathe('ColR', [(.36, .47), (.385, .5), (.36, .53)], gd, 40, parent=r, loc=(x, y, 0)); lathe('ColR', [(.155, 1.14), (.2, 1.18), (.155, 1.22)], tq, 32, parent=r, loc=(x, y, 0))
    # the ring: tent, valance, hinges
    g = empty('Ring', (x, y, 0), r); fan('Tent', [(2.12, 4.2), (2.02, 4.33), (1.5, 4.52), (.9, 4.75), (.42, 4.99), (.2, 5.16)], 20, (tq, wh), g)
    lathe('Hoop', [(2.0, 4.2), (2.12, 4.21), (2.13, 4.28), (2.0, 4.28)], sf, 60, parent=g); lathe('Hub', [(.0, 4.2), (.3, 4.2), (.3, 4.32), (.0, 4.32)], sf, 32, parent=g); lathe('Fin', [(0, 5.1), (.24, 5.1), (.24, 5.17), (.09, 5.22), (.16, 5.32), (.16, 5.38), (.06, 5.45), (.09, 5.52), (.04, 5.59), (0, 5.72)], gd, 28, parent=g)
    for k in range(20): a = 2 * pi * (k + .5) / 20; ball('Tas', .05, an if k % 2 else gd, (2.14 * cos(a), 2.14 * sin(a), 4.03), (1, 1, 1.25), g, 2)
    for k in range(10):
        a = -pi / 2 + 2 * pi * k / 10; ca, sa = cos(a), sin(a); P = lambda t, o, z: ((RR + o) * ca - t * sa, (RR + o) * sa + t * ca, z)
        tube('Spoke', [(.25 * ca, .25 * sa, 4.26), (2.02 * ca, 2.02 * sa, 4.26)], .032, wh, 8, g)
        for s in (-1, 1): tube('Rod', [P(s * .32, 0, 4.25), P(s * .32, 0, ZG)], .022, gd, 8, g); ball('Hinge', .05, an, P(s * .32, 0, ZG), parent=g, sub=2)
    # stand of the vessel, ruler, pointer
    lathe('Stand', [(0, .3), (1.0, .3), (1.02, .36), (.9, .42), (.92, .48), (.92, VZ - .015), (0, VZ - .015)], co, 56, parent=r, loc=(0, VS, 0)); lathe('StandR', [(.9, .425), (.95, .45), (.9, .475)], gd, 56, parent=r, loc=(0, VS, 0))
    X = 1.42; box('Rul', (.3, .07, VH + .22), mat('ivory', .5), (X, VS, VZ + VH / 2), .025, r); box('RulF', (.46, .3, .12), mat('wood', .45), (X, VS, .36), .03, r)
    for k in range(21): L = .16 if k % 10 == 0 else .12 if k % 2 == 0 else .07; box('Tk', (L, .012, .014), dp, (X - .15 + L / 2, VS - .038, VZ + VH * k / 20), 0, r)
    for k, s in ((0, '0'), (5, '5'), (10, '10')): letter(s, .17, (X + .075, VS - .037, VZ + VH * k / 10 + (.05 if not k else -.05 if k == 10 else 0)), dp, r, .004)
    p = empty('Ptr', (X, VS - .06, VZ), r); box('PtrB', (.36, .05, .055), an, (0, 0, 0), .02, p); ball('PtrK', .07, gd, (.2, 0, 0), (1, .7, 1), p, 2); tube('PtrL', [(-.15, 0, 0), (-.5, .03, 0)], .012, an, 6, p)
    # two pots with flowers
    for sx, yy in ((-1.95, -1.0), (2.12, -.3)):
        lathe('Pot', [(0, .3), (.16, .3), (.24, .5), (.26, .62), (.22, .62), (.2, .56), (0, .56)], co, 32, parent=r, loc=(sx, yy, 0)); lathe('PotR', [(.222, .43), (.24, .46), (.234, .5)], wh, 32, parent=r, loc=(sx, yy, 0)); rng = random.Random(int(sx * 100))
        for i in range(16): a, d = rng.uniform(0, 2 * pi), rng.uniform(0, .2); ball_v(rng.uniform(.07, .11), (sx + d * cos(a), yy + d * sin(a), .62 + rng.uniform(.03, .24)), r, 'leafC', 'leafB', sub=1, m='foliage')
        for i in range(9): a, d = rng.uniform(0, 2 * pi), rng.uniform(.08, .24); ball_v(.045, (sx + d * cos(a), yy + d * sin(a) - .03, .7 + rng.uniform(.05, .22)), r, 'bloomC' if i % 2 else 'red', sub=1, m='foliage')
    return r


if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:]; out, mode = a[0], a[1]; reset(); root = water3()
    if mode.startswith('export'): ship(root, KEEP, os.path.join(out, 'water.glb'), mode)
    else: _, w, h, smp = mode.split(':'); studio('DDF3F1', res=(int(w), int(h)), samples=int(smp), strength=.9, sun=3.0); camera((1.2, -13.5, 5.2), (0, -.1, 2.6), 62); shot(os.path.join(out, 'water.png'))
