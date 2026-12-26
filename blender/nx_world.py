"""3D map of the route, new look: relief of Uzbekistan, nine small cities of today, a high-speed line on pillars, a train, an air taxi for Iks.
usage: blender -b --factory-startup --python nx_world.py -- OUT export[,atlas,samples] | view:RESxRES[t]:samples:X,Y,Z:TX,TY,TZ:lens [only]   (t: transparent)"""
import sys, os, json, time, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, tempfile
from fl_more import *
from fl_chars import tint
from nx_kit import *
import nx_kit
from nx_cities import one_skin
from mathutils.geometry import delaunay_2d_cdt
a = sys.argv[sys.argv.index('--') + 1:]; out, mode = a[0], a[1]; t0 = time.time(); reset()
D = json.load(open(os.path.join(TEX, 'world.json'))); HF = np.load(os.path.join(TEX, 'world_h.npy')); X0, X1, Y0, Y1 = D['box']; hh, hw = HF.shape; RING = [tuple(p) for p in D['ring']]; THICK = .42; K = .215          # K: how much smaller the little cities are than the big ones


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
    R = RING[::2]; n = len(R); step = .135; pts = [Vector(p) for p in R]; rows = int((Y1 - Y0) / (step * .866)); rng = random.Random(2); near = {}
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
    E = RING[::2]; m = len(E); prof = [(0, 0), (.03, -.03), (.035, -.09), (.0, -.1), (.0, -.16), (.03, -.17), (-.1, -THICK)]; N = []       # a clean slab with a groove of light
    for i in range(m): p, q = Vector(E[i - 1]), Vector(E[(i + 1) % m]); d = (q - p).normalized(); N.append(Vector((d.y, -d.x)))
    if sum(E[i - 1][0] * E[i][1] - E[i][0] * E[i - 1][1] for i in range(m)) < 0: N = [-k for k in N]
    VV = [(E[i][0] + N[i].x * q, E[i][1] + N[i].y * q, (z_at(*E[i]) if k == 0 else 0) + z) for i in range(m) for k, (q, z) in enumerate(prof)]; w = len(prof); f_ = lambda ks: [(i * w + k, ((i + 1) % m) * w + k, ((i + 1) % m) * w + k + 1, i * w + k + 1) for i in range(m) for k in ks]
    mesh_c('Edge', VV, f_((0, 1, 2)), [lin('white2')] * len(VV), root); mesh_c('Edge', VV, f_((4, 5)), [lin(('white2', 'white2', 'white2', 'white2', 'azure', 'azure', 'ink')[i % w]) for i in range(len(VV))], root); s = mesh_c('Glow', VV, f_((3,)), [lin('7FE9FF')] * len(VV), root, led_m()); return o


def mesh_c(name, V, F, C, parent, m=None):
    o = mesh_obj(name, V, F, m or V_('paint', .6), None, 0, parent); o.data.shade_smooth(); ca = o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); o.data.color_attributes.active_color = ca
    for i, d in enumerate(ca.data): d.color = C[i]
    return o


def up(o):
    if sum(p.normal.z for p in o.data.polygons) < 0: o.data.flip_normals()


def waters(root):
    """ribbons of living water on the painted rivers and lakes"""
    for k, q in D['river'].items():
        L = [p for p in q['line']]; L = [L[0]] + [p for i, p in enumerate(L) if i % 2] + [L[-1]]; runs, cur = [], []
        for p in L:
            if inside(*p) and all(math.hypot(p[0] - r[0], p[1] - r[1]) > .06 for r in RING[::3]) and all(max(abs(p[0] - c['at'][0]), abs(p[1] - c['at'][1])) > .74 for c in D['city'].values()): cur.append(p)
            elif cur: runs.append(cur); cur = []
        if cur: runs.append(cur)
        for r in runs:
            if len(r) < 3: continue
            V = []
            for i, p in enumerate(r):
                d = Vector(r[min(i + 1, len(r) - 1)]) - Vector(r[max(i - 1, 0)]); d.normalize(); w = q['w'] * .5 * min(1, .35 + i * .08)
                for s in (-1, 1): x, y = p[0] - d.y * w * s, p[1] + d.x * w * s; V.append((x, y, z_at(*p) + .02))
            F = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(r) - 1)]; o = mesh_obj('Riv', V, F, mat('water', .12), lambda fi, vi, c: (0, 0), 0, root); up(o)
    for k, L in D['lake'].items():
        L = [p for p in L[:-1] if inside(*p)] if k == 'aral' else L[:-1]; c = [sum(p[i] for p in L) / len(L) for i in (0, 1)]; z = z_at(*c) + .03; vs, _, f, *_ = delaunay_2d_cdt([Vector(p) for p in L], [], [list(range(len(L)))], 1, 1e-6); o = mesh_obj('Lake', [(v.x, v.y, z) for v in vs], [tuple(q) for q in f], mat('water', .12), lambda fi, vi, c: (0, 0), 0, root); up(o)


def wpool(parent, P, z=.03, loc=(0, 0)): vs, _, f, *_ = delaunay_2d_cdt([Vector(p) for p in P], [], [list(range(len(P)))], 1, 1e-6); o = mesh_obj('Pool', [(v.x + loc[0], v.y + loc[1], z) for v in vs], [tuple(q) for q in f], mat('water', .12), lambda fi, vi, c: (0, 0), 0, parent); up(o); return o


free = lambda x, y, r=.85: all(max(abs(x - c['at'][0]), abs(y - c['at'][1])) > r for c in D['city'].values())


def hill(x, y, h, w, parent, rng, snow=True):
    """a small faceted mountain, cool colours"""
    n = 7; R = ((1, 0), (.7, .34), (.38, .68), (0, 1)); V = []; a0 = rng.uniform(0, 6); z0 = z_at(x, y) - .05
    for i, (q, z) in enumerate(R):
        for k in range(n if q else 1): A = 2 * pi * (k + .5 * (i % 2)) / n + a0; j = 1 + rng.uniform(-.16, .16) * (i > 0) + .16 * (k % 2) * (0 < i); V.append((w * q * j * cos(A), w * q * j * sin(A), z * h * (1 + rng.uniform(-.09, .09) * (0 < i < 3))))
    F = [t for i in range(2) for k in range(n) for t in ((i * n + k, i * n + (k + 1) % n, (i + 1) * n + k), (i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k))] + [(2 * n + k, 2 * n + (k + 1) % n, 3 * n) for k in range(n)]; Q, G_, C = [], [], []
    for f in F:
        z = sum(V[i][2] for i in f) / 3 / h; c = lin('FFFFFF') if snow and z > .5 + rng.uniform(-.07, .07) else lin('8C9CC4' if snow else 'C3C6DA') if z > .24 else lin('8CC27A' if snow else 'D9C6A0'); t = rng.uniform(.88, 1.06); G_.append(tuple(range(len(Q), len(Q) + 3))); Q += [V[i] for i in f]; C += [tuple(min(1, q * t) for q in c[:3]) + (1,)] * 3
    o = mesh_c('Hill', [(p[0] + x, p[1] + y, p[2] + z0) for p in Q], G_, C, parent); [setattr(p, 'use_smooth', False) for p in o.data.polygons]; return o


def stem(e, kind):
    """a tree of the map (0 round, 1 tall, 2 saxaul); the browser repeats it at all places"""
    if kind == 2: [ball_v(r, (x, y, .035), e, '7FA84E', 'B9D37A', (1, 1, .8), 1, 'foliage', .8, (0, 0, r * 99)) for x, y, r in ((0, 0, .048), (.06, .02, .036), (-.03, .055, .032))]; return
    tube_v([(0, 0, 0), (0, 0, .3)], .035, e, 'wood3', 5)
    for dx, dy, dz, r in [(0, 0, .42, .15), (.02, 0, .66, .13), (0, .02, .88, .085)] if kind else [(0, 0, .5, .21), (.13, .03, .42, .15), (-.1, .08, .44, .15), (.01, -.1, .4, .13)]: ball_v(r, (dx, dy, dz), e, '2F9A63' if kind else '3FAE5A', '7FD67F' if kind else 'A6E07A', (1, 1, 1.5 if kind else .9), 1, 'foliage', .7, (0, 0, dz * 7))


HILLS, TREES = [], []


def nature(root, tmp):
    rng = random.Random(5); riv = [(k, q['line'], q['w']) for k, q in D['river'].items()]
    for r in D['range']:
        L = r['line']; big = r['z'] > .3; tot = sum(math.dist(p, q) for p, q in zip(L, L[1:])); n = max(4, round(tot / (.2 if big else .26)))
        for i in range(n * 2):
            t = rng.random() * tot if i >= n else (i + .5) / n * tot; j = 0
            while j < len(L) - 2 and t > math.dist(L[j], L[j + 1]): t -= math.dist(L[j], L[j + 1]); j += 1
            u = t / math.dist(L[j], L[j + 1]); x = L[j][0] + (L[j + 1][0] - L[j][0]) * u + rng.gauss(0, r['w'] * (.32 if i < n else .7)); y = L[j][1] + (L[j + 1][1] - L[j][1]) * u + rng.gauss(0, r['w'] * (.32 if i < n else .7)); h = r['z'] * rng.uniform(.7, 1.5) * (1 if i < n else .55) + .08; w = h * rng.uniform(.46, .6) + .07
            if inside(x, y) and all(inside(x + w * .7 * cos(a_), y + w * .7 * sin(a_)) for a_ in (0, 1.57, 3.14, 4.71)) and free(x, y, .74 + w * .75) and seg_d(x, y, RAIL) > w * .8 + .12: HILLS.append((x, y, w)); hill(x, y, h, w, root, rng, r['kind'] == 's' and h > .42)
    P_ = []
    for _ in range(9000):
        if len(P_) > 190: break
        x, y = rng.uniform(X0, X1), rng.uniform(Y0, Y1)
        if not free(x, y, .8) or any(math.hypot(x - p[0], y - p[1]) < .17 for p in P_): continue
        k, d = min(((k, seg_d(x, y, L[::3] + [L[-1]]) - w * .5) for k, L, w in riv), key=lambda q: q[1])
        if d < .06 or d > .42 + (.3 if x > 4 else 0) or z_at(x, y) > .16 or not inside(x, y) or any(math.hypot(x - p[0], y - p[1]) < .13 for p in RING[::4]): continue
        if seg_d(x, y, RAIL) < .16 or any(math.hypot(x - p[0], y - p[1]) < p[2] * .8 + .08 for p in HILLS): continue
        P_.append((x, y)); s, k, q = rng.uniform(.3, .46), int(rng.random() < .42), rng.uniform(0, 6.28); TREES.append((x, y, z_at(x, y), s, q, k)); e = empty('T', (x, y, z_at(x, y)), tmp); e.scale = (s,) * 3; e.rotation_euler = (0, 0, q); stem(e, k)
    for k, (cx, cy) in {k: c['at'] for k, c in D['city'].items() if k not in ('moynoq', 'beruniy', 'navoiy')}.items():     # green edges of the paved blocks
        for i in range(26):
            t = i / 26 * 4; s_, u = int(t), (t % 1 - .5) * 1.5; x, y = [(u, -.79), (.79, u), (-u, .79), (-.79, -u)][s_]
            if rng.random() < .75 and inside(cx + x, cy + y) and seg_d(cx + x, cy + y, RAIL) > .14: s, kk, q = rng.uniform(.24, .34), int(rng.random() < .3), rng.uniform(0, 6.28); TREES.append((cx + x, cy + y, z_at(cx + x, cy + y), s, q, kk)); e = empty('T', (cx + x, cy + y, z_at(cx + x, cy + y)), tmp); e.scale = (s,) * 3; e.rotation_euler = (0, 0, q); stem(e, kk)
    n = 0
    for _ in range(4000):                 # saxaul in the desert
        if n > 46: break
        x, y = rng.uniform(-5, 4.2), rng.uniform(-1.6, 3.4)
        if inside(x, y) and free(x, y, .85) and seg_d(x, y, RAIL) > .2 and min(seg_d(x, y, L[::3] + [L[-1]]) for k, L, w in riv) > .8 and z_at(x, y) < .1: n += 1; s, q = rng.uniform(.8, 1.3), rng.uniform(0, 6.28); TREES.append((x, y, z_at(x, y), s, q, 2)); e = empty('T', (x, y, z_at(x, y)), tmp); e.scale = (s,) * 3; e.rotation_euler = (0, 0, q); stem(e, 2)
    for x, y in [(cx + .5 * cos(i * 2.4) * (.55 + .06 * i), cy + .42 * sin(i * 2.4) * (.55 + .06 * i) - .1) for cx, cy in [D['city']['moynoq']['at']] for i in range(16)]: s, q = rng.uniform(.9, 1.3), rng.uniform(0, 6.28); TREES.append((x, y, z_at(x, y), s, q, 2)); e = empty('T', (x, y, z_at(x, y)), tmp); e.scale = (s,) * 3; stem(e, 2)


# ------------------------------------------------------------------ nine small cities: built with the big kit, then made five times smaller
def bt(e, x, y, w, d, h, tint='sky', c='white2', kind='G', rot=0, f=None, rows=1, r=.12, lc=None, fh=.3, bay=.26):
    """a plain tower with a line of light on the roof"""
    P = rrect(w, d, r, 2); loft(P, h, e, kind, (x, y, 0), f, rows, bay, fh, c, tint, 'white2', rot=rot)
    if lc: s = f(1)[0] if f else 1; edge(turn(P, rot + (f(1)[1] if f else 0), 0, 0, s * 1.02), h + .03, e, lc, .035, (x, y, 0))


def tile(e, k):
    """the ground of a city: a low rounded square; on the narrow parts of the land it stands over the sea like a pier"""
    q = D['city'][k]['half'] / K; P = rrect(q * 2, q * 2, 1.0, 6); c = dict(navoiy='sandl', moynoq='F6EBCF', beruniy='A9DC7F').get(k, 'EDF1F8'); slab(P, -.42, .0, 'white2', e, bottom=True, top=False); mesh_v('Top', [(x, y, .0) for x, y in P], [tuple(range(len(P)))], c, e, m='pave' if c == 'EDF1F8' else 'grass' if k == 'beruniy' else 'paint', rough=.75, sm=0); slab(off(P, .07), -.4, -.12, 'azure', e, bottom=False, top=True)


def turb(e, x, y, R, H, n):
    """mast; the rotor is a node of its own and turns in the browser"""
    m = turbine(e, x, y, R, H, 'Mast%d' % n); return m


def s_toshkent(e):
    tower_sail(e, -.9, 1.3, 7.0, 1.3, 'sky', .25); tv_tower(e, 2.55, 1.9, 7.6); arena(e, -2.05, -1.15, 1.05, .3); new_dome(e, 1.15, -1.25, 1.0, .1)
    for q in ((.75, 1.75, .95, .8, 4.2, 'teal', 'white2', 'G', .2, '8CF5E6'), (-2.55, 1.0, .9, .8, 3.2, 'dark', 'white2', 'B', -.1, 'FFE1A0'), (-2.4, 2.35, .9, .7, 4.0, 'ice', 'white2', 'G', .1, '9FF0FF'), (2.6, .1, .9, .7, 2.2, 'gold', 'warm', 'V', .1, 'FFE1A0'), (.55, 2.75, .8, .7, 2.9, 'sky', 'white2', 'B', 0, None), (-.35, -.45, .7, .6, 1.5, 'sky', 'white2', 'G', .1, None)): bt(e, *q[:5], q[5], q[6], q[7], q[8], lc=q[9])


def s_andijon(e):
    for i, (x, y, h, c) in enumerate(((-2.5, 2.1, 2.7, 'coral'), (-1.3, 2.35, 3.3, 'sun'), (0, 2.3, 2.6, 'azure'), (1.3, 2.4, 3.5, 'mint'), (2.55, 2.0, 2.8, 'coral'), (-2.6, .75, 2.1, 'azure'), (2.65, .7, 2.2, 'sun'))): house(e, x, y, .95, .7, h, rot=.06 * (-1) ** i, c2=c, fh=.3, bay=.28, balc=False)
    store_ = lens_hall(e, 0, .35, 2.7, 1.2, .75, 0, 'white2', 'ice', .4)
    for i in range(3):
        for j in range(3): car(('azure', 'sun', 'coral')[i], e, (-1.35 + j * .85, -.95 - i * .62, .03), 0, 1.35, 'SCar')


def s_navoiy(e):
    for i in range(4): panel_row(e, 'Pn', -1.0, -2.1 + i * 1.02, 6, .42, .52, .74, 28)
    P = ell(1.15, 1.15, 20); slab(off(P, .22), 0, .22, 'white2', e, (1.75, -.3, 0)); slab(P, .22, 1.5, 'azure', e, (1.75, -.3, 0), m='gloss', rough=.2); slab(P, 1.5, 2.5, 'sun', e, (1.75, -.3, 0), m='gloss', rough=.2); slab(off(P, .12), 2.5, 2.72, 'white2', e, (1.75, -.3, 0)); edge(off(P, .08), 1.5, e, 'FFF3C4', .05, (1.75, -.3, 0)); [tube_v([(1.75 + .66 * cos(t), -.3 + .66 * sin(t), .2), (1.75 + .66 * cos(t), -.3 + .66 * sin(t), 2.6)], .04, e, 'white2', 6) for t in (.5, 1.55, 2.6, 3.65, 4.7, 5.75)]
    pylon(e, 1.7, 1.9, 2.7); pylon(e, -.4, 2.35, 2.7); bt(e, .7, 1.2, 1.3, .7, .7, 'dark', kind='B')


def s_beruniy(e):
    for n, (x, y, R, H) in enumerate(((-1.9, .5, 1.55, 3.7), (.1, 1.5, 1.75, 4.2), (1.95, .1, 1.5, 3.6), (.0, -1.5, 1.2, 2.9))): turb(e, x, y, R, H, n)
    greenhouse(e, -2.0, -1.7, 1.7, .8, .5); greenhouse(e, 1.9, -1.75, 1.7, .8, .5)


def s_buxoro(e):
    wave_hall(e, 0, 1.0, 4.6, 1.5, .85, 5, 0, 'white2', 'E9C29A', 'gold'); tower_round(e, 2.4, 2.4, .34, 4.4, 'gold', 'warm', 9, .0, 'FFE1A0'); bt(e, -2.3, 2.5, 1.0, .8, 3.1, 'gold', 'warm', 'B', .1, lc='FFE1A0'); bt(e, -.6, 2.7, 1.0, .7, 2.3, 'sky', 'white2', 'G', 0, lc='FFE1A0'); bt(e, .95, 2.75, .8, .7, 2.8, 'dark', 'warm', 'V', 0)
    for i in range(-3, 4): P = ell(.34, .34, 12); slab(P, 0, .05, 'azure', e, (i * .62, -1.25, 0)); edge(P, .06, e, '7FE9FF', .03, (i * .62, -1.25, 0))


def s_xiva(e):
    P = ell(1.5, 1.5, 20); slab(P, 0, .5, 'white2', e, (.35, -.1, 0)); tube_v([(.35, -.1, .4), (.35, -.1, 5.4)], .17, e, 'white2', 10); slab(ell(1.3, 1.3, 20), 3.6, 4.1, 'azure', e, (.35, -.1, 0), m='gloss', rough=.2); slab(ell(1.5, 1.5, 20), 4.1, 4.25, 'white2', e, (.35, -.1, 0)); edge(ell(1.4, 1.4, 20), 3.6, e, 'FFD98A', .05, (.35, -.1, 0)); tube_v([(.35, -.1, 5.3), (.35, -.1, 6.6)], .06, e, 'coral', 6)
    terraces(e, -2.1, 1.7, 2.0, 1.1, 5, .34, .05, 'white2', 'teal'); hotel_arc(e, 1.9, 2.4, 2.2, .6, 34, 2.6, -.1, 'teal', cut=.1); amphi(e, 2.1, -1.3, 1.0, 4)


def s_samarqand(e):
    hotel_arc(e, -1.75, 1.9, 2.3, .62, 36, 3.6, .12, 'sky', cut=.3); hotel_arc(e, 1.75, 1.9, 2.3, .62, 36, 3.6, -.12, 'sky', cut=.3); tower_twist(e, 0, 2.7, 5.2, .95, 70, 'teal', n=10); terraces(e, -2.7, .35, 1.5, .8, 5, .26, .1, 'white2', 'teal'); book_hall(e, 2.6, .45, .75, -.1); lens_hall(e, 0, .85, 2.3, 1.0, .6, 0)
    L = [(x - .0, y - 1.15) for x, y in ell(5.6, 1.5, 34, 3.2)]; slab(off(L, .12), 0, .035, 'white2', e); wpool(e, L, .05)
    A = [(-1.15 + 2.3 * i / 18, -1.15, .06 + 2.3 * (1 - (2 * i / 18 - 1) ** 2)) for i in range(19)]; paint(tube('Arc', A, .085, led_m(), 6, e), 'A9ECFF')


def s_yangitosh(e):
    C = ('coral', 'sun', '19B8B0')
    for i in range(3):
        for j in range(3):
            for k in range(3 - (i == 2 and j == 0)): box_v((.62, .62, .62), (-.66 + i * .66, -1.35 + j * .66, .34 + k * .66), e, C[k], .06, m='gloss', rough=.25)
    c1 = crane(e, -1.9, .35, 5.2, 3.0, .5, 'sun', 'Boom0'); c2 = crane(e, 2.2, 1.9, 6.0, 3.0, 2.5, 'coral', 'Boom1'); frame_house(e, -2.2, 1.9, 1.3, .9, 8, .34, .1, 4, c2='sun'); frame_house(e, 2.3, -.5, 1.1, .8, 6, .34, -.1, 3, c2='coral')
    tower_round(e, .2, 1.8, .55, 5.4, 'ice', n=10); bt(e, -.95, 2.75, .9, .8, 4.6, 'teal', 'white2', 'G', .2, lambda q: (1, .9 * q, 0, 0), 8, lc='8CF5E6'); bt(e, 1.25, 2.7, .9, .7, 3.6, 'sky', 'white2', 'B', 0, lc='FFE1A0')


def s_moynoq(e):
    L = [(x - .55, y - .95) for x, y in ell(4.3, 1.9, 26, 2.2)]; wpool(e, L, .05); trawler(e, 'ShipA', (-.35, .45, .12), -.35, 1.55, tilt=(3, 5)); trawler(e, 'ShipB', (-1.4, -1.0, .1), .5, 1.1, 'F2A93B', '1F9AA6', 3)
    for k in range(5): P = ell(.8 - k * .1, .8 - k * .1, 14); slab(P, .15 + k * .62, .15 + (k + 1) * .62, 'white2' if k % 2 else 'coral', e, (1.9, .85, 0))
    slab(ell(.8, .8, 14), 3.25, 3.36, 'white2', e, (1.9, .85, 0)); slab(ell(.42, .42, 12), 3.36, 3.8, 'FFE28A', e, (1.9, .85, 0), m='led', rough=.4); slab(ell(.6, .6, 12), 3.8, 3.95, 'coral', e, (1.9, .85, 0)); yurt2(e, 2.1, -1.2, 1.5); yurt2(e, 1.0, -1.9, 1.2, c2='azure')


SIGHT = dict(toshkent=s_toshkent, andijon=s_andijon, navoiy=s_navoiy, beruniy=s_beruniy, buxoro=s_buxoro, xiva=s_xiva, samarqand=s_samarqand, yangitosh=s_yangitosh, moynoq=s_moynoq)


# ------------------------------------------------------------------ the line, the train, the air taxi
RAIL = [(8.75, -1.7), (7.9, -1.74), (7.25, -1.45), (6.95, -.98), (6.3, -.88), (5.95, -1.2), (5.5, -1.52), (4.8, -1.56), (4.25, -1.4), (3.7, -1.2), (2.9, -1.2), (1.9, -1.17), (.75, -1.16), (-.3, -1.17), (-1.3, -1.2), (-1.95, -1.0), (-2.5, -.45), (-3.05, -.02), (-3.3, .45), (-3.22, 1.0), (-3.22, 1.6), (-3.4, 2.1), (-3.95, 2.42), (-4.7, 2.44), (-5.5, 2.46)]


def rail_z(p): return z_at(*p) + .17


def line_(root):
    """a light viaduct: a deck, two lines of light, pillars"""
    L = spline(RAIL, 14); out_ = [L[0]]; acc = 0
    for p, q in zip(L, L[1:]):
        acc += math.dist(p, q)
        if acc > .1: out_.append(q); acc = 0
    Z = [rail_z(p) for p in out_]; n = len(out_); Z = [sum(Z[max(0, i - 6):i + 7]) / len(Z[max(0, i - 6):i + 7]) for i in range(n)]; N = [(lambda d: (d.y, -d.x))((Vector(out_[min(i + 1, n - 1)]) - Vector(out_[max(0, i - 1)])).normalized()) for i in range(n)]
    prof = [(-.062, .0), (-.062, .028), (.062, .028), (.062, .0), (.026, -.026), (-.026, -.026)]; m = len(prof); V = [(p[0] + q[0] * x, p[1] + q[1] * x, z + h) for p, q, z in zip(out_, N, Z) for x, h in prof]; F = [(i * m + k, i * m + (k + 1) % m, (i + 1) * m + (k + 1) % m, (i + 1) * m + k) for i in range(n - 1) for k in range(m)]; o = mesh_c('Deck', V, F, [lin('white2' if i % m not in (4, 5) else 'C9D4EA') for i in range(len(V))], root); [setattr(p, 'use_smooth', False) for p in o.data.polygons]; bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()
    for s in (-1, 1): led([(p[0] + q[0] * .066 * s, p[1] + q[1] * .066 * s, z + .022) for p, q, z in zip(out_, N, Z)][::2], .009, '5FE3FF', root, 4)
    for i in range(3, n, 5): p, z = out_[i], Z[i]; tube_v([(p[0], p[1], z_at(*p) - .02), (p[0], p[1], z - .02)], .022, root, 'white2', 6)
    return [(p[0], p[1], z) for p, z in zip(out_, Z)]


def train(root):
    """five coaches of a high-speed train; every coach runs along the line in the browser"""
    for i in range(5):
        e = empty('Train%d' % i, (0, 0, 3), root); end = i in (0, 4); V = []; prof = [(-.055, .015), (-.06, .06), (-.048, .112), (0, .126), (.048, .112), (.06, .06), (.055, .015)]; X = [-.15, -.05, .05, .15] if not end else [-.15, -.02, .1, .18, .235]
        for k, x in enumerate(X):
            q = 1 if not end else (1, 1, .84, .46, .12)[k]
            for y, z in prof: V.append((x if i != 4 else -x, y * (.55 + .45 * q), .015 + (z - .015) * q))
        m = len(prof); F = [(k * m + j, (k + 1) * m + j, (k + 1) * m + j + 1, k * m + j + 1) for k in range(len(X) - 1) for j in range(m - 1)] + [tuple(range(m)), tuple((len(X) - 1) * m + j for j in range(m))]; paint(mesh_obj('co', V, F, V_('gloss', .22), None, 50, e), 'white2'); s0 = 0 if not end else (-.04 if i != 4 else .04)
        for s in (-1, 1): box_v((.27 if not end else .2, .006, .03), (s0, s * .0575, .076), e, 'ink', .002, m='gloss', rough=.22); box_v((.29 if not end else .23, .006, .014), (s0, s * .0605, .04), e, 'azure', .002, m='gloss', rough=.22)
        if end: box_v((.012, .05, .014), ((.2 if i != 4 else -.2), 0, .05), e, 'FFF3C4', .002, m='led')


def taxi(root):
    """the air taxi: a round deck with four rings and rotors"""
    e = empty('Taxi', (0, 0, 4), root); P = ell(1.06, 1.06, 32); slab(P, -.07, 0, 'azure', e, m='gloss', rough=.22); slab(off(P, .03), -.1, -.055, 'white2', e, m='gloss', rough=.2); slab(ell(.86, .86, 32), 0, .012, 'white2', e); slab(ell(.7, .7, 32), .012, .02, 'sun', e); edge(off(P, .035), -.078, e, '7FE9FF', .012)
    [box_v((.3, .05, .012), (0, 0, .024), e, 'ink', .004, (0, 0, s * pi / 4)) for s in (-1, 1)]          # the letter x on the deck
    for k in range(4):
        t = pi / 4 + k * pi / 2; c = (.86 * cos(t), .86 * sin(t)); tube_v([(.42 * cos(t), .42 * sin(t), -.05), (c[0], c[1], -.04)], .035, e, 'white2', 6); R = ell(.56, .56, 22)
        V = [(x * q + c[0], y * q + c[1], z) for z in (-.09, .03) for q in (1, .9) for x, y in R]; n = 22; F = [(i, (i + 1) % n, n * 2 + (i + 1) % n, n * 2 + i) for i in range(n)] + [(n + (i + 1) % n, n + i, n * 3 + i, n * 3 + (i + 1) % n) for i in range(n)] + [(n * 2 + i, n * 2 + (i + 1) % n, n * 3 + (i + 1) % n, n * 3 + i) for i in range(n)]; mesh_v('Ring', V, F, 'white2', e, m='gloss', rough=.22); edge([(x + c[0], y + c[1]) for x, y in R], -.07, e, ('7FE9FF', '7FE9FF', 'FF6B57', '8CF58C')[k], .012); tube_v([(c[0], c[1], -.06), (c[0], c[1], .0)], .03, e, 'ink', 8)
        r = empty('Fan%d' % k, (c[0], c[1], .004), e); [box_v((.46, .045, .008), (0, 0, 0), r, 'ink', .003, (0, 0, q)) for q in (0, pi / 2)]


POPS = {}


def pops(root):
    """moments when the things of the map grow"""
    rng = random.Random(4); bpy.context.view_layer.update(); order = {k: i for i, k in enumerate(SIGHT)}
    for top in root.children:
        obs = [o for o in descend(top) if o.type == 'MESH']; nm = top.name.split('.')[0]
        if not obs or nm == 'Tmp': continue
        if nm in ('Land', 'Edge', 'Glow', 'Riv', 'Lake', 'Deck', 'Led') or nm.startswith(('Taxi', 'Train', 'Tree')): v = (0, 0, 0, 0)
        elif nm.startswith('L_'): v = (0, 0, 0, .9 + .16 * order[nm[2:]])
        else: P_ = [o.matrix_world @ Vector(c) for o in obs for c in o.bound_box]; lo, hi = [[f(p[i] for p in P_) for i in range(3)] for f in (min, max)]; x, y = (lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2; v = (x, y, lo[2], .35 + .11 * math.hypot(x - .4, y + .6) + rng.uniform(0, .25))
        for o in obs:
            if o.data.users > 1: o.data = o.data.copy()
            pop_attr(o.data, v)


def land_shade(o, size=1280, samples=96):
    """soft contact shadows of the relief, the cities and the trees go into the painted surface"""
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = samples; w = sc.world or bpy.data.worlds.new('W'); sc.world = w; w.light_settings.distance = .5; h = round(size * (Y1 - Y0) / (X1 - X0)); im = bpy.data.images.new('land_ao', size, h); im.colorspace_settings.name = 'Non-Color'; im.generated_color = (1, 1, 1, 1)
    m = o.data.materials[0]; nt = m.node_tree; t = nt.nodes.new('ShaderNodeTexImage'); t.image = im; [setattr(n, 'select', False) for n in nt.nodes]; t.select = True; nt.nodes.active = t; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.bake(type='AO', margin=6, use_clear=True); nt.nodes.remove(t)
    A = np.empty(size * h * 4, 'float32'); im.pixels.foreach_get(A); A = A.reshape(h, size, 4)[..., 0]; A = (A * 2 + np.roll(A, 1, 0) + np.roll(A, -1, 0) + np.roll(A, 1, 1) + np.roll(A, -1, 1)) / 6; A = np.clip((A - .05) / .9, 0, 1) ** .8
    src = next(n for n in nt.nodes if n.type == 'TEX_IMAGE'); B = src.image; W, H = B.size; C = np.empty(W * H * 4, 'float32'); B.pixels.foreach_get(C); C = C.reshape(H, W, 4); yy = np.clip((np.arange(H) + .5) * h / H - .5, 0, h - 1.001); xx = np.clip((np.arange(W) + .5) * size / W - .5, 0, size - 1.001); j, i = yy.astype(int), xx.astype(int); q, p = (yy - j)[:, None], (xx - i)[None]; U = (A[j][:, i] * (1 - p) + A[j][:, i + 1] * p) * (1 - q) + (A[j + 1][:, i] * (1 - p) + A[j + 1][:, i + 1] * p) * q; U = U[..., None]
    C[..., :3] *= (.62 + .38 * U) * (1 - np.array([.10, .05, -.04]) * (1 - U)); N = bpy.data.images.new('world_map', W, H); N.pixels.foreach_set(C.ravel()); N.update(); f = os.path.join(tempfile.gettempdir(), 'world_map_%d.png' % os.getpid()); N.filepath_raw = f; N.file_format = 'PNG'; N.save(); src.image = bpy.data.images.load(f); src.image.name = 'world_map'; print('LANDSHADE', round(float(U.mean()), 3), flush=True)


# ------------------------------------------------------------------ build
only = a[2].split(',') if len(a) > 2 else None; root = empty('World'); WAY = []
if not only or 'land' in only: tmp = empty('Tmp', (0, 0, 0), root); terrain(root); waters(root); nature(root, tmp); WAY = line_(root); [stem(empty('Tree%d' % k, (0, 0, 9), root), k) for k in range(3)]; print('LAND', tris(root), 'tris', round(time.time() - t0, 1), 's', flush=True)
for k, f in SIGHT.items():
    if only and k not in only: continue
    x, y = D['city'][k]['at']; e = empty('L_' + k, (x, y, z_at(x, y)), root); tile(e, k); f(e); e.scale = (K,) * 3; print('SIGHT', k, tris(e), 'tris', flush=True)
if not only or 'taxi' in only: taxi(root); train(root)
if mode.startswith('export'):
    q = mode.split(','); turning = tuple(o.name for o in descend(root) if re.fullmatch(r'Mast\dR|Boom\dA|Fan\d', o.name)); keep = tuple('L_' + k for k in SIGHT) + ('Taxi',) + tuple('Train%d' % i for i in range(5)) + tuple('Tree%d' % i for i in range(3)) + turning; print('TURN', turning, flush=True)
    for o in list(descend(root)):
        for md in list(o.modifiers): bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier=md.name)
    for m in {o.data.materials[0] for o in descend(root) if o.type == 'MESH' and o.data.materials[0].name.startswith(('world', 'terrain', 'water'))}:
        nt = m.node_tree; bs = nt.nodes['Principled BSDF']; bs.inputs['Metallic'].default_value = 0; [nt.links.remove(l) for l in list(bs.inputs['Normal'].links)]; [nt.nodes.remove(n) for n in list(nt.nodes) if n.type == 'TEX_IMAGE' and not n.outputs['Color'].links or n.type == 'NORMAL_MAP']; [nt.nodes.remove(n) for n in list(nt.nodes) if n.type == 'TEX_IMAGE' and not n.outputs['Color'].links]
    fewer_materials(root); one_skin(root); pops(root); tops = tuple(k for k in keep if k not in turning); [setattr(q_, 'hide_render', True) for o in list(root.children) if o.name in tops for q_ in descend(o)]; land_shade(next(o for o in descend(root) if o.type == 'MESH' and o.data.materials[0].name.startswith('world')), samples=int(q[2]) if len(q) > 2 else 64)
    for o in descend(tmp)[::-1]: bpy.data.objects.remove(o)
    for o in descend(root): o.hide_render = False
    print('BEFORE', round(time.time() - t0, 1), flush=True); merge_static(root, keep); orient(root, keep); n = tris(root); bake_shade(root, keep, int(q[1]) if len(q) > 1 else 1024, int(q[2]) if len(q) > 2 else 64, .2, ('led',), True)
    R3 = lambda t: [round(v, 3) for v in t]; json.dump(dict(tree=[R3(t) for t in TREES], rail=[R3(p) for p in WAY[::3] + [WAY[-1]]], at={k: R3((*c['at'], z_at(*c['at']), c['half'])) for k, c in D['city'].items()}, pin={k: R3(c['pin']) for k, c in D['city'].items()}), open(os.path.join(HERE, '..', 'src', 'data', 'world.json'), 'w'), separators=(',', ':'))
    export(root, os.path.join(out, 'world.glb'), colours='ACTIVE'); print('WORLD', n, 'tris', round(time.time() - t0, 1), 's', flush=True)
else:
    _, res, smp, loc, tgt, lens = mode.split(':'); v = lambda s: tuple(float(q) for q in s.split(',')); r = res.rstrip('t').split('x'); daylight((int(r[0]), int(r[-1])), int(smp), transparent=res.endswith('t')); camera(v(loc), v(tgt), float(lens)); shot(os.path.join(out, 'world.png')); print('VIEW', tris(root), round(time.time() - t0, 1), 's', flush=True)
