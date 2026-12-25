"""Journeys between the cities: a train with an open deck, an electric car, a shuttle, an air taxi, cargo platforms and everything that stands along the road. One file, trip.glb
One unit is about 1.4 m, a vehicle looks to +X, the viewer is at -Y, the road is z = 0.
usage: blender -b --factory-startup --python nx_trip.py -- OUT export | look NAME[,NAME] [night]"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from nx_kit import *
from nx_cities import one_skin, APART
from nx_live import ring

GLASS = 'BFE4FF'


# ------------------------------------------------------------------ a body drawn by sections
def body(st, prof, c, parent, m='gloss', rough=.2, sm=45, name='Body', caps=(1, 1)):
    """st: (x, half width, bottom, top); prof: closed line of (y, z) from -1..1, 0..1, counter-clockwise seen from the front"""
    k = len(prof); V = [(x, y * w, z0 + z * (z1 - z0)) for x, w, z0, z1 in st for y, z in prof]; n = len(st)
    F = [(i * k + j, i * k + (j + 1) % k, (i + 1) * k + (j + 1) % k, (i + 1) * k + j) for i in range(n - 1) for j in range(k)]
    if caps[0]: F.append(tuple(range(k)))
    if caps[1]: F.append(tuple(range((n - 1) * k, n * k))[::-1])
    o = mesh_v(name, V, F, c, parent, m=m, rough=rough, sm=sm); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); bm.to_mesh(o.data); bm.free(); return o


def smooth(st, n=5):
    """a smooth row of sections through the given ones"""
    out = []
    for i in range(len(st) - 1):
        a, b, c, d = st[max(0, i - 1)], st[i], st[i + 1], st[min(len(st) - 1, i + 2)]
        for q in range(n): t = q / n; out.append(tuple(.5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t ** 3) for m in range(4)))
    return out + [st[-1]]


def at(st, x):
    for a, b in zip(st, st[1:]):
        if a[0] <= x <= b[0]: t = (x - a[0]) / ((b[0] - a[0]) or 1); return tuple(a[m] + (b[m] - a[m]) * t for m in range(4))
    return st[0] if x < st[0][0] else st[-1]


def patch(st, prof, xs, js, c, parent, m='trainwin', rough=.08, o=.012, both=True, name='Win', slant=0.0):
    """a piece of the surface a little above it: windows, stripes, doors. js: places on the profile, may be fractions; slant moves the upper edge along x"""
    k = len(prof); P = lambda j: (lambda a, b, t: (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))(prof[int(j) % k], prof[(int(j) + 1) % k], j - int(j)); cy = .0; n = len(js)
    for s in ((-1, 1) if both else (1,)):
        V = []
        for x in xs:
            for i, j in enumerate(js): xx = x + slant * i / max(1, n - 1); _, w, z0, z1 = at(st, xx); y, z = P(j); L_ = math.hypot(y, (z - .5) * 1.2) or 1; V.append((xx, s * (y * w + o * y / L_), z0 + z * (z1 - z0) + o * (z - .5) * 1.2 / L_))
        F = [(i * n + j, (i + 1) * n + j, (i + 1) * n + j + 1, i * n + j + 1) for i in range(len(xs) - 1) for j in range(n - 1)]; ob = mesh_v(name, V, [f if s > 0 else f[::-1] for f in F], c, parent, m=m, rough=rough, sm=60)
        bm = bmesh.new(); bm.from_mesh(ob.data); bm.normal_update(); q = sum((f.normal.y * (1 if f.calc_center_median().y > 0 else -1) + (f.normal.z * .6 if abs(f.calc_center_median().y) < .3 else 0)) for f in bm.faces)
        if q < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
        bm.to_mesh(ob.data); bm.free()


def wheel_arch(st, p, x, z, r, parent, s, below):
    """the dark opening over a wheel: it lies on the surface of the body"""
    def y_(px, pz): _, w, z0, z1 = at(st, px); q = min(1, abs(2 * (pz - z0) / (z1 - z0) - 1)); return w * max(.35, (1 - q ** p) ** (1 / p)) + .014 if pz > z0 else w * .9
    A = grid(-.42, pi + .42, 20); R = (0, .55, .8, 1.0); V = [(x + r * k * cos(a), s * (y_(x + r * k * cos(a), max(below, z + r * k * sin(a))) + .012), max(below, z + r * k * sin(a))) for k in R for a in A]; n = len(A); F = [(i * n + j, i * n + j + 1, (i + 1) * n + j + 1, (i + 1) * n + j)[::s] for i in range(len(R) - 1) for j in range(n - 1)]; mesh_v('Arch', V, F, 'ink', parent, sm=0)


def grid(a, b, n): return [a + (b - a) * i / n for i in range(n + 1)]


def wheelset(parent, x, y=.42, r=.2, c='graph'):
    for s in (-1, 1): paint(tube('Wh', [(x, s * y, r), (x, s * (y + .07), r)], r, V_('paint', .6), 18, parent), c); paint(tube('Wh', [(x, s * (y + .07), r), (x, s * (y + .085), r)], r * .55, V_('paint', .6), 14, parent), 'steel')
    paint(tube('Ax', [(x, -y, r), (x, y, r)], .035, V_('paint', .6), 7, parent), 'steel')


def bogie(parent, x):
    for d in (-.42, .42): wheelset(parent, x + d)
    for s in (-1, 1): box_v((1.25, .07, .13), (x, s * .54, .24), parent, 'graph', .02)
    box_v((.9, .8, .14), (x, 0, .33), parent, 'graph', .02)


# ------------------------------------------------------------------ the train
TP = [(-.74, 0), (-.93, .035), (-1, .12), (-1, .26), (-1, .42), (-.99, .56), (-.955, .7), (-.88, .82), (-.74, .915), (-.5, .975), (-.2, 1), (.2, 1), (.5, .975), (.74, .915), (.88, .82), (.955, .7), (.99, .56), (1, .42), (1, .26), (1, .12), (.93, .035), (.74, 0)][::-1]
W_, Z0, Z1 = .78, .36, 2.12


def under(e, L, a, b):
    for x in (a, b): bogie(e, x)
    box_v((b - a - 1.7, 1.2, .26), ((a + b) / 2, 0, .3), e, '3A4872', .04)


def nose(parent, name='Nose', loc=(0, 0, 0)):
    """the first carriage: a long smooth beak, a dark visor, a stripe of light"""
    e = empty(name, loc, parent); L = 7.4; f = []
    for i in range(27):
        x = -L / 2 + L * i / 26; t = max(0, (x + .1) / (L / 2 + .1)); f.append((x, W_ * (1 - .56 * t ** 2.5), Z0 - .1 * t ** 1.4, Z1 - (Z1 - .82) * t ** 1.95))
    x, w, a, b = f[-1]; f += [(x + .12, w * .86, a + .04, b - .09), (x + .2, w * .55, a + .12, b - .2)]
    body(f, TP, 'white2', e)
    patch(f, TP, grid(-L / 2, 3.72, 24), [1.4, 2.2, 3.0], 'azure', e, 'gloss', .2, .008, name='Str')                         # the lower stripe
    for a_, b_ in ((-3.35, -2.55), (-2.4, -1.6), (-1.45, -.65), (-.5, .3)): patch(f, TP, grid(a_, b_, 3), [3.75, 4.6, 5.4], 'ink', e)
    patch(f, TP, grid(1.02, 2.5, 8), [6.9, 8, 9, 10, 10.5], 'ink', e, 'gloss', .05, .012, name='Visor', slant=-.42)                                      # the visor
    patch(f, TP, grid(.45, .86, 2), [2.2, 3.4, 4.8, 5.8], 'DCE6F8', e, 'gloss', .2, .01, name='Door'); patch(f, TP, grid(.53, .78, 2), [4.2, 5.4], 'ink', e, o=.018)
    for s in (-1, 1):
        led([(x, s * (at(f, x)[1] + .014), at(f, x)[2] + .33 * (at(f, x)[3] - at(f, x)[2])) for x in grid(-L / 2, 3.3, 30)], .017, 'B7F04A', e, 5)
        led([(x, s * (at(f, x)[1] * .97 + .01), at(f, x)[2] + .5 * (at(f, x)[3] - at(f, x)[2])) for x in grid(3.2, 3.74, 6)], .034, 'F4FAFF', e, 6)
    box_v((.24, .5, .12), (3.72, 0, .34), e, 'graph', .03)
    box_v((1.7, .86, .13), (-1.7, 0, Z1 + .03), e, 'D7E0F1', .05); box_v((.7, .7, .1), (.0, 0, Z1 + .01), e, 'D7E0F1', .04)
    under(e, L, -2.35, 1.5); return e


def coach(parent, name='Coach', loc=(0, 0, 0)):
    e = empty(name, loc, parent); L = 6.6; f = [(x, W_, Z0, Z1) for x in grid(-L / 2, L / 2, 4)]; body(f, TP, 'white2', e); patch(f, TP, grid(-L / 2, L / 2, 4), [1.4, 2.2, 3.0], 'azure', e, 'gloss', .2, .008, name='Str')
    for k in range(5): a_ = -2.3 + .94 * k; patch(f, TP, grid(a_, a_ + .8, 2), [3.75, 4.6, 5.4], 'ink', e)
    for x in (-2.95, 2.75): patch(f, TP, grid(x - .2, x + .26, 2), [2.2, 3.4, 4.8, 5.8], 'DCE6F8', e, 'gloss', .2, .01, name='Door'); patch(f, TP, grid(x - .1, x + .16, 2), [4.2, 5.4], 'ink', e, o=.018)
    for s in (-1, 1): led([(-L / 2, s * (W_ + .014), Z0 + .33 * (Z1 - Z0)), (L / 2, s * (W_ + .014), Z0 + .33 * (Z1 - Z0))], .017, 'B7F04A', e, 5)
    for x in (-1.9, 1.7): box_v((1.7, .86, .13), (x, 0, Z1 + .03), e, 'D7E0F1', .05)
    tube_v([(-.5, 0, Z1), (.15, 0, Z1 + .42), (-.35, 0, Z1 + .74)], .025, e, 'graph', 6); tube_v([(-.35, -.42, Z1 + .75), (-.35, .42, Z1 + .75)], .025, e, 'graph', 6)
    box_v((.24, .6, 1.2), (-L / 2 - .08, 0, 1.1), e, '2B3658', .03); under(e, L, -2.1, 2.1); return e


def deck(parent, name='Deck', loc=(0, 0, 0)):
    """the open car for looking around: glass sides, a wooden floor, three thin arches of light"""
    e = empty(name, loc, parent); L = 6.6; f = [(x, W_, Z0, Z1) for x in grid(-L / 2, L / 2, 4)]; Q = [(y, z * 1.0) for y, z in TP if z <= .42]; H = Z0 + .42 * (Z1 - Z0)
    lo = [(-1, .42), (-1, .26), (-1, .12), (-.93, .035), (-.74, 0), (.74, 0), (.93, .035), (1, .12), (1, .26), (1, .42)]; body(f, lo, 'white2', e, name='Low', caps=(1, 1))
    for s in (-1, 1): mesh_v('Str', [(-L / 2, s * (W_ + .008), Z0 + .1 * (Z1 - Z0)), (L / 2, s * (W_ + .008), Z0 + .1 * (Z1 - Z0)), (L / 2, s * (W_ + .008), Z0 + .27 * (Z1 - Z0)), (-L / 2, s * (W_ + .008), Z0 + .27 * (Z1 - Z0))], [(0, 1, 2, 3)[::-s]], 'azure', e, m='gloss'); led([(-L / 2, s * (W_ + .014), Z0 + .33 * (Z1 - Z0)), (L / 2, s * (W_ + .014), Z0 + .33 * (Z1 - Z0))], .017, 'B7F04A', e, 5)
    for k in range(12): box_v((.52, 1.46, .03), (-L / 2 + .3 + .545 * k, 0, H + .01), e, 'D9A873' if k % 2 else 'CF9C66', .005)
    for s in (-1, 1):
        box_v((L - .1, .05, .06), (0, s * (W_ - .02), H + .05), e, 'white2', .015); tube_v([(-L / 2 + .06, s * (W_ - .02), H + .52), (L / 2 - .06, s * (W_ - .02), H + .52)], .026, e, 'white2', 8, m='gloss')
        for k in range(5): x0 = -L / 2 + .1 + 1.29 * k; mesh_v('Gls', [(x0, s * (W_ - .02), H + .08), (x0 + 1.22, s * (W_ - .02), H + .08), (x0 + 1.22, s * (W_ - .02), H + .5), (x0, s * (W_ - .02), H + .5)], [(0, 1, 2, 3)[::-s]], GLASS, e, m='glass', sm=0)
        for k in range(6): tube_v([(-L / 2 + .07 + 1.29 * k, s * (W_ - .02), H + .04), (-L / 2 + .07 + 1.29 * k, s * (W_ - .02), H + .52)], .02, e, 'white2', 6)
    for x in (-L / 2 + .07, .0, L / 2 - .07):
        A = [(x, -(W_ - .02), H + .3)] + [(x, -(W_ - .02) * cos(a) * (1 if a else 1), H + 1.15 + .62 * sin(a)) for a in grid(0, pi, 14)] + [(x, W_ - .02, H + .3)]; tube_v(A, .034, e, 'white2', 8, m='gloss'); led([(p[0], p[1] * .955, p[2] - .03) for p in A[1:-1]], .012, 'FFE9B0', e, 5)
    for x in (-2.45, 2.45):
        for s in (-1, 1): box_v((.9, .3, .09), (x, s * .5, H + .28), e, 'lime', .03, m='gloss'); box_v((.9, .06, .3), (x, s * .66, H + .42), e, 'lime', .025, m='gloss'); box_v((.7, .2, .2), (x, s * .5, H + .13), e, 'white2', .02)
    under(e, L, -2.1, 2.1); return e


# ------------------------------------------------------------------ road vehicles
def rrp(p=3.0, n=22): return [((1 if cos(a) >= 0 else -1) * abs(cos(a)) ** (2 / p), .5 + .5 * (1 if sin(a) >= 0 else -1) * abs(sin(a)) ** (2 / p)) for a in [2 * pi * (k + .5) / n for k in range(n)]]


def wheel1(parent, name, r=.36, w=.2, loc=(0, 0, 0)):
    """one wheel that turns around y; the browser puts four of them"""
    e = empty(name, loc, parent); lathe_v([(0, -w / 2), (r * .62, -w / 2), (r * .93, -w / 2 + .012), (r, -w * .3), (r, w * .3), (r * .93, w / 2 - .012), (r * .62, w / 2), (0, w / 2)], e, 'tyre', 26).rotation_euler = (pi / 2, 0, 0)
    for s in (-1, 1):
        lathe_v([(0, .012), (r * .3, .01), (r * .6, 0), (r * .64, -.01)], e, 'E8EEF9', 24, m='gloss', smooth=60).rotation_euler = (s * pi / 2, 0, 0); q = bpy.context.scene.collection.objects[-1]; q.location = (0, -s * w / 2, 0)
        for k in range(5): a = 2 * pi * k / 5; box_v((r * .34, .012, r * .13), (r * .36 * cos(a), -s * (w / 2 + .012), r * .36 * sin(a)), e, 'graph', .003, (0, -a, 0))
    ring(e, r * .66, .008, 0, 'B7F04A', 'led', 24, 4).rotation_euler = (pi / 2, 0, 0); bpy.context.scene.collection.objects[-1].location = (0, -w / 2 - .004, 0); return e


def ecar(parent, name='Ecar', loc=(0, 0, 0)):
    """an open electric car: a smooth pebble with a deck for the passenger"""
    e = empty(name, loc, parent); P = rrp(3.4)
    st = smooth([(-1.95, .3, .5, .72), (-1.9, .62, .4, .9), (-1.7, .78, .32, 1.0), (-1.05, .86, .28, 1.04), (-.1, .88, .27, 1.03), (.7, .87, .28, .99), (1.25, .82, .3, .88), (1.68, .7, .36, .74), (1.9, .5, .42, .64), (1.97, .24, .47, .58)], 5); body(st, P, 'coral', e, sm=70)
    lo = smooth([(-1.86, .5, .24, .5), (-1.6, .74, .2, .54), (0, .84, .18, .54), (1.4, .76, .2, .52), (1.86, .46, .26, .48)], 4); body(lo, P, 'graph', e, 'paint', .6, name='Skirt')
    T_ = [(x, y) for x, y in rrect(2.05, 1.26, .42, 7)]; T_ = [(x - .5, y) for x, y in T_]; slab(T_, .9, 1.058, 'ink', e, m='paint'); tube_v([(x, y, 1.07) for x, y in T_ + T_[:1]], .05, e, 'white2', 9, m='gloss'); slab(off(T_, -.1), 1.06, 1.066, 'D9A873', e)
    S = [(.42 - .16 * abs(sin(a)) ** 1.6 * 0 + .32 * cos(a), .8 * sin(a)) for a in grid(-1.36, 1.36, 14)]; V = [(x + .28, y * .98, .98) for x, y in S] + [(x + .02, y * .86, 1.58) for x, y in S]; n = len(S); mesh_v('Gls', V, [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)], GLASS, e, m='glass', sm=80); tube_v([(x + .02, y * .86, 1.585) for x, y in S], .026, e, 'white2', 7, m='gloss'); [tube_v([V[i], V[n + i]], .024, e, 'white2', 7, m='gloss') for i in (0, n - 1)]
    tube_v([(.32, .3, 1.05), (.16, .3, 1.3)], .022, e, 'white2', 7); q = ring(e, .15, .02, 0, 'graph', 'paint', 20, 6); q.location = (.15, .3, 1.31); q.rotation_euler = (0, -.95, 0)
    tube_v([(-1.42, -.62, 1.02), (-1.5, -.5, 1.6), (-1.5, .5, 1.6), (-1.42, .62, 1.02)], .042, e, 'white2', 9, m='gloss'); led([(-1.54, -.48, 1.6), (-1.54, .48, 1.6)], .02, 'FF5A4A', e, 5)
    F_ = [(at(st, x)[0], s * at(st, x)[1] * .93) for s, X_ in ((-1, grid(1.62, 1.93, 5)), (1, grid(1.93, 1.62, 5))) for x in X_]; led([(x + .02, y, .67) for x, y in F_], .028, 'F4FAFF', e, 6)
    B_ = [(x, s * at(st, x)[1] * .97) for s, X_ in ((-1, grid(-1.72, -1.92, 5)), (1, grid(-1.92, -1.72, 5))) for x in X_]; led([(x - .015, y, .78) for x, y in B_], .026, 'FF4038', e, 6)
    for s in (-1, 1):
        led([(x, s * (at(st, x)[1] + .006), .6) for x in grid(-1.2, .85, 12)], .014, 'FFFFFF', e, 5)
        for x in (-1.2, 1.16): wheel_arch(st, 3.4, x, .37, .46, e, s, .2)
        q = body(smooth([(.42, .02, 1.05, 1.1), (.5, .07, 1.0, 1.14), (.62, .06, 1.02, 1.12), (.68, .015, 1.05, 1.09)], 3), rrp(2.4, 12), 'coral', e, name='Mir'); q.location = (0, s * .93, .06)
    return e


def shuttle(parent, name='Shut', loc=(0, 0, 0)):
    """a small electric bus without a driver, passengers may stand on its roof"""
    e = empty(name, loc, parent); L, W = 4.7, 1.0; P = rrp(5, 28); st = smooth([(-L / 2, .6, .5, 1.6), (-L / 2 + .08, .86, .36, 1.8), (-L / 2 + .3, .97, .3, 1.88), (-1, W, .28, 1.9), (1, W, .28, 1.9), (L / 2 - .3, .97, .3, 1.88), (L / 2 - .08, .86, .36, 1.8), (L / 2, .6, .5, 1.6)], 3); body(st, P, 'white2', e, sm=60)
    patch(st, P, grid(-2.12, 2.12, 20), [27.42, 28, 28.5, 29.05], 'ink', e, o=.012); [box_v((.03, 1.36, .66), (s * (L / 2 - .015), 0, 1.24), e, 'ink', .012, m='trainwin') for s in (-1, 1)]
    for x in (-1.75, -.62, .62, 1.75):
        for s in (-1, 1): box_v((.07, .05, .8), (x, s * (W + .0), 1.27), e, 'white2', .012)
    for s in (-1, 1): box_v((1.1, .03, 1.34), (0, s * (W + .005), 1.0), e, 'E4EBF8', .01); box_v((.47, .035, 1.0), (-.26, s * (W + .012), 1.08), e, 'ink', .01, m='trainwin'); box_v((.47, .035, 1.0), (.26, s * (W + .012), 1.08), e, 'ink', .01, m='trainwin')
    edge([(x, y) for x, y in ell(L + .02, 2 * W + .02, 40, 5.2)], .78, e, '29D3E0', .02); slab(ell(L - .1, 2 * W - .12, 40, 5), 1.86, 1.96, 'DDE6F5', e, m='gloss'); R = ell(L - .34, 2 * W - .3, 40, 5); slab(R, 1.96, 1.985, 'D9A873', e); edge(ell(L - .2, 2 * W - .18, 40, 5), 1.985, e, 'FFE9B0', .015)
    B = ell(L - .22, 2 * W - .2, 40, 5); n = len(B); V = [(x, y, z) for z in (2.0, 2.42) for x, y in B]; mesh_v('Gls', V, [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], GLASS, e, m='glass', sm=60); tube_v([(x, y, 2.45) for x, y in B + B[:1]], .028, e, 'white2', 7, m='gloss'); [tube_v([(B[i][0], B[i][1], 1.98), (B[i][0], B[i][1], 2.44)], .02, e, 'white2', 6) for i in range(0, n, 4)]
    for s in (-1, 1):
        led([(s * (L / 2 + .0), -.52, .72), (s * (L / 2 + .0), .52, .72)], .035, 'F4FAFF' if s > 0 else 'FF4038', e, 6); led([(s * (L / 2 - .06), -.4, 1.72), (s * (L / 2 - .06), .4, 1.72)], .03, 'FFC42E' if s > 0 else 'FF4038', e, 5)
        for x in (-1.5, 1.5): wheel_arch(st, 5, x, .35, .44, e, s, .2)
    body(smooth([(-L / 2 + .1, .8, .2, .4), (0, .93, .18, .4), (L / 2 - .1, .8, .2, .4)], 3), P, 'graph', e, 'paint', .6, name='Skirt'); return e


def taxi(parent, name='Fly', loc=(0, 0, 0)):
    """an air taxi: an open cabin, four guarded rotors on thin arms"""
    e = empty(name, loc, parent); P = rrp(2.6, 24); st = smooth([(-1.95, .05, .8, .92), (-1.7, .2, .7, 1.02), (-1.1, .52, .5, 1.12), (-.3, .74, .36, 1.14), (.6, .76, .34, 1.08), (1.25, .58, .42, .96), (1.62, .32, .52, .82), (1.74, .1, .6, .72)], 5); body(st, P, 'white2', e, sm=80)
    patch(st, P, grid(-1.7, 1.55, 18), [20.4, 21.2, 22], 'azure', e, 'gloss', .2, .008, name='Str')
    T_ = [(x + .05, y) for x, y in ell(1.75, 1.06, 32, 2.6)]; slab(T_, .96, 1.15, 'ink', e, m='paint'); tube_v([(x, y, 1.15) for x, y in T_ + T_[:1]], .045, e, 'azure', 8, m='gloss'); slab(off(T_, -.08), 1.15, 1.158, 'D9A873', e)
    S = [(.6 + .42 * cos(a), .56 * sin(a)) for a in grid(-1.45, 1.45, 14)]; n = len(S); V = [(x, y, 1.12) for x, y in S] + [(x - .3, y * .8, 1.62) for x, y in S]; mesh_v('Gls', V, [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)], GLASS, e, m='glass', sm=80); tube_v([V[n + i] for i in range(n)], .022, e, 'white2', 7, m='gloss')
    for sx in (-1, 1):
        for s in (-1, 1): c = (sx * 1.32 - .1, s * 1.72, 1.42); tube_v([(sx * .55, s * .5, .92), (sx * 1.0 - .05, s * 1.1, 1.12), (c[0], c[1], c[2] - .1)], [.09, .07, .05], e, 'white2', 9, m='gloss'); lathe_v([(.78, -.1), (.83, -.07), (.83, .07), (.78, .1), (.74, .06), (.74, -.06), (.78, -.1)], e, 'white2', 34, c, m='gloss', smooth=50); ring(e, .84, .016, c[2] - .02, '8CF0FF' if sx > 0 else 'FF7A66', 'led', 34, 5, c[0], c[1]); lathe_v([(0, -.14), (.09, -.12), (.1, .03), (.05, .09), (0, .1)], e, 'graph', 12, c); [tube_v([(c[0], c[1], c[2] - .06), (c[0] + .76 * cos(a), c[1] + .76 * sin(a), c[2] - .06)], .016, e, 'white2', 5) for a in (.5, .5 + 2 * pi / 3, .5 + 4 * pi / 3)]
    mesh_v('Fin', [(-1.35, .02, 1.05), (-1.95, .02, .9), (-2.2, .012, 1.62), (-1.95, .012, 1.66), (-1.35, -.02, 1.05), (-1.95, -.02, .9), (-2.2, -.012, 1.62), (-1.95, -.012, 1.66)], [(0, 1, 2, 3), (7, 6, 5, 4), (0, 3, 7, 4), (3, 2, 6, 7), (1, 5, 6, 2)], 'azure', e, m='gloss', sm=20)
    for s in (-1, 1): tube_v([(-.95, s * .55, .07), (.85, s * .55, .07), (1.0, s * .55, .13)], .035, e, 'graph', 7); [tube_v([(x, s * .38, .48), (x, s * .55, .07)], .028, e, 'graph', 6) for x in (-.6, .55)]
    led([(1.71, -.12, .68), (1.76, 0, .68), (1.71, .12, .68)], .03, 'F4FAFF', e, 5); return e


def blades(parent, name='Rot', loc=(0, 0, 0)):
    e = empty(name, loc, parent); lathe_v([(.05, -.02), (.05, .04), (0, .06)], e, 'graph', 10)
    for k in range(3): a = 2 * pi * k / 3; q = mesh_v('Bl', [(.05, -.045, .0), (.4, -.07, .012), (.7, -.03, .0), (.7, .03, .02), (.4, .06, .035), (.05, .045, .025)], [(0, 1, 2, 3, 4, 5)], '3D8BEA', e, sm=0); q.rotation_euler = (0, 0, a); q.modifiers.new('s', 'SOLIDIFY').thickness = .014
    return e


# ------------------------------------------------------------------ cargo
def flat(parent, name='Flat', loc=(0, 0, 0)):
    e = empty(name, loc, parent); L = 6.6; box_v((L, 1.6, .2), (0, 0, .72), e, 'azure', .03, m='gloss'); box_v((L - .2, 1.5, .03), (0, 0, .835), e, '3A4872', .005); [box_v((.09, .05, .34), (x, s * .79, .9), e, 'white2', .012) for x in grid(-3.05, 3.05, 6) for s in (-1, 1)]
    for s in (-1, 1): led([(-L / 2 + .05, s * .81, .68), (L / 2 - .05, s * .81, .68)], .016, 'B7F04A', e, 5)
    for x in (-2.1, 2.1): bogie(e, x)
    box_v((.5, .16, .12), (-L / 2 - .15, 0, .5), e, 'graph', .02); return e


def cube(parent, name='Cube', loc=(0, 0, 0), a=1.0):
    """a container with sides of one unit: light, it is tinted in the browser"""
    e = empty(name, loc, parent); h = a / 2; box_v((a * .97, a * .97, a * .97), (0, 0, h), e, 'white2', .045, m='gloss')
    for s in (-1, 1): [box_v((.055, .012, a * .74), (x * a, s * a * .487, h), e, 'D3DDF0', .004) for x in (-.27, -.09, .09, .27)]; [box_v((.012, .055, a * .74), (s * a * .487, x * a, h), e, 'D3DDF0', .004) for x in (-.27, -.09, .09, .27)]
    return e


def wire(parent, name='Wire', loc=(0, 0, 0)):
    """the edges of a cube with sides of one unit: a promise of what will stand here"""
    e = empty(name, loc, parent); C = [(x, y, z) for x in (-.5, .5) for y in (-.5, .5) for z in (0, 1)]
    for i in range(8):
        for j in range(i + 1, 8):
            if sum(abs(C[i][m] - C[j][m]) > .01 for m in range(3)) == 1: led([C[i], C[j]], .012, 'FFFFFF', e, 4)
    return e


# ------------------------------------------------------------------ the way: pieces of 8 units
def way_road(parent, name='Rod', loc=(0, 0, 0)):
    e = empty(name, loc, parent); box_v((8, 4.5, .12), (0, 0, -.07), e, '56628A', 0); mesh_v('As', [(-4, -1.95, 0), (4, -1.95, 0), (4, 1.95, 0), (-4, 1.95, 0)], [(0, 1, 2, 3)], 'asphalt', e, sm=0)
    for s in (-1, 1): mesh_v('Ln', [(-4, s * 1.72 - .045, .008), (4, s * 1.72 - .045, .008), (4, s * 1.72 + .045, .008), (-4, s * 1.72 + .045, .008)], [(0, 1, 2, 3)], 'white2', e, sm=0); box_v((8, .22, .16), (0, s * 2.12, 0), e, 'walk', .02)
    for x in (-3, -1, 1, 3): mesh_v('Ln', [(x - .5, -.045, .008), (x + .5, -.045, .008), (x + .5, .045, .008), (x - .5, .045, .008)], [(0, 1, 2, 3)], 'white2', e, sm=0)
    return e


def way_rail(parent, name='Rai', loc=(0, 0, 0), sleepers=True):
    e = empty(name, loc, parent); mesh_v('Bed', [(-4, -1.7, -.3), (4, -1.7, -.3), (4, -1.15, -.1), (-4, -1.15, -.1), (4, 1.15, -.1), (-4, 1.15, -.1), (4, 1.7, -.3), (-4, 1.7, -.3)], [(0, 1, 2, 3), (3, 2, 4, 5), (5, 4, 6, 7)], 'C3CADA', e, sm=0)
    for k in range(16): box_v((.17, 1.6, .08), (-3.75 + .5 * k, 0, -.08), e, 'E7ECF6', 0)
    for s in (-1, 1): box_v((8, .06, .1), (0, s * .45, -.0), e, 'rail', 0); box_v((8, .03, .02), (0, s * .45, .05), e, 'F2F6FF', 0, m='gloss')
    return e


def way_via(parent, name='Via', loc=(0, 0, 0), h=5.0):
    """a slender viaduct with a pier in the middle of every piece"""
    e = empty(name, loc, parent); S = [(-1.55, .12), (-1.6, -.16), (-1.3, -.24), (-.62, -.62), (.62, -.62), (1.3, -.24), (1.6, -.16), (1.55, .12), (1.44, .12), (1.44, -.1), (-1.44, -.1), (-1.44, .12)]; n = len(S); mesh_v('Box', [(x, y, z) for x in (-4, 4) for y, z in S], [(j, (j + 1) % n, n + (j + 1) % n, n + j)[::-1] for j in range(n)], 'white2', e, sm=0)
    for s in (-1, 1): led([(-4, s * 1.605, -.02), (4, s * 1.605, -.02)], .02, '8CF0FF', e, 4); box_v((8, .06, .1), (0, s * .45, -.0), e, 'rail', 0); box_v((8, .03, .02), (0, s * .45, .05), e, 'F2F6FF', 0, m='gloss')
    [box_v((.17, 1.6, .07), (-3.75 + .5 * k, 0, -.075), e, 'D5DCEA', 0) for k in range(16)]; V, F = [], []; N = 12
    for z, a, b in ((-.6, 1.35, .62), (-.95, .95, .5), (-1.7, .52, .42), (-h, .46, .4)): V += [(b * .7 * cos(2 * pi * k / N) * 1.0, a * sin(2 * pi * k / N) * .8, z) for k in range(N)]
    mesh_v('Pier', V, [(j * N + i, (j + 1) * N + i, (j + 1) * N + (i + 1) % N, j * N + (i + 1) % N) for j in range(3) for i in range(N)], 'E7ECF6', e, sm=60); return e


def way_bridge(parent, name='Brg', loc=(0, 0, 0), h=7.0):
    """a road bridge over water: thin deck, light rails, one pier"""
    e = empty(name, loc, parent); S = [(-2.35, .16), (-2.42, -.14), (-1.4, -.5), (1.4, -.5), (2.42, -.14), (2.35, .16), (2.2, .16), (2.2, 0), (-2.2, 0), (-2.2, .16)]; n = len(S); mesh_v('Box', [(x, y, z) for x in (-4, 4) for y, z in S], [(j, (j + 1) % n, n + (j + 1) % n, n + j)[::-1] for j in range(n)], 'white2', e, sm=0); mesh_v('As', [(-4, -2.1, .012), (4, -2.1, .012), (4, 2.1, .012), (-4, 2.1, .012)], [(0, 1, 2, 3)], 'asphalt', e, sm=0)
    for s in (-1, 1):
        led([(-4, s * 2.43, -.04), (4, s * 2.43, -.04)], .025, 'FFD98A', e, 4); tube_v([(-4, s * 2.27, .78), (4, s * 2.27, .78)], .035, e, 'white2', 6, m='gloss'); [tube_v([(x, s * 2.27, .14), (x, s * 2.27, .78)], .022, e, 'white2', 5) for x in grid(-3.6, 3.6, 6)]; mesh_v('Ln', [(-4, s * 1.8 - .04, .02), (4, s * 1.8 - .04, .02), (4, s * 1.8 + .04, .02), (-4, s * 1.8 + .04, .02)], [(0, 1, 2, 3)], 'white2', e, sm=0)
    [mesh_v('Ln', [(x - .5, -.045, .02), (x + .5, -.045, .02), (x + .5, .045, .02), (x - .5, .045, .02)], [(0, 1, 2, 3)], 'white2', e, sm=0) for x in (-3, -1, 1, 3)]
    for s in (-1, 1): tube_v([(0, s * 1.5, -.35), (0, s * .75, -h)], [.2, .3], e, 'E7ECF6', 12)
    return e


# ------------------------------------------------------------------ signs of the axis
def post(parent, name='Pst', loc=(0, 0, 0)):
    """a post at a tick of the axis"""
    e = empty(name, loc, parent); lathe_v([(.2, 0), (.2, .05), (.07, .09), (.055, .5), (.055, 1.0)], e, 'white2', 14, m='gloss'); lathe_v([(.0, 1.0), (.12, 1.02), (.16, 1.12), (.12, 1.22), (0, 1.25)], e, 'graph', 16); ring(e, .165, .022, 1.12, 'C5F04A', n=20, k=5); return e


def goal(parent, name='Rng', loc=(0, 0, 0), R=1.75):
    """the ring that Igrek flies through: it looks along x"""
    e = empty(name, loc, parent); q = empty('r', (0, 0, 0), e); q.rotation_euler = (0, pi / 2, 0); ring(q, R, .11, 0, 'white2', 'gloss', 44, 10); ring(q, R - .13, .032, .03, 'FFFFFF', n=44, k=5); ring(q, R - .13, .032, -.03, 'FFFFFF', n=44, k=5)
    for k in range(4): a = pi / 4 + k * pi / 2; box_v((.2, .34, .34), (0, (R + .1) * cos(a), (R + .1) * sin(a)), e, 'graph', .05, (a, 0, 0)); ball_v(.055, (.12, (R + .1) * cos(a), (R + .1) * sin(a)), e, 'C5F04A', m='led', sub=1)
    return e


def gate(parent, name='Gat', loc=(0, 0, 0)):
    """the entrance of a city: a thin arch of light over the road"""
    e = empty(name, loc, parent); A = [(0, 4.4 * cos(a), 6.2 * abs(sin(a)) ** .8) for a in grid(0, pi, 26)]; tube_v(A, .17, e, 'white2', 10, m='gloss'); led([(-.17, y * .975, z * .985) for _, y, z in A], .05, 'C5F04A', e, 6); [box_v((.9, .9, .3), (0, s * 4.4, .1), e, 'concrete', .06) for s in (-1, 1)]; return e


# ------------------------------------------------------------------ buildings of the way
def station(parent, name='Stn', loc=(0, 0, 0)):
    """a platform under a wave of white steel"""
    e = empty(name, loc, parent); L = 18; box_v((L, 3.4, .5), (0, 0, .25), e, 'E7ECF6', .04); box_v((L, .22, .02), (0, -1.5, .505), e, 'sun', 0); V = []; n = 26
    for i in range(n + 1): x = -L / 2 - .6 + (L + 1.2) * i / n; z = 3.6 + .42 * sin(x * .7); V += [(x, -2.1, z - .22), (x, -.6, z + .1), (x, .8, z + .2), (x, 2.0, z)]
    o = mesh_v('Wave', V, [(i * 4 + j, (i + 1) * 4 + j, (i + 1) * 4 + j + 1, i * 4 + j + 1) for i in range(n) for j in range(3)], 'white2', e, m='gloss', sm=70); o.modifiers.new('s', 'SOLIDIFY').thickness = .09; led([(V[i * 4][0], -2.12, V[i * 4][2] - .06) for i in range(n + 1)], .03, 'FFE1A0', e, 5)
    for x in grid(-7.5, 7.5, 5): z = 3.55 + .42 * sin(x * .7); tube_v([(x, .9, .5), (x, .7, 2.1), (x, -.4, z)], [.13, .11, .06], e, 'white2', 9, m='gloss'); tube_v([(x, .75, 1.9), (x, 1.5, z - .02)], .06, e, 'white2', 7, m='gloss')
    for x in (-5.4, 0, 5.4): box_v((1.6, .42, .08), (x, .7, .92), e, 'lime', .03, m='gloss'); box_v((1.2, .2, .4), (x, .7, .7), e, 'white2', .02)
    for x in (-2.7, 2.7): box_v((1.9, .1, .62), (x, -.2, 2.75), e, 'ink', .02, m='gloss'); led([(x - .75, -.26, 2.84), (x + .3, -.26, 2.84)], .022, 'FFC42E', e, 4); led([(x - .75, -.26, 2.66), (x + .7, -.26, 2.66)], .022, 'BFE4FF', e, 4)
    return e


def stop(parent, name='Stp', loc=(0, 0, 0)):
    """a bus stop: a curved roof on a glass wall"""
    e = empty(name, loc, parent); L = 5.2; box_v((L, 1.9, .16), (0, 0, .08), e, 'E7ECF6', .04); V = []; n = 10
    for i in range(n + 1): a = -.2 + 1.75 * i / n; V += [(x, .95 - 1.55 * sin(a) * .98, 1.35 + 1.15 * (1 - cos(a)) * -1 + 1.15) for x in (-L / 2, L / 2)]
    V = [(x, .85 - 2.0 * t, 2.3 + .55 * sin(pi * (t * .8 + .12))) for t in grid(0, 1, n) for x in (-L / 2, L / 2)]; o = mesh_v('Rf', V, [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(n)], 'white2', e, m='gloss', sm=70); o.modifiers.new('s', 'SOLIDIFY').thickness = .08; led([(-L / 2, -1.17, 2.52), (L / 2, -1.17, 2.52)], .03, 'C5F04A', e, 5)
    for x in (-L / 2 + .2, L / 2 - .2): tube_v([(x, .8, .1), (x, .8, 2.4)], .06, e, 'white2', 8, m='gloss'); tube_v([(x, .8, 1.7), (x, -.6, 2.72)], .045, e, 'white2', 7, m='gloss')
    mesh_v('Gls', [(-L / 2 + .2, .8, .3), (L / 2 - .2, .8, .3), (L / 2 - .2, .8, 2.1), (-L / 2 + .2, .8, 2.1)], [(0, 1, 2, 3)], GLASS, e, m='glass', sm=0); box_v((2.6, .45, .1), (-.5, .4, .62), e, 'coral', .03, m='gloss'); [box_v((.1, .35, .5), (x, .4, .35), e, 'white2', .02) for x in (-1.5, .5)]; box_v((.1, .9, 1.5), (L / 2 - .1, .2, 1.1), e, 'ink', .03, m='gloss'); [led([(L / 2 - .17, -.15, z), (L / 2 - .17, .5, z)], .018, c, e, 4) for z, c in ((1.55, 'FFC42E'), (1.3, 'BFE4FF'), (1.05, 'BFE4FF'))]
    return e


def arch_bridge(parent, name='Arc', loc=(0, 0, 0), span=52.0, h=14.4):
    """two ribs that follow the parabola exactly: x from 0 to span, the height over the rails is 4h x (span - x) / span²"""
    e = empty(name, loc, parent); f = lambda x: 4 * h * x * (span - x) / span ** 2; n = 40
    for s in (-1, 1): y = s * 2.9; tube_v([(x, y, f(x)) for x in grid(0, span, n)], .3, e, 'white2', 9, m='gloss'); led([(x, y * 1.02 + s * .28, f(x)) for x in grid(0, span, n)], .06, 'FFD98A', e, 5); [tube_v([(x, y, -.2), (x, y, f(x))], .035, e, 'E7ECF6', 5) for x in grid(3.25, span - 3.25, 14)]; box_v((span + 4, .34, .5), (span / 2, y, -.3), e, 'white2', .05); [box_v((2.2, 1.7, 5.6), (x, y, -3.0), e, 'E7ECF6', .15) for x in (-.2, span + .2)]
    for x in grid(9.75, span - 9.75, 5): tube_v([(x, -2.9, f(x)), (x, 2.9, f(x))], .1, e, 'white2', 7, m='gloss')
    return e


def stack(parent, name='Stk', loc=(0, 0, 0)):
    """containers of a terminal"""
    e = empty(name, loc, parent); rng = random.Random(4)
    for x in range(3):
        for z in range((3, 2, 3)[x]): c = ('2F6BFF', 'FF6B57', 'FFC42E', '11B8AC', 'FAFCFF')[(x * 2 + z) % 5]; box_v((3.3, 1.5, 1.42), (x * 3.5 - 3.5 + rng.uniform(-.06, .06), 0, .72 + z * 1.46), e, c, .03, m='gloss'); [box_v((.1, .03, 1.1), (x * 3.5 - 3.5 - 1.4 + .35 * k, -.76, .72 + z * 1.46), e, c, .0) for k in range(9)]
    return e


def gantry(parent, name='Gan', loc=(0, 0, 0)):
    e = empty(name, loc, parent)
    for s in (-1, 1): [tube_v([(x, s * 5, 0), (x * .7, s * 4.4, 8.6)], .16, e, 'sun', 7, m='gloss') for x in (-1.5, 1.5)]; box_v((3.6, .5, .5), (0, s * 5, .3), e, 'graph', .06); tube_v([(-1.28, s * 4.86, 3), (1.28, s * 4.86, 3)], .1, e, 'sun', 6, m='gloss')
    [box_v((.4, 11.6, .55), (x, 0, 8.8), e, 'sun', .05, m='gloss') for x in (-1.05, 1.05)]; box_v((2.7, 1.5, .8), (0, 1.2, 9.3), e, 'white2', .1, m='gloss'); [tube_v([(x, 1.2, 8.8), (x, 1.2, 5.8)], .02, e, 'graph', 4) for x in (-.5, .5)]; box_v((1.5, .7, .18), (0, 1.2, 5.75), e, 'graph', .03); led([(-1.27, -5.7, 8.8), (-1.27, 5.7, 8.8)], .04, 'FFE1A0', e, 4); return e


def meteo(parent, name='Met', loc=(0, 0, 0)):
    """a weather station: a mast, a white louvred box, a small panel"""
    e = empty(name, loc, parent); tube_v([(0, 0, 0), (0, 0, 4.4)], [.07, .045], e, 'white2', 8, m='gloss'); [lathe_v([(.26, 1.35 + .16 * k), (.3, 1.3 + .16 * k), (.16, 1.46 + .16 * k)], e, 'white2', 18) for k in range(5)]; lathe_v([(.24, 2.12), (.16, 2.24), (0, 2.3)], e, 'white2', 18); tube_v([(-.6, 0, 4.3), (.6, 0, 4.3)], .03, e, 'white2', 6)
    for k in range(3): a = 2 * pi * k / 3; tube_v([(.6, 0, 4.42), (.6 + .24 * cos(a), .24 * sin(a), 4.42)], .012, e, 'graph', 4); ball_v(.07, (.6 + .24 * cos(a), .24 * sin(a), 4.42), e, 'coral', sub=2)
    mesh_v('Vane', [(-.9, 0, 4.42), (-.35, 0, 4.42), (-.35, 0, 4.48), (-.9, 0, 4.66)], [(0, 1, 2, 3)], 'coral', e, sm=0).modifiers.new('s', 'SOLIDIFY').thickness = .03; p = panel(e, .0, -.1, 38, .9, .6, 3.0); box_v((.34, .24, .42), (0, .16, .9), e, 'E4EBF8', .03); ball_v(.07, (0, 0, 4.45), e, 'FF6B57', m='led'); [tube_v([(0, 0, 3.0), (1.3 * cos(a), 1.3 * sin(a), 0)], .012, e, 'graph', 3) for a in (.5, .5 + 2 * pi / 3, .5 + 4 * pi / 3)]; return e


def big(parent, name, s, make, loc=(0, 0, 0)):
    """a thing of the city kit in the size of the journey"""
    e = empty(name, loc, parent); q = empty(name + '_', (0, 0, 0), e); q.scale = (s,) * 3; make(q); return e


def dune(parent, name='Dun', loc=(0, 0, 0)):
    e = empty(name, loc, parent); nx, ny = 26, 12; V, C = [], []; A, B = lin('F1D9A6'), lin('CFA467')
    for j in range(ny + 1):
        for i in range(nx + 1): u, v = i / nx * 2 - 1, j / ny * 2 - 1; r = max(0, 1 - u * u) * max(0, 1 - v * v); ridge = .5 + .5 * math.tanh((v + .15 * sin(u * 4)) * -7); z = r ** 1.2 * (1.5 + .35 * sin(u * 3 + 1)) * (.55 + .45 * ridge); V.append((u * 9, v * 5, z - .03)); C.append(tuple(A[m] * (1 - ridge * .75) + B[m] * ridge * .75 for m in range(3)) + (1,))
    o = mesh_v('Dn', V, [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(ny) for i in range(nx)], 'sandl', e, sm=80); a = o.data.color_attributes['Col']; [setattr(a.data[i], 'color', c) for i, c in enumerate(C)]; return e


def river(parent, name='Riv', loc=(0, 0, 0), w=46, l=150):
    e = empty(name, loc, parent); n = 20; L_ = [(-w / 2 + 2.2 * sin(t * 9), -l / 2 + l * t) for t in grid(0, 1, n)]; R_ = [(w / 2 + 2.2 * sin(t * 8 + 1), -l / 2 + l * t) for t in grid(0, 1, n)]; me = bpy.data.meshes.new('Water'); V = [(x, y, 0) for p in zip(L_, R_) for x, y in p]; m = water(e, [(0, 0), (1, 0), (1, 1)], 0, 'tmp').data.materials[0]; bpy.data.objects.remove(bpy.context.scene.collection.objects[-1]); me.from_pydata(V, [], [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(n)]); me.uv_layers.new(name='UV'); o = bpy.data.objects.new('Water', me); me.materials.append(m); link(o, e)
    for P, s in ((L_, -1), (R_, 1)): V = []; [V.extend([(x + s * .0, y, .03), (x + s * 1.5, y, .3), (x + s * 5, y, .34), (x + s * 9, y, -.1)]) for x, y in P]; mesh_v('Shore', V, [(i * 4 + j, i * 4 + j + 1, (i + 1) * 4 + j + 1, (i + 1) * 4 + j)[::s] for i in range(n) for j in range(3)], 'E9D3A2', e, sm=80)
    return e


def build():
    r = empty('Trip'); X = [0]
    def put(f, *a, w=12, **k): f(r, *a, loc=(X[0], 0, 0), **k); X[0] += w
    put(nose); put(coach); put(deck); put(ecar); put(wheel1, 'EcaW', w=6); put(shuttle); put(wheel1, 'ShuW', .34, .2, w=6); put(taxi); put(blades, w=6); put(flat); put(cube, w=6); put(wire, w=6)
    put(way_road); put(way_rail); put(way_via); put(way_bridge); put(post, w=6); put(goal, w=8); put(gate, w=14); put(station, w=24); put(stop, w=10); put(arch_bridge, w=70); put(stack, w=16); put(gantry); put(meteo); put(dune, w=24); put(river, w=70)
    B = [('Pop', 3.6, lambda q: tree(0, 0, 1, 'tall', q, 1)), ('Tre', 3.0, lambda q: tree(0, 0, 1, 'ball', q, 2)), ('You', 3.0, lambda q: tree(0, 0, 1, 'young', q, 3)), ('Shr', 3.4, lambda q: shrubs([(-.4, 0), (.4, 0)], 6, q, 4)), ('Sax', 2.7, lambda q: saxaul2(0, 0, 1, q, 5)), ('Pan', 2.5, lambda q: panel_row(q, 'PanT', 0, 0, 5, .42, .52, .8, 32)), ('Tur', 4.4, lambda q: turbine(q, 0, 0, 1.0, 2.1, 'TurT')), ('Pyl', 3.6, lambda q: pylon(q, 0, 0, 2.3)), ('Grn', 3.8, lambda q: greenhouse(q, 0, 0)), ('Lmp', 4.6, lambda q: lamp2(0, 0, q)),
         ('HomA', 3.6, lambda q: house(q, 0, 0, .95, .55, .62, 0, 'white2', 'coral')), ('HomB', 3.6, lambda q: house(q, 0, 0, .8, .55, .95, 0, 'F6E7CF', 'azure')), ('TwA', 3.6, lambda q: tower_slab(q, 0, 0, 1.0, .5, 3.2, 0, 'sky')), ('TwB', 3.6, lambda q: tower_round(q, 0, 0, .42, 3.8)), ('TwC', 3.6, lambda q: tower_twist(q, 0, 0, 4.4, .7)), ('Shp', 4.4, lambda q: trawler(q, 'ShpT', (0, 0, 0), 0, 1.0, tilt=(5, -2))), ('Yur', 4.2, lambda q: yurt2(q, 0, 0)), ('Sto', 3.8, lambda q: store(q, 0, 0)), ('Chg', 4.2, lambda q: charger(q, 0, 0))]
    for k, s, f in B: big(r, k, s, f, (X[0], 0, 0)); X[0] += 14
    mount(empty('Mnt', (0, 300, 0), r), 0, 9, 330, 3, n=150, d=26, at=.62, name='Ridge')
    return r, [c.name for c in r.children]


def rotor_apart(root):
    """the rotor of the turbine becomes a thing of its own"""
    q = next(o for o in descend(root) if o.name.split('.')[0] == 'TurTR'); mw = q.matrix_world.copy(); T = next(o for o in root.children if o.name == 'Tur'); q.parent = root; q.matrix_world = mw; q.name = 'TurR'; print('ROTOR AT', [round(v, 3) for v in (mw.translation - T.matrix_world.translation)])


if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:]; reset(); root, keep = build(); bpy.context.view_layer.update()
    if a[1] == 'look':
        gl = V_('glass', .05); gl.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = .3; N = a[2].split(','); T = [c for c in root.children if c.name in N]
        for c in list(root.children):
            if c not in T: [bpy.data.objects.remove(o) for o in list(descend(c))]
        x = 0
        for c in sorted(T, key=lambda c: N.index(c.name)): bb = [c.matrix_world @ Vector(v) for o in descend(c) if o.type == 'MESH' for v in o.bound_box]; lo, hi = min(p.x for p in bb), max(p.x for p in bb); c.location.x += x - lo; x += hi - lo + .6
        x -= .6; H = max((o.matrix_world @ Vector(v)).z for c in T for o in descend(c) if o.type == 'MESH' for v in o.bound_box); plaza(root, 40); night = 'night' in a; daylight((1500, 760), 20, night=night); d = max(x * .6, H * 1.7, 2.2); camera((x / 2 + d * .52, -d * 1.18, H * .55 + d * .42), (x / 2, 0, H * .42), 36); shot(os.path.join(a[0], f'look_trip_{N[0]}.png')); sys.exit()
    rotor_apart(root); keep = [c.name for c in root.children]; bpy.context.view_layer.update()
    for o in list(descend(root)):
        for md in list(o.modifiers): bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier=md.name)
    AP = APART + ('glass',); fewer_materials(root, AP); one_skin(root); bpy.context.view_layer.update()
    for k in root.children:
        for o in descend(k):
            if o.type == 'MESH':
                if o.data.users > 1: o.data = o.data.copy()
                pop_attr(o.data, (0, 0, 0, 0))
    merge_static(root, keep); orient(root, keep, cut=False)
    for k in root.children: print('T', k.name, sum(len(p.vertices) - 2 for o in descend(k) if o.type == 'MESH' for p in o.data.polygons), end='; ')
    print('\nTRIS', tris(root)); export(root, os.path.join(a[0], 'trip.glb'), colours='ACTIVE')
