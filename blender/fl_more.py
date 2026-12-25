"""Second set of helpers: painted vertices, props, architecture details, baked shade and the pop-up attribute."""
import bpy, bmesh, math, os, random, tempfile
from math import sin, cos, pi, radians
from mathutils import Vector, Matrix
from fl_lib import *

G = .3                                   # height of the ground surface
PAL.update(leafA='3F8F57', leafB='86C46A', leafC='2F7549', leafD='A7D67F', bloomA='F3A9BC', bloomB='FFE3EA', bloomC='E77F9C', melon='F1C84B', melon2='D9A233', wmelon='3E8E4A', wmelon2='1F5E34', pome='C2273B',
           bread='D9984A', bread2='F0C684', skin='EBB98F', skin2='D79A6C', hair='2A211E', bronze='6E5A3A', stone='E9E1CF', stone2='CFC3A8', grape='6C3F86', cotton='FBFAF4', saxaul='8FA08A', snow='F6F8FC', rock='9C8F86', rock2='77706E',
           red='D3344A', yellow='F5BC3C', sky='7FC6E8', olive='6B7A3C', kiln='B9774B', fire='FF9A2E', fire2='FFD25A', plaster='F2EBDD', adobe='DDB98A', adobe2='C99E6B')


def lin(c): return srgb(PAL.get(c, c))


def paint(o, c, c2=None, z0=None, z1=None, jit=0, rng=None):
    """vertex colours: one colour, or a gradient from c (low) to c2 (high)"""
    me = o.data; a = me.color_attributes.get('Col') or me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); A = lin(c) if isinstance(c, str) else c; B = A if c2 is None else lin(c2) if isinstance(c2, str) else c2
    zs = [v.co.z for v in me.vertices]; lo = min(zs) if z0 is None else z0; hi = max(zs) if z1 is None else z1; k = 1 + ((rng or random).uniform(-jit, jit) if jit else 0)
    for v, d in zip(me.vertices, a.data):
        t = max(0, min(1, (v.co.z - lo) / ((hi - lo) or 1))); d.color = tuple(min(1, (A[i] + (B[i] - A[i]) * t) * k) for i in range(3)) + (1,)
    me.color_attributes.active_color = a
    return o


V_ = lambda n='paint', r=.6: mat(n, r, vc=True)        # vertex-coloured materials: paint (solid things), foliage (moves in the wind), cloth (waves), folk


def ball_v(r, loc, parent, c, c2=None, scale=(1, 1, 1), sub=1, m='paint', rough=.6, rot=None, jit=0, rng=None):
    return paint(ball('b', r, V_(m, rough), loc, scale, parent, sub, rot), c, c2, jit=jit, rng=rng)


def box_v(size, loc, parent, c, bevel=.015, rot=None, m='paint', rough=.6, c2=None): return paint(box('bx', size, V_(m, rough), loc, bevel, parent, rot, seg=1), c, c2)


def tube_v(pts, r, parent, c, seg=7, m='paint', rough=.6, loc=(0, 0, 0)): return paint(tube('tb', pts, r, V_(m, rough), seg, parent, loc=loc), c)


def lathe_v(prof, parent, c, seg=20, loc=(0, 0, 0), c2=None, m='paint', rough=.6, smooth=35, ribs=None): return paint(lathe('lt', prof, V_(m, rough), seg, ribs, parent=parent, loc=loc, smooth=smooth), c, c2)


# ------------------------------------------------------------------ green things
def crown(parent, n, spread, rz, z, r, rng, cols, flat=.86):
    A, B = cols
    for k in range(n):
        a, u = k * 2.39996, (k + .5) / n; ph = math.acos(1 - 2 * u); q = .78 + .22 * rng.random(); p = (spread * sin(ph) * cos(a) * q, spread * sin(ph) * sin(a) * q, z + rz * cos(ph) * q); rr = r * rng.uniform(.8, 1.18)
        o = ball('C', rr, V_('foliage', .62), p, (1, 1, flat), parent, 1, (rng.uniform(0, 3), rng.uniform(0, 3), rng.uniform(0, 3)) if flat < 1 else (0, 0, rng.uniform(0, 3))); h = (p[2] - z) / (rz + 1e-6) * .5 + .5; k0 = .55 + .45 * h; ca, cb = lin(A), lin(B); t = rng.uniform(0, .55) + .45 * h
        c = tuple((ca[i] + (cb[i] - ca[i]) * t) for i in range(3)); paint(o, tuple(x * k0 * .8 for x in c) + (1,), tuple(min(1, x * (k0 + .3)) for x in c) + (1,))


def tree2(x, y, s=1, kind='round', parent=None, seed=0, z=G):
    rng = random.Random(seed * 31 + 7); e = empty('Tree', (x, y, z), parent); e.scale = (s, s, s); e.rotation_euler = (0, 0, rng.uniform(0, 6)); w = 'wood'
    if kind == 'poplar':
        tube_v([(0, 0, 0), (0, 0, .55)], [.05, .032], e, w); crown(e, 24, .15, .76, 1.12, .13, rng, ('leafC', 'leafB'), 1.25)
    elif kind == 'cypress':
        tube_v([(0, 0, 0), (0, 0, .4)], [.05, .035], e, w); crown(e, 22, .13, .62, .92, .12, rng, ('leafC', 'leafA'), 1.3)
    elif kind == 'bloom':
        tube_v([(0, 0, 0), (.04, .02, .26), (-.02, 0, .52)], [.07, .05, .04], e, w); [tube_v([(0, 0, .36), (.22 * cos(a), .22 * sin(a), .66)], [.034, .016], e, w, 5) for a in (.4, 2.4, 4.4)]; crown(e, 22, .3, .22, .82, .13, rng, ('bloomC', 'bloomB'))
    else:
        tube_v([(0, 0, 0), (.035, .02, .3), (-.02, 0, .62)], [.09, .062, .045], e, w); [tube_v([(0, 0, .4), (.2 * cos(a), .2 * sin(a), .72)], [.036, .02], e, w, 5) for a in (1, 3.1, 5.2)]; crown(e, 24, .33, .25, .92, .155, rng, ('leafA', 'leafD') if kind == 'round' else ('leafC', 'leafB'))
    return e


def tufts(parent, pts, rng, cols=('leafA', 'leafB'), h=.09, n=4):
    """blades of grass, one mesh for all"""
    V, F, K = [], [], []
    for x, y in pts:
        for k in range(n):
            a = rng.uniform(0, 6.28); r, hh = rng.uniform(.0, .035), h * rng.uniform(.6, 1.25); bx, by = x + r * cos(a), y + r * sin(a); dx, dy = .011 * cos(a + 1.57), .011 * sin(a + 1.57); l = .03 * rng.random(); i = len(V); V += [(bx - dx, by - dy, G), (bx + dx, by + dy, G), (bx + l * cos(a), by + l * sin(a), G + hh)]; F.append((i, i + 1, i + 2)); K += [0, 0, 1]
    o = mesh_obj('Tufts', V, F, V_('foliage', .62), None, 0, parent); a_ = o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); A, B = lin(cols[0]), lin(cols[1])
    for d, k in zip(a_.data, K): d.color = B if k else A
    return o


def scatter(rng, n, ok, r=2.8):
    out = []
    while len(out) < n:
        a, q = rng.uniform(0, 2 * pi), r * math.sqrt(rng.random()); x, y = q * cos(a), q * sin(a)
        if ok(x, y): out.append((x, y))
    return out


def reeds(parent, x, y, rng, n=9, h=.42):
    e = empty('Reeds', (x, y, G), parent)
    for k in range(n):
        a, r, hh = rng.uniform(0, 6.28), rng.uniform(0, .1), h * rng.uniform(.6, 1.15); bx, by = r * cos(a), r * sin(a); lx, ly = .07 * cos(a), .07 * sin(a); tube_v([(bx, by, 0), (bx + lx * .4, by + ly * .4, hh * .6), (bx + lx, by + ly, hh)], [.008, .006, .003], e, 'leafB' if k % 2 else 'leafA', 4, 'foliage')
        if k % 3 == 0: tube_v([(bx + lx, by + ly, hh - .01), (bx + lx * 1.1, by + ly * 1.1, hh + .08)], [.014, .012], e, 'hoof', 5, 'foliage')
    return e


# ------------------------------------------------------------------ small architecture
def arch_pts(w, spring, rise, n=9): return [(-w / 2, 0), (w / 2, 0)] + [(w / 2 * q, spring + arch_y(q, rise)) for q in [1 - 2 * k / n for k in range(n + 1)]]


def arch_panel(w, spring, rise, m, loc, rot=0, parent=None, trim=None, t=.018, uvs=2.2):
    """a flat pointed window or door that looks to -Y"""
    e = empty('Arch', loc, parent); e.rotation_euler = (0, 0, rot); P = arch_pts(w, spring, rise); mesh_obj('ArchM', [(x, 0, z) for x, z in P], [tuple(range(len(P)))], m, lambda f, v, c: (c.x * uvs + .5, c.z * uvs), 0, e)
    if trim: tube('ArchT', [(w / 2, -.004, 0)] + [(x, -.004, z) for x, z in P[2:]] + [(-w / 2, -.004, 0)], t, trim, 5, e)
    return e


def arcade(w, h, d, cols, rows, wall, inner, loc, rot=0, parent=None, trim=None, uvs=.62, panel=None):
    """a wall of deep pointed niches: the cells of a madrasa"""
    e = empty('Arcade', loc, parent); e.rotation_euler = (0, 0, rot); cw, rh = w / cols, h / rows
    for r in range(rows):
        for c in range(cols):
            x = -w / 2 + cw * (c + .5); a = cw * .66; sp = rh * .42; portal(cw, rh, d * .34, a, sp, rh * .3, wall, inner, (x, 0, rh * r), e, uvs=uvs, n=8, door=False, name='Cell')
            if panel: arch_panel(a * .62, sp * .8, rh * .2, panel, (x, d * .27, rh * r + (.0 if r == 0 else .04)), 0, e)
            if trim: tube('CellT', [(x + a / 2 * q * 1.02, -.006, rh * r + sp + arch_y(q, rh * .3) + .008) for q in [-1 + 2 * k / 10 for k in range(11)]], .011, trim, 4, e)
    box('ArcB', (w, d * .66, h), wall, (0, d * .67, h / 2), 0, e, uvscale=uvs); box('ArcTop', (w + .04, d + .04, .05), trim or wall, (0, d / 2, h + .02), .012, e, seg=1)
    return e


def muqarnas(aw, spring, rise, d, parent, a, b, tiers=5):
    """rows of small cells that fill the vault of a portal"""
    for j in range(tiers):
        t = j / tiers; w = aw / 2 * (1 - t) ** .62 * .98; dd = d * .8 * (1 - t * .86); z = spring + rise * (.02 + .92 * t); n = max(3, 9 - j); r = w * 1.55 / n
        for k in range(n):
            q = pi * (k + .5) / n; ball('Mq', r, a if (k + j) % 2 else b, (w * cos(q) * .93, d * .8 - dd * (1 - sin(q)) * .0 - (d * .8) * (1 - sin(q)) * .9 * (1 - t * .5), z), (1, .8, 1.25), parent, 1)


def pishtaq(w, h, d, aw, spring, rise, front, inner, loc, parent, rot=0, trim=None, uvs=.6, mq=True, panel=None, band=None, name='Portal'):
    """a rich portal: niche with a vault of cells, side panels, a band of ornament on top"""
    e = portal(w, h, d, aw, spring, rise, front, inner, loc, parent, rot, trim, uvs, 14, name, door=False); a = mat('plaster', .5); b = mat('turq', .22)
    if mq: muqarnas(aw, spring, rise, d, e, a, b)
    arch_panel(aw * .4, spring * .52, rise * .4, mat('wood', .5, 'carved'), (0, d * .82 - .036, 0), 0, e, mat('gold', .3), .012, 3); sw = (w - aw) / 2
    if panel:
        for s in (-1, 1):
            x = s * (aw / 2 + sw * .5); hh = (h * .92) / 3
            for k in range(3): arch_panel(sw * .56, hh * .56, hh * .24, panel, (x, -.012, .06 + hh * k), 0, e, trim, .009 * w ** .5)
    if band: box(name + 'Band', (w * .82, .03, (h - spring - rise) * .42), band, (0, -.02, h - (h - spring - rise) * .46), .006, e, uvscale=1.4, seg=1)
    return e


def cornice(r, z, n, m1, m2, parent, rows=2, k=1.0, loc=(0, 0)):
    """stalactites under the balcony of a minaret"""
    for j in range(rows):
        q = r * (1 + .17 * j); zz = z + .06 * k * j
        for i in range(n): a = 2 * pi * (i + .5 * j) / n; ball('Cn', 2 * pi * q / n * .52, m1 if j % 2 else m2, (loc[0] + q * cos(a), loc[1] + q * sin(a), zz), (1, 1, 1.35), parent, 1)


def dome2(r, loc, m, drum, drum_m, parent, h=1.02, ribs=(24, .09), seg=72, windows=8, name='Dome'):
    """drum with windows, ribbed dome, gold tip"""
    x, y, z = loc
    if drum:
        lathe(name + 'Drum', [(r * 1.0, 0), (r * 1.0, .03), (r * .93, .04), (r * .93, drum), (r * 1.04, drum + .01), (r * 1.04, drum + .05), (0, drum + .05)], drum_m, 40, uvs=(8, .9), parent=parent, loc=loc)
        for i in range(windows): a = 2 * pi * i / windows - pi / 2; arch_panel(r * .26, drum * .36, drum * .26, mat('deep', .3, 'lattice'), (x + r * .945 * cos(a), y + r * .945 * sin(a), z + drum * .2), a + pi / 2, parent, mat('white', .3), .01, 5)
        z += drum + .04
    p = [(a * r, b * r * h) for a, b in spline(DOME, 3)]; lathe(name, p, m, seg, ribs, parent=parent, loc=(x, y, z), smooth=60); t = z + 1.47 * r * h
    tube('Fin', [(x, y, t - .02), (x, y, t + r * .4)], [r * .035, r * .012], mat('gold', .25), 6, parent); [ball('FinB', r * q, mat('gold', .25), (x, y, t + r * zz), parent=parent, sub=2) for q, zz in ((.08, .08), (.05, .22))]


def tower(r0, r1, h, m, loc, top_m, parent, seg=28, name='Min', n=14, tip='turq', lean=0):
    """a minaret with a plinth, stalactites and a lantern"""
    e = empty(name, loc, parent); e.rotation_euler = (0, radians(lean), 0); lathe(name + 'Plinth', [(r0 * 1.34, 0), (r0 * 1.34, h * .035), (r0 * 1.12, h * .055), (r0 * 1.06, h * .075)], mat('plaster', .5), 12, parent=e, smooth=20)
    lathe(name + 'Body', [(r0, 0), (r1, h)], m, seg, parent=e, smooth=60); cornice(r1 * 1.1, h - r1 * .28, n, mat('white', .35), top_m, e, 3, r1 * 4.6)
    zz = h + r1 * .52; lathe(name + 'Bal', [(r1 * 1.42, zz - r1 * .12), (r1 * 1.66, zz), (r1 * 1.66, zz + r1 * .22), (r1 * 1.5, zz + r1 * .22), (r1 * 1.5, zz + .01), (0, zz + .01)], top_m, seg, parent=e); q = r1 * 1.02; hh = r1 * 1.9
    for k in range(8): a = 2 * pi * k / 8; tube(name + 'Col', [(q * cos(a), q * sin(a), zz), (q * cos(a), q * sin(a), zz + hh)], r1 * .13, mat('plaster', .5), 6, e)
    zz += hh; lathe(name + 'Roof', [(r1 * 1.35, zz), (r1 * 1.35, zz + r1 * .3), (r1 * 1.08, zz + r1 * .42)] + [(r1 * 1.05 * cos(q) * (1 + .1 * sin(2 * q)), zz + r1 * .42 + r1 * 1.35 * sin(q)) for q in [pi / 2 * i / 8 for i in range(9)]], mat(tip, .18), seg, parent=e); tube(name + 'Tip', [(0, 0, zz + r1 * 1.7), (0, 0, zz + r1 * 2.5)], [r1 * .1, r1 * .03], mat('gold', .25), 6, e); ball(name + 'TipB', r1 * .17, mat('gold', .25), (0, 0, zz + r1 * 1.95), parent=e, sub=2)
    return e


def column(x, y, h, parent, s=1.0, z=G):
    """carved wooden column of an Uzbek porch on a stone foot"""
    c = mat('wood', .55, 'carved'); lathe('ColF', [(.1 * s, 0), (.1 * s, .05), (.06 * s, .1)], mat('stone', .6), 8, parent=parent, loc=(x, y, z)); lathe('Col', [(.055 * s, .09), (.088 * s, .17), (.05 * s, .27), (.062 * s, .4), (.042 * s, h * .82), (.05 * s, h * .84), (.09 * s, h * .92), (.13 * s, h)], c, 12, uvs=(2, 5), parent=parent, loc=(x, y, z))


# ------------------------------------------------------------------ props
def lamp(x, y, parent, h=.72, z=G):
    e = empty('LampPost', (x, y, z), parent); m = mat('deep', .4); lathe('Lp', [(.05, 0), (.05, .03), (.022, .07), (.014, .2), (.012, h)], m, 10, parent=e); lathe('LpC', [(.05, h), (.056, h + .02), (.0, h + .02)], m, 10, parent=e); ball('LpG', .052, mat('glow', .3, emit=1.0, col='FFD98A'), (0, 0, h + .065), (1, 1, 1.15), e, 2); lathe('LpT', [(.058, h + .11), (.03, h + .15), (0, h + .17)], m, 10, parent=e); return e


def awning(w, d, z, parent, c1, c2, n=8, slope=.14, drop=.07):
    """striped scalloped awning, one mesh"""
    V, F, K = [], [], []; sw = w / n
    for i in range(n):
        x0 = -w / 2 + sw * i; b = len(V); prof = [(d / 2, z + slope), (d * .1, z + slope * .75), (-d / 2, z)]
        for x in (x0, x0 + sw): V += [(x, y, zz) for y, zz in prof]
        F += [(b + j, b + j + 1, b + 4 + j, b + 3 + j) for j in range(2)]; m = 5; s0 = len(V); V += [(x0 + sw * k / m, -d / 2, z) for k in range(m + 1)] + [(x0 + sw * k / m, -d / 2 - .012, z - drop * (.35 + .65 * sin(pi * k / m))) for k in range(m + 1)]; F += [(s0 + k, s0 + k + 1, s0 + m + 2 + k, s0 + m + 1 + k) for k in range(m)]; K += [i % 2] * (len(V) - b)
    o = mesh_obj('Awn', V, F, V_('cloth', .75), None, 30, parent); a = o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); A, B = lin(c1), lin(c2)
    for q, k in zip(a.data, K): q.color = B if k else A
    s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .012; return o


def stall(x, y, rot, parent, c1, c2, goods, seed=1, w=.92, z=G):
    e = empty('Stall', (x, y, z), parent); e.rotation_euler = (0, 0, rot); rng = random.Random(seed); d = .52
    for sx in (-1, 1): tube_v([(sx * w * .46, -d * .46, 0), (sx * w * .46, -d * .46, .62)], .018, e, 'wood', 6); tube_v([(sx * w * .46, d * .46, 0), (sx * w * .46, d * .46, .76)], .018, e, 'wood', 6)
    awning(w * 1.1, d * 1.2, .62, e, c1, c2); box_v((w * .96, d * .62, .05), (0, -.05, .27), e, 'wood', .01); box_v((w * .9, d * .5, .22), (0, -.03, .13), e, c1, .01)
    n = len(goods); cw = w * .9 / n
    for i, g in enumerate(goods):
        cx = -w * .45 + cw * (i + .5); box_v((cw * .9, d * .5, .04), (cx, -.06, .31), e, 'wood3' if 'wood3' in PAL else 'wood', .008, (radians(14), 0, 0))
        if g == 'bread':
            for k in range(5): o = lathe_v([(0, .018), (.03, .012), (.045, .028), (.062, .022), (.064, 0), (0, 0)], e, 'bread', 14, (cx + (k % 2 - .5) * cw * .4, -.15 + .062 * k, .345 + .017 * k), 'bread2'); o.rotation_euler = (radians(28), 0, 0)
        else:
            r, A, B = dict(melon=(.058, 'melon2', 'melon'), wmelon=(.062, 'wmelon2', 'wmelon'), pome=(.034, 'pome', 'red'), grape=(.022, 'grape', 'grape'), lemon=(.03, 'yellow', 'fire2'), apple=(.032, 'leafB', 'leafD'))[g]; m = int(cw * .8 / (2 * r)); L = max(1, int(d * .42 / (2 * r)))
            for a in range(max(1, m)):
                for b in range(L):
                    ball_v(r, (cx - cw * .36 + (a + .5) * cw * .72 / max(1, m), -.17 + (b + .5) * .24 / L, .345 + b * .24 / L * .25 + r * .7), e, A, B, (1.25, 1, 1) if g == 'melon' else (1, 1, 1), 1, jit=.12, rng=rng, rough=.35)
                    if (a + b) % 2 and r < .05: ball_v(r, (cx - cw * .36 + (a + 1) * cw * .7 / max(1, m), -.15 + (b + .5) * .22 / L, .345 + b * .24 / L * .25 + r * 2), e, A, B, sub=1, jit=.12, rng=rng, rough=.35)
    return e


def sack(x, y, parent, c, z=G, s=1): e = empty('Sack', (x, y, z), parent); e.scale = (s,) * 3; lathe_v([(0, 0), (.09, 0), (.115, .05), (.11, .13), (.085, .17), (.1, .19), (.08, .185), (.0, .175)], e, 'sand', 12); lathe_v([(.082, .176), (.05, .21), (0, .235)], e, c, 12); return e


def topchan(x, y, rot, parent, s=1.0, z=G):
    """a tea bed: rails, carpet, cushions, a low table with a teapot"""
    e = empty('Topchan', (x, y, z), parent); e.rotation_euler = (0, 0, rot); e.scale = (s,) * 3; w, d = 1.05, .72
    for sx in (-1, 1):
        for sy in (-1, 1): tube_v([(sx * w * .47, sy * d * .46, 0), (sx * w * .47, sy * d * .46, .36 if sy > 0 else .2)], .024, e, 'wood', 6)
    box_v((w, d, .05), (0, 0, .17), e, 'wood', .01); box('Rug', (w * .94, d * .9, .02), mat('anor', .85, 'carpet'), (0, 0, .205), .004, e, uvscale=1.0, seg=1); [tube_v([(-w * .47, d * .46, zz), (w * .47, d * .46, zz)], .013, e, 'wood', 5) for zz in (.27, .35)]; [tube_v([(-w * .47 + w * .94 * k / 6, d * .46, .2), (-w * .47 + w * .94 * k / 6, d * .46, .35)], .009, e, 'wood', 5) for k in range(1, 6)]
    for sx, c in ((-1, 'cobalt'), (1, 'turq')): box_v((.17, d * .74, .055), (sx * w * .37, -.01, .24), e, c, .025)
    box_v((.32, .26, .025), (0, -.02, .3), e, 'wood', .008); [box_v((.03, .03, .08), (sx * .12, -.02 + sy * .09, .25), e, 'wood', .004) for sx in (-1, 1) for sy in (-1, 1)]
    teapot(-.05, .0, .313, e); [lathe_v([(.0, .004), (.014, .004), (.026, .022), (.028, .024), (.018, 0), (0, 0)], e, 'cobalt', 10, (px, py, .313), 'white') for px, py in ((.08, -.07), (.1, .05), (-.1, -.1))]
    return e


def teapot(x, y, z, parent, s=1.0): e = empty('Pot', (x, y, z), parent); e.scale = (s,) * 3; lathe_v([(0, 0), (.03, .004), (.045, .03), (.04, .058), (.02, .07), (.02, .076), (.006, .084), (0, .092)], e, 'cobalt', 14, c2='white'); tube_v([(.038, 0, .026), (.066, 0, .045), (.078, 0, .07)], [.011, .008, .006], e, 'white', 6); tube_v([(-.036, 0, .056), (-.068, 0, .052), (-.066, 0, .024), (-.04, 0, .02)], .0055, e, 'white', 5); return e


def tandir(x, y, parent, z=G): e = empty('Tandir', (x, y, z), parent); lathe_v([(.26, 0), (.27, .1), (.23, .26), (.14, .34), (.15, .37), (.12, .37), (.1, .3), (.0, .28)], e, 'adobe2', 18, c2='adobe'); ball('TanG', .1, mat('glow', .4, emit=1, col='FF8A2A'), (0, 0, .285), (1, 1, .2), e, 1); return e


def bunting(p, q, parent, n=11, sag=.16, cols=('red', 'yellow', 'turq', 'white', 'cobalt')):
    """a string of small flags"""
    P, Q = Vector(p), Vector(q); L = [P.lerp(Q, k / 24) - Vector((0, 0, sag * 4 * (k / 24) * (1 - k / 24))) for k in range(25)]; tube('Str', L, .006, mat('deep', .6), 4, parent); V, F, K = [], [], []; d = (Q - P).normalized()
    for k in range(n):
        t = (k + .5) / n; c = P.lerp(Q, t) - Vector((0, 0, sag * 4 * t * (1 - t))); w = (Q - P).length / n * .36; i = len(V); V += [tuple(c - d * w), tuple(c + d * w), tuple(c - Vector((0, 0, .13)))]; F.append((i, i + 1, i + 2)); K += [k % len(cols)] * 3
    o = mesh_obj('Flags', V, F, V_('cloth', .75), None, 0, parent); a = o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    for x, k in zip(a.data, K): x.color = lin(cols[k])
    o.modifiers.new('s', 'SOLIDIFY').thickness = .006; return o


def stones(parent, pts, rng, c='rock', c2='stone2', s=.05):
    for x, y in pts: r = s * rng.uniform(.5, 1.4); ball_v(r, (x, y, G + r * .3), parent, c, c2, (rng.uniform(.8, 1.3), rng.uniform(.8, 1.3), .7), 1, rough=.9, rot=(0, 0, rng.uniform(0, 3)))


def pool(w, d, y, root):
    """a stone pool: steps outside, a tiled wall inside, water"""
    for i, (e, h) in enumerate(((.36, .05), (.22, .1), (.08, .15))):
        for s in (-1, 1): box('Rim', (w + 2 * e, .15, h), mat('stone', .55), (0, y + s * (d / 2 + e - .06), G + h / 2), .012, root, seg=1); box('Rim', (.15, d + 2 * e - .27, h), mat('stone', .55), (s * (w / 2 + e - .06), y, G + h / 2), .012, root, seg=1)
    for s in (-1, 1): box('In', (w, .02, .12), mat('turq', .22, 'tiles'), (0, y + s * (d / 2 - .0), G + .08), 0, root, uvscale=3); box('In', (.02, d, .12), mat('turq', .22, 'tiles'), (s * w / 2, y, G + .08), 0, root, uvscale=3)
    water(root, [(-w / 2, y - d / 2), (w / 2, y - d / 2), (w / 2, y + d / 2), (-w / 2, y + d / 2)], G + .085)


def water(parent, pts, z, name='Water', nx=1):
    m = mat('water', .06)
    if not m.get('w'):                   # ripples for the still pictures; the browser has its own moving water
        m['w'] = 1; nt = m.node_tree; b = nt.nodes['Principled BSDF']; n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 5.5; n.inputs['Detail'].default_value = 1.5; g = nt.nodes.new('ShaderNodeNewGeometry'); nt.links.new(g.outputs['Position'], n.inputs['Vector']); bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .22; bp.inputs['Distance'].default_value = .1; nt.links.new(n.outputs[0], bp.inputs['Height']); nt.links.new(bp.outputs[0], b.inputs['Normal'])
    return mesh_obj(name, [(x, y, z) for x, y in pts], [tuple(range(len(pts)))], m, lambda f, v, c: (c.x, c.y), 0, parent)


SIDE = {k: ('side', .9) for k in ('margilon', 'raboti', 'urganch', 'shahrisabz', 'moynoq')}; SIDE.update({k: ('stone2', .7) for k in ('toshkent', 'buxoro', 'samarqand')}, xiva=('sand', .8))
SIDE_C = dict(margilon='A9764A', raboti='D9AE6F', urganch='A97846', shahrisabz='A9764A', moynoq='D8B57E')


def base(key, rough=.8, bumps=0, seed=1):
    r = empty('City_' + key); r['plate'] = key; ground(mat('ground', rough, 'ground_' + key), parent=r, bumps=bumps, seed=seed, side=mat(*SIDE.get(key, ('clay', .8)), col=SIDE_C.get(key), nrm='adobe_n')); return r


# ------------------------------------------------------------------ growth out of the plate, baked shade
def tag_pop(root, keep, seed=3, dry=None):
    """every vertex remembers the foot of its own thing and the moment when it grows (seconds)"""
    bpy.context.view_layer.update(); rng = random.Random(seed); inv = root.matrix_world.inverted()
    for top in [q for t in root.children for q in (t.children if t.name.split('.')[0] == 'Dry' else [t])]:
        obs = [o for o in descend(top) if o.type == 'MESH']
        if not obs: continue
        P = [inv @ o.matrix_world @ Vector(c) for o in obs for c in o.bound_box]; lo = Vector(min(p[i] for p in P) for i in range(3)); hi = Vector(max(p[i] for p in P) for i in range(3)); c = (lo + hi) / 2; nm = top.name.split('.')[0]
        if nm == 'Ground': v = (0, 0, 0, 0)
        elif top.parent.name.split('.')[0] == 'Dry': v = (c.x, c.y, lo.z, (dry or dry_at)(c.x, c.y))
        elif nm in keep: v = (0, 0, 0, .25 + .16 * math.hypot(*(inv @ top.matrix_world.translation)[:2]))
        else: v = (c.x, c.y, lo.z, .22 + .15 * math.hypot(c.x, c.y) + .3 * max(0, lo.z - G) + rng.uniform(0, .16))
        for o in obs:
            if o.data.users > 1: o.data = o.data.copy()
            pop_attr(o.data, v)


def dry_at(x, y):
    """how far (0..10) the sea of Moynoq has left when this place becomes dry; the same formula as in the browser"""
    for i in range(1000):
        a = 67.5 - .06 * i; k = min(1, (67.5 - a) / 55)
        if math.hypot(x + k, y - .75 * k) > 2.75 * math.sqrt(max(0, a) / 67.5) + .12: return min(9.2, k * 10)
    return 99


def pop_attr(me, v):
    n = len(me.vertices); me.attributes.new('_POP', 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', list(v[:3]) * n); me.attributes.new('_LAG', 'FLOAT', 'POINT').data.foreach_set('value', [v[3]] * n)


def fewer_materials(root, apart=('water', 'saxaul')):
    """plain colours move into the vertices: a glossy and a matt material are enough for them, so the browser draws less"""
    for o in descend(root):
        if o.type != 'MESH': continue
        m = o.data.materials[0]; nt = m.node_tree; bs = nt.nodes['Principled BSDF']
        if any(n.type in ('TEX_IMAGE', 'VERTEX_COLOR') for n in nt.nodes) or bs.inputs['Emission Strength'].default_value or bs.inputs['Metallic'].default_value or m.name.split('.')[0] in apart: continue
        if o.data.users > 1: o.data = o.data.copy()
        paint(o, tuple(bs.inputs['Base Color'].default_value)); o.data.materials.clear(); o.data.materials.append(V_('gloss', .22) if bs.inputs['Roughness'].default_value <= .33 else V_())


def orient(top, keep=(), cut=True):
    """turns every loose patch to its open side (the baked shade needs it) and removes faces that nobody can see"""
    import bmesh
    from mathutils.bvhtree import BVHTree
    bpy.context.view_layer.update(); obs = [o for o in descend(top) if o.type == 'MESH']; V, F = [], []
    for o in obs: n = len(V); mw = o.matrix_world; V += [mw @ v.co for v in o.data.vertices]; F += [tuple(n + i for i in p.vertices) for p in o.data.polygons]
    T = BVHTree.FromPolygons(V, F); g = (1 + 5 ** .5) / 2; D = [Vector(q).normalized() for q in ((0, 1, g), (0, -1, g), (1, g, 0), (-1, g, 0), (g, 0, 1), (-g, 0, 1), (0, 1, -g), (0, -1, -g), (1, -g, 0), (-1, -g, 0), (g, 0, -1), (-g, 0, -1))]
    dyn = set(); turned = gone = 0
    for o in descend(top):
        if o.name.split('.')[0] in keep: dyn.update(descend(o))
    free = lambda p, n, far: sum(1 for d in D if d.dot(n) > .15 and T.ray_cast(p + n * .004, d, far)[0] is None)
    for o in obs:
        if o.data.materials[0].name.split('.')[0].startswith(('water', 'ground', 'side')): continue
        bm = bmesh.new(); bm.from_mesh(o.data); mw = o.matrix_world; R = mw.to_3x3().inverted_safe().transposed(); seen = set(); flip, kill = [], []
        for f0 in bm.faces:
            if f0 in seen: continue
            isl, st, shut = [], [f0], True; seen.add(f0)
            while st:
                f = st.pop(); isl.append(f)
                for e in f.edges:
                    if len(e.link_faces) != 2: shut = False
                    for q in e.link_faces:
                        if q not in seen: seen.add(q); st.append(q)
            if shut:
                vol = 0
                for f in isl:
                    a = f.verts[0].co
                    for i in range(1, len(f.verts) - 1): vol += a.dot(f.verts[i].co.cross(f.verts[i + 1].co))
                if vol < 0: flip += isl
            else:
                a = b_ = 0
                for f in sorted(isl, key=lambda q: -q.calc_area())[:14]:
                    n = (R @ f.normal).normalized(); c = f.calc_center_median()
                    for p in [mw @ c] + ([mw @ c.lerp(v.co, .82) for v in f.verts] if f.calc_area() > .02 else []): a += free(p, n, 2.6); b_ += free(p, -n, 2.6)
                if b_ > a: flip += isl
        if flip: bmesh.ops.reverse_faces(bm, faces=flip); turned += len(flip); bm.normal_update()
        if cut and o not in dyn:
            for f in bm.faces:
                if f.calc_area() > .3: continue
                n = (R @ f.normal).normalized(); c = f.calc_center_median(); P = [mw @ c] + [mw @ (c.lerp(v.co, .88)) for v in f.verts]
                if not any(free(p, n, .3) for p in P): kill.append(f)
            if kill: gone += len(kill); bmesh.ops.delete(bm, geom=kill, context='FACES')
        left = len(bm.faces); bm.to_mesh(o.data); bm.free()
        if not left: bpy.data.objects.remove(o)
    print('ORIENT turned', turned, 'removed', gone, 'of', len(F), flush=True)


def bake_shade(top, keep=(), size=1024, samples=96, dist=1.1, apart=(), quick=False):
    """ambient occlusion of the whole model in one atlas (second UV set)"""
    import numpy as np, time as _t
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = samples; sc.cycles.use_denoising = False; _0 = _t.time(); tell = lambda m: print('  shade:', m, round(_t.time() - _0, 1), 's', flush=True)
    w = sc.world or bpy.data.worlds.new('W'); sc.world = w; w.light_settings.distance = dist; bpy.context.view_layer.update(); M_ = [o for o in descend(top) if o.type == 'MESH' and not o.data.materials[0].name.startswith(('water', 'plate', 'glow', 'side', 'world', 'carpet') + tuple(apart))]
    im = bpy.data.images.new('shade', size, size, float_buffer=False); im.colorspace_settings.name = 'Non-Color'; im.generated_color = (1, 1, 1, 1); bpy.ops.object.select_all(action='DESELECT')
    for o in M_:
        o.select_set(True); L = o.data.uv_layers
        if not L: L.new(name='UV')
        while len(L) > 1: L.remove(L[-1])
        L[0].name = 'UV'; q = L.new(name='AO'); L.active = q; q.active_render = False
    bpy.context.view_layer.objects.active = M_[0]; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=radians(62), island_margin=0, area_weight=0); bpy.ops.uv.select_all(action='SELECT'); tell('unwrapped'); bpy.ops.uv.average_islands_scale()
    bpy.ops.uv.pack_islands(rotate=not quick, margin_method='SCALED' if quick else 'FRACTION', margin=.0012, shape_method='AABB'); bpy.ops.object.mode_set(mode='OBJECT'); tell('packed')
    for m in {o.data.materials[0] for o in M_}:
        nt = m.node_tree; t = nt.nodes.new('ShaderNodeTexImage'); t.image = im; t.name = 'AO'; u = nt.nodes.new('ShaderNodeUVMap'); u.uv_map = 'AO'; nt.links.new(u.outputs[0], t.inputs[0]); [setattr(n, 'select', False) for n in nt.nodes]; t.select = True; nt.nodes.active = t
    dyn = set()
    for o in descend(top):
        if o.name.split('.')[0] in keep: dyn.update(descend(o))
    for grp, hide in (([o for o in M_ if o not in dyn], dyn), ([o for o in M_ if o in dyn], set(M_) - dyn)):
        if not grp: continue
        for o in M_: o.hide_render = o in hide
        bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in grp]; bpy.context.view_layer.objects.active = grp[0]; bpy.ops.object.bake(type='AO', margin=4, use_clear=False); tell('baked')
    for o in M_: o.hide_render = False
    a = np.empty(size * size * 4, 'float32'); im.pixels.foreach_get(a); a = a.reshape(size, size, 4); v = a[..., 0]; v = (v * 2 + np.roll(v, 1, 0) + np.roll(v, -1, 0) + np.roll(v, 1, 1) + np.roll(v, -1, 1)) / 6; v = np.clip((v - .04) / .94, 0, 1); a[..., :3] = v[..., None]; im.pixels.foreach_set(a.ravel()); im.update()
    p = os.path.join(tempfile.gettempdir(), 'fl_shade_%d.png' % os.getpid()); im.filepath_raw = p; im.file_format = 'PNG'; im.save()
    ng = bpy.data.node_groups.get('glTF Material Output') or bpy.data.node_groups.new('glTF Material Output', 'ShaderNodeTree')
    if not ng.interface.items_tree: ng.interface.new_socket('Occlusion', in_out='INPUT', socket_type='NodeSocketFloat'); ng.nodes.new('NodeGroupInput')
    for m in {o.data.materials[0] for o in M_}: nt = m.node_tree; g = nt.nodes.new('ShaderNodeGroup'); g.node_tree = ng; nt.links.new(nt.nodes['AO'].outputs[0], g.inputs['Occlusion'])
    print('SHADE', len(M_), 'meshes, mean', round(float(v.mean()), 3), flush=True)


def tris(top): return sum(len(p.vertices) - 2 for o in descend(top) if o.type == 'MESH' for p in o.data.polygons)
