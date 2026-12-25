"""The gate of a city: a portal of white metal with four nested arches, doors of dark glass that are a coordinate plane, four star lamps for the four criteria, a colonnade whose tops lie on a hyperbola.
The patterns, the bars on the top, the lines of light, the graph and the sky are made by src/three/gate.ts. The same file carries the star-shaped stage of the feast (src/three/party.ts).
The viewer is at -Y, the ground is z = 0.
usage: blender -b --factory-startup --python nx_gate.py -- OUT export[,atlas,samples] | look WIDTH HEIGHT [open] [night] [strip] | stage"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from nx_kit import *
from nx_cities import one_skin, APART
from nx_live import ring

KEEP = ('LeafL', 'LeafR', 'Seal', 'Lamp', 'Chick', 'Stage', 'JetL', 'JetR')
U, OZ = .4, 1.66                    # side of a square on the doors, height of the axis Ox
HX, YD = 1.64, .36                  # the hinges, the plane of the doors
SP, RI = 3.42, 1.06                 # spring and rise of the inner arch
A = [1.65 + .17 * i for i in range(5)]; R = [RI + .2 * i for i in range(5)]; Y = [.14 - .21 * i for i in range(5)]      # four steps towards the viewer; the last one is the face of the portal
W2, H, DP = 2.86, 6.62, 2.1         # half width and height of the portal, end of the passage
NX, NZ = (-1.725, -.575, .575, 1.725), 5.97
COL = [3.62, 4.42, 5.2, 6.05, 6.9, 7.75, 8.6, 9.45]; CH = 17.2      # the columns: height = 17.2 / distance
QS = [-cos(pi * i / 34) for i in range(35)]


def arch_z(i, q): return SP + arch_y(q, R[i])


def arch(i): return [(-A[i], 0)] + [(A[i] * q, arch_z(i, q)) for q in QS] + [(A[i], 0)]


def strip(P, Q, c, parent, m='gloss', name='Srf', sm=40):
    """a surface between two lines of points"""
    n = len(P); return mesh_v(name, list(P) + list(Q), [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)], c, parent, m=m, sm=sm)


def star(r, k=.7654, a0=0.0): return [((r if i % 2 == 0 else r * k) * cos(a0 + pi * i / 8), (r if i % 2 == 0 else r * k) * sin(a0 + pi * i / 8)) for i in range(16)]


def frame(P, Q, y0, y1, c, parent, m='gloss', loc=(0, 0, 0)):
    """a flat frame in the plane of the picture between two outlines, y0 is its face"""
    n = len(P); V = [(x, y0, z) for x, z in P] + [(x, y0, z) for x, z in Q] + [(x, y1, z) for x, z in P] + [(x, y1, z) for x, z in Q]; F = []
    for i in range(n): j = (i + 1) % n; F += [(i, j, n + j, n + i), (i, 2 * n + i, 2 * n + j, j), (n + i, n + j, 3 * n + j, 3 * n + i)]
    return mesh_v('Frm', V, F, c, parent, loc, m=m, sm=20)


def cap(P, y, bulge, c, parent, m='gloss', loc=(0, 0, 0)):
    """a face with a slightly raised middle"""
    n = len(P); return mesh_v('Cap', [(x, y, z) for x, z in P] + [(0, y - bulge, 0)], [(i, (i + 1) % n, n) for i in range(n)], c, parent, loc, m=m, sm=0)


# ------------------------------------------------------------------ the portal
def portal(r):
    sk = mat('skin', .3, col='12A0A6'); wh = 'white2'
    for i in range(4):                                   # faces and reveals of the four steps
        P, Q = arch(i), arch(i + 1); strip([(x, Y[i], z) for x, z in P], [(x, Y[i], z) for x, z in Q], wh, r); strip([(x, Y[i], z) for x, z in Q], [(x, Y[i + 1], z) for x, z in Q], 'E9EEF9', r)
    y = Y[4]; B = arch(4); K = [p for p in B[1:-1]]; e = W2 - .16
    V, F = [], []                                        # the face of the portal
    def quad(*q): n = len(V); V.extend(q); F.append((n, n + 1, n + 2, n + 3))
    for a, b in zip(K, K[1:]): quad((a[0], y, a[1]), (b[0], y, b[1]), (b[0], y, H), (a[0], y, H))
    for s in (-1, 1): quad((s * A[4], y, 0), (s * e, y, 0), (s * e, y, SP), (s * A[4], y, SP)); quad((s * A[4], y, SP), (s * e, y, SP), (s * e, y, H), (s * A[4], y, H))
    o = mesh_v('Face', V, F, wh, r, m='gloss', sm=0); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-4); bm.to_mesh(o.data); bm.free()      # one piece: the baked shade has no seams
    for s in (-1, 1):                                    # the round edge and the side
        C = [(s * (e + .16 * sin(t)), y + .16 - .16 * cos(t)) for t in [pi / 2 * k / 6 for k in range(7)]] + [(s * W2, 2.6)]; strip([(x, q, 0) for x, q in C], [(x, q, H) for x, q in C], wh, r, sm=60)
    P = arch(0); strip([(x, Y[0], z) for x, z in P], [(x, DP, z) for x, z in P], 'DFE6F6', r)      # the passage and its lines of light
    for q in (.78, 1.25, 1.72): led([(x * .985, q, z * (.992 if z > 1 else 1)) for x, z in P], .02, 'BFE9FF', r, 5)
    strip([(x, DP, z) for x, z in P], [(x * 1.7, DP, z * 1.45) for x, z in P], 'C9D3EC', r)
    strip([(A[0] * q, YD - .02, 3.5) for q in QS], [(A[0] * q, YD - .02, max(3.5, arch_z(0, q))) for q in QS], '2A4FD0', r, 'pane')       # coloured glass above the doors
    box_v((3.3, .3, .17), (0, .28, 3.4), r, wh, .03, m='gloss'); box('Bx', (3.3, .02, .03), sk, (0, .12, 3.36), 0, r, seg=1)
    # the screen of the lamps, the cornice with its light
    box_v((4.72, .1, 1.02), (0, y - .02, NZ), r, '0C1846', .04, m='gloss'); frame([(-2.4, -.55), (2.4, -.55), (2.4, .55), (-2.4, .55)], [(-2.34, -.49), (2.34, -.49), (2.34, .49), (-2.34, .49)], y - .1, y, wh, r, loc=(0, 0, NZ))
    [box_v((.012, .02, .74), (x, y - .075, NZ), r, '3B62E8', 0, m='led') for x in (-1.15, 0, 1.15)]
    box_v((5.96, 3.4, .13), (0, .92, H + .06), r, wh, .045, m='gloss'); box('Bx', (5.56, .03, .045), sk, (0, y - .01, H - .06), 0, r, seg=1)
    # screens at the sides: the pattern in front of them comes from the browser
    for s in (-1, 1): x = s * 2.575; box_v((.34, .02, 4.72), (x, y - .004, 3.0), r, '2A4FD0', 0, m='screen'); frame([(-.2, -2.39), (.2, -2.39), (.2, 2.39), (-.2, 2.39)], [(-.165, -2.355), (.165, -2.355), (.165, 2.355), (-.165, 2.355)], y - .045, y, wh, r, loc=(x, 0, 3.0)); box_v((.62, .26, .4), (s * 2.6, y - .06, .2), r, 'DCE3F2', .04, m='gloss'); box('Bx', (.5, .02, .03), sk, (s * 2.6, y - .2, .34), 0, r, seg=1)
    box_v((5.1, .7, .06), (0, y - .2, .03), r, 'E9EDF6', .02); box_v((3.3, 2.1, .05), (0, 1.0, .02), r, 'DDE4F3', .01)


def columns(r):
    """slender columns on both sides: the farther from the axis, the lower; a line of light goes over their tops"""
    sk = mat('skin', .3, col='12A0A6')
    for s in (-1, 1):
        for k, x in enumerate(COL):
            h = CH / x; q = 1.25 if k == 0 else 1; lathe_v([(0, 0), (.24 * q, 0), (.24 * q, .05), (.14 * q, .1), (.105 * q, .3), (.1 * q, h - .16), (.15 * q, h - .05), (.15 * q, h), (0, h)], r, 'white2', 20, (s * x, .45, 0), m='gloss'); box('Bx', (.034, .02, h - .7), sk, (s * x, .45 - .118 * q, h / 2 + .02), 0, r, seg=1)
        led([(s * x, .45, CH / x + .05) for x in [COL[0] + (COL[-1] + .9 - COL[0]) * i / 30 for i in range(31)]], .017, '9FE9FF', r, 5)
    # home of the storks on the left, a sphere of light on the right
    h = CH / COL[0]; x = -COL[0]; lathe_v([(0, h - .02), (.42, h + .02), (.47, h + .07), (.45, h + .11), (0, h + .11)], r, 'white2', 30, (x, .45, 0), m='gloss'); rng = random.Random(4)
    for k in range(44):
        a = rng.uniform(0, 6.28); q = rng.uniform(.31, .42); z = h + .13 + rng.uniform(0, .24); t = a + pi / 2 + rng.uniform(-.5, .5); l = rng.uniform(.2, .34); c = Vector((x + q * cos(a), .45 + q * sin(a), z)); v = Vector((cos(t), sin(t), rng.uniform(-.22, .22))) * l; tube_v([tuple(c - v), tuple(c + v)], rng.uniform(.015, .025), r, rng.choice(('A77B45', '8B6236', 'C49A5C', '6E4E2C')), 4)
    lathe_v([(0, h + .2), (.27, h + .2), (.36, h + .28), (.39, h + .34)], r, 'C49A5C', 18, (x, .45, 0))
    c = (COL[0], .45, h + .4)
    for a, b in ((0, 0), (90, 0), (90, 60), (90, -60)): o = ring(r, .33, .014, 0, 'BFE9FF', 'led', 30, 5); o.location = c; o.rotation_euler = (radians(a), 0, radians(b))
    ball('Orb', .13, mat('skin', .3), c, (1, 1, 1), r, 2)


def ground(r):
    e = empty('GroundG', (0, 0, 0), r); plaza(e, 26, 'E6EBF6', 90, 'C6D3EE'); sk = mat('skin', .3); y = Y[4] - .56; k = 0
    while y > -10.5:                                     # the way to the doors: the axis Oy goes on along its middle
        h = .62
        for i in range(4): t = ((i * 7 + k * 5) % 9 - 4) * .008; box_v((.8, h - .03, .05), ((i - 1.5) * .83, y - h / 2, .0), r, tuple(min(1, q * (1 + t)) for q in srgb('F3F5FB')), 0)
        y -= h; k += 1
    for s in (-1, 1): box('Bx', (.05, 9.2, .035), sk, (s * 1.74, -5.9, .015), 0, r, seg=1)
    box_v((.022, 9.2, .012), (0, -5.9, .03), r, '9FE9FF', 0, m='led')
    for s in (-1, 1):
        P = turn(rrect(5.4, 1.7, .4, 6), 0, s * 6.35, -1.75); pool2(P, r, .05); e = empty('JetL' if s < 0 else 'JetR', (0, 0, .06), r)      # the fountains rise with every lamp
        for q, h in ((4.5, 1.7), (5.7, 1.3), (6.9, 1.0), (8.1, .8)): jets(e, s * q, -1.75, 7, .26, h)
        lawn(turn(rrect(5.6, 1.1, .3, 5), 0, s * 6.4, -3.5), r); shrubs([(s * 3.8, -.5), (s * 9.4, -.5)], 16, r, 3 + s, (.12, .2)); [tree(s * x, y_, k_, kind, r, i) for i, (x, y_, k_, kind) in enumerate(((4.7, -3.5, 1.15, 'ball'), (6.4, -3.45, 1.4, 'tall'), (7.9, -3.55, 1.25, 'ball'), (10.6, -1.2, 2.0, 'ball'), (11.6, 1.6, 2.2, 'tall')))]
        x, y = (2.98, -1.55) if s > 0 else (-3.42, -1.35); Q = rrect(.74, .74, .2, 5); slab(Q, 0, .56, 'white2', r, (x, y, 0), m='gloss', ch=.04); slab(rrect(.6, .6, .15, 5), .5, .57, '6B4B34', r, (x, y, 0)); edge(off(Q, .012), .09, r, 'FFE1A0', .016, (x, y, 0)); tree(x, y, 1.5, 'ball', r, 5 + s, .5)
    rng = random.Random(9); far_city(r, [(s * (6.2 + 2.5 * i + rng.uniform(-.7, .7)), 9 + (i * 5 % 4) * 3.6 + rng.uniform(-1, 1)) for s in (-1, 1) for i in range(9)], rng, hs=(3.0, 7.0)); tower_sail(r, -9.0, 9.5, 8.4, 1.5); tower_twist(r, 8.2, 9.8, 7.2, 1.3); tower_round(r, 11.6, 9, .7, 6.4); tower_slab(r, -6.7, 10.5, 1.8, .8, 5.6, .2)
    mount(r, 42, 5.6, 150, 2, c='5F7BD0', low='A6BAEA', snow='A6BAEA', at=.95)


# ------------------------------------------------------------------ things moved by the browser
def leaf(s, r):
    """one door: dark glass with thin lines of the plane, its part of both axes, a point of light at every whole point"""
    e = empty('LeafL' if s < 0 else 'LeafR', (s * HX, YD, OZ), r); X = lambda x: s * x - s * HX
    box_v((1.63, .08, 3.24), (X(.815), .02, 0), e, '0A1545', .01, m='gloss')
    for x, z, w, h in ((.815, 1.6, 1.63, .045), (.815, -1.6, 1.63, .045), (1.61, 0, .045, 3.24)): box_v((w, .13, h), (X(x), .0, z), e, 'F4F7FF', .012, m='gloss')
    L = '2B49C4'
    for i in range(1, 4): box_v((.011, .012, 3.14), (X(U * i), -.024, 0), e, L, 0, m='led')
    for j in range(-3, 4):
        if j: box_v((1.56, .012, .011), (X(.8), -.024, U * j), e, L, 0, m='led')
    V, F = [], []
    for i in range(1, 4):
        for j in range(-3, 4):
            if j: n = len(V); V += [(X(U * i) + a, -.034, U * j + b) for a, b in ((.026, 0), (0, .026), (-.026, 0), (0, -.026))]; F.append((n, n + 1, n + 2, n + 3))
    mesh_v('Dots', V, F, '86A6FF', e, m='led', sm=0); C = 'D3F1FF'
    box_v((1.52, .03, .034), (X(.76), -.04, 0), e, C, 0, m='led'); box_v((.017, .03, 3.06), (X(.0085), -.04, -.03), e, C, 0, m='led')
    for i in range(1, 4): box_v((.018, .03, .11), (X(U * i), -.04, 0), e, C, 0, m='led')
    for j in range(-3, 4):
        if j: box_v((.055, .03, .018), (X(.0275), -.04, U * j), e, C, 0, m='led')
    tri_ = lambda P: mesh_v('Arw', [(x, y, z) for y in (-.06, -.03) for x, z in P], [(0, 1, 2), (3, 4, 5), (0, 1, 4, 3), (1, 2, 5, 4), (2, 0, 3, 5)], C, e, m='led', sm=0); tri_([(X(0), 1.58), (X(.075), 1.41), (X(0), 1.41)])
    if s > 0: tri_([(X(1.58), 0), (X(1.41), .075), (X(1.41), -.075)])
    [lathe_v([(0, -.16), (.045, -.16), (.045, .16), (0, .16)], e, 'C9D3EC', 10, (X(1.64), -.04, z), m='gloss') for z in (-1.15, 1.15)]


def seal(r):
    e = empty('Seal', (0, -14, 0), r); frame(star(.2), star(.145), -.05, .02, 'FFD98A', e); cap(star(.145), -.015, .05, '12A0A6', e, 'gloss'); o = e.children[-1]; o.data.materials.clear(); o.data.materials.append(mat('skin', .3))


def lamp(r):
    e = empty('Lamp', (0, -18, 0), r); frame(star(.44), star(.375), -.08, .06, 'F6E3B4', e); o = cap(star(.375), -.02, .05, 'FFD98A', e); o.data.materials.clear(); o.data.materials.append(mat('glow', .3, emit=1.0, col='FFD98A'))


def chick(r):
    """only the upper half of it can be seen above the nest"""
    e = empty('Chick', (0, -22, 0), r); ball_v(.17, (0, 0, .02), e, 'F4F1EA', 'FFFFFF', (1, 1, 1.15), 2); ball_v(.125, (0, 0, .29), e, 'FFFFFF', None, (1, 1, 1), 2); [ball_v(.022, (s * .055, -.105, .315), e, '1C1E27', None, (1, 1, 1), 1, rough=.2) for s in (-1, 1)]
    [tube_v([(0, -.1, .28 + .012 * s), (0, -.2, .285 + .03 * s), (0, -.29, .29 + .055 * s)], [.038, .024, .004], e, 'E8702F', 6) for s in (-1, 1)]; [tube_v([(0, .0, .4), (.03 * s, .02, .46 + .01 * s)], [.014, .003], e, 'D9DDE8', 4) for s in (-1, 0, 1)]


def stage(r):
    """the stage of the feast: an eight-pointed star of three steps, its top is z = 0"""
    e = empty('Stage', (0, -40, 0), r); S = ((2.75, 0), (3.2, -.2), (3.65, -.4)); sk = mat('skin', .3)
    for i, (q, z) in enumerate(S):
        P = star(q, .7654, pi / 8); slab(P, z - .2, z, '0D1A52' if not i else 'F3F6FF', e, m='gloss', ch=.025); edge(off(P, .012), z - .05, e, ('FFE1A0', '7FE9FF', '4E7BFF')[i], .022)
    for k in (.42, .7): Q = star(2.75 * k, .7654, pi / 8); edge(Q, .006, e, '5F86FF', .011)
    for i in range(8): a = pi / 8 + pi * i / 4; led([(2.75 * .42 * cos(a), 2.75 * .42 * sin(a), .006), (2.6 * cos(a), 2.6 * sin(a), .006)], .011, '5F86FF', e, 4)
    for i in range(8): a = pi / 4 * i; ball('Bl', .07, sk, (2.75 * .7654 * .9 * cos(a), 2.75 * .7654 * .9 * sin(a), .02), (1, 1, .6), e, 1)


def build():
    r = empty('GateScene'); portal(r); columns(r); ground(r); leaf(-1, r); leaf(1, r); seal(r); lamp(r); chick(r); stage(r); return r


if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:]; reset(); SEED[0] = 0; NIGHT[0] = 1.0 if 'night' in a else 0; root = build(); bpy.context.view_layer.update()
    if a[1] == 'look':
        N = {o.name: o for o in descend(root)}; N['Seal'].location = (0, YD - .16, OZ); lp = N['Lamp']
        for x in NX: q = lp.copy(); bpy.context.collection.objects.link(q); q.location = (x, Y[4] - .1, NZ); [(lambda c: (bpy.context.collection.objects.link(c), setattr(c, 'parent', q)))(c.copy()) for c in lp.children]
        if 'open' in a: N['LeafL'].rotation_euler = (0, 0, radians(97)); N['LeafR'].rotation_euler = (0, 0, radians(-97))
        else: led([(U * v / 10, YD - .16, OZ + U * (-(v / 10) ** 2 + 2 * v / 10 + 2)) for v in range(-14, 35)], .03, 'FFC247', root, 8)
        for i in range(4): led([(x * (A[i] + .04) / A[i], Y[i] - .02, z + (.045 if z > SP else 0)) for x, z in arch(i)], .024, ('C5F04A', '8CEB8C', '4FD8D0', '2FC0F0')[i], root, 6)
        daylight((int(a[2]), int(a[3])), 24, night='night' in a)
        if 'strip' in a: camera((0, -14, 3.15), (0, 0, 3.5), 36)
        else: camera((0, -17.2, 2.9), (0, 0, 3.95), 36)
        c = bpy.context.scene.camera.data; c.sensor_fit = 'VERTICAL'; c.angle_y = radians(28.7); shot(os.path.join(a[0], 'look_gate.png')); sys.exit()
    if a[1] == 'stage':
        st = next(c for c in root.children if c.name == 'Stage')
        for c in list(root.children):
            if c is not st: [bpy.data.objects.remove(o) for o in list(descend(c))]
        st.location = (0, 0, 0); daylight((900, 600), 24, night=True); camera((0, -10.6, 3.5), (0, 0, 1.0), 40); shot(os.path.join(a[0], 'look_stage.png')); sys.exit()
    q = a[1].split(','); AP = APART + ('skin', 'glow', 'pane', 'screen'); keep = KEEP
    for o in list(descend(root)):
        for md in list(o.modifiers): bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier=md.name)
    fewer_materials(root, AP); one_skin(root); bpy.context.view_layer.update()
    for o in descend(root):
        if o.type == 'MESH':
            if o.data.users > 1: o.data = o.data.copy()
            pop_attr(o.data, (0, 0, 0, 0))
    merge_static(root, keep); orient(root, keep); n = tris(root); bake_shade(root, keep, int(q[1]) if len(q) > 1 else 1024, int(q[2]) if len(q) > 2 else 32, 1.2, ('farland', 'farhill', 'jet', 'led', 'skin', 'pane', 'screen')); export(root, os.path.join(a[0], 'gate.glb'), colours='ACTIVE'); print('GATE', n, 'tris', flush=True)
