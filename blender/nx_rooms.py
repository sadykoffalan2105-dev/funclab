"""Fourteen small rooms for the front page of the laboratory. Each room shows what one does in the simulator: a still for the card and a short loop.
A room is a function that builds the things and returns move(t), t = 0..1. PING rooms go there and back, the others end where they begin.
usage: blender -b --factory-startup --python nx_rooms.py -- OUT ID[,ID] still:T | strip:N | loop:FRAMES[:FROM:TO]"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from nx_lab import *

GROUP = dict(a=('2A58FF', 'A9BEFF'), b=('0A98A2', 'A6ECEC'), c=('FF6A4D', 'FFD0C2'), d=('14226E', '2E4BD0'))
WHO = dict(mashina='a', vertikal='a', koordinata='a', harakat='b', idish='b', osish='b', asimptota='b', konstruktor='c', nishon='c', relyef='c', soya='c', **{'tort-til': 'a'}, favvora='d', naqsh='d')
SEEN = dict(mashina=(.5, .8), osish=(1,), idish=(.5, 0))                    # moments that must fit into the picture (else 0, .5, 1)
PING = ('vertikal', 'koordinata', 'konstruktor', 'nishon', 'soya', 'asimptota', 'osish', 'relyef')
smooth = lambda t: max(0.0, min(1.0, t)) ** 2 * (3 - 2 * max(0.0, min(1.0, t)))
part = lambda t, a, b: smooth((t - a) / (b - a))                 # 0 before a, 1 after b


# ------------------------------------------------------------------ parts that move
def wire(pts, r, m, parent, loc=(0, 0, 0), seg=5):
    """a round line that can be bent again in every frame"""
    cu = bpy.data.curves.new('w', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = seg; cu.use_fill_caps = True; sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1); cu.materials.append(m); o = link(bpy.data.objects.new('w', cu), parent); o.location = loc; put(o, pts); return o


def put(o, pts): sp = o.data.splines[0]; sp.points.foreach_set('co', [v for p in pts for v in (*p, 1.0)]); o.data.update_tag()


GLS = lambda c, r=.2, e=0.0: mat('gloss', r, col=c, emit=e)
def orb(r, c, parent, loc=(0, 0, 0), lit=0.0): o = ball('Orb', r, glow(c, lit) if lit else GLS(c), loc, parent=parent, sub=4); return o


def hide(o, k):
    """a thing that is not needed becomes a point"""
    o.scale = (max(k, .0001),) * 3


def board(parent, w, h, y=0.0, z=0.0, step=.5, c='0B1746', led_c=CY, gc='2C49B8', ax=(0, 0)):
    """a sheet of dark glass with the coordinate plane, its lower edge is at z; returns the place of the origin"""
    P = rrect(w, h, .22, 6); q = (0, y, z + h / 2); face(off(P, .07), -.05, .12, GL, parent, q, ch=.03); face(P, -.07, .05, c, parent, q); line(off(P, .015), -.066, .016, led_c, parent, q); x, k = 0.0, 1
    ox, oz = ax; n, m = int(w / 2 / step + 1), int(h / 2 / step + 1)
    for i in range(-n * 2, n * 2 + 1):
        if abs(ox + i * step) < w / 2 - .12 and i: box_v((.009, .006, h - .2), (ox + i * step, y - .073, z + h / 2), parent, gc, 0, m='led')
    for i in range(-m * 2, m * 2 + 1):
        if abs(oz + i * step) < h / 2 - .12 and i: box_v((w - .2, .006, .009), (0, y - .073, z + h / 2 + oz + i * step), parent, gc, 0, m='led')
    box_v((w - .2, .008, .024), (0, y - .076, z + h / 2 + oz), parent, 'BFD2FF', 0, m='led'); box_v((.024, .008, h - .2), (ox, y - .076, z + h / 2), parent, 'BFD2FF', 0, m='led'); return Vector((ox, y - .15, z + h / 2 + oz))


def pad(r, w=5.2, d=3.2, led_c=CY, top='F2F6FF', h=.5): return stand(r, w, d, h, h, .55, top, led_c, 'Pad')


# ------------------------------------------------------------------ what a function is
def mashina():
    r = empty('Room'); m, _ = machine(); m.parent = r; m.scale = (.8,) * 3; m.location = (.05, .1, .75); N = {o.name.split('.')[0]: o for o in descend(m)}; b = N['Body']; F = (-.34, -.725, .79)
    eyes = [face(rrect(.15, .25, .07, 5), 0, .01, 'BFF4FF', b, (F[0] + s * .27, F[1], F[2] + .1), m='led') for s in (-1, 1)]; led([(F[0] + .2 * sin(a), F[1] - .002, F[2] - .1 - .1 * cos(a)) for a in [radians(-62 + 124 * i / 12) for i in range(13)]], .022, 'BFF4FF', b, 6)
    x, y = orb(.21, 'EE2F55', m, lit=.25), orb(.21, 'FFC42E', m, lit=.5); W = [Vector(q) for q in spline([(1.0, -.1, 1.1)] + WAY + [(2.1, -1.6, .33), (1.2, -1.62, .27), (-1.2, -1.62, .27)], 10)]; L = [0]
    for i in range(1, len(W)): L.append(L[-1] + (W[i] - W[i - 1]).length)
    def at(s): s = s * L[-1]; i = next((k for k in range(1, len(L)) if L[k] >= s), len(L) - 1); u = (s - L[i - 1]) / (L[i] - L[i - 1]); return W[i - 1].lerp(W[i], u)
    def move(t):
        q = part(t, 0, .1); k = max(0, min(1, (t - .1) / .26)); x.location = (FUN[0], 0, 4.3 - 2.15 * k * k); hide(x, q * (1 - part(t, .34, .4))); e = sin(pi * max(0, min(1, (t - .36) / .3))); b.scale = (1 + .05 * e * sin(t * 60), 1, 1 - .07 * e * abs(sin(t * 44))); b.location.z = .36 + .05 * e * abs(sin(t * 44))
        s = part(t, .58, .97); y.location = at(s) + Vector((0, 0, .02)); hide(y, part(t, .56, .62) * (1 - part(t, .95, 1))); blink = 1 - .9 * sin(pi * max(0, min(1, (t - .4) / .1))) - .9 * sin(pi * max(0, min(1, (t - .52) / .08)))
        for o in eyes: o.scale.z = max(.1, blink)
        for nm, v in (('GearA', 1), ('GearB', -1.5), ('GearC', -1.7)): N[nm].rotation_euler.y = 2 * pi * t * v * (1 if nm == 'GearA' else 2)
        N['Lever'].rotation_euler.y = -.5 * sin(pi * max(0, min(1, (t - .3) / .3)))
    return r, move, ((3.5, -12.6, 5.4), (.1, -.1, 1.75), 66)


def vertikal():
    r = empty('Room'); pad(r, 5.0, 2.6, CO); O = board(r, 4.5, 3.0, .35, .62, .5); K = [(-1.75, .95), (-.3, 1.12), (1.15, .62), (.62, -.1), (-.75, -.28), (-1.2, -.85), (.2, -1.15), (1.85, -.9)]; C = [Vector(q) for q in spline([(x, 0, z) for x, z in K], 14)]; wire([tuple(q) for q in C], .085, GLS('FFFFFF', .2, .25), r, tuple(O + Vector((0, -.08, 0))))
    for z in (.52, 3.78): rbox((4.7, .24, .13), (0, -.02, z), r, GL, .05, 3)
    ry = empty('Ray', (0, O.y - .1, 0), r); led([(0, 0, .62), (0, 0, 3.7)], .034, 'FF4A5F', ry, 8); [rbox((.42, .36, .26), (0, .06, z), ry, 'coral', .08, 3) for z in (.56, 3.78)]; B = [orb(.17, 'FFC42E', r, lit=1.3) for _ in range(3)]
    def move(t):
        X = -1.62 + 3.2 * smooth(t); ry.location.x = X; H = []
        for a, b in zip(C, C[1:]):
            if (a.x - X) * (b.x - X) <= 0 and a.x != b.x: u = (X - a.x) / (b.x - a.x); H.append(a.z + (b.z - a.z) * u)
        for i, o in enumerate(B): hide(o, 1 if i < len(H) else 0); o.location = (X, O.y - .16, O.z + (H[i] if i < len(H) else 0))
    return r, move, ((3.0, -12.4, 4.4), (0, 0, 2.05), 62)


def koordinata():
    r = empty('Room'); p = pad(r, 5.4, 3.2, CY, '15257A'); U = .47; Z = 2.72; Y = .1
    for i in range(-4, 5):
        for j in (-1, 0, 1): x, y = i * .56, j * .75 - .1; box_v((.26, .02, .004), (x, y, .502), r, '7F9BFF', 0, m='led'); box_v((.02, .26, .004), (x, y, .502), r, '7F9BFF', 0, m='led')
    [box_v((.01, .006, 9.6 * U), (x * U, Y + .2, Z), r, '86A2FF', 0, m='led') for x in range(-5, 6) if x]; [box_v((10 * U, .006, .01), (0, Y + .2, Z + z * U), r, '86A2FF', 0, m='led') for z in range(-4, 6) if z]; led([(-5.3 * U, Y + .2, Z), (5.3 * U, Y + .2, Z)], .022, 'E4ECFF', r, 5); led([(0, Y + .2, Z - 4.7 * U), (0, Y + .2, Z + 5.4 * U)], .022, 'E4ECFF', r, 5)
    S = [(0, 5), (3, -4), (-5, 2), (5, 2), (-3, -4)]; T = lambda q: Vector((q[0] * U, Y, Z + q[1] * U)); D = []
    for k, q in enumerate(S):
        d = ldrone(r, tuple(T(q))); d.scale = (1.0,) * 3; D.append(d); orb(.1, 'FFE27A', d, (0, 0, -.15), 3.0)
    G = [wire([tuple(T(S[i])), tuple(T(S[(i + 1) % 5]))], .04, glow('FFC42E', 1.5), r) for i in range(5)]; E = T(S[3]); a, b = wire([(0, Y, Z), (.01, Y, Z)], .04, glow('FF5A6E', 2.6), r), wire([(0, Y, Z), (0, Y, Z + .01)], .04, glow('4FE3DF', 2.6), r)
    def move(t):
        x, z = E.x * part(t, .04, .46), (E.z - Z) * part(t, .46, .84); D[3].location = (x, Y, Z + z); put(a, [(0, Y, Z), (x + .001, Y, Z)]); put(b, [(x, Y, Z), (x, Y, Z + z + .001)]); k = part(t, .84, 1)
        for i in (2, 3): G[i].hide_render = k < .02
        for i in (2, 3): A, B = T(S[i]), T(S[(i + 1) % 5]); P, Q = (A, A.lerp(B, max(.001, k))) if i == 3 else (B, B.lerp(A, max(.001, k))); put(G[i], [tuple(A if i == 2 else P), tuple(A.lerp(B, max(.001, k)) if i == 2 else Q)])
        for i, d in enumerate(D): d.rotation_euler.z = .25 * sin(2 * pi * t + i)
    return r, move, ((2.5, -13.0, 4.6), (0, 0, 2.55), 62)


def harakat():
    r = empty('Room'); pad(r, 5.8, 3.0, LM, '0D5A66'); O = board(r, 4.6, 2.45, .75, .95, .46, ax=(-1.9, -.86)); g = empty('Way', (0, -.72, .5), r); rails([(-2.7, 0), (2.7, 0)], g, 0, .42); tr = empty('T', (0, 0, 0), r); train(tr, 'TrainX', 0, 'coral', 'FFD25A'); e = tr.children[0]; e.location = (0, 0, 0); tr.scale = (.86,) * 3; tr.location = (-1.7, -.72, .53)
    for x in (-1.7, 1.55): slab([(x + a, b - 1.28) for a, b in rrect(.16, .16, .05, 3)], .5, .86, GL, r, m='gloss', ch=.02); box_v((.1, .1, .05), (x, -1.28, .88), r, LM if x < 0 else CO, 0, m='led')
    P = lambda t: (part(t, .02, .36) - part(t, .6, .96)); N = 60; gr = wire([(0, 0, 0)] * N, .055, glow(LM, 1.2), r, (O.x, O.y - .02, O.z)); d = orb(.12, 'FFFFFF', r, lit=2.0); up = wire([(0, 0, 0), (.01, 0, 0)], .04, glow('FFC42E', 1.4), r)
    def move(t):
        f = lambda s: (s * 3.75, 0, P(s) * 1.62); put(gr, [f(t * i / (N - 1)) for i in range(N)]); q = f(t); d.location = (O.x + q[0], O.y - .06, O.z + q[2]); x = -1.7 + 3.25 * P(t); tr.location.x = x; put(up, [(-1.7, -1.06, .53), (x + .002, -1.06, .53)])
    return r, move, ((3.2, -12.6, 5.2), (0, -.1, 1.72), 62)


# ------------------------------------------------------------------ how a graph is made
def konstruktor():
    r = empty('Room'); pad(r, 5.4, 3.4, SN); O = board(r, 4.8, 2.9, .9, .62, .48, ax=(0, -.72)); N = 44; c = wire([(0, 0, 0)] * N, .09, GLS('FF5A47', .2, .55), r, tuple(O)); v = orb(.17, 'FFC42E', r, lit=1.3); k = empty('Desk', (0, -.92, .5), r); k.rotation_euler = (radians(16), 0, 0); rbox((3.7, 1.15, .22), (0, 0, .2), k, GL, .1, 4); K = []
    for i, q in enumerate(('FF4F5E', 'FFC42E', '19C8D4')): y = .32 - .32 * i; rbox((3.0, .1, .03), (.2, y, .315), k, 'C9D6F2', .015, 2); f = wire([(-1.3, y, .335), (0, y, .335)], .035, glow(q, 1.0), k); o = lathe_v([(0, .16), (.1, .15), (.125, .1), (.125, 0)], k, GL, 28, (0, y, .32), m='gloss'); hoop(o, .075, .017, q, (0, 0, .158), n=24); rbox((.16, .16, .04), (-1.6, y, .315), k, q, .03, 2); K.append((f, o, y))
    def move(t):
        a, m, n = 1.75 - 1.15 * smooth(t), -.95 + 1.75 * part(t, .1, .9), .1 + .75 * part(t, .25, 1); H = 1.98; w = (max(.05, (H - n)) / a) ** .5; put(c, [(m + w * (2 * i / (N - 1) - 1), 0, n + a * (w * (2 * i / (N - 1) - 1)) ** 2) for i in range(N)]); v.location = O + Vector((m, -.05, n))
        for (f, o, y), q in zip(K, ((a - .3) / 1.7, (m + 1.5) / 2.8, n / 1.1)): x = -1.3 + 3.0 * max(.03, min(.97, q)); put(f, [(-1.3, y, .335), (x, y, .335)]); o.location.x = x
    return r, move, ((3.0, -12.6, 5.6), (0, -.05, 1.75), 62)


def nishon():
    r = empty('Room'); pad(r, 5.4, 2.8, CO); O = board(r, 4.9, 3.0, .55, .6, .5, ax=(-1.9, -1.0)); T = O + Vector((2.9, -.02, 1.55)); o = empty('Tg', tuple(T), r)
    for q, c, y in ((.78, 'FFFFFF', 0), (.6, 'FF5A47', .03), (.42, 'FFFFFF', .06), (.25, 'FF5A47', .09)): face([(q * cos(2 * pi * i / 48), q * sin(2 * pi * i / 48)) for i in range(48)], -.05 - y, .05, c, o, ch=.012)
    b = orb(.115, 'FFC42E', o, (0, -.17, 0), 1.0); h = hoop(o, .82, .03, 'FFD23F', (0, -.05, 0), (90, 0, 0), n=56); L = wire([(0, 0, 0), (1, 0, 1)], .075, GLS('3D74FF', .2, .5), r); piv = orb(.15, '3D74FF', r, tuple(O + Vector((0, -.26, .35)))); D = [wire([(0, 0, 0), (.1, 0, 0)], .022, glow('FF9AA6', 1.4), r) for _ in range(12)]; P = piv.location.copy(); k1 = (T.z - P.z) / (T.x - P.x)
    for i, d in enumerate(D): x0, x1 = -.3 + 3.75 * i / 12, -.3 + 3.75 * (i + .55) / 12; put(d, [(P.x + x0, P.y + .12, P.z + k1 * x0), (P.x + x1, P.y + .12, P.z + k1 * x1)])
    def move(t):
        u = part(t, .05, .8); s = k1 * u - .16 * (1 - u) + .06 * sin(pi * part(t, .7, 1)) * (1 - u); put(L, [(P.x - .3, P.y, P.z - .3 * s), (P.x + 3.75, P.y, P.z + 3.75 * s)]); q = part(t, .8, 1); b.scale = (1 + .5 * q,) * 3; h.scale = (1 + .1 * sin(pi * q),) * 3
    return r, move, ((-2.6, -12.6, 4.4), (0, 0, 2.1), 64)


def soya():
    r = empty('Room'); pad(r, 5.4, 3.0, SN, '3A1230'); X0, Z0, Y = -1.95, .95, -.1; f = lambda x: 1.95 - .62 * (x - .35) ** 2 + .1 * x; A, B = -.95, 1.75; C = [(A + (B - A) * i / 40, Y, 0) for i in range(41)]; wire([(x, y, Z0 + f(x)) for x, y, _ in C], .095, GLS('FFFFFF', .2, .3), r); [orb(.145, 'FFFFFF', r, (x, Y, Z0 + f(x))) for x in (A, B)]; hi = max(f(x) for x, _, _ in C); lo = min(f(x) for x, _, _ in C)
    for a, b in (((X0 - .3, Y, Z0), (2.45, Y, Z0)), ((X0, Y, Z0 - .3), (X0, Y, 3.75))): wire([a, b], .04, GLS('FFFFFF'), r); o = lathe_v([(0, .24), (.11, 0), (0, 0)], r, 'FFFFFF', 16, b, m='gloss'); o.rotation_euler = (0, radians(90) if a[2] == b[2] else 0, 0)
    d, e = wire([(0, 0, 0), (.1, 0, 0)], .1, glow('1FD6DE', 1.5), r), wire([(0, 0, 0), (.1, 0, 0)], .1, glow('FFC42E', 1.3), r); V = [wire([(0, 0, 0), (0, 0, .1)], .018, glow('8FF3EF', 1.3), r) for _ in range(9)]; H = [wire([(0, 0, 0), (0, 0, .1)], .018, glow('FFE08A', 1.3), r) for _ in range(7)]
    lamps = [empty('La', (0, Y, 4.45), r), empty('Lb', (3.1, Y, 2.0), r)]
    for i, l in enumerate(lamps): q = empty('q', (0, 0, 0), l); q.rotation_euler = (0, 0 if i == 0 else radians(-90) + pi, 0); rbox((2.9 if i == 0 else 2.0, .34, .2), (.35 if i == 0 else 0, 0, .06), q, GL, .08, 3); box_v((2.7 if i == 0 else 1.8, .22, .03), (.35 if i == 0 else 0, 0, -.05), q, '8FF3EF' if i == 0 else 'FFE08A', 0, m='led')
    def move(t):
        a, b = part(t, .02, .42), part(t, .5, .92)
        for i, w in enumerate(V): x = A + (B - A) * i / 8; put(w, [(x, Y, 4.35), (x, Y, 4.35 - (4.35 - Z0) * max(.001, a))])
        m = (A + B) / 2; s = part(t, .3, .48); put(d, [(m + (A - m) * max(.001, s), Y, Z0), (m + (B - m) * max(.001, s), Y, Z0)]); hide(d, 1) if s > 0 else None; d.hide_render = s <= .01
        for i, w in enumerate(H): z = Z0 + lo + (hi - lo) * i / 6; put(w, [(2.95, Y, z), (2.95 - (2.95 - X0) * max(.001, b), Y, z)])
        c = Z0 + (hi + lo) / 2; s = part(t, .8, .98); put(e, [(X0, Y, c - (hi - lo) / 2 * max(.001, s)), (X0, Y, c + (hi - lo) / 2 * max(.001, s))]); e.hide_render = s <= .01
    return r, move, ((2.6, -13.2, 4.6), (.25, 0, 2.35), 60)


def asimptota():
    r = empty('Room'); pad(r, 5.4, 2.8, LM); O = board(r, 4.9, 3.2, .55, .6, .5, ax=(-1.85, -1.1)); f = lambda x: .72 / x; N = 70; X = [.265 * (3.95 / .265) ** (i / (N - 1)) for i in range(N)]; wire([(x, 0, f(x)) for x in X], .08, GLS('FF5A47', .2, .55), r, tuple(O)); g = empty('Lens', (0, 0, 0), r); R = .78
    o = lathe_v([(R - .1, -.08), (R, -.08), (R + .03, 0), (R, .08), (R - .1, .08), (R - .1, -.08)], g, GL, 56, m='gloss'); o.rotation_euler = (radians(90), 0, 0); hoop(g, R - .095, .02, CY, (0, -.08, 0), (90, 0, 0), n=56); tube_v([((R - .06) * .707, 0, -(R - .06) * .707), ((R + .14) * .707, 0, -(R + .14) * .707)], .065, g, 'steel', 12, 'gloss'); tube_v([((R + .12) * .707, 0, -(R + .12) * .707), ((R + .8) * .707, 0, -(R + .8) * .707)], .11, g, 'azure', 16, 'gloss')
    q = R - .09; face([(q * cos(2 * pi * i / 56), q * sin(2 * pi * i / 56)) for i in range(56)], -.02, .03, '10205E', g); h = -.34; w = (q * q - h * h) ** .5; box_v((2 * w - .02, .02, .06), (0, -.045, h), g, 'E4ECFF', 0, m='led'); up = wire([(0, 0, .01 * i) for i in range(9)], .06, GLS('FF5A47', .2, .7), g, (0, -.05, 0)); gap = [box_v((.075, .02, 1), (0, -.05, 0), g, 'FFC42E', 0, m='led')] + [box_v((.26, .02, .05), (0, -.05, 0), g, 'FFC42E', 0, m='led') for _ in range(2)]; d = orb(.12, 'FFC42E', r, lit=1.4)
    def move(t):
        x = .62 + 2.75 * smooth(t); p = O + Vector((x, -.16, f(x))); d.location = p; g.location = p + Vector((.02, -.55, .1)); e = .86 - .5 * smooth(t); z = h + e; s = .2 * (1 - .6 * smooth(t)); L = [u for u in [-1 + i / 60 for i in range(121)] if (u * q) ** 2 + (z - s * u) ** 2 < (q - .04) ** 2]; put(up, [(q * u, 0, z - s * u) for u in [L[0] + (L[-1] - L[0]) * i / 8 for i in range(9)]])
        a_, b_ = h + .05, z - .07; gap[0].scale.z = max(.01, b_ - a_); gap[0].location.z = (a_ + b_) / 2; gap[1].location.z, gap[2].location.z = a_, b_
    return r, move, ((3.2, -12.6, 4.6), (0, 0, 2.1), 62)


# ------------------------------------------------------------------ how a function grows
def osish():
    r = empty('Room'); pad(r, 5.8, 3.4, 'FFFFFF', '0D5A66'); S, B_ = .86, .5; M_ = []; H = .3; D = .3
    def cube(x, y, z, new, q, sx=1.0, sy=1.0): o = box('Cu', (S * sx * .95, S * sy * .95, S * .95), GLS('FFC42E' if new else 'FFFFFF', .18, .32 if new else 0), (0, 0, 0), .06, r, seg=4); o.location = (x, y + D, z); M_.append((o, new, q, z)); return o
    [cube(-2.1, 0, B_ + S * (.5 + k), k > 0, 0, H, H) for k in range(2)]; [cube(-.72 + S * i, 0, B_ + S * (.5 + k), i + k > 0, 1, 1, H) for k in range(2) for i in range(2)]; [cube(1.25 + S * i, .43 - S * j, B_ + S * (.5 + k), i + k + (1 - j) > 0, 2) for k in range(2) for j in range(2) for i in range(2)]
    for x, s in ((-2.1, '×2'), (-.29, '×4'), (1.68, '×8')): sign(s, .44, (x, -1.38, .7), 'FFFFFF', r, .02, 'stix.ttf', 'led')
    def move(t):
        n = [0, 0, 0]; m = (1, 3, 7)
        for o, new, q, z in M_:
            if new: a = .05 + .27 * q + .1 * n[q] / m[q]; k = part(t, a, a + .16); o.location.z = z + 1.1 * (1 - k); hide(o, k); n[q] += 1
    return r, move, ((3.0, -12.6, 4.6), (.05, 0, 1.3), 74)


def idish():
    r = empty('Room'); pad(r, 4.6, 3.0, CY); V = [(0, .0), (.62, 0), (.95, .28), (1.0, .7), (.62, 1.3), (.5, 1.7), (.72, 2.15), (.86, 2.35)]; pr = [Vector((a, b, 0)) for a, b in V]; Q = [(q.x, q.y) for q in [Vector(p) for p in spline([tuple(p) for p in pr], 6)]]; x0 = -.35
    def rad(z):
        for a, b in zip(Q[1:], Q[2:]):
            if a[1] <= z <= b[1] and b[1] > a[1]: return a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1])
        return Q[-1][0]
    g = lathe_v([(a * 1.0 + .05, b) for a, b in Q], r, 'E8F4FF', 56, (x0, 0, .56), m='gloss', smooth=80); g.data.materials.clear(); g.data.materials.append(mat('glass', .04, alpha=.2, col='E4F2FF')); hoop(r, Q[-1][0] + .05, .035, 'FFFFFF', (x0, 0, .56 + Q[-1][1]), n=56, m='gloss'); lathe_v([(0, .5), (.85, .5), (.85, .56), (0, .57)], r, GL, 48, (x0, 0, 0), m='gloss')
    A, K = 48, 14; me = mesh_v('Wat', [(0, 0, 0)] * (A * K + 1), [(k * A + i, k * A + (i + 1) % A, (k + 1) * A + (i + 1) % A, (k + 1) * A + i) for k in range(K - 1) for i in range(A)] + [((K - 1) * A + i, (K - 1) * A + (i + 1) % A, A * K) for i in range(A)], '2FC3FF', r, (x0, 0, .57)); me.data.materials.clear(); me.data.materials.append(mat('water', .06, col='18A9F5', emit=.18))
    X = 1.55; P = rrect(.4, 2.5, .1, 5); face(P, -.05, .05, '0B1746', r, (X, .1, 1.85), ch=.015); line(off(P, .008), -.045, .012, CY, r, (X, .1, 1.85)); [box_v((.2 if k % 5 == 0 else .11, .01, .018), (X - .08, .045, .72 + .225 * k), r, 'FFFFFF', 0, m='led') for k in range(11)]; pt = empty('Pt', (X, 0, .7), r); led([(-.95, 0, 0), (-.2, 0, 0)], .018, LM, pt, 5); ball_v(.09, (-.16, 0, 0), pt, LM, m='led', sub=2)
    c = empty('Cup', (-1.35, -.1, 3.75), r); o = lathe_v([(.0, 0), (.24, 0), (.34, .72), (.31, .72), (.22, .04)], c, 'E8F4FF', 40, m='gloss', smooth=60); o.data.materials.clear(); o.data.materials.append(mat('glass', .04, alpha=.28, col='E4F2FF')); hoop(c, .33, .02, 'FFFFFF', (0, 0, .72), n=36, m='gloss'); w = lathe_v([(0, .04), (.22, .04), (.27, .42), (0, .42)], c, '18A9F5', 36); w.data.materials.clear(); w.data.materials.append(mat('water', .06, col='18A9F5', emit=.18)); st_ = wire([(0, 0, 0)] * 12, .07, mat('water', .06, col='18A9F5', emit=.18), r)
    ZS = [2.14 * i / 200 for i in range(201)]; VO = [0.0]
    for a_, b_ in zip(ZS, ZS[1:]): VO.append(VO[-1] + (rad(a_) ** 2 + rad(b_) ** 2) / 2 * (b_ - a_))
    def level(v): v *= VO[-1]; i = next((k for k in range(1, 201) if VO[k] >= v), 200); return ZS[i - 1] + (ZS[i] - ZS[i - 1]) * (v - VO[i - 1]) / (VO[i] - VO[i - 1])
    def move(t):
        k = max(0, min(1, (t - .13) / .72)) * (1 - part(t, .92, 1)); H = level(.13 + .87 * k); co = []
        for j in range(K):
            z = H * j / (K - 1); q = rad(z) * .985
            for i in range(A): a = 2 * pi * i / A; co += [q * cos(a), q * sin(a), z + (.012 * sin(3 * a + t * 40) if j == K - 1 else 0)]
        me.data.vertices.foreach_set('co', co + [0, 0, H]); me.data.update(); pt.location.z = .57 + H; f = part(t, .04, .14) * (1 - part(t, .84, .92)); c.rotation_euler = (0, radians(82) * f, 0); c.location = (-1.35 + .28 * f, -.1, 3.75 - .1 * f); w.scale = (1, 1, 1 - .5 * part(t, .1, .9) * f); top = Vector((-1.35 + .28 * f + .74, -.1, 3.75 - .22)); z1 = .57 + H; st_.hide_render = f < .98
        put(st_, [(top.x + (x0 + .02 - top.x) * (1 - (1 - i / 11) ** 2), -.1, top.z + (z1 - top.z) * (i / 11) ** 1.6) for i in range(12)])
    return r, move, ((2.6, -13.0, 4.7), (0, 0, 2.35), 60)


def relyef():
    r = empty('Room'); pad(r, 5.4, 4.0, LM, '3A1230'); n, m = 48, 36; Y = lambda j: -1.45 + 2.9 * j / m; f = lambda x, y: .42 * (-y / 1.45) * x * x; Z = 2.0; RAMP = [('2F62FF', 0), ('35D6F2', .3), ('C5F04A', .5), ('FFC42E', .7), ('FF5A47', 1)]
    V, C = [], []
    for j in range(m + 1):
        for i in range(n + 1): x = -1.85 + 3.7 * i / n; z = f(x, Y(j)); V.append((x, Y(j), Z + z)); C.append((z + 1.44) / 2.88)
    o = mesh_v('Sf', V, [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(m) for i in range(n)], 'FFFFFF', r, m='gloss', rough=.24, sm=80); at = o.data.color_attributes.active_color or o.data.color_attributes[0]
    def col(u):
        for (c0, a), (c1, b) in zip(RAMP, RAMP[1:]):
            if a <= u <= b: k = (u - a) / (b - a); p, q = srgb(c0), srgb(c1); return [p[i] + (q[i] - p[i]) * k for i in range(3)] + [1]
        return list(srgb(RAMP[-1][0]))
    if at.domain == 'POINT': [setattr(at.data[i], 'color', col(u)) for i, u in enumerate(C)]
    else: [setattr(at.data[l.index], 'color', col(C[l.vertex_index])) for l in o.data.loops]
    g = empty('Gate', (0, 0, Z), r); P, Q = rrect(4.5, 3.3, .22, 6), rrect(4.2, 3.0, .16, 6); frame(P, Q, -.08, .08, GL, g); line(off(Q, .01), -.085, .022, CY, g); c = wire([(0, 0, 0)] * 40, .06, glow('FFFFFF', 2.0), g)
    def move(t): y = -1.45 + 2.9 * smooth(t); g.location.y = y; put(c, [(x, -.02, f(x, y) + .03) for x in [-1.85 + 3.7 * i / 39 for i in range(40)]])
    return r, move, ((4.6, -12.2, 6.6), (0, 0, 1.75), 62)


def tort_til():
    r = empty('Room'); pad(r, 5.2, 2.8, SN); W, H = 2.05, 1.42; Cx = [(-1.15, 3.05), (1.15, 3.05), (1.15, 1.42), (-1.15, 1.42)]; G = []
    for k, (x, z) in enumerate(Cx): e = empty('Cd', (x, 0, z), r); P = rrect(W, H, .22, 6); face(P, -.08, .08, GL, e, ch=.03); G.append((e, line(off(P, -.03), 0, .03, ('FFC42E', '19C8D4', 'FF5A47', LM)[k], e)))
    a = G[0][0]; [rbox((w, .04, .13), (-.72 + w / 2, -.1, .34 - .29 * i), a, ('2F62FF', 'B9C7E8', 'B9C7E8')[i], .06, 3) for i, w in enumerate((1.44, 1.2, .85))]
    b = G[1][0]; [box_v((.02, .03, .92), (x, -.09, 0), b, 'B9C7E8', 0) for x in (-.36, .06, .48)]; box_v((1.62, .03, .02), (0, -.09, 0), b, 'B9C7E8', 0); [sign(s, .32, (x, -.1, z), c, b, .012, 'stix-italic.ttf' if s in 'xy' else 'stix.ttf', 'paint') for s, x, z, c in (('x', -.6, .24, 'E4304F'), ('y', -.6, -.24, '00868C'), ('1', -.15, .24, '0F1B46'), ('2', -.15, -.24, '0F1B46'), ('2', .27, .24, '0F1B46'), ('4', .27, -.24, '0F1B46'), ('3', .67, .24, '0F1B46'), ('6', .67, -.24, '0F1B46'))]
    c = G[2][0]; sign('y = 2x', .56, (0, -.1, -.02), '0F1B46', c, .014, 'stix-italic.ttf', 'paint'); d = G[3][0]; box_v((1.6, .03, .022), (0, -.09, -.38), d, '8FA0CC', 0); box_v((.022, .03, 1.1), (-.5, -.09, 0), d, '8FA0CC', 0); tube_v([(-.72, -.12, -.6), (.42, -.12, .52)], .045, d, 'E4304F', 10, 'gloss')
    b_ = orb(.19, 'FF5A47', r, lit=.7)
    def move(t):
        s = t * 4; i = int(s) % 4; u = s - int(s); A, B = Vector((Cx[i][0], -.62, Cx[i][1])), Vector((Cx[(i + 1) % 4][0], -.62, Cx[(i + 1) % 4][1])); k = part(u, .3, .9); p = A.lerp(B, k); p.y -= .5 * sin(pi * k); b_.location = p
        for j, (e, l) in enumerate(G): q = (1 - part(u, .35, .7)) if j == i else part(u, .6, .95) if j == (i + 1) % 4 else 0; e.location.y = -.34 * q; e.scale = (1 + .06 * q,) * 3
    return r, move, ((3.0, -12.8, 4.0), (0, 0, 2.2), 62)


# ------------------------------------------------------------------ make your own (wide windows into the evening)
HUE = ['4E7BFF', '5FD8FF', 'C5F04A', 'FFC42E', 'FF6B57']
def favvora():
    r, _ = fountain(); N = {o.name.split('.')[0]: o for o in descend(r)}; nz = N['Nozzle']; J = []; n = 17
    for i in range(n):
        x = (i - 8) * .92; k = ((i - 8) / 8) ** 2; q = k * 4; j = min(3, int(q)); u = q - j; a, b = [[int(h[p:p + 2], 16) for p in (0, 2, 4)] for h in (HUE[j], HUE[j + 1])]; c = ''.join('%02X' % round(p + (s - p) * u) for p, s in zip(a, b))
        for o in descend(nz):
            if o.type == 'MESH': d = o.copy(); bpy.context.collection.objects.link(d); d.parent = r; d.matrix_parent_inverse = Matrix.Identity(4); d.location = (x + o.location.x, o.location.y, o.location.z)
        w = [wire([(x, 0, .1), (x, 0, .2)], .085, glow(c, 2.4), r)] + [wire([(x, 0, .1)] * 7, .036, glow(c, 1.5), r) for _ in range(4)]; J.append((x, .5 + 3.3 * k, w))
    def move(t):
        for i, (x, h, w) in enumerate(J):
            a = part(t, .03 + .032 * i, .15 + .032 * i) * (1 - part(t, .9, .99)); H = max(.02, h * a * (1 + .03 * sin(2 * pi * (t * 4 + i * .13)))); put(w[0], [(x, 0, .12), (x, 0, .12 + H)])
            for k, o in enumerate(w[1:]): s = (-1, 1, -.55, .55)[k]; put(o, [(x + s * .3 * q, -.05, .12 + H + (.2 * q - .9 * q * q) * min(1, H)) for q in [j / 6 for j in range(7)]]); o.hide_render = H < .15
    return r, move, ((0, -26, 4.0), (0, 0, 2.45), 60)


def naqsh():
    r, _ = facade(); g = empty('Disc', (0, -.27, 3.5), r); R = 2.55; RG = []
    def petal(f, r0, r1, n, c, y, half=0.0, k=1.0):
        h = empty('Ring', (0, 0, 0), g); RG.append((r1, h))
        for i in range(n):
            a = 2 * pi * (i + half) / n; ca, sa = cos(a), sin(a); u = (r1 - r0) / 4; P = [(x, f(x) * u * k) for x in [4 * j / 18 for j in range(19)]]; Q = P + [(x, -v) for x, v in reversed(P[1:-1])]; V = [((r0 + x * u) * ca - v * sa, y, (r0 + x * u) * sa + v * ca) for x, v in Q]; mesh_v('Pt', V, [tuple(range(len(V)))], c, h, m='led', sm=0)
    q = lambda x: 1 - .25 * (x - 2) ** 2; b = lambda x: 1 - .5 * abs(x - 2)
    face([(R * cos(2 * pi * i / 72), R * sin(2 * pi * i / 72)) for i in range(72)], .0, .02, '0A1238', g)
    petal(q, .86 * R, .97 * R, 32, '19C8D4', -.004, k=1.5); petal(q, .42 * R, .84 * R, 16, '2F62FF', -.008); petal(q, .5 * R, .76 * R, 16, 'FFFFFF', -.012, k=.62); petal(b, .44 * R, .8 * R, 16, 'FF5A47', -.016, .5, .75); petal(q, .06 * R, .46 * R, 8, '19C8D4', -.02, k=1.2); petal(b, .05 * R, .37 * R, 8, 'FFC42E', -.024, .5, .75); petal(q, .14 * R, .38 * R, 8, 'FFFFFF', -.028, k=.7)
    def move(t):
        g.rotation_euler = (0, 2 * pi / 8 * part(t, .5, .86), 0)
        for q_, h in RG: a = .02 + .26 * q_ / R; k = part(t, a, a + .16) * (1 - part(t, .88 + .06 * (1 - q_ / R), .94 + .06 * (1 - q_ / R))); h.scale = (max(k, .0001), 1, max(k, .0001)); h.rotation_euler = (0, -.7 * (1 - part(t, a, a + .2)), 0)
    return r, move, ((0, -21, 2.2), (0, 0, 4.05), 38)


ROOMS = dict(mashina=mashina, vertikal=vertikal, koordinata=koordinata, harakat=harakat, konstruktor=konstruktor, nishon=nishon, soya=soya, asimptota=asimptota, osish=osish, idish=idish, relyef=relyef, **{'tort-til': tort_til}, favvora=favvora, naqsh=naqsh)


# ------------------------------------------------------------------ the studio: one bent sheet of colour, three soft lamps
def studio(kind, size, samples=20):
    c, hi = GROUP[kind]; sc = daylight(size, samples, strength=.0, energy=.0); w = sc.world.node_tree.nodes['Background']
    for l in list(w.inputs[0].links): sc.world.node_tree.links.remove(l)
    w.inputs[0].default_value = srgb(hi); w.inputs[1].default_value = .8
    P = [(-30, 0), (7, 0)] + [(7 + 5 * sin(a), 5 - 5 * cos(a)) for a in [pi / 2 * i / 12 for i in range(1, 13)]] + [(12, 40)]; o = mesh_v('Sheet', [(x, y, z) for y, z in P for x in (-60, 60)], [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(P) - 1)], c, None, sm=60); o.data.materials.clear(); o.data.materials.append(mat('sheet', .6, col=c, emit=.16))
    for loc, e, s, q in (((-5.5, -7, 9), 760, 5, 'FFFFFF'), ((8, -7, 5), 300, 5, 'FFFFFF'), ((1.5, 5.5, 8), 460, 4, 'FFFFFF')):
        l = bpy.data.lights.new('A', 'AREA'); l.energy = e; l.size = s; l.color = srgb(q)[:3]; a = link(bpy.data.objects.new('A', l)); a.location = loc; a.rotation_euler = (Vector((0, 0, 1)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    return sc


def frame_room(root, move, times, px=.05, lo=.05, hi=.06):
    """the lens and its shift are chosen so that everything the room shows fills the picture"""
    from bpy_extras.object_utils import world_to_camera_view as w2c
    sc = bpy.context.scene; cam = sc.camera; R = sc.render; asp = R.resolution_y / R.resolution_x; cam.data.shift_x = cam.data.shift_y = 0; X, Y = [], []
    for t in times:
        move(t); bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get()
        for o in descend(root):
            if o.type not in ('MESH', 'CURVE') or o.hide_render or max(abs(v) for v in o.matrix_world.to_scale()) < .02: continue
            e = o.evaluated_get(dg); M4 = e.matrix_world
            for q in (e.bound_box if o.type == 'MESH' else [p.co[:3] for p in o.data.splines[0].points] if o.data.splines else ()): p = w2c(sc, cam, M4 @ Vector(q)); X.append(p.x - .5); Y.append((p.y - .5) * asp)
    x0, x1, y0, y1 = min(X), max(X), min(Y), max(Y); s = min((1 - 2 * px) / (x1 - x0), asp * (1 - lo - hi) / (y1 - y0)); cam.data.lens *= s; cam.data.shift_x = (x0 + x1) / 2 * s; cam.data.shift_y = (y0 + y1) / 2 * s - asp * (lo - hi) / 2


if __name__ == '__main__':
    out, ids, mode = sys.argv[sys.argv.index('--') + 1:][:3]
    for i, name in enumerate(ids.split(',')):
        reset(); SEED[0] = 0; wide = WHO[name] == 'd'; NIGHT[0] = .5 if wide else 0; size = (1200, 464) if wide else (640, 512); root, move, cam = ROOMS[name]()
        if wide: daylight(size, 20, night=True, strength=.95)
        else: studio(WHO[name], size)
        camera(*cam); q = mode.split(':')
        if not wide: frame_room(root, move, SEEN.get(name, (0, .5, 1)))
        im = bpy.context.scene.render.image_settings
        if q[0] == 'still': move(float(q[1])); bpy.context.view_layer.update(); shot(os.path.join(out, 'room_%s.png' % name))
        elif q[0] == 'strip':                            # a few small frames to look at the movement
            n = int(q[1]); bpy.context.scene.render.resolution_percentage = 50; bpy.context.scene.eevee.taa_render_samples = 8
            for k in range(n): move((k + .5) / n if name not in PING else k / (n - 1)); bpy.context.view_layer.update(); shot(os.path.join(out, 'st_%s_%d.png' % (name, k)))
        else:
            n = int(q[1]); a, b = (int(q[2]), int(q[3])) if len(q) > 3 else (0, n); d = os.path.join(out, name); os.makedirs(d, exist_ok=True); im.file_format = 'JPEG'; im.quality = 94
            for k in range(a, b): move(k / (n - 1) if name in PING else k / n); bpy.context.view_layer.update(); bpy.context.scene.render.filepath = os.path.join(d, 'r%03d.jpg' % k); bpy.ops.render.render(write_still=True)
            print('ROOM', name, a, b, flush=True)
