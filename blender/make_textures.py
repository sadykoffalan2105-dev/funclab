"""FuncLab 7-9: fabrics and surfaces, generated from formulas (numpy + Pillow). usage: python make_textures.py [DIR] [name,name]"""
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


# ---- motifs: each one is the graph of the city's function ----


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


JOBS = {}
JOBS['tiles'] = tiles; JOBS['ikat'] = ikat
JOBS['ikat2'] = lambda: ikat('ikat2', 'turq', ('deep', 'saffron', 'cobalt'), 'anor', 11); JOBS['ikat3'] = lambda: ikat('ikat3', 'saffron', ('anor', 'cobalt', 'white'), 'turq', 5)

# ------------------------------------------------------------------ lattices, carpets, relief maps
C.update({k: np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], float) / 255 for k, h in dict(
    stone='E9E1CF', stone2='DDD2BA', stone3='C9BB9F', grass='8FC277', grass2='A9D48C', grass3='76AE66', soil='D3AC78', soil2='BE9462', soil3='A97C4E',
    dune='EBCB94', dune2='DDB477', dune3='F5DFB4', clay2='D9B98A', clay3='C7A06C', salt='F7F0E0', wet='BDA06E', wood='8A5530', wood2='6B3F22', wood3='A96F42', rose='E2516B', road='F3DDB0').items()})


cos_, sin_ = np.cos, np.sin


def lattice():                            # panjara: a carved window lattice
    S = 512; a = (np.arange(S) + .5) / S * 4; x, y = np.meshgrid(a, a); x, y = x % 1 - .5, y % 1 - .5; w = .02; im = Img(S, S, 'deep'); q = np.maximum(np.abs(x), np.abs(y)); d = (np.abs(x) + np.abs(y)) * .7071
    st = np.minimum(q - .27, d - .27); im.paint(edge(np.abs(st) - .036, w), 'white'); im.paint(edge(np.minimum(np.abs(x), np.abs(y)) - .03, w) * edge(-st, w), 'white'); im.paint(edge(.5 - q - .03, w), 'white'); im.save('lattice', (256, 256))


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


def relief(name, h, k, size=256):         # a normal map out of a height map
    S = h.shape[0]; gx, gy = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k, (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k; n = np.dstack([-gx, gy, np.ones_like(h)]); n /= np.linalg.norm(n, axis=2, keepdims=True); Image.fromarray(((n * .5 + .5) * 255).astype('uint8')).resize((size, size), Image.LANCZOS).save(os.path.join(OUT, name + '.png')); print('tex', name, size, flush=True)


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
for k_ in ('lattice', 'carpet', 'carved', 'adobe_n'): JOBS[k_] = globals()[k_]
for name, job in JOBS.items():
    if ONLY is None or name in ONLY or name.split('_')[0] in ONLY:
        job()
