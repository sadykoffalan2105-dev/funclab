"""The caravan road: home at kilometre 0, a well half-way, a caravanserai at kilometre 10. Every group is a node of its own, so src/three/road.ts can bring the kilometres closer together on a narrow screen.
usage: blender -b --factory-startup --python fl_road.py -- OUT_DIR export[,atlas,samples] | view:WIDTH:HEIGHT:SAMPLES[:KM[:ANGLE:LOOK]]"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fl_machine import *
from fl_cities import ADB, BRK, WD, yurt, saxaul, arba, star8
from fl_folk import person
import fl_more

G = fl_more.G
KEEP = ('Land', 'Far', 'Home', 'Camp', 'Mid', 'Cart', 'Gate', 'Post', 'PostB', 'Cloud')
AT = dict(Home=0, Camp=2.75, Mid=5.1, Cart=7.45, Gate=10)          # kilometres
LANES = (.05, 1.75)                                              # the front and the back lane


def group(n, y, r): e = empty(n, (AT[n], y, 0), r); return e


def sm(a, b, x): t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t)


def land(r):
    """flat road, dunes behind it; the colours live in the vertices"""
    X = [-7 + 24 * i / 150 for i in range(151)]; Y = [-9, -6, -4, -3, -2.4, -2.0] + [-1.75 + .11 * k for k in range(45)] + [3.2 + .2 * k for k in range(1, 23)]; rng = random.Random(4); V, F, C = [], [], []

    def h(x, y):
        s = sm(4.1, 7.0, y); a = 1 - abs(sin(.42 * x + .3 * y + .75 * sin(.43 * x + 1))); b = 1 - abs(sin(.95 * x - .5 * y + 1.7 + .5 * sin(.8 * x))); return s * (.12 + .5 * a ** 1.4 + .2 * b ** 1.5) + (.035 * sin(1.7 * x + y) * sm(2.5, 3.4, y) if y > 0 else .03 * sin(1.3 * x) * sm(1.8, 3, -y))
    S, L, P, Q, T = (Vector(srgb(c)[:3]) for c in ('F0CB8D', 'FBE3B3', 'DDAE74', 'F7E5C2', 'E3C08E'))
    for y in Y:
        for x in X:
            z = h(x, y); V.append((x, y, G + z)); d = h(x + .12, y) - h(x - .12, y); c = S.lerp(L, max(0, min(1, .35 * z + 2.2 * -d))) if d < 0 else S.lerp(P, min(1, 1.5 * d)); e = .1 * sin(2.3 * x) + .06 * sin(5.1 * x + 1); on = sm(-1.18, -.92, y + e) * (1 - sm(2.5, 2.8, y + e)); c = c.lerp(Q, on)
            for l in LANES:
                for s in (-.2, .2): c = c.lerp(T, .8 * on * math.exp(-((y - l - s - .03 * sin(1.9 * x + l)) / .07) ** 2))
            C.append(tuple(max(0, q * (1 + rng.uniform(-.035, .035))) for q in c) + (1,))
    n = len(X); F = [(j * n + i, j * n + i + 1, (j + 1) * n + i + 1, (j + 1) * n + i) for j in range(len(Y) - 1) for i in range(n - 1)]; e = empty('Land', (0, 0, 0), r)
    o = mesh_obj('LandM', V, F, mat('side_land', .95, None, nrm='adobe_n', vc=True), lambda f, v, c: (c.x * .55, c.y * .55), 60, e); a = o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    for d, c in zip(a.data, C): d.color = c


def far(r):
    """pale mountains behind the dunes"""
    e = empty('Far', (0, 0, 0), r)
    for y, h0, a, c0, c1, k in ((9.4, .02, .95, 'C3D9F0', 'EAF3FB', 1.0), (9.0, -.16, .72, 'A9C6E8', 'DCE9F7', 1.7)):
        X = [-7 + 24 * i / 90 for i in range(91)]; z = lambda x: h0 + a * (.5 * abs(sin(.62 * k * x + .4)) + .33 * abs(sin(1.37 * k * x + 2)) + .17 * abs(sin(3.3 * k * x + 1))); V = [(x, y, G - .9) for x in X] + [(x, y, G + z(x)) for x in X]; n = len(X)
        o = mesh_obj('FarM', V, [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)], mat('world_far', 1, vc=True), None, 60, e); q = o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); A, B = srgb(c1), srgb(c0)
        for d, i in zip(q.data, range(2 * n)): d.color = A if i < n else B


def home(r):
    e = group('Home', 3.2, r); w = ADB('cream'); wh = mat('white', .4); tq = mat('turq', .3); wd = mat('wood', .5, 'carved'); b = lambda s, m, p, v=.04, **k: box('H', s, m, p, v, e, **k)
    b((1.85, 1.2, 1.12), w, (.2, .45, G + .56), .07); b((1.97, 1.32, .1), ADB('adobe'), (.2, .45, G + 1.15), .04); b((1.7, 1.05, .06), ADB('clay'), (.2, .45, G + 1.2), .02)
    for k in range(9): x = -.62 + .205 * k; tube('Beam', [(x, -.24, G + 1.02), (x, .1, G + 1.02)], .032, mat('wood', .6), 8, e)
    arch_panel(.4, .52, .13, wd, (0, -.158, G), 0, e, tq, .034, 3); arch_panel(.27, .25, .1, mat('deep', .3, 'lattice'), (.55, -.158, G + .42), 0, e, wh, .024, 5); arch_panel(.27, .25, .1, mat('deep', .3, 'lattice'), (.93, -.158, G + .42), 0, e, wh, .024, 5); b((.62, .3, .05), mat('stone', .6), (0, -.28, G + .025), .015)
    b((.36, .02, .5), mat('anor', .85, 'carpet'), (-.5, -.166, G + .62), .004, uvscale=1.4); [ball('HangB', .02, mat('gold', .3), (-.5 + s * .17, -.17, G + .88), parent=e, sub=1) for s in (-1, 1)]
    column(1.35, -.62, 1.0, e, .85); column(1.95, -.62, 1.0, e, .85); column(1.95, .2, 1.0, e, .85); b((.95, 1.15, .07), mat('wood', .6), (1.6, -.12, G + 1.04), .015); b((.8, .8, .05), mat('stone', .6), (1.65, -.15, G + .025), .015)      # a small porch
    lathe('Chim', [(.09, 0), (.09, .2), (.12, .22), (.12, .28), (.07, .28), (.07, .2)], ADB('adobe'), 16, parent=e, loc=(.8, .75, G + 1.2)); tandir(1.62, -.2, e); tree2(-.5, 1.35, 1.25, 'bloom', e, 3); tree2(1.62, .95, 1.2, 'round', e, 2)
    q = person('opa', e); q.location = (.74, -.5, G); q.rotation_euler = (0, 0, radians(-12)); q = person('mushuk', e); q.location = (1.08, -.68, G); q.rotation_euler = (0, 0, radians(-30))
    for x, c in ((.27, 'cobalt'), (.38, 'turq')): lathe_v([(0, 0), (.06, 0), (.09, .08), (.07, .16), (.035, .2), (.05, .24), (.03, .235), (0, .2)], e, c, 16, (x, -.3, G), 'white', 'gloss' if False else 'paint', .3)
    rng = random.Random(8); tufts(e, [(rng.uniform(-.8, 2.2), rng.uniform(-.5, -.25)) for _ in range(16)], rng, ('leafA', 'leafD'), .1, 5)


def camp(r):
    e = group('Camp', 3.55, r); yurt(0, .1, e, 1.75); f = empty('CampF', (.05, -.98, G), e); [tube_v([(.12 * cos(a), .12 * sin(a), .015), (0, 0, .11)], .018, f, 'wood', 6) for a in [2 * pi * k / 6 for k in range(6)]]; [ball_v(.034, (.17 * cos(a), .17 * sin(a), .012), f, 'rock', sub=1, rough=.9) for a in [2 * pi * k / 10 for k in range(10)]]
    lathe('Fire', [(0, .02), (.055, .03), (.06, .08), (.034, .15), (0, .23)], mat('glow', .4, emit=1, col='FF9A2E'), 9, parent=f, smooth=60); saxaul(-.95, -.25, 1.2, e, 3); saxaul(.98, .35, 1.0, e, 6); rng = random.Random(3)
    for k in range(3): box_v((.17, .13, .12), (.72 + .2 * (k % 2), -.62 - .06 * (k % 2), G + .06 + .12 * (k // 2)), e, ('anor', 'turq', 'saffron')[k], .03, (0, 0, .2 * k))
    stones(e, [(rng.uniform(-1.1, 1.1), rng.uniform(-1.0, -.6)) for _ in range(7)], rng, 'rock', 'clay', .05)


def mid(r):
    """a well under a mulberry tree, a tea bed, a guest and a donkey"""
    e = group('Mid', 3.45, r); st = mat('stone', .7); lathe('Well', [(.36, 0), (.36, .3), (.4, .31), (.4, .4), (.27, .4), (.27, .1), (0, .1)], st, 28, uvs=(6, 1), parent=e, loc=(-.35, -.1, G)); lathe('WellW', [(0, .24), (.27, .24)], mat('turq', .1), 20, parent=e, loc=(-.35, -.1, G)); [lathe('WellT', [(.365, z), (.375, z + .02), (.365, z + .04)], mat('turq', .25), 28, parent=e, loc=(-.35, -.1, G)) for z in (.08, .2)]
    for s in (-1, 1): tube_v([(-.35 + s * .38, -.1, G), (-.35 + s * .38, -.1, G + .98)], .032, e, 'wood', 8)
    tube_v([(-.8, -.1, G + .8), (.1, -.1, G + .8)], .036, e, 'wood', 8); tube_v([(-.35, -.1, G + .8), (-.35, -.1, G + .5)], .01, e, 'cream', 5); lathe_v([(0, 0), (.07, 0), (.09, .13), (.075, .13), (.06, .02), (0, .02)], e, 'wood', 14, (-.35, -.1, G + .38)); V = [(-.86, -.42, .93), (.16, -.42, .93), (.16, -.1, 1.17), (-.86, -.1, 1.17), (-.86, .22, .93), (.16, .22, .93)]
    o = mesh_obj('WRoof', [(x, y, z + G) for x, y, z in V], [(0, 1, 2, 3), (3, 2, 5, 4)], mat('anor', .6), None, 20, e); o.modifiers.new('s', 'SOLIDIFY').thickness = .045
    tree2(.95, .5, 1.42, 'round', e, 9); topchan(1.05, -.32, radians(-8), e, 1.0); q = person('bobo', e); q.location = (.38, -.5, G); q.rotation_euler = (0, 0, radians(-24)); q = person('eshak', e); q.location = (-1.12, -.25, G); q.rotation_euler = (0, 0, radians(58)); q.scale = (.85,) * 3
    rng = random.Random(12); tufts(e, [(rng.uniform(-.9, 1.6), rng.uniform(-.75, .3)) for _ in range(26)], rng, ('leafA', 'leafD'), .11, 5)


def cart(r):
    e = group('Cart', 3.35, r); arba(0, -.1, radians(168), e, 1.15); saxaul(1.0, .35, 1.25, e, 11); saxaul(-1.1, .5, 1.0, e, 12); sack(.62, -.5, e, 'anor', s=1.2); sack(.84, -.38, e, 'turq', s=1.1); rng = random.Random(6); stones(e, [(rng.uniform(-1.2, 1.2), rng.uniform(-.7, .4)) for _ in range(9)], rng, 'rock', 'clay', .06); tufts(e, [(rng.uniform(-1.2, 1.3), rng.uniform(-.6, .5)) for _ in range(12)], rng, ('olive', 'saxaul'), .12, 5)


def gate(r):
    e = group('Gate', 3.3, r); bk = mat('sand', .78, 'brick', nrm='brick_n'); br = BRK('sand'); tl = mat('turq', .22, 'tiles')
    p = pishtaq(1.5, 1.72, .42, .72, .7, .44, bk, mat('deep', .6), (0, .2, G), e, trim=mat('turq', .3), uvs=.7, band=tl); [star8(s * .56, .16 + .235 * k, p) for s in (-1, 1) for k in range(6)]
    for s in (-1,):
        w = empty('Wing', (s * 1.2, .5, G), e)
        for k in range(3): x = (k - 1) * .3; lathe('Hc', [(.145, 0), (.145, .92), (.11, 1.0), (0, 1.02)], br, 14, uvs=(2, 5), parent=w, loc=(x, 0, 0)); box('Hw', (.31, .22, .9), br, (x, .13, .45), .01, w, uvscale=1.6, seg=1)
        tower(.13, .1, 1.28, br, (s * 1.78, .5, G), mat('turq', .22), e, 18, 'Tw', 10)
    dome2(.4, (.0, 1.15, G + .95), mat('turq', .16), .3, bk, e, windows=8); q = person('savdogar', e); q.location = (-.62, -.5, G); q.rotation_euler = (0, 0, radians(-22)); sack(-.98, -.42, e, 'saffron', s=1.2); sack(-1.2, -.34, e, 'cobalt', s=1.1); lamp(.62, -.42, e, .8)


def posts(r):
    for n, y, h, c in (('Post', -1.22, .3, 'turq'), ('PostB', -1.22, .42, 'saffron')):
        e = empty(n, (-4 if n == 'Post' else -5, y, 0), r); lathe('Pst', [(.085, G), (.085, G + h * .72)], mat('white', .3), 20, parent=e); lathe('PstT', [(.085, G + h * .72), (.1, G + h * .74), (.1, G + h * .84), (.06, G + h), (0, G + h * 1.05)], mat(c, .22), 20, parent=e); lathe('PstF', [(.12, G), (.12, G + .035), (.085, G + .05)], mat('stone', .7), 20, parent=e)
        box('Line', (.04 if n == 'PostB' else .02, 3.55, .008), mat('cream', .8), (0, 2.02, G + .004), 0, e)


def cloud(r):
    e = empty('Cloud', (3.4, 8.6, G + 1.0), r); [ball_v(q, (x, 0, z), e, 'white', None, (1.15, .7, .8), 2) for x, z, q in ((-.5, 0, .26), (-.12, .1, .36), (.32, .04, .3), (.68, -.04, .19))]


def road3(): r = empty('Road', (0, 0, -G)); [f(r) for f in (land, far, home, camp, mid, cart, gate, posts, cloud)]; return r


if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:]; out, mode = a[0], a[1]; reset(); root = road3()
    if mode.startswith('export'): ship(root, KEEP, os.path.join(out, 'road.glb'), mode, True)
    else:
        q = mode.split(':'); w, h, smp = q[1:4]; K = float(q[4]) if len(q) > 4 else 1.0; el, zl = (radians(float(q[5])), float(q[6])) if len(q) > 6 else (radians(13), 1.2); N = {o.name: o for o in root.children}
        for n, x in AT.items(): N[n].location.x = x * K
        N['Land'].scale.x = N['Far'].scale.x = K
        for k in range(11):
            s = N['PostB' if k % 5 == 0 else 'Post']
            for o in descend(s):
                if o.type == 'MESH': c = o.copy(); bpy.context.collection.objects.link(c); c.parent = None; c.matrix_world = Matrix.Translation((k * K - s.location.x, 0, -G)) @ Matrix.Translation(s.location) @ o.matrix_basis
        from fl_chars import iks, animate_iks, play, merge_rigid
        if K < 1: N['Camp'].location.y = N['Cart'].location.y = -99
        for x, y, s in ((3.4, LANES[0], .7 if K == 1 else .85),) + (((6.3, LANES[1], .7),) if el > radians(15) else ()): c = iks(root); animate_iks(c); merge_rigid(c['root']); play(c['root'], 'Walk'); c['root'].location = (x * K, y, G); c['root'].scale = (s, s, s)
        studio('BFE0F7', res=(int(w), int(h)), samples=int(smp), strength=.9, sun=3.0, sky='BFE0F7'); W = 10 * K * int(w) / (int(w) - 2 * (46 if K == 1 else 30)); D = 120; camera((5 * K, -D * cos(el), zl + D * sin(el)), (5 * K, 0, zl), 50); cam = bpy.context.scene.camera; cam.data.lens = 36 * D / W; cam.data.clip_end = 300; shot(os.path.join(out, 'road.png'))
