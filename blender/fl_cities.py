"""The nine cities of the Silk Road of functions. Each builder returns (root, dynamic node names, poster function).
Dynamic nodes are moved in the browser by the same parameters that change the graph."""
import bpy, math, random
from math import sin, cos, pi, radians
from fl_lib import *
from fl_more import *
from fl_chars import iks, igrek, animate_iks, animate_igrek, play, merge_rigid

BRK = lambda c='sand': mat(c, .82, nrm='brick_n')
ADB = lambda c='adobe': mat(c, .92, nrm='adobe_n')
WD = lambda: mat('wood', .55, 'carved')


def curve3(f, a, b, y, r, m, parent, n=40, ox=0, oz=G, sx=1, sz=1):
    return tube('Curve', [(ox + sx * (a + (b - a) * i / n), y, oz + sz * f(a + (b - a) * i / n)) for i in range(n + 1)], r, m, 10, parent)


def rx(o, a=90, b=0, c=0): o.rotation_euler = (radians(a), radians(b), radians(c)); return o


# ------------------------------------------------------------------ Tashkent: the function machine at the bazaar
def machine(r):
    m = empty('Machine', (.7, -.85, G), r); cb, sf, tq, an, wh, gd = mat('cobalt', .2), mat('saffron', .25), mat('turq', .22), mat('anor', .25), mat('white', .25), mat('gold', .25)
    box('MBody', (1.55, .86, .98), cb, (0, 0, .68), .13, m, seg=4); box('MTop', (1.22, .66, .12), tq, (0, 0, 1.2), .05, m)
    for s in (-1, 1): box('MBand', (.07, .9, .8), tq, (s * .69, 0, .68), .02, m, seg=1); [ball('Rv', .022, gd, (s * .69, -.455, .36 + .16 * k), parent=m, sub=1) for k in range(5)]
    for sx in (-1, 1):
        for sy in (-1, 1): capsule('MLeg', (sx * .58, sy * .28, .2), (sx * .62, sy * .3, .05), .07, .06, sf, m, 10); ball('MFt', .075, an, (sx * .625, sy * .305, .04), (1, 1, .6), m, 2)
    lathe('MFunnel', [(.1, 0), (.12, .14), (.34, .44), (.37, .44), (.37, .4), (.15, .1), (.13, 0)], sf, 32, parent=m, loc=(-.32, 0, 1.24)); lathe('MRing', [(.36, .43), (.4, .45), (.36, .49), (.33, .46), (.36, .43)], an, 32, parent=m, loc=(-.32, 0, 1.24))
    rx(lathe('MDial', [(0, .06), (.3, .06), (.345, .03), (.345, -.02)], wh, 40, parent=m, loc=(-.32, -.43, .72))); rx(lathe('MDialR', [(.33, .0), (.37, .02), (.37, .06), (.33, .075), (.31, .05)], sf, 40, parent=m, loc=(-.32, -.43, .72)))
    for k in range(12): a = 2 * pi * k / 12; box('Tick', (.012, .01, .035), mat('deep', .4), (-.32 + .28 * cos(a), -.492, .72 + .28 * sin(a)), 0, m, (0, -a + pi / 2, 0))
    cu = bpy.data.curves.new('f', 'FONT'); cu.body = 'f'; cu.size = .46; cu.shear = .32; cu.extrude = .02; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.bevel_depth = .006; cu.resolution_u = 4
    t = link(bpy.data.objects.new('MText', cu), m); t.location = (-.325, -.5, .73); t.rotation_euler = (radians(90), 0, 0); bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(t.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(t)
    me.materials.clear(); me.materials.append(an); o = link(bpy.data.objects.new('MText', me), m); o.location = (-.325, -.5, .73); o.rotation_euler = (radians(90), 0, 0)
    for k, c in enumerate(('anor', 'saffron', 'turq')): ball('MLamp', .05, mat('glow' + str(k), .15, emit=.6, col=PAL[c]), (.22 + .17 * k, -.44, 1.0), parent=m, sub=2); rx(lathe('MLr', [(.058, 0), (.068, .012), (.058, .02)], gd, 16, parent=m, loc=(.22 + .17 * k, -.43, 1.0)))
    tube('Pipe', [(.42, .2, 1.2), (.42, .2, 1.42), (.52, .2, 1.52), (.7, .2, 1.52), (.8, .2, 1.42), (.8, .2, .9)], .05, gd, 10, m); lathe('Chim', [(.07, 0), (.07, .22), (.1, .24), (.1, .3), (.075, .3), (.06, .2)], an, 16, parent=m, loc=(.18, .18, 1.24))
    rx(lathe('Gauge', [(0, .03), (.085, .03), (.1, .015), (.1, -.02)], wh, 20, parent=m, loc=(.6, -.43, .98))) and None; box('GaugeN', (.012, .012, .07), an, (.6, -.468, 1.0), 0, m, (0, .6, 0))

    def gear(nm, rr, loc, c, teeth):
        g = empty(nm, loc, m); V = []; n = teeth * 4
        for z in (0, .09):
            for i in range(n): q = rr * (1.0 if i % 4 in (0, 1) else .8); a = 2 * pi * (i + .5 * (i % 4 in (1, 3)) * .4) / n; V.append((q * cos(a), z, q * sin(a)))
        F = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
        mesh_obj(nm + 'M', V, F, c, None, 25, g); rx(lathe(nm + 'Hub', [(0, .05), (rr * .3, .05), (rr * .34, .0)], wh, 20, parent=g)); [rx(lathe(nm + 'Hole', [(0, .012), (rr * .11, .012), (rr * .12, 0)], cb, 10, parent=g, loc=(rr * .52 * cos(a), 0, rr * .52 * sin(a)))) for a in [2 * pi * k / 5 for k in range(5)]]
    gear('GearA', .24, (.24, -.54, .62), sf, 12); gear('GearB', .165, (.56, -.54, .5), tq, 8)
    V = []; n = 12
    for i in range(8):                   # output chute
        t = i / 7; cx, cz = .74 + .62 * t, .5 - .34 * t + .1 * t * t
        for k in range(n + 1): a = pi + pi * k / n; V.append((cx, .19 * cos(a), cz + .19 * sin(a) + .1))
    ch = mesh_obj('MChute', V, [(i * (n + 1) + k, i * (n + 1) + k + 1, (i + 1) * (n + 1) + k + 1, (i + 1) * (n + 1) + k) for i in range(7) for k in range(n)], sf, None, 60, m); ch.modifiers.new('s', 'SOLIDIFY').thickness = .035
    return m


def toshkent():
    r = base('toshkent', .75); x, y = -1.0, 1.05
    c = empty('Chorsu', (x, y, G), r); lathe('ChBase', [(1.46, 0), (1.46, .06), (1.36, .06), (1.34, .52), (1.46, .53), (1.46, .62), (0, .62)], mat('plaster', .6), 60, parent=c)
    for k in range(20):
        a = 2 * pi * k / 20; arch_panel(.27, .22, .17, mat('deep', .35, 'lattice'), (1.362 * cos(a), 1.362 * sin(a), .06), a + pi / 2, c, mat('turq', .25), .014, 3.2)
    lathe('ChBand', [(1.475, .545), (1.475, .605)], mat('cobalt', .25, 'bannai'), 60, uvs=(20, .22), parent=c)
    prof = [(1.36 * cos(q), 1.14 * sin(q)) for q in [pi / 2 * i / 12 for i in range(13)]]; lathe('ChDome', prof, mat('turq', .2, 'tiles'), 60, (20, .05), uvs=(10, 2.6), parent=c, loc=(0, 0, .62), smooth=60)
    for k in range(20): a = 2 * pi * (k + .5) / 20; tube('ChRib', [(1.39 * cos(q) * cos(a), 1.39 * cos(q) * sin(a), .62 + 1.16 * sin(q)) for q in [pi / 2 * i / 9 * .92 for i in range(10)]], .02, mat('white', .3), 5, c)
    lathe('ChTop', [(.24, 0), (.24, .03), (.2, .04), (.2, .13), (.25, .15), (.14, .26), (.05, .34), (.02, .46), (0, .5)], mat('gold', .25), 20, parent=c, loc=(0, 0, 1.73)); [box('ChW', (.035, .02, .07), mat('glow', .4, emit=1, col='FFD98A'), (.2 * cos(a), .2 * sin(a), 1.815), 0, c, (0, 0, a + pi / 2)) for a in [2 * pi * k / 8 for k in range(8)]]
    # TV tower
    t = empty('Tv', (1.62, 1.62, G), r); w = mat('white', .35); lathe('TvB', [(.13, 0), (.1, 1.1), (.085, 1.9), (.19, 1.98), (.21, 2.02), (.21, 2.1), (.19, 2.15), (.07, 2.22), (.06, 2.45), (.11, 2.49), (.11, 2.55), (.05, 2.6), (.045, 2.86), (.03, 2.88), (.024, 3.3), (.012, 3.32), (.008, 3.8), (0, 3.82)], w, 20, parent=t)
    lathe('TvR', [(.215, 2.03), (.215, 2.09)], mat('glow', .3, emit=1, col='FFD98A'), 20, parent=t); [lathe('TvS', [(.0325, z), (.031, z + .09)], mat('anor', .4), 12, parent=t) for z in (2.95, 3.13)]; lathe('TvD', [(.72, 0), (.72, .04), (.66, .06), (0, .06)], mat('stone', .6), 32, parent=t)
    for k in range(3): a = 2 * pi * k / 3 + .5; tube('TvLeg', [(.62 * cos(a), .62 * sin(a), 0), (.36 * cos(a), .36 * sin(a), .62), (.1 * cos(a), .1 * sin(a), 1.25)], [.055, .045, .035], w, 8, t)
    # the open book of a hotel from the seventies
    h = empty('Hotel', (.42, 2.2, G), r); n, H = 16, 1.5; A = [radians(-90 - 33 + 66 * i / n) for i in range(n + 1)]; R = 1.75; V, F, UV = [], [], []
    for rr in (R, R - .26):
        for a in A: V += [(rr * cos(a), R + rr * sin(a) - .35, 0), (rr * cos(a), R + rr * sin(a) - .35, H)]
    m = 2 * (n + 1); UV = [((i // 2) / n * 2.6, (i % 2) * 1.9) for i in range(m)] * 2; F = [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(n)] + [(m + 2 * i, m + 2 * i + 1, m + 2 * i + 3, m + 2 * i + 2) for i in range(n)]; mesh_obj('HotF', V, F, mat('white', .45, 'facade'), UV, 30, h)
    mesh_obj('HotT', [(x_, y_, z + .012) for x_, y_, z in V], [(2 * i + 1, 2 * i + 3, m + 2 * i + 3, m + 2 * i + 1) for i in range(n)] + [(0, 1, m + 1, m), (m - 2, m - 1, 2 * m - 1, 2 * m - 2)], w, None, 0, h).scale = (1, 1, 1); tube('HotR', [(R * cos(a), R + R * sin(a) - .35, H + .02) for a in A], .03, w, 6, h); box('HotP', (1.1, .4, .12), mat('plaster', .6), (0, -.42, .1), .02, h)
    machine(r)
    stall(-1.72, -.95, radians(24), r, 'red', 'white', ('pome', 'melon', 'lemon'), 2); stall(-.72, -1.62, radians(8), r, 'turq', 'white', ('bread', 'apple', 'grape'), 5); stall(-2.32, .02, radians(62), r, 'yellow', 'white', ('wmelon', 'pome'), 8, .8)
    rng = random.Random(3); [ball_v(.105, (-1.28 + .17 * (k % 3) + .08 * (k // 3), -1.42 - .15 * (k // 3), G + .09), r, 'wmelon2', 'wmelon', (1.15, 1, .95), 2, rough=.3, rot=(0, 0, k)) for k in range(5)]; ball_v(.1, (-1.13, -1.5, G + .235), r, 'wmelon2', 'wmelon', (1.15, 1, .95), 2, rough=.3)
    [sack(*q) for q in ((-2.2, -.72, r, 'pome'), (-2.02, -.84, r, 'yellow'), (-.18, -1.72, r, 'olive'))]
    [lamp(*q, r) for q in ((-.28, -.42), (2.05, -1.65), (2.45, .75))]; bunting((-1.75, -.72, G + .95), (-.28, -.42, G + .8), r, 9); bunting((-.28, -.42, G + .8), (-.72, -1.42, G + .98), r, 7)
    for q in ((2.42, .35, .8, 'poplar'), (2.62, -.15, .72, 'poplar'), (-2.55, -.62, .62, 'round'), (-.6, 2.62, .72, 'round'), (1.9, 2.3, .6, 'cypress'), (-2.35, 1.5, .62, 'bloom'), (2.3, -.75, .5, 'bloom')): tree2(q[0], q[1], q[2], q[3], r, int(q[0] * 10))
    tufts(r, [(2.35 + .5 * rng.uniform(-1, 1), .25 + 1.0 * rng.uniform(-1, 1)) for _ in range(26)] + [(-.7 + rng.uniform(-1, 1), -2.6 + .3 * rng.uniform(-1, 1)) for _ in range(26)], rng)

    def poster(p):
        for x_, z, c_ in ((.38, 2.62, 'turq'), (.38, 3.05, 'saffron')): ball('Num', .15, mat(c_, .15), (x_, -.85, z - .15), parent=p)
        ball('Out', .15, mat('anor', .15), (1.85, -.85, G + .47), parent=p); ball('Out', .15, mat('anor', .15), (2.3, -1.05, G + .16), parent=p)
    return r, ('GearA', 'GearB'), poster


# ------------------------------------------------------------------ Margilan: the silk workshop
def hang(x0, x1, y, z, parent, n, h=.62, seed=1):
    """long pieces of khan-atlas dry on a rope"""
    rng = random.Random(seed); P = [(x0 + (x1 - x0) * k / 16, y, z - .1 * 4 * (k / 16) * (1 - k / 16)) for k in range(17)]; tube('Rope', P, .008, mat('wood', .7), 5, parent); w = (x1 - x0) / n * .78
    for k in range(n):
        c = (k + .5) / n; xc, zc = x0 + (x1 - x0) * c, z - .1 * 4 * c * (1 - c); L = h * rng.uniform(.8, 1.1); V, UV = [], []; a, b = 5, 8; u0 = rng.random()
        for j in range(b + 1):
            for i in range(a + 1): t = i / a - .5; d = j / b; V.append((xc + w * t, y + .028 * sin(t * 9 + k) * d + .012 * sin(d * 5), zc - L * d)); UV.append((u0 + t * .7, d * 1.3 + u0))
        o = mesh_obj('Hang', V, [(j * (a + 1) + i, j * (a + 1) + i + 1, (j + 1) * (a + 1) + i + 1, (j + 1) * (a + 1) + i) for j in range(b) for i in range(a)], mat('silk%d' % (k % 3), .55, 'ikat' if k % 3 == 0 else 'ikat2' if k % 3 == 1 else 'ikat3'), UV, 70, parent); o.modifiers.new('s', 'SOLIDIFY').thickness = .012


def margilon():
    r = base('margilon', .85); wd, cl = WD(), ADB('plaster'); h = empty('House', (-.95, 1.55, G), r)
    box('Wall', (2.2, 1.0, 1.1), cl, (0, 0, .55), .03, h, uvscale=1.2); box('Roof', (2.5, 1.85, .1), mat('wood', .6), (0, -.32, 1.17), .02, h, seg=1); box('RoofT', (2.42, 1.77, .1), ADB('adobe'), (0, -.32, 1.27), .03, h); [box('Beam', (.06, 1.92, .06), mat('wood', .6), (-1.08 + .24 * k, -.32, 1.11), .008, h, seg=1) for k in range(10)]
    for k in range(4): column(-1.98 + .69 * k, .46, 1.1, r, .92)
    box('Step', (2.36, .86, .07), mat('stone', .6), (0, -.9, .035), .015, h, seg=1)
    for x in (-.78, .72): arch_panel(.36, .46, .2, wd, (x, -.515, .07), 0, h, mat('gold', .4), .014, 2.2)
    for x in (-.32, .28): arch_panel(.3, .28, .15, mat('white', .4, 'lattice'), (x, -.512, .34), 0, h, mat('turq', .25), .012, 3)
    box('Tile', (2.1, .02, .1), mat('turq', .22, 'tiles'), (0, -.505, .98), 0, h, uvscale=2.4)
    # loom
    l = empty('Loom', (-1.55, -.75, G), r); w_ = mat('wood', .6)
    for y in (-.42, .42):
        for x in (-.32, .32): box('LP', (.07, .07, 1.12 if x > 0 else .8), w_, (x, y, .56 if x > 0 else .4), .012, l, seg=1)
        box('LB', (.72, .06, .06), w_, (0, y, .42), .01, l, seg=1); box('LB', (.72, .06, .06), w_, (0, y, .12), .01, l, seg=1)
    for x, z in ((.32, 1.08), (-.32, .76), (0, .95)): tube('LR', [(x, -.5, z), (x, .5, z)], .04, w_, 10, l)
    rx(lathe('LRoll', [(0, -.36), (.2, -.36), (.2, .36), (0, .36)], mat('silk0', .55, 'ikat'), 28, uvs=(1.2, 1), parent=l, loc=(.32, 0, .8))); [tube('Warp', [(-.32, -.34 + .045 * k, .81), (.02, -.34 + .045 * k, .9), (.3, -.34 + .045 * k, 1.0)], .0045, mat('white', .5), 3, l) for k in range(16)]
    mesh_obj('LCloth', [(-.33, -.34, .8), (-.33, .34, .8), (-.08, .34, .865), (-.08, -.34, .865), (-.35, -.34, .3), (-.35, .34, .3)], [(0, 1, 2, 3), (0, 4, 5, 1)], mat('silk0', .55, 'ikat'), [(0, 0), (1, 0), (1, .4), (0, .4), (0, .8), (1, .8)], 0, l).modifiers.new('s', 'SOLIDIFY').thickness = .012
    box('Bench', (.24, .8, .05), w_, (-.72, 0, .3), .01, l, seg=1); [box('BenchL', (.05, .05, .28), w_, (-.72, y, .14), .008, l, seg=1) for y in (-.32, .32)]
    # rolls of khan-atlas on a stand
    s = empty('Rolls', (1.66, 1.05, G), r)
    for k, (x, z) in enumerate(((-.41, .2), (0, .2), (.41, .2), (-.205, .545), (.205, .545), (0, .89))):
        q = lathe('Roll', [(0, -.42), (.195, -.42), (.195, .42), (0, .42)], mat('silk%d' % (k % 3), .55, ('ikat', 'ikat2', 'ikat3')[k % 3]), 24, uvs=(1.4 if k % 2 else 1, 1.1), parent=s, loc=(x, 0, z)); q.rotation_euler = (radians(90), k * .7, 0); [rx(lathe('RollE', [(0, 0), (.07, 0), (.07, .03), (0, .03)], w_, 12, parent=s, loc=(x, y, z))) for y in (-.43, .46)]
    box('RSt', (1.4, .9, .05), w_, (0, 0, .0), .01, s, seg=1)
    [tube('Pole', [(x, 2.02, G), (x, 2.02, G + 1.25)], .03, mat('wood', .6), 7, r) for x in (.52, 1.62, 2.4)]; hang(.52, 1.62, 2.02, G + 1.2, r, 3, .72, 2); hang(1.62, 2.4, 2.02, G + 1.2, r, 2, .66, 5)
    # cocoons are boiled, the thread is wound
    c = empty('Boil', (2.36, -.35, G), r); lathe('Hearth', [(.0, 0), (.33, 0), (.32, .2), (.27, .24), (.0, .24)], ADB('adobe2'), 18, parent=c); lathe('Pan', [(.16, .22), (.27, .3), (.3, .38), (.32, .38), (.28, .28)], mat('dark', .4, metal=.3), 24, parent=c); lathe('Soup', [(.29, .335), (.15, .345), (0, .345)], mat('cream', .25), 20, parent=c); [ball_v(.05, (.17 * cos(k * 2.4), .17 * sin(k * 2.4) * (k % 2 + .4), .35), c, 'white', sub=1, scale=(1.4, 1, .7)) for k in range(6)]; [box('Fi', (.03, .03, .07), mat('glow', .4, emit=1, col='FF8A2A'), (-.3 + .02 * k, -.1 + .05 * k, .05), .005, c) for k in range(4)]
    rng = random.Random(4); b = empty('Basket', (.55, 1.0, G), r); lathe_v([(0, .02), (.24, .02), (.33, .24), (.36, .24), (.27, 0)], b, 'wood', 20); [ball_v(.06, (q * cos(a), q * sin(a), .22 + rng.uniform(0, .1)), b, 'bread2', 'white', (1.45, 1, 1), 1, rough=.45, rot=(0, rng.random(), rng.uniform(0, 3))) for a, q in [(rng.uniform(0, 2 * pi), rng.uniform(0, .24)) for _ in range(18)]]
    topchan(.72, -1.72, radians(-14), r, .82)
    # vine arch
    v = empty('Vine', (-2.42, .1, G), r); [tube_v([(0, y, 0), (0, y, .72), (.06, y, .95), (.22, y, 1.04)], .018, v, 'wood', 6) for y in (-.5, 0, .5)]; [tube_v([(x, -.55, z), (x, .55, z)], .012, v, 'wood', 5) for x, z in ((0, .72), (.06, .95), (.22, 1.04))]
    for k in range(34): u = rng.random(); ball_v(rng.uniform(.055, .09), (.22 * u * u + rng.uniform(-.05, .07), rng.uniform(-.55, .55), .45 + .6 * u), v, 'leafC', 'leafB', (1, 1, .55), 1, 'foliage')
    for k in range(7): gx, gy, gz = .1 + rng.uniform(-.02, .1), -.45 + .15 * k, .72 + rng.uniform(-.06, .1); [ball_v(.02, (gx + .018 * cos(j * 2.4), gy + .018 * sin(j * 2.4), gz - .017 * j), v, 'grape', sub=1, rough=.25) for j in range(6)]
    for q in ((.3, 2.45, .95, 'round'), (2.55, 1.35, .72, 'round'), (-2.62, .98, .66, 'bloom'), (2.05, -1.55, .72, 'round'), (-2.25, -1.55, .62, 'bloom')): tree2(q[0], q[1], q[2], q[3], r, int(q[0] * 9))
    tufts(r, scatter(rng, 74, lambda x, y: not (-2.3 < x < .5 and -1.3 < y < 2.2) and math.hypot(x - .72, y + 1.72) > .55), rng, h=.1)

    def poster(p):
        V, UV = [], []; n = 40
        for i in range(n + 1):
            t = i / n; x = -1.2 + 3.7 * t; z = G + .82 + 1.55 * t + .035 * sin(t * 9)
            for s_ in (-1, 1): V.append((x, -.75 + s_ * .3, z + .02 * s_ * sin(t * 6))); UV.append((s_ * .35 + .5, t * 3))
        mesh_obj('Silk', V, [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(n)], mat('silk0', .55, 'ikat'), UV, 70, p).modifiers.new('s', 'SOLIDIFY').thickness = .02
    return r, (), poster


# ------------------------------------------------------------------ Rabati Malik: the caravan
def yurt(x, y, parent, s=1.0):
    e = empty('Yurt', (x, y, G), parent); e.scale = (s,) * 3; lathe('YW', [(.42, 0), (.44, .34), (.43, .36)], mat('cream', .9), 28, parent=e); lathe('YR', [(.46, .33), (.4, .44), (.24, .6), (.1, .68), (.09, .7), (0, .7)], mat('cream', .9), 28, parent=e); lathe('YB', [(.447, .24), (.449, .33)], mat('anor', .8, 'carpet'), 28, uvs=(5, .3), parent=e)
    for k in range(10): a = 2 * pi * k / 10; tube_v([(.45 * cos(a), .45 * sin(a), .34), (.25 * cos(a), .25 * sin(a), .605), (.1 * cos(a), .1 * sin(a), .7)], .008, e, 'anor', 4)
    arch_panel(.2, .22, .06, WD(), (0, -.445, 0), 0, e, mat('anor', .7), .014, 3); lathe('YT', [(.1, .69), (.105, .72), (.08, .73)], mat('wood', .6), 14, parent=e); return e


def star8(x, z, e):
    for q in (0, 1): box('St', (.12, .03 + .004 * q, .12), mat('cream', .55), (x, -.03, z), .006, e, (0, q * pi / 4, 0), seg=1)
    ball('StB', .032, mat('turq', .2), (x, -.046, z), (1, .5, 1), e, 1)


def raboti():
    r = base('raboti', .9, .06, 3); bk = mat('sand', .78, 'brick', nrm='brick_n'); br = BRK('sand')
    e = pishtaq(2.15, 2.25, .5, 1.05, 1.05, .62, bk, mat('brick', .8), (-.85, 1.0, G), r, trim=mat('clay', .6), uvs=.7, panel=None)
    for s in (-1, 1):                    # the band of eight-pointed stars
        for k in range(9): star8(s * .8, .16 + .235 * k, e)
    for k in range(5): star8(-.47 + .235 * k, 2.05, e)
    rng = random.Random(5)               # the corrugated wall: half-columns with arches
    for s, x0, n in ((-1, -1.97, 3), (1, .27, 3)):
        w = empty('Cwall', (x0 + s * .28 * (n - 1) / 2, 1.26, G), r); H = 1.12
        for k in range(n):
            x = s * .28 * (k - (n - 1) / 2); hh = H * (1 - .14 * k * (1 if s > 0 else 1.1)) + rng.uniform(-.05, .05); lathe('Hc', [(.135, 0), (.135, hh), (.1, hh + .09), (0, hh + .11)], br, 14, uvs=(2, 5), parent=w, loc=(x, 0, 0)); box('Hw', (.29, .2, hh * .98), br, (x, .12, hh * .49), .01, w, uvscale=1.6, seg=1)
    stones(r, [(rng.uniform(-2.4, .9), rng.uniform(.55, .9)) for _ in range(12)], rng, 'brick', 'clay', .055)
    prof = [(0, 0), (.86, 0), (.86, .2)]  # Malik sardoba, the domed cistern
    for k in range(7): a = pi / 2 * k / 7; prof += [(.84 * cos(a), .22 + .76 * sin(a)), (.84 * cos(a + pi / 14 * .75), .22 + .76 * sin(a + pi / 14 * .2))]
    sd = empty('Sard', (1.5, 1.05, G), r); lathe('Sardoba', prof + [(.0, 1.0)], br, 44, uvs=(14, 5), parent=sd, smooth=30); lathe('SardTop', [(.13, .95), (.13, 1.1), (.07, 1.17), (0, 1.2)], bk, 16, parent=sd); [arch_panel(.09, .06, .05, mat('deep', .6), (.8 * cos(a), .8 * sin(a), .3), a + pi / 2, sd) for a in [pi * 2 * k / 8 + .2 for k in range(8)]]
    pishtaq(.66, .74, .34, .34, .3, .2, bk, mat('deep', .6), (1.5, .1, G), r, uvs=1.3, mq=False, trim=mat('clay', .6)); water(r, [(1.36, .0), (1.64, .0), (1.64, -.16), (1.36, -.16)], G + .02)
    for k in range(-5, 6): box('Mile', (.07, .09, .2 if k else .34), mat('white' if k else 'turq', .4), (k * .5, -1.45, G + (.1 if k else .17)), .02, r)
    yurt(-2.38, -.02, r, .92); yurt(2.45, .02, r, .74); f = empty('Camp', (.95, -2.12, G + .02), r); [tube_v([(.11 * cos(a), .11 * sin(a), .015), (.0, .0, .1)], .016, f, 'wood', 6) for a in [2 * pi * k / 6 for k in range(6)]]; [ball_v(.03, (.15 * cos(a), .15 * sin(a), .012), f, 'rock', sub=1, rough=.9) for a in [2 * pi * k / 10 for k in range(10)]]; lathe('Fire', [(0, .02), (.05, .03), (.055, .07), (.03, .13), (0, .2)], mat('glow', .4, emit=1, col='FF9A2E'), 9, parent=f, smooth=60)
    box('CampR', (.62, .4, .015), mat('anor', .85, 'carpet'), (1.5, -2.02, G + .03), .004, r, (0, 0, radians(-24)), 1.6, 1); teapot(1.42, -1.98, G + .04, r, 1.1); [box_v((.13, .09, .06), (x, y, G + .06), r, c, .02, (0, 0, a)) for x, y, c, a in ((1.7, -1.93, 'turq', .3), (1.62, -2.2, 'yellow', .6), (.42, -2.08, 'anor', -.4))]
    for k in range(3): box_v((.17, .13, .12), (-.35 + .2 * (k % 2), -2.05 - .06 * (k % 2), G + .06 + .12 * (k // 2)), r, ('anor', 'turq', 'saffron')[k], .03, (0, 0, .2 * k))
    for q in ((-2.35, -1.95, .85), (2.35, -1.75, .9), (.55, 2.3, .95), (-2.1, 1.95, .8), (-1.1, -2.3, .8), (2.25, 1.75, .8)): saxaul(q[0], q[1], q[2], r, int(q[0] * 9))
    stones(r, scatter(rng, 14, lambda x, y: y < -1.65 or y > 1.9), rng, 'dune2' if 'dune2' in PAL else 'clay', 'sand', .05); tufts(r, scatter(rng, 26, lambda x, y: y < -1.7 or y > 1.7), rng, ('olive', 'saxaul'), .11, 5)

    def poster(p):
        for x, s in ((.95, .5), (-.1, .42), (-1.05, .42)):
            c = iks(p); animate_iks(c); merge_rigid(c['root']); play(c['root'], 'Walk'); c['root'].location = (x, -1.0, G + .03); c['root'].scale = (s, s, s)
    return r, (), poster


def saxaul(x, y, s, parent, seed, z=G):
    """a crooked desert shrub"""
    rng = random.Random(seed + 40); e = empty('Sax', (x, y, z), parent); e.scale = (s,) * 3; M_ = mat('saxaul', .8)
    for k in range(4):
        a = k * 1.57 + rng.random(); p1 = (.09 * cos(a), .09 * sin(a), .12); p2 = (.2 * cos(a + .3), .2 * sin(a + .3), .27 + .08 * rng.random()); tube('S', [(0, 0, 0), p1, p2], [.022, .015, .007], mat('hoof', .85), 5, e)
        for j in range(3): b = a + rng.uniform(-.8, .8); q = (p2[0] + .07 * cos(b), p2[1] + .07 * sin(b), p2[2] + rng.uniform(-.05, .06)); ball('Sb', rng.uniform(.05, .085), M_, q, (1, 1, .75), e, 1)
    return e


# ------------------------------------------------------------------ Urgench: water wheels
def chigir(name, R, loc, root, n_j):
    e = empty(name, loc, root); wd = mat('wood', .55); k_ = max(6, n_j // 2)
    for y in (-.13, .13):
        for q, rr, m in ((1, .028, 36), (.62, .018, 28)): tube(name + 'Rim', [(R * q * cos(a), y, R * q * sin(a)) for a in [2 * pi * i / m for i in range(m + 1)]], rr, wd, 6, e, False)
        for k in range(k_): a = 2 * pi * k / k_; tube(name + 'Spoke', [(0, y, 0), (R * cos(a), y, R * sin(a))], .02, wd, 5, e); b = a + pi / k_; tube(name + 'Br', [(R * .62 * cos(a), y, R * .62 * sin(a)), (R * cos(b), y, R * sin(b))], .012, wd, 4, e)
    tube(name + 'Axle', [(0, -.32, 0), (0, .32, 0)], .05, wd, 10, e); [rx(lathe(name + 'Hub', [(.12, -.02), (.12, .02), (0, .03)], mat('gold', .35), 14, parent=e, loc=(0, y, 0))) for y in (-.15, .15)]
    for k in range(n_j):
        a = 2 * pi * k / n_j; box(name + 'Pad', (.025, .24, .17), wd, (R * cos(a), 0, R * sin(a)), .006, e, (0, -a + pi / 2, 0), seg=1)
        j = lathe(name + 'Jar', [(0, -.075), (.045, -.07), (.066, -.01), (.04, .05), (.05, .08), (.034, .075), (.03, .03)], mat('turq', .18), 10, parent=e, loc=((R + .02) * cos(a), .2, (R + .02) * sin(a))); j.rotation_euler = (0, -a, 0); tube(name + 'Tie', [((R + .02) * cos(a) - .062 * sin(a) * 0, .14, (R + .02) * sin(a)), ((R + .02) * cos(a), .26, (R + .02) * sin(a))], .01, mat('clay', .7), 4, e)
    return e


def urganch():
    r = base('urganch', .9); wz = G + .035; wd = mat('wood', .55); ad = ADB('adobe'); rng = random.Random(2)
    q = 2.965; water(r, [(-math.sqrt(q * q - y * y), y) for y in [-.35 - .1 * k for k in range(11)]] + [(math.sqrt(q * q - y * y), y) for y in [-1.35 + .1 * k for k in range(11)]], wz + .02, 'Canal')
    for s in (-1, 1):
        n = 40; prof = [(-.17, 0), (-.1, .09), (0, .125), (.1, .09), (.17, 0)]; V = []
        for i in range(n + 1):
            x = -2.86 + 5.72 * i / n; yy = -.85 + s * (.6 + .035 * sin(x * 2.1 + s) + .02 * sin(x * 5.3)); xx = max(-1, min(1, x / 2.98)); k = 1 if math.hypot(x, yy) < 2.86 else 0
            V += [(x if k else math.copysign(math.sqrt(max(0, 2.88 ** 2 - yy * yy)), x), yy + dy, G - .02 + dz * (1 + .25 * sin(x * 3.7))) for dy, dz in prof]
        mesh_obj('Bank', V, [(5 * i + k, 5 * i + k + 1, 5 * i + k + 6, 5 * i + k + 5) for i in range(n) for k in range(4)], mat('soilb', .95, col='C2905C', nrm='adobe_n'), lambda f, v, c: (c.x * .8, c.y * .8), 60, r)
    for nm, R, x, n in (('WheelA', 1.05, -1.25, 14), ('WheelB', .66, .62, 10), ('WheelC', .38, 1.78, 7)):
        z = wz + R - .07; chigir(nm, R, (x, -.85, z), r, n); st = empty('StandA', (x, -.85, G), r) if nm == 'WheelA' else empty('Std', (x, -.85, G), r)      # the big wheel is resized in the browser together with its stand
        for y in (-.37, .37):
            for s in (-1, 1): tube('Stand', [(s * .3 * R, y, 0), (0, y, z + .05 - G)], .038, wd, 7, st)
            tube('StandB', [(-.2 * R, y, (z - G) * .38), (.2 * R, y, (z - G) * .38)], .022, wd, 5, st)
        if nm == 'WheelA': box('Trough', (.5, .22, .07), wd, (.15, .43, wz + 2.02 - G), .01, st); [tube('TrL', [(.15 + s * .18, .5, 0), (.15 + s * .18, .5, wz + 1.98 - G)], .022, wd, 5, st) for s in (-1, 1)]
    # adobe house of Khorezm with a tall porch
    for w, d, h, x, y in ((1.55, 1.0, 1.0, -.55, 1.5), (.82, .82, 1.4, .72, 1.62)):
        e = empty('House', (x, y, G), r); box('HouseB', (w, d, h), ad, (0, 0, h / 2), .05, e, uvscale=1.2)
        for k in range(int(w / .2)): capsule('Rib', (-w / 2 + .1 + .2 * k, -d / 2, .02), (-w / 2 + .1 + .2 * k, -d / 2 + .03, h - .1), .055, .035, ad, e, 8)
        for k in range(int(w / .16)): box('Mer', (.09, .1, .12), ad, (-w / 2 + .09 + .16 * k, -d / 2 + .05, h + .05), .02, e, seg=1); box('Mer', (.09, .1, .12), ad, (-w / 2 + .09 + .16 * k, d / 2 - .05, h + .05), .02, e, seg=1)
        if w > 1: arch_panel(.34, .46, .16, WD(), (.05, -d / 2 - .058, 0), 0, e, mat('turq', .3), .016, 2.4); [arch_panel(.18, .18, .1, mat('white', .4, 'lattice'), (sx, -d / 2 - .058, .5), 0, e, mat('wood', .6), .012, 3.4) for sx in (-.45, .5)]
        else: arch_panel(.26, .32, .16, mat('white', .4, 'lattice'), (0, -d / 2 - .058, .72), 0, e, mat('turq', .3), .014, 3); box('Porch', (.95, .5, .05), mat('wood', .6), (0, -d / 2 - .22, h - .28), .01, e, seg=1); box('PorchT', (.98, .52, .05), ad, (0, -d / 2 - .22, h - .23), .015, e, seg=1)
    [column(x, .98, 1.12, r, .8) for x in (.34, 1.1)]; tandir(1.65, .35, r); ld = empty('Ladder', (-1.42, 1.0, G), r); [tube_v([(s * .09, 0, 0), (s * .09, .26, 1.05)], .014, ld, 'wood', 5) for s in (-1, 1)]; [tube_v([(-.09, .26 * k / 7, 1.05 * k / 7), (.09, .26 * k / 7, 1.05 * k / 7)], .01, ld, 'wood', 5) for k in range(1, 7)]
    b = empty('Bridge', (2.3, -.85, G), r); n = 9          # a small bridge
    for k in range(n): t = k / (n - 1) * 2 - 1; box_v((.34, .13, .035), (0, t * .66, .1 + .16 * (1 - t * t)), b, 'wood', .008, (-.48 * t * .5, 0, 0))
    for s in (-1, 1): tube_v([(s * .15, t * .66, .3 + .16 * (1 - t * t)) for t in [q / 5 - 1 for q in range(11)]], .014, b, 'wood', 5); [tube_v([(s * .15, t * .66, .1 + .16 * (1 - t * t)), (s * .15, t * .66, .3 + .16 * (1 - t * t))], .012, b, 'wood', 5) for t in (-.9, -.45, 0, .45, .9)]
    [reeds(r, x, y, rng) for x, y in ((-2.45, -.3), (-.35, -.28), (1.2, -.27), (-2.1, -1.42), (.1, -1.44), (1.35, -1.42))]
    for q in ((-2.15, 1.3, .95), (-1.8, 1.95, 1.1), (-2.5, .75, .75), (1.7, 1.95, 1.0), (2.2, 1.35, .95)): tree2(q[0], q[1], q[2], 'poplar', r, int(q[0] * 10))
    tree2(2.55, .35, .6, 'bloom', r, 4)
    for i in range(10):                  # a cotton field
        for j in range(3):
            x, y = -2.0 + .43 * i + .04 * (j % 2), -1.83 - .33 * j
            if math.hypot(x, y) > 2.72: continue
            e = empty('Cot', (x, y, G), r); tube_v([(0, 0, 0), (.01, 0, .17)], .012, e, 'leafC', 4, 'foliage'); [ball_v(rng.uniform(.05, .075), (.07 * cos(a), .07 * sin(a), .07 + .025 * k), e, 'leafC', 'leafB', (1, 1, .55), 1, 'foliage') for k, a in enumerate([rng.uniform(0, 6.3) for _ in range(4)])]; [ball_v(.034, (.08 * cos(a), .08 * sin(a), .14 + .02 * k), e, 'cotton', 'cotton', sub=1, m='foliage', rough=.8) for k, a in enumerate([rng.uniform(0, 6.3) for _ in range(4)])]
    [ball_v(.085, (x, y, G + .07), r, 'melon2', 'melon', (1.4, 1, .95), 2, rough=.45, rot=(0, 0, a)) for x, y, a in ((1.95, .02, .4), (2.12, .1, 1.3), (2.0, .2, 2.2))]; tufts(r, scatter(rng, 36, lambda x, y: y > .5 and abs(x) > 1.4), rng)
    return r, ('WheelA', 'StandA', 'WheelB', 'WheelC'), lambda p: None


# ------------------------------------------------------------------ Bukhara: the pool, the minaret, the storks
def nasreddin(x, y, rot, parent, s=1.0):
    """bronze: a man on a donkey raises his hand"""
    e = empty('Statue', (x, y, G), parent); e.rotation_euler = (0, 0, rot); e.scale = (s,) * 3; b = mat('bronze', .38, metal=.55); lathe('Ped', [(.34, 0), (.34, .07), (.28, .09), (.27, .2), (.3, .22), (0, .22)], mat('stone', .5), 8, parent=e, smooth=20); z = .22
    P = [ball('d', 1, b, (0, 0, z + .24), (.2, .085, .095)), ball('d', 1, b, (.2, 0, z + .34), (.065, .05, .1)), ball('d', 1, b, (.27, 0, z + .43), (.09, .045, .05)), ball('m', 1, b, (-.02, 0, z + .43), (.085, .09, .15)), ball('m', .062, b, (-.02, 0, z + .63)), ball('m', 1, b, (-.02, 0, z + .69), (.085, .085, .04)), ball('m', 1, b, (.03, 0, z + .59), (.035, .035, .06))]
    P += [capsule('l', (lx, ly, z + .2), (lx + .02, ly, z + .02), .03, .024, b) for lx in (-.14, .14) for ly in (-.05, .05)] + [capsule('a', (-.02, -.08, z + .5), (.08, -.14, z + .68), .03, .022, b), capsule('a', (-.02, .08, z + .5), (.1, .07, z + .42), .03, .022, b), capsule('g', (.02, -.09, z + .34), (.05, -.11, z + .14), .035, .025, b), capsule('g', (.02, .09, z + .34), (.05, .11, z + .14), .035, .025, b), capsule('e', (.2, -.03, z + .46), (.17, -.045, z + .56), .018, .01, b), capsule('e', (.2, .03, z + .46), (.17, .045, z + .56), .018, .01, b)]
    o = fuse(P, 'Bronze', .02, 3, .5); o.parent = e; return e


def buxoro():
    r = base('buxoro', .7); br = BRK('sand'); pool(4.1, 1.25, -.75, r); mb = mat('sand', .7, 'minaret_buxoro', nrm='brick_n')
    e = empty('Kalon', (-1.25, 1.35, G), r); lathe('KBase', [(.62, 0), (.62, .16), (.52, .2), (.48, .3)], br, 12, uvs=(6, 1), parent=e, smooth=20); lathe('KBody', [(.44, .02), (.41, .5), (.36, 1.3), (.31, 2.1), (.28, 2.75)], mb, 36, parent=e, smooth=60); cornice(.3, 2.68, 16, mat('clay', .7), br, e, 3, 1.05); lathe('KBal', [(.4, 2.86), (.45, 2.92), (.45, 2.97), (0, 2.97)], mat('clay', .65), 32, parent=e)
    for k in range(12): a = 2 * pi * k / 12; arch_panel(.13, .24, .1, mat('deep', .6), (.345 * cos(a), .345 * sin(a), 2.98), a + pi / 2, e, mat('clay', .65), .016)
    lathe('KRot', [(.33, 2.97), (.33, 3.42), (.42, 3.46), (.42, 3.52), (.34, 3.55), (.3, 3.62), (.18, 3.7), (.1, 3.72), (0, 3.72)], mb, 32, parent=e); cornice(.35, 3.42, 14, mat('clay', .7), br, e, 1, 1); rng = random.Random(1); nm = mat('hoof', .8)
    for k in range(46): a = rng.uniform(0, 2 * pi); b = a + rng.uniform(1.2, 2.2); q = rng.uniform(.17, .25); z = 3.75 + rng.uniform(0, .13); tube('Twig', [(q * cos(a), q * sin(a), z), (q * 1.08 * cos((a + b) / 2), q * 1.08 * sin((a + b) / 2), z + .02), (q * cos(b), q * sin(b), z + rng.uniform(-.03, .03))], .012, nm, 4, e)      # the stork nest
    for s, yaw in ((-1, 2.4), (1, .5)):    # two young storks
        b = empty('Chick', (.07 * s, .02 * s, 3.86), e); b.rotation_euler = (0, 0, yaw); ball_v(.075, (0, 0, 0), b, 'white', 'white', (1.25, .9, 1), 2); ball_v(.04, (.07, 0, .1), b, 'white', sub=2); tube_v([(.1, 0, .1), (.17, 0, .13)], [.014, .003], b, 'beak', 5); ball_v(.05, (-.09, 0, .0), b, 'dark', scale=(1, .7, .6), sub=1); [ball_v(.007, (.095, q * .026, .115), b, 'dark', sub=1) for q in (-1, 1)]
    # Mir-i-Arab: portal, two storeys of cells, two blue domes
    tl = mat('turq', .22, 'girih'); pishtaq(1.5, 1.9, .5, .78, .82, .5, tl, mat('white', .4), (1.05, 1.3, G), r, trim=mat('white', .3), uvs=.62, panel=mat('turq', .22, 'tiles'), band=mat('cobalt', .25, 'bannai'))
    for s in (-1, 1): arcade(.72, 1.12, .5, 2, 2, mat('sand', .75, 'bannai'), mat('white', .5), (1.05 + s * 1.09, 1.42, G), 0, r, mat('turq', .22), .55, mat('white', .4, 'lattice')); dome2(.36, (1.05 + s * .92, 2.0, G + 1.12), mat('turq', .16), .3, mat('cobalt', .25, 'bannai'), r)
    t = empty('Toqi', (-2.42, .62, G), r); box('ToB', (.72, .72, .42), br, (0, 0, .21), .03, t, uvscale=1.8, seg=1); dm = lambda R, x, y, z: lathe('ToD', [(R * cos(q), R * .9 * sin(q)) for q in [pi / 2 * i / 7 for i in range(8)]], br, 20, uvs=(5, 2), parent=t, loc=(x, y, z), smooth=60); lathe('ToDr', [(.27, .4), (.27, .54), (0, .54)], br, 12, uvs=(4, .6), parent=t, smooth=20); dm(.27, 0, 0, .53); [dm(.13, sx * .25, sy * .25, .42) for sx in (-1, 1) for sy in (-1, 1)]; [arch_panel(.26, .16, .12, mat('deep', .6), (0, -.365, 0), 0, t, mat('clay', .7), .014)]
    nasreddin(-2.2, -1.74, radians(-14), r, 1.02); topchan(2.06, -1.92, radians(16), r, .72); [lamp(x, y, r, .62) for x, y in ((-1.35, .22), (1.5, .2), (-.1, -2.05))]
    for q in ((-2.62, -.35, .72, 'mul'), (2.55, .18, .8, 'mul'), (-.1, 2.45, .72, 'round'), (2.6, -1.0, .55, 'mul'), (-1.35, -2.3, .5, 'mul')): tree2(q[0], q[1], q[2], q[3], r, int(q[0] * 10))
    return r, (), lambda p: [curve3(abs, -1.7, 1.7, -.75, .045, mat('anor', .25), p, oz=G + .1, sz=.95), curve3(lambda x: -abs(x) if x < 0 else 0, -1.7, 0, -.75, .02, mat('aqua', .3), p, oz=G + .1, sz=.05)]


# ------------------------------------------------------------------ Khiva: the walls and the growing minaret
def arba(x, y, rot, parent, s=1.0):
    """a cart with two huge wheels, loaded with melons"""
    e = empty('Arba', (x, y, G), parent); e.rotation_euler = (0, 0, rot); e.scale = (s,) * 3; R = .34
    for sy in (-1, 1):
        tube_v([(R * cos(a), sy * .24, R + R * sin(a)) for a in [2 * pi * k / 24 for k in range(25)]], .022, e, 'wood', 6); [tube_v([(0, sy * .24, R), (R * cos(a), sy * .24, R + R * sin(a))], .011, e, 'wood', 4) for a in [2 * pi * k / 12 for k in range(12)]]; ball_v(.05, (0, sy * .24, R), e, 'anor', sub=1)
        tube_v([(-.3, sy * .15, R + .05), (.2, sy * .15, R + .04), (.75, sy * .13, .04)], .018, e, 'wood', 5)
    tube_v([(0, -.26, R), (0, .26, R)], .02, e, 'wood', 6); box_v((.6, .36, .03), (-.03, 0, R + .08), e, 'wood', .006); [box_v((.6, .02, .12), (-.03, sy * .18, R + .14), e, 'turq', .006) for sy in (-1, 1)]; rng = random.Random(3)
    [ball_v(.075, (-.24 + .15 * (k % 4) + .06 * (k // 4 % 2), -.09 + .16 * (k // 4 % 2), R + .15 + .09 * (k // 8)), e, 'melon2', 'melon', (1.3, 1, 1), 1, rough=.45, rot=(0, 0, rng.random() * 3)) for k in range(11)]; return e


def xiva():
    r = base('xiva', .85); wl = ADB('sand'); R = 2.5                      # Ichan-Qala wall, an arc behind the city
    A = [radians(22 + 136 * i / 14) for i in range(15)]
    for i in range(14):
        a, b = A[i], A[i + 1]; c = (a + b) / 2; L = 2 * R * sin((b - a) / 2) * 1.04; e = empty('Wl', (R * cos(c), R * sin(c), G), r); e.rotation_euler = (0, 0, c + pi / 2); H = .95
        mesh_obj('Wall', [(sx * L / 2, sy * (.18 if z == 0 else .11), z) for z in (0, H) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)], wl, lambda f, v, c_: (c_.x * 1.3, c_.z * 1.3 + c_.y), 20, e); [box('Mer', (.1, .1, .14), wl, (L * q, .06, H + .06), .03, e, seg=1) for q in (-.36, -.12, .12, .36)]
    for i in (0, 3, 5, 9, 11, 14):
        a = A[i]; e = empty('Tow', ((R - .02) * cos(a), (R - .02) * sin(a), G), r); lathe('TowB', [(.35, 0), (.25, 1.05), (.28, 1.09), (.28, 1.2), (0, 1.2)], wl, 24, uvs=(3, 2), parent=e); [box('Mer', (.09, .07, .11), wl, (.24 * cos(b), .24 * sin(b), 1.24), .015, e, (0, 0, b), seg=1) for b in [2 * pi * k / 8 for k in range(8)]]
    g = empty('Gate', (-.0, 2.28, G), r)  # the western gate
    pishtaq(.8, 1.24, .3, .42, .5, .3, mat('sand', .8, 'brick', nrm='brick_n'), mat('deep', .6), (0, -.12, 0), g, trim=mat('clay', .6), uvs=.9, mq=False)
    for s in (-1, 1): lathe('GTow', [(.23, 0), (.17, 1.22), (.22, 1.28), (.22, 1.36)] + [(.18 * cos(q), 1.36 + .2 * sin(q)) for q in [pi / 2 * i / 6 for i in range(7)]], mat('sand', .8, 'brick', nrm='brick_n'), 20, uvs=(3, 3), parent=g, loc=(s * .56, .0, 0)); lathe('GTowC', [(.172, 1.3), (.225, 1.32), (.225, 1.35)], mat('turq', .2), 20, parent=g, loc=(s * .56, 0, 0)); ball('GTip', .03, mat('gold', .3), (s * .56, 0, 1.6), parent=g, sub=1)
    lathe('Kalta', [(.92, 0), (.92, .06), (.86, .1), (.84, .3), (.735, 1.5), (.75, 1.54), (.68, 1.54), (.66, 1.3), (0, 1.3)], mat('turq', .16, 'minaret_xiva'), 48, uvs=(8, 1.1), parent=r, loc=(-1.2, .55, G), smooth=40)
    # Pahlavon Mahmud: the great blue dome
    pishtaq(.9, 1.12, .35, .44, .46, .3, mat('turq', .22, 'girih'), mat('white', .4), (.62, 1.3, G), r, trim=mat('white', .3), uvs=1.0, mq=True); box('PmB', (1.0, .8, .74), BRK('sand'), (.62, 1.86, G + .37), .02, r, uvscale=1.5, seg=1); dome2(.42, (.62, 1.86, G + .74), mat('turq', .14), .24, mat('cobalt', .22, 'bannai'), r, windows=8)
    h = empty('Ayvan', (2.15, .98, G), r); h.rotation_euler = (0, 0, radians(-28)); box('AyB', (.78, .5, .78), ADB('adobe'), (0, .12, .39), .04, h, uvscale=1.4); box('AyR', (.9, .82, .06), mat('wood', .6), (0, -.06, .82), .01, h, seg=1); box('AyT', (.94, .86, .05), ADB('adobe'), (0, -.06, .87), .015, h, seg=1); arch_panel(.26, .34, .12, WD(), (0, -.135, 0), 0, h, mat('turq', .3), .012, 2.6); [column(x, -.4, .8, h, .62, 0) for x in (-.36, 0, .36)]
    e = empty('TowerBody', (1.05, -.35, G), r); lathe('TB', [(.34, 0), (.19, 1)], mat('turq', .18, 'minaret_xiva'), 36, uvs=(4, 1), parent=e, smooth=60); lathe('TPlinth', [(.48, 0), (.48, .06), (.42, .08), (.42, .12), (.36, .15)], mat('stone', .6), 8, parent=r, loc=(1.05, -.35, G), smooth=20)
    t = empty('TowerTop', (1.05, -.35, G + 1), r); r1 = .19; cornice(r1 * 1.04, -.03, 14, mat('white', .35), mat('turq', .2), t, 3, .82); lathe('TtB', [(r1 * 1.42, .1), (r1 * 1.6, .13), (r1 * 1.6, .17), (0, .17)], mat('turq', .2), 28, parent=t); [arch_panel(.085, .17, .06, mat('deep', .6), (r1 * 1.0 * cos(a), r1 * 1.0 * sin(a), .17), a + pi / 2, t, mat('white', .4), .01) for a in [2 * pi * k / 8 for k in range(8)]]
    lathe('TtC', [(r1 * .97, .17), (r1 * .97, .46), (r1 * 1.35, .5), (r1 * 1.35, .55), (r1 * 1.05, .58)] + [(r1 * 1.0 * cos(q), .58 + r1 * 1.3 * sin(q)) for q in [pi / 2 * i / 7 for i in range(8)]], mat('white', .35), 28, parent=t); lathe('TtD', [(r1 * 1.06, .575)] + [(r1 * 1.06 * cos(q), .58 + r1 * 1.36 * sin(q)) for q in [pi / 2 * i / 7 for i in range(8)]], mat('turq', .16), 28, parent=t); tube('TtF', [(0, 0, .82), (0, 0, 1.0)], [.018, .006], mat('gold', .25), 6, t); ball('TtFb', .032, mat('gold', .25), (0, 0, .88), parent=t, sub=2)
    arba(-1.62, -1.28, radians(-18), r, .84); tandir(-.42, -1.78, r); tb = empty('Table', (.12, -2.02, G), r); box_v((.42, .26, .03), (0, 0, .16), tb, 'wood', .006); [box_v((.03, .03, .15), (sx * .17, sy * .09, .075), tb, 'wood', .004) for sx in (-1, 1) for sy in (-1, 1)]
    for k in range(6): o = lathe_v([(0, .018), (.03, .012), (.045, .028), (.062, .022), (.064, 0), (0, 0)], tb, 'bread', 14, (-.13 + .13 * (k % 3), .05 - .1 * (k // 3) + .0, .176), 'bread2')
    [box(nm, (.36, .02, .54), mat('anor', .85, 'carpet'), (x, y, z), .004, r, (radians(6), 0, a), 1.9, 1) for nm, x, y, z, a in (('Kilim', -1.75, 1.62, G + .52, radians(40)),)]; rng = random.Random(6)
    for q in ((-2.6, -.35, .7, 'mul'), (2.55, .05, .62, 'mul'), (-2.2, -1.95, .55, 'round'), (2.2, -1.6, .6, 'bloom'), (-.38, 1.45, .6, 'cypress')): tree2(q[0], q[1], q[2], q[3], r, int(q[0] * 10))
    [lamp(x, y, r, .58) for x, y in ((-.15, -.55), (2.15, -.85))]; tufts(r, scatter(rng, 22, lambda x, y: math.hypot(x, y) > 2.45 and y < 0), rng)

    def poster(p):
        for o in descend(r):
            if o.name == 'TowerBody': o.scale = (1, 1, 3.1)
            if o.name == 'TowerTop': o.location.z = G + 3.1
        lathe('Beam', [(1.45, G + .035), (1.52, G + .035), (1.52, G + .05), (1.45, G + .05)], mat('saffron', .3), 64, parent=p, loc=(1.05, -.35, 0))
    return r, ('TowerBody', 'TowerTop'), poster


# ------------------------------------------------------------------ Samarkand: Registan
def madrasa(loc, rot, parent, w, h, face, panel, wing, cells=2, s=1.0, mins=True, domes=None, lean=1.2):
    e = empty('Madrasa', loc, parent); e.rotation_euler = (0, 0, rot); e.scale = (s,) * 3; wt, tq = mat('white', .28), mat('turq', .16); ww = w * .5
    pishtaq(w, h, .46, w * .52, h * .46, h * .28, face, mat('cobalt', .3), (0, 0, 0), e, trim=wt, uvs=.8, panel=panel, band=mat('cobalt', .25, 'bannai')); xw = w / 2 + ww / 2
    for q in (-1, 1):
        arcade(ww, h * .58, .42, cells, 2, wing, mat('white', .5), (q * xw, .08, 0), 0, e, tq, .7, mat('white', .4, 'lattice'))
        if mins: tower(.125, .092, h * 1.12, mat('turq', .2, 'minaret_xiva'), (q * (w / 2 + ww + .1), .06, 0), tq, e, 22, n=11, lean=q * lean)
    if domes: [dome2(rr, (q * xw, .42, h * .58), tq, .22, mat('turq', .22, 'tiles'), e, ribs=(20, .11), windows=6, seg=60) for q, rr in domes]
    return e


def samarqand():
    r = base('samarqand', .7); tl, gr, bn = mat('turq', .22, 'tiles'), mat('turq', .22, 'girih'), mat('sand', .5, 'bannai')
    madrasa((0, 1.72, G), 0, r, 1.18, 1.72, gr, tl, bn, 2, 1.0, False, None); dome2(.5, (-.9, 2.32, G + .95), mat('turq', .14), .34, mat('cobalt', .25, 'bannai'), r, windows=10); [tower(.105, .085, 1.28, mat('turq', .2, 'minaret_xiva'), (s * 1.27, 1.74, G), mat('turq', .16), r, 20, n=10) for s in (-1, 1)]
    madrasa((-2.02, .72, G), radians(52), r, .98, 1.5, tl, gr, bn, 2, .92, True, None); madrasa((2.02, .72, G), radians(-52), r, .98, 1.5, gr, tl, bn, 2, .92, True, ((-1, .235), (1, .235)))
    pool(4.3, .85, -1.0, r); nz = empty('Nozzles', (0, -1.0, G + .06), r)     # moved in the browser with the parameter m
    for x in (-.95, .95): lathe('Nozzle', [(0, .3), (.07, .3), (.09, .24), (.09, .1), (.17, 0)], mat('gold', .25), 18, parent=nz, loc=(x, 0, 0)); [ball('NzP', .05, mat('gold', .25), (x + .15 * cos(a), .15 * sin(a), .03), (1, .6, .7), nz, 1, (0, 0, a)) for a in [2 * pi * k / 8 for k in range(8)]]
    [lamp(x, y, r, .55) for x, y in ((-1.72, -.02), (1.72, -.02), (-.72, -2.05), (.72, -2.05))]; rng = random.Random(4)
    for q in ((-2.68, -.35, .62, 'cypress'), (2.68, -.35, .62, 'cypress'), (-2.0, -2.0, .46, 'mul'), (2.0, -2.0, .46, 'mul'), (-1.18, .98, .4, 'cypress'), (1.18, .98, .4, 'cypress')): tree2(q[0], q[1], q[2], q[3], r, int(q[0] * 10))
    for x0, y0, a, b in ((-1.55, -2.12, .7, .2), (1.55, -2.12, .7, .2), (0, -2.45, .55, .16)): [ball_v(.028, (x0 + a * rng.uniform(-1, 1), y0 + b * rng.uniform(-1, 1), G + .045), r, c, sub=1, m='foliage') for c in ('red', 'yellow', 'white', 'bloomC') * 6]; tufts(r, [(x0 + a * rng.uniform(-1, 1), y0 + b * rng.uniform(-1, 1)) for _ in range(16)], rng, h=.06)

    def poster(p):
        for a, h, w in ((.95, 2.0, .04), (.72, 1.3, .032), (.5, .75, .026)): curve3(lambda x, a=a, h=h: h * (1 - (x / a) ** 2), -a, a, -1.0, w, mat('aqua', .1), p, oz=G + .3)
    return r, ('Nozzles',), poster


# ------------------------------------------------------------------ Shahrisabz: the fallen arch and cubes
def amir(x, y, parent, s=1.0):
    e = empty('Temur', (x, y, G), parent); e.scale = (s,) * 3; b = mat('bronze', .38, metal=.55); lathe('TPed', [(.34, 0), (.34, .05), (.26, .07), (.24, .3), (.28, .33), (0, .33)], mat('stone', .5), 8, parent=e, smooth=20); z = .33
    P = [lathe('t', [(0, 0), (.13, .0), (.12, .12), (.085, .3), (.1, .4), (.05, .47), (0, .48)], b, 18, loc=(0, 0, z)), ball('t', .058, b, (0, 0, z + .53)), ball('t', 1, b, (0, -.035, z + .49), (.035, .03, .05)), lathe('t', [(.062, 0), (.066, .03), (.03, .09), (0, .13)], b, 14, loc=(0, 0, z + .55)), capsule('t', (-.1, 0, z + .4), (-.15, -.08, z + .24), .035, .026, b), capsule('t', (.1, 0, z + .4), (.13, -.1, z + .28), .035, .026, b)]
    for o in P[:1] + P[3:4]: pass
    o = fuse(P, 'TemurM', .018, 2, .55); o.parent = e; tube('Sword', [(.13, -.12, z + .3), (.15, -.1, z + .02)], .012, b, 6, e); return e


def peak(x, y, h, w, parent, rng):
    """a faceted mountain: green foot, rock, snow"""
    n = 9; e = empty('Peak', (x, y, G - .02), parent); e.rotation_euler = (0, 0, rng.uniform(0, 6)); V, F, K = [], [], []; R = ((1, 0), (.74, .3), (.46, .58), (.24, .8), (0, 1))
    for i, (q, z) in enumerate(R):
        for k in range(n if q else 1): a = 2 * pi * (k + .5 * (i % 2)) / n; j_ = 1 + rng.uniform(-.13, .13) * (i > 0) + .16 * (k % 2) * (0 < i < 4); zz = z * h * (1 + rng.uniform(-.07, .07) * (0 < i < 4)); V.append((w * q * j_ * cos(a), w * q * j_ * sin(a), zz)); K.append(z)
    for i in range(3): F += [t for k in range(n) for t in ((i * n + k, i * n + (k + 1) % n, (i + 1) * n + k), (i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k))]
    F += [(3 * n + k, 3 * n + (k + 1) % n, 4 * n) for k in range(n)]; P, F2, C_ = [], [], []       # separate faces keep a hard edge and a colour of their own
    for f in F:
        z = sum(V[i][2] for i in f) / 3 / h; c = lin('snow') if z > .66 + rng.uniform(-.05, .05) else lin('rock') if z > .3 else lin('leafB'); t = rng.uniform(.86, 1.08); F2.append(tuple(range(len(P), len(P) + 3))); P += [V[i] for i in f]; C_ += [tuple(min(1, q * t) for q in c[:3]) + (1,)] * 3
    o = mesh_obj('PeakM', P, F2, V_('paint', .9), None, 0, e); a_ = o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    for d, c in zip(a_.data, C_): d.color = c


def shahrisabz():
    r = base('shahrisabz', .85); tl, bk, gr = mat('turq', .22, 'tiles'), mat('sand', .7, 'brick', nrm='brick_n'), mat('turq', .22, 'girih'); bn = mat('sand', .5, 'bannai'); rng = random.Random(8); box('Floor', (3.9, 1.4, .05), mat('stone', .6), (0, -.95, G + .025), .015, r, seg=1)
    for k, (a, h, w) in enumerate(((24, .55, .4), (40, .82, .5), (58, .7, .44), (74, 1.12, .56), (91, .9, .5), (107, 1.22, .58), (125, .76, .46), (141, .92, .5), (157, .56, .4))): peak(2.42 * cos(radians(a)), 2.42 * sin(radians(a)), h, w, r, rng)      # the snowy Hisor range
    for s, H in ((-1, 2.95), (1, 2.7)):   # Oqsaroy: two pylons of a fallen arch
        e = empty('Pylon', (s * 1.12, 1.2, G), r); box('Py', (.92, .85, H), bk, (0, 0, H / 2), .02, e, uvscale=.75, seg=1); box('PyT', (.6, .05, H * .82), mat('cobalt', .22), (0, -.44, H * .45), .012, e, seg=1); [box('PyE', (.06, .05, H * .9), mat('white', .3), (q * .36, -.45, H * .45), .01, e, seg=1) for q in (-1, 1)]
        [arch_panel(.36, .34, .2, gr if k % 2 else tl, (0, -.47, .12 + .62 * k), 0, e, mat('white', .3), .016, 1.6) for k in range(4 if s < 0 else 3)]; box('PyI', (.05, .6, H * .55), tl, (-s * .475, 0, H * .32), .01, e, uvscale=.9, seg=1)
        for k in range(5): h = rng.uniform(.06, .28); box('PyR', (.19, .8, h), ADB('sand'), (-.37 + .185 * k, 0, H + h / 2 - .02), .03, e, seg=1)
        lathe('PyC', [(.29, 0), (.29, .12), (.26, .15), (.23, H * .93), (0, H * .95)], bn, 22, uvs=(1, 1.9), parent=e, loc=(s * .5, -.36, 0))
        for k in range(7): t = k / 6; z = 1.5 + 1.05 * t ** .8; w = .1 + .36 * t ** 1.8; box('Sp', (w, .7, .19), ADB('sand'), (-s * (.46 + w / 2 - .02), .03, z), .02, e, seg=1)
    stones(r, [(rng.uniform(-.6, .6), rng.uniform(.9, 1.7)) for _ in range(9)], rng, 'brick', 'clay', .07); amir(0, .62, r, .84)
    for q in ((-2.45, .35, .72, 'bloom'), (2.45, .4, .72, 'bloom'), (-2.55, -.5, .6, 'round'), (2.6, -.45, .6, 'round'), (-1.98, .95, .55, 'cypress'), (1.98, .95, .55, 'cypress'), (.0, -2.45, .5, 'bloom')): tree2(q[0], q[1], q[2], q[3], r, int(q[0] * 10) + 3)
    for s in (-1, 1): [ball_v(.03, (s * 1.5 + .8 * rng.uniform(-1, 1), -2.18 + .26 * rng.uniform(-1, 1), G + .05), r, c, sub=1, m='foliage') for c in ('bloomC', 'red', 'white', 'bloomA') * 9]
    tufts(r, scatter(rng, 60, lambda x, y: abs(x) > 2.1 or y < -1.9), rng, h=.08); [lamp(x, y, r, .55) for x, y in ((-2.1, -.05), (2.1, -.05))]

    def poster(p):
        u = .27
        for n_, x0, c in ((1, -1.65, 'saffron'), (2, -.95, 'anor'), (3, .25, 'turq')):
            for i in range(n_):
                for j in range(n_):
                    for k in range(n_): box('Cu', (u * .95,) * 3, mat('turq', .2, 'tiles') if n_ == 3 else mat(c, .22), (x0 + u * i, -1.2 + u * j, G + .06 + u * (k + .5)), .02, p, uvscale=1 / u / .95 * .5)
    return r, (), poster


# ------------------------------------------------------------------ Moynoq: the sea that went away
def ship(sh, big=True, seed=1):
    st = [(-1.05, .02, .52, .34), (-.95, .22, .5, .16), (-.5, .33, .46, .04), (0, .35, .45, .0), (.5, .3, .5, .03), (.9, .16, .6, .16), (1.12, .015, .72, .42)]; V, F = [], []; k = 9; st2 = spline(st, 3); rng = random.Random(seed)
    for x, b, top, bot in st2:
        for i in range(k): a = pi * i / (k - 1); V.append((x, -b * cos(a), top - (top - bot) * (sin(a) ** .55)))
    m = len(V) // k; F = [(i * k + j, i * k + j + 1, (i + 1) * k + j + 1, (i + 1) * k + j) for i in range(m - 1) for j in range(k - 1)]; h = mesh_obj('Hull', V, F, mat('rust_v', .85, vc=True), None, 45, sh); a_ = h.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); L_ = [lin(c) for c in ('rust2', 'rust', 'C77B45', 'cobalt')]
    for i, d in enumerate(a_.data):       # rust eats the blue paint from below
        z = (V[i][2] - .0) / .55; n_ = rng.random(); t = max(0, min(1, (z - .55 - .5 * (n_ - .5)) / .18)) if big else 0; c = [L_[0][q] * (1 - n_) + (L_[1][q] * .6 + L_[2][q] * .4) * n_ for q in range(3)]; d.color = tuple(c[q] * (1 - t) + L_[3][q] * t for q in range(3)) + (1,)
    h.modifiers.new('s', 'SOLIDIFY').thickness = .025; W = mat('wood', .8); V = [(x, sg * b * .97, top - .07) for x, b, top, bot in st2 for sg in (-1, 1)]; mesh_obj('Deck', V, [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(m - 1)], W, None, 0, sh)
    for sg in (-1, 1): tube('Stripe', [(x, sg * (b + .012), top - .02) for x, b, top, bot in st2], .024, mat('white' if big else 'rust2', .5), 6, sh)
    if not big: [tube('Fr', [(x, -b * .9, top - .05), (x, 0, bot + .05), (x, b * .9, top - .05)], .014, mat('rust2', .8), 5, sh) for x, b, top, bot in st2[3:-3:3]]; return
    wh = mat('white', .55); box('Cabin', (.52, .4, .34), wh, (-.45, 0, .6), .03, sh); box('Bridge', (.3, .34, .24), wh, (-.42, 0, .88), .03, sh); box('BrTop', (.38, .42, .04), mat('rust', .7), (-.42, 0, 1.02), .01, sh, seg=1); [box('BrW', (.012, .26, .1), mat('deep', .2), (-.268, 0, .9), 0, sh)]
    for y in (-1, 1): [rx(lathe('Port', [(0, .012), (.045, .012), (.05, 0)], mat('deep', .2), 14, parent=sh, loc=(x, y * .2, .62)), 90 if y < 0 else -90) for x in (-.6, -.45, -.3)]; tube('Rail', [(x, y * b * .92, top + .1) for x, b, top, bot in st2[4:-3]], .009, mat('white', .5), 4, sh); [tube('RailP', [(x, y * b * .94, top - .02), (x, y * b * .92, top + .1)], .008, mat('white', .5), 4, sh) for x, b, top, bot in st2[4:-3:3]]
    tube('Mast', [(.25, 0, .4), (.25, 0, 1.55)], [.028, .015], mat('wood', .6), 8, sh); tube('Boom', [(.25, 0, 1.3), (.95, 0, .85)], .012, mat('wood', .6), 6, sh); tube('Chim', [(-.62, 0, .7), (-.66, 0, 1.18)], .05, mat('rust2', .7), 12, sh); [tube('Rig', p, .005, mat('deep', .6), 3, sh) for p in ([(.25, 0, 1.52), (1.08, 0, .72)], [(.25, 0, 1.52), (-.42, 0, 1.04)], [(.95, 0, .85), (.95, 0, .62)])]
    V, F = [], []                         # a net hangs from the boom
    tube('Winch', [(.05, -.12, .46), (.05, .12, .46)], .05, mat('rust', .7), 10, sh); mesh_obj('Flag', [(.25, 0, 1.55), (.02, .02, 1.5), (.03, .0, 1.4), (.25, 0, 1.42)], [(0, 1, 2, 3)], V_('cloth', .7), None, 0, sh) and paint(bpy.data.objects['Flag'], 'anor'); bpy.data.objects['Flag'].modifiers.new('s', 'SOLIDIFY').thickness = .008


def moynoq():
    r = base('moynoq', .92, .045, 9); s = empty('Sea', (-1.0, .75, 0), r); D = empty('Dry', (0, 0, 0), r); V = [(0, 0, G + .075)]; n = 72; rng = random.Random(3); ph = [rng.uniform(0, 6) for _ in range(4)]; rad = lambda a: 1 + .035 * sin(3 * a + ph[0]) + .025 * sin(5 * a + ph[1])
    for ring, zz in ((.5, .075), (1, .06)):
        for i in range(n): a = 2 * pi * i / n; V.append((ring * rad(a) * cos(a), ring * rad(a) * sin(a), G + zz))
    F = [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)] + [(1 + i, 1 + n + i, 1 + n + (i + 1) % n, 1 + (i + 1) % n) for i in range(n)]; water(s, [(0, 0), (.01, 0), (0, .01)], G + .05); mesh_obj('SeaM', V, F, mat('water', .06), lambda f, v, c: (c.x, c.y), 0, s)
    ship(empty('Ship', (.75, -.75, G + .04), r)); q = empty('Wreck', (-1.55, -1.75, G - .06), D); q.rotation_euler = (radians(14), radians(-4), radians(28)); q.scale = (.52,) * 3; ship(q, False, 4); q = empty('Wreck', (2.05, -.05, G - .05), D); q.rotation_euler = (radians(-12), radians(5), radians(118)); q.scale = (.46,) * 3; ship(q, False, 7)
    l = empty('Light', (1.72, 1.55, G), r); lathe('LgB', [(.42, 0), (.42, .06), (.36, .08), (.34, .12), (.25, .13), (.15, 1.35), (.21, 1.4), (.21, 1.46), (.1, 1.46), (.1, 1.62), (.15, 1.64), (.1, 1.72), (0, 1.8)], mat('white', .4), 24, parent=l, smooth=30); [lathe('LgS', [(.262 - .08 * z, z), (.262 - .08 * (z + .22), z + .22)], mat('anor', .4), 24, parent=l) for z in (.3, .8)]; ball('Lamp', .085, mat('glow', .2, emit=1.2, col='FFD98A'), (0, 0, 1.54), parent=l, sub=2); [tube('LgR', [(.2 * cos(a), .2 * sin(a), 1.46), (.2 * cos(a), .2 * sin(a), 1.56)], .007, mat('white', .4), 4, l) for a in [2 * pi * k / 10 for k in range(10)]]; tube('LgH', [(.2 * cos(a), .2 * sin(a), 1.56) for a in [2 * pi * k / 20 for k in range(21)]], .007, mat('white', .4), 4, l); arch_panel(.11, .14, .06, WD(), (.0, -.248, .13), 0, l, None)
    h = empty('Hut', (2.35, .85, G), r); h.rotation_euler = (0, 0, radians(-24)); box('HutB', (.5, .4, .34), mat('white', .8, nrm='adobe_n'), (0, 0, .17), .02, h, uvscale=2); mesh_obj('HutR', [(-.3, -.26, .33), (.3, -.26, .33), (.3, .26, .33), (-.3, .26, .33), (-.3, 0, .52), (.3, 0, .52)], [(0, 1, 5, 4), (2, 3, 4, 5), (0, 4, 3), (1, 2, 5)], mat('cobalt', .6), None, 0, h); arch_panel(.12, .2, .02, WD(), (-.1, -.205, 0), 0, h); box('HutW', (.11, .01, .1), mat('glow', .4, emit=1, col='FFD98A'), (.12, -.203, .2), 0, h)
    an = empty('Anchor', (.15, -2.1, G + .02), D); an.rotation_euler = (radians(-74), 0, radians(24)); an.scale = (1.25,) * 3; a_ = mat('rust2', .7); tube('An', [(0, 0, 0), (0, 0, .42)], .022, a_, 7, an); tube('An', [(-.17, 0, .12), (-.1, 0, .03), (0, 0, 0), (.1, 0, .03), (.17, 0, .12)], .02, a_, 7, an); tube('An', [(-.09, 0, .36), (.09, 0, .36)], .014, a_, 6, an); tube('An', [(.045 * cos(t), 0, .465 + .045 * sin(t)) for t in [2 * pi * k / 12 for k in range(13)]], .012, a_, 5, an)
    bt = empty('Boat', (-2.35, -.42, G + .01), r); bt.rotation_euler = (radians(8), 0, radians(62)); bt.scale = (.36, .42, .42); st = spline([(-1, .02, .4, .3), (-.8, .26, .34, .1), (0, .36, .3, 0), (.8, .26, .36, .1), (1.05, .02, .5, .32)], 3); V = [(x, -b * cos(pi * i / 6), top - (top - bot) * sin(pi * i / 6) ** .7) for x, b, top, bot in st for i in range(7)]; paint(mesh_obj('BoatH', V, [(i * 7 + j, i * 7 + j + 1, i * 7 + j + 8, i * 7 + j + 7) for i in range(len(st) - 1) for j in range(6)], V_('paint', .8), None, 50, bt), 'wood', 'turq'); bpy.data.objects['BoatH'].modifiers.new('s', 'SOLIDIFY').thickness = .05; [box_v((.2, .62, .04), (x, 0, .26), bt, 'wood', .01) for x in (-.4, .35)]
    for q in ((-.75, -2.4, .9), (2.55, -.7, .85), (1.15, .75, .75), (.35, 2.45, 1.0), (-2.45, -1.3, .8), (1.55, -2.1, .8), (.6, .35, .65), (-.35, -1.35, .6), (2.3, 1.6, .7), (-.6, 2.5, .75)): saxaul(q[0], q[1], q[2], D, int(q[0] * 9))
    [lathe_v([(0, .012), (.03, .008), (.045, 0), (.03, -.002), (0, 0)], D, 'bread2', 7, (x, y, G + .05), 'white') for x, y in scatter(rng, 16, lambda x, y: y < .2)]; stones(r, scatter(rng, 10, lambda x, y: math.hypot(x, y) > 2.2), rng, 'rock', 'stone2', .05)

    def poster(p):
        for o in descend(r):
            if o.name == 'Sea': o.scale = (1.45, 1.35, 1)
            if o.name == 'Ship': o.rotation_euler = (radians(9), radians(3), radians(-12))
    return r, ('Sea', 'Ship', 'Dry'), poster


SCALE = 1.16                             # the city grows, the plate stays 5 units wide


def finish(root, extra=()):
    """scale the city and put it on its plate"""
    for o in [root] + list(extra): o.scale = (SCALE,) * 3
    bpy.context.view_layer.update()
    pl = plate(root['plate']); return pl


CITIES = dict(toshkent=toshkent, margilon=margilon, raboti=raboti, urganch=urganch, buxoro=buxoro, xiva=xiva, samarqand=samarqand, shahrisabz=shahrisabz, moynoq=moynoq)
