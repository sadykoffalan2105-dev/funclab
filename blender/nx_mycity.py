"""The city that the pupil builds. It is planned on a coordinate plane (one unit is one unit of the model): two avenues are the axes and
every district lies along the graph of its own function. The numbers are the same as in src/data/plan.ts.
Every one of the 45 steps adds one group of things, P<district>_<step>; group P9_0 (the avenues, the hills) is always there.
The browser shows a group part by part, so every vertex knows: _POP the foot of its thing, _LAG number of the group + order in it, _REL how high it is in its thing (0..1).
usage: blender -b --factory-startup --python nx_mycity.py -- OUT export[,atlas,samples] | look:WxH:STEPS:X,Y,Z:TX,TY,TZ:LENS[:dusk]"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from nx_kit import *
import nx_kit
from math import atan2
from nx_cities import one_skin, APART

KEEP = ['Cab', 'Tram', 'Caps', 'CraneA'] + ['Rot%d' % i for i in range(5)]
PH = {}; TOP = [None]; PAL.setdefault('teal', '14A098')
GREEN = (('2F8F5B', '8FD46A'), ('3A9A55', 'A4DD74'), ('2A8264', '6FCB7A'), ('4C9A3E', 'B9DE6A'))
CY, LM, CO, SN, BL = '7FE9FF', 'C5F04A', 'FF6B57', 'FFC42E', '4E7BFF'
A45 = atan2(1, 2)


def phase(k, s): e = empty('P%d_%d' % (k, s), (0, 0, 0), TOP[0]); PH[k * 5 + s] = e; return e


def grow(o, how): o['grow'] = how; return o


def group(parent, name='G', loc=(0, 0, 0), rot=0): e = empty(name, loc, parent); e.rotation_euler = (0, 0, rot); return e


def arc(f, a, b, n=30): return [(a + (b - a) * i / n, f(a + (b - a) * i / n)) for i in range(n + 1)]


def side(P, o):
    """the same line moved sideways"""
    R = []
    for i, p in enumerate(P): a, b = Vector(P[max(0, i - 1)]), Vector(P[min(len(P) - 1, i + 1)]); d = (b - a).normalized(); R.append((p[0] - d.y * o, p[1] + d.x * o))
    return R


def lt(x, y, s, parent, seed=0, kind=0, z=0.0):
    """a tree of few triangles"""
    rng = random.Random(seed * 13 + 5); e = empty('Tr', (x, y, z), parent); e.scale = (s,) * 3; e.rotation_euler = (0, 0, rng.uniform(0, 6)); A, B = rng.choice(GREEN); tube_v([(0, 0, 0), (0, 0, .44)], [.034, .02], e, 'wood3', 5)
    if kind == 1: o = blob(.17, (0, 0, .78), e, A, B, rng, 1, 1, .05); o.rotation_euler = (0, 0, 0); o.scale = (1, 1, 2.3)
    else: blob(.27, (0, 0, .62), e, A, B, rng, .94, 1, .08); blob(.17, (.17, .05, .5), e, A, B, rng, .9, 1, .08); blob(.15, (-.14, -.07, .52), e, A, B, rng, .9, 1, .08)
    return e


def lamp3(x, y, parent, rot=0, h=.56, z=0.0): e = group(parent, 'Lp', (x, y, z), rot); tube_v([(0, 0, 0), (0, 0, h), (.14, 0, h + .035)], [.013, .009, .006], e, 'graph', 5); box_v((.13, .036, .014), (.13, 0, h + .024), e, 'FFE2A6', 0, m='led'); return e


def seat(x, y, rot, parent, z=0.0): e = group(parent, 'St', (x, y, z), rot); box_v((.3, .09, .02), (0, 0, .08), e, 'wood3', 0); box_v((.3, .014, .07), (0, .045, .14), e, 'wood3', 0); [box_v((.018, .08, .08), (s * .11, 0, .04), e, 'graph', 0) for s in (-1, 1)]; return e


def mini(x, y, w, d, h, parent, rot=0, kind='W', c='white2', tint='sky', c2='coral', z=0.0):
    """an ordinary house of the city: walls with windows, a shop floor, a roof with a parapet"""
    e = group(parent, 'Mn', (x, y, z), rot); P = rrect(w, d, .05, 2); loft(off(P, .012), .17, e, 'G', bay=.12, fh=.17, col=c2, tint='dark', roof=c2); loft(P, h - .17, e, kind, (0, 0, .17), bay=.15, fh=.17, col=c, tint=tint, roof='concrete'); slab(off(P, .02), h - .01, h + .035, c, e); box_v((w * .34, d * .36, .1), (w * .12, 0, h + .08), e, 'steel', 0); return e


def fence(P, parent, h=.12, c='white2'): return tube_v([(x, y, h) for x, y in P], .008, parent, c, 4)


def strip(pts, w, z, c, parent, o=0.0, m='paint', k=2): return grow(ribbon(pts, w, z, c, parent, m=m, k=k, o=o), 'l')


def deck(x, y, ang, L, w, parent, z=.115, led_c='FFD98A'):
    """a low bridge over the canal; the road goes up and down again"""
    e = group(parent, 'Deck', (x, y, 0), ang); n = 16; f = lambda t: .028 + (z - .028) * min(1, 2.6 * sin(pi * t)) ** .8; pts = [(-L / 2 + L * i / n, f(i / n)) for i in range(n + 1)]
    mesh_v('Dk', [(px, sy * w / 2, q) for px, q in pts for sy in (-1, 1)], [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(n)], 'asphalt', e, sm=60); mesh_v('Ds', [(px, sy * (w / 2 + .07), q + dz) for px, q in pts for sy in (-1, 1) for dz in (.012, -.05)], [q_ for i in range(n) for q_ in ((4 * i + 1, 4 * i + 5, 4 * i + 4, 4 * i), (4 * i + 2, 4 * i + 6, 4 * i + 7, 4 * i + 3))], 'white2', e, sm=60)
    for s in (-1, 1):
        mesh_v('Dw', [(px, s * (w / 2 + a), q + .012) for px, q in pts for a in (0, .07)], [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1)[::s] for i in range(n)], 'white2', e, sm=60); tube_v([(px, s * (w / 2 + .055), q + .13) for px, q in pts[1:-1]], .009, e, 'white2', 4); [tube_v([(px, s * (w / 2 + .055), q), (px, s * (w / 2 + .055), q + .13)], .006, e, 'white2', 3) for px, q in pts[1:-1:2]]; led([(px, s * (w / 2 + .076), q - .01) for px, q in pts], .008, led_c, e, 4)
    dashes([(-L / 2, 0), (L / 2, 0)], .3, .15, .018, z + .004, 'white2', e) if False else None; return e


def river(pts, w, z, parent, n=4):
    """moving water between two banks; _SHORE tells the browser how near the bank is"""
    m = mat('water', .06); V, F, S = [], [], []
    for i, p in enumerate(pts):
        a, b = Vector(pts[max(0, i - 1)]), Vector(pts[min(len(pts) - 1, i + 1)]); d = (b - a).normalized()
        for j in range(n + 1): q = -1 + 2 * j / n; V.append((p[0] - d.y * q * w / 2, p[1] + d.x * q * w / 2, z)); S += [0.0, q]
    F = [(i * (n + 1) + j, (i + 1) * (n + 1) + j, (i + 1) * (n + 1) + j + 1, i * (n + 1) + j + 1) for i in range(len(pts) - 1) for j in range(n)]; me = bpy.data.meshes.new('Water'); me.from_pydata(V, [], F); me.uv_layers.new(name='UV'); me.materials.append(m); o = link(bpy.data.objects.new('Water', me), parent); me.attributes.new('_SHORE', 'FLOAT2', 'POINT').data.foreach_set('vector', S); return o


# ------------------------------------------------------------------ 1. f(x): a tower; every number of a floor has one height
def toshkent():
    X, Y, H = -2, 3, 5.2; f = lambda t: (1 - .3 * t ** 2.1, .1 * t, 0, 0); P = ell(1.36, 1.22, 34, 2.5); lx, ly = 0, -.79
    p = phase(0, 0); g = group(p, 'Fnd', (X, Y, 0)); slab(rrect(2.3, 2.3, .4, 6), 0, .05, 'pave', g, m='pave'); slab(ell(1.66, 1.52, 34, 2.5), .05, .12, 'concrete', g); [lathe_v([(.05, .12), (.05, .34), (0, .34)], group(p, 'Pile', (X, Y, 0)), 'concrete', 8, (.52 * cos(a), .46 * sin(a), 0)) for a in [2 * pi * k / 10 for k in range(10)]]
    grow(led([(X, .3, .03), (X, Y - 1.1, .03)], .012, CO, p, 4), 'l'); grow(led([(-.3, Y, .03), (X + 1.1, Y, .03)], .012, CO, p, 4), 'l')
    p = phase(0, 1); g = group(p, 'Frm', (X, Y, 0)); loft(rrect(.42, .4, .03, 1), H - .5, g, 'V', bay=.2, fh=.4, col='concrete', tint='dark', roof='concrete'); fins(off(P, -.05), [.3 + .41 * k for k in range(12)], .0, .035, 'concrete', g, f=f, h=H); m = len(P)
    for k in range(0, m, 4): tube_v([(q[0], q[1], H * t) for t in [j / 8 for j in range(9)] for q in turn([(P[k][0] * .93, P[k][1] * .93)], f(t)[1], 0, 0, f(t)[0])], .018, g, 'steel', 4)
    s = group(p, 'Shaft', (X + lx, Y + ly, 0)); [tube_v([(sx * .12, sy * .1, .05), (sx * .12, sy * .1, H - .75)], .011, s, 'white2', 4) for sx in (-1, 1) for sy in (-1, 1)]; [tube_v([(sx * .12, -.1, .12 + .41 * k), (-sx * .12, -.1, .12 + .41 * (k + 1))], .006, s, 'white2', 3) for k in range(10) for sx in (1,)]
    for k in range(11): z = .3 + .41 * k; box_v((.26, .01, .014), (0, -.1, z), s, 'white2', 0); [box_v((.01, .2, .014), (sx * .12, 0, z), s, 'white2', 0) for sx in (-1, 1)]
    p = phase(0, 2); g = group(p, 'Fas', (X, Y, 0)); cut = lambda px, py: (px / 1.2 + .5) * .62; loft(P, H, g, 'G', f=f, rows=14, bay=.1, fh=.137, col='white2', tint='sky', slope=cut, roof='steel', sm=50); s2, a2 = f(1)[:2]; Q = turn(P, a2, 0, 0, s2); led([(x, y, H - cut(x, y) + .012) for x, y in Q + Q[:1]], .018, '9FF0FF', g); fins(P, [.3 + .41 * k for k in range(1, 11)], .03, .03, 'white2', g, f=f, h=H)
    [mesh_v('Lk', [(sx * .1, ly + .1, .3 + .41 * k) for sx in (-1, 1)] + [(sx * .1, -.4, .3 + .41 * k) for sx in (1, -1)], [(0, 1, 2, 3)], 'white2', g) for k in range(1, 10)]
    p = phase(0, 3); g = group(p, 'Sq', (X, Y, 0)); [lt(X + 1.36 * cos(a), Y + 1.36 * sin(a), .62, p, k, k % 3 == 0) for k, a in enumerate([radians(20 + 35 * q) for q in range(10)]) if not 235 < 20 + 35 * k < 305]; [seat(X + 1.0 * cos(a), Y + 1.0 * sin(a), a - pi / 2, p, .05) for a in (radians(200), radians(340), radians(50), radians(130))]
    pool2([(X + .62 + .26 * cos(a), Y - .98 + .16 * sin(a)) for a in [2 * pi * k / 18 for k in range(18)]], p, .03, base=.05); flowers([(X - .95, Y - 1.05), (X - .4, Y - 1.05), (X - .4, Y - .8), (X - .95, Y - .8)], p, 34, 4, z=.05); lamp3(X - .95, Y - .55, p, 0, z=.05); lamp3(X + .98, Y - .55, p, pi, z=.05)
    p = phase(0, 4); s = group(p, 'Ls', (X + lx, Y + ly, 0)); [led([(sx * .125, -.108, .06), (sx * .125, -.108, H - .75)], .009, LM, s, 4) for sx in (-1, 1)]; c = group(p, 'Cab', (X + lx, Y + ly, .08)); box_v((.2, .17, .24), (0, 0, .12), c, 'FFF1C9', .02, m='led'); box_v((.21, .18, .03), (0, 0, .25), c, 'coral', .006, m='gloss'); box_v((.21, .18, .03), (0, 0, .0), c, 'coral', .006, m='gloss')
    d = group(p, 'Dk', (X, Y, 0)); z = 4.1; s1 = f(z / H)[0]; slab(turn(P, 0, 0, 0, s1 * 1.42), z, z + .05, 'white2', d, m='gloss', bottom=True); edge(turn(P, 0, 0, 0, s1 * 1.44), z + .03, d, LM, .012); fence(turn(P, 0, 0, 0, s1 * 1.38) + turn(P[:1], 0, 0, 0, s1 * 1.38), d, z + .19); tube_v([(-.2, .05, H - .3), (-.2, .05, H + .7)], [.02, .006], d, 'white2', 5); ball_v(.03, (-.2, .05, H + .72), d, CO, m='led')


# ------------------------------------------------------------------ 2. y = kx: a tram line through the origin
def andijon():
    a, b = (-10, -5), (10, 5); n = Vector((-sin(A45), cos(A45))); L = 2 * 125 ** .5; at = lambda x, o=0: (x + n.x * o, x / 2 + n.y * o)
    p = phase(1, 0); grow(slab([at(-10, -.38), at(10, -.38), at(10, .38), at(-10, .38)], 0, .045, 'lawn', p, m='grass', c2='lawn2'), 'l'); grow(rails([a, b], p, .045), 'l')
    p = phase(1, 1); [grow(tube_v([(*at(-10, s * .085), .66), (*at(10, s * .085), .66)], .0045, p, 'graph', 3), 'l') for s in (-1, 1)]
    for x in [-9.2 + 1.84 * k for k in range(11)]:
        if abs(x) > .7: q = at(x, .42); e = group(p, 'Po', (q[0], q[1], 0), A45); tube_v([(0, 0, 0), (0, 0, .76)], [.02, .012], e, 'steel', 6); tube_v([(0, 0, .72), (0, -.5, .69)], .007, e, 'steel', 4)
    p = phase(1, 2); d = group(p, 'Dep', (-9.75, -4.875, 0), A45); w, l, h = .84, 2.1, .52; [box_v((l, .04, h), (0, s * w / 2, h / 2), d, 'white2', 0) for s in (-1, 1)]; m = 10; R = [(w / 2 * 1.08 * cos(pi * k / m), h - .02 + .26 * sin(pi * k / m)) for k in range(m + 1)]
    r = mesh_v('Rf', [(sx * l / 2 * 1.04, y, z) for y, z in R for sx in (-1, 1)], [(2 * k, 2 * k + 1, 2 * k + 3, 2 * k + 2) for k in range(m)], 'white2', d, m='gloss', rough=.25, sm=60); md = r.modifiers.new('s', 'SOLIDIFY'); md.thickness = .03; [led([(sx * l / 2 * 1.045, y, z) for y, z in R], .012, CO, d) for sx in (-1, 1)]; [box_v((.05, w * 1.05, .02), (px, 0, h + .235), d, 'ink', 0, m='gloss') for px in (-.6, -.2, .2, .6)]; mini(-9.95, -5.86, 1.15, .5, .66, p, A45, 'B', 'white2', 'teal', 'coral')
    p = phase(1, 3); c = group(p, 'Cs'); slab(ell(2.1, 2.1, 40), 0, .05, 'pave', c, m='pave'); [paint(tube('Rg', [(q * cos(t), q * sin(t), .92) for t in [2 * pi * k / 40 for k in range(41)]], .035, V_('gloss', .25), 6, c, False), 'white2') for q in (.92, .72)]; led([(.98 * cos(t), .98 * sin(t), .92) for t in [2 * pi * k / 40 for k in range(41)]], .014, CO, c)
    mesh_v('Cn', [(q * cos(t), q * sin(t), .945) for t in [2 * pi * k / 40 for k in range(40)] for q in (.72, .92)], [(2 * k, 2 * k + 1, (2 * k + 3) % 80, (2 * k + 2) % 80) for k in range(40)], 'BFE6FF', c, m='gloss'); [tube_v([(.94 * cos(t), .94 * sin(t), .05), (.8 * cos(t), .8 * sin(t), .92)], [.02, .012], c, 'white2', 5) for t in [radians(q) for q in (14, 62, 76, 118, 166, 194, 242, 256, 298, 346)]]
    for x in (-6, 6):
        q = at(x, -.42); e = group(p, 'Stp', (q[0], q[1], 0), A45); box_v((1.5, .24, .09), (0, 0, .045), e, 'walk', 0); box_v((1.3, .34, .022), (0, -.02, .56), e, 'white2', .008, m='gloss'); [tube_v([(s * .5, -.08, .09), (s * .5, -.08, .55)], .014, e, 'white2', 5) for s in (-1, 1)]; box_v((1.0, .012, .3), (0, -.1, .27), e, 'BFE6FF', 0, m='gloss', rough=.1); led([(-.65, .15, .575), (.65, .15, .575)], .009, CO, e, 4); seat(0, -.05, 0, e, .09)
    p = phase(1, 4); q = at(-3.2); t = group(p, 'Tram', (q[0], q[1], .045), A45); [wagon(t, 'Wg', (dx, 0, 0), nose, 'white2', 'coral', .92, .27, .33).__setattr__('rotation_euler', (0, 0, r)) for dx, nose, r in ((.93, True, 0), (0, False, 0), (-.93, True, pi))]; [tube_v([(dx - .06, 0, .33), (dx + .02, 0, .5), (dx - .04, 0, .6)], .006, t, 'graph', 3) for dx in (-.5, .5)]
    [grow(led([(*at(-8.6, s * .4), .05), (*at(10, s * .4), .05)], .007, CO, p, 4), 'l') for s in (-1, 1)]


# ------------------------------------------------------------------ 3. y = kx + b: three parallel rows of panels
def navoiy():
    T = [(x, -x / 4 - 2.2 + b) for b in (0, -1.2, -2.4) for x in [5.0 + .92 * i for i in range(7)]]; r = -atan2(1, 4)
    p = phase(2, 0)
    for b in (0, -1.2, -2.4): grow(ribbon([(4.55, -4.55 / 4 - 2.2 + b), (10.95, -10.95 / 4 - 2.2 + b)], .74, .014, 'E6D9BE', p), 'l')
    for x, y in T: e = group(p, 'Sp', (x, y, 0), r); [tube_v([(s * .24, 0, 0), (s * .24, 0, .27)], .016, e, 'steel', 5) for s in (-1, 1)]; [box_v((.1, .1, .03), (s * .24, 0, .02), e, 'concrete', 0) for s in (-1, 1)]
    p = phase(2, 1); [grow(tube_v([(4.35, -4.35 / 4 - 2.2 + b, .12), (10.85, -10.85 / 4 - 2.2 + b, .12)], .016, p, 'coral', 5), 'l') for b in (0, -1.2, -2.4)]; grow(tube_v([(4.35, -3.29, .12), (4.35, -6.5, .12), (4.0, -6.5, .12)], .02, p, 'coral', 5), 'l'); [box_v((.18, .14, .3), (4.35, -4.35 / 4 - 2.2 + b, .15), p, 'white2', .01) for b in (0, -1.2, -2.4)]
    p = phase(2, 2)
    for x, y in T: e = group(p, 'Pn', (x, y, .3), r); t = empty('Tl', (0, 0, 0), e); t.rotation_euler = (radians(27), 0, 0); box_v((.84, .6, .018), (0, 0, 0), t, 'white2', 0); cells([(-.405, -.285, .0105), (.405, -.285, .0105), (.405, .285, .0105), (-.405, .285, .0105)], 6, 4, t)
    p = phase(2, 3); slab(turn(rrect(1.9, 1.7, .08, 2), 0, 3.45, -6.75), 0, .035, 'concrete', p); store(p, 3.35, -6.35); store(p, 3.35, -6.95); lathe_v([(.2, .035), (.2, .62), (.17, .68), (0, .7)], p, 'white2', 20, (4.1, -7.1, 0), m='gloss'); [paint(tube('Rg', [(4.1 + .204 * cos(t), -7.1 + .204 * sin(t), z) for t in [2 * pi * k / 20 for k in range(21)]], .013, led_m(), 4, p, False), c) for z, c in ((.18, LM), (.32, LM), (.46, SN))]
    p = phase(2, 4); [lamp3(x, s * .47, p, -s * pi / 2) for x, s in [(-10.6 + 1.62 * k, 1 if k % 2 else -1) for k in range(14)] if abs(x) > 1.3 and abs(abs(x) - 8) > .7]; [lamp3(s * .47, y, p, pi if s > 0 else 0) for y, s in [(-2 + 1.45 * k, 1 if k % 2 else -1) for k in range(8)] if abs(y) > 1.3]
    [grow(led([(s0 * 1.1, s * .35, .035), (s0 * 11.5, s * .35, .035)], .008, 'FFD98A', p, 4), 'l') for s in (-1, 1) for s0 in (-1, 1)]; [grow(led([(s * .35, y0, .035), (s * .35, y1, .035)], .008, 'FFD98A', p, 4), 'l') for s in (-1, 1) for y0, y1 in ((1.1, 8.6), (-1.1, -2.5))]


# ------------------------------------------------------------------ 4. y = k/x: wind turbines along a branch of the hyperbola
def beruniy():
    P = [(-2, 7), (-2.8, 5), (-4.6, 14 / 4.6), (-7, 2), (-10.5, 14 / 10.5)]; H, R = 2.5, 1.16
    p = phase(3, 0)
    for x, y in P: e = group(p, 'Fd', (x, y, 0)); slab(ell(.72, .72, 24), 0, .05, 'concrete', e); slab(ell(.36, .36, 20), .05, .12, 'white2', e)
    grow(ribbon([(-x, 14 / x) for x in (1.75, 2, 2.4, 2.9, 3.6, 4.6, 5.8, 7.4, 9.2, 11)], .16, .015, 'E6D9BE', p, k=4), 'l')
    p = phase(3, 1); [lathe_v([(.085, .1), (.04, H)], p, 'white2', 12, (x, y, 0), m='gloss', rough=.35) for x, y in P]
    p = phase(3, 2)
    for i, (x, y) in enumerate(P):
        e = group(p, 'Nc', (x, y, 0)); box_v((.11, .3, .11), (0, .04, H + .03), e, 'white2', .03, m='gloss', rough=.35); rt = empty('Rot%d' % i, (0, -.15, H + .03), e); lathe_v([(0, -.09), (.03, -.07), (.05, -.02), (.05, .04), (0, .05)], rt, 'white2', 12, m='gloss').rotation_euler = (pi / 2, 0, 0)
        for q in range(3):
            b = empty('Bl', (0, 0, 0), rt); b.rotation_euler = (0, q * 2 * pi / 3 + i * .5, 0); V = []
            for z_, cw, th in ((.03, .035, .03), (.16, .085, .02), (.45, .062, .013), (.8, .036, .008), (1, .012, .004)): V += [(-cw * .3, 0, z_ * R), (cw * .2, -th, z_ * R), (cw * .7, 0, z_ * R), (cw * .2, th, z_ * R)]
            o = mesh_v('Blade', V, [(j * 4 + k, j * 4 + (k + 1) % 4, (j + 1) * 4 + (k + 1) % 4, (j + 1) * 4 + k) for j in range(4) for k in range(4)] + [(16, 17, 18, 19)], 'white2', b, m='gloss', rough=.3, sm=50); a = o.data.color_attributes['Col']; [setattr(a.data[k], 'color', lin('coral')) for k in range(12, 20)]
    p = phase(3, 3); [greenhouse(p, x, y, 1.5, .56, .36) for x, y in ((-9.7, 4.0), (-9.7, 4.8), (-7.6, 4.2), (-7.6, 5.0))]
    for x, y in ((-9.7, 4.0), (-9.7, 4.8), (-7.6, 4.2), (-7.6, 5.0)): e = group(p, 'Bd', (x, y, 0)); [box_v((1.36, .1, .1), (0, q, .07), e, '4C9A3E', 0, m='foliage') for q in (-.15, .02, .18)]
    p = phase(3, 4)
    for k, (x0, x1, y) in enumerate(((-10.6, -6.4, 5.7), (-10.4, -5.6, 6.12), (-9.9, -4.9, 6.54), (-9.2, -4.3, 6.96), (-8.2, -3.8, 7.38))): grow(slab([(x0, y), (x1, y), (x1 + .1, y + .32), (x0 + .2, y + .32)], 0, .05, ('7CC451', 'E8C34A', '56A84B')[k % 3], p, m='grass', c2='lawn2'), 'l')
    [edge([(x + .37 * cos(t), y + .37 * sin(t)) for t in [2 * pi * k / 20 for k in range(20)]], .055, p, CY, .009) for x, y in P]


# ------------------------------------------------------------------ 5. y = |x|: stands for a show of drones
def buxoro():
    C = (0, -5.0); p = phase(4, 0); slab([(C[0] + 1.32 * cos(t), C[1] + 1.32 * sin(t)) for t in [2 * pi * k / 48 for k in range(48)]], 0, .045, 'pave', p, m='pave')
    G = [(C[0] + .56 * i, C[1] + .56 * j) for i in (-1, 0, 1) for j in (-1, 0, 1)] + [(C[0] + 1.0 * cos(t), C[1] + 1.0 * sin(t)) for t in (radians(0), radians(90), radians(180), radians(270))]; p = phase(4, 1)
    for x, y in G[:9]: e = group(p, 'Pd', (x, y, 0)); slab(ell(.34, .34, 18), .045, .06, 'ink', e); edge(ell(.36, .36, 18), .062, e, BL, .009)
    p = phase(4, 2); g = group(p, 'Hg', (-2.55, -6.75, 0), -pi / 4); m = 12; w, d, h = 1.6, .95, .56; R = [(w / 2 * cos(pi * k / m), h * sin(pi * k / m)) for k in range(m + 1)]; o = mesh_v('Hs', [(x, sy * d / 2, z) for x, z in R for sy in (-1, 1)], [(2 * k, 2 * k + 2, 2 * k + 3, 2 * k + 1) for k in range(m)], 'white2', g, m='gloss', rough=.25, sm=60); md = o.modifiers.new('s', 'SOLIDIFY'); md.thickness = .04
    mesh_v('Hb', [(x * .97, d / 2 - .06, z * .97) for x, z in R], [tuple(range(m + 1))], 'BFE6FF', g, m='gloss'); [led([(x, sy * (d / 2 + .004), z) for x, z in R], .013, BL, g) for sy in (-1, 1)]; slab(rrect(1.9, 1.3, .1, 3), 0, .03, 'concrete', g); [drone(g, 'Dr', .9, 'coral', (x, -.1, .1)) for x in (-.35, .1, .5)]
    p = phase(4, 3)
    for sx in (-1, 1):
        for k in range(4):
            o0, o1 = .1 + .17 * k, .1 + .17 * (k + 1); q = 2 ** .5; e0, e1 = [(0, -7 - o * q) for o in (o0, o1)]; f0, f1 = [(sx * (2.6 + o / q), -4.4 - o / q) for o in (o0, o1)]; grow(slab([e0, f0, f1, e1][::sx], 0, .07 + .055 * k, ('white2', 'E3EAF6', 'white2', 'azure')[k], p, ch=.01), 'l')
    p = phase(4, 4); grow(led([(-2.6, -4.4, .06), (0, -7, .06), (2.6, -4.4, .06)], .02, BL, p), 'l'); q = .78; grow(led([(-2.6 - q / 2 ** .5, -4.4 - q / 2 ** .5, .245), (0, -7 - q * 2 ** .5, .245), (2.6 + q / 2 ** .5, -4.4 - q / 2 ** .5, .245)], .012, CO, p), 'l')
    for sx in (-1, 1): e = group(p, 'Mst', (sx * 3.25, -4.55, 0)); tube_v([(0, 0, 0), (0, 0, 1.35)], [.03, .016], e, 'graph', 6); [box_v((.1, .05, .07), (dx, -.02, 1.3 + dz), e, 'F6FBFF', .0, m='led') for dx in (-.09, .09) for dz in (0, .1)]


# ------------------------------------------------------------------ 6. y = sqrt(x): a capsule that rises along a mast
def xiva():
    X, Y = 1.35, 5.0; f = lambda x: max(0, x - 1) ** .5 + 5; p = phase(5, 0); g = group(p, 'Bs', (X, Y, 0)); slab(ell(1.5, 1.5, 36), 0, .06, 'pave', g, m='pave'); slab(ell(1.0, 1.0, 32), .06, .15, 'white2', g); edge(ell(1.02, 1.02, 32), .11, g, CY, .01)
    p = phase(5, 1); g = group(p, 'Ms', (X, Y, 0)); lathe_v([(.2, .15), (.13, .5), (.1, 1.6), (.09, 4.5), (.05, 4.62), (.014, 5.5)], g, 'white2', 16, m='gloss', rough=.25); [led([(.1 * cos(t), .1 * sin(t), .7), (.093 * cos(t), .093 * sin(t), 4.45)], .008, CY, g, 4) for t in (radians(210), radians(330), radians(90))]; [lathe_v([(.105, z), (.125, z + .02), (.105, z + .04)], g, 'graph', 14) for z in (1.4, 2.4, 3.4, 4.4)]
    p = phase(5, 2); c = group(p, 'Caps', (X, Y, .34)); lathe_v([(.13, .02), (.42, .0), (.5, .07), (.52, .1)], c, 'white2', 28, m='gloss'); lathe_v([(.515, .1), (.53, .17), (.515, .25)], c, 'ink', 28, m='gloss', rough=.06); lathe_v([(.52, .25), (.5, .28), (.4, .34), (.13, .36)], c, 'white2', 28, m='gloss'); edge(ell(1.06, 1.06, 28), .1, c, LM, .012); edge(ell(.98, .98, 28), .27, c, CY, .009)
    p = phase(5, 3); A = arc(f, 2.3, 10.2, 24); strip(A, .42, .02, 'walk', p); [strip(A, .1, .03, 'lawn', p, s * .3, 'grass') for s in (-1, 1)]; k = 0
    for s in (-1, 1):
        for x, y in side(arc(f, 2.7, 10, 10), s * .52): k += 1; lt(x, y, .52 + .12 * (k % 3), p, k + 40, k % 2)
    amphi(p, 3.3, 8.1, .55, 4, 15, 165, step=.17, z=.085); [seat(x, y, atan2(1, 2 * (x - 1) ** .5) + (pi if s < 0 else 0), p, .02) for x, y, s in [(q, f(q) + s * .13, s) for q, s in ((3.4, 1), (5.2, -1), (7, 1), (8.8, -1))]]
    p = phase(5, 4); grow(led([(x, y, .035) for x, y in arc(f, 1.9, 10.2, 40)], .016, CY, p), 'l'); g = group(p, 'Tp', (X, Y, 0)); paint(tube('Rg', [(.3 * cos(t), .3 * sin(t), 4.7) for t in [2 * pi * k / 28 for k in range(29)]], .022, led_m(), 6, g, False), LM); [tube_v([(.04 * cos(t), .04 * sin(t), 4.62), (.3 * cos(t), .3 * sin(t), 4.7)], .008, g, 'white2', 4) for t in (0, 2 * pi / 3, 4 * pi / 3)]; ball_v(.03, (0, 0, 5.52), g, CO, m='led')


# ------------------------------------------------------------------ 7. a parabola: a canal, bridges, a fountain at the vertex
def samarqand():
    f = lambda x: x * x / 20 - 3.2; A = arc(f, -9, 9, 72); W = .86; p = phase(6, 0); strip(A, W, .02, '6E7F9C', p, k=1); [strip(A, .1, .06, 'white2', p, s * (W / 2 + .04), k=1) for s in (-1, 1)]
    for s in (-1, 1):
        S = side(A, s * (W / 2 - .01)); V = [(x, y, z) for x, y in S for z in (.02, .06)]; grow(mesh_v('Wl', V, [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1)[::-s] for i in range(len(S) - 1)], 'D5DDEE', p, sm=0), 'l')
    B = [(sx * 9.38, f(9) + .16) for sx in (-1, 1)]
    for x, y in B: slab([(x + .72 * cos(t), y + .72 * sin(t)) for t in [2 * pi * k / 30 for k in range(30)]], 0, .055, 'white2', p); slab([(x + .6 * cos(t), y + .6 * sin(t)) for t in [2 * pi * k / 30 for k in range(30)]], .02, .057, '6E7F9C', p)
    p = phase(6, 1); [grow(tube_v([(x, y, .055) for x, y in side(arc(f, -8.6, 8.6, 40), s * .26)], .022, p, c, 5), 'l') for s, c in ((-1, 'azure'), (1, 'coral'))]; J = [.45 * k for k in range(-7, 8) if k]; [lathe_v([(.05, .03), (.05, .07), (.03, .1), (0, .1)], p, 'graph', 9, (x, f(x), 0)) for x in J]
    p = phase(6, 2); grow(river(arc(f, -9.2, 9.2, 60), W, .045, p), 'l'); [river([(x + .62 * q, y) for q in (-1, -.92, -.7, -.35, 0, .35, .7, .92, 1)], .01, .06, p) if False else water(p, [(x + .6 * cos(t), y + .6 * sin(t)) for t in [2 * pi * k / 28 for k in range(28)]], .06, 'Pool') for x, y in B]
    deck(-8, 0, 0, 1.9, .5, p); deck(8, 0, 0, 1.9, .5, p); deck(0, -3.2, pi / 2, 1.7, .5, p); q = group(p, 'Tdk', (-4.434, -2.217, 0), A45); box_v((1.7, .62, .03), (0, 0, .032), q, 'white2', 0); [led([(-.85, s * .32, .05), (.85, s * .32, .05)], .008, CO, q, 4) for s in (-1, 1)]; deck(4.9, f(4.9), atan2(1, -.49) + pi, 1.5, .26, p, .2, CY)
    p = phase(6, 3); D = [x for x in [-7.2 + .9 * k for k in range(17)] if abs(x) > .7 and abs(x + 4.43) > .9 and abs(x - 4.9) > .5]
    for a0, a1 in ((-7.2, -5.4), (-3.6, -.55), (.55, 4.5), (5.3, 7.2)): [strip(arc(f, a0, a1, 14), .3, .03, 'walk', p, s * .68, k=1) for s in (-1, 1)]
    for i, x in enumerate(D):
        for s in (-1, 1):
            q = side(arc(f, x - .1, x + .1, 2), s * .82)[1]; (lt(q[0], q[1], .5, p, i * 2 + 80 + s, (i + s) % 3 == 0) if (i + (s > 0)) % 2 else lamp3(q[0], q[1], p, atan2(x / 10, 1) + (-s) * pi / 2, .5, .0))
    p = phase(6, 4); [grow(led([(x, y, .07) for x, y in side(arc(f, a0, a1, 24), s * (W / 2 + .04))], .011, '53D9FF', p, 4), 'l') for s in (-1, 1) for a0, a1 in ((-7.1, -5.3), (-3.6, -.5), (.5, 7.1))]; [paint(tube('Rg', [(x + .075 * cos(t), f(x) + .075 * sin(t), .07) for t in [2 * pi * k / 12 for k in range(13)]], .009, led_m(), 4, p, False), CY) for x in J]


# ------------------------------------------------------------------ 8. y = x^3: houses of ready modules
def yangitosh():
    f = lambda x: (x - 8) ** 3 / 8 + 2.3; H = [(5.85, 3), (6.55, 4), (7.27, 5), (8, 6), (8.73, 5), (9.45, 4), (10.15, 3)]; an = lambda x: atan2(3 * (x - 8) ** 2 / 8, 1); w, d, h = .6, .44, .27; COL = ('coral', 'sun', 'teal', 'white2', 'azure', 'lime')
    p = phase(7, 0); strip(arc(f, 5.7, 10.3, 30), .16, .016, 'walk', p, -.42, k=1)
    for x, n in H: e = group(p, 'Sl', (x, f(x), 0), an(x)); slab(rrect(w + .16, d + .16, .05, 2), 0, .07, 'concrete', e)
    p = phase(7, 1)
    for x, n in H:
        e = group(p, 'Fr', (x, f(x), .07), an(x)); [tube_v([(sx * w * .47, sy * d * .46, 0), (sx * w * .47, sy * d * .46, h * n)], .013, e, 'steel', 4) for sx in (-1, 1) for sy in (-1, 1)]
        for k in range(1, n + 1): [box_v((w * .94, .014, .014), (0, sy * d * .46, h * k), e, 'steel', 0) for sy in (-1, 1)]; [box_v((.014, d * .92, .014), (sx * w * .47, 0, h * k), e, 'steel', 0) for sx in (-1, 1)]
    crane(p, 8.05, 3.2, 2.7, 1.5, -.6)
    p = phase(7, 2)
    for i, (x, n) in enumerate(H):
        for k in range(n): e = group(p, 'Mo', (x, f(x), .07 + h * k), an(x)); c = COL[(i * 2 + k * 3) % 6]; s = ((k % 3) - 1) * .035; loft(turn(rrect(w, d, .03, 2), 0, s, 0), h - .014, e, 'W' if (i + k) % 3 else 'G', bay=.15, fh=h, col=c, tint='dark' if k % 2 else 'sky', roof=c); box_v((.17, .08, .012), (s - .12, -d / 2 - .035, .03), e, 'white2', 0); box_v((.17, .008, .07), (s - .12, -d / 2 - .073, .06), e, 'BFE6FF', 0, m='gloss')
    p = phase(7, 3); slab([(8.0 + 1.75 * cos(t) * 1.0, 1.24 + .42 * sin(t)) for t in [2 * pi * k / 32 for k in range(32)]], 0, .04, 'lawn', p, m='grass', c2='lawn2'); [lt(x, y, .5, p, i + 120, i % 3 == 0) for i, (x, y) in enumerate(((6.5, 1.35), (6.9, 1.0), (7.35, 1.45), (8.9, 1.0), (9.3, 1.42), (9.55, 1.05), (8.45, 1.5)))]
    e = group(p, 'Pl', (8.0, 1.15, .04)); slab(ell(.7, .42, 20), 0, .012, 'sun', e); tube_v([(-.2, 0, 0), (-.2, 0, .24), (.06, 0, .24), (.06, 0, 0)], .012, e, 'coral', 5); tube_v([(.06, 0, .22), (.26, 0, .02)], .028, e, 'azure', 5); seat(-.5, -.1, 0, e); seat(.55, -.1, 0, e)
    p = phase(7, 4)
    for i, (x, n) in enumerate(H): e = group(p, 'Rg', (x, f(x), .07 + h * n), an(x)); edge(rrect(w + .02, d + .02, .04, 2), .0, e, SN, .011); rng = random.Random(i); [blob(rng.uniform(.05, .08), (dx, rng.uniform(-.08, .1), .05), e, '2F8F5B', '8FD46A', rng, .85, 1) for dx in (-.19, -.05, .12, .2)]


# ------------------------------------------------------------------ 9. S(t) = S0 * q^t: strips of trees like a bar chart
def moynoq():
    B = [(-10 + t, .6 * 1.35 ** t) for t in range(7)]; Y0 = -8; w = .74; cells_ = []
    for t, (x, S) in enumerate(B):
        m = max(2, round(S / .3)); cells_ += [(x + sx * .17, Y0 + S * (j + .5) / m, t, j) for j in range(m) for sx in (-1, 1)]
    p = phase(8, 0)
    for x, S in B: slab(turn(rrect(w, S, .1, 3), 0, x, Y0 + S / 2), 0, .035, 'C9A26B', p, c2='B88C55')
    e = group(p, 'Ho'); [slab([(x + .075 * cos(a), y + .075 * sin(a)) for a in [2 * pi * k / 9 for k in range(9)]], .03, .0385, '6B4A2C', e) for x, y, t, j in cells_]
    p = phase(8, 1)
    for x, S in B: [grow(tube_v([(x + sx * .17, Y0 + .02, .05), (x + sx * .17, Y0 + S - .04, .05)], .013, p, 'ink', 5), 'l') for sx in (-1, 1)]
    grow(tube_v([(-10.4, Y0 - .12, .05), (-3.5, Y0 - .12, .05)], .024, p, 'azure', 6), 'l'); lathe_v([(.16, 0), (.16, .42), (0, .5)], p, 'azure', 16, (-10.75, Y0 - .1, 0), m='gloss')
    p = phase(8, 2)
    for i, (x, y, t, j) in enumerate(cells_): rng = random.Random(i); e = group(p, 'Sa', (x, y, .035)); tube_v([(0, 0, 0), (0, 0, .1)], .008, e, 'wood3', 4); blob(.05, (0, 0, .13), e, '5DB04E', 'B9E07A', rng, 1.2, 1)
    p = phase(8, 3); [lt(x, y, .5 + .1 * ((i * 7) % 3), p, i + 200, i % 4 == 1, .03) for i, (x, y, t, j) in enumerate(cells_) if (i + j) % 2 == 0]
    p = phase(8, 4)
    for x, S in B: slab(turn(rrect(w, S, .1, 3), 0, x, Y0 + S / 2), .02, .042, 'lawn', p, m='grass', c2='lawn2')
    [lt(x, y, .62 + .1 * ((i * 5) % 3), p, i + 300, 0, .03) for i, (x, y, t, j) in enumerate(cells_) if (i + j) % 2]; [edge(turn(rrect(w + .06, S + .06, .1, 3), 0, x, Y0 + S / 2), .03, p, '8CF5B0', .008) for x, S in B]


# ------------------------------------------------------------------ ordinary houses: one or two for every step, where there is room
def homes():
    """x, y, width, depth, height, turn, kind, wall, glass, shop, group"""
    a = A45; Q = [
        (-3.7, 1.2, .8, .5, .9, 0, 'W', 'white2', 'sky', 'coral', 1), (-4.75, 1.15, .7, .5, .7, 0, 'B', 'FFE9C9', 'dark', 'azure', 3), (-.95, 1.15, .62, .55, 1.25, 0, 'V', 'white2', 'teal', 'sun', 2), (-.95, 4.6, .6, .7, 1.5, 0, 'B', 'white2', 'ice', 'coral', 4), (-.95, 6.0, .6, .62, 1.05, 0, 'W', 'FFE9C9', 'dark', 'teal', 17), (-5.8, .95, .7, .42, .55, 0, 'W', 'white2', 'sky', 'sun', 18), (-1.0, 8.1, .7, .55, .75, 0, 'B', 'white2', 'teal', 'azure', 19),
        (1.05, 1.5, .62, .7, 1.45, 0, 'V', 'white2', 'sky', 'coral', 5), (1.05, 2.65, .62, .62, 1.05, 0, 'W', 'E3F0FF', 'dark', 'teal', 6), (2.2, 2.15, .8, .6, 1.8, a, 'G', 'white2', 'teal', 'azure', 7), (3.3, 2.75, .8, .6, 1.3, a, 'B', 'FFE9C9', 'dark', 'coral', 8), (4.4, 3.35, .8, .62, 1.75, a, 'V', 'white2', 'ice', 'sun', 9), (5.5, 3.9, .8, .6, 1.1, a, 'W', 'white2', 'sky', 'teal', 26), (6.6, 4.45, .8, .6, 1.5, a, 'B', 'E3F0FF', 'dark', 'coral', 27), (2.55, 3.6, .7, .6, 1.2, a, 'W', 'white2', 'sky', 'sun', 25), (3.75, 4.35, .8, .6, 1.55, a, 'G', 'white2', 'sky', 'azure', 28), (5.0, 5.1, .8, .55, 1.0, a, 'W', 'FFE9C9', 'dark', 'coral', 29), (6.3, 5.6, .7, .5, .8, a, 'B', 'white2', 'teal', 'sun', 35), (7.7, 5.75, .8, .5, 1.1, a, 'W', 'white2', 'ice', 'azure', 36), (9.0, 6.35, .8, .5, .8, a, 'W', 'E3F0FF', 'sky', 'coral', 37),
        (2.2, .82, .9, .42, .95, 0, 'B', 'white2', 'dark', 'azure', 10), (3.5, .85, .8, .45, 1.2, 0, 'G', 'white2', 'sky', 'coral', 11), (4.65, .85, .7, .45, .8, 0, 'W', 'FFE9C9', 'dark', 'teal', 38),
        (1.6, -1.0, .8, .6, 1.0, 0, 'W', 'white2', 'sky', 'sun', 12), (2.75, -1.05, .7, .7, 1.4, 0, 'V', 'E3F0FF', 'teal', 'coral', 13), (3.85, -.95, .7, .5, .9, 0, 'B', 'white2', 'dark', 'azure', 14), (5.0, -.9, .8, .5, 1.15, 0, 'W', 'white2', 'ice', 'teal', 30), (6.2, -.75, .6, .4, .7, 0, 'W', 'FFE9C9', 'dark', 'sun', 31), (1.35, -2.0, .55, .42, .7, 0, 'W', 'white2', 'sky', 'coral', 32),
        (-1.35, -1.85, .7, .5, .85, a, 'B', 'white2', 'teal', 'sun', 33), (-3.1, -.78, .8, .4, .7, 0, 'W', 'FFE9C9', 'dark', 'azure', 34), (-4.6, -.82, .8, .5, 1.0, 0, 'G', 'white2', 'sky', 'coral', 20), (-5.9, -.8, .7, .42, .75, 0, 'W', 'white2', 'dark', 'teal', 21),
        (-1.35, -4.35, .5, .5, .6, 0, 'W', 'white2', 'sky', 'coral', 22) if False else (-2.9, -4.3, .7, .5, .75, a, 'W', 'white2', 'sky', 'coral', 22), (-7.6, -4.75, .8, .5, .8, a, 'B', 'E3F0FF', 'dark', 'sun', 23), (-6.2, -4.1, .8, .5, 1.05, a, 'W', 'white2', 'teal', 'azure', 24), (3.55, -4.35, .7, .55, .8, 0, 'B', 'white2', 'sky', 'coral', 39), (2.35, -3.95, .6, .4, .55, 0, 'W', 'FFE9C9', 'dark', 'teal', 40), (6.1, -2.35, .8, .45, .7, .3, 'W', 'white2', 'ice', 'sun', 41), (7.5, -1.6, .8, .45, .95, .3, 'B', 'white2', 'dark', 'coral', 42), (8.9, -1.0, .8, .5, 1.2, 0, 'V', 'E3F0FF', 'teal', 'azure', 43), (10.3, -1.1, .8, .6, .8, 0, 'W', 'white2', 'sky', 'coral', 44)]
    for x, y, w, d, h, r, k, c, t, c2, q in Q: mini(x, y, w, d, h, PH[q], r, k, c, t, c2)
    T = [(-8.2, .75), (-9.6, -.85), (-10.8, -.8), (-3.0, 1.0), (4.1, 1.75), (5.4, 1.5), (10.9, .75), (10.9, 5.9), (-1.0, 3.6), (1.0, 3.7), (7.2, -3.0), (9.6, -2.0), (10.9, -2.4), (-8.7, -5.7), (-6.9, -5.2), (-5.1, -4.1), (-3.3, -3.4), (-1.6, -3.9), (1.6, -3.9), (-7.7, -.9), (.95, 7.4), (5.6, 8.6), (7.6, 8.7), (9.3, 8.8), (-3.6, 8.4), (-5.4, 8.6), (-11.0, 2.9), (-6.0, 3.3), (4.6, -5.6), (-1.9, -8.0), (1.9, -8.0), (4.9, -8.2), (6.4, -8.1)]
    for i, (x, y) in enumerate(T): q = PH[(i * 7 + 3) % 45]; lt(x, y, .66, q, i + 400, i % 3 == 0); lt(x + .3, y + .16, .48, q, i + 440, i % 2)


def city():
    root = TOP[0] = empty('MyCity'); nx_kit.SEED[0] = 0
    for f in (toshkent, andijon, navoiy, beruniy, buxoro, xiva, samarqand, yangitosh, moynoq): f()
    homes(); p = phase(9, 0); road([(-11.8, 0), (11.8, 0)], .5, p, walk=.13); road([(0, -8.6), (0, 8.8)], .5, p, walk=.13)
    for v in range(-11, 12):
        if v: [box_v((.03, .2 if v % 5 else .34, .012), (v, s * .46, .028), p, 'azure', 0) for s in (-1, 1)]
    for v in range(-8, 9):
        if v: [box_v((.2 if v % 5 else .34, .03, .012), (s * .46, v, .028), p, 'azure', 0) for s in (-1, 1)]
    mount(p, 92, 10.5, 330, 4, '8E8FC4', 'C7B4C4', 'F4F2FF', .62, 100, 34, .045, 'GroundMnt'); return root


# ------------------------------------------------------------------ what every vertex has to know
def mark():
    """_POP, _LAG, _REL for all meshes; things of a group come one after another"""
    import numpy as np; bpy.context.view_layer.update()
    for q, P in PH.items():
        T = list(P.children); n = max(1, len(T))
        for i, c in enumerate(T):
            G = {}
            for o in descend(c):
                if o.type != 'MESH': continue
                a = o; own = None
                while a and a is not P:
                    if a.name.split('.')[0] in KEEP: own = a
                    a = a.parent
                G.setdefault(own, []).append(o)
            for own, L in G.items():
                inv = own.matrix_world.inverted() if own else Matrix(); C = []
                for o in L: k = len(o.data.vertices); a = np.empty(k * 3); o.data.vertices.foreach_get('co', a); M = np.array(inv @ o.matrix_world); C.append(a.reshape(k, 3) @ M[:3, :3].T + M[:3, 3])
                A = np.concatenate(C); lo, hi = A.min(0), A.max(0); how = c.get('grow') or ('r' if hi[2] - lo[2] < .07 else 'z'); mid = (lo + hi) / 2
                for o, X in zip(L, C):
                    if how == 'z': r = (X[:, 2] - lo[2]) / max(1e-4, hi[2] - lo[2])
                    elif how == 'r': r = np.hypot(X[:, 0] - mid[0], X[:, 1] - mid[1]) / max(1e-4, np.hypot(*(hi - lo)[:2]) / 2)
                    else: j = 0 if hi[0] - lo[0] >= (hi[1] - lo[1]) * .9 else 1; r = (X[:, j] - lo[j]) / max(1e-4, hi[j] - lo[j])
                    me = o.data; k = len(me.vertices); me.attributes.new('_POP', 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', np.tile((mid[0], mid[1], lo[2]), k)); me.attributes.new('_LAG', 'FLOAT', 'POINT').data.foreach_set('value', np.full(k, q + (0 if q > 44 else .6 * i / n))); me.attributes.new('_REL', 'FLOAT', 'POINT').data.foreach_set('value', np.clip(r, 0, 1))


def own_data(root):
    for o in list(descend(root)):
        if o.type != 'MESH': continue
        if o.data.users > 1: o.data = o.data.copy()
        for md in list(o.modifiers): bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier=md.name)


if __name__ == '__main__':
    out, mode = sys.argv[sys.argv.index('--') + 1:][:2]; reset(); q = mode.split(':'); dusk = q[-1] == 'dusk'; nx_kit.NIGHT[0] = .8 if dusk else 0; root = city(); own_data(root)
    if mode.startswith('export'):
        a = [int(v) for v in mode.split(',')[1:]] or [2048, 24]; AP = APART + ('skin', 'glow', 'pane', 'screen'); fewer_materials(root, AP); one_skin(root); mark(); merge_static(root, KEEP); orient(root, KEEP, cut=False); n = tris(root); bake_shade(root, KEEP, a[0], a[1], .8, ('farland', 'farhill', 'jet', 'led', 'skin', 'glow', 'pane', 'screen')); export(root, os.path.join(out, 'mycity.glb'), colours='ACTIVE'); print('MODEL mycity', n, 'tris', flush=True)
    else:
        w, h = [int(v) for v in q[1].split('x')]; left = int(q[2]); P, T = [tuple(float(v) for v in t.split(',')) for t in q[3:5]]
        for i, e in PH.items():
            if left <= i < 45: [setattr(o, 'hide_render', True) for o in descend(e)]
        print('TRIS', tris(root), {i: tris(e) for i, e in PH.items()}, flush=True); mesh_v('Lnd', [(-90, -60, -.004), (90, -60, -.004), (90, 90, -.004), (-90, 90, -.004)], [(0, 1, 2, 3)], 'E2C594', None); daylight((w, h), 16, night='dusk' if dusk else False); c = bpy.data.cameras.new('C'); c.lens = float(q[5]); o = link(bpy.data.objects.new('C', c)); o.location = P; o.rotation_euler = (Vector(T) - Vector(P)).to_track_quat('-Z', 'Y').to_euler(); sc = bpy.context.scene; sc.camera = o; sc.render.filepath = out; bpy.ops.render.render(write_still=True)
