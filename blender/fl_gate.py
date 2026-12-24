"""The gate of a city: a portal between two towers. The doors are a coordinate plane: the seam between them is the axis Oy, the belt is the axis Ox, a nail stands on every whole point. The gallery above has four niches for the lamps of the four criteria.
The graph on the doors, the light, the sky and the next city are made by src/three/gate.ts.
usage: blender -b --factory-startup --python fl_gate.py -- OUT_DIR export[,atlas,samples] | view:WIDTH:HEIGHT:SAMPLES[:open]"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fl_machine import *

KEEP = ('LeafL', 'LeafR', 'Seal', 'Lamp', 'Chick')
U, OZ = .4, 1.66                        # side of a square on the doors, height of the belt
AW, SP, RI, DP = 3.3, 3.42, 1.42, 1.4   # the opening: width, spring of the arch, its rise, depth of the portal
YD = .36                                # the plane of the doors
NICHE = [-1.725, -.575, .575, 1.725]    # places of the lamps
ZN = 5.36                               # foot of the gallery


def shift(o, du, dv):
    for l in o.data.uv_layers[0].data: l.uv = (l.uv[0] + du, l.uv[1] + dv)
    return o


def prism(nm, P, d, m, loc, p, uvs=1.0, rot=None):
    """a flat outline in the plane of the picture, d is its thickness"""
    n = len(P); V = [(x, 0, z) for x, z in P] + [(x, d, z) for x, z in P]
    o = mesh_obj(nm, V, [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], m, lambda f, v, c: ((c.x + c.y) * uvs + .5, c.z * uvs), 30, p, loc)
    if rot: o.rotation_euler = rot
    return o


def merlon(x, y, z, w, h, d, m, p, rot=0):
    """a tooth of the wall with a pointed top"""
    o = prism('Mer', [(-w / 2, 0), (w / 2, 0), (w / 2, h * .5), (w * .3, h * .76), (0, h), (-w * .3, h * .76), (-w / 2, h * .5)], d, m, (x, y, z), p, 1.2)
    if rot: o.rotation_euler = (0, 0, rot)
    return o


def arched(w, h, d, front, inner, p, uvs, n=30):
    """a wall with an open passage: face, back and top have one material, the passage another"""
    a = AW / 2; X = [-w / 2, -a] + [-a * cos(pi * i / n) for i in range(1, n)] + [a, w / 2]; bot = lambda x: 0 if abs(x) > a - 1e-6 else SP + arch_y(x / a, RI); V, F = [], []
    def quad(*q): i = len(V); V.extend(q); F.append((i, i + 1, i + 2, i + 3))
    for i in range(len(X) - 1):
        x0, x1 = X[i], X[i + 1]; side = i in (0, len(X) - 2); b0, b1 = (0, 0) if side else (max(bot(x0), SP), max(bot(x1), SP))
        quad((x0, 0, b0), (x1, 0, b1), (x1, 0, h), (x0, 0, h)); quad((x1, d, b1), (x0, d, b0), (x0, d, h), (x1, d, h)); quad((x0, 0, h), (x1, 0, h), (x1, d, h), (x0, d, h))
    mesh_obj('Wall', V, F, front, lambda f, v, c: (c.x * uvs + .5, c.z * uvs), 30, p); V, F, L = [], [], [0]
    P = [(-a, 0), (-a, SP)] + [(x, max(bot(x), SP)) for x in X[2:-2]] + [(a, SP), (a, 0)]
    for i in range(len(P) - 1): L.append(L[-1] + math.dist(P[i], P[i + 1])); q = [(P[i][0], 0, P[i][1]), (P[i + 1][0], 0, P[i + 1][1]), (P[i + 1][0], d, P[i + 1][1]), (P[i][0], d, P[i][1])]; k = len(V); V += q; F.append((k, k + 1, k + 2, k + 3))
    return mesh_obj('Vault', V, F, inner, lambda f, v, c: (c.y * 1.0, L[v // 4 + (1 if v % 4 in (1, 2) else 0)] * 1.0), 40, p)


def rope(P, R, r, pitch, mats, p, y, k=7, seg=5):
    """twisted strands along a path in the plane of the picture"""
    Q = [Vector((x, y, z)) for x, z in P]; L = [0]
    for a, b in zip(Q, Q[1:]): L.append(L[-1] + (b - a).length)
    N = int(L[-1] / pitch * k) + 1; j0 = 0; C = []
    for i in range(N):
        s = L[-1] * i / (N - 1)
        while j0 < len(L) - 2 and L[j0 + 1] < s: j0 += 1
        t = (Q[j0 + 1] - Q[j0]).normalized(); C.append((Q[j0] + t * (s - L[j0]), t, s))
    for j, m in enumerate(mats):
        W = []
        for c, t, s in C: b = Vector((0, -1, 0)); n = t.cross(b).normalized(); f = 2 * pi * (s / pitch + j / len(mats)); W.append(tuple(c + (n * cos(f) + b * sin(f)) * R))
        tube('Rope', W, r, m, seg, p)


def inside(x, z, g=0): return abs(x) < AW / 2 - g and SP + .1 + g < z < SP + arch_y(x / (AW / 2), RI) - g


def panjara(p, y, m, boss):
    """the lattice above the doors: rods in four directions, coloured glass behind them"""
    c = AW / 10; z0 = SP + .1; T, K = [], []
    for D in ((1, 0), (0, 1), (1, 1), (1, -1)):
        for k in range(-26, 27):
            if D == (1, 0): q = (0, z0 + k * c)
            elif D == (0, 1): q = (k * c, z0)
            else: q = (k * c * 2, z0)
            run = []
            for i in range(-260, 261):
                x, z = q[0] + D[0] * i * .015, q[1] + D[1] * i * .015
                if inside(x, z, -.03): run.append((x, z))
                elif run:
                    if len(run) > 6: tube('Rod', [(run[0][0], y, run[0][1]), (run[-1][0], y, run[-1][1])], .019, m, 4, p, False)
                    run = []
    for i in range(-5, 5):
        for j in range(5):
            x0, zz = i * c, z0 + j * c; q = [(x0, zz), (x0 + c, zz), (x0 + c, zz + c), (x0, zz + c)]; o = (x0 + c / 2, zz + c / 2)
            for e in range(4):
                a, b = q[e], q[(e + 1) % 4]
                if any(inside(u, v, -.1) for u, v in (a, b, o)): T.append((a, b, o)); K.append(('F2AC2A', '12A0A6', 'CB2840', '2F63D8')[(i + j) % 2 * 2 + (e % 2)])
            if inside(*o, .06): ball('Bs', .036, boss, (o[0], y - .02, o[1]), (1, .6, 1), p, 1)
    V = [(u, y + .05, v) for t in T for u, v in t]; o = mesh_obj('Glass', V, [(3 * i, 3 * i + 1, 3 * i + 2) for i in range(len(T))], V_('glassv', .2), None, 0, p); a = o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); [setattr(a.data[3 * i + e], 'color', srgb(k)) for i, k in enumerate(K) for e in range(3)]; o.data.color_attributes.active_color = a


def leaf(s, r):
    """one door: squares of the coordinate plane, a brass nail on every whole point, its part of both axes"""
    e = empty('LeafL' if s < 0 else 'LeafR', (s * 1.64, YD, OZ), r); X = lambda x: s * x - s * 1.64; rng = random.Random(5 + s); gd = mat('gold', .28); ir = mat('bronze', .4)
    paint(box('Pl', (1.62, .1, 3.24), V_('paint', .6), (X(.82), .02, 0), .012, e, seg=1), '4A2C19')
    for i in range(4):
        for j in range(8): k = .5 + .5 * ((i + j) % 2) + rng.uniform(-.2, .2); c = [a + (b - a) * k for a, b in zip(srgb('6F4527'), srgb('83542F'))]; paint(box('Pn', (.355, .06, .355), V_('paint', .6), (X(U * (i + .5)), -.045, U * (j - 3.5)), .022, e, seg=1), tuple(c))
    for i in range(1, 4):
        for j in range(-3, 4):
            if j: ball('Nl', .021, ir, (X(U * i), -.05, U * j), (1, .9, 1), e, 1)
    # axes: the belt and one half of the seam, both end with an arrow
    box('Bel', (1.6, .05, .062), gd, (X(.8), -.085, 0), .012, e, seg=1); box('Seam', (.032, .05, 3.2), gd, (X(.016), -.085, 0), .008, e, seg=1)
    for i in range(1, 4): box('Tk', (.022, .03, .15), gd, (X(U * i), -.09, 0), .005, e, seg=1)
    for j in range(-3, 4):
        if j: box('Tk', (.075, .03, .022), gd, (X(.037), -.09, U * j), .005, e, seg=1)
    prism('ArY', [(X(0), 1.6), (X(.085), 1.41), (X(0), 1.41)] if s > 0 else [(X(0), 1.6), (X(0), 1.41), (X(.085), 1.41)], .06, gd, (0, -.125, 0), e)
    if s > 0: prism('ArX', [(X(1.6), 0), (X(1.41), .085), (X(1.41), -.085)], .06, gd, (0, -.125, 0), e)
    # iron frame and hinges
    for z in (-1.59, 1.59): box('Rl', (1.62, .13, .06), ir, (X(.81), .0, z), .012, e, seg=1)
    box('St', (.05, .13, 3.24), ir, (X(1.615), 0, 0), .012, e, seg=1); [lathe('Hg', [(0, -.17), (.05, -.17), (.05, .17), (0, .17)], ir, 10, parent=e, loc=(X(1.64), -.05, z)) for z in (-1.15, 1.15)]


def gate3(skin=None):
    # 'skin' takes the colour of the city, the names of the textures may be exchanged in the browser
    r = empty('GateScene'); sk = mat('skin', .2, metal=.02, col='12A0A6'); fc = mat('white2', .35, 'facade'); wh, tq, co, gd, wd = mat('white', .4), mat('turq', .2), mat('cobalt', .2), mat('gold', .28), mat('wood', .5, 'carved'); A, B, C = mat('band', .22, 'tiles'), mat('field', .22, 'girih'), mat('belt', .25, 'bannai'); W = 4.6; bx = lambda s, m, l, v=.03, p=r, **k: box('Bx', s, m, l, v, p, **k)
    # ---- the portal: face, passage, gallery, frame
    arched(W, ZN, DP, B, fc, r, .56)
    P = [(-AW / 2 - .1, .62)] + [(-AW / 2 - .1, SP)] + [((AW / 2 + .1) * q, SP + arch_y(q, RI) + .1 * (1 + .25 * (1 - abs(q)))) for q in [-cos(pi * i / 34) for i in range(1, 34)]] + [(AW / 2 + .1, SP), (AW / 2 + .1, .62)]
    rope(P, .05, .056, .4, (sk, co), r, -.05); tube('RpIn', [(x * (AW / 2 + .012) / (AW / 2 + .1), -.02, z - (.09 if z > SP else 0)) for x, z in P], .032, gd, 6, r)
    for s in (-1, 1):
        lathe('Vase', [(.0, 0), (.2, 0), (.2, .07), (.13, .12), (.12, .17), (.185, .3), (.175, .42), (.11, .52), (.13, .58), (.15, .62), (.0, .64)], wh, 20, parent=r, loc=(s * (AW / 2 + .1), -.05, 0))
        x = s * (AW / 2 + W / 2) / 2 + s * .075; bx((.42, .08, .98), mat('marble', .3, col='E9EDF6'), (x, -.02, .5), .02, seg=1); bx((.46, .12, .06), wh, (x, -.02, 1.0), .02, seg=1); bx((.46, .12, .1), co, (x, -.02, .05), .02, seg=1)
        bx((.42, .05, 2.3), wh, (x, -.01, 2.2), .015, seg=1); shift(bx((.34, .06, 2.2), C, (x, -.015, 2.2), .01, uvscale=1.0, seg=1), .5, .5)
    arcade(W, 1.5, 1.5, 4, 1, fc, mat('niche', .5, col='14307F'), (0, 0, ZN), 0, r, trim=tq, uvs=1.0); bx((W, .12, .09), tq, (0, -.02, ZN), .02, seg=1)
    H = 7.42
    for s in (-1, 1):
        x = s * (W / 2 + .27); shift(bx((.54, 1.6, H), A, (x, .68, H / 2), .02, uvscale=.94, seg=1), .25, .1)
        for q in (-.27, .27): bx((.07, .1, H), wh, (x + q, -.12, H / 2), .02, seg=1)
        bx((.72, .3, .34), wh, (x, -.05, .17), .04); bx((.68, .26, .08), co, (x, -.05, .37), .02, seg=1)
    zt = (ZN + 1.5 + H) / 2; hb = H - ZN - 1.5; shift(bx((W + 1.08, 1.6, hb), A, (0, .68, zt), .02, uvscale=.94, seg=1), .25, .22); [bx((W + 1.1, .1, .07), wh, (0, -.12, z), .02, seg=1) for z in (H - hb, H)]
    # stalactites under the cornice, teeth on top
    for j, (n, z, y, q) in enumerate(((23, H + .1, -.1, .125), (24, H + .25, -.19, .125))): [ball('Mq', q, wh if (i + j) % 2 else tq, ((i - (n - 1) / 2) * 5.7 / n, y, z), (1, .9, 1.25), r, 1) for i in range(n)]
    bx((6.05, 1.95, .13), wh, (0, .66, H + .42), .03); bx((6.1, 2.0, .06), gd, (0, .66, H + .51), .02, seg=1); [merlon((i - 4) * .63, -.2, H + .54, .46, .46 if i % 2 else .56, .2, co if i % 2 else sk, r) for i in range(9)]
    # step and sill, beam above the doors, lattice with coloured glass
    bx((3.7, .7, .1), wh, (0, -.12, .05), .03); bx((3.3, .3, .27), wd, (0, YD, SP - .01), .03, uvscale=.93, seg=1); bx((3.3, .34, .035), gd, (0, YD, SP - .14), .01, seg=1); [ball('Rs', .055, gd, (x * .5, YD - .16, SP - .01), (1, .5, 1), r, 1) for x in range(-3, 4)]; panjara(r, YD, mat('rod', .4, col='F3E3BE'), gd)
    # ---- towers: a dome on the right, a nest of storks on the left
    for s in (-1, 1):
        x, y, h = s * 3.86, .72, 4.95; lathe('TwP', [(0, 0), (1.26, 0), (1.26, .3), (1.16, .42), (1.13, .5)], wh, 40, parent=r, loc=(x, y, 0)); lathe('Tw', [(1.1, 0), (.94, h)], mat('tower', .7, 'minaret_xiva'), 44, uvs=(5, 1), parent=r, loc=(x, y, 0), smooth=60)
        cornice(1.0, h - .16, 22, wh, tq, r, 3, 2.7, (x, y)); lathe('TwB', [(.98, h + .27), (1.42, h + .3), (1.42, h + .52), (1.36, h + .56), (0, h + .56)], co, 44, parent=r, loc=(x, y, 0)); lathe('TwG', [(1.43, h + .36), (1.46, h + .4), (1.43, h + .44)], gd, 44, parent=r, loc=(x, y, 0)); zz = h + .56
        if s > 0: dome2(.98, (x, y, zz), sk, .42, fc, r, h=.92, ribs=(28, .1), seg=84, windows=10)
        else:
            [merlon(x + 1.22 * sin(a), y - 1.22 * cos(a), zz, .4, .42, .14, wh if k % 2 else sk, r, a) for k, a in enumerate([2 * pi * i / 16 for i in range(16)])]
            lathe('NsF', [(0, 0), (.62, 0), (.6, .34), (.68, .4), (0, .42)], mat('clay', .8), 18, parent=r, loc=(x, y, zz)); rng = random.Random(4)
            for k in range(46):
                a = rng.uniform(0, 6.28); q = rng.uniform(.52, .72); z = zz + .42 + rng.uniform(0, .26); t = a + pi / 2 + rng.uniform(-.5, .5); l = rng.uniform(.24, .42); c = Vector((x + q * cos(a), y + q * sin(a), z)); v = Vector((cos(t), sin(t), rng.uniform(-.25, .25))) * l; tube_v([tuple(c - v), tuple(c + v)], rng.uniform(.018, .03), r, rng.choice(('A77B45', '8B6236', 'C49A5C', '6E4E2C')), 4)
            lathe_v([(0, .5), (.42, .5), (.56, .6), (.62, .68)], r, 'C49A5C', 18, (x, y, zz))
    # ---- the city wall
    ad = mat('side_adobe', .9, col='DDB98A'); a2 = ad
    for s in (-1, 1):
        o = prism('Wl', [(-.62, 0), (.62, 0), (.44, 3.5), (-.44, 3.5)], 6.6, ad, (s * 4.6 if s > 0 else -11.2, .9, 0), r, .5); o.rotation_euler = (0, 0, -pi / 2); o.location = (s * 7.9 - 3.3, .9, 0); o.scale = (1, 1, 1)
        [merlon(s * (5.05 + .62 * i), .52, 3.48, .44, .46, .22, ad, r) for i in range(10)]; bx((6.6, .1, .09), a2, (s * 7.9, .46, 3.4), .02, seg=1)
        for u in (7.0, 10.4): lathe('Bst', [(1.12, 0), (.74, 3.6), (.82, 3.68), (.82, 3.84), (0, 3.84)], ad, 26, uvs=(3, 2), parent=r, loc=(s * u, .5, 0), smooth=50); [merlon(s * u + .68 * sin(a), .5 - .68 * cos(a), 3.84, .3, .38, .13, ad, r, a) for a in [2 * pi * i / 12 for i in range(12)]]; [tube_v([(s * u + 1.04 * sin(a) * k, .5 - 1.04 * cos(a) * k, z), (s * u + 1.3 * sin(a) * k, .5 - 1.3 * cos(a) * k, z + .02)], .035, r, 'wood', 6) for z, k in ((1.2, 1), (2.4, .88)) for a in (-.7, 0, .7)]
    # ---- the road and small things in front
    rng = random.Random(11); y = 1.5; k = 0; road = 'plate_road'
    while y > -8.6:
        h = rng.uniform(.5, .66); n = 5; off = .36 if k % 2 else 0
        for i in range(n + (1 if k % 2 else 0)):
            x0 = -1.8 + .72 * i - off; x1 = x0 + .72; x0, x1 = max(x0, -1.8), min(x1, 1.8)
            if x1 - x0 > .1: t = rng.uniform(-.09, .09); box_v((x1 - x0 - .03, h - .03, .08), ((x0 + x1) / 2, y - h / 2, .0), r, tuple(min(1, q * (1 + t)) for q in srgb(rng.choice(('E6DCC6', 'DCCFB4', 'EFE6D3')))), 0, rough=.8, m=road)
        for s in (-1, 1): box_v((.16, h - .03, .13), (s * 1.92, y - h / 2, .01), r, 'C9A06C' if k % 2 else 'BC8F5B', 0, rough=.8, m=road)
        y -= h; k += 1
    for x, y, s in ((2.62, -1.0, 1.35), (-3.3, -1.15, 1.25), (4.7, -1.5, 1.5), (-5.0, -1.4, 1.6)): lathe('Pot', [(0, 0), (.24, 0), (.36, .3), (.38, .42), (.32, .42), (.3, .36), (0, .36)], mat('turq', .22) if x > 0 else co, 20, parent=r, loc=(x, y, 0)); tree2(x, y, s, 'round', r, int(x * 7) % 9, .34)
    for x, y, s, c in ((3.35, -1.75, 1, 'clay'), (3.72, -1.45, .8, 'kiln')): lathe_v([(0, 0), (.13 * s, 0), (.25 * s, .2 * s), (.26 * s, .36 * s), (.13 * s, .54 * s), (.1 * s, .62 * s), (.15 * s, .68 * s), (.1 * s, .68 * s), (0, .6 * s)], r, c, 18, (x, y, 0))
    pts = []; [pts.append((x, y)) for x, y in ((rng.uniform(-7, 7), rng.uniform(-7, -.9)) for _ in range(60)) if abs(x) > 2.3]; tufts(r, [(x, y, .0) for x, y in pts], rng)
    mesh_obj('Swap', [(0, 0, -5), (.1, 0, -5), (.1, 0, -4.9)], [(0, 1, 2)], mat('tower2', .7, 'minaret_buxoro'), [(0, 0), (1, 0), (1, 1)], 0, r)      # brings the second pattern of the towers
    # ---- things moved by the browser
    leaf(-1, r); leaf(1, r)
    e = empty('Seal', (0, -14, 0), r); [box('Sl', (.27, .06, .27), gd, (0, 0, 0), .012, e, (0, q * pi / 4, 0), seg=1) for q in (0, 1)]; rx(lathe('SlR', [(.085, .03), (.125, .035), (.125, .05), (.085, .05)], tq, 20, parent=e, loc=(0, 0, 0))); ball('SlB', .07, mat('anor', .2), (0, -.045, 0), (1, .7, 1), e, 2)
    e = empty('Lamp', (0, -18, 0), r); lathe('LmB', [(0, -.36), (.05, -.36), (.07, -.3), (.17, -.25), (.2, -.2), (.0, -.2)], gd, 8, parent=e, smooth=20); lathe('LmG', [(.165, -.2), (.205, -.04), (.165, .15)], mat('glow', .3, emit=1.0, col='FFD98A'), 8, parent=e, smooth=20); lathe('LmC', [(.0, .15), (.21, .15), (.21, .19), (.15, .25), (.07, .32), (.05, .38), (0, .4)], gd, 8, parent=e, smooth=20)
    [tube('LmR', [(q0 * cos(a), q0 * sin(a), z) for q0, z in ((.17, -.2), (.21, -.04), (.17, .15))], .012, gd, 4, e) for a in [2 * pi * k / 8 for k in range(8)]]; tube('LmH', [(.05 * cos(a), 0, .44 + .05 * sin(a)) for a in [2 * pi * k / 12 for k in range(13)]], .011, gd, 5, e)
    # a chick of the stork: only its upper half can be seen above the nest
    e = empty('Chick', (0, -22, 0), r); ball_v(.17, (0, 0, .02), e, 'F4F1EA', 'FFFFFF', (1, 1, 1.15), 2); ball_v(.125, (0, 0, .29), e, 'FFFFFF', None, (1, 1, 1), 2); [ball_v(.022, (s * .055, -.105, .315), e, '1C1E27', None, (1, 1, 1), 1, rough=.2) for s in (-1, 1)]
    [tube_v([(0, -.1, .28 + .012 * s), (0, -.2, .285 + .03 * s), (0, -.29, .29 + .055 * s)], [.038, .024, .004], e, 'E8702F', 6) for s in (-1, 1)]; [tube_v([(0, .0, .4), (.03 * s, .02, .46 + .01 * s)], [.014, .003], e, 'D9DDE8', 4) for s in (-1, 0, 1)]
    return r


def tufts(p, pts, rng):
    """grass between the stones"""
    for x, y, z in pts:
        for k in range(rng.randint(3, 6)): a = rng.uniform(0, 6.28); h = rng.uniform(.08, .2); tube_v([(x + .05 * cos(a), y + .05 * sin(a), z), (x + .14 * cos(a), y + .14 * sin(a), z + h)], [.018, .003], p, rng.choice(('leafA', 'leafB', 'olive')), 3)


if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:]; out, mode = a[0], a[1]; reset(); root = gate3()
    if mode.startswith('export'): ship(root, KEEP, os.path.join(out, 'gate.glb'), mode, True)
    else:
        # a picture for the eye: everything in its place, a sample graph on the doors
        _, w, h, smp, *t = mode.split(':'); N = {o.name: o for o in descend(root)}; N['Seal'].location = (0, YD - .16, OZ); lp = N['Lamp']
        for x in NICHE: q = lp.copy(); bpy.context.collection.objects.link(q); q.location = (x, .12, ZN + .55); [(lambda c: (bpy.context.collection.objects.link(c), setattr(c, 'parent', q)))(c.copy()) for c in lp.children]
        P = [(U * v / 10, YD - .19, OZ + U * (-(v / 10) ** 2 + 2 * v / 10 + 2)) for v in range(-16, 37)]
        if t == ['open']: N['LeafL'].rotation_euler = (0, 0, radians(96)); N['LeafR'].rotation_euler = (0, 0, radians(-96))
        else: tube('Gr', P, .03, mat('gr', .3, emit=1.5, col='FFC247'), 8)
        bpy.ops.mesh.primitive_plane_add(size=60); g = bpy.context.object; g.data.materials.append(mat('soil2', .95, col='DDC08E'))
        studio('BFD3F5', res=(int(w), int(h)), samples=int(smp), strength=.9, sun=3.0); camera((0, -17.2, 2.9), (0, 0, 3.95), 64); shot(os.path.join(out, 'gate.png'))
