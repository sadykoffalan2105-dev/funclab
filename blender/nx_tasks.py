"""Fifteen short films for the bank of tasks. Every situation has its place in today's Uzbekistan, its graph stands behind it as a line of light, and the thing and the point move together.
A scene builds the things and returns move(t), t = 0..1. PING scenes go there and back, the others fade into their beginning (the joining script does it).
usage: blender -b --factory-startup --python nx_tasks.py -- OUT ID[,ID] still:T | strip:N | loop:FRAMES[:FROM:TO]"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import nx_rooms as R_
import fl_folk as ff
from nx_rooms import *
from fl_lib import join
from fl_folk import person
from nx_trip import stop, nose

R_.GROUP['e'] = ('FFB81F', 'FFF0CF')
AREA = dict(velosiped='c', harorat='b', samokat='e', taksi='e', robot='b', batareya='a', tomchi='b', afrosiyob='a', bekat='c', ufq='a', skeyt='e', quyosh='a', kub='b', choy='a', orol='b')
INK_ = dict(a=LM, b='FFC42E', c='FFFFFF', e='2353F0')              # colour of the graph on every sheet
PING = ('tomchi', 'bekat', 'ufq', 'skeyt', 'kub')
Z = .5                                                             # top of the base
NUM = '../../src/fonts/unbounded-latin.woff2'
WATER = lambda a=1.0: mat('water', .06, col='18A9F5', emit=.16, alpha=a)
GLASS_ = lambda a=.2: mat('glass', .04, alpha=a, col='E4F2FF')
lerp = lambda a, b, k: a + (b - a) * k


# ------------------------------------------------------------------ the graph
class Plane:
    """the axes behind the things; X and Y are the ends of the axes in the units of the task"""
    def __init__(s, r, X, Y, box=(-2.3, 1.25, 4.6, 2.35), y=1.25):
        s.r, s.X, s.Y, s.b, s.y = r, X, Y, box, y; s.y0 = max(0, Y[0]); O = s.at(X[0], s.y0); w, h = box[2:]
        for a, b in ((Vector(O) - Vector((.12, 0, 0)), Vector(O) + Vector((w + .2, 0, 0))), (Vector((O[0], y, box[1] - .12)), Vector((O[0], y, box[1] + h + .3)))):
            wire([tuple(a), tuple(b)], .032, GLS('FFFFFF', .3, .25), r); o = lathe_v([(0, .22), (.1, 0), (0, 0)], r, GL, 14, tuple(b), m='gloss'); o.rotation_euler = (0, radians(90) if abs(a.z - b.z) < .01 else 0, 0)

    def at(s, x, y, k=0.0): b = s.b; return (b[0] + (x - s.X[0]) / (s.X[1] - s.X[0]) * b[2], s.y - k, b[1] + (y - s.Y[0]) / (s.Y[1] - s.Y[0]) * b[3])


class Line:
    """a line of the graph; a drawn one shows only the part up to x, the rest is a pale thread"""
    def __init__(s, g, P, c, draw=True, rad=.075):
        s.P = P; W = [Vector(g.at(*p)) for p in P]; s.L = [0.0]; q = GLS(c, .2, .75)
        for a, b in zip(W, W[1:]): s.L.append(s.L[-1] + (b - a).length)
        if draw: wire([tuple(w) for w in W], rad * .5, mat('pale', .4, alpha=.38, col='FFFFFF', emit=.35), g.r)
        s.o = wire([(w.x, w.y - (.03 if draw else 0), w.z) for w in W], rad, q, g.r); s.o.data.bevel_factor_mapping_end = 'SPLINE'
        s.J = [(p[0], ball('J', rad, q, (w.x, w.y - (.03 if draw else 0), w.z), parent=g.r, sub=2)) for i, (p, w) in enumerate(zip(P, W)) if len(P) < 12 or i in (0, len(P) - 1)]

    def cut(s, x): P = s.P; i = next((k for k in range(len(P) - 1) if x <= P[k + 1][0]), len(P) - 2); return i, max(0, min(1, (x - P[i][0]) / (P[i + 1][0] - P[i][0])))

    def y(s, x): i, u = s.cut(x); return lerp(s.P[i][1], s.P[i + 1][1], u)

    def to(s, x):
        i, u = s.cut(x); s.o.data.bevel_factor_end = max(.0002, min(1, lerp(s.L[i], s.L[i + 1], u) / s.L[-1])); [hide(o, 1 if q <= x + 1e-6 else 0) for q, o in s.J]


def dot(g, c='FFFFFF', rad=.15, thread=True):
    """the running point with its thread down to the axis"""
    o = orb(rad, c, g.r, lit=.45); d = wire([(0, 0, 0), (0, 0, 1)], .02, GLS('FFFFFF', .3, .6), g.r) if thread else None
    def to(x, y):
        p = g.at(x, y, .09); o.location = p; q = g.at(x, g.y0, .09)
        if d: put(d, [q, p if abs(p[2] - q[2]) > .002 else (p[0], p[1], p[2] + .002)])
    return to, o


def fn(f, a, b, n=48): return [(a + (b - a) * i / n, f(a + (b - a) * i / n)) for i in range(n + 1)]


def mono(P):
    """a smooth line through the points that never runs beyond them"""
    n = len(P); d = [(P[i + 1][1] - P[i][1]) / (P[i + 1][0] - P[i][0]) for i in range(n - 1)]; m = [d[0]] + [0 if d[i - 1] * d[i] <= 0 else 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]) for i in range(1, n - 1)] + [d[-1]]
    def f(x): i = next((k for k in range(n - 1) if x <= P[k + 1][0]), n - 2); h = P[i + 1][0] - P[i][0]; t = (x - P[i][0]) / h; return (2 * t ** 3 - 3 * t * t + 1) * P[i][1] + (t ** 3 - 2 * t * t + t) * h * m[i] + (3 * t * t - 2 * t ** 3) * P[i + 1][1] + (t ** 3 - t * t) * h * m[i + 1]
    return f


# ------------------------------------------------------------------ things
def only(o, m): o.data.materials.clear(); o.data.materials.append(m); return o


def num(txt, size, loc, c, parent): return sign(txt, size, loc, c, parent, .006, NUM)


def pop(o, s, k): q = max(.0001, s * k); o.scale = (q, q, q)


def spring(t): return 0 if t <= 0 else 1 if t >= 1 else 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2     # comes a little too far and returns


def folk(kind, parent, x, y, s=1.0, rot=0, z=Z):
    """a person who looks at the viewer; rot in degrees"""
    o = person(kind, parent); o.location = (x, y, z); o.scale = (s,) * 3; o.rotation_euler = (0, 0, radians(rot)); return o


def daylamp():
    """k(1) is the day, k(0) the night"""
    L = []
    def k(v):
        if not L: L.extend((o, o.data.energy) for o in bpy.data.objects if o.type == 'LIGHT')
        for o, e in L: o.data.energy = e * (.26 + .74 * v)
        bpy.context.scene.world.node_tree.nodes['Background'].inputs[1].default_value = .8 * (.4 + .6 * v)
    return k


def cottage(parent, x, y, s=1.0, c='2353F0', rot=0):
    e = empty('Cot', (x, y, Z), parent); e.scale = (s,) * 3; e.rotation_euler = (0, 0, radians(rot)); rbox((1.3, .95, .86), (0, 0, .43), e, GL, .05, 3); face([(-.8, .8), (.8, .8), (0, 1.42)], -.6, .6, c, e, ch=.02); face(rrect(.34, .6, .05, 4), -.52, -.44, c, e, (-.3, 0, .32)); face(rrect(.4, .36, .05, 4), -.52, -.44, 'BFE4FF', e, (.3, 0, .46)); return e


def books(parent, x, y, s=1.0, rot=0):
    """a library: a house of three books"""
    e = empty('Lib', (x, y, Z), parent); e.scale = (s,) * 3; e.rotation_euler = (0, 0, radians(rot)); z = 0
    for w, d, h, a, c in ((1.9, 1.15, .46, 0, '2353F0'), (1.7, 1.05, .4, 4, 'FFC42E'), (1.76, 1.08, .36, -5, '14B8C4')):
        b = empty('B', (0, 0, z), e); b.rotation_euler = (0, 0, radians(a)); rbox((w - .1, d - .08, h - .1), (.04, 0, h / 2), b, 'F6F8FF', .02, 2); [box_v((w - .12, .01, .012), (.04, -d / 2 + .035, .1 + (h - .2) * k / 3), b, 'C6D2EE', 0) for k in range(4)]; rbox((w, d, .06), (0, 0, .03), b, c, .025, 2); rbox((w, d, .06), (0, 0, h - .03), b, c, .025, 2); rbox((.09, d, h), (-w / 2 + .03, 0, h / 2), b, c, .04, 3); z += h
    P = rrect(.34, .42, .1, 5); face(P, -.62, -.5, '16286A', e, (.1, 0, .22)); line(off(P, .012), -.625, .014, 'FFE9A8', e, (.1, 0, .22)); [face(rrect(.22, .17, .05, 4), -.55, -.4, 'BFE4FF', e, (q, 0, .66)) for q in (-.45, -.1, .25, .6)]; return e


def figure(make, parent, M4):
    """the parts of a person become one thing that is put where M4 says"""
    had = set(bpy.data.objects); o = join(make(), 'fig'); [bpy.data.objects.remove(x) for x in set(bpy.data.objects) - had - {o}]; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); o.parent = parent; o.matrix_basis = M4; return o


def cyclist(parent, s=1.0, c='2353F0', top='sun', hel='coral'):
    """a girl on a bike that looks to +X; ride(d): the wheels and the pedals after d units of the way"""
    e = empty('Cyc', (0, 0, 0), parent); e.scale = (s,) * 3; t = lambda P, r=.024, q=c, p=None: tube_v(P, r, p or e, q, 10, 'gloss'); W = []
    for x in (-.5, .5):
        w = empty('Whl', (x, 0, .36), e); W.append(w); hoop(w, .33, .032, '16286A', (0, 0, 0), (90, 0, 0), m='gloss', n=44); hoop(w, .295, .012, 'F2F6FF', (0, 0, 0), (90, 0, 0), m='gloss', n=44); ball_v(.045, (0, 0, 0), w, GL, m='gloss'); [t([(0, 0, 0), (.29 * cos(a), 0, .29 * sin(a))], .007, 'DCE5F7', w) for a in [pi * k / 4 for k in range(8)]]
    t([(-.5, 0, .36), (-.08, 0, .36), (.33, 0, .8), (-.2, 0, .8), (-.5, 0, .36)]); t([(-.08, 0, .36), (-.24, 0, .96)]); t([(.5, 0, .36), (.3, 0, .98)]); t([(.3, 0, .98), (.24, 0, 1.04)], .02, 'DCE5F7'); t([(.2, -.2, 1.06), (.26, -.09, 1.04), (.26, .09, 1.04), (.2, .2, 1.06)], .02, '16286A'); rbox((.28, .13, .05), (-.26, 0, .97), e, '16286A', .024, 2)
    rbox((.24, .3, .2), (.56, 0, .86), e, 'FFC42E', .05, 2); K = empty('Crk', (-.08, 0, .36), e); hoop(K, .085, .014, 'F2F6FF', (0, -.04, 0), (90, 0, 0), m='gloss', n=20); [t([(0, sd * .05, 0), (0, sd * .1, 0), (-sd * .15, sd * .1, 0), (-sd * .15, sd * .17, 0)], .014, 'DCE5F7', K) for sd in (-1, 1)]
    M4 = Matrix.Translation((-.26, 0, .98)) @ Matrix.Rotation(pi / 2, 4, 'Z') @ Matrix.Rotation(radians(15), 4, 'X') @ Matrix.Scale(1.42, 4) @ Matrix.Translation((0, 0, -.3)); I = M4.inverted()
    figure(lambda: ff.torso(top) + ff.head(.815, .138) + ff.hair('hair', 1)[:1] + ff.hair('hair', 1)[3:] + ff.helmet(hel) + [q for sd in (-1, 1) for q in ff.arm(sd, tuple(I @ Vector((.19, sd * .19, 1.09))), top)], e, M4)
    cloth = mat('cloth', .6, col='34528F'); LG = [wire([(0, 0, 0)] * 13, .08, cloth, e) for _ in (0, 1)]; SH = [ball_v(.075, (0, 0, 0), e, 'white2', scale=(1.5, .95, .62), sub=2) for _ in (0, 1)]
    def ride(d):
        a = d / .36; [setattr(w, 'rotation_euler', (0, a, 0)) for w in W]; K.rotation_euler = (0, a * .45, 0)
        for i, sd in enumerate((-1, 1)):
            q = a * .45 + (pi if sd > 0 else 0); y = sd * .12; H, P = Vector((-.2, 0, 1.02)), Vector((-.08 + .15 * cos(q), 0, .43 - .15 * sin(q))); v = P - H; d_ = v.length; u = v / d_; h = max(0, .44 ** 2 - (d_ / 2) ** 2) ** .5; kn = (H + P) / 2 + Vector((-u.z, 0, u.x)) * h; put(LG[i], spline([(H.x, sd * .09, H.z), (kn.x, sd * .11, kn.z), (P.x, y, P.z)], 6)); SH[i].location = (P.x + .05, y, P.z - .035)
    ride(0); return e, ride


# ------------------------------------------------------------------ grade 7
def velosiped(r, c):
    pad(r, 5.8, 3.3, 'FFFFFF', 'FFF3EE'); g = Plane(r, (0, 74), (0, 9.6), (-2.3, 1.72, 4.6, 2.1)); L = Line(g, [(0, 0), (10, 2), (15, 2), (30, 8), (40, 8), (70, 0)], c); to, _ = dot(g, 'FFC42E'); road([(-2.7, -.9), (2.7, -.9)], .9, r, Z + .012, .1); cottage(r, -2.05, .4, .82, '14B8C4', 6); books(r, 1.6, .4, .84, -8); b, ride = cyclist(r, .94); tree(-.55, .6, 1.4, 'ball', r, 3, Z); tree(.15, .75, 1.1, 'tall', r, 5, Z); tree(2.62, -.05, 1.0, 'tall', r, 6, Z)
    def move(t):
        m = 70 * min(1, t / .9); d = L.y(m); L.to(m); to(m, d); w = d if m < 40 else 16 - d; b.location = (-1.95 + d / 8 * 3.35, -.72, Z + .02); b.rotation_euler = (0, 0, pi * (part(m, 32, 38) + part(t, .92, .985))); ride(w * 3.35 / 8 / .94)
    return move


def harorat(r, c):
    pad(r, 5.6, 3.1, 'FFFFFF', '0D5A66'); f = mono([(0, -2), (4, -6), (8, 0), (14, 9), (20, 0), (24, -3)]); g = Plane(r, (0, 25), (-8, 12), (-2.3, .95, 4.6, 2.7)); L = Line(g, fn(f, 0, 24), c); to, _ = dot(g, 'FF5A47'); lawn(rrect(5.0, 2.5, .4, 6), r, Z + .01, curb=False); T = empty('City', (0, 0, Z), r); tower_slab(T, -1.95, .5, .75, .5, 1.75, 0, 'sky'); tower_round(T, -1.08, .6, .32, 1.2, 'ice'); edge(rrect(.8, .55, .05, 3), 1.78, T, CY, .016, (-1.95, .5, 0)); edge(ell(.34, .34, 28), 1.23, T, LM, .016, (-1.08, .6, 0))
    e = empty('Th', (.45, -.6, Z), r); rbox((1.0, .5, .24), (0, 0, .12), e, GL, .1, 3); rbox((.62, .3, 2.5), (0, 0, 1.4), e, GL, .28, 6); face(rrect(.4, 2.12, .19, 7), -.165, -.14, '0B1746', e, (0, 0, 1.48)); col = tube_v([(0, -.19, 0), (0, -.19, 1)], .062, e, 'FF4A5F', 14, 'gloss'); col.location.z = .66; ball_v(.15, (0, -.2, .66), e, 'FF4A5F', sub=3, m='gloss'); [box_v((.09 if k % 2 else .15, .012, .02), (.13 if k % 2 else .1, -.17, .94 + .19 * k), e, 'FFFFFF', 0, m='led') for k in range(8)]
    sn, mn = empty('Sun', (0, 0, 0), r), empty('Moon', (0, 0, 0), r); orb(.24, 'FFC42E', sn, lit=1.1); [wire([(.32 * cos(a), 0, .32 * sin(a)), (.42 * cos(a), 0, .42 * sin(a))], .026, GLS('FFC42E', .2, 1.0), sn) for a in [2 * pi * k / 10 for k in range(10)]]; face([(.21 * cos(radians(a)), .21 * sin(radians(a))) for a in range(55, 306, 10)] + [(.126 + .172 * cos(radians(a)), .172 * sin(radians(a))) for a in range(268, 91, -11)], -.05, .05, 'EAF1FF', mn, m='led', ch=.0); tree(1.6, .35, 1.5, 'ball', r, 2, Z); tree(2.25, -.35, 1.1, 'young', r, 4, Z); folk('muhandis', r, 1.5, -.8, 1.15, 14); lamp = daylamp()
    def move(t):
        h = 24 * min(1, t / .93); T_ = f(h); L.to(h); to(h, T_); col.scale.z = .16 + (T_ + 8) / 20 * 1.55; way = lambda q: (-1.5 - .98 * cos(pi * q), .95, 1.75 + 1.35 * sin(pi * q)); q = (h - 6.5) / 12.5; sn.location = way(max(0, min(1, q))); pop(sn, 1, part(q, 0, .1) * (1 - part(q, .9, 1))); m = ((h - 19) % 24) / 11.5; mn.location = way(max(0, min(1, m))); pop(mn, 1.1, part(m, 0, .1) * (1 - part(m, .9, 1))); lamp(part(h, 5, 10) * (1 - part(h, 16.5, 21.5)))
    return move


def samokat(r, c):
    pad(r, 5.8, 3.1, 'FFFFFF', 'FFF6E0'); g = Plane(r, (0, 34), (0, 28)); A = Line(g, [(0, 0), (33, 26.4)], '2353F0'); B = Line(g, [(0, 5), (33, 24.8)], 'E4304F'); a, _ = dot(g, '2353F0'); b, _ = dot(g, 'E4304F', thread=False); x = orb(.19, 'FFFFFF', r, g.at(25, 20, .16), .6); lawn([(p, q + 1.0) for p, q in rrect(5.2, .7, .3, 6)], r, Z + .01, curb=False); road([(-2.7, -.85), (2.7, -.85)], .8, r, Z + .012, .1); p = folk('skuter', r, -2, -.75, 1.7, 84, Z + .03); e = empty('Doc', (1.25, .12, Z), r); rbox((2.5, .72, .1), (.1, 0, .05), e, GL, .05, 2); edge(rrect(2.5, .72, .06, 3), .1, e, LM, .016, (.1, 0, 0))
    for q, u, v in ((-.72, 'coral', 'white'), (-.22, 'azure', 'sun'), (.28, 'mint', 'white')): figure(lambda: ff.scooter(u, v), e, Matrix.Translation((q, .02, .1)) @ Matrix.Rotation(radians(28), 4, 'Z') @ Matrix.Scale(1.5, 4))
    P = rrect(.62, .9, .12, 5); rbox((.12, .1, .9), (1.02, 0, .5), e, GL, .04, 2); face(P, -.09, .07, GL, e, (1.02, 0, 1.2), ch=.03); face(off(P, -.06), -.1, -.08, '0B1746', e, (1.02, 0, 1.2)); [box_v((w, .012, .05), (1.02, -.108, 1.44 - .13 * i), e, q, 0, m='led') for i, (w, q) in enumerate(((.36, LM), (.26, 'BFD2FF')))]; num('800', .16, (1.02, -.11, 1.02), 'FFC42E', e)
    def move(t): m = 33 * smooth(min(1, t / .9)) * .4 + 33 * min(1, t / .9) * .6; A.to(m); B.to(m); a(m, .8 * m); b(m, .6 * m + 5); pop(x, 1, spring((m - 24.6) / 2.4)); p.location.x = -2.25 + 4.4 * m / 33
    return move


def taksi(r, c):
    pad(r, 6.0, 3.4, 'FFFFFF', '1B2C6B'); g = Plane(r, (0, 11.4), (0, 34)); F = (lambda x: 2 * x + 5, lambda x: 3 * x, lambda x: 23); C = ('2353F0', 'E4304F', 'FFFFFF'); L = [Line(g, [(0, f(0)), (e, f(e))], q) for f, q, e in zip(F, C, (11, 11, 10))]; D = [dot(g, q, .14, i == 1)[0] for i, q in enumerate(C)]; K = []; [box_v((5.4, .03, .004), (0, y, Z + .012), r, 'FFFFFF', 0, m='led') for y in (-.62, .12)]
    for y, q, n in ((.52, '3D74FF', 'A'), (-.25, 'E4304F', 'B'), (-1.02, GL, 'C')): e = car(q, r, (0, y, Z + .01), 0, 2.5); rbox((.085, .14, .035), (-.03, 0, .205), e, 'FFC42E', .012, 2); b = empty('Bd', (0, y, Z + .92), r); face([(.22 * cos(2 * pi * i / 32), .22 * sin(2 * pi * i / 32)) for i in range(32)], -.05, .05, GL, b, ch=.02); sign(n, .27, (0, -.07, 0), '16286A' if q == GL else q, b, .012, NUM, 'paint'); K.append((e, b))
    def move(t):
        km = 11 * (.35 * smooth(min(1, t / .9)) + .65 * min(1, t / .9))
        for i, (e, b) in enumerate(K): q = min(km, 10) if i == 2 else km; e.location.x = (-1.35, -1.9, -2.42)[i] + 3.6 * q / 11; b.location.x = e.location.x - .05; L[i].to(q); D[i](q, F[i](q))
    return move


def robot_(r, c):
    pad(r, 5.8, 3.3, 'FFFFFF', '0D5A66'); g = Plane(r, (0, 4.9), (0, 1400), (-2.4, 1.75, 4.7, 2.1)); L = Line(g, [(0, 1200), (4, 0)], c); to, _ = dot(g, 'FF5A47'); S = [orb(.105, 'FFFFFF', r, g.at(k, 1200 - 300 * k, .06), .4) for k in range(5)]; a = radians(30); O = Vector((-.6, -.25, Z + .55)); e = empty('Pan', tuple(O), r); e.rotation_euler = (a, 0, 0); rbox((3.6, 1.9, .09), (0, 0, 0), e, 'DCE5F7', .03, 2); X = [-1.47 + .588 * i for i in range(6)]; [box_v((.555, .575, .012), (x, -.61 + .61 * j, .05), e, '1B3FB8' if (i + j) % 2 else '2450D8', .01, m='gloss', rough=.08) for i, x in enumerate(X) for j in range(3)]
    dust = mat('dust', .9, alpha=.62, col='D9B778'); DU = [[box('Du', (.55, .57, .008), dust, (x, -.61 + .61 * j, .062), 0, e) for j in range(3)] for x in X]
    for x in (-1.95, .75): tube_v([(x, .35, Z), (x, .35, Z + .92)], .05, r, GL, 10, 'gloss'); tube_v([(x, -.8, Z), (x, -.8, Z + .26)], .05, r, GL, 10, 'gloss')
    b = empty('Bot', (0, 0, .1), e); rbox((.5, 1.76, .2), (0, 0, .16), b, GL, .09, 4); rbox((.3, .9, .1), (0, 0, .29), b, 'FF5A47', .05, 3); [tube_v([(x, -.88, .07), (x, .88, .07)], .07, b, 'FFC42E', 14, 'gloss') for x in (-.29, .29)]; line(rrect(.2, .1, .04, 4), -.895, .014, CY, b, (0, 0, .17)); hose = wire([(0, 0, 0)] * 19, .035, GLS('16286A'), r)
    q = empty('Tnk', (2.15, -.5, Z), r); only(lathe_v([(.5, .1), (.5, 1.55), (.46, 1.61), (0, 1.63)], q, 'E8F4FF', 40, m='gloss'), GLASS_(.25)); w = only(lathe_v([(0, 0), (.47, 0), (.47, 1), (0, 1)], q, '18A9F5', 40), WATER()); w.location.z = .12; lathe_v([(0, 0), (.58, 0), (.58, .1), (.54, .13), (0, .13)], q, GL, 40, m='gloss'); [hoop(q, .505, .012, GL, (0, 0, .12 + .33 * k), m='gloss') for k in (1, 2, 3, 4)]
    def move(t):
        d = 4 * min(1, t / .94); n = min(3, int(d)); u = d - n; k = smooth(max(0, min(1, (u - .04) / .88))); s = 1 if n % 2 == 0 else -1; x = s * (-1.6 + 3.2 * k); b.location.x = max(-1.5, min(1.5, x)); L.to(d); to(d, 1200 - 300 * d); w.scale.z = max(.004, 1.34 * (1 - d / 4)); [hide(o, 1 if d >= i - .01 else 0) for i, o in enumerate(S)]
        for i, col in enumerate(DU): wet = part(s * (x - X[i]), -.05, .3); back = part(u, .93, 1) if n < 3 else 0; [setattr(o, 'scale', (max(.0001, 1 - wet + back * wet),) * 2 + (1,)) for o in col]
        A = O + Vector((b.location.x, .3 * cos(a) - .42 * sin(a), .3 * sin(a) + .42 * cos(a))); B = Vector((2.15, -.5, Z + 1.6)); put(hose, spline([tuple(A), tuple(A.lerp(B, .3) + Vector((0, 0, .55))), tuple(A.lerp(B, .75) + Vector((0, 0, .42))), tuple(B)], 6))
    return move


def batareya(r, c):
    pad(r, 5.6, 3.0, LM, '15257A'); g = Plane(r, (0, 13.5), (0, 112), (-2.25, 1.65, 4.5, 2.2)); L = Line(g, [(0, 100), (12.5, 0)], c); to, o_ = dot(g, 'FFFFFF'); e = empty('Ph', (-1.62, -.3, Z + .14), r); e.scale = (.8,) * 3; e.rotation_euler = (radians(-7), 0, radians(12)); P = rrect(1.35, 2.5, .24, 8); face(P, -.09, .09, '16286A', e, (0, 0, 1.3), ch=.04); face(off(P, -.07), -.1, -.08, '081030', e, (0, 0, 1.3)); line(off(P, .004), 0, .02, 'DCE5F7', e, (0, 0, 1.3)); rbox((.8, .5, .16), (-1.62, -.3, Z + .08), r, GL, .06, 3); q = empty('Clk', (1.65, -.3, Z + .66), r); q.scale = (.74,) * 3; q.rotation_euler = (radians(-6), 0, radians(-8)); K = lambda R, n=56: [(R * cos(2 * pi * i / n), R * sin(2 * pi * i / n)) for i in range(n)]; face(K(.8), -.09, .1, GL, q, ch=.04); face(K(.68), -.1, -.08, '0B1746', q); [box_v((.03 if i % 3 else .045, .012, .09 if i % 3 else .14), (.58 * sin(pi * i / 6), -.108, .58 * cos(pi * i / 6)), q, 'FFFFFF' if i != 8 else LM, 0, m='led', rot=(0, pi * i / 6, 0)) for i in range(12)]; hd = empty('Hnd', (0, -.125, 0), q); rbox((.055, .02, .46), (0, 0, .2), hd, 'FFC42E', .009, 2, m='led'); ball_v(.06, (0, -.13, 0), q, 'FFC42E', sub=3, m='led'); rbox((.62, .4, .14), (1.65, -.27, Z + .07), r, GL, .05, 3)
    BB = rrect(.72, 1.36, .14, 6); line(BB, -.115, .03, 'FFFFFF', e, (0, 0, 1.1)); face(rrect(.24, .1, .04, 4), -.13, -.1, 'FFFFFF', e, (0, 0, 1.86), m='led'); bars = []
    for k in range(5): h = empty('Bar', (0, 0, .497 + .255 * k), e); face([(x, z + .095) for x, z in rrect(.54, .19, .05, 4)], -.125, -.1, LM if k else 'FF5A47', h, m='led'); bars.append(h)
    N = [num('%d%%' % v, .25, (0, -.11, 2.19), '%s' % ('FFFFFF' if v > 20 else 'FF8B78'), e) for v in range(0, 101, 10)]; bolt = empty('Blt', (.15, -.45, Z + .82), r); face([(x * .8, z * .8) for x, z in ((-.02, .5), (-.3, -.06), (-.05, -.06), (-.1, -.5), (.3, .1), (.04, .1), (.14, .5))], -.09, .05, 'FFC42E', bolt, m='led', ch=.0); rbox((.56, .4, .28), (.15, -.45, Z + .14), r, GL, .09, 3); cable = wire([(0, 0, 0)] * 19, .04, GLS('FFFFFF'), r); plug = empty('Plg', (0, 0, 0), r); rbox((.17, .1, .16), (0, 0, 0), plug, GL, .03, 2)
    def move(t):
        x = 12.5 * min(1, t / .7); on = part(t, .73, .79); up = part(t, .8, .95); v = 100 * up if t > .75 else 100 - 8 * x; L.to(x if t < .8 else 12.5 * (1 - up)); q = x if t < .75 else 12.5 * (1 - up); to(q, 100 - 8 * q)
        hd.rotation_euler = (0, 2 * pi * (8 + (x if t < .75 else 12.5 + 11.5 * up)) / 12, 0)
        for k, h in enumerate(bars): u = v / 20 - k; h.scale = (1, 1, min(1, u)) if u > .06 else (.0001,) * 3
        n = max(0, min(10, int(v / 10 + (.999 if t < .75 else .001)))); [hide(o, 1 if i == n else 0) for i, o in enumerate(N)]; A, B = Vector((-.72, -1.05, Z + .09)), Vector((-1.58, -.56, Z + .26)); p = A.lerp(B, on) + Vector((0, 0, .22 * sin(pi * on))); plug.location = p; plug.rotation_euler = (radians(70 * (1 - on)), radians(80 * (1 - on)), 0); S, C = Vector((-.1, -.6, Z + .12)), Vector((-.3, -1.1, Z + .05)); put(cable, spline([tuple(S), tuple(C), tuple(p.lerp(C, .45) - Vector((0, .1, (p.z - Z - .05) * .5))), tuple(p - Vector((0, .02, .07)))], 6)); pop(bolt, 1, spring((t - .77) / .06) * (1 - part(t, .95, 1)) * (1 + .08 * sin(t * 90)))
    return move


# ------------------------------------------------------------------ grade 8
def tomchi(r, c):
    pad(r, 5.8, 3.5, 'FFFFFF', '0D5A66'); g = Plane(r, (0, 128), (0, 88), (-2.4, 1.35, 4.8, 2.35)); Line(g, fn(lambda x: 1200 / x, 14, 124), c, False); to, _ = dot(g, 'FF5A47'); slab(rrect(3.7, 2.7, .25, 5), Z - .02, Z + .06, '7A5436', r, (-.75, -.1, 0))
    for j in range(7):
        y = -1.2 + .37 * j; rbox((3.4, .17, .1), (-.75, y, Z + .09), r, '8E6442', .045, 2)
        for i in range(13): x = -2.3 + .26 * i; q = .8 + .35 * ((i * 7 + j * 5) % 5) / 5; [ball_v(.075 * q, (x + dx, y + dy, Z + .19 + dz), r, '3FA75B', '9ADB5E', (1, .8, 1.15), 1, 'paint') for dx, dy, dz in ((0, 0, 0), (.05, .02, .07))]
    only(slab([(1.45, -1.5), (1.95, -1.5), (1.95, 1.4), (1.45, 1.4)], Z - .02, Z + .035, '18A9F5', r), WATER()); [box_v((.09, 2.95, .1), (x, -.05, Z + .05), r, GL, .02, m='gloss') for x in (1.41, 2.0)]
    e = empty('Pump', (2.38, -.55, Z), r); rbox((.56, .8, .16), (0, 0, .08), e, GL, .05, 2); o = lathe_v([(0, 0), (.24, 0), (.27, .06), (.27, .62), (.22, .7), (0, .7)], e, 'FF5A47', 30, (0, .36, .36), m='gloss'); o.rotation_euler = (radians(90), 0, 0); hoop(e, .275, .02, 'FFFFFF', (0, .05, .36), (90, 0, 0), m='gloss'); wire([(0, -.3, .36), (-.2, -.42, .5), (-.66, -.3, .5), (-.66, -.3, .02)], .07, GLS('2353F0'), e); wire([(0, .3, .6), (-.3, .3, .95), (-1.2, .3, .95), (-1.7, .3, .7)], .06, GLS('2353F0'), e); fan = empty('Fan', (0, -.36, .36), e); [box_v((.045, .02, .19), (.1 * cos(a), 0, .1 * sin(a)), fan, 'FFFFFF', 0, m='gloss', rot=(0, pi / 2 - a, 0)) for a in [2 * pi * k / 5 for k in range(5)]]; J = []
    for x, y in ((.1, -.45), (-1.35, .15), (-.5, .75), (-1.9, -.85)):
        tube_v([(x, y, Z), (x, y, Z + .55)], .03, r, GL, 8, 'gloss'); h = empty('Jet', (x, y, Z + .56), r); J.append(h)
        for k in range(12): a = 2 * pi * k / 12; [ball_v(.026, ((.1 + .66 * s) * cos(a), (.1 + .66 * s) * sin(a), 1.05 * s - 1.5 * s * s), h, 'CFEFFF', sub=1, m='gloss') for s in (.08, .24, .4, .56, .72, .88)]
    def move(t):
        q = 15 + 105 * smooth(t); to(q, 1200 / q); k = (q / 120) ** .5; fan.rotation_euler = (0, 2 * pi * (.5 * t + 6 * t * t), 0)
        for i, h in enumerate(J): h.scale = (.25 + .85 * k,) * 2 + (.3 + .8 * k,); h.rotation_euler = (0, 0, t * (2.2 if i % 2 else -2.2))
    return move


def afrosiyob(r, c):
    pad(r, 6.2, 3.1, LM, '15257A'); g = Plane(r, (0, 330), (0, 6), (-2.5, 1.6, 5.0, 2.3), 1.35); f = lambda x: 344 / x; Line(g, fn(f, 60, 320), c, False); to, _ = dot(g, 'FFFFFF'); orb(.1, 'FFC42E', r, g.at(161, f(161), .05), .6); lawn(rrect(5.6, 2.5, .4, 6), r, Z + .01, curb=False)
    for x in (-2.4, -1.2, 0, 1.2, 2.4): lathe_v([(.17, 0), (.12, .1), (.1, .52), (.2, .7), (0, .7)], r, GL, 20, (x, -.72, Z), m='gloss')
    rbox((6.1, .74, .13), (0, -.72, Z + .76), r, GL, .04, 2); [led([(-3.0, y, Z + .77), (3.0, y, Z + .77)], .016, CY, r, 5) for y in (-1.095, -.345)]; [box_v((6.0, .03, .03), (0, -.72 + d, Z + .84), r, '8FA0CC', 0, m='gloss') for d in (-.13, .13)]; S = .21; tr = empty('Trn', (0, -.72, Z + .855), r)
    for s in (1, -1): n = nose(tr, 'N%d' % (s + 1)); n.scale = (S,) * 3; n.rotation_euler = (0, 0, 0 if s > 0 else pi); bpy.context.view_layer.update(); B = [n.matrix_world.inverted() @ o.matrix_world @ Vector(p) for o in descend(n) if o.type == 'MESH' for p in o.bound_box]; x0 = min(p.x for p in B); ym = (min(p.y for p in B) + max(p.y for p in B)) / 2; n.location = (-s * x0 * S + s * .012, -s * ym * S, 0)
    e = empty('Tosh', (-2.2, .5, Z), r); tower_sail(e, 0, 0, 1.9, .5, 'sky'); tower_slab(e, .72, .1, .42, .3, 1.15, 0, 'dark'); e = empty('Sam', (2.0, .5, Z), r); lathe_v([(.62, 0), (.62, .5), (.52, .56), (.46, .6), (.46, .92), (.5, .96), (.5, 1.02), (0, 1.02)], e, GL, 40, m='gloss'); lathe_v([(.47, 1.02), (.5, 1.14), (.47, 1.3), (.36, 1.48), (.18, 1.62), (.03, 1.7), (0, 1.7)], e, '14B8C4', 28, m='gloss', smooth=20); lathe_v([(.03, 1.68), (.02, 1.9), (0, 1.92)], e, 'FFD25A', 10, m='gloss'); hoop(e, .51, .016, CY, (0, 0, .99), n=40); [box_v((.09, .02, .24), (.465 * cos(q), .465 * sin(q), .75), e, '16286A', 0, m='gloss', rot=(0, 0, q + pi / 2)) for q in [2 * pi * k / 14 for k in range(14)]]; tree(.75, .55, 1.0, 'tall', r, 4, Z); tree(-.45, .65, 1.15, 'ball', r, 6, Z)
    V = (80, 160, 240, 160); D = [1 / v for v in V]; E = [sum(D[:i]) / sum(D) for i in range(5)]                 # four runs, the time of a run is inverse to its speed
    def move(t):
        t = min(t, .9999); i = next(k for k in range(4) if t < E[k + 1]); u = (t - E[i]) / (E[i + 1] - E[i]); k = .5 * u + .5 * smooth(u); tr.location.x = (1 if i % 2 == 0 else -1) * (-1.42 + 2.84 * k); a, b = V[i - 1], V[i]; v = lerp(a, b, part(t, E[i] - .001, E[i] + .05)); to(v, f(v))
    return move


def bekat(r, c):
    pad(r, 6.2, 3.6, 'FFFFFF', 'FFF3EE'); f = lambda x: abs(x - 2) + abs(x - 5) + abs(x - 12); g = Plane(r, (0, 14), (0, 26), (-2.5, 2.12, 5.0, 2.1)); Line(g, [(x, f(x)) for x in (0, 2, 5, 12, 14)], c, False); to, _ = dot(g, 'FFFFFF', thread=False); road([(-3.0, -1.15), (3.0, -1.15)], .8, r, Z + .012, .1); X = lambda k: g.at(k, 0)[0]; Q = ((2, '2353F0', 1.15), (5, 'FFC42E', .95), (12, '14B8C4', 1.3)); W = []
    for i, (k, q, h) in enumerate(Q): e = empty('Hs', (X(k), .5, Z), r); house(e, 0, 0, .82, .6, h, 0, GL, q); m = GLS(q, .2, .8); y = .12 - .11 * i; ball('E', .075, m, (X(k), y, Z + .06), parent=r, sub=2); W.append((k, y, wire([(0, 0, 0), (1, 0, 0)], .042, m, r), wire([(0, 0, 0), (0, 0, 1)], .062, m, r)))
    s = stop(r, 'St', (0, -.34, Z)); s.scale = (.24,) * 3; b = car(GL, r, (0, -1.24, Z + .02), 0, 1.75, 'Bus', 'bus'); [box_v((.1, .21, .022), (.12 * i - .24, 0, .262), b, LM, .004, m='gloss') for i in range(4)]; mk = empty('Mk', (0, 0, 0), r); hoop(mk, .3, .022, 'FFFFFF', (0, -.42, Z + .03), n=36); folk('talaba', r, -1.35, -.42, .62, 10); folk('ona', r, 2.55, -.42, .62, -12); tree(-2.75, .4, 1.0, 'tall', r, 2, Z); tree(.55, .6, 1.25, 'ball', r, 3, Z); tree(1.1, .75, .95, 'ball', r, 8, Z)
    def move(t):
        x = 1.2 + 11.6 * smooth(t); to(x, f(x)); s.location.x = X(x); mk.location.x = X(x); b.location.x = X(x) + .9 - 1.8 * smooth(t); z = 0
        for k, y, a, u in W: q = X(x) if abs(X(x) - X(k)) > .004 else X(k) + .004; put(a, [(X(k), y, Z + .06), (q, y, Z + .06)]); h = max(.02, abs(x - k)); put(u, [g.at(x, z, .07), g.at(x, z + h, .07)]); z += h
    return move


def ufq(r, c):
    f = lambda h: 3.57 * h ** .5; g = Plane(r, (0, 112), (0, 42), (-2.4, 2.35, 4.9, 1.75), 1.4); L = Line(g, [(100 * (i / 48) ** 2 + 1e-6 * i, f(100 * (i / 48) ** 2)) for i in range(49)], c); to, _ = dot(g, 'FFFFFF'); pad(r, 6.0, 3.0, CY, '15257A'); RR, xc = 7.6, -.6; H = lambda x: Z + .98 - (x - xc) ** 2 / 2 / RR; n = 48; xs = [-2.75 + 5.5 * i / n for i in range(n + 1)]; V = [(x, y, H(x)) for y in (-1.25, 1.25) for x in xs]
    mesh_v('Stp', V, [(i, i + 1, n + 2 + i, n + 1 + i) for i in range(n)], 'F1D08C', r, m='paint', sm=80); W = [(x, -1.25, H(x)) for x in xs]; mesh_v('Cut', W + [(x, -1.25, Z) for x in xs], [(i + 1, i, n + 1 + i, n + 2 + i) for i in range(n)], 'D9A65C', r, m='paint', sm=0); mesh_v('Side', [(xs[-1], -1.25, H(xs[-1])), (xs[-1], 1.25, H(xs[-1])), (xs[-1], 1.25, Z), (xs[-1], -1.25, Z)], [(0, 3, 2, 1)], 'C9964F', r, m='paint', sm=0)
    xt = -1.95; e = empty('Twr', (xt, -.1, H(xt)), r); lathe_v([(0, .06), (.42, .05), (.6, .0), (.72, -.06)], e, '7CCB62', 36, m='paint', smooth=60); lathe_v([(.17, 0), (.09, .16), (.065, .5), (.055, 1.36), (0, 1.38)], e, GL, 30, m='gloss', smooth=60); lathe_v([(.1, 1.36), (.12, 1.42), (.04, 1.5), (0, 1.5)], e, 'FF5A47', 26, m='gloss'); tube_v([(0, 0, 1.48), (0, 0, 1.78)], [.022, .01], e, 'FF5A47', 8, 'gloss'); cab = empty('Cab', (0, 0, 0), e); lathe_v([(.07, -.13), (.3, -.1), (.36, -.03), (.36, .0), (.07, .0)], cab, GL, 40, m='gloss', smooth=50); lathe_v([(.33, 0), (.35, .12), (.07, .12)], cab, '16286A', 40, m='gloss', smooth=30); lathe_v([(.36, .12), (.32, .18), (.08, .22), (.05, .22)], cab, GL, 40, m='gloss', smooth=50); hoop(cab, .365, .018, LM, (0, 0, -.015), n=44)
    ray = wire([(0, 0, 0), (1, 0, 0)], .022, GLS('FFFFFF', .2, 1.5), r); see = wire([(0, 0, 0)] * 25, .04, GLS('C5F04A', .2, 1.0), r); eye = orb(.1, 'FFFFFF', r, lit=.8); T = [(x, y, k, s) for x, y, k, s in ((-1.1, .5, 'ball', .75), (-.75, -.7, 'young', .7), (.75, .45, 'ball', .7), (1.0, .7, 'tall', .7))]; [tree(x, y, s, k, r, i + 3, H(x) - .02) for i, (x, y, k, s) in enumerate(T)]; tb = [turbine(r, x, y, R, h, nm, z=H(x) - .02) for x, y, R, h, nm in ((1.75, .35, .42, .85, 'Tb'), (2.35, .75, .36, .75, 'Tc'))]; car('FF5A47', r, (.05, -.55, H(.05)), 0, 1.3); rt = [o for q in tb for o in descend(q) if o.name.split('.')[0].endswith('R')]
    def move(t):
        h = 100 * smooth(t) ** 1.3; k = max(h, .4); L.to(h); to(h, f(h)); z = .1 + 1.05 * h / 100; cab.location.z = z; d = min(2.75 - xt, (2 * RR * (z + .06)) ** .5); a = xt + d; y = -.62; put(ray, [(xt + .3, y + .16, H(xt) + z + .06), (a, y, H(a) + .03)]); eye.location = (a, y, H(a) + .05); put(see, [(x, y, H(x) + .012) for x in [lerp(xt + .55, max(a, xt + .56), i / 24) for i in range(25)]]); [setattr(o, 'rotation_euler', (0, t * 5, 0)) for o in rt]
    return move


# ------------------------------------------------------------------ grade 9
def skeyt(r, c):
    pad(r, 6.0, 3.7, 'FFFFFF', 'FFF6E0'); A = lambda x: x * (40 - 2 * x); g = Plane(r, (0, 20.4), (0, 235), (-2.4, 1.35, 4.8, 2.4), 1.6); Line(g, fn(A, 0, 20), c, False); to, _ = dot(g, 'FF5A47'); only(slab([(-2.85, .98), (2.85, .98), (2.85, 1.5), (-2.85, 1.5)], Z - .02, Z + .03, '18A9F5', r), WATER()); box_v((5.7, .1, .12), (0, .94, Z + .06), r, GL, .02, m='gloss'); s, y0 = .135, .88; TL = []
    for j in range(9):
        for i in range(18): x = (i - 8.5) * 2; TL.append((x, j, box_v((2 * s, 2 * s, .03), (x * s, y0 - (2 * j + 1) * s, Z + .02), r, '2F62FF' if (i + j) % 2 else '6E95FF', 0, m='gloss')))
    ps = [tube_v([(0, 0, 0), (0, 0, .4)], .02, r, 'E4304F', 7, 'gloss') for _ in range(19)]; rl = [wire([(0, 0, 0)] * 4, .024, GLS('E4304F'), r) for _ in (0, 1)]; p = empty('Skt', (0, 0, Z), r); folk('bola', p, 0, 0, .92, 40, .15); rbox((.7, .2, .04), (0, 0, .12), p, 'FFC42E', .02, 2); [ball_v(.045, (x, y, .055), p, '16286A', sub=2, m='gloss') for x in (-.22, .22) for y in (-.06, .06)]; tree(-2.65, .55, 1.0, 'tall', r, 4, Z)
    def move(t):
        x = 3.2 + 13.6 * smooth(t); W = (40 - 2 * x) * s / 2; y1 = y0 - x * s; to(x, A(x)); C = [(-W, y0), (-W, y1), (W, y1), (W, y0)]
        for q, j, o in TL: a = max(0, min(1, (W / s - abs(q) + 1) / 2)); b = max(0, min(1, (x - 2 * j) / 2)); o.scale = (a, b, 1) if a * b > .002 else (.0001,) * 3; o.location = ((abs(q) - 1 + a) * s * (1 if q > 0 else -1), y0 - (2 * j + b) * s, Z + .02)
        P = [(C[0], C[1], 5), (C[1], C[2], 9), (C[2], C[3], 5)]; n = 0
        for a, b, m in P:
            for i in range(m): u = i / (m - 1); ps[n].location = (lerp(a[0], b[0], u), lerp(a[1], b[1], u), Z); n += 1
        for o, z in zip(rl, (.2, .4)): put(o, [(*q, Z + z) for q in C])
        p.location = (max(0, W - .5) * .75 * sin(2 * pi * t * 1.25), y0 - max(.24, x * s * .5), Z + .03)
    return move


def quyosh(r, c):
    f = lambda h: -.1 * (h - 13) ** 2 + 4.9; pad(r, 5.8, 3.2, SN, '15257A'); g = Plane(r, (5, 21.6), (0, 5.9), (-2.35, 1.5, 4.7, 2.35)); L = Line(g, fn(f, 6, 20), c); to, o_ = dot(g, 'FFC42E', .3); sn = empty('Rays', (0, 0, 0), r); [wire([(.4 * cos(a), 0, .4 * sin(a)), (.52 * cos(a), 0, .52 * sin(a))], .032, GLS('FFC42E', .2, 1.0), sn) for a in [2 * pi * k / 12 for k in range(12)]]; lawn(rrect(5.3, 2.7, .4, 6), r, Z + .01, curb=False)
    e = empty('Hm', (-.45, -.1, Z), r); rbox((2.4, 1.5, 1.05), (0, 0, .53), e, GL, .08, 3); rbox((2.62, 1.72, .1), (0, 0, 1.08), e, '16286A', .04, 2); face(rrect(.42, .78, .06, 4), -.77, -.7, 'FF5A47', e, (-.75, 0, .42)); win = [face(rrect(.62, .5, .06, 4), -.77, -.7, '8FD0FF', e, (x, 0, .58)) for x in (.0, .78)]; lit = [face(rrect(.62, .5, .06, 4), -.785, -.76, 'FFE08A', e, (x, 0, .58), m='led', ch=0) for x in (.0, .78)]; a = radians(24)
    for i in range(3): b = empty('Pv', (-.78 + .78 * i, -.05, 1.42), e); b.rotation_euler = (a, 0, 0); rbox((.72, 1.22, .06), (0, 0, 0), b, 'E6EDFB', .02, 2); [box_v((.215, .275, .012), (-.226 + .226 * k, -.435 + .29 * j, .034), b, '1B3FB8' if (j + k) % 2 else '2450D8', .008, m='gloss', rough=.06) for k in range(3) for j in range(4)]; [tube_v([(x, y, 0), (x, y, z)], .02, e, GL, 6, 'gloss') for x, y, z in ((-.78 + .78 * i, .45, 1.6), (-.78 + .78 * i, -.55, 1.2))]
    q = empty('Bat', (1.4, -.35, Z), r); rbox((.6, .4, 1.15), (0, 0, .58), q, GL, .08, 3); face(rrect(.38, .86, .06, 4), -.215, -.19, '0B1746', q, (0, 0, .6)); BR = [face(rrect(.28, .14, .03, 3), -.23, -.2, LM, q, (0, 0, .27 + .165 * k), m='led') for k in range(5)]; wire([(-.3, 0, .9), (-.62, 0, .9)], .04, GLS('FFC42E', .2, .5), q); b = car('FF5A47', r, (1.95, -1.05, Z + .02), radians(12), 1.9); tree(-2.45, .1, 1.4, 'ball', r, 2, Z); tree(2.3, .55, 1.4, 'ball', r, 6, Z); lamp = daylamp(); E = lambda h: ((-.1 * (h - 13) ** 3 / 3 + 4.9 * (h - 13)) + 22.867) / 45.733
    def move(t):
        h = 6 + 14 * min(1, t / .92); y = max(0, f(h)); L.to(h); to(h, y); sn.location = g.at(h, y, .1); sn.rotation_euler = (0, t * 3, 0); k = y / 4.9; lamp(.12 + .88 * k ** .6); v = E(h); [setattr(o, 'scale', (min(1, 5 * v - i), 1, 1) if 5 * v - i > .06 else (.0001,) * 3) for i, o in enumerate(BR)]; [setattr(o, 'location', (o.location.x, 0 if k < .3 else .2, o.location.z)) for o in lit]
    return move


def kub(r, c):
    pad(r, 5.6, 3.4, 'FFFFFF', '0D5A66'); g = Plane(r, (0, 4.3), (0, 66), (-2.35, 1.0, 4.7, 2.75), 1.5); L = Line(g, fn(lambda x: x ** 3, 0, 4.04), c); to, _ = dot(g, 'FF5A47'); q0 = Vector((-.35, .75, Z)); C = empty('Cb', tuple(q0), r); U = .5; e = empty('Un', (.5, -.5, 0), C)                                     # .5 of the picture is one metre; the corner at the back stays
    only(box('Gl', (1, 1, 1), GLASS_(.16), (0, 0, .5), .02, e, seg=2), GLASS_(.16)); only(box('Wt', (.955, .955, .93), WATER(.93), (0, 0, .475), .015, e, seg=2), WATER(.93)); ED = [wire([(0, 0, 0), (0, 0, 1)], .028, GLS('FFFFFF', .2, .3), r) for _ in range(12)]; bar = wire([(0, 0, 0), (1, 0, 0)], .028, GLS('FFC42E', .2, .9), r); T = [wire([(0, 0, 0), (0, .1, 0)], .028, GLS('FFC42E', .2, .9), r) for _ in (0, 1)]; lab = empty('Lb', (0, 0, 0), r); sign('a', .5, (0, 0, 0), 'FFC42E', lab, .025)
    folk('opa', r, -1.15, -.55, .9, 14); folk('ona', r, -1.65, -.25, .92, 24); folk('bola', r, -1.55, -.95, .74, 24); folk('qiz', r, -2.1, -.75, .7, 28)
    def move(t):
        a = .5 + 3.5 * smooth(t); s = a * U; L.to(a); to(a, a ** 3); C.scale = (s,) * 3; x0, x1, y1, y0, z0, z1 = q0.x, q0.x + s, q0.y, q0.y - s, Z + .015, Z + s
        E = [((x, y, z0), (x, y, z1)) for x in (x0, x1) for y in (y0, y1)] + [((x0, y, z), (x1, y, z)) for y in (y0, y1) for z in (z0, z1)] + [((x, y0, z), (x, y1, z)) for x in (x0, x1) for z in (z0, z1)]; [put(o, list(p)) for o, p in zip(ED, E)]; y = y0 - .13; put(bar, [(x0, y, Z + .04), (x1, y, Z + .04)]); [put(o, [(x, y - .08, Z + .04), (x, y + .08, Z + .04)]) for o, x in zip(T, (x0, x1))]; lab.location = ((x0 + x1) / 2, y - .12, Z + .3)
    return move


def choy(r, c):
    f = lambda t: 20 + 70 * 2.718281828 ** (-t / 15); pad(r, 5.6, 3.2, 'FFFFFF', '15257A'); g = Plane(r, (0, 44), (0, 100), (-2.3, 1.2, 4.6, 2.45)); L = Line(g, fn(f, 0, 42), c); to, _ = dot(g, 'FF5A47'); D = [(0, 90), (5, 70), (10, 56), (15, 46), (20, 38), (30, 29), (40, 25)]; S = [(x, orb(.12, 'FFFFFF', r, g.at(x, y, .06), .4)) for x, y in D]; wire([g.at(0, 20, .01), g.at(43, 20, .01)], .016, GLS('FFFFFF', .3, .5), r)
    e = empty('Cup', (-.6, -.4, Z), r); lathe_v([(0, .02), (1.0, .02), (1.12, .07), (1.12, .1), (.98, .1), (0, .08)], e, GL, 56, m='gloss', smooth=60); hoop(e, 1.1, .016, 'FFC42E', (0, 0, .1), m='gloss', n=56); lathe_v([(.4, .06), (.42, .16), (.66, .3), (.85, .66), (.92, 1.0), (.88, 1.0), (.81, .67), (.62, .36), (.38, .22), (0, .22)], e, GL, 56, m='gloss', smooth=70); hoop(e, .9, .022, '2353F0', (0, 0, 1.0), m='gloss', n=56); hoop(e, .8, .028, '2353F0', (0, 0, .53), m='gloss', n=56); [ball_v(.07, (.885 * cos(q), .885 * sin(q), .77), e, '2353F0', scale=(1, 1, 1.35), sub=2, m='gloss') for q in [2 * pi * k / 18 for k in range(18)]]; tea = mat('tea', .08, col='A83C04', emit=.55); only(lathe_v([(0, .8), (.83, .8), (.86, .87), (0, .87)], e, 'A83C04', 56, m='gloss', smooth=30), tea); lathe_v([(0, .0), (.17, .0), (.17, .02), (0, .03)], e, 'FFE27A', 24, (.25, -.4, .87), m='gloss')
    m = mat('steam', .5, alpha=.6, col='FFFFFF', emit=.5); ST = [(x, wire([(0, 0, 0)] * 25, .045, m, e)) for x in (-.36, .02, .4)]; d = empty('Tm', (1.6, -.6, Z), r); rbox((1.05, .5, .12), (0, 0, .06), d, GL, .05, 2); P = rrect(1.12, .68, .13, 6); q = empty('Sc', (0, 0, .56), d); q.rotation_euler = (radians(-12), 0, 0); face(P, -.07, .07, GL, q, ch=.03); face(off(P, -.07), -.08, -.06, '0B1746', q); N = [empty('Nm', (-.06, -.09, 0), q) for _ in D]; [(num('%d' % y, .32, (0, 0, 0), cc, n_), line([(.355 + .05 * cos(2 * pi * i / 18), .1 + .05 * sin(2 * pi * i / 18)) for i in range(18)], -.004, .015, cc, n_)) for n_, y, cc in [(n_, y, LM if y < 50 else 'FFC42E' if y < 80 else 'FF8B78') for n_, (_, y) in zip(N, D)]]; wire(spline([(-.35, .1, .3), (-.8, .1, 1.3), (-1.3, 0, 1.65), (-1.6, 0, 1.3), (-1.68, 0, .8)], 6), .026, GLS('DCE5F7'), d)
    def move(t):
        m_ = 42 * min(1, t / .92); y = f(m_); L.to(m_); to(m_, y); n = 0; k = (y - 20) / 70
        for i, (x, o) in enumerate(S): pop(o, 1, spring((m_ - x + .6) / 1.6)); n = i if m_ >= x else n
        [hide(o, 1 if i == n else 0) for i, o in enumerate(N)]
        for i, (x, o) in enumerate(ST): h = .12 + 1.05 * k; put(o, [(x + .1 * sin(j / 24 * 5.5 - t * 26 + i * 2) * (.25 + j / 24), 0, .98 + h * j / 24) for j in range(25)]); o.data.bevel_depth = .012 + .038 * k
    return move


def orol(r, c):
    A = [(1960, 67.5), (1971, 60.2), (1976, 55.7), (1989, 39.7), (2009, 7.1), (2014, 7)]; pad(r, 6.0, 3.4, 'FFFFFF', 'F2D9A2'); g = Plane(r, (1957, 2019), (0, 77), (-2.45, 1.55, 4.9, 2.3), 1.55); L = Line(g, A, 'FFC42E'); to, _ = dot(g, 'FFFFFF'); S = [(x, orb(.12, 'FF5A47', r, g.at(x, y, .06), .35)) for x, y in A]; sh = lambda a: 2.85 - 4.95 * a / 67.5; hb = lambda x: Z + .06 + .62 * (1 - smooth((x + 3.0) / 6.0)); du = lambda x, y: .02 * sin(x * 2.3 + y * 1.7) + .012 * sin(y * 5 + x * 1.2); n, m = 48, 22; V = [(-2.85 + 5.7 * i / n, -1.5 + 3.0 * j / m) for j in range(m + 1) for i in range(n + 1)]
    mesh_v('Bed', [(x, y, hb(x) + du(x, y)) for x, y in V], [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(m) for i in range(n)], 'F0D29A', r, m='paint', sm=80); K = V[:n + 1]; mesh_v('Skt', [(x, -1.515, hb(x) + du(x, y)) for x, y in K] + [(x, -1.515, Z) for x, _ in K], [(i + 1, i, n + 1 + i, n + 2 + i) for i in range(n)], 'D9AE6A', r, m='paint', sm=0)
    w = only(box('Sea', (5.69, 2.99, 1), WATER(.86), (0, 0, .5), 0, r), WATER(.86)); w.location = (0, 0, Z); me = w.data; lo = min(v.co.z for v in me.vertices)
    for v in me.vertices: v.co.z -= lo
    wave = lambda x, a: [(x + .05 * sin(y * 3.1 + a) + .025 * sin(y * 7 - a), y, hb(x) + .035) for y in [-1.48 + 2.96 * i / 30 for i in range(31)]]; foam = wire([(0, 0, 0)] * 31, .02, GLS('FFFFFF', .3, .5), r); MK = [(y, wire(wave(sh(a), 0), .011, GLS('FFFFFF', .4, .25), r)) for y, a in A[1:4]]; ship = trawler(r, 'Sh', (0, 0, 0), radians(16), 1.12); BU = [(2001 + 2.2 * k, s, saxaul2(x, y, s, r, k, hb(x) + .01)) for k, (x, y, s) in enumerate(((-1.75, -1.0, .95), (-1.5, .75, .85), (.75, -1.05, .9), (1.05, .7, .8), (.2, 1.0, .75)))]; folk('olim', r, -2.5, -.55, .85, 26, hb(-2.5)); xs = -.35
    def move(t):
        y = 1960 + 54 * min(1, t / .9); a = L.y(y); L.to(y); to(y, a); x = sh(a); lv = hb(x); w.scale.z = lv - Z; put(foam, wave(x, t * 14)); g0 = hb(xs) + .015; fl = lv - .17; k = part(g0 - fl, -.01, .12); b = (1 - k) * .012 * sin(t * 40); ship.location = (xs, -.3, max(g0, fl + b)); ship.rotation_euler = (radians(9 * k + 60 * b), radians(-3 * k), radians(16)); [pop(o, 1, spring((y - q + .5) / 2)) for q, o in S]; [hide(o, 1 if y > q + 1.5 else 0) for q, o in MK]; [pop(o, s, spring((y - q) / 6)) for q, s, o in BU]
    return move


SC = dict(velosiped=velosiped, harorat=harorat, samokat=samokat, taksi=taksi, robot=robot_, batareya=batareya, tomchi=tomchi, afrosiyob=afrosiyob, bekat=bekat, ufq=ufq, skeyt=skeyt, quyosh=quyosh, kub=kub, choy=choy, orol=orol)
CAMS = dict(velosiped=(2.4, -12.8, 4.7), skeyt=(2.3, -11.4, 8.2), orol=(2.8, -12.4, 5.2), kub=(3.0, -12.6, 4.6))

if __name__ == '__main__':
    out, ids, mode = sys.argv[sys.argv.index('--') + 1:][:3]; q = mode.split(':')
    for name in ids.split(','):
        try:
            reset(); SEED[0] = 0; NIGHT[0] = 0; r = empty('Room'); k = AREA[name]; move = SC[name](r, INK_[k]); studio(k, (640, 512), 16); camera(CAMS.get(name, (3.0, -12.6, 5.0)), (0, 0, 1.8), 60); frame_room(r, move, (0, .45, .9)); im = bpy.context.scene.render.image_settings
            if q[0] == 'still': move(float(q[1])); bpy.context.view_layer.update(); shot(os.path.join(out, 'task_%s.png' % name))
            elif q[0] == 'strip':
                n = int(q[1]); bpy.context.scene.render.resolution_percentage = 60; bpy.context.scene.eevee.taa_render_samples = 8
                for i in range(n): move(i / (n - 1) if name in PING else (i + .5) / n); bpy.context.view_layer.update(); shot(os.path.join(out, 'st_%s_%d.png' % (name, i)))
            else:
                n = int(q[1]); a, b = (int(q[2]), int(q[3])) if len(q) > 3 else (0, n); d = os.path.join(out, name); os.makedirs(d, exist_ok=True); im.file_format = 'JPEG'; im.quality = 94
                for i in range(a, b): move(i / (n - 1) if name in PING else i / n); bpy.context.view_layer.update(); bpy.context.scene.render.filepath = os.path.join(d, 'r%03d.jpg' % i); bpy.ops.render.render(write_still=True)
                print('ROOM', name, a, b, flush=True)
        except Exception as e: import traceback; traceback.print_exc(); print('FAIL', name, e, flush=True)
