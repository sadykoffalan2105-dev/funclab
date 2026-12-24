"""The carpet of functions: a loom around the space (x, coefficient, y), a gate that carries the coordinate plane, a ring that marks a point, a needle that grows out of it, a shuttle and two side stands. The carpet, its threads and the glass are drawn by src/three/loom.ts.
usage: blender -b --factory-startup --python fl_loom.py -- OUT_DIR export[,atlas,samples] | view:WIDTH:HEIGHT:SAMPLES"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fl_machine import *

KEEP = ('Gate', 'Eye', 'Needle', 'Shuttle', 'Roll', 'Side')
B, PX, PY = -4.5, 4.86, 3.78            # top of the platform, places of the posts
AT = dict(Gate=16, Eye=24, Needle=30, Shuttle=46, Roll=56, Side=68)


def ring(n, R, r, m, p, loc=(0, 0, 0), seg=30):
    """a ring that looks at the viewer"""
    o = lathe(n, [(R + r * cos(a), r * sin(a)) for a in [2 * pi * k / 8 for k in range(9)]], m, seg, parent=p, loc=loc); o.rotation_euler = (radians(90), 0, 0); return o


def skein(x, y, z, p, c, s=1.0):
    """a hank of wool on a beam: a loop, a white band and a heavy end"""
    lathe_v([(0, -1.32), (.09, -1.31), (.2, -1.16), (.235, -.92), (.2, -.62), (.1, -.36), (.085, -.3), (.13, -.2), (.13, 0), (0, 0)], p, c, 14, (x, y, z), ribs=(7, .12), smooth=60, rough=.9)
    lathe_v([(.09, -.4), (.135, -.37), (.135, -.27), (.09, -.24)], p, 'cream', 14, (x, y, z), rough=.9)


def yarn(r, loc, p, c, c2):
    """a ball of wool with its threads"""
    ball_v(r, loc, p, c, sub=2, rough=.95); rng = random.Random(int(loc[0] * 91 + loc[1] * 17))
    for k in range(5):
        u = Vector((rng.uniform(-1, 1), rng.uniform(-1, 1), rng.uniform(-1, 1))).normalized(); v = u.orthogonal().normalized(); w = u.cross(v); h = rng.uniform(-.55, .55) * r; q = math.sqrt(r * r - h * h) * 1.01
        tube_v([tuple(Vector(loc) + u * h + (v * cos(a) + w * sin(a)) * q) for a in [2 * pi * i / 14 for i in range(15)]], .024 * r / .4, p, c2, 4, rough=.95)


def loom3():
    r = empty('Loom'); wd, gd, tq, co, iv, an = mat('wood', .5, 'carved'), mat('gold', .28), mat('turq', .22), mat('cobalt', .22), mat('ivory', .5), mat('anor', .3); b = lambda s, m, p, v=.05, e=r, **k: box('Bx', s, m, p, v, e, **k)
    # platform: carved wood, a band of tiles, a light floor on which the shadow of the carpet can be seen
    b((11.3, 9.1, .32), wd, (0, 0, B - .8), .1, uvscale=.3); b((10.95, 8.75, .46), mat('turq', .25, 'tiles'), (0, 0, B - .43), .03, uvscale=.26, seg=1); b((11.1, 8.9, .13), gd, (0, 0, B - .16), .05); b((10.86, 8.66, .16), mat('white', .45), (0, 0, B - .08), .05, uvscale=.2)
    for s in (-1, 1): b((8.7, .09, .02), co, (0, s * 3.3, B + .004), 0, seg=1); b((.09, 6.7, .02), co, (s * 4.32, 0, B + .004), 0, seg=1)
    for sx in (-1, 1):
        for sy in (-1, 1):
            # the posts in front end at the rail, so that nothing stands before the carpet
            q, hi = (sx * PX, sy * PY, B), sy > 0; foot = [(0, 0), (.4, 0), (.4, .25), (.3, .33), (.2, .5), (.35, .8), (.37, 1.02), (.27, 1.36), (.17, 1.62), (.15, 1.85)]; top = 8.8 if hi else 4.72
            lathe('Post', foot + ([(.14, 7.2), (.21, 7.4), (.16, 7.56), (.27, 7.95), (.33, 8.3), (.33, 8.5), (0, 8.5)] if hi else [(.15, 3.5), (.21, 3.68), (.16, 3.82), (.25, 4.12), (.29, 4.4), (.29, 4.68), (0, 4.68)]), wd, 20, uvs=(3, 6 if hi else 3), parent=r, loc=q)
            lathe('PostR', [(.16, 1.7), (.215, 1.76), (.16, 1.82)], tq, 20, parent=r, loc=q); lathe('PostT', [(z0, top + z1) for z0, z1 in ((.3, 0), (.3, .06), (.12, .12), (.2, .26), (.21, .36), (.1, .52), (.05, .62), (0, .76))], gd, 20, parent=r, loc=q); ball('Foot', .3, co, (sx * 5.2, sy * 4.1, B - 1.08), (1, 1, .7), r, 2)
        # rail of the gate at the height of zero
        b((.22, 7.3, .26), wd, (sx * PX, 0, -.02), .04, uvscale=.6); b((.1, 7.3, .06), gd, (sx * PX, 0, .14), .02, seg=1)
    b((10.3, .34, .34), wd, (0, PY, B + 8.66), .06, uvscale=.6)
    # a shelf for the numbers of the coefficient
    b((1.2, 7.9, .1), iv, (PX + .87, -.5, 0), .03, rot=(0, .73, 0)); [b((.8, .12, .14), gd, (PX + .42, y, -.14), .03) for y in (-2.9, 0, 2.6)]  # numbers of the coefficient, turned to the viewer
    # finished carpet on the roller behind
    e = empty('Roll', (0, AT['Roll'], 0), r); o = lathe('RollC', [(0, -4.3), (.44, -4.3), (.46, -4.2), (.46, 4.2), (.44, 4.3), (0, 4.3)], mat('anor', .85, 'carpet'), 28, uvs=(1, 3), parent=e, loc=(0, PY - .02, B + 1.25)); o.rotation_euler = (0, radians(90), 0)
    for s in (-1, 1): d = lathe('RollE', [(0, 0), (.62, 0), (.62, .14), (0, .14)], co, 24, parent=e, loc=(s * 4.3, PY - .02, B + 1.25)); d.rotation_euler = (0, radians(90 * s), 0)
    for k, c in enumerate(('red', 'turq', 'saffron', 'cobalt')): [skein(s * (4.2 - k * .62), PY - .02, B + 8.52, r, c) for s in (-1, 1)]
    # the gate: a frame on wheels, inside it the coordinate plane
    g = empty('Gate', (0, AT['Gate'], 0), r); H = 4.2
    for s in (-1, 1):
        b((.2, .2, 2 * H), co, (s * H, 0, 0), .05, g); b((2 * H, .2, .2), co, (0, 0, s * H), .05, g); [b((.52, .27, .52), gd, (s * H, 0, t * H), .08, g) for t in (-1, 1)]; [ball('GtB', .12, an, (s * H, -.15, t * H), (1, .6, 1), g, 2) for t in (-1, 1)]
        b((.55, .2, .2), gd, (s * 4.52, 0, .46), .04, g); b((.34, 1.15, .24), co, (s * PX, 0, .5), .06, g)
        for t in (-1, 1): w = lathe('Whl', [(0, -.07), (.2, -.07), (.23, -.05), (.23, .05), (.2, .07), (0, .07)], gd, 20, parent=g, loc=(s * PX, t * .36, .4)); w.rotation_euler = (0, radians(90), 0)
    lathe('Top', [(0, 0), (.3, 0), (.3, .1), (.12, .16), (.1, .3), (0, .3)], gd, 20, parent=g, loc=(0, 0, H + .08))
    # the ring stands at the point A, the needle grows out of it and crosses the whole carpet
    n = empty('Needle', (0, AT['Needle'], 0), r); tube('Nd', [(0, 0, 0), (0, 8.7, 0)], .062, gd, 12, n); capsule('NdT', (0, 8.7, 0), (0, 9.6, 0), .062, .006, gd, n, 12)
    n = empty('Eye', (0, AT['Eye'], 0), r); ring('NdR', .3, .06, gd, n); ball('NdC', .13, an, (0, -.02, 0), (1, 1, 1), n, 2)
    for k in range(4): a = pi / 4 + pi / 2 * k; tube('NdS', [(.1 * cos(a), 0, .1 * sin(a)), (.27 * cos(a), 0, .27 * sin(a))], .028, gd, 6, n)
    tube_v(spline([(0, 0, -.32), (.1, -.02, -.6), (-.1, -.04, -.95), (.1, -.02, -1.3), (-.02, 0, -1.6)], 5), .035, n, 'red', 6, rough=.9)
    # the shuttle
    s = empty('Shuttle', (0, AT['Shuttle'], 0), r); o = lathe('Sh', [(0, -.8), (.06, -.7), (.15, -.45), (.21, -.18), (.22, 0), (.21, .18), (.15, .45), (.06, .7), (0, .8)], wd, 18, uvs=(2, 2), parent=s); o.rotation_euler = (0, radians(90), 0)
    o = lathe('ShB', [(0, -.32), (.2, -.32), (.2, -.27), (.16, -.25), (.19, 0), (.16, .25), (.2, .27), (.2, .32), (0, .32)], an, 16, parent=s, loc=(0, 0, .1)); o.rotation_euler = (0, radians(90), 0); [ball('ShT', .055, gd, (t * .8, 0, 0), (1.6, 1, 1), s, 2) for t in (-1, 1)]
    # side stands: wool and rolled carpets
    d = empty('Side', (0, AT['Side'], 0), r); z = B - .45
    for s in (-1, 1): q = (s * 7.4, -1.7, 0); lathe('Pd', [(0, z), (1.72, z), (1.78, z - .06), (1.78, z - .16), (1.7, z - .2)], mat('white', .45), 44, uv='top', parent=d, loc=q); lathe('PdR', [(1.7, z - .16), (1.84, z - .18), (1.84, z - .28), (1.7, z - .3)], gd, 44, parent=d, loc=q); lathe('PdT', [(1.76, z - .28), (1.76, z - .56)], mat('white', .25, 'tiles'), 44, uvs=(14, 1), parent=d, loc=q); lathe('PdB', [(1.74, z - .55), (1.88, z - .57), (1.88, z - .78), (0, z - .78)], wd, 44, uvs=(12, 1), parent=d, loc=q)
    x, y = 8.15, -2.55; lathe('Bsk', [(0, z), (.42, z), (.56, z + .22), (.62, z + .5), (.57, z + .52), (.5, z + .3), (0, z + .28)], mat('straw', .9, col='D8A458'), 24, uvs=(3, 1), parent=d, loc=(x, y, 0)); ring2 = lathe('BskR', [(.56, z + .48), (.65, z + .51), (.56, z + .56)], mat('wood', .5), 24, parent=d, loc=(x, y, 0))
    for (u, v, w, q, c, c2) in ((-.2, -.12, .56, .3, 'red', 'FF8C8C'), (.24, -.05, .55, .28, 'turq', 'A9E6E3'), (0, .26, .58, .29, 'saffron', 'FFE0A0'), (.02, 0, .86, .27, 'cobalt', '8FB0FF')): yarn(q, (x + u, y + v, z + w), d, c, c2)
    yarn(.36, (6.35, -2.85, z + .36), d, 'red', 'FF8C8C'); tube_v(spline([(6.5, -3.1, z + .05), (6.9, -3.25, z + .03), (7.25, -3.0, z + .03), (6.95, -2.75, z + .03), (7.35, -2.55, z + .03)], 5), .03, d, 'red', 5, rough=.95)
    for k, (u, v, w, m) in enumerate(((-8.35, -.85, .27, 'anor'), (-7.75, -.62, .27, 'cobalt'), (-8.06, -.74, .74, 'saffron'))):
        o = lathe('Rl', [(0, -.95), (.26, -.95), (.27, -.9), (.27, .9), (.26, .95), (0, .95)], mat(m, .85, 'carpet') if m == 'anor' else mat(m, .85), 20, uvs=(1, 2), parent=d, loc=(u, v, z + w)); o.rotation_euler = (0, radians(90), radians(-22)); [setattr(lathe('RlR', [(.274, -.05), (.29, 0), (.274, .05)], gd, 20, parent=o, loc=(0, 0, t * .7)), 'name', 'RlR') for t in (-1, 1)]
    return r


if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:]; out, mode = a[0], a[1]; reset(); root = loom3()
    if mode.startswith('export'): ship(root, KEEP, os.path.join(out, 'loom.glb'), mode, True)
    else:
        # a picture for the eye: everything in its place and a sample carpet
        for o in descend(root):
            if o.name.split('.')[0] in KEEP: o.location.y = {'Gate': 1.2}.get(o.name, 0)
            if o.name in ('Needle', 'Eye'): o.location = (2, -4.6, 3)
            if o.name == 'Shuttle': o.location = (-2.4, 1.2, .4)
        N = 40; V = [(-4 + 8 * i / N, -3 + 6 * j / N, max(-4, min(4, (-4 + 8 * i / N) * (-3 + 6 * j / N)))) for j in range(N + 1) for i in range(N + 1)]; mesh_obj('Demo', V, [(j * (N + 1) + i, j * (N + 1) + i + 1, (j + 1) * (N + 1) + i + 1, (j + 1) * (N + 1) + i) for j in range(N) for i in range(N)], mat('demo', .9, col='E88A93'))
        _, w, h, smp = mode.split(':'); studio('ECF1FD', res=(int(w), int(h)), samples=int(smp), strength=.9, sun=3.0); camera((14.5, -27, 12.5), (0, 0, -.4), 48); shot(os.path.join(out, 'loom.png'))
