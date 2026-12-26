"""Modern models of the laboratory: white metal, dark glass, lines of light. The viewer is at -Y.
machine  the robot of functions: a number falls into the funnel, the answer rolls down the chute (src/three/machine.ts)
water    ten hanging glasses fill a vessel (src/three/water.ts)
relief   a frame with the coordinate plane goes over a surface of light (src/three/relief.ts)
rail     a straight railway with a skyline (src/three/rail.ts)
sky      the launch field of a drone show (src/three/drones.ts)
fountain a pool of a singing fountain (src/three/fountain.ts)
facade   a portal with a round screen (src/three/facade.ts)
four     stands for a strip of light, a screen of tiles, a printed cube and a pizza (src/three/four.ts)
usage: blender -b --factory-startup --python nx_lab.py -- OUT NAME export[,atlas,samples] | look:WIDTH:HEIGHT[:night]"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from nx_kit import *
from nx_cities import one_skin, APART
from nx_live import ring, ldrone
from nx_gate import frame, cap

GL, DK, IC = 'white2', '0F1D4F', 'E6EDFB'                       # white metal, dark glass, cool light grey
CY, LM, CO, SN, BL = '7FE9FF', 'C5F04A', 'FF6B57', 'FFC42E', '4E7BFF'


# ------------------------------------------------------------------ parts
def rbox(size, loc, parent, c, r=.08, seg=3, m='gloss', rough=.22, rot=None, c2=None): return paint(box('bx', size, V_(m, rough), loc, r, parent, rot, seg=seg), c, c2)


def glow(c, k=.6): return mat('glow', .3, emit=k, col=c)


def face(P, y0, y1, c, parent, loc=(0, 0, 0), m='gloss', ch=0.0):
    """an outline in the plane of the picture, y0 is its front, y1 its back"""
    n = len(P); R = [(P, y1), (P, y0 + ch)] + ([(off(P, -ch), y0)] if ch else []); V = [(x, y, z) for Q, y in R for x, z in Q]; k = len(R)
    return mesh_v('Fc', V, [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(k - 1) for i in range(n)] + [tuple((k - 1) * n + i for i in range(n))], c, parent, loc, m=m, sm=30)


def line(P, y, r, c, parent, loc=(0, 0, 0), closed=True):
    """a line of light in the plane of the picture"""
    Q = [(x, y, z) for x, z in P]; return paint(tube('Led', Q + (Q[:1] if closed else []), r, led_m(), 5, parent, not closed, loc), c)


def hoop(parent, R, r, c, loc=(0, 0, 0), rot=(0, 0, 0), m='led', n=36, k=6): o = ring(parent, R, r, 0, c, m, n, k); o.name = 'Hoop'; o.location = loc; o.rotation_euler = tuple(radians(a) for a in rot); return o


def sign(txt, size, loc, c, parent, depth=.012, font='stix-italic.ttf', m='led', flat=False):
    """a letter or a number that stands in the plane of the picture (flat: lies on the ground)"""
    cu = bpy.data.curves.new('t', 'FONT'); cu.body = txt; cu.font = bpy.data.fonts.load(os.path.join(HERE, 'font', font), check_existing=True); cu.size = size; cu.extrude = depth; cu.resolution_u = 5; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'
    t = link(bpy.data.objects.new('L', cu), parent); bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(t.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(t); me.materials.clear(); me.materials.append(led_m() if m == 'led' else V_(m, .3)); o = link(bpy.data.objects.new('Sign', me), parent); shade(me, 40)
    x = [v.co.x for v in me.vertices]; y = [v.co.y for v in me.vertices]; mx, my = (min(x) + max(x)) / 2, (min(y) + max(y)) / 2
    for v in me.vertices: v.co.x -= mx; v.co.y -= my
    if not me.uv_layers: me.uv_layers.new(name='UV')
    o.location = loc; o.rotation_euler = (0 if flat else radians(90), 0, 0); return cols(o, c)


def stand(parent, w, d, z=0.0, h=.5, r=.5, top=GL, led_c=CY, name=None, loc=(0, 0, 0), grid=0, gc='C9D8F8'):
    """a floating stand: a white body, a shadow gap with a line of light, a top; the upper side lies at z"""
    e = empty(name or 'Std', loc, parent); P = rrect(w, d, r, 7); slab(off(P, -.16), z - h, z - h * .52, 'DCE5F7', e, m='gloss'); slab(P, z - h * .5, z - .012, GL, e, m='gloss', ch=.045); slab(off(P, -.075), z - .02, z, top, e, m='gloss' if top == DK else 'paint', rough=.35); edge(off(P, .008), z - h * .27, e, led_c, .02); edge(off(P, -.12), z - h * .5, e, led_c, .014)
    if grid:
        for i in range(1, round(w / grid)): x = -w / 2 + i * grid; box_v((.011, d - .22, .003), (x, 0, z), e, gc, 0, m='led' if top == DK else 'paint')
        for i in range(1, round(d / grid)): y = -d / 2 + i * grid; box_v((w - .22, .011, .003), (0, y, z), e, gc, 0, m='led' if top == DK else 'paint')
    return e


def planter(parent, x, y, z, s=1.0, kind='ball', seed=1, led_c='FFE1A0'):
    e = empty('Pln', (x, y, z), parent); e.scale = (s,) * 3; P = rrect(.5, .5, .15, 5); slab(P, 0, .42, GL, e, m='gloss', ch=.03); slab(off(P, -.04), .4, .425, '6B4B34', e); edge(off(P, .008), .07, e, led_c, .012); tree(0, 0, .95, kind, e, seed, .4); return e


def cog(nm, r, teeth, loc, c, c2, p, d=.1):
    """a toothed wheel in the plane of the picture: a coloured ring, a dark middle, a line of light"""
    g = empty(nm, loc, p); n = teeth * 4; O = []
    for i in range(n): q = r * (.83 if i % 4 in (0, 3) else 1); a = 2 * pi * (i // 4 + (.0, .15, .45, .6)[i % 4]) / teeth; O.append((q * cos(a), q * sin(a)))
    face(O, -d, 0, c, g, ch=.012); K = lambda q, k=28: [(q * cos(2 * pi * i / k), q * sin(2 * pi * i / k)) for i in range(k)]; face(K(r * .64), -d - .012, -d + .01, DK, g); line(K(r * .52), -d - .014, .011, c2, g); face(K(r * .2), -d - .05, -d, GL, g, ch=.012)
    for k in range(6): a = 2 * pi * k / 6; face([(x + r * .36 * cos(a), z + r * .36 * sin(a)) for x, z in K(r * .075, 12)], -d - .02, -d, c2, g, m='led')
    return g


def halfpipe(pts, r, t, c, led_c, p, n=14):
    """half a pipe along a path, a line of light on both edges"""
    P = [Vector(q) for q in spline(pts, 8)]; A, B = [], []; L = len(P)
    for i, q in enumerate(P):
        d = (P[min(i + 1, L - 1)] - P[max(i - 1, 0)]).normalized(); s = d.cross(Vector((0, 0, 1))).normalized(); u = s.cross(d)
        for k in range(n + 1): a = pi + pi * k / n; w = s * cos(a) + u * sin(a); A.append(tuple(q + w * r)); B.append(tuple(q + w * (r + t)))
    m = n + 1; N = len(A); F = [(i * m + k, i * m + k + 1, (i + 1) * m + k + 1, (i + 1) * m + k) for i in range(L - 1) for k in range(n)]; G_ = [(N + a, N + d, N + c_, N + b) for a, b, c_, d in F]
    E = [q for i in range(L - 1) for q in ((i * m, (i + 1) * m, N + (i + 1) * m, N + i * m), (i * m + n, N + i * m + n, N + (i + 1) * m + n, (i + 1) * m + n))] + [q for k in range(n) for q in ((k, N + k, N + k + 1, k + 1), ((L - 1) * m + k, (L - 1) * m + k + 1, N + (L - 1) * m + k + 1, N + (L - 1) * m + k))]
    mesh_v('Pipe', A + B, F + G_ + E, c, p, m='gloss', sm=60)
    for q in (0, n): led([tuple((Vector(A[i * m + q]) + Vector(B[i * m + q])) / 2 + Vector((0, 0, .012))) for i in range(L)], .022, led_c, p, 6)


# ------------------------------------------------------------------ the robot of functions
WAY = [(1.18, -.1, 1.06), (1.56, -.12, .99), (2.0, -.34, .82), (2.24, -.8, .6), (2.16, -1.36, .4)]     # axis of the chute
FUN = (-.62, 0, 1.84)                                                                                    # foot of the funnel


def machine():
    r = empty('Machine'); b = empty('Body', (0, 0, .36), r); L = lambda x, y, z: (x, y, z - .36)
    # the body: a white shell, a blue sole, a line of light between them
    rbox((2.56, 1.3, 1.42), L(0, 0, 1.08), b, GL, .3, 6); rbox((2.62, 1.36, .4), L(0, 0, .57), b, 'azure', .16, 4); edge(rrect(2.6, 1.34, .3, 6), .79 - .36, b, CY, .02)
    # its face is drawn by the browser on this dark glass
    P = rrect(1.3, .86, .2, 6); face(off(P, .055), -.7, -.6, 'DCE5F7', b, L(-.34, 0, 1.15), ch=.03); face(P, -.715, -.66, '0A1440', b, L(-.34, 0, 1.15)); line(off(P, .012), -.712, .012, CY, b, L(-.34, 0, 1.15))
    P = rrect(.78, .86, .2, 6); face(off(P, .045), -.7, -.6, 'DCE5F7', b, L(.8, 0, 1.15), ch=.03); face(P, -.712, -.66, DK, b, L(.8, 0, 1.15))
    cog('GearA', .27, 12, (.68, -.72, 1.05), GL, CY, r); cog('GearB', .185, 8, (1.03, -.72, .9), 'azure', 'FFFFFF', r); cog('GearC', .15, 7, (.98, -.72, 1.28), 'coral', 'FFE0A0', r)
    for k, c in enumerate((CO, SN, 'B7E04A')): ball('Lamp', .045, glow(c), L(.6 + .15 * k, -.72, 1.475), (1, .6, 1), b, 2)
    # funnel, breath pipe, lever
    F = L(*FUN); lathe_v([(.27, 0), (.27, .05), (.2, .09), (.17, .09)], b, 'azure', 36, F, m='gloss', rough=.22); lathe_v([(.16, .03), (.18, .16), (.3, .3), (.57, .6), (.6, .66), (.57, .7), (.53, .66), (.29, .34), (.15, .2), (.13, .03)], b, GL, 48, F, m='gloss', rough=.22, smooth=60); lathe_v([(.525, .655), (.29, .342), (.15, .2), (0, .16)], b, 'coral', 40, (F[0], F[1], F[2] + .008), m='gloss', smooth=60)
    hoop(b, .585, .024, 'FF8A76', (F[0], F[1], F[2] + .7), n=48); P = rrect(.34, .34, .1, 5); face(P, -.6, -.5, DK, b, (F[0], 0, F[2] + .3), ch=.02); line(off(P, .006), -.598, .01, 'FF8A76', b, (F[0], 0, F[2] + .3)); sign('x', .3, (F[0], -.615, F[2] + .32), 'FFFFFF', b)
    tube_v(spline([L(.62, .18, 1.75), L(.62, .18, 2.02), L(.7, .18, 2.16), L(.86, .18, 2.22)], 6), .075, b, GL, 14, 'gloss'); lathe_v([(.08, 0), (.1, .04), (.13, .1), (.13, .2), (.1, .22), (.08, .18), (0, .1)], b, 'azure', 24, L(.86, .18, 2.2), m='gloss'); hoop(b, .118, .014, CY, L(.86, .18, 2.42), n=24)
    o = lathe_v([(0, .07), (.11, .07), (.15, .03), (.15, 0)], b, 'azure', 24, L(-1.27, -.1, 1.12), m='gloss'); o.rotation_euler = (0, radians(-90), 0)
    lv = empty('Lever', (-1.34, -.1, 1.12), r); tube_v([(0, 0, 0), (-.06, 0, .3), (-.17, 0, .58)], [.036, .032, .028], lv, GL, 12, 'gloss'); ball_v(.105, (-.19, 0, .64), lv, 'coral', sub=3, m='gloss', rough=.22); hoop(lv, .045, .012, LM, (-.155, 0, .53), (0, -20, 0), n=18)
    # the answer comes out here
    G_ = L(1.2, -.1, 1.07); o = lathe_v([(.3, 0), (.42, 0), (.42, .1), (.38, .13), (.32, .13), (.3, .1)], b, 'azure', 40, G_, m='gloss'); o.rotation_euler = (0, radians(90), 0); o = lathe_v([(0, .09), (.31, .09)], b, '0A1440', 32, G_); o.rotation_euler = (0, radians(90), 0); hoop(b, .35, .018, LM, (G_[0] + .135, G_[1], G_[2]), (0, 90, 0), n=36)
    halfpipe(WAY, .3, .04, GL, LM, r); tube_v([(2.27, -.66, .3), (2.27, -.5, 0)], .035, r, IC, 8, 'gloss')
    # it jumps on four springs
    for sx in (-1, 1):
        for sy in (-1, 1):
            p = (sx * .88, sy * .4, 0); lathe_v([(.21, .01), (.21, .045), (.13, .07), (0, .07)], r, GL, 28, p, m='gloss'); hoop(r, .2, .01, CY, (p[0], p[1], .028), n=28); s = empty('Spring', (p[0], p[1], .05), r); tube_v([(.105 * cos(2 * pi * t / 14), .105 * sin(2 * pi * t / 14), .02 + .28 * t / 56) for t in range(57)], .024, s, 'coral', 6, 'gloss')
    # a white desk with a dark mat
    t = empty('Desk', (-.02, -.18, 0), r); P = rrect(6.1, 3.75, .55, 8); slab(P, -.2, 0, GL, t, m='gloss', bottom=True, ch=.05); edge(off(P, .008), -.1, t, CY, .02)
    for sx in (-1, 1):
        for sy in (-1, 1): tube_v([(sx * 2.45, sy * 1.35, -.2), (sx * 2.72, sy * 1.55, -.9)], [.075, .04], t, GL, 12, 'gloss'); lathe_v([(0, -.92), (.05, -.92), (.05, -.87), (0, -.87)], t, 'coral', 12, (sx * 2.72, sy * 1.55, 0))
    M_ = rrect(3.75, 1.95, .35, 7); e = empty('Mat', (-.1, .16, 0), r); slab(M_, 0, .012, DK, e, m='gloss'); edge(M_, .012, e, BL, .012); [box_v((.007, 1.8, .003), (-1.5 + .5 * i, 0, .0125), e, '2B49C4', 0, m='led') for i in range(7)]; [box_v((3.6, .007, .003), (0, -.75 + .5 * i, .0125), e, '2B49C4', 0, m='led') for i in range(4)]
    # the tray for the answers
    y = WAY[-1][1]; e = empty('Tray', (-.03, y, 0), r); P = rrect(5.0, .72, .3, 7); slab(P, 0, .06, GL, e, m='gloss'); V = [(x, y_, z) for Q, z in ((P, .02), (P, .2), (off(P, -.05), .2), (off(P, -.05), .05)) for x, y_ in Q]; n = len(P); mesh_v('Wl', V, [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(3) for i in range(n)], GL, e, m='gloss'); slab(off(P, -.05), .05, .066, DK, e, m='gloss'); edge(off(P, -.025), .205, e, LM, .014)
    P = rrect(.34, .34, .1, 5); face(P, -.06, .02, DK, e, (-2.28, -.4, .2), ch=.02); line(off(P, .006), -.058, .01, SN, e, (-2.28, -.4, .2)); sign('y', .3, (-2.28, -.475, .2), 'FFFFFF', e)
    # a cup with numbers, a plant, a small speaker
    k = (-2.3, .12, 0); lathe_v([(0, .03), (.3, .03), (.34, .0), (.38, .03), (.47, .2), (.52, .4), (.5, .43), (.46, .4), (.38, .16), (0, .12)], r, GL, 40, k, m='gloss', smooth=60); hoop(r, .49, .018, 'FF8A76', (k[0], k[1], .425), n=40)
    for a, q, z in ((.4, .2, .3), (1.9, .22, .3), (3.4, .2, .3), (4.8, .21, .3), (2.6, .02, .52)): ball_v(.19, (k[0] + q * cos(a), k[1] + q * sin(a), z), r, 'E4304F', sub=3, m='gloss', rough=.25)
    planter(r, 2.32, 1.02, 0, 1.15, 'ball', 4); rbox((.42, .3, .62), (1.62, 1.2, .31), r, '16286A', .07, 3); face([(.12 * cos(a), .12 * sin(a)) for a in [2 * pi * i / 24 for i in range(24)]], -.02, .02, '0A1440', r, (1.62, 1.05, .22)); hoop(r, .125, .01, CO, (1.62, 1.028, .22), (90, 0, 0), n=24); hoop(r, .06, .008, SN, (1.62, 1.043, .47), (90, 0, 0), n=18)
    return r, ('Body', 'GearA', 'GearB', 'GearC', 'Lever', 'Spring')


# ------------------------------------------------------------------ water and vessel
def water():
    C, RR, ZG, VS, VZ, VH = (0, .75), 1.75, 3.46, -1.37, .52, 2.35            # axis of the ring, radius and height of the hinges; the vessel: y, foot, height
    r = empty('Water'); stand(r, 5.0, 4.9, .3, .34, 1.1, DK, CY, 'GroundW', grid=.5, gc='24409F')
    x, y = C; P = [(0, .3), (.6, .3), (.6, .34), (.42, .4), (.24, .62), (.16, 1.0), (.125, 1.7), (.12, 3.4), (.17, 3.85), (.3, 4.12), (0, 4.14)]; lathe_v(P, r, GL, 40, (x, y, 0), m='gloss', smooth=70); hoop(r, .6, .016, CY, (x, y, .325), n=44)
    for a in (-90, -52, -128): led([(x + q * cos(radians(a)), y + q * sin(radians(a)), z) for q, z in ((.262, .62), (.182, 1.0), (.147, 1.7), (.142, 3.4))], .011, CY, r, 5)
    # the ring that carries the glasses
    g = empty('Ring', (x, y, 0), r); lathe_v([(1.5, 4.22), (1.6, 4.14), (2.0, 4.1), (2.2, 4.17), (2.26, 4.25), (2.18, 4.33), (1.9, 4.37), (1.58, 4.32), (1.5, 4.22)], g, GL, 72, m='gloss', smooth=80); hoop(g, 2.262, .022, CY, (0, 0, 4.25), n=80); hoop(g, 1.8, .016, 'FFE1A0', (0, 0, 4.115), n=64)
    lathe_v([(0, 4.06), (.36, 4.08), (.46, 4.2), (.4, 4.36), (.22, 4.5), (0, 4.55)], g, GL, 40, m='gloss', smooth=70); hoop(g, .462, .014, LM, (0, 0, 4.2), n=36); lathe_v([(0, 4.52), (.05, 4.53), (.035, 4.72), (0, 4.74)], g, GL, 12, m='gloss'); ball_v(.06, (0, 0, 4.78), g, CO, sub=2, m='led')
    for k in range(5):                                   # five wide arms between the hub and the ring
        a = -pi / 2 + 2 * pi * k / 5; ca, sa = cos(a), sin(a); T = [(.3, .2, 4.3), (.7, .15, 4.36), (1.15, .15, 4.36), (1.62, .24, 4.29)]; V = []
        for q, w, z in T: V += [(q * ca - s * w * sa, q * sa + s * w * ca, z + dz) for s, dz in ((-1, 0), (0, .05), (1, 0), (0, -.05))]
        mesh_v('Arm', V, [(i * 4 + j, i * 4 + (j + 1) % 4, (i + 1) * 4 + (j + 1) % 4, (i + 1) * 4 + j) for i in range(3) for j in range(4)], GL, g, m='gloss', sm=20); led([(q * ca, q * sa, z + .056) for q, w, z in T], .01, CY, g, 4)
    for k in range(10):
        a = -pi / 2 + 2 * pi * k / 10; ca, sa = cos(a), sin(a); Q = lambda t, z: (RR * ca - t * sa, RR * sa + t * ca, z)
        for s in (-1, 1): tube_v([Q(s * .32, 4.16), Q(s * .32, ZG)], .018, g, 'C9D6F2', 8, 'gloss'); ball_v(.046, Q(s * .32, ZG), g, 'azure', sub=2, m='gloss')
        rbox((.8, .14, .05), Q(0, 4.12), g, 'DCE5F7', .02, 1, rot=(0, 0, a + pi / 2))
    # the place of the vessel, the ruler, the pointer
    e = empty('Pad', (0, VS, 0), r); P = rrect(1.95, 1.95, .5, 7); slab(P, .3, VZ - .015, GL, e, m='gloss', ch=.05); edge(off(P, .008), .4, e, CY, .016); slab(off(P, -.1), VZ - .02, VZ - .006, 'D5E2FA', e, m='gloss')
    X = 1.46; P = rrect(.44, VH + .3, .12, 5); face(P, VS - .04, VS + .06, '0C1846', r, (X, 0, VZ + VH / 2), ch=.015); line(off(P, .008), VS - .036, .011, CY, r, (X, 0, VZ + VH / 2)); slab(turn(rrect(.62, .5, .16, 5), 0, X, VS + .02), .3, .39, GL, r, m='gloss', ch=.03)
    for k in range(21): l = .15 if k % 10 == 0 else .11 if k % 2 == 0 else .06; box_v((l, .01, .014), (X - .19 + l / 2, VS - .048, VZ + VH * k / 20), r, 'FFFFFF' if k % 2 == 0 else '9FC4FF', 0, m='led')
    for k, s in ((0, '0'), (5, '5'), (10, '10')): sign(s, .18, (X + .085, VS - .05, VZ + VH * k / 10 + (.05 if not k else -.05 if k == 10 else 0)), 'FFFFFF', r, .004, 'stix.ttf')
    p = empty('Ptr', (X, VS - .07, VZ), r); rbox((.4, .06, .07), (.06, 0, 0), p, 'lime', .025, 2); mesh_v('Tip', [(-.14, -.03, .05), (-.14, .03, .05), (-.14, .03, -.05), (-.14, -.03, -.05), (-.25, 0, 0)], [(0, 1, 2, 3), (1, 0, 4), (2, 1, 4), (3, 2, 4), (0, 3, 4)], 'lime', p, m='gloss', sm=0); led([(-.24, 0, 0), (-.56, .04, 0)], .009, LM, p, 5); ball_v(.07, (.27, 0, 0), p, 'coral', sub=2, m='gloss')
    planter(r, -1.95, -1.45, .3, 1.05, 'ball', 2); planter(r, 2.02, .55, .3, 1.15, 'ball', 7); return r, ('Ring', 'Ptr')


# ------------------------------------------------------------------ the relief of functions
B, PX, PY = -4.5, 4.86, 3.78                                    # top of the platform, places of the posts
AT = dict(Gate=16, Eye=24, Needle=30, Shuttle=46, Side=68)


def relief():
    r = empty('Relief'); stand(r, 11.4, 9.2, B, .9, 1.3, DK, CY, 'GroundR', grid=0)
    for i in range(-4, 5): box_v((.016, 6.6, .004), (i, 0, B + .004), r, '3557D8' if i else '9FE9FF', 0, m='led')          # the floor is a grid too: x to the right, the coefficient away from the viewer
    for j in range(-3, 4): box_v((8.6, .016, .004), (0, j, B + .004), r, '3557D8' if j else '9FE9FF', 0, m='led')
    for sx in (-1, 1):
        for sy in (-1, 1):                               # the posts in front end at the rail, so that nothing stands before the surface
            hi = sy > 0; h = 8.5 if hi else 4.7; w = .44; P = rrect(w, .3, .1, 5); q = (sx * PX, sy * PY, 0); slab(rrect(.86, .72, .2, 5), B, B + .1, GL, r, q, m='gloss', ch=.03)
            loft_ = [(1.0, 0), (.72, .35), (.62, h * .6), (.7, h)]; V = [(x * s, y * s, B + .05 + z) for s, z in loft_ for x, y in P]; n = len(P); mesh_v('Mast', V, [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(3) for i in range(n)] + [tuple(3 * n + i for i in range(n))], GL, r, q, m='gloss', sm=40)
            led([(q[0], q[1] - .118, B + .4), (q[0], q[1] - .102, B + h * .6), (q[0], q[1] - .115, B + h - .1)], .024, CY, r, 5)
        rbox((.26, 7.5, .22), (sx * PX, 0, -.02), r, GL, .07, 3); led([(sx * (PX - .135), y, -.02) for y in (-3.7, 0, 3.7)], .018, LM, r, 5)
        [box_v((.02, .02, .1), (sx * (PX - .14), y, -.02), r, 'FFFFFF', 0, m='led') for y in range(-3, 4)]
    rbox((10.3, .32, .3), (0, PY, B + 8.55), r, GL, .1, 3); led([(-4.9, PY - .165, B + 8.55), (4.9, PY - .165, B + 8.55)], .022, CY, r, 5)
    e = empty('Shelf', (PX + .87, -.5, 0), r); e.rotation_euler = (0, .73, 0); rbox((1.24, 7.95, .1), (0, 0, 0), e, '0C1846', .04, 2); edge(rrect(1.24, 7.95, .1, 4), .052, e, CY, .014); [rbox((.8, .12, .12), (PX + .42, y, -.14), r, GL, .03, 2) for y in (-2.9, 0, 2.6)]      # numbers of the coefficient, turned to the viewer
    # the scanner: a white frame with the coordinate plane in it
    g = empty('Gate', (0, AT['Gate'], 0), r); H = 4.2; P = rrect(2 * H + .24, 2 * H + .24, .3, 6); Q = rrect(2 * H - .1, 2 * H - .1, .2, 6); frame(P, Q, -.12, .12, GL, g); frame(P, Q, .12, .121, GL, g); line(off(Q, .012), -.125, .024, CY, g); line(off(P, -.02), -.122, .012, BL, g)
    for s in (-1, 1): rbox((.5, .24, .2), (s * 4.54, 0, .3), g, GL, .06, 2); rbox((.42, 1.2, .3), (s * PX, 0, .26), g, 'azure', .1, 3); box_v((.02, .8, .04), (s * (PX - .215), 0, .28), g, LM, 0, m='led')
    lathe_v([(0, 0), (.3, 0), (.3, .08), (.16, .14), (.12, .26), (0, .28)], g, GL, 24, (0, 0, H + .1), m='gloss'); ball_v(.07, (0, 0, H + .42), g, CO, sub=2, m='led')
    # a lens at the point A, its ray crosses the whole surface
    n = empty('Needle', (0, AT['Needle'], 0), r); led([(0, 0, 0), (0, 9.4, 0)], .042, 'FFD25A', n, 8); n = empty('Eye', (0, AT['Eye'], 0), r); o = lathe_v([(.2, -.16), (.34, -.16), (.36, -.1), (.36, .1), (.32, .16), (.2, .16), (.2, -.16)], n, GL, 36, m='gloss'); o.rotation_euler = (radians(90), 0, 0); hoop(n, .28, .02, 'FFD25A', (0, -.17, 0), (90, 0, 0), n=30); ball_v(.13, (0, -.02, 0), n, CO, sub=3, m='led')
    for k in range(4): a = pi / 4 + pi / 2 * k; tube_v([(.1 * cos(a), 0, .1 * sin(a)), (.24 * cos(a), 0, .24 * sin(a))], .024, n, IC, 6, 'gloss')
    s = empty('Shuttle', (0, AT['Shuttle'], 0), r); d = ldrone(s); d.scale = (1.5,) * 3                  # a drone prints the surface
    # two stands at the sides: a console and a tower of data
    d = empty('Side', (0, AT['Side'], 0), r); z = B - .45
    for q in (-1, 1): slab(rrect(3.5, 3.5, .8, 7), z - .5, z, GL, d, (q * 7.4, -1.7, 0), m='gloss', ch=.05); edge(rrect(3.52, 3.52, .81, 7), z - .2, d, CY, .022, (q * 7.4, -1.7, 0)); slab(rrect(3.2, 3.2, .7, 7), z - .01, z + .006, 'DCE6FA', d, (q * 7.4, -1.7, 0))
    x, y = 8.35, -2.4; rbox((.7, .5, 1.35), (x, y, z + .68), d, '16286A', .1, 3); [box_v((.42, .012, .035), (x - .04, y - .256, z + .3 + .17 * k), d, (CY, LM, CY, CO, CY, LM)[k], 0, m='led') for k in range(6)]
    P = rrect(1.3, .8, .12, 5); q = empty('Scr', (-8.35, -1.35, z + 1.25), d); q.rotation_euler = (0, 0, radians(-24)); face(P, -.04, .04, '0A1440', q); line(off(P, .01), -.038, .014, CY, q); led([(-.5 + .1 * i, -.05, -.28 + .055 * (i - 5) ** 2 * .42) for i in range(11)], .018, LM, q, 5); box_v((1.05, .01, .01), (0, -.045, -.28), q, '9FC4FF', 0, m='led'); box_v((.01, .01, .62), (0, -.045, 0), q, '9FC4FF', 0, m='led'); tube_v([(0, .02, -.4), (0, .08, -1.24)], .04, q, GL, 10, 'gloss'); slab(rrect(.6, .42, .12, 5), z, z + .05, GL, d, (-8.35, -1.3, 0), m='gloss', ch=.02)
    return r, ('Gate', 'Eye', 'Needle', 'Shuttle', 'Side')


# ------------------------------------------------------------------ twice as much
def four():
    r = empty('Four'); stand(r, 6.7, 6.7, 0, .62, .6, 'F4F8FF', CY, 'Base', grid=0); stand(r, 7.0, 4.3, 0, .62, .6, 'F4F8FF', LM, 'Board', (0, 9, 0)); c = stand(r, 7.5, 4.7, 0, .62, .7, 'F4F8FF', 'FFC98A', 'Cloth', (0, -9, 0)); slab(rrect(7.1, 1.85, .3, 6), 0, .03, 'DCE8FF', c, (0, -.95, 0), m='gloss')
    e = empty('Reel', (0, 14, 0), r)                     # a reel of a light strip
    for s in (-1, 1):
        K = lambda q, n: [(q * cos(2 * pi * i / n), q * sin(2 * pi * i / n)) for i in range(n)]; f = empty('Rl', (0, s * .62, 0), e); f.rotation_euler = (0, 0, pi if s > 0 else 0); face(K(.64, 40), -.04, .03, GL, f, ch=.02); hoop(f, .6, .014, CY, (0, -.045, 0), (90, 0, 0), n=40); face(K(.17, 24), -.1, 0, 'coral', f, ch=.02)
        for k in range(5): a = 2 * pi * k / 5; face([(x + .39 * cos(a), z + .39 * sin(a)) for x, z in K(.105, 18)], -.044, -.03, '16286A', f)
    n = empty('Slice', (0, 17, 0), r); a = radians(29.4); R = 1.0; A = [radians(-90) - a + 2 * a * i / 8 for i in range(9)]; T = (0, 0)      # a sixth of a pizza: its tip is the origin, its crust looks at the viewer
    O = [T] + [(T[0] + R * cos(q), T[1] + R * sin(q)) for q in A]; slab(O, 0, .055, 'E3A457', n, (0, 0, 0), ch=.008); I = [(0, T[1] - .05)] + [(T[0] + (R - .1) * cos(q), T[1] + (R - .1) * sin(q)) for q in [radians(-90) - a * .93 + 2 * a * .93 * i / 8 for i in range(9)]]; slab(I, .05, .085, 'FFD257', n, m='gloss', ch=.012)
    tube_v([(T[0] + (R - .045) * cos(q), T[1] + (R - .045) * sin(q), .075) for q in A], .074, n, 'D9954B', 9, rough=.7)
    for x, y, q in ((-.17, -.7, .1), (.2, -.66, .105), (.02, -.44, .09), (.02, -.82, .07)): lathe_v([(0, .1), (q * .9, .1), (q, .088), (q, .08)], n, 'E0452F', 16, (x, y, 0), m='gloss')
    for x, y, q in ((.06, -.62, .4), (-.05, -.28, 1.9), (-.31, -.8, 2.6), (.33, -.82, .9)): b = lathe_v([(0, .1), (.05, .1), (.055, .09)], n, '5DB65A', 8, (x, y, .004)); b.scale = (1, .5, 1); b.rotation_euler = (0, 0, q)
    return r, ('Base', 'Board', 'Cloth', 'Reel', 'Slice')


# ------------------------------------------------------------------ the straight railway: x is the distance from home
STOPS = dict(Home=0, Camp=2.75, Mid=5.1, Cart=7.45, Gate=10)


def train(r, nm, x, c2, led_c):
    """two noses back to back: it goes both ways without turning"""
    e = empty(nm, (x, -7, 0), r)
    for s in (1, -1): w = wagon(e, 'Wg', (s * .455, 0, .035), True, GL, c2, .9, .5, .6); w.rotation_euler = (0, 0, 0 if s > 0 else pi)
    box_v((.05, .4, .4), (0, 0, .4), e, 'graph', .01); [led([(-.78, s * .256, .335), (.78, s * .256, .335)], .017, led_c, e, 5) for s in (-1, 1)]; [ball_v(.035, (s * .885, q * .07, .2), e, 'FFFFFF', m='led', sub=2) for s in (-1, 1) for q in (-1, 1)]; return e


def rail():
    r = empty('Rail'); g = empty('Land', (0, 0, 0), r); x0, x1 = -4, 14; F = lambda a, b, z, c, m='paint': mesh_v('Gd', [(x0, a, z), (x1, a, z), (x1, b, z), (x0, b, z)], [(0, 1, 2, 3)], c, g, m=m, rough=.8, sm=0)
    F(-7, -1.35, 0, '16246A'); F(-1.35, 2.35, .004, '24358A'); F(2.35, 14, 0, '2C6B57', 'grass'); box_v((x1 - x0, .06, .03), (5, -1.35, .015), g, GL, 0); led([(x0, -1.35, .045), (x1, -1.35, .045)], .016, CY, g, 4); box_v((x1 - x0, .5, .1), (5, 2.5, .05), g, 'E1E8F7', .02); led([(x0, 2.25, .1), (x1, 2.25, .1)], .014, LM, g, 4)
    for y in (.05, 1.75): rails([(x0, y), (x1, y)], g, 0, .3)
    # a skyline of the new city
    f = empty('Far', (0, 0, 0), r); rng = random.Random(9); far_city(f, [(-1.8, 6.4), (-.7, 8.0), (.4, 6.6), (1.9, 7.8), (2.8, 6.2), (5.2, 7.6), (6.3, 6.4), (7.3, 8.0), (8.9, 6.2), (9.9, 7.6), (10.9, 6.3), (12.0, 7.4), (-2.8, 7.4), (12.9, 6.2)], rng, hs=(1.0, 2.1)); tower_sail(f, 4.1, 6.4, 3.1, .82, 'sky', .2); tv_tower(f, 8.1, 9.0, 4.0); new_dome(f, 1.2, 5.2, .62, .2); tower_twist(f, 11.4, 5.4, 2.1, .46, 60, 'teal')
    [tree(x, 4.5 + .16 * sin(7 * x), rng.uniform(.5, .72), rng.choice(('ball', 'tall', 'ball')), f, int(x * 9) + 50) for x in [-2.6 + .72 * i for i in range(22)]]
    # what stands along the line
    h = empty('Home', (0, 0, 0), r); house(h, -.1, 3.5, 1.15, .7, 1.3, .06, GL, 'coral', 'gold'); tree(.86, 3.0, .62, 'ball', h, 3); tree(-.95, 2.95, .55, 'young', h, 5); tube_v([(.5, 2.42, .1), (.5, 2.42, .86)], .018, h, GL, 6, 'gloss'); P = [(-.17, 0), (.17, 0), (.17, .17), (.23, .17), (0, .37), (-.23, .17), (-.17, .17)]; face([(x, z) for x, z in off(P, .035)], 2.41, 2.45, '0F1D4F', h, (.5, 0, .88)); line(P, 2.4, .017, LM, h, (.5, 0, .88))
    q = empty('Camp', (2.75, 0, 0), r); turbine(q, .0, 3.5, .72, 1.6, 'Turb'); [tree(x, y, s, k, q, i + 20) for i, (x, y, s, k) in enumerate(((-.85, 3.2, .6, 'ball'), (.7, 3.05, .5, 'young'), (1.0, 3.7, .7, 'ball')))]; bench(-.3, 2.95, 0, q); lamp2(.35, 2.9, q, .6, pi / 2)
    q = empty('Mid', (5.1, 0, 0), r); arena(q, 0, 3.7, .92, .3); [tree(x, 2.95, .5, 'tall', q, i + 30) for i, x in enumerate((-1.15, 1.2))]
    q = empty('Cart', (7.45, 0, 0), r); tower_round(q, -.5, 3.6, .27, 1.5, 'ice', n=7); tower_twist(q, .45, 3.8, 1.75, .4, 55, 'teal', n=9); tree(.0, 3.0, .5, 'ball', q, 41); lamp2(1.0, 2.9, q, .6, pi / 2)
    q = empty('Gate', (10, 0, 0), r); lens_hall(q, -.1, 3.45, 2.7, 1.25, .5, 0, GL, 'ice', .36, CY); [tube_v([(x, 2.62, .1), (x, 2.62, .62)], .022, q, GL, 6, 'gloss') for x in (-1.2, 0, 1.0)]; slab([(x - .1, y + 2.62) for x, y in rrect(2.7, .46, .12, 5)], .62, .67, GL, q, m='gloss', bottom=True); edge([(x - .1, y + 2.62) for x, y in rrect(2.72, .48, .12, 5)], .645, q, LM, .014); sign('10', .2, (-.1, 2.36, .8), 'FFFFFF', q, .01, 'stix.ttf'); face([(x, z) for x, z in rrect(.5, .26, .06, 4)], 2.375, 2.4, '0F1D4F', q, (-.1, 0, .8))
    for n, hh, c in (('Post', .24, CY), ('PostB', .4, 'FFD25A')):
        e = empty(n, (-5 if n == 'Post' else -6, 0, 0), r); slab([(x, y - 1.2) for x, y in rrect(.13, .13, .04, 3)], 0, hh, GL, e, m='gloss', ch=.02); box_v((.09, .09, .035), (0, -1.2, hh + .015), e, c, 0, m='led'); box_v((.022 if n == 'Post' else .04, 3.4, .004), (0, .5, .012), e, '6E8DF2' if n == 'Post' else c, 0, m='led')
    train(r, 'TrainA', -8, 'azure', '7FB2FF'); train(r, 'TrainB', -11, 'sun', 'FFD25A'); return r, ('Land', 'Far', 'Home', 'Camp', 'TurbR', 'Mid', 'Cart', 'Gate', 'Post', 'PostB', 'TrainA', 'TrainB')


def sky():
    """the evening of a drone show: a launch field with rows of lights, a rowing canal, the new Samarkand behind it"""
    r = empty('Sky'); g = empty('Land', (0, 0, 0), r); rng = random.Random(4); F = lambda y0, y1, z, c, m='paint': mesh_v('Gd', [(-60, y0, z), (60, y0, z), (60, y1, z), (-60, y1, z)], [(0, 1, 2, 3)], c, g, m=m, rough=.6, sm=0)
    F(-16, .7, 0, '141F5C'); F(3.7, 60, 0, '1F4A4C', 'grass'); pool2([(-60, .9), (60, .9), (60, 3.5), (-60, 3.5)], g, .02, GL, .1); led([(-60, .78, .08), (60, .78, .08)], .022, CY, g, 4); led([(-60, 3.62, .08), (60, 3.62, .08)], .022, 'FFD98A', g, 4)
    P = [(x, y - 4.1) for x, y in rrect(15.6, 6.4, 1.0, 8)]; slab(P, 0, .07, '1D3190', g, m='gloss'); edge(off(P, .01), .05, g, CY, .03); edge(off(P, -.22), .072, g, '3F63E8', .012)
    for i in range(16):
        for j in range(5): x, y = -6.75 + .9 * i, -6.4 + 1.1 * j; box_v((.44, .034, .004), (x, y, .074), g, '6E8DF2', 0, m='led'); box_v((.034, .44, .004), (x, y, .074), g, '6E8DF2', 0, m='led')
    f = empty('Far', (0, 0, 0), r); lens_hall(f, .1, 6.3, 4.6, 1.8, .6, 0, tint='ice', lift=.42); hotel_arc(f, -6.4, 7.8, 3.0, .56, 33, 3.0, .14, 'sky', GL, .34); hotel_arc(f, 6.6, 7.8, 3.0, .56, 33, 3.0, -.14, 'sky', GL, .34); tower_twist(f, -2.7, 10.2, 5.0, .86, 65, 'teal'); tower_round(f, 2.5, 10.4, .55, 4.2, 'ice'); tower_slab(f, 3.9, 11.6, 1.1, .5, 3.6, .1, 'gold', 'E3E9F6', 'V'); terraces(f, -11.4, 6.6, 2.8, 1.2, 6, .26, .16, GL, 'teal', seed=4); terraces(f, 11.8, 6.6, 2.8, 1.2, 6, .26, -.16, GL, 'gold', seed=7); wheel(f, 'Wheel', 9.8, 11.4, 2.0); new_dome(f, -4.4, 12.6, 1.1, .2)
    far_city(f, [(-15, 9), (-12.6, 12), (-9.6, 11.6), (-7.2, 13), (-.4, 12.4), (1.2, 13.4), (6.0, 13), (12.8, 11.4), (15.2, 9.2), (17.4, 12), (-17.6, 11.6), (-20, 9.6), (20, 9.8)], rng, hs=(1.6, 3.4))
    for i in range(27): x = -14.3 + 1.1 * i; tree(x + .2 * sin(x * 5), 4.7 + .2 * sin(x * 3), rng.uniform(.62, .84), rng.choice(('ball', 'ball', 'tall')), f, int(x * 9) + 90)
    [lamp2(x, 4.0, f, .62, -pi / 2) for x in range(-12, 13, 3)]; return r, ('Land', 'Far', 'Wheel')


def fountain():
    """the singing fountain: a long pool, a promenade in front of it, the towers of a new city behind; one nozzle, the browser sets the row"""
    r = empty('Fountain'); g = empty('Land', (0, 0, 0), r); rng = random.Random(12); F = lambda y0, y1, z, c, m='paint': mesh_v('Gd', [(-60, y0, z), (60, y0, z), (60, y1, z), (-60, y1, z)], [(0, 1, 2, 3)], c, g, m=m, rough=.6, sm=0)
    F(-14, -1.5, 0, '1A2A7A'); F(-1.5, 3.4, -.02, '10205E'); F(3.4, 60, 0, '1F4A4C', 'grass')
    pool2([(-60, -1.35), (60, -1.35), (60, 3.1), (-60, 3.1)], g, .05, GL, .16); led([(-60, -1.6, .1), (60, -1.6, .1)], .028, CY, g, 4); led([(-60, 3.3, .1), (60, 3.3, .1)], .024, 'FFD98A', g, 4)
    for x in range(-14, 15): box_v((.03, 3.0, .004), (x * 1.0, -3.1, .004), g, '3551CF', 0, m='led')
    led([(-60, -2.0, .012), (60, -2.0, .012)], .014, LM, g, 4)
    n = empty('Nozzle', (-20, 0, 0), r); lathe_v([(.17, .02), (.19, .07), (.14, .11), (.075, .13), (.05, .2), (.035, .2)], n, GL, 18, m='gloss'); hoop(n, .235, .024, 'BFEFFF', (0, 0, .085), n=20, k=5)
    f = empty('Far', (0, 0, 0), r); tower_sail(f, -3.4, 9.0, 5.8, 1.1, 'sky', .12); tower_twist(f, 5.4, 8.6, 4.8, .86, 70, 'teal'); tower_round(f, 1.6, 10.2, .55, 4.4, 'ice'); lens_hall(f, .8, 6.4, 4.4, 1.7, .56, 0, tint='teal', lift=.4); terraces(f, -8.4, 6.4, 2.8, 1.2, 6, .26, .14, GL, 'sky', seed=6); terraces(f, 9.6, 6.4, 2.8, 1.2, 6, .26, -.14, GL, 'gold', seed=3); arena(f, -13.4, 7.4, 1.5, .3); hotel_arc(f, 14.4, 8.4, 2.8, .54, 33, 2.8, -.14, 'sky', GL, .3)
    far_city(f, [(-16.6, 10), (-11, 10.4), (-9, 12), (-6.4, 10.6), (-1.2, 11.8), (3.6, 12), (7.6, 11), (10.2, 10), (12.4, 12), (17, 11), (-19.6, 9), (19.6, 9)], rng, hs=(1.8, 3.8))
    for i in range(25): x = -13.2 + 1.1 * i; tree(x + .2 * sin(x * 5), 4.3 + .16 * sin(x * 3), rng.uniform(.6, .8), rng.choice(('ball', 'tall', 'ball')), f, int(x * 9) + 40)
    [lamp2(x + .5, 3.75, f, .62, -pi / 2) for x in range(-12, 13, 3)]; return r, ('Land', 'Far', 'Nozzle')


def facade():
    """an evening square: a modern portal with a round screen of light diodes; the browser puts the pattern of the pupil on it"""
    r = empty('Facade'); g = empty('Land', (0, 0, 0), r); rng = random.Random(7); F = lambda y0, y1, z, c, m='paint', rough=.6: mesh_v('Gd', [(-60, y0, z), (60, y0, z), (60, y1, z), (-60, y1, z)], [(0, 1, 2, 3)], c, g, m=m, rough=rough, sm=0)
    F(-16, 1.6, 0, '131E58'); F(1.6, 60, -.01, '1B3F4A', 'grass')
    for k in range(-8, 9): led([(k * .62, -.75, .006), (k * 1.9, -11, .006)], .011 if k % 4 else .02, '3F63E8' if k % 4 else CY, g, 4)
    # the portal: white frame, dark glass, the ring of the screen
    e = empty('Portal', (0, 0, 0), r); R, Z = 2.62, 3.5
    def iwan(a, z0, spring, top, n=22):      # the outline of a pointed arch, from the left foot over the top to the right foot and back
        H = [(a * sin(pi / 2 * k / n), spring + (top - spring) * (.74 * cos(pi / 2 * k / n) + .26 * (1 - sin(pi / 2 * k / n)))) for k in range(n + 1)]; return [(-a, z0), (a, z0)] + list(reversed(H)) + [(-x, z) for x, z in H[1:]]
    A, B = iwan(3.62, 0, 4.7, 8.15), iwan(3.28, .3, 4.72, 7.72); face(A, -.2, 1.3, GL, e, ch=.05); face(B, -.235, .2, '0C1746', e); line(off(B, .03), -.25, .024, '4E7BFF', e); line(off(iwan(3.08, .5, 4.74, 7.46), 0), -.24, .012, '7FE9FF', e); line(A[1:] + A[:1], .5, .032, CY, e, closed=False)
    for k, (q, c) in enumerate(((.44, 'FFD25A'), (.27, CY))): P = [((q if i % 2 == 0 else q * .56) * cos(pi * i / 8 + pi / 8 * k), (q if i % 2 == 0 else q * .56) * sin(pi * i / 8 + pi / 8 * k)) for i in range(16)]; line(P, -.25, .018, c, e, (0, 0, 6.84))
    hoop(e, R + .13, .05, 'FFFFFF', (0, -.27, Z), (90, 0, 0), n=72, k=6); hoop(e, R + .3, .018, 'FFD25A', (0, -.25, Z), (90, 0, 0), n=72, k=5)
    for sx in (-1, 1): P = [((.26 if i % 2 == 0 else .145) * cos(pi * i / 8), (.26 if i % 2 == 0 else .145) * sin(pi * i / 8)) for i in range(16)]; line(P, -.25, .016, CY, e, (sx * 2.6, 0, 1.02))      # stars of eight points in the corners
    # glass wings on both sides, stairs
    for s in (-1, 1): loft(rrect(4.4, 1.7, .5, 7), 2.5, e, 'V', (s * 5.9, .9, 0), None, 1, .2, .42, GL, 'ice' if s < 0 else 'sky'); slab([(x + s * 5.9, y + .72) for x, y in rrect(4.9, 2.2, .7, 7)], 2.5, 2.62, GL, e, m='gloss', bottom=True); edge([(x + s * 5.9, y + .72) for x, y in rrect(4.94, 2.24, .71, 7)], 2.56, e, LM if s > 0 else CO, .022)
    [box_v((7.7 - .3 * k, .34, .1), (0, -.62 + .2 * k, .05 + .1 * k), e, 'DCE5F7', .015) for k in range(2)]
    f = empty('Far', (0, 0, 0), r); tower_twist(f, -5.2, 6.2, 6.6, 1.0, 65, 'teal'); tower_sail(f, 5.4, 6.8, 7.2, 1.3, 'sky', -.1); tower_round(f, 9.6, 5.8, .62, 5.0, 'ice'); tower_slab(f, -9.2, 6.6, 1.5, .7, 5.0, .12, 'gold', 'E3E9F6', 'V'); far_city(f, [(-13, 6), (-11.4, 9), (-7, 9.6), (-2.6, 10), (2.4, 10), (7.6, 9.8), (12.4, 8), (14.6, 6)], rng, hs=(2.4, 5.0))
    for s in (-1, 1): [tree(s * x, y, z, k, f, int(x * 9) + (7 if s > 0 else 2)) for x, y, z, k in ((4.3, -1.9, .95, 'ball'), (6.1, -1.5, 1.1, 'tall'), (7.7, -2.0, 1.0, 'ball'), (9.4, -1.4, 1.1, 'ball'))]; [lamp2(s * x, -3.0, f, .95, -pi / 2) for x in (4.9, 7.6)]; bench(s * 5.3, -3.1, 0, f)
    return r, ('Land', 'Portal', 'Far')


MODELS = dict(machine=machine, water=water, relief=relief, four=four, rail=rail, sky=sky, fountain=fountain, facade=facade)
FILE = dict(relief='relief')
VIEW = dict(machine=((1.5, -11.6, 5.0), (0, -.3, 1.12), 58), water=((1.2, -13.5, 5.2), (0, -.1, 2.6), 62), relief=((14.5, -27, 12.5), (0, 0, -.4), 48), four=((9, -26, 24), (0, 3.5, 0), 34), rail=((5, -52, 13.5), (5, 0, 1.25), 158), sky=((0, -24, 2.4), (0, 0, 6.0), 42), fountain=((0, -26, 4.2), (0, 0, 2.6), 62), facade=((0, -19, 2.2), (0, 0, 3.8), 46))


def ship(root, keep, path, atlas=1024, samples=24):
    """few materials, baked shade, one file"""
    AP = APART + ('skin', 'glow', 'pane', 'screen')
    for o in list(descend(root)):
        for md in list(o.modifiers): bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier=md.name)
    fewer_materials(root, AP); one_skin(root); bpy.context.view_layer.update()
    for o in descend(root):
        if o.type == 'MESH':
            if o.data.users > 1: o.data = o.data.copy()
            pop_attr(o.data, (0, 0, 0, 0))
    merge_static(root, keep); orient(root, keep, cut=False); n = tris(root); bake_shade(root, keep, atlas, samples, 1.1, ('farland', 'farhill', 'jet', 'led', 'skin', 'glow', 'pane', 'screen')); export(root, path, colours='ACTIVE'); print('MODEL', os.path.basename(path), n, 'tris', flush=True)


if __name__ == '__main__':
    out, name, mode = sys.argv[sys.argv.index('--') + 1:][:3]; reset(); SEED[0] = 0; night = 'night' in mode; NIGHT[0] = 1.0 if night else 0; root, keep = MODELS[name](); bpy.context.view_layer.update()
    if mode.startswith('export'): q = mode.split(','); ship(root, keep, os.path.join(out, name + '.glb'), *[int(v) for v in q[1:]])
    else:
        w, h = [int(v) for v in mode.split(':')[1:3]]; N = {o.name.split('.')[0]: o for o in descend(root)}
        if name == 'rail':
            for k in range(11):
                for o in descend(N['PostB' if k % 5 == 0 else 'Post']):
                    if o.type == 'MESH': c = o.copy(); bpy.context.collection.objects.link(c); c.parent = None; c.matrix_world = Matrix.Translation((k - (-6 if k % 5 == 0 else -5), 0, 0)) @ o.matrix_world
            N['TrainA'].location = (3.4, .05, 0); N['TrainB'].location = (6.6, 1.75, 0)
        if name == 'relief':
            N['Gate'].location.y = 1.2; N['Needle'].location = N['Eye'].location = (2, -4.6, 3); N['Shuttle'].location = (-2.4, 1.2, .4); N['Side'].location.y = 0; K = 40; V = [(-4 + 8 * i / K, -3 + 6 * j / K, max(-4, min(4, (-4 + 8 * i / K) * (-3 + 6 * j / K)))) for j in range(K + 1) for i in range(K + 1)]; mesh_v('Demo', V, [(j * (K + 1) + i, j * (K + 1) + i + 1, (j + 1) * (K + 1) + i + 1, (j + 1) * (K + 1) + i) for j in range(K) for i in range(K)], '22B3B4', root, m='gloss')
        daylight((w, h), 24, night=night, strength=.95); camera(*VIEW[name]); shot(os.path.join(out, 'look_%s.png' % name))
