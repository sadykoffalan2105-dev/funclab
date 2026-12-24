"""Relief map of Uzbekistan: height field and painted surface for build_world.py.
usage: python make_world.py OUTLINE.json TEXDIR   (outline: Natural Earth 1:10m, public domain; the relief is schematic)"""
import json, math, sys, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

S, LON, LAT = 1.5, 64.4, 41.35; KX = S * math.cos(math.radians(LAT))
P = lambda lon, lat: ((lon - LON) * KX, (lat - LAT) * S)
X0, X1, Y0, Y1 = -10.0, 10.4, -6.8, 6.8; W = int(os.environ.get('W', 2560)); H = round(W * (Y1 - Y0) / (X1 - X0)); PX = W / (X1 - X0)
rng = np.random.default_rng(7)

# true places and the places on the picture (moved a little, so that the models do not stand on each other)
CITY = dict(toshkent=((69.24, 41.30), (69.2, 41.02)), margilon=((71.72, 40.47), (71.62, 40.62)), raboti=((65.15, 40.12), (65.05, 41.1)), urganch=((60.63, 41.55), (61.75, 42.1)), buxoro=((64.42, 39.77), (63.55, 40.0)),
            xiva=((60.36, 41.38), (60.28, 41.15)), samarqand=((66.97, 39.65), (67.0, 40.0)), shahrisabz=((66.83, 39.06), (66.55, 38.72)), moynoq=((59.02, 43.77), (59.5, 43.55)))
RIVER = dict(
    amu=(.15, [(67.75, 37.12), (67.2, 37.2), (66.6, 37.33), (66.0, 37.38), (65.6, 37.6), (64.9, 38.2), (63.6, 39.1), (62.6, 40.0), (62.15, 40.5), (61.95, 41.0), (61.3, 41.42), (60.85, 41.75), (60.35, 42.15), (59.85, 42.45), (59.6, 42.85), (59.1, 43.2), (58.95, 43.6), (58.6, 43.95)]),
    syr=(.12, [(73.0, 40.85), (72.2, 40.93), (71.55, 40.88), (70.9, 40.72), (70.4, 40.45), (69.7, 40.28), (69.2, 40.25), (68.95, 40.5), (68.72, 40.85), (68.3, 41.15), (68.0, 41.4)]),
    zar=(.09, [(68.4, 39.42), (67.7, 39.5), (67.25, 39.6), (66.75, 39.72), (66.2, 39.95), (65.6, 40.1), (65.1, 40.05), (64.75, 39.9), (64.45, 39.62), (64.0, 39.42), (63.75, 39.25)]),
    qash=(.065, [(67.5, 39.2), (67.1, 39.1), (66.75, 38.98), (66.2, 38.88), (65.8, 38.85), (65.35, 38.95), (64.95, 39.1)]),
    surx=(.07, [(68.05, 38.55), (67.85, 38.2), (67.7, 37.85), (67.45, 37.5), (67.35, 37.2)]),
    chir=(.07, [(70.6, 42.0), (70.1, 41.65), (69.7, 41.5), (69.3, 41.3), (68.95, 40.98), (68.72, 40.85)]),
    sherobod=(.045, [(66.9, 38.3), (67.0, 37.9), (67.0, 37.6), (66.9, 37.35)]))
LAKE = dict(aydar=[(66.05, 40.98), (66.5, 41.02), (66.95, 40.98), (67.35, 40.88), (67.6, 40.72), (67.3, 40.7), (66.9, 40.8), (66.5, 40.86), (66.1, 40.88)], charvak=[(69.96, 41.62), (70.12, 41.7), (70.2, 41.62), (70.08, 41.57)],
            aral=[(58.3, 45.75), (58.75, 45.75), (58.62, 45.2), (58.52, 44.75), (58.42, 44.35), (58.25, 44.05), (58.12, 44.1), (58.12, 44.5), (58.2, 45.0), (58.25, 45.4)], tudakul=[(64.55, 39.95), (64.85, 39.98), (64.9, 39.82), (64.65, 39.78)])
SHORE60 = [(58.0, 45.75), (58.05, 45.0), (58.0, 44.4), (58.15, 43.95), (58.6, 43.72), (59.1, 43.72), (59.6, 43.6), (60.0, 43.85), (60.4, 44.0), (60.75, 44.3), (61.1, 44.45), (61.5, 45.0), (61.6, 45.75)]
# ranges: line, height, width, colour kind
RANGE = [([(69.95, 42.3), (70.4, 41.95), (70.9, 41.55)], .62, .5, 's'), ([(70.0, 41.1), (70.5, 41.05), (70.95, 41.25)], .42, .34, 's'), ([(65.55, 40.62), (66.3, 40.48), (67.05, 40.32), (67.6, 40.1)], .34, .26, 'r'), ([(66.4, 39.42), (67.1, 39.35), (67.9, 39.28)], .5, .3, 's'),
         ([(67.35, 38.95), (67.8, 38.65), (68.2, 38.75)], .7, .45, 's'), ([(66.95, 38.65), (67.15, 38.2), (67.3, 37.95)], .42, .28, 'r'), ([(64.0, 41.85), (64.5, 41.7), (64.95, 41.5)], .24, .2, 'r'), ([(62.7, 42.75), (63.3, 42.6), (63.9, 42.45)], .22, .2, 'r'), ([(60.2, 42.2), (60.7, 42.05)], .14, .12, 'r'), ([(68.0, 39.7), (68.7, 39.85)], .42, .24, 's')]


def spline(pts, n=10):
    out = []; Q = [pts[0]] + list(pts) + [pts[-1]]
    for i in range(1, len(Q) - 2):
        for k in range(n): t = k / n; a, b, c, d = (np.array(q, float) for q in Q[i - 1:i + 3]); out.append(tuple(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)))
    return out + [tuple(pts[-1])]


def noise(cell, oct=4, seed=0, per=.5):
    """soft value noise, cell in model units"""
    r = np.random.default_rng(seed); a = np.zeros((H, W), 'float32'); amp = tot = 1.0; tot = 0
    for o in range(oct):
        c = cell / 2 ** o; g = r.random((max(2, int((Y1 - Y0) / c) + 3), max(2, int((X1 - X0) / c) + 3))).astype('float32'); a += amp * np.asarray(Image.fromarray(g, 'F').resize((W, H), Image.BICUBIC)); tot += amp; amp *= per
    return a / tot


XX, YY = np.meshgrid(np.linspace(X0, X1, W, dtype='float32'), np.linspace(Y1, Y0, H, dtype='float32'))
pix = lambda q: ((q[0] - X0) * PX, (Y1 - q[1]) * PX)
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
hexc = lambda h: np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], 'float32')


def dist(lines, closed=False, q=4, far=1.6):
    """distance in model units to a set of polylines, exact up to far (computed on a small grid, only near each piece)"""
    w, h = W // q, H // q; xa, ya = XX[::q, ::q][:h, :w], YY[::q, ::q][:h, :w]; D = np.full(xa.shape, far, 'float32'); p = PX / q
    for L in lines:
        L = list(L) + ([L[0]] if closed else [])
        for a, b in zip(L, L[1:]):
            i0, i1 = max(0, int((min(a[0], b[0]) - far - X0) * p)), min(w, int((max(a[0], b[0]) + far - X0) * p) + 1); j0, j1 = max(0, int((Y1 - max(a[1], b[1]) - far) * p)), min(h, int((Y1 - min(a[1], b[1]) + far) * p) + 1)
            if i1 <= i0 or j1 <= j0: continue
            xs, ys, d = xa[j0:j1, i0:i1], ya[j0:j1, i0:i1], D[j0:j1, i0:i1]; vx, vy = b[0] - a[0], b[1] - a[1]; l = vx * vx + vy * vy or 1e-9; t = np.clip(((xs - a[0]) * vx + (ys - a[1]) * vy) / l, 0, 1); np.minimum(d, np.hypot(xs - a[0] - t * vx, ys - a[1] - t * vy), out=d)
    return np.asarray(Image.fromarray(D, 'F').resize((W, H), Image.BICUBIC))


def fill(poly, blur=0, ss=1):
    im = Image.new('L', (W, H)); ImageDraw.Draw(im).polygon([pix(q) for q in poly], fill=255); im = im.filter(ImageFilter.GaussianBlur(blur)) if blur else im; return np.asarray(im, 'float32') / 255


def smooth_ring(pts, step=.075, k=5):
    """even steps, a soft pen: small bends of the border disappear"""
    L = [0]
    for a, b in zip(pts, pts[1:] + pts[:1]): L.append(L[-1] + math.dist(a, b))
    n = int(L[-1] / step); q = pts + pts[:1]; out = []; j = 0
    for i in range(n):
        t = L[-1] * i / n
        while L[j + 1] < t: j += 1
        u = (t - L[j]) / (L[j + 1] - L[j] or 1); out.append((q[j][0] + (q[j + 1][0] - q[j][0]) * u, q[j][1] + (q[j + 1][1] - q[j][1]) * u))
    a = np.array(out); w = np.array([math.exp(-(i / 1.7) ** 2) for i in range(-k, k + 1)]); w /= w.sum(); a = sum(w[i + k] * np.roll(a, i, 0) for i in range(-k, k + 1)); return [tuple(map(float, v)) for v in a]


def main(src, tex):
    ring = smooth_ring([P(*q) for q in json.load(open(src))[0]][:-1]); inside = fill(ring); rim = dist([ring], True, 2, .4)
    riv = {k: (w, [P(*q) for q in spline(L)]) for k, (w, L) in RIVER.items()}; lake = {k: [P(*q) for q in spline(L + L[:1], 6)] for k, L in LAKE.items()}; spot = {k: P(*b) for k, (a, b) in CITY.items()}
    n1, n2, n3 = noise(2.2, 4, 1), noise(.7, 4, 2), noise(.22, 3, 3); dr = dist([L for _, L in riv.values()]); dl = dist(list(lake.values()), True)
    # --- height
    h = .05 * (n1 - .5) + .02 * (n2 - .5); kind = np.zeros((H, W), 'float32')
    for L, z, w, t in RANGE:
        d = dist([[P(*q) for q in spline(L, 6)]]); k = np.exp(-(d / w) ** 2); h += z * k * (.45 + .8 * np.abs(n2 * 2 - 1) + .35 * n3); kind = np.maximum(kind, k)
    ust = fill([P(*q) for q in spline([(55.0, 42.0), (56.6, 41.3), (57.6, 42.0), (58.25, 42.6), (58.3, 43.4), (58.0, 44.1), (57.95, 45.0), (58.1, 46.2), (55.0, 46.2), (55.0, 42.0)], 8)], 5); h += ust * (.3 + .03 * n2)
    sea = fill([P(*q) for q in spline(SHORE60 + [(60, 46.5), (58, 46.2)], 8)], 10); h -= sea * .05 * (1 - ust)
    dune = np.sin((XX * .86 + YY * .5 + 1.4 * n1 + .5 * n2) * 13); desert = np.clip(1 - np.exp(-(dr / .75) ** 2) - kind - ust - sea, 0, 1) * sm(.42, .6, n1 + .18 * (XX < 4.2)); h += .014 * dune * desert
    for w, L in riv.values(): d = dist([L]); h = h * (1 - .8 * np.exp(-(d / .3) ** 2)) - .03 * np.exp(-(d / (w * .8)) ** 2)
    for L in lake.values(): m = fill(L, 6); h = h * (1 - m) - .05 * m
    for x, y in spot.values(): d = np.hypot(XX - x, YY - y); k = 1 - sm(.72, 1.15, d); h = h * (1 - k) + .012 * k
    h = np.where(rim < .3, h * (.35 + .65 * sm(0, .3, rim)), h).astype('float32')
    # --- colour
    col = hexc('EBC48A') + (n1[..., None] - .5) * hexc('2E2A20') * 1.4 + (n2[..., None] - .5) * 26; mix = lambda c, k, a: c + (a - c) * np.clip(k, 0, 1)[..., None]
    col += (sm(.35, 1, dune) * 15 - sm(.4, 1, -dune) * 15)[..., None] * desert[..., None]
    col = mix(col, ust * .95, hexc('E9D2AE') + (n2[..., None] - .5) * 30); edge = np.clip(np.gradient(ust, axis=1) ** 2 + np.gradient(ust, axis=0) ** 2, 0, None) ** .5; col = mix(col, np.minimum(1, edge * 26), hexc('C08A5C') + np.sin(h * 140)[..., None] * 18)
    col = mix(col, sea * (1 - ust) * .92, hexc('F1E7D3') + (n2[..., None] - .5) * hexc('283430')[None, None] * 1.3)
    # oases: rivers with fields, valleys
    oa = np.exp(-(dr / (.42 + .34 * n2)) ** 2)
    for lon, lat, r in ((69.2, 41.0, .95), (71.4, 40.6, 1.15), (72.2, 40.7, .9), (70.8, 40.5, .7), (64.3, 39.8, .75), (66.9, 39.75, .62), (65.8, 38.85, .72), (66.8, 38.95, .5), (67.5, 37.8, .62), (60.6, 41.5, .62), (59.6, 42.7, .72), (59.2, 43.3, .5), (68.3, 40.5, .85), (67.9, 40.15, .5)): x, y = P(lon, lat); oa = np.maximum(oa, np.exp(-(np.hypot(XX - x, YY - y) / r / (.82 + .5 * n2)) ** 2 * 1.2))
    oa = sm(.3, .52, oa * (1 - .8 * ust) * (1 - np.clip(kind * 1.25, 0, 1)) * (1 - .6 * sea))
    q = 2; c = .235; gx, gy = XX[::q, ::q] * .92 + YY[::q, ::q] * .38, YY[::q, ::q] * .92 - XX[::q, ::q] * .38; ix, iy = np.floor(gx / c).astype(int), np.floor(gy / c).astype(int); J = rng.random((256, 256, 3)).astype('float32'); best = np.full(gx.shape, 9., 'float32'); sec = best.copy(); idc = np.zeros(gx.shape, 'float32')
    for a in (-1, 0, 1):
        for b in (-1, 0, 1):
            u, v = (ix + a) & 255, (iy + b) & 255; d = np.maximum(np.abs(gx / c - (ix + a) - .5 - (J[u, v, 0] - .5) * .55), np.abs(gy / c - (iy + b) - .5 - (J[u, v, 1] - .5) * .55)); nr = d < best; sec = np.where(nr, best, np.minimum(sec, d)); idc = np.where(nr, J[u, v, 2], idc); best = np.where(nr, d, best)
    up = lambda a, m=Image.BICUBIC: np.asarray(Image.fromarray(a.astype('float32'), 'F').resize((W, H), m)); fid = up(idc, Image.NEAREST); gap = up(sec - best); pal = np.stack([hexc(k) for k in ('7FBF63', '98CB6C', '5FA85A', 'B9D67A', '74B768', 'F4EFD8', '8CC56B', 'E9CC62', '6BB060', 'A6D17B')]); fld = pal[(fid * 9.99).astype(int)]
    row = np.sin((XX * np.where(fid > .5, 1, .25) + YY * np.where(fid > .5, .25, 1)) * 150); fld = fld + row[..., None] * 6 + (n3[..., None] - .5) * 14; fld = mix(fld, 1 - sm(.03, .12, gap), hexc('4F9450')); col = mix(col, oa, fld); col = mix(col, (1 - np.abs(oa * 2 - 1)) * .55, hexc('A9A85A'))
    # mountains: olive foot, rock, light ridges
    g = np.gradient(h); lit = np.clip((g[1] * .7 + g[0] * .7) * PX * .55, -.5, .5); col = mix(col, sm(.12, .5, kind), hexc('A9A872') + (n3[..., None] - .5) * 30); col = mix(col, sm(.4, .85, kind), hexc('A6917A') + (n3[..., None] - .5) * 34); col = mix(col, sm(.33, .5, h) * sm(.4, .7, kind), hexc('EDEFF4')); col = col * (1 - lit[..., None] * .55)
    # water: a dark bank, a bright bed
    im = Image.new('L', (W * 2, H * 2)); d = ImageDraw.Draw(im)
    for w, L in riv.values():
        for i, (a, b) in enumerate(zip(L, L[1:])): r = w * PX * (.55 + .45 * min(1, (i + 6) / 40)); A, B = [tuple(2 * v for v in pix(q_)) for q_ in (a, b)]; d.line([A, B], 255, round(2 * r)); d.ellipse([B[0] - r, B[1] - r, B[0] + r, B[1] + r], 255)
    for L in lake.values(): d.polygon([tuple(2 * v for v in pix(q_)) for q_ in L], 255)
    wet = np.asarray(im.resize((W, H), Image.LANCZOS), 'float32') / 255; bank = np.asarray(im.resize((W, H)).filter(ImageFilter.GaussianBlur(7)), 'float32') / 255; col = mix(col, np.clip(bank * 1.7, 0, 1) * .6, hexc('3E8C58')); col = mix(col, wet, hexc('23A9C6') + (n3[..., None] - .5) * 36)
    # the shore of 1960, dashed
    im = Image.new('L', (W, H)); d = ImageDraw.Draw(im); L = [pix(P(*q_)) for q_ in spline(SHORE60, 14)]; acc = 0
    for a, b in zip(L, L[1:]):
        s = math.dist(a, b); on = (acc // 13) % 2 == 0; acc += s
        if on: d.line([a, b], 255, 4)
    col = mix(col, np.asarray(im.filter(ImageFilter.GaussianBlur(.8)), 'float32') / 255 * (1 - ust) * .85, hexc('1D8FA8'))
    # painted rim like on a plate: white glaze, a cobalt line with dots
    col = mix(col, 1 - sm(.085, .1, rim), hexc('F8F4EA')); col = mix(col, sm(.028, .036, rim) * (1 - sm(.058, .066, rim)), hexc('1F49B6'))
    cx, cy = pix(P(56.95, 43.75)); R = 1.02 * PX; k = 3; im = Image.new('RGBA', (int(R * 2 * k) + 8,) * 2); d = ImageDraw.Draw(im); c = im.size[0] / 2; pt = lambda r, t: (c + r * R * k * math.sin(t), c - r * R * k * math.cos(t)); blue, red, gold = (31, 73, 182, 235), (203, 40, 64, 240), (226, 160, 40, 240)
    for r, w in ((.98, 5), (.9, 2), (.5, 3)): d.ellipse([c - r * R * k, c - r * R * k, c + r * R * k, c + r * R * k], outline=blue, width=w * k)
    for i in range(72): t = i * math.pi / 36; d.line([pt(.9, t), pt(.98 if i % 6 else .84, t)], blue, k * (1 if i % 6 else 3))
    for i in range(16): t = (i + .5) * math.pi / 8; q = pt(.7, t); d.ellipse([q[0] - 4 * k, q[1] - 4 * k, q[0] + 4 * k, q[1] + 4 * k], fill=gold)
    for i in list(range(1, 8, 2)) + list(range(0, 8, 2)): t = i * math.pi / 4; L_ = .84 if i % 2 == 0 else .56; w = .15 if i % 2 == 0 else .11; [d.polygon([pt(L_, t), pt(w, t + s * math.pi / 4), (c, c)], fill=(red if i == 0 else blue) if s > 0 else (248, 244, 234, 245), outline=blue if i else red) for s in (1, -1)]
    d.ellipse([c - .07 * R * k, c - .07 * R * k, c + .07 * R * k, c + .07 * R * k], fill=gold); im = im.resize((im.size[0] // k,) * 2, Image.LANCZOS); lay = Image.new('RGBA', (W, H)); lay.paste(im, (int(cx - im.size[0] / 2), int(cy - im.size[1] / 2))); la = np.asarray(lay, 'float32'); col = mix(col, la[..., 3] / 255 * .9, la[..., :3])
    out = Image.fromarray(np.clip(col, 0, 255).astype('uint8')); out.save(os.path.join(tex, 'world.png')); np.save(os.path.join(tex, 'world_h.npy'), h[::4, ::4])
    json.dump(dict(box=[X0, X1, Y0, Y1], ring=[[round(v, 4) for v in q_] for q_ in ring], city={k: dict(at=[round(v, 3) for v in spot[k]], pin=[round(v, 3) for v in P(*a)], geo=list(a)) for k, (a, b) in CITY.items()}, river={k: dict(w=w, line=[[round(v, 4) for v in q_] for q_ in L]) for k, (w, L) in riv.items()}, lake={k: [[round(v, 4) for v in q_] for q_ in L] for k, L in lake.items()}, range=[dict(line=[[round(v, 4) for v in P(*q_)] for q_ in L], z=z, w=w, kind=t) for L, z, w, t in RANGE]), open(os.path.join(tex, 'world.json'), 'w'))
    print('WORLD', out.size, 'ring', len(ring), 'height', round(float((h * inside).min()), 3), round(float((h * inside).max()), 3)); return out, inside, ring, spot


if __name__ == '__main__':
    out, inside, ring, spot = main(sys.argv[1], sys.argv[2])
    if len(sys.argv) > 3:                  # a picture to look at
        a = np.asarray(out, 'float32') * inside[..., None] + (1 - inside[..., None]) * np.array([18, 125, 133]); im = Image.fromarray(a.astype('uint8')); d = ImageDraw.Draw(im)
        for k, (p, q) in CITY.items(): x, y = pix(P(*p)); u, v = pix(P(*q)); r = .72 * PX; d.ellipse([u - r, v - r, u + r, v + r], outline=(203, 40, 64), width=4); d.line([x, y, u, v], (255, 255, 255), 3); d.ellipse([x - 7, y - 7, x + 7, y + 7], fill=(242, 172, 42)); d.text((u - 20, v), k, fill=(0, 0, 0))
        im.resize((W * 3 // 4, H * 3 // 4), Image.LANCZOS).save(sys.argv[3])
