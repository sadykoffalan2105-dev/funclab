"""FuncLab 7-9: ornaments and tile textures, generated from formulas (numpy + Pillow).
The rim of every city plate is drawn with the graph of the function studied in that city."""
import sys, os
import numpy as np
from PIL import Image

OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), 'tex')
ONLY = set(sys.argv[2].split(',')) if len(sys.argv) > 2 else None
os.makedirs(OUT, exist_ok=True)

C = dict(white=(247, 245, 238), cobalt=(24, 54, 146), deep=(15, 31, 88), turq=(20, 160, 166), aqua=(126, 210, 207),
         saffron=(245, 178, 46), anor=(203, 40, 64), sand=(224, 189, 140), brick=(196, 152, 104), clay=(232, 205, 163),
         black=(30, 30, 38))
C = {k: np.array(v, float) / 255 for k, v in C.items()}


class Img:
    def __init__(s, w, h, base):
        s.a = np.ones((h, w, 3)) * C[base]

    def paint(s, mask, col):
        c = C[col] if isinstance(col, str) else col
        m = np.clip(mask, 0, 1)[..., None]
        s.a = s.a * (1 - m) + c * m

    def save(s, name, size):
        im = Image.fromarray((np.clip(s.a, 0, 1) * 255).astype('uint8')).resize(size, Image.LANCZOS)
        im.save(os.path.join(OUT, name + '.png'))
        print('tex', name, size, flush=True)


def edge(d, w):
    """1 where d<0 with an antialiased border of width w"""
    return np.clip(0.5 - d / w, 0, 1)


def band(x, a, b, w):
    return edge(a - x, w) * edge(x - b, w)


def curve(u, v, f, th, w, asp=1.2, lo=-1, hi=1):
    """brush stroke along v=f(u); thickness swells in the middle like a real brush"""
    e = 1e-3
    with np.errstate(all='ignore'):
        y = f(u); dy = (f(u + e) - f(u - e)) / (2 * e)
        d = np.abs(v - y) / np.sqrt(1 + (dy / asp) ** 2)
    d = np.nan_to_num(d, nan=9, posinf=9, neginf=9)
    t = th * (0.75 + 0.45 * np.cos(np.pi * (v - 0.5)))
    return edge(d - t, w) * ((u >= lo) & (u <= hi))


def dots(u, v, cu, cv, r, w, asp=1.2):
    return edge(np.hypot((u - cu) * asp / 2 * 1.0, v - cv) - r, w)


def plate(key, n, motif, S=1536, size=768):
    ax = (np.arange(S) + 0.5) / S * 2 - 1
    x, y = np.meshgrid(ax, -ax)
    r = np.hypot(x, y); th = np.arctan2(y, x)
    im = Img(S, S, 'white')
    px = 2 / S * 1.6
    # sector coordinates
    k = (th / (2 * np.pi) * n) % 1.0
    idx = np.floor((th / (2 * np.pi) * n) % n).astype(int)
    u = k * 2 - 1
    r0, r1 = 0.735, 0.922
    v = (r - r0) / (r1 - r0)
    w = px / (r1 - r0) * 1.2
    zone = (v > -0.02) & (v < 1.02)          # only the pixels of the rim are computed
    layer = Img(int(zone.sum()), 1, 'white'); layer.a = layer.a[0]
    motif(layer, u[zone], v[zone], w, idx[zone])
    im.a[zone] = layer.a
    im.paint(band(r, 0.955, 0.999, px), 'cobalt')
    im.paint(band(r, 0.930, 0.941, px), 'turq')
    m = 72
    kk = ((th / (2 * np.pi) * m) % 1.0 - 0.5) * 2 * np.pi / m * 0.977
    im.paint(edge(np.hypot(kk, r - 0.977) - 0.0085, px), 'white')
    im.paint(band(r, 0.721, 0.728, px), 'turq')
    im.paint(band(r, 0.680, 0.712, px), 'cobalt')
    im.save('plate_' + key, (size, size))


# ---- motifs: each one is the graph of the city's function ----
def m_toshkent(L, u, v, w, i):           # a mapping: every x gets exactly one y
    h = np.array([.34, .62, .86, .5])[i % 4]
    L.paint(band(np.abs(u), -1, .075, w) * (v < h) * (v > .02), 'cobalt')
    L.paint(dots(u, v, 0, h, .15, w), np.array([C['turq'], C['anor'], C['saffron'], C['cobalt']])[i % 4])
    L.paint(dots(u, v, 0, h, .055, w), 'white')
    L.paint(dots(np.abs(u), v, 1, .12, .05, w), 'turq')


def m_margilon(L, u, v, w, i):           # y = kx, three slopes from one origin
    a = np.abs(u)
    for k, c, t in ((.98, 'cobalt', .05), (.62, 'turq', .042), (.3, 'anor', .034)):
        L.paint(curve(a, v, lambda q, k=k: k * q + .01, t, w), c)
    L.paint(dots(a, v, 1, .985, .06, w), 'saffron')
    L.paint(dots(u, v, 0, .62, .075, w), 'turq'); L.paint(dots(u, v, 0, .62, .03, w), 'white')
    L.paint(dots(u, v, 0, .86, .035, w), 'cobalt')


def m_raboti(L, u, v, w, i):             # y = kx + b, parallel shifts
    for b, c, t in ((-.42, 'cobalt', .045), (0.02, 'turq', .06), (.46, 'cobalt', .045)):
        for q in (-1, 0, 1):
            L.paint(curve(u + 2 * q, v, lambda z, b=b: .5 * z + .48 + b, t, w, lo=-9, hi=9), c)
    L.paint(dots(u, v, 0, .73, .055, w), 'saffron'); L.paint(dots(u, v, 0, .26, .055, w), 'anor')


def m_urganch(L, u, v, w, i):            # y = k/x, two branches in a cross
    q = (v - .5) * 2
    for k, c, t in ((.07, 'cobalt', .034), (.26, 'turq', .028)):
        for s in (1, -1):
            L.paint(curve(u, v, lambda z, k=k, s=s: .5 + s * k / 2 / np.where(np.abs(z) < 1e-3, 1e-3, z), t, w), c)
    L.paint(dots(np.abs(u), v, .62, .86, .055, w), 'saffron')
    L.paint(dots(np.abs(u), v, .62, .14, .055, w), 'anor')


def m_buxoro(L, u, v, w, i):             # y = |x|, chevrons
    for b, c, t in ((-.02, 'cobalt', .042), (.22, 'turq', .034), (.42, 'cobalt', .026)):
        L.paint(curve(u, v, lambda z, b=b: .62 * np.abs(z) + b, t, w), c)
    L.paint(dots(u, v, 0, .74, .07, w), 'saffron')
    L.paint(dots(np.abs(u), v, 1, .16, .05, w), 'anor')


def m_xiva(L, u, v, w, i):               # y = sqrt(x), feathers
    a = np.abs(u)
    leaf = lambda z, s: s * np.sqrt(np.clip(z, 0, None))
    fill = edge(v - leaf(1 - a, .96), w) * edge(leaf(1 - a, .7) - v, w)
    L.paint(fill, 'turq')
    L.paint(curve(a, v, lambda z: leaf(1 - z, .98), .032, w), 'cobalt')
    L.paint(curve(a, v, lambda z: leaf(1 - z, .52), .026, w), 'cobalt')
    L.paint(dots(u, v, 0, .2, .075, w), 'anor'); L.paint(dots(u, v, 0, .2, .03, w), 'white')


def m_samarqand(L, u, v, w, i):          # y = ax^2 + c, nested parabolas
    f = lambda z, a, c: c - a * z * z
    L.paint(edge(v - f(u, .95, .96), w) * edge(f(u, 1.5, .74) - v, w), 'cobalt')
    L.paint(curve(u, v, lambda z: f(z, 1.9, .6), .03, w), 'turq')
    L.paint(edge(v - f(u, 3.2, .4), w), 'saffron')
    L.paint(dots(np.abs(u), v, 1, .55, .07, w), 'turq'); L.paint(dots(np.abs(u), v, 1, .82, .045, w), 'anor')


def m_shahrisabz(L, u, v, w, i):         # y = x^3, interlaced S-curves
    L.paint(curve(u, v, lambda z: .5 + .46 * z ** 3, .062, w), 'cobalt')
    L.paint(curve(u, v, lambda z: .5 - .46 * z ** 3, .052, w), 'turq')
    d = np.maximum(np.abs(u) * .6, np.abs(v - .5))
    L.paint(edge(np.maximum(np.abs(u) * .6, np.abs(v - .82)) - .075, w), 'saffron')
    L.paint(edge(np.maximum(np.abs(u) * .6, np.abs(v - .18)) - .075, w), 'anor')


def m_moynoq(L, u, v, w, i):             # waves of the vanishing sea
    for b, c, t in ((.2, 'cobalt', .045), (.44, 'turq', .036), (.66, 'turq', .024), (.84, 'aqua', .016)):
        L.paint(curve(u, v, lambda z, b=b: b + .085 * np.cos(np.pi * z), t, w), c)
    L.paint(dots(u, v, 0, .955, .035, w), 'anor')


PLATES = dict(toshkent=(32, m_toshkent), margilon=(24, m_margilon), raboti=(22, m_raboti), urganch=(20, m_urganch),
              buxoro=(24, m_buxoro), xiva=(24, m_xiva), samarqand=(22, m_samarqand), shahrisabz=(22, m_shahrisabz),
              moynoq=(26, m_moynoq))


def tiles():                              # star-and-cross tiling, the classic of Samarkand
    S = 1024; rep = 2
    a = (np.arange(S) + .5) / S * 2 * rep
    x, y = np.meshgrid(a, a); x = (x % 2) - 1; y = (y % 2) - 1
    w = 2 * rep / S * 1.8; s = np.sqrt(.5)
    im = Img(S, S, 'cobalt')
    d = np.minimum(np.maximum(np.abs(x), np.abs(y)) - s, (np.abs(x) + np.abs(y) - 1) * s)
    im.paint(edge(d, w), 'turq')
    im.paint(edge(np.abs(d) - .028, w), 'white')
    r = np.hypot(x, y); t = np.arctan2(y, x)
    im.paint(edge(r - (.30 + .10 * np.cos(8 * t)), w), 'white')
    im.paint(edge(r - (.19 + .05 * np.cos(8 * t)), w), 'cobalt'); im.paint(edge(r - .075, w), 'saffron')
    cx, cy = 1 - np.abs(x), 1 - np.abs(y); rc = np.hypot(cx, cy); tc = np.arctan2(cy, cx)
    im.paint(edge(rc - (.17 + .07 * np.cos(4 * tc)), w), 'aqua'); im.paint(edge(rc - .06, w), 'white')
    im.save('tiles', (512, 512))


def ikat(name='ikat', ground='anor', ring=('cobalt', 'saffron', 'anor'), side='turq', seed=7):   # khan-atlas: feathered edges run along the warp
    W, H = 1024, 1024
    rng = np.random.default_rng(seed)
    u = (np.arange(W) + .5) / W; v = (np.arange(H) + .5) / H
    jit = np.convolve(rng.normal(0, 1, W + 8), np.ones(3) / 3, 'same')[4:-4] * .012
    U, V = np.meshgrid(u, v); V = (V + jit[None, :]) % 1.0
    cu = (U * 2) % 1.0 * 2 - 1; col = np.floor(U * 2).astype(int)
    vv = (V * 2 + .5 * col) % 1.0 * 2 - 1
    im = Img(W, H, ground); w = .03
    d = np.abs(cu) ** 1.35 * 1.05 + np.abs(vv) ** 1.7
    for lim, c in ((.92, 'white'), (.80, ring[0]), (.60, 'white'), (.50, ring[1]), (.27, ring[2]), (.12, 'white')):
        im.paint(edge(d - lim, w), c)
    k = np.abs(np.abs(cu) - 1); kv = np.abs(((vv + 1) % 2) - 1)
    d2 = k * 2.6 + np.abs(np.abs(vv) - 1) * 1.5
    for lim, c in ((.62, 'white'), (.50, side), (.26, 'white'), (.16, 'deep')):
        im.paint(edge(d2 - lim, w), c)
    im.a *= (1 - .05 * (np.sin(U * W * np.pi / 2) > 0)[..., None])
    im.save(name, (512, 512) if name == 'ikat' else (320, 320))


def brick():                              # hazorbof brickwork with glazed diagonals
    S = 1024; nx, ny = 8, 16
    a = (np.arange(S) + .5) / S
    x, y = np.meshgrid(a, a); row = np.floor(y * ny).astype(int)
    xs = x * nx + .5 * (row % 2); col = np.floor(xs).astype(int) % nx
    fx, fy = xs % 1, (y * ny) % 1
    rng = np.random.default_rng(3); tone = rng.uniform(-.05, .05, (ny, nx))[row % ny, col]
    im = Img(S, S, 'brick')
    m = band(fx, .035, .965, .02) * band(fy, .07, .93, .04)
    im.paint(m, 'sand'); im.a += (tone * m)[..., None]
    g = ((col + row // 2) % 4 == 0) | ((col - (row + 1) // 2) % 4 == 0)
    im.paint(m * g, 'turq')
    im.save('brick', (512, 512))


def minaret(name, seq):                   # belts of ornament around a minaret
    W, H = 512, 2048
    u = (np.arange(W) + .5) / W; v = 1 - (np.arange(H) + .5) / H
    U, V = np.meshgrid(u, v)
    im = Img(W, H, 'sand'); tot = sum(s[0] for s in seq); y0 = 0
    for h, base, fg, kind, n in seq:
        a, b = y0 / tot, (y0 + h) / tot; y0 += h
        z = (V >= a) & (V < b); q = (V - a) / (b - a); p = (U * n) % 1 * 2 - 1; w = .06
        m = np.zeros_like(U)
        if kind == 'zig': m = edge(np.abs(q - (.25 + .5 * np.abs(p))) - .12, w)
        elif kind == 'dia': m = edge(np.abs(np.abs(p) + np.abs(q * 2 - 1) - .72) - .13, w) + edge(np.abs(p) + np.abs(q * 2 - 1) - .28, w)
        elif kind == 'arc': m = edge(np.abs(q - (.9 - .75 * p * p)) - .1, w)
        elif kind == 'wav': m = edge(np.abs(q - (.5 + .28 * np.sin(np.pi * p))) - .11, w)
        im.paint(z * 1., base); im.paint(z * m, fg)
        im.paint(z * (band(q, 0, .06, .02) + band(q, .94, 1, .02)), 'white' if base != 'white' else 'cobalt')
    im.save(name, (256, 1024))


JOBS = {}
for k_, (n_, m_) in PLATES.items():
    JOBS['plate_' + k_] = lambda k=k_, n=n_, m=m_: plate(k, n, m)
JOBS['tiles'] = tiles; JOBS['ikat'] = ikat; JOBS['brick'] = brick
JOBS['ikat2'] = lambda: ikat('ikat2', 'turq', ('deep', 'saffron', 'cobalt'), 'anor', 11); JOBS['ikat3'] = lambda: ikat('ikat3', 'saffron', ('anor', 'cobalt', 'white'), 'turq', 5)
JOBS['minaret_xiva'] = lambda: minaret('minaret_xiva', [
    (2, 'sand', 'brick', 'dia', 6), (1, 'turq', 'white', 'zig', 10), (2, 'sand', 'cobalt', 'dia', 6), (1, 'white', 'turq', 'arc', 10),
    (1, 'cobalt', 'white', 'zig', 10), (2, 'sand', 'turq', 'dia', 6), (1, 'turq', 'saffron', 'wav', 10), (2, 'sand', 'cobalt', 'dia', 6),
    (1, 'white', 'cobalt', 'zig', 10), (1, 'turq', 'white', 'arc', 10), (2, 'sand', 'turq', 'dia', 6), (1, 'cobalt', 'aqua', 'wav', 10)])
JOBS['minaret_buxoro'] = lambda: minaret('minaret_buxoro', [
    (2, 'sand', 'brick', 'dia', 7), (1, 'clay', 'brick', 'zig', 12), (2, 'sand', 'brick', 'dia', 7), (1, 'clay', 'brick', 'arc', 12),
    (2, 'sand', 'brick', 'dia', 7), (1, 'clay', 'brick', 'wav', 12), (2, 'sand', 'brick', 'dia', 7), (1.4, 'turq', 'white', 'zig', 12)])

# ------------------------------------------------------------------ second set: grounds, lattices, carpets, relief maps
C.update({k: np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], float) / 255 for k, h in dict(
    stone='E9E1CF', stone2='DDD2BA', stone3='C9BB9F', grass='8FC277', grass2='A9D48C', grass3='76AE66', soil='D3AC78', soil2='BE9462', soil3='A97C4E',
    dune='EBCB94', dune2='DDB477', dune3='F5DFB4', clay2='D9B98A', clay3='C7A06C', salt='F7F0E0', wet='BDA06E', wood='8A5530', wood2='6B3F22', wood3='A96F42', rose='E2516B', road='F3DDB0').items()})


def noise(S, cell, rng, octs=3):
    out = np.zeros((S, S)); amp = 1; tot = 0
    for _ in range(octs):
        n = max(2, int(S / cell) + 2); g = rng.random((n, n)).astype('float32')
        im = np.asarray(Image.fromarray(g).resize((int(n * cell) + 1, int(n * cell) + 1), Image.BICUBIC))[:S, :S]
        out += amp * im; tot += amp; amp *= .5; cell = max(2, cell / 2)
    return out / tot


class Ground(Img):
    """top view of a plate: x to the right, y away from the viewer, in the units of the models"""
    def __init__(s, key, base, S=1536, R=3.02):
        super().__init__(S, S, base); s.key, s.S = key, S; q = (np.arange(S) + .5) / S * 2 * R - R
        s.x, s.y = np.meshgrid(q, -q); s.r = np.hypot(s.x, s.y); s.t = np.arctan2(s.y, s.x); s.w = 2 * R / S * 1.6; s.rng = np.random.default_rng(len(key) * 7 + 1)
        s.n1, s.n2 = noise(S, 240, s.rng, 4), noise(S, 40, s.rng, 3)

    def pavers(s, mask, sx, sy, joint, tone=.05, shift=.5, col=None, rot=0., w=.012):
        x, y = s.x * cos_(rot) + s.y * sin_(rot), -s.x * sin_(rot) + s.y * cos_(rot)
        row = np.floor(y / sy).astype(int); xs = x / sx + shift * (row % 2); c = np.floor(xs).astype(int); fx, fy = (xs % 1) * sx, (y / sy % 1) * sy
        if col is not None: s.paint(mask * 1., col)
        t = s.rng.uniform(-tone, tone, (97, 89))[row % 97, c % 89]; s.a += (t * mask)[..., None]
        s.paint(mask * np.maximum(edge(np.minimum(fx, sx - fx) - w, s.w), edge(np.minimum(fy, sy - fy) - w, s.w)), joint)

    def lawn(s, mask):
        s.paint(mask, 'grass'); s.paint(mask * edge(.5 - s.n1, .16), 'grass2'); s.paint(mask * edge(.6 - s.n2, .05) * .55, 'grass3')

    def grain(s, k=.05): s.a += ((s.n1 - .5) * k + (s.n2 - .5) * k * .8)[..., None]

    def path(s, pts, w, col, e=.03):
        d = np.full_like(s.x, 9.)
        for (ax, ay), (bx, by) in zip(pts, pts[1:]):
            vx, vy = bx - ax, by - ay; q = np.clip(((s.x - ax) * vx + (s.y - ay) * vy) / (vx * vx + vy * vy), 0, 1); d = np.minimum(d, np.hypot(s.x - ax - q * vx, s.y - ay - q * vy))
        m = edge(d - w - (s.n2 - .5) * e, s.w * 2); s.paint(m, col); return m

    def flowers(s, mask, n, cols):
        for k in range(n):
            a = s.rng.uniform(0, 2 * np.pi); q = 2.9 * np.sqrt(s.rng.random()); x, y = q * np.cos(a), q * np.sin(a); i, j = int((3.02 - y) / 6.04 * s.S), int((x + 3.02) / 6.04 * s.S)
            if mask[i, j] > .9:
                R_ = 14; sl = (slice(max(0, i - R_), i + R_), slice(max(0, j - R_), j + R_)); d = np.hypot(s.x[sl] - x, s.y[sl] - y); sub = s.a[sl]
                for r_, c_ in ((.026, cols[k % len(cols)]), (.009, 'saffron')): m = np.clip(edge(d - r_, s.w), 0, 1)[..., None]; sub[:] = sub * (1 - m) + C[c_] * m

    def star(s, cx, cy, R, n, col, k=.42, rot=0.):
        """a star with n rays: the intersection of turned squares"""
        x, y = s.x - cx, s.y - cy; r, t = np.hypot(x, y), np.arctan2(y, x) + rot; q = np.abs(((t / (2 * np.pi) * n) % 1) - .5) * 2 * np.pi / n
        s.paint(edge(r * np.cos(np.pi / n * k * 2 - np.abs(np.pi / n - q)) / np.cos(np.pi / n * k * 2) * .5 + r * .5 - R * .8, s.w), col)

    def out(s, size=1024): s.save('ground_' + s.key, (size, size))


cos_, sin_ = np.cos, np.sin


def g_toshkent():
    g = Ground('toshkent', 'stone'); inn = np.ones_like(g.x); g.pavers(inn, .34, .34, 'stone3', .035, 0, None, .785, .008)
    d = np.hypot(g.x + 1.0, g.y - 1.05); g.paint(band(d, 1.42, 1.98, g.w), 'stone2'); a = np.arctan2(g.y - 1.05, g.x + 1.0); k = np.abs((a / (2 * np.pi) * 20) % 1 - .5) * 2
    g.paint(edge(np.abs(d - 1.52 - .34 * (1 - k)) - .032, g.w), 'turq'); g.paint(edge(np.abs(d - 1.52 - .2 * (1 - k)) - .018, g.w) * band(d, 1.45, 1.95, g.w), 'white'); g.paint(band(d, 1.96, 2.01, g.w), 'turq'); g.paint(band(d, 1.42, 1.47, g.w), 'cobalt')
    d2 = np.hypot(g.x - .7, (g.y + .85) * 1.25); g.paint(edge(d2 - 1.28, g.w), 'white'); g.paint(band(d2, 1.2, 1.24, g.w), 'cobalt'); a2 = np.arctan2((g.y + .85) * 1.25, g.x - .7); k2 = np.abs((a2 / (2 * np.pi) * 24) % 1 - .5) * 2
    g.paint(edge(np.abs(d2 - .98 - .16 * k2) - .02, g.w), 'turq'); g.paint(edge(np.abs(d2 - .84 - .1 * k2) - .013, g.w), 'saffron')
    lawn = np.maximum.reduce([edge(np.hypot((g.x - 2.35) / .62, (g.y - .25) / 1.25) - 1, .03), edge(np.hypot((g.x + 2.45) / .6, (g.y + .85) / .95) - 1, .03), edge(np.hypot((g.x - .25) / 1.3, (g.y - 2.72) / .42) - 1, .03), edge(np.hypot((g.x + .7) / 1.15, (g.y + 2.6) / .42) - 1, .03)])
    ring = edge(np.abs(lawn - .5) - .32, .2); g.lawn(lawn); g.paint(ring * .8, 'white'); g.flowers(lawn, 420, ('anor', 'white', 'saffron', 'rose')); g.grain(.035); g.out()


def g_margilon():
    g = Ground('margilon', 'grass'); g.lawn(np.ones_like(g.x)); yard = edge(np.maximum(np.abs(g.x + .95) - 1.45, np.abs(g.y + .1) - 1.25) + .25 * (g.n1 - .5), g.w * 2)
    g.pavers(yard, .22, .11, 'clay3', .05, .5, 'clay', 0, .008); m = g.path([(.3, -.2), (1.1, -.6), (1.7, -1.4), (1.6, -2.2), (1.9, -3)], .2, 'clay'); g.path([(-.4, -1.2), (-.2, -2), (-.6, -3)], .17, 'clay'); m2 = g.path([(.3, .1), (1.6, .35), (3, .2)], .16, 'clay')
    bed = np.maximum(edge(np.hypot((g.x - .55) / .85, (g.y + 1.75) / .4) - 1, .05), edge(np.hypot((g.x - 2.35) / .35, (g.y + .8) / .8) - 1, .05)); g.paint(bed * .5, 'soil2'); free = np.clip(1 - yard - m - m2, 0, 1); g.flowers(free, 700, ('anor', 'white', 'saffron', 'rose', 'white')); g.grain(.04); g.out()


def g_raboti():
    g = Ground('raboti', 'dune'); q = g.y * 7.5 + g.x * 2.2 + 5 * g.n1 + 2.2 * np.sin(g.x * 1.7); rip = .5 + .5 * np.sin(q * 2.3); g.paint(rip * .42 * edge(-1 * (np.abs(g.y + 1) - .62), .3), 'dune2'); g.paint(edge(.62 - g.n1, .2) * .6, 'dune3')
    road = g.path([(-3.1, -1.0), (3.1, -1.0)], .37, 'road', .12); g.paint(road * edge(np.abs(np.abs(g.y + 1.0 + .03 * np.sin(g.x * 3)) - .2) - .035 - .05 * (g.n2 - .5), .03) * .5, 'dune2')
    f = edge(np.maximum(np.abs(g.x + .6) - 1.75, np.abs(g.y - .62) - .5) + .3 * (g.n1 - .5), g.w * 3); g.pavers(f, .26, .13, 'clay3', .06, .5, 'clay', 0, .009); g.path([(-.85, .3), (-.85, -.8)], .3, 'clay2', .2); g.path([(1.5, 0), (1.45, -.8)], .16, 'clay2', .2); g.grain(.05); g.out()


def g_urganch():
    g = Ground('urganch', 'soil'); g.paint(edge(.55 - g.n1, .2) * .6, 'soil2'); wet = edge(np.abs(g.y + .85) - .86 + .2 * (g.n1 - .5), .16); g.paint(wet * .6, 'soil3')
    fld = edge(np.maximum(np.abs(g.x + .05) - 2.15, np.abs(g.y + 2.12) - .42) + .1 * (g.n2 - .5), .04); g.paint(fld, 'soil2'); g.paint(fld * (.5 + .5 * np.sin(g.y * 2 * np.pi / .33 + 1.2)) * .8, 'soil3')
    gr = np.maximum(edge(np.hypot((g.x + 2.0) / .95, (g.y - 1.55) / 1.0) - 1, .06), edge(np.hypot((g.x - 1.95) / .95, (g.y - 1.55) / 1.0) - 1, .06)); g.lawn(gr); yard = g.path([(-.55, .9), (-.55, .2), (.6, .2)], .24, 'clay', .1); g.path([(-1.2, .25), (1.3, .25)], .13, 'clay', .1)
    g.flowers(gr, 160, ('white', 'saffron', 'rose')); g.grain(.05); g.out()


def g_buxoro():
    g = Ground('buxoro', 'stone'); g.pavers(np.ones_like(g.x), .42, .42, 'stone3', .045, .5, None, 0, .009); b = edge(np.maximum(np.abs(g.x) - 2.55, np.abs(g.y + .75) - 1.12), g.w); g.pavers(b, .2, .2, 'stone2', .03, 0, 'clay', .785, .008); g.paint(edge(np.abs(np.maximum(np.abs(g.x) - 2.55, np.abs(g.y + .75) - 1.12)) - .035, g.w), 'white')
    d = np.hypot(g.x + 1.25, g.y - 1.35); g.paint(band(d, .55, .92, g.w), 'sand'); a = np.arctan2(g.y - 1.35, g.x + 1.25); g.paint(band(d, .55, .92, g.w) * edge(np.abs((a / (2 * np.pi) * 16) % 1 - .5) - .24, .02), 'clay3'); g.paint(band(d, .9, .95, g.w), 'white')
    for x0, y0 in ((-2.45, -.1), (2.5, .15), (-2.3, -1.75), (2.2, -1.85), (-.1, 2.45)): e = np.hypot(g.x - x0, g.y - y0); m = edge(e - .33, g.w); g.lawn(m); g.paint(band(e, .31, .37, g.w), 'white')
    g.grain(.035); g.out()


def g_xiva():
    g = Ground('xiva', 'clay'); u, v = (g.x + g.y) * .7071, (g.x - g.y) * .7071; s_ = .13; i, j = np.floor(u / s_).astype(int), np.floor(v / s_).astype(int); h = (i + j) % 4; hz = (h < 2)
    fu, fv = u / s_ % 1, v / s_ % 1; seam = np.where(hz, np.minimum(fv, 1 - fv), np.minimum(fu, 1 - fu)); ends = np.where(hz, np.where(h == 0, fu, 1 - fu), np.where(h == 2, fv, 1 - fv)); t = g.rng.uniform(-.045, .045, (64, 64))[(i + j) // 2 % 64, (i - j) // 2 % 64]
    g.a += t[..., None]; g.paint(np.maximum(edge(seam - .05, .05), edge(ends - .05, .05)) * .75, 'clay3'); g.paint(edge(.5 - g.n1, .2) * .35, 'sand')
    d = np.hypot(g.x - 1.05, g.y + .35); g.paint(edge(d - .72, g.w), 'sand'); a = np.arctan2(g.y + .35, g.x - 1.05); k = np.abs((a / (2 * np.pi) * 8) % 1 - .5) * 2; g.paint(edge(np.abs(d - .5 - .12 * k) - .022, g.w), 'turq'); g.paint(band(d, .7, .75, g.w), 'white')
    d = np.hypot(g.x + 1.2, g.y - .55); g.paint(band(d, .86, 1.12, g.w), 'sand'); g.paint(band(d, 1.08, 1.13, g.w), 'turq'); g.grain(.045); g.out()


def g_samarqand():
    g = Ground('samarqand', 'clay'); sq = edge(np.maximum(np.abs(g.x) - 1.62, np.abs(g.y - .1) - 1.05), g.w); g.pavers(np.ones_like(g.x), .2, .1, 'clay3', .045, .5, None, 0, .007)
    g.paint(sq, 'stone'); u, v = (g.x + g.y - .1) / .56, (g.x - g.y + .1) / .56; du, dv = np.abs(u - np.round(u)), np.abs(v - np.round(v)); g.paint(sq * edge(np.minimum(du, dv) * .56 - .03, g.w), 'clay2'); g.paint(sq * edge(np.hypot(np.abs(u % 1 - .5), np.abs(v % 1 - .5)) * .56 - .085, g.w), 'turq'); g.paint(sq * edge(np.hypot(np.abs(u % 1 - .5), np.abs(v % 1 - .5)) * .56 - .035, g.w), 'white')
    g.paint(edge(np.abs(np.maximum(np.abs(g.x) - 1.62, np.abs(g.y - .1) - 1.05)) - .035, g.w), 'white'); b = edge(np.maximum(np.abs(g.x) - 2.62, np.abs(g.y + 1.0) - .86), g.w); g.pavers(b, .3, .3, 'stone3', .03, 0, 'stone', 0, .008); g.paint(edge(np.abs(np.maximum(np.abs(g.x) - 2.62, np.abs(g.y + 1.0) - .86)) - .03, g.w), 'turq')
    for x0, y0, w_, h_ in ((-1.55, -2.12, .75, .24), (1.55, -2.12, .75, .24), (0, -2.45, .6, .2)): m = edge(np.maximum(np.abs(g.x - x0) - w_, np.abs(g.y - y0) - h_), g.w); g.lawn(m); g.flowers(m, 420, ('anor', 'white', 'rose', 'saffron')); g.paint(edge(np.abs(np.maximum(np.abs(g.x - x0) - w_, np.abs(g.y - y0) - h_)) - .025, g.w), 'white')
    g.grain(.03); g.out()


def g_shahrisabz():
    g = Ground('shahrisabz', 'grass'); g.lawn(np.ones_like(g.x)); fl = edge(np.maximum(np.abs(g.x) - 2.05, np.abs(g.y + .95) - .8), g.w); g.pavers(fl, .4, .4, 'stone3', .03, 0, 'stone', 0, .008); g.paint(edge(np.abs(np.maximum(np.abs(g.x) - 1.93, np.abs(g.y + .95) - .68)) - .025, g.w), 'turq')
    ax = edge(np.maximum(np.abs(g.x) - .42, np.abs(g.y - 1.1) - 2.2), g.w) * (1 - fl); g.pavers(ax, .21, .105, 'clay3', .05, .5, 'clay', 0, .007); m = np.zeros_like(g.x)
    for s_ in (-1, 1):
        d = np.maximum(np.abs(g.x - s_ * 1.5) - .85, np.abs(g.y + 2.18) - .3); q = np.maximum(np.abs(g.x - s_ * 1.5) - .85, np.abs(g.y + 2.18) - .3); m = np.maximum(m, edge(q, g.w)); g.paint(edge(np.abs(q) - .028, g.w), 'white'); u = (g.x - s_ * 1.5) / .425; k = np.abs(u % 1 - .5) * 2; g.paint(edge(q, g.w) * edge(np.abs(np.abs(g.y + 2.18) - .24 * k) - .02, g.w), 'white')
    g.flowers(np.clip(1 - fl - ax, 0, 1), 900, ('rose', 'white', 'saffron', 'anor', 'rose')); g.grain(.035); g.out()


def g_moynoq():
    g = Ground('moynoq', 'dune'); g.paint(edge(.5 - g.n1, .25) * .7, 'dune3'); rng = np.random.default_rng(5); P_ = rng.uniform(-3.1, 3.1, (420, 2)); X, Y = g.x[::2, ::2], g.y[::2, ::2]; d1 = np.full(X.shape, 9., 'float32'); d2 = d1.copy()
    for px_, py_ in P_: d = np.hypot(X - px_, Y - py_).astype('float32'); near = d < d1; d2 = np.where(near, d1, np.minimum(d2, d)); d1 = np.where(near, d, d1)
    cr = np.asarray(Image.fromarray(d2 - d1).resize((g.S, g.S), Image.BILINEAR)); bed = edge(np.hypot(g.x, g.y) - 2.62 + .1 * (g.n1 - .5), .2)      # the dried bottom of the sea
    g.paint(bed * .45, 'salt'); g.paint(bed * edge(cr - .016, .02) * .55, 'dune2')
    for a_ in (60.2, 52.5, 41, 33.8, 28.7, 20.9): k = min(1, (67.5 - a_) / 55); r_ = 2.75 * np.sqrt(a_ / 67.5); dd = np.abs(np.hypot(g.x + k, g.y - .75 * k) - r_ - .05 * np.sin(5 * np.arctan2(g.y - .75 * k, g.x + k)) - .06 * (g.n2 - .5)); g.paint(edge(dd - .02, .03) * .7, 'salt'); g.paint(edge(np.abs(dd - .035) - .008, .012) * .5, 'wet')   # old shorelines
    g.grain(.05); g.out()


def lattice():                            # panjara: a carved window lattice
    S = 512; a = (np.arange(S) + .5) / S * 4; x, y = np.meshgrid(a, a); x, y = x % 1 - .5, y % 1 - .5; w = .02; im = Img(S, S, 'deep'); q = np.maximum(np.abs(x), np.abs(y)); d = (np.abs(x) + np.abs(y)) * .7071
    st = np.minimum(q - .27, d - .27); im.paint(edge(np.abs(st) - .036, w), 'white'); im.paint(edge(np.minimum(np.abs(x), np.abs(y)) - .03, w) * edge(-st, w), 'white'); im.paint(edge(.5 - q - .03, w), 'white'); im.save('lattice', (256, 256))


def girih():                              # a grid of twelve-ray stars, white straps on cobalt with gold
    S = 1024; a = (np.arange(S) + .5) / S * 2; x, y = np.meshgrid(a, a); x, y = (x % 1) * 2 - 1, (y % 1) * 2 - 1; w = .014; im = Img(S, S, 'cobalt'); r, t = np.hypot(x, y), np.arctan2(y, x)
    def ray(n, R, k, rot=0): q = np.abs((((t + rot) / (2 * np.pi) * n) % 1) - .5) * 2; return r - R * (1 - k * (1 - q))
    im.paint(edge(ray(8, 1.1, .42), w), 'turq'); im.paint(edge(np.abs(ray(8, 1.1, .42)) - .026, w), 'white'); im.paint(edge(ray(8, .74, .4, np.pi / 8), w), 'deep'); im.paint(edge(np.abs(ray(8, .74, .4, np.pi / 8)) - .024, w), 'white')
    im.paint(edge(ray(8, .44, .36), w), 'saffron'); im.paint(edge(np.abs(ray(8, .44, .36)) - .018, w), 'white'); im.paint(edge(ray(8, .22, .3, np.pi / 8), w), 'anor'); im.paint(edge(r - .06, w), 'white')
    cx, cy = 1 - np.abs(x), 1 - np.abs(y); rc, tc = np.hypot(cx, cy), np.arctan2(cy, cx); im.paint(edge(rc - (.2 + .06 * np.cos(4 * tc)), w), 'aqua'); im.paint(edge(rc - .09, w), 'cobalt'); im.paint(edge(rc - .035, w), 'saffron'); im.save('girih', (512, 512))


def bannai():                             # glazed bricks set in steps, nested squares on the point
    n = 28; S = n * 36; a = np.arange(S) // 36; x, y = np.meshgrid(a, a); c = (n - 1) / 2; d = np.abs(x - c) + np.abs(y - c); k = np.minimum(d, np.abs(n - d)); rng = np.random.default_rng(2); im = Img(S, S, 'sand'); im.a += rng.uniform(-.035, .035, (n, n))[y, x][..., None]
    for v, col in ((14, 'cobalt'), (13, 'white'), (11, 'turq'), (9, 'cobalt'), (7, 'turq'), (5, 'white'), (4, 'cobalt'), (2, 'turq'), (0, 'white')): im.paint((np.floor(k) == v) * 1., col)
    f = np.arange(S) % 36; fx, fy = np.meshgrid(f, f); im.paint(((fx < 2) | (fy < 2)) * .55, 'clay'); im.save('bannai', (512, 512))


def carpet():
    W, H = 512, 768; x, y = np.meshgrid((np.arange(W) + .5) / W * 2 - 1, (np.arange(H) + .5) / H * 3 - 1.5); im = Img(W, H, 'anor'); w = .02; q = np.maximum(np.abs(x) - 1, np.abs(y) - 1.5)
    for a_, b_, c_ in ((0, .05, 'saffron'), (.08, .22, 'deep'), (.25, .28, 'saffron'), (.31, .34, 'white')): im.paint(band(-q, a_, b_, w), c_)
    z = np.where(np.abs(x) - 1 > np.abs(y) - 1.5, y, x); im.paint(band(-q, .1, .2, w) * edge(np.abs((z * 7) % 1 - .5) * .28 + np.abs(-q - .15) - .055, w), 'saffron')
    for k in (-1, 0, 1):
        d = np.abs(x) * 1.15 + np.abs(y - k * .78) * 1.4
        for r_, c_ in ((.54, 'white'), (.5, 'deep'), (.38, 'saffron'), (.33, 'anor'), (.2, 'turq'), (.09, 'white')): im.paint(edge(d - r_, w), c_)
    im.save('carpet', (256, 384))


def carved():                             # carved elm: columns and doors
    S = 512; a = (np.arange(S) + .5) / S * 2; x, y = np.meshgrid(a, a); x, y = (x % 1) * 2 - 1, (y % 1) * 2 - 1; r, t = np.hypot(x, y), np.arctan2(y, x); w = .05; im = Img(S, S, 'wood'); im.paint(edge(np.abs(r - .62 - .12 * np.cos(8 * t)) - .06, w), 'wood2'); im.paint(edge(np.abs(r - .32 - .1 * np.cos(8 * t)) - .05, w), 'wood2'); im.paint(edge(r - .1, w), 'wood3'); im.paint(edge(1 - np.maximum(np.abs(x), np.abs(y)) - .05, w), 'wood2'); im.paint(edge(np.hypot(1 - np.abs(x), 1 - np.abs(y)) - .26, w) * .7, 'wood3'); im.save('carved', (256, 256))


def facade():                             # sun-breakers of a Tashkent hotel of the seventies
    S = 512; a = (np.arange(S) + .5) / S * 8; x, y = np.meshgrid(a, a); x, y = x % 1 - .5, y % 1 - .5; w = .05; im = Img(S, S, 'cobalt'); im.paint(edge(np.abs(np.maximum(np.abs(x), np.abs(y)) - .42) - .09, w), 'white'); im.paint(edge(np.abs(np.abs(x) - np.abs(y)) - .05, w) * edge(np.maximum(np.abs(x), np.abs(y)) - .4, w), 'white'); im.paint(edge(np.hypot(x, y) - .14, w), 'aqua'); im.save('facade', (256, 256))


def relief(name, h, k, size=256):         # a normal map out of a height map
    S = h.shape[0]; gx, gy = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k, (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k; n = np.dstack([-gx, gy, np.ones_like(h)]); n /= np.linalg.norm(n, axis=2, keepdims=True); Image.fromarray(((n * .5 + .5) * 255).astype('uint8')).resize((size, size), Image.LANCZOS).save(os.path.join(OUT, name + '.png')); print('tex', name, size, flush=True)


def soft(a, n):
    for _ in range(n): a = (a + np.roll(a, 1, 0) + np.roll(a, -1, 0) + np.roll(a, 1, 1) + np.roll(a, -1, 1)) / 5
    return a


def brick_n():
    S = 512; a = (np.arange(S) + .5) / S; x, y = np.meshgrid(a, a); row = np.floor(y * 16).astype(int); fx, fy = (x * 8 + .5 * (row % 2)) % 1, y * 16 % 1; rng = np.random.default_rng(4); h = np.minimum(np.minimum(fx, 1 - fx) * 9, np.minimum(fy, 1 - fy) * 4.5).clip(0, 1) + rng.normal(0, .12, (S, S)); relief('brick_n', soft(h, 3), 2.2)


def adobe_n():
    rng = np.random.default_rng(6); S = 512; f = np.fft.fft2(rng.normal(0, 1, (S, S))); q = np.fft.fftfreq(S) * S; r = np.hypot(*np.meshgrid(q, q)); h = np.real(np.fft.ifft2(f * np.exp(-(r / 26) ** 2) + f * .35 * np.exp(-(r / 90) ** 2))); relief('adobe_n', h / h.std(), 1.5)


def folk():                               # fabrics of the people: plain, two kinds of atlas, striped bekasam
    W, H = 256, 512; out = Image.new('RGB', (W * 4, H), (255, 255, 255))
    for i, n in ((1, 'ikat'), (2, 'ikat3')): im = Image.open(os.path.join(OUT, n + '.png')).resize((W, W), Image.LANCZOS); out.paste(im, (W * i, 0)); out.paste(im, (W * i, W))
    st = Image.new('RGB', (W, H)); px = st.load(); cols = ('deep', 'turq', 'white', 'anor', 'saffron', 'white', 'cobalt', 'turq'); n = 32
    for x in range(W):
        c = tuple(int(q * 255) for q in C[cols[(x * n // W) % len(cols)]])
        for y in range(H): px[x, y] = c
    out.paste(st, (W * 3, 0)); out.resize((512, 256), Image.LANCZOS).save(os.path.join(OUT, 'folk.png')); print('tex folk', flush=True)


JOBS['folk'] = folk
for k_ in ('toshkent', 'margilon', 'raboti', 'urganch', 'buxoro', 'xiva', 'samarqand', 'shahrisabz', 'moynoq'): JOBS['ground_' + k_] = globals()['g_' + k_]
for k_ in ('lattice', 'girih', 'bannai', 'carpet', 'carved', 'facade', 'brick_n', 'adobe_n'): JOBS[k_] = globals()[k_]
for name, job in JOBS.items():
    if ONLY is None or name in ONLY or name.split('_')[0] in ONLY:
        job()
