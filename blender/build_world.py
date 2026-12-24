"""3D map of the route: relief of Uzbekistan with nine small sights and a flying carpet.
usage: blender -b --factory-startup --python build_world.py -- OUT export[,atlas,samples] | view:res:samples:X,Y,Z:TX,TY,TZ:lens [only]"""
import sys, os, json, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, tempfile
from fl_cities import *
from mathutils.geometry import delaunay_2d_cdt, interpolate_bezier
a = sys.argv[sys.argv.index('--') + 1:]; out, mode = a[0], a[1]; t0 = time.time(); reset()
D = json.load(open(os.path.join(TEX, 'world.json'))); HF = np.load(os.path.join(TEX, 'world_h.npy')); X0, X1, Y0, Y1 = D['box']; hh, hw = HF.shape; RING = [tuple(p) for p in D['ring']]; THICK = .42


def z_at(x, y):
    u = min(max((x - X0) / (X1 - X0) * (hw - 1), 0), hw - 1.001); v = min(max((Y1 - y) / (Y1 - Y0) * (hh - 1), 0), hh - 1.001); i, j = int(u), int(v); p, q = u - i, v - j; return float((HF[j, i] * (1 - p) + HF[j, i + 1] * p) * (1 - q) + (HF[j + 1, i] * (1 - p) + HF[j + 1, i + 1] * p) * q)


def inside(x, y, R=RING):
    c = False; n = len(R)
    for i in range(n):
        (x1, y1), (x2, y2) = R[i], R[i - 1]
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1: c = not c
    return c


def seg_d(x, y, L): return min(math.hypot(x - a_[0] - (b_[0] - a_[0]) * t, y - a_[1] - (b_[1] - a_[1]) * t) for a_, b_ in zip(L, L[1:]) for t in [max(0, min(1, ((x - a_[0]) * (b_[0] - a_[0]) + (y - a_[1]) * (b_[1] - a_[1])) / ((b_[0] - a_[0]) ** 2 + (b_[1] - a_[1]) ** 2 + 1e-9)))])


# ------------------------------------------------------------------ land
def terrain(root):
    R = RING[::2]; n = len(R); step = .135; pts = [Vector(p) for p in R]; rows = int((Y1 - Y0) / (step * .866)); rng = random.Random(2)
    near = {}
    for x, y in RING: near.setdefault((int(x / .2), int(y / .2)), []).append((x, y))
    def far(x, y, d): return all(math.hypot(x - p[0], y - p[1]) > d for a_ in (-1, 0, 1) for b_ in (-1, 0, 1) for p in near.get((int(x / .2) + a_, int(y / .2) + b_), ()))
    for j in range(rows):
        y = Y0 + j * step * .866; xs = sorted(x1 + (y - y1) * (x2 - x1) / (y2 - y1) for (x1, y1), (x2, y2) in zip(RING, RING[1:] + RING[:1]) if (y1 > y) != (y2 > y))
        for a_, b_ in zip(xs[::2], xs[1::2]):
            i = math.ceil((a_ - X0) / step - .5 * (j % 2))
            while X0 + (i + .5 * (j % 2)) * step < b_:
                x = X0 + (i + .5 * (j % 2)) * step
                if far(x, y, .075): pts.append(Vector((x + rng.uniform(-.018, .018), y + rng.uniform(-.018, .018))))
                i += 1
    V, _, F, *_ = delaunay_2d_cdt(pts, [], [list(range(n))], 1, 1e-6); uv = lambda fi, vi, c: ((c.x - X0) / (X1 - X0), (c.y - Y0) / (Y1 - Y0))
    o = mesh_obj('Land', [(v.x, v.y, z_at(v.x, v.y)) for v in V], [tuple(f) for f in F], mat('terrain', .82, 'world'), uv, 0, root); o.data.shade_smooth()
    if sum(p.normal.z for p in o.data.polygons) < 0: o.data.flip_normals()
    E = RING[::2]; m = len(E); prof = [(0, 0), (.035, -.045), (.045, -.12), (-.02, -.3), (-.12, -THICK)]; N = []       # rounded edge of the slab, glazed like a plate
    for i in range(m): p, q = Vector(E[i - 1]), Vector(E[(i + 1) % m]); d = (q - p).normalized(); N.append(Vector((d.y, -d.x)))
    if sum(E[i - 1][0] * E[i][1] - E[i][0] * E[i - 1][1] for i in range(m)) < 0: N = [-k for k in N]
    VV = [(E[i][0] + N[i].x * q, E[i][1] + N[i].y * q, (z_at(*E[i]) if k == 0 else 0) * (1 - k / 5) + z) for i in range(m) for k, (q, z) in enumerate(prof)]; w = len(prof)
    FF = [(i * w + k, ((i + 1) % m) * w + k, ((i + 1) % m) * w + k + 1, i * w + k + 1) for i in range(m) for k in range(w - 1)]; s = mesh_obj('Edge', VV, FF, V_('gloss', .22), None, 0, root); s.data.shade_smooth(); C = [lin('white'), lin('cobalt'), lin('cobalt'), lin('white'), lin('stone2')]; ca = s.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    for i, d in enumerate(ca.data): d.color = C[i % w]
    s.data.color_attributes.active_color = ca; return o


def waters(root):
    """ribbons of living water on the painted rivers and lakes"""
    for k, q in D['river'].items():
        L = [p for p in q['line']]; L = [L[0]] + [p for i, p in enumerate(L) if i % 2] + [L[-1]]; runs, cur = [], []
        for p in L:
            if inside(*p) and all(math.hypot(p[0] - r[0], p[1] - r[1]) > .06 for r in RING[::3]): cur.append(p)
            elif cur: runs.append(cur); cur = []
        if cur: runs.append(cur)
        for r in runs:
            if len(r) < 3: continue
            V, F = [], []
            for i, p in enumerate(r):
                d = Vector(r[min(i + 1, len(r) - 1)]) - Vector(r[max(i - 1, 0)]); d.normalize(); w = q['w'] * .5 * min(1, .35 + i * .08)
                for s in (-1, 1): x, y = p[0] - d.y * w * s, p[1] + d.x * w * s; V.append((x, y, z_at(*p) + .02))
            F = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(r) - 1)]; o = mesh_obj('Riv', V, F, mat('water', .12), lambda fi, vi, c: (0, 0), 0, root); up(o)
    for k, L in D['lake'].items():
        L = [p for p in L[:-1] if inside(*p)] if k == 'aral' else L[:-1]; c = [sum(p[i] for p in L) / len(L) for i in (0, 1)]; z = z_at(*c) + .03; V = [(p[0], p[1], z) for p in L]; vs, _, f, *_ = delaunay_2d_cdt([Vector(p) for p in L], [], [list(range(len(L)))], 1, 1e-6); o = mesh_obj('Lake', [(v.x, v.y, z) for v in vs], [tuple(q) for q in f], mat('water', .12), lambda fi, vi, c: (0, 0), 0, root); up(o)


def up(o):
    if sum(p.normal.z for p in o.data.polygons) < 0: o.data.flip_normals()


def free(x, y, r=.85): return all(math.hypot(x - c['at'][0], y - c['at'][1]) > r for c in D['city'].values())


def hill(x, y, h, w, parent, rng, snow=True):
    """a small faceted mountain"""
    n = 7; R = ((1, 0), (.7, .34), (.38, .68), (0, 1)); V = []; a0 = rng.uniform(0, 6); z0 = z_at(x, y) - .05
    for i, (q, z) in enumerate(R):
        for k in range(n if q else 1): A = 2 * pi * (k + .5 * (i % 2)) / n + a0; j = 1 + rng.uniform(-.16, .16) * (i > 0) + .16 * (k % 2) * (0 < i); V.append((w * q * j * cos(A), w * q * j * sin(A), z * h * (1 + rng.uniform(-.09, .09) * (0 < i < 3))))
    F = [t for i in range(2) for k in range(n) for t in ((i * n + k, i * n + (k + 1) % n, (i + 1) * n + k), (i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k))] + [(2 * n + k, 2 * n + (k + 1) % n, 3 * n) for k in range(n)]; Q, G_, C = [], [], []
    for f in F:
        z = sum(V[i][2] for i in f) / 3 / h; c = lin('snow') if snow and z > .56 + rng.uniform(-.07, .07) else lin('rock' if snow else 'C3A27A') if z > .26 else lin('9DB06A' if snow else 'B98A5C'); t = rng.uniform(.86, 1.08); G_.append(tuple(range(len(Q), len(Q) + 3))); Q += [V[i] for i in f]; C += [tuple(min(1, q * t) for q in c[:3]) + (1,)] * 3
    o = mesh_obj('Hill', Q, G_, V_('paint', .9), None, 0, parent, (x, y, z0)); ca = o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); o.data.color_attributes.active_color = ca
    for d, c in zip(ca.data, C): d.color = c


def stem(e, kind):
    """a tree of the map (0 round, 1 poplar, 2 saxaul); the browser repeats it at all places"""
    if kind == 2: [ball_v(r, (x, y, .035), e, 'saxaul', 'olive', (1, 1, .8), 1, 'foliage', .8, (0, 0, r * 99)) for x, y, r in ((0, 0, .048), (.06, .02, .036), (-.03, .055, .032))]; return
    tube_v([(0, 0, 0), (0, 0, .3)], .035, e, 'wood', 5)
    for dx, dy, dz, r in [(0, 0, .42, .15), (.02, 0, .66, .13), (0, .02, .88, .085)] if kind else [(0, 0, .5, .21), (.13, .03, .42, .15), (-.1, .08, .44, .15), (.01, -.1, .4, .13)]: ball_v(r, (dx, dy, dz), e, 'leafC' if kind else 'leafA', 'leafB' if kind else 'leafD', (1, 1, 1.5 if kind else .9), 1, 'foliage', .7, (0, 0, dz * 7))


HILLS, TREES = [], []


def nature(root, tmp):
    rng = random.Random(5); riv = [(k, q['line'], q['w']) for k, q in D['river'].items()]
    for r in D['range']:
        L = r['line']; big = r['z'] > .3; tot = sum(math.dist(p, q) for p, q in zip(L, L[1:])); n = max(4, round(tot / (.2 if big else .26)))
        for i in range(n * 2):
            t = rng.random() * tot if i >= n else (i + .5) / n * tot; j = 0
            while j < len(L) - 2 and t > math.dist(L[j], L[j + 1]): t -= math.dist(L[j], L[j + 1]); j += 1
            u = t / math.dist(L[j], L[j + 1]); x = L[j][0] + (L[j + 1][0] - L[j][0]) * u + rng.gauss(0, r['w'] * (.32 if i < n else .7)); y = L[j][1] + (L[j + 1][1] - L[j][1]) * u + rng.gauss(0, r['w'] * (.32 if i < n else .7)); h = r['z'] * rng.uniform(.7, 1.5) * (1 if i < n else .55) + .08
            w = h * rng.uniform(.46, .6) + .07
            if inside(x, y) and all(inside(x + w * .7 * cos(a_), y + w * .7 * sin(a_)) for a_ in (0, 1.57, 3.14, 4.71)) and free(x, y, .72 + w * .75): HILLS.append((x, y, w)); hill(x, y, h, w, root, rng, r['kind'] == 's' and h > .42)
    P_ = []
    for _ in range(9000):
        if len(P_) > 170: break
        x, y = rng.uniform(X0, X1), rng.uniform(Y0, Y1)
        if not free(x, y, .8) or any(math.hypot(x - p[0], y - p[1]) < .17 for p in P_): continue
        k, d = min(((k, seg_d(x, y, L[::3] + [L[-1]]) - w * .5) for k, L, w in riv), key=lambda q: q[1])
        if d < .06 or d > .42 + (.3 if x > 4 else 0) or z_at(x, y) > .16 or not inside(x, y) or any(math.hypot(x - p[0], y - p[1]) < .13 for p in RING[::4]): continue
        if seg_d(x, y, RAIL) < .16 or any(math.hypot(x - p[0], y - p[1]) < p[2] * .8 + .08 for p in HILLS): continue
        P_.append((x, y)); s, k, q = rng.uniform(.3, .46), int(rng.random() < .42), rng.uniform(0, 6.28); TREES.append((x, y, z_at(x, y), s, q, k)); e = empty('T', (x, y, z_at(x, y)), tmp); e.scale = (s,) * 3; e.rotation_euler = (0, 0, q); stem(e, k)
    n = 0
    for _ in range(4000):                 # saxaul in the desert
        if n > 46: break
        x, y = rng.uniform(-5, 4.2), rng.uniform(-1.6, 3.4)
        if inside(x, y) and free(x, y, .85) and min(seg_d(x, y, L[::3] + [L[-1]]) for k, L, w in riv) > .8 and z_at(x, y) < .1: n += 1; s, q = rng.uniform(.8, 1.3), rng.uniform(0, 6.28); TREES.append((x, y, z_at(x, y), s, q, 2)); e = empty('T', (x, y, z_at(x, y)), tmp); e.scale = (s,) * 3; e.rotation_euler = (0, 0, q); stem(e, 2)


# ------------------------------------------------------------------ small sights: the ground is z = 0, about 1.4 wide
T_ = lambda n, r=.24: mat('turq', r, n)


def disc(e, top='stone'):
    lathe_v([(.70, 0), (.74, .015), (.745, .05), (.72, .07)], e, 'cobalt', 40, m='gloss', rough=.22); lathe_v([(.72, .07), (.665, .078)], e, 'white', 40, m='gloss', rough=.22); lathe_v([(.665, .078), (0, .078)], e, top, 40); return .078


def sd(r, x, y, z, e, m=None, ribs=(16, .09), h=1.0, drum=.0, dm=None, seg=48):
    """a small dome"""
    if drum: lathe('d', [(r, 0), (r, drum), (r * 1.06, drum + .004), (r * 1.06, drum + .024), (0, drum + .024)], dm or mat('white', .35), 20, uvs=(4, .5), parent=e, loc=(x, y, z)); z += drum + .02
    lathe('D', [(p * r, q * r * h) for p, q in spline(DOME[::2] + [DOME[-1]], 2)], m or T_(None, .16), seg, ribs, parent=e, loc=(x, y, z), smooth=60); tube('F', [(x, y, z + 1.44 * r * h), (x, y, z + 1.44 * r * h + r * .45)], [r * .05, r * .015], mat('gold', .25), 5, e); ball('F', r * .09, mat('gold', .25), (x, y, z + 1.6 * r * h), parent=e, sub=1)


def sm_(x, y, z, r0, r1, h, m, e, top=None, tip='turq', cap=True, seg=20):
    """a small minaret: body, balcony, lantern, cap"""
    top = top or mat('white', .35); lathe('P', [(r0 * 1.35, 0), (r0 * 1.35, h * .05), (r0 * 1.08, h * .075)], mat('plaster', .5), 8, parent=e, loc=(x, y, z), smooth=20); lathe('B', [(r0, 0), (r1, h)], m, seg, parent=e, loc=(x, y, z), smooth=60)
    lathe('K', [(r1, h - r1 * .3), (r1 * 1.25, h), (r1 * 1.3, h + r1 * .06), (r1 * 1.62, h + r1 * .4), (r1 * 1.62, h + r1 * .62), (r1 * .9, h + r1 * .62)], top, seg, parent=e, loc=(x, y, z)); lathe('L', [(r1 * .86, h + r1 * .6), (r1 * .82, h + r1 * 2)], mat('deep', .35), 8, parent=e, loc=(x, y, z), smooth=0); [tube('c', [(x + r1 * .95 * cos(q), y + r1 * .95 * sin(q), z + h + r1 * .6), (x + r1 * .95 * cos(q), y + r1 * .95 * sin(q), z + h + r1 * 2)], r1 * .14, mat('plaster', .5), 5, e) for q in [2 * pi * k / 8 for k in range(8)]]
    if cap: lathe('C', [(r1 * 1.25, h + r1 * 2), (r1 * 1.25, h + r1 * 2.25)] + [(r1 * 1.05 * cos(q) * (1 + .1 * sin(2 * q)), h + r1 * 2.3 + r1 * 1.35 * sin(q)) for q in [pi / 2 * i / 6 for i in range(7)]], mat(tip, .18), seg, parent=e, loc=(x, y, z)); tube('c', [(x, y, z + h + r1 * 3.6), (x, y, z + h + r1 * 4.4)], [r1 * .1, r1 * .03], mat('gold', .25), 5, e)


def gate(w, h, d, x, y, z, e, front, inner, rot=0, trim='white', aw=.56, sp=.4, ri=.24, door=True): return portal(w, h, d, w * aw, h * sp, h * ri, front, inner, (x, y, z), e, rot, mat(trim, .4), 1.6, 8, 'G', door)


def wall(w, d, h, x, y, z, e, m, rot=0, top='turq', uvs=1.6): g = empty('W', (x, y, z), e); g.rotation_euler = (0, 0, rot); box('w', (w, d, h), m, (0, 0, h / 2), .008, g, uvscale=uvs, seg=1); box('t', (w * 1.02, d * 1.06, .022), mat(top, .3), (0, 0, h + .01), .005, g, seg=1); return g


def s_toshkent(e):
    z = disc(e, 'stone'); sd(.33, -.22, .16, z, e, mat('turq', .2, 'tiles'), None, .92, .12, mat('white', .35), 40)
    [tube('r', [(-.22 + .345 * cos(q) * cos(t), .16 + .345 * sin(q) * cos(t), z + .14 + .455 * sin(t)) for t in [pi / 2 * k / 6 for k in range(7)]], .012, mat('white', .3), 5, e) for q in [2 * pi * k / 12 for k in range(12)]]; lathe('g', [(.1, 0), (.12, .03), (.05, .09), (.012, .2), (0, .22)], mat('gold', .25), 12, parent=e, loc=(-.22, .16, z + .57))
    x, y = .4, .26; w = mat('white', .35); lathe('tv', [(.045, 0), (.032, .62), (.03, .64), (.085, .67), (.095, .7), (.07, .74), (.028, .76), (.022, .95), (.045, .965), (.045, .985), (.018, 1.0), (.014, 1.2)], w, 14, parent=e, loc=(x, y, z)); [tube('l', [(x + .17 * cos(q), y + .17 * sin(q), z), (x + .03 * cos(q), y + .03 * sin(q), z + .42)], [.022, .014], w, 6, e) for q in (.5, 2.6, 4.7)]; lathe('a', [(.014, 0), (.012, .08)], mat('anor', .3), 8, parent=e, loc=(x, y, z + 1.2)); lathe('a', [(.011, .08), (.009, .16)], w, 8, parent=e, loc=(x, y, z + 1.2)); lathe('a', [(.009, .16), (.003, .42)], mat('anor', .3), 8, parent=e, loc=(x, y, z + 1.2))
    box('M', (.36, .22, .24), mat('cobalt', .22), (.12, -.3, z + .16), .035, e, seg=2); box('M', (.3, .19, .04), mat('turq', .3), (.12, -.3, z + .3), .012, e, seg=1); lathe('fn', [(.025, 0), (.03, .05), (.105, .15), (.115, .15), (.115, .165), (.0, .1)], mat('saffron', .3), 16, parent=e, loc=(.06, -.3, z + .31)); rx(lathe('di', [(.078, 0), (.078, .012), (0, .012)], w, 20, parent=e, loc=(.05, -.41, z + .165)))
    for x1, r, n in ((.2, .05, 8), (.262, .033, 7)): g = lathe('ge', [(r, 0), (r, .016), (0, .016)], mat('saffron' if r > .04 else 'turq', .3), n * 2, (n, .22), parent=e, loc=(x1, -.41, z + (.15 if r > .04 else .115)), smooth=0); rx(g)
    tube('sl', [(.28, -.3, z + .14), (.42, -.32, z + .07), (.5, -.33, z + .04)], .035, mat('saffron', .3), 8, e); ball('bl', .05, mat('anor', .2), (.55, -.35, z + .05), parent=e, sub=2); [tube('lg', [(.12 + a_ * .13, -.3 + b_ * .07, z), (.12 + a_ * .11, -.3 + b_ * .06, z + .07)], .017, mat('saffron', .3), 6, e) for a_ in (-1, 1) for b_ in (-1, 1)]


def s_margilon(e):
    z = disc(e, 'leafB'); w = WD(); k = mat('ikat', .5, 'ikat')
    for x in (-.4, -.02): tube('p', [(x, -.02, z), (x, .14, z + .52)], .024, w, 7, e); tube('p', [(x, .32, z), (x, .16, z + .52)], .024, w, 7, e)
    r = lathe('ro', [(0, -.2), (.1, -.2), (.1, .2), (0, .2)], k, 20, uvs=(1, 1.2), parent=e, loc=(-.21, .14, z + .5)); r.rotation_euler = (0, radians(90), 0); n = 18; V, F = [], []
    for i in range(n + 1):
        t = i / n; x = -.16 + t * .72; y = .04 - .36 * t; zz = z + .56 - .44 * t + .12 * sin(t * 6.3) * (1 - t * .5)
        for s in (-1, 1): V.append((x + .06 * s, y + .19 * s, zz + .012 * s))
    cl = mesh_obj('cl', V, [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(n)], k, lambda fi, vi, c: ((vi % 2) * .8 + .1, vi // 2 / n * 1.7), 60, e); up(cl)
    for q in range(5): c = [('cobalt', 'white'), ('red', 'yellow'), ('turq', 'white'), ('yellow', 'red'), ('leafC', 'white')][q]; lathe_v([(0, 0), (.05, 0), (.062, .02), (.062, .11), (.05, .13), (0, .13)], e, c[0], 12, (.3 + .13 * (q % 3) - .06 * (q // 3) * -1, .32 + .1 * (q // 3), z), c[1])
    tuft2(e, -.5, -.3, z, .62, 'round'); tuft2(e, .02, .48, z, .7, 'round'); topch(e, .12, -.44, z)


def topch(e, x, y, z): box_v((.3, .2, .025), (x, y, z + .1), e, 'wood'); [box_v((.022, .022, .1), (x + a_ * .13, y + b_ * .08, z + .05), e, 'wood') for a_ in (-1, 1) for b_ in (-1, 1)]; box_v((.27, .17, .02), (x, y, z + .122), e, 'red'); [box_v((.07, .15, .03), (x + a_ * .09, y, z + .142), e, c) for a_, c in ((-1, 'cobalt'), (1, 'turq'))]


def tuft2(e, x, y, z, s, kind):
    rng = random.Random(int((x + 3) * 97)); g = empty('T', (x, y, z), e); g.scale = (s,) * 3; tube_v([(0, 0, 0), (.02, 0, .34)], [.045, .03], g, 'wood', 6)
    if kind == 'poplar': L = [(0, 0, .36, .1), (.02, .01, .5, .12), (-.015, 0, .66, .12), (.01, 0, .82, .1), (0, 0, .96, .065)]
    else: L = [(0, 0, .56, .2), (.15, .04, .46, .15), (-.13, .07, .48, .15), (.02, -.13, .46, .14), (.03, .1, .66, .13)]
    for dx, dy, dz, r in L: ball_v(r, (dx, dy, dz), g, 'leafC' if kind == 'poplar' else 'leafA' if kind == 'round' else 'bloomC', 'leafB' if kind != 'bloom' else 'bloomB', (1, 1, 1.35 if kind == 'poplar' else .9), 1, 'foliage', .7, (0, 0, rng.uniform(0, 3)))


def s_raboti(e):
    z = disc(e, 'sand'); br = mat('sand', .7, 'bannai'); gate(.52, .78, .2, -.18, .14, z, e, br, ADB(), trim='adobe', aw=.5)
    for s in (-1, 1):
        for k in range(3): lathe('c', [(.052, 0), (.045, .36), (0, .37)], ADB(), 10, parent=e, loc=(-.18 + s * (.31 + k * .095), .24, z))
    lathe('sa', [(.27, 0), (.27, .06), (.245, .065), (.235, .12), (.2, .125), (.185, .18), (.145, .185), (.125, .23), (.07, .25), (0, .26)], ADB('adobe'), 20, parent=e, loc=(.36, .12, z)); box('sd', (.12, .09, .15), br, (.36, -.13, z + .075), .008, e, uvscale=2, seg=1)
    lathe_v([(.15, 0), (.155, .1), (.09, .19), (.025, .22), (0, .22)], e, 'white', 14, (.42, -.38, z), 'cream'); lathe_v([(.158, .07), (.158, .1)], e, 'red', 14, (.42, -.38, z)); ball_v(.03, (-.05, -.42, z + .02), e, 'fire', 'fire2', m='gloss'); [tube_v([(-.05 + .05 * cos(q), -.42 + .05 * sin(q), z), (-.05, -.42, z + .03)], .012, e, 'wood', 5) for q in (0, 1.6, 3.1, 4.7)]


def s_urganch(e):
    z = disc(e, 'leafB'); wall(.62, .16, .3, -.12, .4, z, e, ADB(), top='adobe'); [box('m', (.07, .05, .06), ADB(), (-.38 + k * .105, .36, z + .34), .008, e, seg=1) for k in range(6)]; [lathe('c', [(.085, 0), (.07, .42), (0, .43)], ADB(), 12, parent=e, loc=(-.12 + s * .33, .38, z)) for s in (-1, 1)]
    o = lathe('wa', [(.6, .012), (0, .012)], mat('water', .12), 32, parent=e, loc=(0, -.06, z)); o.scale = (1, .3, 1); up(o); w = WD(); R = .37; W_ = empty('Wheel', (e.location.x, e.location.y - .06 * 1.04, e.location.z + (z + .37) * 1.04), e.parent); W_.scale = (1.04,) * 3
    for s in (-1, 1): rx(lathe('ri', [(R - .022, -.012), (R, -.012), (R, .012), (R - .022, .012), (R - .022, -.012)], w, 28, parent=W_, loc=(0, s * .07, 0))); [tube('sp', [(0, s * .07, 0), (R * cos(q), s * .07, R * sin(q))], .012, w, 5, W_) for q in [2 * pi * k / 8 for k in range(8)]]
    for k in range(12): q = 2 * pi * k / 12; b_ = box('bk', (.055, .16, .06), mat('turq', .5) if k % 2 else w, (R * cos(q), 0, R * sin(q)), .008, W_, seg=1); b_.rotation_euler = (0, -q, 0)
    rx(lathe('hub', [(.05, -.11), (.05, .11), (0, .11)], mat('saffron', .3), 12, parent=W_)); [tube('st', [(a_ * .16, s * .13 - .06, z), (0, s * .13 - .06, z + .37)], .02, w, 6, e) for a_ in (-1, 1) for s in (-1, 1)]
    tuft2(e, .52, .22, z, .72, 'poplar'); tuft2(e, .36, .44, z, .82, 'poplar'); tuft2(e, -.56, .16, z, .66, 'poplar'); [ball_v(.035, (-.42 + .14 * k, -.45 + .04 * (k % 2), z + .05), e, 'cotton', scale=(1, 1, .9)) or ball_v(.045, (-.42 + .14 * k, -.45 + .04 * (k % 2), z + .01), e, 'leafA') for k in range(7)]


def s_buxoro(e):
    z = disc(e, 'stone'); sm_(-.3, .2, z, .125, .085, .98, mat('sand', .5, 'minaret_buxoro'), e, mat('sand', .5), 'sand'); gate(.44, .58, .16, .26, .22, z, e, mat('turq', .22, 'girih'), mat('cobalt', .3), aw=.54); wall(.2, .18, .34, -.04, .36, z, e, mat('sand', .4, 'bannai')); wall(.2, .18, .34, .54, .36, z, e, mat('sand', .4, 'bannai')); [sd(.115, .26 + s * .29, .38, z + .36, e, ribs=(14, .08), drum=.06, seg=32) for s in (-1, 1)]
    box('po', (.84, .28, .03), mat('stone2', .6), (.02, -.32, z + .012), .01, e, seg=1); o = box('pw', (.74, .19, .01), mat('water', .12), (.02, -.32, z + .032), 0, e, seg=1); tuft2(e, -.52, -.16, z, .6, 'round')


def s_xiva(e):
    z = disc(e, 'sand'); lathe('km', [(.245, 0), (.19, .56), (.185, .58), (.2, .6), (.2, .63), (.17, .63), (.17, .6), (0, .6)], mat('turq', .22, 'minaret_xiva'), 30, uvs=(1, .62), parent=e, loc=(-.3, .02, z)); sm_(.22, .3, z, .078, .045, 1.12, mat('turq', .22, 'minaret_xiva'), e); gate(.32, .4, .13, .46, .1, z, e, mat('turq', .22, 'tiles'), mat('cobalt', .3), rot=radians(-14)); sd(.105, .46, .26, z + .28, e, drum=.08, ribs=(14, .08), seg=32); wall(.26, .18, .28, .46, .27, z, e, ADB(), radians(-14), 'adobe')
    for x, y in ((-.56, .34), (-.1, .56), (.6, -.22)): lathe('tw', [(.1, 0), (.08, .33), (.098, .34), (.098, .37), (0, .37)], ADB(), 12, parent=e, loc=(x, y, z)); [box('m', (.035, .035, .05), ADB(), (x + .08 * cos(q), y + .08 * sin(q), z + .39), .005, e, seg=1) for q in [2 * pi * k / 6 for k in range(6)]]
    g = wall(.5, .09, .24, -.33, .47, z, e, ADB(), radians(25), 'adobe'); lathe('td', [(.12, 0), (.125, .05), (.08, .13), (.07, .13), (0, .1)], mat('clay', .7), 14, parent=e, loc=(.12, -.42, z)); tuft2(e, -.42, -.42, z, .5, 'round')


def s_samarqand(e):
    z = disc(e, 'stone'); gi, tl, bn = mat('turq', .22, 'girih'), mat('turq', .22, 'tiles'), mat('sand', .5, 'bannai'); b_ = mat('cobalt', .3)
    gate(.42, .64, .15, 0, .3, z, e, gi, b_); wall(.24, .16, .36, -.33, .42, z, e, bn); wall(.24, .16, .36, .33, .42, z, e, bn); sd(.17, -.22, .5, z + .38, e, drum=.12, dm=mat('cobalt', .25, 'bannai')); [sm_(s * .5, .4, z, .045, .036, .64, mat('turq', .22, 'minaret_xiva'), e, mat('turq', .2), seg=14) for s in (-1, 1)]
    for s in (-1, 1): r = s * radians(-58); gate(.36, .5, .13, s * .43, .02, z, e, tl if s < 0 else gi, b_, r); wall(.3, .13, .28, s * .55, -.02, z, e, bn, r); sm_(s * .52, -.3, z, .036, .029, .5, mat('turq', .22, 'minaret_xiva'), e, mat('turq', .2), seg=12)
    box('po', (.52, .2, .03), mat('stone2', .6), (0, -.34, z + .012), .01, e, seg=1); box('pw', (.44, .13, .01), mat('water', .12), (0, -.34, z + .032), 0, e, seg=1); curve3(lambda x: .3 * (1 - (x / .15) ** 2), -.15, .15, -.34, .012, mat('aqua', .1), e, 14, oz=z + .03)


def s_shahrisabz(e):
    z = disc(e, 'leafB'); tl, bn = mat('turq', .22, 'tiles'), mat('sand', .5, 'bannai')
    for s in (-1, 1):
        x = s * .34; h = .98 if s < 0 else .88; box('py', (.24, .2, h), bn, (x, .2, z + h / 2), .008, e, uvscale=1.6, seg=1); box('fa', (.13, .02, h * .78), tl, (x, .095, z + h * .44), .004, e, uvscale=1.7, seg=1); lathe('co', [(.075, 0), (.066, h * .9), (0, h * .9)], bn, 14, uvs=(2, 5), parent=e, loc=(x + s * .14, .12, z))
        for k in range(4): box('cb', (.07 + .035 * k, .17, .05), mat('sand', .8), (x - s * (.12 + .02 * k), .2, z + h * (.68 + .055 * k)), .008, e, seg=1)
        for k in range(3): box('rb', (.07, .19, .05 + .02 * (k % 2)), mat('sand', .8), (x + (k - 1) * .078, .2, z + h + .02), .01, e, seg=1)
    for i, (x, y, q) in enumerate(((-.09, -.28, 0), (.03, -.28, 0), (-.09, -.4, 0), (.03, -.4, 0), (-.09, -.28, 1), (.03, -.28, 1), (-.09, -.4, 1))): box('qb', (.108,) * 3, mat('cobalt' if i != 2 else 'turq', .25), (x, y, z + .056 + .116 * q), .014, e, seg=2)
    lathe('pd', [(.075, 0), (.075, .05), (.055, .06), (.05, .13), (0, .13)], mat('stone', .5), 8, parent=e, loc=(0, .3, z)); lathe('st', [(.04, .13), (.045, .2), (.03, .28), (.022, .3), (.026, .33), (0, .36)], mat('bronze', .4, metal=.5), 10, parent=e, loc=(0, .3, z)); tuft2(e, -.52, -.24, z, .6, 'bloom'); tuft2(e, .48, -.3, z, .62, 'round')


def s_moynoq(e):
    z = disc(e, 'sand'); lathe_v([(.095, 0), (.085, .16)], e, 'white', 16, (.38, .26, z), m='gloss', rough=.25); lathe_v([(.085, .16), (.078, .3)], e, 'red', 16, (.38, .26, z), m='gloss', rough=.25); lathe_v([(.078, .3), (.07, .44)], e, 'white', 16, (.38, .26, z), m='gloss', rough=.25); lathe_v([(.07, .44), (.063, .56)], e, 'red', 16, (.38, .26, z), m='gloss', rough=.25); lathe_v([(.09, .56), (.09, .59), (.05, .59)], e, 'white', 16, (.38, .26, z)); lathe('lg', [(.045, .59), (.045, .68)], mat('saffron', .3), 10, parent=e, loc=(.38, .26, z)); lathe_v([(.07, .68), (.0, .78)], e, 'red', 14, (.38, .26, z), m='gloss', rough=.25)
    s = empty('Sh', (-.12, -.06, z + .02), e); s.rotation_euler = (radians(7), radians(-4), radians(16)); n = 11; V, F = [], []         # the hull on dry sand
    for i in range(n):
        t = i / (n - 1) * 2 - 1; w = .155 * (1 - abs(t) ** 2.6 * (1 if t > 0 else .55)); sh = .06 * t * t + (.05 if t > .6 else 0) * (t - .6)
        for q, k in ((-1, 1), (-.92, .62), (-.55, .18), (0, 0), (.55, .18), (.92, .62), (1, 1)): V.append((t * (.46 + .05 * k), q * w, .02 + .2 * k + sh * k))
    F = [(i * 7 + k, (i + 1) * 7 + k, (i + 1) * 7 + k + 1, i * 7 + k + 1) for i in range(n - 1) for k in range(6)]; h_ = mesh_obj('hu', V, F, V_('paint', .6), None, 50, s); paint(h_, 'rust', 'cobalt', .02, .24); mesh_obj('dk', [(V[i * 7 + k][0], V[i * 7 + k][1] * .96, V[i * 7][2] - .03) for i in range(n) for k in (0, 6)], [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(n - 1)], mat('wood', .6), None, 0, s)
    box_v((.2, .17, .13), (-.2, 0, .26), s, 'white'); box_v((.23, .2, .02), (-.2, 0, .335), s, 'rust'); lathe_v([(.025, .33), (.025, .46), (.0, .46)], s, 'rust2', 10, (-.27, 0, 0)); tube_v([(.12, 0, .2), (.12, 0, .62)], [.014, .008], s, 'wood', 6); tube_v([(.12, 0, .58), (.46, 0, .3)], .004, s, 'dark', 4); tube_v([(.12, 0, .58), (-.12, 0, .36)], .004, s, 'dark', 4); box_v((.1, .006, .06), (.07, 0, .585), s, 'red'); [ball_v(.02, (-.24 + .08 * k, -.09, .27), s, 'deep', scale=(1, .3, 1)) for k in range(2)]
    o = lathe('wa', [(.5, .012), (0, .012)], mat('water', .12), 28, parent=e, loc=(.02, -.42, z)); o.scale = (.8, .34, 1); up(o); [ball_v(.03, (x, y, z + .02), e, 'saxaul', 'olive') for x, y in ((-.5, .3), (-.44, .36), (.6, -.05), (.05, .5), (.1, .54))]


SIGHT = dict(toshkent=s_toshkent, margilon=s_margilon, raboti=s_raboti, urganch=s_urganch, buxoro=s_buxoro, xiva=s_xiva, samarqand=s_samarqand, shahrisabz=s_shahrisabz, moynoq=s_moynoq)


def carpet(root):
    """the flying carpet of Iks, with fringe; it waves in the browser"""
    n, m, w, h = 24, 14, 1.36, .86; e = empty('Carpet', (0, 0, 3), root); k = mat('cloth_rug', .7, 'carpet'); V = [(w * (i / n - .5), h * (j / m - .5), 0) for i in range(n + 1) for j in range(m + 1)]; F = [(i * (m + 1) + j, (i + 1) * (m + 1) + j, (i + 1) * (m + 1) + j + 1, i * (m + 1) + j + 1) for i in range(n) for j in range(m)]
    o = mesh_obj('Rug', V, F, k, lambda fi, vi, c: (c.x / w + .5, c.y / h + .5), 60, e); up(o)
    for s in (-1, 1): V = [(s * (w / 2 + q * .1), h * ((j + (.5 if q else 0) * .7) / 26 - .5), 0) for j in range(26) for q in (0, 0, 1)]; V = [(x, y + (.018 if i % 3 == 1 else 0), z) for i, (x, y, z) in enumerate(V)]; f = mesh_obj('Fr', V, [(3 * j, 3 * j + 1, 3 * j + 2) for j in range(26)], V_('cloth_fr', .8), None, 0, e); paint(f, 'cream'); up(f)
    return e


def camel(e, x, y, rot, s, load):
    """a small Bactrian camel of the caravan"""
    g = empty('Cam', (x, y, z_at(x, y)), e); g.rotation_euler = (0, 0, rot); g.scale = (s,) * 3; c = 'D9A66B'; ball_v(.17, (0, 0, .36), g, 'C08A4E', c, (1.45, .8, .85), 2); [ball_v(.085, (q, 0, .5), g, c, 'EBC48A', (.9, .8, 1.25), 1) for q in (-.1, .12)]; tube_v([(.2, 0, .36), (.33, 0, .34), (.38, 0, .5), (.37, 0, .62)], [.07, .06, .045, .04], g, c, 7); ball_v(.062, (.42, 0, .65), g, c, scale=(1.5, .85, .9), sub=1); tube_v([(-.24, 0, .4), (-.29, 0, .26)], [.018, .012], g, 'C08A4E', 4)
    for q in (-.14, .15):
        for r in (-1, 1): tube_v([(q, r * .07, .32), (q + .01, r * .07, 0)], [.038, .024], g, 'C08A4E', 5)
    box_v((.17, .31, .14), (0, 0, .4), g, load, .03); box_v((.12, .33, .03), (0, 0, .48), g, 'saffron', .01)


def caravan(root):
    L = [(-1.35, 1.5), (-1.0, 1.62), (-.62, 1.66), (-.24, 1.6)]
    for i, (x, y) in enumerate(L): camel(root, x, y, radians((-14, -10, 4, 14)[i]) + pi, .5, ('red', 'turq', 'cobalt', 'red')[i])


def train(root):
    """five coaches; every coach is a node of its own and runs along the railway in the browser"""
    for i in range(5):
        e = empty('Train%d' % i, (0, 0, 3), root); end = i in (0, 4); V, F = [], []; prof = [(-.055, .02), (-.058, .07), (-.045, .115), (0, .13), (.045, .115), (.058, .07), (.055, .02)]; X = [-.15, -.05, .05, .15] if not end else [-.15, -.02, .1, .17, .2]
        for k, x in enumerate(X):
            q = 1 if not end else (1, 1, .86, .5, .2)[k]
            for y, z in prof: V.append((x if i != 4 else -x, y * (.6 + .4 * q), .02 + (z - .02) * q))
        m = len(prof); F = [(k * m + j, (k + 1) * m + j, (k + 1) * m + j + 1, k * m + j + 1) for k in range(len(X) - 1) for j in range(m - 1)] + [tuple(range(m)), tuple((len(X) - 1) * m + j for j in range(m))]; paint(mesh_obj('co', V, F, V_('gloss', .22), None, 50, e), 'white'); [box_v((.27 if not end else .2, .006, .028), (0 if not end else (-.04 if i != 4 else .04), s * .0575, .078), e, 'deep', .002, m='gloss', rough=.22) for s in (-1, 1)]; [box_v((.28 if not end else .22, .006, .012), (0 if not end else (-.03 if i != 4 else .03), s * .0585, .042), e, 'turq', .002, m='gloss', rough=.22) for s in (-1, 1)]


def rails(root):
    L = spline(RAIL, 16); out = [L[0]]; acc = 0
    for p, q in zip(L, L[1:]):
        acc += math.dist(p, q)
        if acc > .11: out.append(q); acc = 0
    P_ = []
    for i, p in enumerate(out):
        d = Vector(out[min(i + 1, len(out) - 1)]) - Vector(out[max(0, i - 1)]); box_v((.035, .15, .012), (p[0], p[1], z_at(*p) + .012), root, 'wood', 0, (0, 0, math.atan2(d.y, d.x))); P_.append((p[0], p[1], z_at(*p) + .024, d.normalized()))
    for s in (-1, 1): tube_v([(x - d.y * .045 * s, y + d.x * .045 * s, z) for x, y, z, d in P_], .008, root, 'dark', 4)


RAIL = [(5.02, -.95), (4.5, -1.35), (4.0, -1.62), (3.62, -1.1), (3.3, -1.02), (2.6, -.98), (2.0, -1.35), (1.3, -1.72), (.6, -1.62), (-.05, -1.5)]
POPS = {}


def pops(root):
    """moments when the things of the map grow"""
    rng = random.Random(4); bpy.context.view_layer.update(); order = {k: i for i, k in enumerate(SIGHT)}
    for top in root.children:
        obs = [o for o in descend(top) if o.type == 'MESH']; nm = top.name.split('.')[0]
        if not obs: continue
        if nm in ('Land', 'Edge', 'Riv', 'Lake'): v = (0, 0, 0, 0)
        elif nm.startswith('L_'): v = (0, 0, 0, .9 + .16 * order[nm[2:]])
        elif nm.startswith(('Carpet', 'Train', 'Tree')): v = (0, 0, 0, 0)
        elif nm == 'Wheel': v = (0, 0, 0, .9 + .16 * order['urganch'])
        elif nm == 'Tmp': continue
        else: P_ = [o.matrix_world @ Vector(c) for o in obs for c in o.bound_box]; lo, hi = [[f(p[i] for p in P_) for i in range(3)] for f in (min, max)]; x, y = (lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2; v = (x, y, lo[2], .35 + .11 * math.hypot(x - .4, y + .6) + rng.uniform(0, .25))
        for o in obs:
            if o.data.users > 1: o.data = o.data.copy()
            pop_attr(o.data, v)


def land_shade(o, size=1280, samples=96):
    """soft contact shadows of the relief, the discs and the trees go into the painted surface"""
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = samples; w = sc.world or bpy.data.worlds.new('W'); sc.world = w; w.light_settings.distance = .5; h = round(size * (Y1 - Y0) / (X1 - X0)); im = bpy.data.images.new('land_ao', size, h); im.colorspace_settings.name = 'Non-Color'; im.generated_color = (1, 1, 1, 1)
    m = o.data.materials[0]; nt = m.node_tree; t = nt.nodes.new('ShaderNodeTexImage'); t.image = im; [setattr(n, 'select', False) for n in nt.nodes]; t.select = True; nt.nodes.active = t; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.bake(type='AO', margin=6, use_clear=True); nt.nodes.remove(t)
    A = np.empty(size * h * 4, 'float32'); im.pixels.foreach_get(A); A = A.reshape(h, size, 4)[..., 0]; A = (A * 2 + np.roll(A, 1, 0) + np.roll(A, -1, 0) + np.roll(A, 1, 1) + np.roll(A, -1, 1)) / 6; A = np.clip((A - .05) / .9, 0, 1) ** .8
    src = next(n for n in nt.nodes if n.type == 'TEX_IMAGE'); B = src.image; W, H = B.size; C = np.empty(W * H * 4, 'float32'); B.pixels.foreach_get(C); C = C.reshape(H, W, 4); yy = np.clip((np.arange(H) + .5) * h / H - .5, 0, h - 1.001); xx = np.clip((np.arange(W) + .5) * size / W - .5, 0, size - 1.001); j, i = yy.astype(int), xx.astype(int); q, p = (yy - j)[:, None], (xx - i)[None]; U = (A[j][:, i] * (1 - p) + A[j][:, i + 1] * p) * (1 - q) + (A[j + 1][:, i] * (1 - p) + A[j + 1][:, i + 1] * p) * q
    C[..., :3] *= (.6 + .4 * U)[..., None]; N = bpy.data.images.new('world_map', W, H); N.pixels.foreach_set(C.ravel()); N.update(); f = os.path.join(tempfile.gettempdir(), 'world_map_%d.png' % os.getpid()); N.filepath_raw = f; N.file_format = 'PNG'; N.save(); src.image = bpy.data.images.load(f); src.image.name = 'world_map'; print('LANDSHADE', round(float(U.mean()), 3), flush=True)


# ------------------------------------------------------------------ build
only = a[2].split(',') if len(a) > 2 else None; root = empty('World')
if not only or 'land' in only: tmp = empty('Tmp', (0, 0, 0), root); terrain(root); waters(root); nature(root, tmp); caravan(root); rails(tmp); [stem(empty('Tree%d' % k, (0, 0, 9), root), k) for k in range(3)]; print('LAND', tris(root), 'tris', round(time.time() - t0, 1), 's', flush=True)
for k, f in SIGHT.items():
    if only and k not in only: continue
    x, y = D['city'][k]['at']; e = empty('L_' + k, (x, y, z_at(x, y)), root); f(e); e.scale = (1.04,) * 3; print('SIGHT', k, tris(e), 'tris', flush=True)
if not only or 'carpet' in only: carpet(root); train(root)
if mode.startswith('export'):
    q = mode.split(','); keep = tuple('L_' + k for k in SIGHT) + ('Carpet', 'Wheel') + tuple('Train%d' % i for i in range(5)) + tuple('Tree%d' % i for i in range(3))
    for o in list(descend(root)):
        for md in list(o.modifiers): bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier=md.name)
    for m in {o.data.materials[0] for o in descend(root) if o.type == 'MESH'}:              # small things need no bumps and no metal: fewer shaders in the browser
        nt = m.node_tree; bs = nt.nodes['Principled BSDF']; bs.inputs['Metallic'].default_value = 0; [nt.links.remove(l) for l in list(bs.inputs['Normal'].links)]; [nt.nodes.remove(n) for n in list(nt.nodes) if n.type == 'TEX_IMAGE' and not n.outputs['Color'].links or n.type == 'NORMAL_MAP']; [nt.nodes.remove(n) for n in list(nt.nodes) if n.type == 'TEX_IMAGE' and not n.outputs['Color'].links]
    fewer_materials(root); pops(root); [setattr(q_, 'hide_render', True) for o in list(root.children) if o.name in keep for q_ in descend(o)]; land_shade(next(o for o in descend(root) if o.type == 'MESH' and o.data.materials[0].name.startswith('world')), samples=int(q[2]) if len(q) > 2 else 64)
    for o in descend(tmp)[::-1]: bpy.data.objects.remove(o)
    for o in descend(root): o.hide_render = False
    merge_static(root, keep); orient(root, keep); n = tris(root); bake_shade(root, keep, int(q[1]) if len(q) > 1 else 1024, int(q[2]) if len(q) > 2 else 64, .5)
    R3 = lambda t: [round(v, 3) for v in t]; json.dump(dict(tree=[R3(t) for t in TREES], rail=[R3((x, y, z_at(x, y))) for x, y in spline(RAIL, 5)]), open(os.path.join(HERE, '..', 'src', 'data', 'world.json'), 'w'), separators=(',', ':'))
    export(root, os.path.join(out, 'world.glb')); print('WORLD', n, 'tris', round(time.time() - t0, 1), 's', flush=True)
else:
    _, res, smp, loc, tgt, lens = mode.split(':'); v = lambda s: tuple(float(q) for q in s.split(',')); r = res.split('x'); studio('0E8088', res=(int(r[0]), int(r[-1])), samples=int(smp), strength=.9, sun=3.0); camera(v(loc), v(tgt), float(lens)); shot(os.path.join(out, 'world.png')); print('VIEW', round(time.time() - t0, 1), 's', flush=True)
