"""Modern kit: towers with drawn facades, streets, lawns, cars, trains, lamps. The ground is z = 0, the viewer looks from -Y.
Walls carry no pictures: UV counts window columns and floors, the vertex colour is the frame, its alpha chooses the tint of the glass. The browser and Blender draw the windows from that."""
from fl_more import *
import fl_more

PAL.update(ink='14224F', asphalt='4B5679', walk='DCE3F0', pave='EDF1F8', warm='F3EADB', concrete='D5DBE8', steel='8E9BBB', graph='2B3A63', lawn='7CCB6B', lawn2='5DB65A', lawnd='3F9A57', coral='FF6B57', sun='FFC42E', lime='B7E04A', mint='7FE0C3', azure='2F6BFF', deepb='1D3FBF', cyan='29C9D6',
           brickm='D98B6A', blush='F7C9B8', wood3='C48A57', sandd='E9CFA2', sandl='F4E2BF', duned='D9B57E', night='0C1536', white2='FAFCFF', rail='7C88A8', tyre='1C2238')
TINT = dict(sky=.0, teal=.25, dark=.5, gold=.75, ice=1.0); TCOL = [(0, '3D8BEA'), (.25, '22B3B4'), (.5, '24365F'), (.75, 'D79A4C'), (1, 'A9D6FA')]
NIGHT = [0.0]                            # 1 lights the windows on still pictures


# ------------------------------------------------------------------ materials
def nodes(nt):
    L = nt.links.new
    def sock(x, i):
        if hasattr(x, 'links') or hasattr(x, 'is_output'): L(x, i)
        else: i.default_value = x
    def m(op, a, b=0.0, c=0.0):
        n = nt.nodes.new('ShaderNodeMath'); n.operation = op; sock(a, n.inputs[0]); sock(b, n.inputs[1])
        if op in ('COMPARE', 'MULTIPLY_ADD', 'SMOOTH_MIN'): sock(c, n.inputs[2])
        return n.outputs[0]
    def mix(f, a, b):
        n = nt.nodes.new('ShaderNodeMix'); n.data_type = 'RGBA'; sock(f, n.inputs[0]); sock(a, n.inputs[6]); sock(b, n.inputs[7]); return n.outputs[2]
    return m, mix, L


def fac(kind='G'):
    """a facade: G glass wall, W windows in a wall, B bands of windows, V narrow vertical windows"""
    key = 'fac' + kind
    if key in M: return M[key]
    mt = bpy.data.materials.new(key); mt.use_nodes = True; nt = mt.node_tree; b = nt.nodes['Principled BSDF']; m, mix, L = nodes(nt); uv = nt.nodes.new('ShaderNodeUVMap'); uv.uv_map = 'UV'; sp = nt.nodes.new('ShaderNodeSeparateXYZ'); L(uv.outputs[0], sp.inputs[0]); u, v = sp.outputs[0], sp.outputs[1]; fu, fv = m('FRACT', u), m('FRACT', v)
    box_ = dict(G=(.05, .95, .09, .97), W=(.2, .8, .24, .82), B=(.03, .97, .3, .84), V=(.3, .74, .06, .96))[kind]; k = m('MULTIPLY', m('MULTIPLY', m('GREATER_THAN', fu, box_[0]), m('LESS_THAN', fu, box_[1])), m('MULTIPLY', m('GREATER_THAN', fv, box_[2]), m('LESS_THAN', fv, box_[3])))
    vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'; r = nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.interpolation = 'LINEAR'
    while len(r.color_ramp.elements) < len(TCOL): r.color_ramp.elements.new(.5)
    for e, (p, c) in zip(r.color_ramp.elements, TCOL): e.position = p; e.color = srgb(c)
    L(vc.outputs[1], r.inputs[0]); cell = nt.nodes.new('ShaderNodeCombineXYZ'); L(m('FLOOR', u), cell.inputs[0]); L(m('FLOOR', v), cell.inputs[1]); wn = nt.nodes.new('ShaderNodeTexWhiteNoise'); wn.noise_dimensions = '2D'; L(cell.outputs[0], wn.inputs[0]); h = wn.outputs[0]
    gl = mix(m('MULTIPLY', h, .35), r.outputs[0], srgb('0E2350')); L(mix(k, vc.outputs[0], gl), b.inputs['Base Color']); L(m('SUBTRACT', .5, m('MULTIPLY', k, .42)), b.inputs['Roughness']); L(m('MULTIPLY', k, .55), b.inputs['Metallic'])
    if NIGHT[0]: L(mix(m('GREATER_THAN', h, .8), srgb('FFC66E'), srgb('CFE4FF')), b.inputs['Emission Color']); L(m('MULTIPLY', m('MULTIPLY', k, m('GREATER_THAN', h, .5)), NIGHT[0] * 2.2), b.inputs['Emission Strength'])
    M[key] = mt; return mt


def led_m():
    if 'led' in M: return M['led']
    m = V_('led', .4); nt = m.node_tree; b = nt.nodes['Principled BSDF']; q = next(n for n in nt.nodes if n.type == 'VERTEX_COLOR'); nt.links.new(q.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = 1.2 + 5 * NIGHT[0]; M['led'] = m; return m


def pav_m():
    """the ground of a city: the grid of the coordinate plane is drawn by the browser"""
    return V_('pave', .72)


# ------------------------------------------------------------------ outlines
def rrect(w, d, r=.1, n=4):
    r = min(r, w / 2 - 1e-4, d / 2 - 1e-4); return [(sx * (w / 2 - r) + r * cos(a), sy * (d / 2 - r) + r * sin(a)) for sx, sy, a0 in ((1, 1, 0), (-1, 1, pi / 2), (-1, -1, pi), (1, -1, 1.5 * pi)) for a in [a0 + pi / 2 * k / n for k in range(n + 1)]]


def ell(w, d, n=28, p=2.0): return [(w / 2 * abs(cos(a)) ** (2 / p) * (1 if cos(a) >= 0 else -1), d / 2 * abs(sin(a)) ** (2 / p) * (1 if sin(a) >= 0 else -1)) for a in [2 * pi * k / n for k in range(n)]]


def lens(w, d, n=10):
    """two arcs that meet at sharp ends"""
    f = lambda t: d / 2 * (1 - t * t); return [(w / 2 * (1 - 2 * k / n), f(1 - 2 * k / n)) for k in range(n)] + [(-w / 2 * (1 - 2 * k / n), -f(1 - 2 * k / n)) for k in range(n)]


def tri(r, c=.35, n=5):
    """a triangle with round corners"""
    out = []
    for q in range(3): a0 = pi / 2 + q * 2 * pi / 3; cx, cy = r * (1 - c) * cos(a0), r * (1 - c) * sin(a0); out += [(cx + r * c * cos(a), cy + r * c * sin(a)) for a in [a0 - pi / 3 + 2 * pi / 3 * k / n for k in range(n + 1)]]
    return out


def crescent(R, w, a0, a1, n=16): A = [radians(a0 + (a1 - a0) * k / n) for k in range(n + 1)]; return [((R + w / 2) * cos(a), (R + w / 2) * sin(a)) for a in A] + [((R - w / 2) * cos(a), (R - w / 2) * sin(a)) for a in reversed(A)]


def turn(P, a, dx=0, dy=0, s=1): return [((x * cos(a) - y * sin(a)) * s + dx, (x * sin(a) + y * cos(a)) * s + dy) for x, y in P]


def off(P, o):
    """a parallel outline"""
    n = len(P); out = []
    for i in range(n):
        a, b, c = Vector(P[i - 1]), Vector(P[i]), Vector(P[(i + 1) % n]); d1, d2 = (b - a), (c - b); d1 = d1.normalized() if d1.length > 1e-6 else d2.normalized(); d2 = d2.normalized() if d2.length > 1e-6 else d1; n1, n2 = Vector((d1.y, -d1.x)), Vector((d2.y, -d2.x)); q = n1 + n2; q = q.normalized() if q.length > 1e-3 else n1; k = o / max(.45, q.dot(n1)); out.append((b.x + q.x * k, b.y + q.y * k))
    return out


# ------------------------------------------------------------------ walls and slabs
def cols(o, c, a=1.0):
    A = lin(c)[:3] + (a,); at = o.data.color_attributes.get('Col') or o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    for d in at.data: d.color = A
    o.data.color_attributes.active_color = at; return o


SEED = [0]


def loft(P, h, parent, kind='G', loc=(0, 0, 0), f=None, rows=1, bay=.16, fh=.2, col='white2', tint='sky', roof='concrete', slope=None, sm=40, cap=True, rot=0):
    """walls over a closed outline (counter-clockwise). f(t) -> (scale, turn, dx, dy) along the height; slope(x, y) -> how much the top is cut at this point"""
    P = turn(P, rot); n = len(P); L = [0]
    for i in range(n): L.append(L[-1] + math.dist(P[i], P[(i + 1) % n]))
    nb = max(3, round(L[-1] / bay)); nf = max(1, round(h / fh)); SEED[0] += 1; so = (SEED[0] * 37 % 91, SEED[0] * 53 % 87); V, F, UV = [], [], []
    for j in range(rows + 1):
        t = j / rows; s, a, dx, dy = f(t) if f else (1, 0, 0, 0); Q = turn(P, a, dx, dy, s)
        for i in range(n + 1): x, y = Q[i % n]; z = h * t - (slope(x, y) * t if slope else 0); V.append((x, y, z)); UV.append((so[0] + L[i] / L[-1] * nb, so[1] + z / h * nf))
    w = n + 1; F = [(j * w + i, j * w + i + 1, (j + 1) * w + i + 1, (j + 1) * w + i) for j in range(rows) for i in range(n)]
    me = bpy.data.meshes.new('Wall'); me.from_pydata(V, [], F); u = me.uv_layers.new(name='UV')
    for p in me.polygons:
        for li, vi in zip(p.loop_indices, p.vertices): u.data[li].uv = UV[vi]
    o = bpy.data.objects.new('Wall', me); o.location = loc; me.materials.append(fac(kind)); shade(me, sm); link(o, parent); cols(o, col, TINT[tint] if isinstance(tint, str) else tint)
    if cap: T = V[-w:-1]; mesh_v('Roof', T, [tuple(range(n))], roof, parent, loc)
    return o


def mesh_v(name, V, F, c, parent, loc=(0, 0, 0), m='paint', rough=.6, sm=30):
    """any mesh with one colour; faces keep their order (counter-clockwise from the outside)"""
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in V], [], F); me.validate(); me.uv_layers.new(name='UV'); o = bpy.data.objects.new(name, me); o.location = loc; me.materials.append(led_m() if m == 'led' else pav_m() if m == 'pave' else V_(m, rough)); shade(me, sm); link(o, parent); return cols(o, c)


def slab(P, z0, z1, c, parent, loc=(0, 0, 0), m='paint', rough=.6, bottom=False, top=True, ch=0.0, c2=None):
    """a plate over an outline; ch cuts the upper edge a little"""
    n = len(P); R = [(P, z0)] + ([(P, z1 - ch), (off(P, -ch), z1)] if ch else [(P, z1)]); V = [(x, y, z) for Q, z in R for x, y in Q]; k = len(R); F = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(k - 1) for i in range(n)]
    if top: F.append(tuple((k - 1) * n + i for i in range(n)))
    if bottom: F.append(tuple(range(n))[::-1])
    o = mesh_v('Slab', V, F, c, parent, loc, m, rough)
    if c2: a = o.data.color_attributes['Col']; [setattr(a.data[i], 'color', lin(c2)) for i in range(n)]
    return o


def fins(P, zs, out, th, c, parent, loc=(0, 0, 0), f=None, h=1, m='paint', rough=.35, rot=0):
    """thin floors that stand out of the wall: horizontal lines of a modern house"""
    P = turn(P, rot); V, F = [], []
    for z in zs:
        s, a, dx, dy = f(z / h) if f else (1, 0, 0, 0); Q = turn(P, a, dx, dy, s); O = off(Q, out); I = off(Q, -.012); n = len(P); b = len(V); V += [(x, y, z) for x, y in I] + [(x, y, z) for x, y in O] + [(x, y, z + th) for x, y in O] + [(x, y, z + th) for x, y in I]
        F += [(b + j * n + i, b + j * n + (i + 1) % n, b + (j + 1) * n + (i + 1) % n, b + (j + 1) * n + i) for j in range(3) for i in range(n)]
    return mesh_v('Fins', V, F, c, parent, loc, m, rough)


def edge(P, z, parent, c='7FE9FF', r=.014, loc=(0, 0, 0), closed=True):
    """a line of light along an outline"""
    Q = [(x, y, z) for x, y in P]; return paint(tube('Led', Q + (Q[:1] if closed else []), r, led_m(), 5, parent, not closed, loc), c)


def led(pts, r, c, parent, seg=5): return paint(tube('Led', pts, r, led_m(), seg, parent), c)


def ribs(P, z0, z1, n, r, c, parent, loc=(0, 0, 0), f=None, h=1, rows=1, m='paint', rot=0):
    """thin vertical lines on a tower"""
    P = turn(P, rot); L = [0]; k = len(P)
    for i in range(k): L.append(L[-1] + math.dist(P[i], P[(i + 1) % k]))
    for q in range(n):
        d = L[-1] * q / n; i = max(j for j in range(k) if L[j] <= d + 1e-9); t = (d - L[i]) / ((L[i + 1] - L[i]) or 1); p = Vector(P[i]).lerp(Vector(P[(i + 1) % k]), t); pts = []
        for j in range(rows + 1): z = z0 + (z1 - z0) * j / rows; s, a, dx, dy = f(z / h) if f else (1, 0, 0, 0); x, y = turn([(p.x, p.y)], a, dx, dy, s)[0]; pts.append((x, y, z))
        o = tube('Rib', pts, r, led_m() if m == 'led' else V_(m, .4), 4, parent, True, loc); paint(o, c)


# ------------------------------------------------------------------ towers
def tower_sail(parent, x, y, h=5.4, s=1.0, tint='sky', rot=0, c='white2'):
    """the main skyscraper: two rounded blades of different height, white lines, a crown of light"""
    e = empty('Sail', (x, y, 0), parent); e.rotation_euler = (0, 0, rot); f = lambda t: (1 - .24 * t ** 2.2, 0, 0, 0); A = turn(rrect(.92 * s, .5 * s, .23 * s, 6), 0, 0, .16 * s); B = turn(rrect(.8 * s, .44 * s, .21 * s, 6), 0, .04 * s, -.17 * s)
    for P, H, t in ((A, h, tint), (B, h * .84, 'ice' if tint == 'sky' else tint)):
        cut = lambda px, py, H=H: (px / s + .5) * .5 * s; loft(P, H, e, 'G', f=f, rows=12, bay=.105, fh=.105, col=c, tint=t, slope=cut, roof='steel'); s2 = f(1)[0]; led([(px * s2, py * s2, H - cut(px * s2, py * s2) + .012) for px, py in P + P[:1]], .016, '9FF0FF', e)
    fins(A, [h * k / 9 for k in range(1, 8)], .02 * s, .03, 'white2', e, f=f, h=h); slab(off(A, .1 * s), 0, .16, 'white2', e, rough=.35); slab(turn(rrect(1.5 * s, 1.2 * s, .2 * s, 5), 0), 0, .1, 'walk', e); loft(turn(rrect(1.28 * s, .98 * s, .18, 5), 0), .3, e, 'G', bay=.1, fh=.15, tint='dark', col='white2', roof='white2'); edge(off(rrect(1.28 * s, .98 * s, .18, 5), .015), .3, e, 'FFD58A', .01)
    return e


def tower_twist(parent, x, y, h=4, w=.62, tw=70, tint='teal', c='white2', k=.8, n=16, kind='G', led_c='8CF5E6'):
    """a square tower that turns as it rises"""
    e = empty('Twist', (x, y, 0), parent); f = lambda t: (1 - (1 - k) * t, radians(tw) * t, 0, 0); P = rrect(w, w, .09, 3); loft(P, h, e, kind, f=f, rows=n, bay=.1, fh=.12, col=c, tint=tint, sm=50, roof='steel'); fins(P, [h * j / n for j in range(1, n)], .022, .026, c, e, f=f, h=h); Q = turn(P, radians(tw), 0, 0, k); edge(off(Q, .012), h + .012, e, led_c, .015); slab(rrect(w * 1.7, w * 1.7, .14, 4), 0, .09, 'walk', e); loft(rrect(w * 1.35, w * 1.35, .12, 4), .24, e, 'G', bay=.09, fh=.24, tint='dark', roof='white2'); return e


def tower_slab(parent, x, y, w=.9, d=.42, h=3, rot=0, tint='sky', c='white2', kind='B', fh=.13, bay=.12, r=.06, crown=True, led_c='FFE1A0'):
    """a calm plate house with bands of windows"""
    e = empty('Plateh', (x, y, 0), parent); e.rotation_euler = (0, 0, rot); P = rrect(w, d, r, 3); loft(P, h, e, kind, bay=bay, fh=fh, col=c, tint=tint, roof='concrete', loc=(0, 0, .16)); loft(rrect(w * 1.12, d * 1.25, r, 3), .16, e, 'G', bay=.1, fh=.16, tint='dark', col=c, roof=c); slab(off(P, .012), h + .16, h + .2, c, e)
    if crown: slab(rrect(w * .5, d * .55, r * .6, 3), h + .2, h + .34, 'concrete', e); edge(off(P, .014), h + .185, e, led_c, .009)
    return e


def tower_round(parent, x, y, r=.36, h=3.4, tint='ice', c='white2', n=11, waist=.0, led_c='9FF0FF'):
    """a round tower with floors like rings"""
    e = empty('Round', (x, y, 0), parent); f = lambda t: (1 - waist * sin(pi * t) + .0 * t, 0, 0, 0); P = ell(2 * r, 2 * r, 26); loft(P, h, e, 'G', f=f, rows=n if waist else 1, bay=.1, fh=h / n / 2, col=c, tint=tint, roof='steel'); fins(P, [h * k / n for k in range(1, n + 1)], .035, .04, c, e, f=f, h=h); edge(off(P, .04), h + .05, e, led_c, .013); slab(ell(3.1 * r, 3.1 * r, 26), 0, .07, 'walk', e); return e


def house(parent, x, y, w=.8, d=.5, h=1.2, rot=0, c='white2', c2='coral', tint='dark', kind='W', fh=.17, bay=.17, balc=True, shop=True):
    """a flat house of a new district: windows, a coloured stripe, balconies, shops below"""
    e = empty('House', (x, y, 0), parent); e.rotation_euler = (0, 0, rot); P = rrect(w, d, .03, 2); z = .18 if shop else 0; loft(P, h, e, kind, bay=bay, fh=fh, col=c, tint=tint, loc=(0, 0, z), roof='concrete')
    if shop: loft(off(P, .015), .18, e, 'G', bay=.12, fh=.18, col=c2, tint='dark', roof=c2)
    slab(off(P, .02), h + z, h + z + .05, c, e); slab(rrect(w * .3, d * .4, .02, 2), h + z + .05, h + z + .16, 'steel', e)
    if balc:
        nf = max(1, round(h / fh)); k = max(1, round(w / .42))
        for j in range(nf):
            for i in range(k):
                if (i + j) % 2: continue
                bx = -w / 2 + w * (i + .5) / k; box_v((bay * 1.15, .07, .065), (bx, -d / 2 - .035, z + j * fh + .05), e, c2, .006)
    if h > .9: box_v((.05, .012, h * .86), (w / 2 - .06, -d / 2 - .008, z + h * .47), e, c2, 0)
    return e


def far_city(parent, pts, rng, tints=('sky', 'dark', 'ice', 'teal'), hs=(1.6, 4.2), shades=('white2', 'concrete', 'E3E9F6', 'C9D4EA')):
    """the skyline behind: plain houses in one breath"""
    for x, y in pts:
        w, d, h = rng.uniform(.6, 1.1), rng.uniform(.5, .9), rng.uniform(*hs); r = rng.random(); P = rrect(w, d, .05 if r < .7 else .22, 2 if r < .7 else 4); loft(P, h, parent, rng.choice('GBBWV'), (x, y, 0), bay=.14, fh=.15, col=rng.choice(shades), tint=rng.choice(tints), roof='concrete', rot=rng.uniform(-.25, .25))
        if r > .5: loft(rrect(w * .6, d * .6, .05, 2), h * .22, parent, 'G', (x, y, h), bay=.14, fh=.15, tint='dark')


def tv_tower(parent, x, y, h=7.4):
    """the television tower: three slanting legs, a spindle, a restaurant, a needle"""
    e = empty('TV', (x, y, 0), parent); k = h / 7.4; lathe_v([(.2 * k, 0), (.11 * k, 1.9 * k), (.095 * k, 3.4 * k), (.07 * k, 4.4 * k)], e, 'white2', 16, m='gloss', rough=.3)
    for q in range(3): a = pi / 2 + q * 2 * pi / 3; tube_v([(.98 * k * cos(a), .98 * k * sin(a), 0), (.5 * k * cos(a), .5 * k * sin(a), 1.35 * k), (.1 * k * cos(a), .1 * k * sin(a), 2.6 * k)], [.085 * k, .07 * k, .05 * k], e, 'steel', 6)
    lathe_v([(.09 * k, 2.35 * k), (.27 * k, 2.5 * k), (.3 * k, 2.62 * k), (.27 * k, 2.72 * k), (.1 * k, 2.86 * k)], e, 'azure', 20, m='gloss', rough=.2); edge(ell(.62 * k, .62 * k, 20), 2.62 * k, e, '9FF0FF', .012 * k); lathe_v([(.08 * k, 3.9 * k), (.15 * k, 4 * k), (.15 * k, 4.12 * k), (.07 * k, 4.25 * k)], e, 'white2', 16, m='gloss'); z = 4.4 * k
    for i in range(6): z1 = z + .5 * k; tube_v([(0, 0, z), (0, 0, z1)], [(.062 - .009 * i) * k, (.055 - .009 * i) * k], e, 'coral' if i % 2 == 0 else 'white2', 8); z = z1
    ball_v(.03 * k, (0, 0, z), e, 'coral', m='gloss'); return e


def arena(parent, x, y, r=1.25, rot=0):
    """the ice arena: a tilted ring like the wing of the Humo bird"""
    e = empty('Arena', (x, y, 0), parent); e.rotation_euler = (0, 0, rot); n = 44; top = lambda a: .5 + .2 * cos(a - .6) + .06 * cos(2 * a); W = [(r * cos(a), r * .82 * sin(a)) for a in [2 * pi * k / n for k in range(n)]]; loft([(q * .9, w * .9) for q, w in W], .5, e, 'G', bay=.12, fh=.25, tint='dark', roof='white2')
    V, F = [], []
    for i, (px, py) in enumerate(W):
        a = 2 * pi * i / n; z = top(a) * r
        for q, zz in ((.93, .2 * z), (1.03, .55 * z), (1.0, .9 * z), (.86, z), (.6, z * .96), (.0, .72 * r)): V.append((px * q, py * q, zz))
    m = 6; F = [(i * m + j, ((i + 1) % n) * m + j, ((i + 1) % n) * m + j + 1, i * m + j + 1) for i in range(n) for j in range(m - 1)]; o = mesh_v('Shell', V, F, 'white2', e, m='gloss', rough=.25, sm=60); a_ = o.data.color_attributes['Col']
    for i in range(len(V)): a_.data[i].color = lin('white2' if i % m > 1 else 'DDE8FB')
    for s, c in ((1.02, '53D9FF'), (.86, '8CF0FF')): led([(px * s, py * s, top(2 * pi * i / n) * r * (.62 if s > 1 else 1.0) + .015) for i, (px, py) in enumerate(W + W[:1])], .018, c, e)
    [tube_v([(px * .93, py * .93, .02), (px * 1.03, py * 1.03, .55 * top(2 * pi * (i * 2) / n) * r)], .016, e, 'white2', 4) for i, (px, py) in enumerate(W[::2])]; slab([(q * 1.18, w * 1.2) for q, w in W], 0, .05, 'walk', e); return e


def new_dome(parent, x, y, s=1.0, rot=0):
    """a new building with a turquoise dome and four portals"""
    e = empty('Dome', (x, y, 0), parent); e.rotation_euler = (0, 0, rot); e.scale = (s,) * 3; loft(rrect(1.7, 1.7, .05, 2), .62, e, 'V', bay=.13, fh=.31, col='warm', tint='gold', roof='white2'); slab(rrect(1.76, 1.76, .05, 2), .62, .67, 'white2', e)
    for q in range(4):
        p = empty('Prt', (0, 0, 0), e); p.rotation_euler = (0, 0, q * pi / 2); P = [(-.36, 0), (.36, 0), (.36, .98), (-.36, .98)]; box_v((.72, .16, .98), (0, -.86, .49), p, 'white2', .012); arch = [(-.2, 0), (.2, 0)] + [(.2 * t, .5 + arch_y(t, .28)) for t in [1 - k / 5 for k in range(11)]]; mesh_v('Ar', [(ax, -.944, az) for ax, az in arch], [tuple(range(len(arch)))], '1E8FA3', p, m='gloss', rough=.2); led([(ax * 1.1, -.95, az + (.02 if az > .1 else 0)) for ax, az in arch[1:] + arch[:1]], .011, 'FFD98A', p)
    lathe_v([(.5, .66), (.5, .95), (.54, .97), (.54, 1.02), (0, 1.02)], e, 'white2', 28); P = [(a_ * .5, 1.02 + b * .5) for a_, b in spline(DOME, 3)]; lathe('Dm', P, V_('gloss', .2), 56, (20, .07), parent=e, smooth=60); paint(bpy.context.scene.collection.objects[-1], '17A5AE', '3FD0C9'); tube_v([(0, 0, 1.74), (0, 0, 2.0)], [.016, .006], e, 'sun', 6); edge(ell(1.02, 1.02, 28), .97, e, 'FFD98A', .01); return e


# ------------------------------------------------------------------ ground
def ribbon(pts, w, z, c, parent, m='paint', closed=False, name='Rib_', k=6, o=0.0):
    """a flat strip along a smooth line"""
    L = spline(pts, k) if len(pts) > 2 else [Vector(pts[0]).lerp(Vector(pts[1]), t / 8) for t in range(9)]; V, F = [], []
    for i, p in enumerate(L):
        a, b = Vector(L[max(0, i - 1)]), Vector(L[min(len(L) - 1, i + 1)]); d = (b - a).normalized(); n = Vector((-d.y, d.x)); V += [(p[0] + n.x * (o - w / 2), p[1] + n.y * (o - w / 2), z), (p[0] + n.x * (o + w / 2), p[1] + n.y * (o + w / 2), z)]
    F = [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(len(L) - 1)]; return mesh_v(name, V, F, c, parent, m=m, sm=0)


def dashes(pts, step, ln, w, z, c, parent, off_=0.0):
    L = [Vector(p) for p in (spline(pts, 10) if len(pts) > 2 else [Vector(pts[0]).lerp(Vector(pts[1]), t / 60) for t in range(61)])]; D = [0]
    for a, b in zip(L, L[1:]): D.append(D[-1] + (b - a).length)
    def at(s):
        i = max(0, min(len(L) - 2, next((j for j in range(len(D) - 1) if D[j + 1] >= s), len(L) - 2))); t = (s - D[i]) / ((D[i + 1] - D[i]) or 1); d = (L[i + 1] - L[i]).normalized(); n = Vector((-d.y, d.x)); return L[i].lerp(L[i + 1], t) + n * off_, n
    V, F = [], []; s = step / 2
    while s + ln < D[-1]:
        b = len(V)
        for q in (0, .5, 1): p, n = at(s + ln * q); V += [(p.x - n.x * w / 2, p.y - n.y * w / 2, z), (p.x + n.x * w / 2, p.y + n.y * w / 2, z)]
        F += [(b, b + 2, b + 3, b + 1), (b + 2, b + 4, b + 5, b + 3)]; s += step
    return mesh_v('Dash', V, F, c, parent, sm=0) if V else None


def road(pts, w, parent, z=.012, walk=.16, line=True):
    """a street with pavements and white dashes"""
    e = empty('GroundRoad', (0, 0, 0), parent)
    if walk: [ribbon(pts, walk, z + .012, 'walk', e, o=s * (w + walk) / 2) for s in (-1, 1)]
    ribbon(pts, w, z, 'asphalt', e)
    if line: dashes(pts, .3, .15, .018, z + .004, 'white2', e); [dashes(pts, .26, .26, .012, z + .004, 'B9C6E6', e, s * (w / 2 - .04)) for s in (-1, 1)]
    return e


def crossing(x, y, rot, parent, w=.5, n=6, l=.26, z=.02):
    e = empty('GroundZ', (x, y, z), parent); e.rotation_euler = (0, 0, rot); [mesh_v('Zb', [(-w / 2 + w * (i + .2) / n, -l / 2, 0), (-w / 2 + w * (i + .75) / n, -l / 2, 0), (-w / 2 + w * (i + .75) / n, l / 2, 0), (-w / 2 + w * (i + .2) / n, l / 2, 0)], [(0, 1, 2, 3)], 'white2', e) for i in range(n)]; return e


def lawn(P, parent, z=.035, c='lawn', c2='lawn2', curb=True):
    """a green bed with a light border"""
    e = empty('GroundLawn', (0, 0, 0), parent)
    if curb: slab(off(P, .035), .0, z * .8, 'white2', e)
    slab(P, 0, z, c, e, ch=.01, c2=c2, m='grass', rough=.85); return e


# ------------------------------------------------------------------ green things, simple and round
def blob(r, loc, parent, c, c2, rng, sq=.9, sub=2, bump=.09):
    o = ball('C', r, V_('foliage', .7), loc, (1, 1, sq), parent, sub, (rng.uniform(0, 3), rng.uniform(0, 3), rng.uniform(0, 3)))
    for v in o.data.vertices: v.co *= 1 + bump * (rng.random() - .5) * 2
    return paint(o, c, c2)


def tree(x, y, s=1.0, kind='ball', parent=None, seed=0, z=0.0, cs=None):
    """kind: ball, tall, young, pine"""
    rng = random.Random(seed * 17 + 3); e = empty('Tree', (x, y, z), parent); e.scale = (s,) * 3; e.rotation_euler = (0, 0, rng.uniform(0, 6)); A, B = cs or rng.choice((('2F8F5B', '8FD46A'), ('3A9A55', 'A4DD74'), ('2A8264', '6FCB7A')))
    if kind == 'tall': tube_v([(0, 0, 0), (0, 0, .3)], [.03, .022], e, 'wood3', 5); o = blob(.17, (0, 0, .78), e, A, B, rng, 1, 2, .05); [setattr(v, 'co', Vector((v.co.x, v.co.y, v.co.z * 1))) for v in o.data.vertices]; o.scale = (1, 1, 3.1); o.rotation_euler = (0, 0, 0)
    elif kind == 'pine': tube_v([(0, 0, 0), (0, 0, .2)], .03, e, 'wood3', 5); [lathe_v([(.24 - .06 * k, .14 + .24 * k), (.0, .52 + .22 * k)], e, A, 9, c2=B, m='foliage') for k in range(3)]
    elif kind == 'young': tube_v([(0, 0, 0), (0, 0, .42)], [.016, .012], e, 'wood3', 5); blob(.16, (0, 0, .52), e, A, B, rng, 1.05)
    else:
        tube_v([(0, 0, 0), (.02, .01, .22), (0, 0, .5)], [.05, .036, .024], e, 'wood3', 6); blob(.3, (0, 0, .72), e, A, B, rng); blob(.2, (.2, .05, .6), e, A, B, rng); blob(.19, (-.18, .08, .62), e, A, B, rng); blob(.17, (.02, -.2, .58), e, A, B, rng)
    return e


def shrubs(P, n, parent, seed=1, r=(.06, .12), cs=('2F8F5B', '8FD46A'), z=.03):
    """bushes along a line"""
    rng = random.Random(seed); e = empty('Shr', (0, 0, 0), parent); a, b = Vector(P[0]), Vector(P[-1])
    for i in range(n): p = a.lerp(b, (i + .5) / n); q = rng.uniform(*r); blob(q, (p.x + rng.uniform(-.02, .02), p.y + rng.uniform(-.02, .02), z + q * .55), e, *cs, rng, .85, 1)
    return e


def flowers(P, parent, n=60, seed=2, cs=('coral', 'sun', 'white2', 'FF9FB4'), z=.036):
    """small round flowers inside an outline"""
    rng = random.Random(seed); xs, ys = [p[0] for p in P], [p[1] for p in P]; e = empty('Flw', (0, 0, 0), parent); k = 0; V, F, C = [], [], []
    def ins(x, y):
        c = False
        for i in range(len(P)):
            (x1, y1), (x2, y2) = P[i], P[i - 1]
            if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1: c = not c
        return c
    while k < n:
        x, y = rng.uniform(min(xs), max(xs)), rng.uniform(min(ys), max(ys))
        if not ins(x, y): continue
        k += 1; r = rng.uniform(.018, .032); b = len(V); V += [(x + r * cos(a), y + r * sin(a), z + .03) for a in [2 * pi * q / 6 for q in range(6)]] + [(x, y, z + .045), (x, y, z)]; F += [(b + q, b + (q + 1) % 6, b + 6) for q in range(6)] + [(b + (q + 1) % 6, b + q, b + 7) for q in range(6)]; C += [rng.choice(cs)] * 6 + ['sun', 'lawnd']
    o = mesh_v('Flw', V, F, 'coral', e, m='foliage', sm=0); a = o.data.color_attributes['Col']
    for d, c in zip(a.data, C): d.color = lin(c)
    return e


# ------------------------------------------------------------------ street things
def lamp2(x, y, parent, h=.62, rot=0, z=0.0, arms=1):
    """a slender lamp with a bar of light"""
    e = empty('LampPost', (x, y, z), parent); e.rotation_euler = (0, 0, rot); tube_v([(0, 0, 0), (0, 0, h)], [.016, .009], e, 'graph', 6)
    for s in ((1,) if arms == 1 else (1, -1)): tube_v([(0, 0, h - .01), (s * .07, 0, h + .02), (s * .2, 0, h + .025)], .007, e, 'graph', 4); box('LpG', (.12, .03, .012), mat('glow', .3, emit=1.0, col='FFD98A'), (s * .16, 0, h + .012), .0, e)
    return e


def bench(x, y, rot, parent, z=0.0): e = empty('Bench', (x, y, z), parent); e.rotation_euler = (0, 0, rot); box_v((.34, .1, .02), (0, 0, .09), e, 'wood3', .004); box_v((.34, .015, .07), (0, .05, .15), e, 'wood3', .004); [box_v((.02, .1, .08), (s * .13, 0, .04), e, 'graph', .003) for s in (-1, 1)]; return e


def car(c='azure', parent=None, loc=(0, 0, 0), rot=0, s=1.0, name='Car', kind='car'):
    """an electric car .46 long that looks to +X"""
    e = empty(name, loc, parent); e.rotation_euler = (0, 0, rot); e.scale = (s,) * 3; long = .72 if kind == 'bus' else .46; w = .2; V, F = [], []
    if kind == 'bus':
        box_v((long, w, .2), (0, 0, .135), e, c, .03, m='gloss', rough=.25); box_v((long * .9, w + .006, .085), (0, 0, .165), e, 'ink', .012, m='gloss', rough=.1); box_v((.012, w * .84, .12), (long / 2, 0, .16), e, 'ink', .004, m='gloss', rough=.1); box_v((long * .6, w * .7, .02), (0, 0, .245), e, 'white2', .006)
    else:
        st = [(-.23, .05, .1, .8), (-.215, .045, .125, .93), (-.12, .04, .135, 1), (.1, .04, .128, 1), (.19, .042, .112, .94), (.23, .05, .088, .78)]; k = 8
        for x, z0, z1, q in st: V += [(x, y * w / 2 * q, z) for y, z in ((-1, z0 + .02), (-.86, z0), (.86, z0), (1, z0 + .02), (1, z1 - .02), (.86, z1), (-.86, z1), (-1, z1 - .02))]
        F = [(i * k + (j + 1) % k, i * k + j, (i + 1) * k + j, (i + 1) * k + (j + 1) % k) for i in range(len(st) - 1) for j in range(k)] + [tuple(range(k)), tuple(range((len(st) - 1) * k, len(st) * k))[::-1]]; mesh_v('Body', V, F, c, e, m='gloss', rough=.22, sm=40)
        C = [(-.17, .13, .84), (-.09, .185, .7), (.03, .185, .7), (.115, .128, .84)]; V = [(x, s_ * w / 2 * q, z) for x, z, q in C for s_ in (-1, 1)] + [(x, s_ * w / 2 * .84, .12) for x in (-.17, .115) for s_ in (-1, 1)]; F = [(0, 1, 3, 2), (2, 3, 5, 4), (4, 5, 7, 6), (0, 2, 4, 6, 10, 8), (1, 9, 11, 7, 5, 3)]; mesh_v('CarTop', V, [f[::-1] for f in F[:3]] + [F[3], F[4]], 'ink', e, m='gloss', rough=.08, sm=30)
        box_v((.1, w * .6, .006), (-.03, 0, .187), e, c, .002, m='gloss')
    for sx in (-1, 1):
        for sy in (-1, 1): o = paint(tube('Wh', [(sx * long * .32, sy * (w / 2 - .022), .042), (sx * long * .32, sy * (w / 2 + .004), .042)], .042, V_('paint', .7), 10, e), 'tyre')
    for sy in (-1, 1): box_v((.008, .045, .014), (long / 2 - .008, sy * w * .33, .095 if kind == 'car' else .09), e, 'F6FBFF', 0, m='led'); box_v((.008, .05, .012), (-long / 2 + .008, sy * w * .33, .105), e, 'FF3B3B', 0, m='led')
    return e


def scooter(x, y, rot, parent, c='lime', z=0.0): e = empty('Scoot', (x, y, z), parent); e.rotation_euler = (0, 0, rot); box_v((.2, .045, .012), (0, 0, .035), e, c, .004); tube_v([(.09, 0, .03), (.07, 0, .24)], .008, e, 'graph', 5); tube_v([(.07, -.05, .24), (.07, .05, .24)], .007, e, 'graph', 5); [paint(tube('Wh', [(q, -.01, .024), (q, .01, .024)], .024, V_('paint', .7), 9, e), 'tyre') for q in (-.1, .1)]; return e


def wagon(parent, name='Wagon', loc=(0, 0, 0), nose=False, c='white2', c2='azure', L=1.5, w=.3, h=.36):
    """a carriage of the high-speed train that looks to +X; nose: the first one"""
    e = empty(name, loc, parent); st = []; nn = 12
    for i in range(nn + 1):
        x = -L / 2 + L * i / nn
        if nose: t = max(0, (x - L * .06) / (L * .44)); hh = h * (1 - .82 * t ** 1.9); ww = w * (1 - .62 * t ** 2.4); z0 = .07 - .02 * t
        else: hh, ww, z0 = h, w, .07
        st.append((x, ww, hh, z0))
    k = 12; V = []; prof = [(-1, .12), (-1, .62), (-.93, .84), (-.62, .98), (0, 1), (.62, .98), (.93, .84), (1, .62), (1, .12), (.8, 0), (0, 0), (-.8, 0)]
    for x, ww, hh, z0 in st: V += [(x, y * ww / 2, z0 + z * hh) for y, z in prof]
    F = [(i * k + (j + 1) % k, i * k + j, (i + 1) * k + j, (i + 1) * k + (j + 1) % k)[::-1] for i in range(nn) for j in range(k)] + [tuple(range(k))[::-1], tuple(range(nn * k, nn * k + k))]; o = mesh_v('WBody', V, F, c, e, m='gloss', rough=.2, sm=50); a = o.data.color_attributes['Col']
    for i in range(len(V)):
        if i % k in (0, 8, 9, 10, 11): a.data[i].color = lin(c2)
    wx0, wx1 = -L * .46, L * (.12 if nose else .46)
    for s in (-1, 1): mesh_v('WWin', [(wx0, s * (w / 2 + .003), .07 + h * .42), (wx1, s * (w / 2 + .003), .07 + h * .42), (wx1, s * (w / 2 + .003 - .004), .07 + h * .68), (wx0, s * (w / 2 + .003 - .004), .07 + h * .68)], [(0, 1, 2, 3) if s < 0 else (3, 2, 1, 0)], 'ink', e, m='trainwin', rough=.08); led([(wx0, s * (w / 2 + .004), .07 + h * .34), (wx1, s * (w / 2 + .004), .07 + h * .34)], .005, 'FFC42E', e, 4)
    if nose:
        q = lambda x: next((s0[1] + (s1[1] - s0[1]) * (x - s0[0]) / (s1[0] - s0[0]), s0[2] + (s1[2] - s0[2]) * (x - s0[0]) / (s1[0] - s0[0]), s0[3]) for s0, s1 in zip(st, st[1:]) if s0[0] <= x <= s1[0] + 1e-6); G_ = []
        for x in (L * .2, L * .26, L * .32, L * .37): ww, hh, z0 = q(x); G_ += [(x, y * ww / 2 * 1.01, z0 + z * hh * 1.012) for y, z in ((-.93, .84), (-.62, .98), (0, 1), (.62, .98), (.93, .84))]
        mesh_v('WGlass', G_, [(i * 5 + j, (i + 1) * 5 + j, (i + 1) * 5 + j + 1, i * 5 + j + 1) for i in range(3) for j in range(4)], 'ink', e, m='gloss', rough=.06, sm=60); [box_v((.02, .05, .02), (L * .485, s * .035, .125), e, 'F6FBFF', .004, m='led') for s in (-1, 1)]
    for x in (-L * .32, L * (.18 if nose else .32)):
        for s in (-1, 1): [paint(tube('Wh', [(x + d, s * .07, .045), (x + d, s * .1, .045)], .045, V_('paint', .7), 10, e), 'graph') for d in (-.07, .07)]
        box_v((.24, .16, .04), (x, 0, .06), e, 'graph', .005)
    return e


def rails(pts, parent, z=.0, gauge=.17, bed=True):
    """a track on a bed of concrete"""
    e = empty('GroundRail', (0, 0, 0), parent)
    if bed: ribbon(pts, .46, z + .012, 'concrete', e, k=8); dashes(pts, .11, .035, .3, z + .018, 'steel', e)
    L = spline(pts, 8) if len(pts) > 2 else [Vector(pts[0]).lerp(Vector(pts[1]), t / 10) for t in range(11)]
    for s in (-1, 1):
        Q = []
        for i, p in enumerate(L): a, b = Vector(L[max(0, i - 1)][:2]), Vector(L[min(len(L) - 1, i + 1)][:2]); d = (b - a).normalized(); Q.append((p[0] - d.y * s * gauge / 2, p[1] + d.x * s * gauge / 2, z + .032))
        tube_v(Q, .011, e, 'rail', 4)
    return e


def panel(parent, x, y, tilt=28, w=.62, d=.36, h=.2, rot=0, name='Panel', z=0.0):
    """a solar panel on a leg: a glass sheet with a grid of cells"""
    e = empty(name, (x, y, z), parent); e.rotation_euler = (0, 0, rot); t = empty('PTop', (0, 0, h), e); t.rotation_euler = (radians(tilt), 0, 0); tube_v([(0, 0, 0), (0, 0, h)], .014, e, 'steel', 6); box_v((w, d, .014), (0, 0, 0), t, 'white2', .003); P = [(-w / 2 + .012, -d / 2 + .012), (w / 2 - .012, -d / 2 + .012), (w / 2 - .012, d / 2 - .012), (-w / 2 + .012, d / 2 - .012)]; me = bpy.data.meshes.new('PGl'); me.from_pydata([(a, b, .009) for a, b in P], [], [(0, 1, 2, 3)]); u = me.uv_layers.new(name='UV'); [setattr(u.data[i], 'uv', q) for i, q in enumerate(((0, 0), (6, 0), (6, 3), (0, 3)))]; o = bpy.data.objects.new('PGl', me); me.materials.append(fac('G')); link(o, t); cols(o, 'C9DAF5', TINT['dark']); return e


def turbine(parent, x, y, R=1.0, H=2.0, name='Turb', c='white2', z=0.0, rot=0):
    """a wind turbine; the rotor is a separate thing called name + 'R' and looks to -Y"""
    e = empty(name, (x, y, z), parent); e.rotation_euler = (0, 0, rot); lathe_v([(.075 * R ** .6, 0), (.036 * R ** .6, H)], e, c, 14, m='gloss', rough=.35); box_v((.1 * R ** .6, .26 * R ** .6, .1 * R ** .6), (0, .03, H + .03), e, c, .03, m='gloss', rough=.35); rt = empty(name + 'R', (0, -.12 * R ** .6, H + .03), e); lathe_v([(0, -.09), (.03, -.07), (.05, -.02), (.05, .04), (0, .05)], rt, c, 14, m='gloss').rotation_euler = (pi / 2, 0, 0)
    for q in range(3):
        b = empty('Bl', (0, 0, 0), rt); b.rotation_euler = (0, q * 2 * pi / 3, 0); S = [(.03, .035, .03), (.16, .085, .02), (.45, .062, .013), (.8, .036, .008), (1, .012, .004)]; V = []
        for z_, cw, th in S: V += [(-cw * .3 * R ** .5, 0, z_ * R), (cw * .2 * R ** .5, -th * R ** .5, z_ * R), (cw * .7 * R ** .5, 0, z_ * R), (cw * .2 * R ** .5, th * R ** .5, z_ * R)]
        o = mesh_v('Blade', V, [(i * 4 + j, i * 4 + (j + 1) % 4, (i + 1) * 4 + (j + 1) % 4, (i + 1) * 4 + j) for i in range(4) for j in range(4)] + [(16, 17, 18, 19)], c, b, m='gloss', rough=.3, sm=50); a = o.data.color_attributes['Col']; [setattr(a.data[i], 'color', lin('coral')) for i in range(16, 20)]
    return e


def crane(parent, x, y, h=3.0, arm=1.7, rot=0, c='sun', name='Crane'):
    """a tower crane: the arm is a separate thing called name + 'A'"""
    e = empty(name, (x, y, 0), parent); w = .055
    for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1)): tube_v([(sx * w, sy * w, 0), (sx * w, sy * w, h)], .009, e, c, 4)
    n = round(h / .13); [tube_v([((-1) ** k * w, -w, h * k / n), (-(-1) ** k * w, -w, h * (k + 1) / n)], .006, e, c, 3) for k in range(n)]; [tube_v([(w, (-1) ** k * w, h * k / n), (w, -(-1) ** k * w, h * (k + 1) / n)], .006, e, c, 3) for k in range(n)]; box_v((.34, .34, .07), (0, 0, .035), e, 'concrete', .01)
    a = empty(name + 'A', (0, 0, h), e); a.rotation_euler = (0, 0, rot); box_v((.16, .13, .15), (.0, -.09, .07), a, 'white2', .012); box_v((.14, .012, .09), (0, -.156, .08), a, 'ink', .002, m='gloss', rough=.1); tube_v([(0, 0, 0), (0, 0, .42)], .016, a, c, 5); L = [(-.62, 0, .13), (arm, 0, .13)]
    for sy in (-1, 1): tube_v([(-.62, sy * .035, .13), (arm, sy * .035, .13)], .008, a, c, 4)
    tube_v([(0, 0, .2), (arm * .96, 0, .19)], .008, a, c, 4); m = round(arm / .12); [tube_v([(arm * k / m, .035 * (-1) ** k, .13), (arm * (k + .5) / m, 0, .195), (arm * (k + 1) / m, -.035 * (-1) ** k, .13)], .005, a, c, 3) for k in range(m)]; [tube_v([(0, 0, .42), (q, 0, .16)], .005, a, 'graph', 3) for q in (-.55, arm * .55, arm * .9)]; box_v((.16, .12, .1), (-.54, 0, .09), a, 'concrete', .008); ball_v(.018, (0, 0, .43), a, 'coral', m='led'); return e


def drone(parent, name='Drone', s=1.0, c='white2', loc=(0, 0, 0)):
    e = empty(name, loc, parent); e.scale = (s,) * 3; box_v((.13, .1, .045), (0, 0, 0), e, c, .018, m='gloss', rough=.25); ball_v(.022, (0, -.05, -.02), e, 'ink', m='gloss', sub=2)
    for sx in (-1, 1):
        for sy in (-1, 1): tube_v([(sx * .04, sy * .03, .005), (sx * .13, sy * .1, .02)], .009, e, 'graph', 4); lathe_v([(.055, .03), (.057, .034), (0, .036)], e, 'CFE3FF', 12, (sx * .13, sy * .1, 0)); ball_v(.009, (sx * .13, sy * .1, .012), e, '8CF0FF' if sx > 0 else 'FF6B57', m='led', sub=1)
    return e


def viaduct(pts, parent, z=.62, step=1.15):
    """an elevated line of the metro"""
    e = empty('Via', (0, 0, 0), parent); L = spline(pts, 10) if len(pts) > 2 else [tuple(Vector(pts[0]).lerp(Vector(pts[1]), t / 30)) for t in range(31)]; V, F = [], []
    for i, p in enumerate(L): a, b = Vector(L[max(0, i - 1)][:2]), Vector(L[min(len(L) - 1, i + 1)][:2]); d = (b - a).normalized(); n = Vector((-d.y, d.x)); V += [(p[0] + n.x * q, p[1] + n.y * q, z + dz) for q, dz in ((-.2, .05), (-.2, -.03), (-.09, -.1), (.09, -.1), (.2, -.03), (.2, .05), (.17, .05), (.17, .0), (-.17, .0), (-.17, .05))]
    k = 10; F = [(i * k + j, (i + 1) * k + j, (i + 1) * k + (j + 1) % k, i * k + (j + 1) % k) for i in range(len(L) - 1) for j in range(k)]; mesh_v('Deck', V, [f[::-1] for f in F], 'white2', e, sm=30); D = 0; last = -9
    for i, p in enumerate(L):
        if i: D += math.dist(L[i - 1][:2], p[:2])
        if D - last >= step: last = D; lathe_v([(.075, 0), (.05, z * .55), (.055, z * .75), (.13, z - .1)], e, 'concrete', 10, (p[0], p[1], 0))
    [ribbon([(p[0], p[1]) for p in L[::3]], .02, z + .006, 'rail', e)]; return e


def jets(parent, x, y, n, r, h, z=0.0, c='CDF3FF'):
    """water of a fountain: thin arcs"""
    e = empty('Jets', (x, y, z), parent)
    for k in range(n): a = 2 * pi * k / n; paint(tube('Jt', [(r * cos(a) * (1 - t), r * sin(a) * (1 - t), h * 4 * t * (1 - t) * .5 + h * t * .5) for t in [q / 8 for q in range(9)]], [.014 * (1 - .06 * q) for q in range(9)], V_('jet', .2), 5, e), c)
    return e


def pool2(P, parent, z=.03, rim='white2', out=.07, name='GroundPool', base=0.0):
    """still water with a light border"""
    e = empty(name, (0, 0, 0), parent); O = off(P, out); n = len(P); z += base; V = [(x, y, base) for x, y in O] + [(x, y, z + .03) for x, y in O] + [(x, y, z + .03) for x, y in P] + [(x, y, z - .01) for x, y in P]; mesh_v('Rim', V, [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(3) for i in range(n)], rim, e); water(e, P, z, 'Pool'); return e


def plaza(parent, R=9.0, c='pave', r0=60.0, far='D9E3F2', hole=None):
    """the ground: a paved circle near the viewer, a plain disc to the horizon"""
    n = 64; e = empty('Ground', (0, 0, 0), parent); C = [(R * cos(a), R * sin(a)) for a in [2 * pi * k / n for k in range(n)]]
    mesh_v('Pave', [(x, y, 0) for x, y in C], [tuple(range(n))], c, e, m='pave', rough=.75, sm=0); D = [(r0 * cos(a), r0 * sin(a)) for a in [2 * pi * k / n for k in range(n)]]; o = mesh_v('Far', [(x, y, 0) for x, y in C] + [(x, y, -.01) for x, y in D], [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)], far, e, m='farland', rough=.95, sm=0); a = o.data.color_attributes['Col']
    for i in range(n): a.data[i].color = lin(c)
    return e


# ------------------------------------------------------------------ the land around
def mount(parent, y=30, h=4.6, w=110, seed=1, c='7C95D2', low='B9CBEC', snow='FFFFFF', at=.5, n=84, d=10, amp=.05, name='GroundMnt'):
    """a ridge on the horizon: cold with snow, or low hills of sand"""
    rng = random.Random(seed); ph = [rng.uniform(0, 9) for _ in range(5)]; f = lambda x: max(.12, .5 + .24 * sin(x * .13 + ph[0]) + .17 * sin(x * .37 + ph[1]) + .1 * sin(x * .83 + ph[2]) + .08 * sin(x * 1.7 + ph[3])); V, C, rows = [], [], 6; A, B, S = lin(low), lin(c), lin(snow)
    for j in range(rows + 1):
        t = j / rows
        for i in range(n + 1): x = -w / 2 + w * i / n; q = max(0, f(x) * t ** 1.1 + (rng.uniform(-amp, amp) if 0 < j < rows else 0)); V.append((x + rng.uniform(-.3, .3), y + d * t, q * h)); k = min(1, q / at); C.append(tuple(S) if q > at + rng.uniform(-.06, .06) else tuple(A[m] + (B[m] - A[m]) * k for m in range(4)))
    o = mesh_v(name, V, [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(rows) for i in range(n)], c, parent, m='farhill', rough=.95, sm=0); a = o.data.color_attributes['Col']
    for i, q in enumerate(C): a.data[i].color = q
    return o


def cells(P4, nx, ny, parent, loc=(0, 0, 0)):
    """the glass of a solar panel; UV counts its cells"""
    me = bpy.data.meshes.new('Cells'); me.from_pydata(P4, [], [(0, 1, 2, 3)]); u = me.uv_layers.new(name='UV'); [setattr(u.data[i], 'uv', q) for i, q in enumerate(((0, 0), (nx, 0), (nx, ny), (0, ny)))]; o = bpy.data.objects.new('Cells', me); o.location = loc; me.materials.append(V_('solar', .16)); link(o, parent); return cols(o, '16357F')


def panel_row(parent, name, x, y, n=8, z=.36, w=.52, d=.74, tilt=0):
    """a row of panels on one axle: it follows the sun. The axle is a separate thing"""
    L = n * (w + .03); e = empty(name, (x, y, z), parent); e.rotation_euler = (radians(tilt), 0, 0); tube_v([(-L / 2 - .06, 0, -.02), (L / 2 + .06, 0, -.02)], .018, e, 'steel', 6)
    for k in range(n): x0 = -L / 2 + k * (w + .03) + .015; box_v((w, d, .016), (x0 + w / 2, 0, .006), e, 'white2', 0); cells([(x0 + .012, -d / 2 + .012, .0165), (x0 + w - .012, -d / 2 + .012, .0165), (x0 + w - .012, d / 2 - .012, .0165), (x0 + .012, d / 2 - .012, .0165)], 4, 6, e)
    q = empty('Posts', (x, y, 0), parent); [tube_v([(px, 0, 0), (px, 0, z - .02)], .02, q, 'steel', 6) for px in [-L / 2 + L * (k + .5) / 4 for k in range(4)]]; return e


def pylon(parent, x, y, h=2.2, rot=0, c='steel'):
    """a mast of the power line"""
    e = empty('Pyl', (x, y, 0), parent); e.rotation_euler = (0, 0, rot); w = .17 * h / 2
    for sx in (-1, 1):
        for sy in (-1, 1): tube_v([(sx * w, sy * w, 0), (sx * w * .32, sy * w * .32, h * .66), (sx * .012, sy * .012, h)], .011, e, c, 4)
    for k in range(5): a, b = 1 - .68 * k / 5, 1 - .68 * (k + 1) / 5; z0, z1 = h * .66 * k / 5, h * .66 * (k + 1) / 5; [tube_v([(s * w * a, -w * a, z0), (-s * w * b, -w * b, z1)], .007, e, c, 3) for s in (-1, 1)]
    for z, l in ((h * .7, .42), (h * .84, .3)): tube_v([(-l * h / 2, 0, z), (l * h / 2, 0, z)], .012, e, c, 4); [tube_v([(s * l * h / 2, 0, z), (s * l * h / 2, 0, z - .07)], .012, e, '9FD8E8', 5) for s in (-1, 1)]
    return e


def wires(parent, P, h=2.2, sag=.16, l=(.42, .3), zs=(.7, .84)):
    for (x0, y0), (x1, y1) in zip(P, P[1:]):
        for z, q in zip(zs, l):
            for s in (-1, 1): d = Vector((x1 - x0, y1 - y0)).normalized(); nx, ny = -d.y, d.x; o = s * q * h / 2; tube_v([(x0 + (x1 - x0) * t + nx * o, y0 + (y1 - y0) * t + ny * o, h * z - .07 - sag * 4 * t * (1 - t)) for t in [k / 7 for k in range(8)]], .004, parent, 'graph', 3)


# ------------------------------------------------------------------ more houses
def arch_screen(parent, w, h, n, spring, rise, loc=(0, 0, 0), c='white2', aw=.74, th=.07, rot=0, led_c=None):
    """a wall of pointed arches in the modern manner: thin, clean, open"""
    e = empty('Scr', loc, parent); e.rotation_euler = (0, 0, rot); a = w / n; V, F = [], []
    for k in range(n):
        xm = -w / 2 + a * (k + .5); hw = a * aw / 2; L = [(-hw, 0)] + [(hw * q, spring + arch_y(q, rise)) for q in [-1 + 2 * i / 12 for i in range(13)]] + [(hw, 0)]; b = len(V); V += [(xm + px, 0, pz) for px, pz in L] + [(xm - a / 2, 0, 0)] + [(xm - a / 2 + a * i / 12, 0, h) for i in range(13)] + [(xm + a / 2, 0, 0)]; m = len(L); F += [(b + i, b + m + i, b + m + i + 1, b + i + 1)[::-1] for i in range(m - 1)]
        if led_c: led([(xm + px * 1.03, -.012, pz + (.012 if i else 0)) for i, (px, pz) in enumerate(L)], .01, led_c, e, 4)
    o = mesh_v('ScrM', V, F, c, e, sm=20); md = o.modifiers.new('s', 'SOLIDIFY'); md.thickness = th; md.offset = 0; return e


def hotel_arc(parent, x, y, R=2.4, w=.46, a=34, h=2.6, rot=0, tint='sky', c='white2', cut=.0, led_c='FFE1A0', kind='B', fh=.16):
    """a curved house whose hollow side looks at the viewer; cut makes one end lower, like a sail"""
    e = empty('Arc', (x, y, 0), parent); e.rotation_euler = (0, 0, rot); P = [(px, py - R) for px, py in crescent(R, w, 90 - a, 90 + a, 18)]; W = R * sin(radians(a)); sl = (lambda px, py: cut * h * max(0, .5 - .5 * px / W) ** 1.5) if cut else None; loft(P, h, e, kind, bay=.14, fh=fh, col=c, tint=tint, slope=sl, roof='white2'); z = lambda px: h - (sl(px, 0) if sl else 0)
    led([(px, py, z(px) + .015) for px, py in P + P[:1]], .015, led_c, e); loft([(px * 1.02, py) for px, py in [(q, r_ - R) for q, r_ in crescent(R - .05, w + .26, 90 - a, 90 + a, 18)]], .2, e, 'G', bay=.12, fh=.2, tint='dark', col='white2', roof='white2'); return e


def terraces(parent, x, y, w=2.2, d=.9, n=6, fh=.24, rot=0, c='white2', tint='teal', step=.13, seed=1):
    """a house that steps back floor by floor; gardens on every step"""
    e = empty('Terr', (x, y, 0), parent); e.rotation_euler = (0, 0, rot); rng = random.Random(seed)
    for k in range(n):
        q = w - 2 * step * k * 1.4; dd = d - step * k * .35; z = fh * k; cy = step * k * .35 / 2; P = [(px, py + cy) for px, py in rrect(q, dd, .12, 4)]; loft(P, fh - .05, e, 'G', (0, 0, z), bay=.15, fh=fh, col=c, tint=tint, roof=c); slab(off(P, .055), z + fh - .05, z + fh, c, e)
        if k < n - 1: [blob(rng.uniform(.045, .075), (s * (q / 2 - .08), cy - dd / 2 + .12 + rng.uniform(0, dd * .6), z + fh + .03), e, '2F8F5B', '8FD46A', rng, .8, 1) for s in (-1, 1) for _ in range(2)]
        if k % 2: edge(off(P, .06), z + fh - .02, e, 'FFE1A0', .008)
    return e


def lens_hall(parent, x, y, w=3.0, d=1.5, h=.62, rot=0, c='white2', tint='ice', lift=.34, led_c='9FF0FF'):
    """a hall under one curved roof, like a wing"""
    e = empty('Hall', (x, y, 0), parent); e.rotation_euler = (0, 0, rot); P = lens(w * .92, d * .86, 10); loft(P, h, e, 'G', bay=.13, fh=.31, col='white2', tint=tint, roof='white2'); n = 20; V, F = [], []
    for i in range(n + 1):
        t = -1 + 2 * i / n; b = d / 2 * 1.16 * (1 - t * t) ** .8 + .02; z = h + lift * (1 - t * t) + .02
        for q in range(7): s = -1 + q / 3; V.append((w / 2 * 1.08 * t, b * s, z - .3 * lift * s * s))
    F = [(i * 7 + q, (i + 1) * 7 + q, (i + 1) * 7 + q + 1, i * 7 + q + 1) for i in range(n) for q in range(6)]; o = mesh_v('Wng', V, F, c, e, m='gloss', rough=.25, sm=60); md = o.modifiers.new('s', 'SOLIDIFY'); md.thickness = .045; led([(V[i * 7][0], V[i * 7][1] - .01, V[i * 7][2] - .02) for i in range(n + 1)], .013, led_c, e); slab(off(P, .2), 0, .05, 'walk', e); return e


def book_hall(parent, x, y, s=1.0, rot=0):
    """an airport like an open book"""
    e = empty('Book', (x, y, 0), parent); e.scale = (s,) * 3; e.rotation_euler = (0, 0, rot); loft(rrect(3.3, .95, .05, 2), .36, e, 'G', bay=.15, fh=.18, col='white2', tint='sky', roof='white2'); m = 12; f = lambda t: .4 + .42 * sin(pi * t ** .62 * .66) - .05 * t
    for q in range(3):
        for sd in (-1, 1):
            V = [(sd * (.03 + 1.98 * t * (1 - .03 * q)), y0, f(t) + .075 * q * (.35 + .65 * min(1, 3 * t))) for t in [i / m for i in range(m + 1)] for y0 in (-.74 + .05 * q, .74 - .05 * q)]; o = mesh_v('Pg', V, [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(m)], 'white2' if q != 1 else 'BFD6FF', e, m='gloss', rough=.3, sm=60); md = o.modifiers.new('s', 'SOLIDIFY'); md.thickness = .03; md.offset = 0
            if q == 2: led([(px, -.7, pz + .02) for px, py, pz in V[::2]], .011, 'FFD98A', e, 4)
    slab(rrect(4.4, 2.1, .1, 3), 0, .04, 'walk', e); lathe_v([(.1, 0), (.075, 1.1), (.17, 1.18), (.21, 1.34), (.12, 1.4), (.02, 1.62)], e, 'white2', 16, (2.5, .2, 0), m='gloss'); lathe_v([(.178, 1.2), (.214, 1.33)], e, 'ink', 16, (2.5, .2, 0), m='gloss', rough=.1); return e


def wave_hall(parent, x, y, w=3.4, d=1.1, h=.5, n=4, rot=0, c='white2', c2='E9C29A', tint='gold'):
    """a hall with a roof of waves on thin columns"""
    e = empty('Wave', (x, y, 0), parent); e.rotation_euler = (0, 0, rot); loft(rrect(w * .92, d * .8, .05, 2), h, e, 'G', bay=.14, fh=h / 2, col=c2, tint=tint, roof='white2'); m = n * 10; V = [(w / 2 * (-1 + 2 * i / m), y0, h + .1 + .13 * abs(sin(pi * n * i / m)) ** .8) for i in range(m + 1) for y0 in (-d / 2 - .1, d / 2 + .1)]; o = mesh_v('Wv', V, [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(m)], c, e, m='gloss', rough=.3, sm=60); md = o.modifiers.new('s', 'SOLIDIFY'); md.thickness = .035; led([(a, b + .005, z + .012) for a, b, z in V[::2]], .011, 'FFD08A', e, 4)
    [tube_v([(w / 2 * (-1 + 2 * k / n), -d / 2 - .05, 0), (w / 2 * (-1 + 2 * k / n), -d / 2 - .05, h + .1)], [.02, .034], e, c, 7) for k in range(n + 1)]; slab(rrect(w * 1.1, d * 1.6, .08, 3), 0, .035, 'walk', e); return e


def frame_house(parent, x, y, w=.9, d=.6, n=9, fh=.2, rot=0, done=4, c='concrete', c2='coral', name='Frame'):
    """a house that is being built: floors on columns, the lower ones already have walls"""
    e = empty(name, (x, y, 0), parent); e.rotation_euler = (0, 0, rot); P = rrect(w, d, .02, 1)
    if done: loft(P, fh * done, e, 'W', bay=.18, fh=fh, col='white2', tint='sky', roof=c)
    for k in range(done, n + 1): slab(off(P, .03), fh * k - .03, fh * k, c, e)
    for px in (-w * .42, -w * .14, w * .14, w * .42): [box_v((.045, .045, fh * (n - done)), (px, py, fh * (n + done) / 2), e, c, 0) for py in (-d * .42, d * .42)]
    box_v((.2, .2, fh * (n - done) + .15), (0, d * .1, fh * (n + done) / 2 + .07), e, 'C2CADB', .0); [box_v((w * .24, .012, fh * .8), (px, -d / 2 - .035, fh * (done + .5 + q)), e, c2, 0) for q, px in ((0, -w * .3), (1, w * .28), (0, w * .02))]; return e


def amphi(parent, x, y, r=1.3, n=5, a0=200, a1=340, c='white2', c2='azure', rot=0, step=.2, z=.1):
    """an open theatre: steps in a half circle"""
    e = empty('Amphi', (x, y, 0), parent); e.rotation_euler = (0, 0, rot)
    m = 20; A = [radians(a0 + (a1 - a0) * i / m) for i in range(m + 1)]; at = lambda q, a, h: (q * cos(a), q * sin(a), h)
    for k in range(n):
        q0, q1, z0, z1 = r + step * k, r + step * (k + 1), z * k, z * (k + 1); V, F, J = [], [], {}
        def ix(p):
            i = J.setdefault(tuple(round(c_, 5) for c_ in p), len(V))
            if i == len(V): V.append(p)
            return i
        def quad(*p): F.append(tuple(ix(q) for q in p))
        for a, b in zip(A, A[1:]):
            quad(at(q0, b, z0), at(q0, a, z0), at(q0, a, z1), at(q0, b, z1)); quad(at(q0, a, z1), at(q1, a, z1), at(q1, b, z1), at(q0, b, z1))
            if k == n - 1: quad(at(q1, a, 0), at(q1, b, 0), at(q1, b, z1), at(q1, a, z1))
        quad(at(q0, A[0], 0), at(q1, A[0], 0), at(q1, A[0], z1), at(q0, A[0], z1)); quad(at(q1, A[-1], 0), at(q0, A[-1], 0), at(q0, A[-1], z1), at(q1, A[-1], z1)); mesh_v('Step', V, F, c if k % 2 == 0 else 'E3EAF6', e, sm=40)
        if k: led([at(q0 - .004, a, z0 + .014) for a in A], .006, 'FFD98A', e, 3)
    slab(ell(1.5 * r, 1.5 * r, 24), 0, .05, 'walk', e); edge(ell(1.52 * r, 1.52 * r, 24), .05, e, '53D9FF', .01); return e


def bridge(parent, x, y0, y1, w=.42, h=.42, c='white2', led_c='FFD98A'):
    """a light arched bridge along y"""
    e = empty('Bridge', (x, 0, 0), parent); n = 14; z = lambda t: h * 4 * t * (1 - t); pts = [(y0 + (y1 - y0) * i / n, z(i / n)) for i in range(n + 1)]; V = [(sx * w / 2, y, q + dz) for y, q in pts for sx, dz in ((-1, 0), (-1, .06), (1, .06), (1, 0))]; mesh_v('Bd', V, [(i * 4 + j, (i + 1) * 4 + j, (i + 1) * 4 + (j + 1) % 4, i * 4 + (j + 1) % 4) for i in range(n) for j in range(4)], c, e, sm=30)
    for s in (-1, 1): tube_v([(s * w / 2, y, q + .24) for y, q in pts], .011, e, c, 5); [tube_v([(s * w / 2, y, q + .05), (s * w / 2, y, q + .24)], .007, e, c, 4) for y, q in pts[::1]]; led([(s * (w / 2 + .012), y, q + .03) for y, q in pts], .009, led_c, e, 4)
    return e


def trawler(parent, name='Ship', loc=(0, 0, 0), rot=0, s=1.0, c1='B4552F', c2='2F6BB8', seed=1, tilt=(0, 0)):
    """an old fishing ship: iron, rust, a wheelhouse"""
    e = empty(name, loc, parent); e.rotation_euler = (radians(tilt[0]), radians(tilt[1]), rot); e.scale = (s,) * 3; rng = random.Random(seed); st = spline([(-1.15, .26, .5, .1), (-1.0, .34, .46, .02), (-.35, .4, .42, 0), (.4, .37, .45, 0), (.9, .2, .57, .05), (1.25, .015, .7, .26)], 3); k = 9; V = [(x, -b * cos(pi * i / (k - 1)), top - (top - bot) * sin(pi * i / (k - 1)) ** .62) for x, b, top, bot in st for i in range(k)]
    o = mesh_v('Hull', V, [(i * k + j, i * k + j + 1, (i + 1) * k + j + 1, (i + 1) * k + j) for i in range(len(st) - 1) for j in range(k - 1)] + [tuple(range(k))[::-1]], c1, e, sm=50); a = o.data.color_attributes['Col']; A, B, C = lin(c1), lin(c2), lin('7A3520')
    for i, v in enumerate(V): t = (v[2] - .02) / .5; q = B if t > .55 else A; r = rng.random() * .55; a.data[i].color = tuple(q[m] * (1 - r) + C[m] * r for m in range(3)) + (1,)
    mesh_v('Deckm', [(x, sd * b * .96, top - .05) for x, b, top, bot in st for sd in (-1, 1)], [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(len(st) - 1)], 'A9764A', e, sm=0); [led([(x, sd * b, top + .005) for x, b, top, bot in st], .012, 'E9E1CF', e, 4).data.materials.__setitem__(0, V_('paint', .6)) for sd in (-1, 1)]
    box_v((.5, .42, .26), (-.62, 0, .52), e, 'E9E4D8', .02, c2='F6F3EA'); box_v((.34, .36, .2), (-.6, 0, .75), e, 'E9E4D8', .02); box_v((.35, .37, .075), (-.598, 0, .77), e, 'ink', .004, m='gloss', rough=.15); box_v((.42, .44, .025), (-.6, 0, .86), e, c1, .004); lathe_v([(.055, 0), (.05, .24), (.06, .25), (.045, .26)], e, 'C2452F', 10, (-.82, 0, .84)); tube_v([(.1, 0, .36), (.08, 0, 1.25)], [.022, .012], e, 'C9A06A', 6); tube_v([(.09, 0, .6), (.62, 0, .98)], .012, e, 'C9A06A', 5); [tube_v([(.08, 0, 1.24), p], .005, e, 'graph', 3) for p in ((1.2, 0, .68), (-.5, .15, .86), (-.5, -.15, .86), (.62, 0, .98))]; tube_v([(.42, -.12, .44), (.42, .12, .44)], .05, e, 'B4552F', 9); return e


def saxaul2(x, y, s, parent, seed=0, z=0.0):
    """a bush of the desert: crooked branches, pale green tufts"""
    rng = random.Random(seed * 7 + 5); e = empty('Sax', (x, y, z), parent); e.scale = (s,) * 3
    for k in range(5): a = 2 * pi * k / 5 + rng.uniform(-.4, .4); q = rng.uniform(.14, .26); h = rng.uniform(.3, .52); p = (q * cos(a), q * sin(a), h); tube_v([(0, 0, 0), (p[0] * .3, p[1] * .3, h * .45), p], [.024, .016, .008], e, '9A7A5C', 4); blob(rng.uniform(.09, .14), p, e, '5F9468', 'B4D48C', rng, .8, 1, .16); blob(rng.uniform(.06, .09), (p[0] * .7, p[1] * .7, h * .78), e, '6FA271', 'A9CC84', rng, .8, 1, .16)
    return e


def robot(parent, name, x, y, z=0.0, rot=0, c='sun', s=1.0):
    """an arm of the assembly line; name + 'A' turns around the vertical, the rest is fixed to it"""
    lathe_v([(.09 * s, 0), (.09 * s, .05 * s), (.06 * s, .07 * s)], parent, 'graph', 14, (x, y, z)); a = empty(name, (x, y, z + .07 * s), parent); a.rotation_euler = (0, 0, rot); e = empty('RbB', (0, 0, 0), a); e.scale = (s,) * 3; box_v((.11, .1, .1), (0, 0, .05), e, c, .015, m='gloss'); tube_v([(0, 0, .08), (.07, 0, .38)], [.038, .03], e, c, 9, m='gloss'); ball_v(.042, (.07, 0, .38), e, 'graph', sub=2); tube_v([(.07, 0, .38), (.34, 0, .43)], [.03, .02], e, c, 9, m='gloss'); ball_v(.026, (.34, 0, .43), e, 'graph', sub=2); tube_v([(.34, 0, .43), (.36, 0, .32)], .015, e, 'steel', 7); box_v((.07, .05, .02), (.36, 0, .31), e, 'graph', .004); ball_v(.012, (.36, 0, .295), e, '8CF0FF', m='led', sub=1); return a


def humo(parent, x, y, s=1.0, h=2.6):
    """the monument of independence: a slender column with portals around it and the Humo bird on top"""
    e = empty('Humo', (x, y, 0), parent); e.scale = (s,) * 3
    for k in range(4): slab(ell(2.0 - .3 * k, 2.0 - .3 * k, 32), .05 * k, .05 * (k + 1), 'white2' if k % 2 else 'DDE6F5', e)
    for k in range(8): a = 2 * pi * k / 8; p = empty('P', (.62 * cos(a), .62 * sin(a), .2), e); p.rotation_euler = (0, 0, a + pi / 2); arch_screen(p, .36, .62, 1, .34, .14, c='F3EADB', aw=.62, th=.06)
    lathe_v([(.2, .2), (.17, .3), (.11, .5), (.085, h * .6), (.075, h - .1), (.13, h - .03), (.15, h), (.05, h + .05)], e, 'white2', 20, m='gloss', rough=.25); [edge(ell(2 * r, 2 * r, 20), z, e, 'FFD25A', .012) for r, z in ((.12, .55), (.098, h * .4), (.09, h * .7))]; b = empty('Bird', (0, 0, h + .05), e)
    lathe_v([(0, 0), (.05, .03), (.075, .12), (.05, .22), (.03, .27), (.045, .32), (.03, .37), (0, .385)], b, 'E8B23A', 12, m='gloss', rough=.25); mesh_v('Bk', [(-.012, -.03, .335), (.012, -.03, .335), (0, -.085, .32), (0, -.03, .355)], [(0, 2, 1), (0, 3, 2), (1, 2, 3)], 'D9732A', b, m='gloss')
    for sd in (-1, 1):
        for q in range(7): a = radians(12 + 13 * q); l = .5 - .03 * abs(q - 2); r0 = .06; p = lambda r, o: (sd * (r * cos(a) - o * sin(a)), .02 * q / 7, .16 + r * sin(a) + o * cos(a)); mesh_v('Ft', [p(r0, -.018), p(l * .75, -.034), p(l, 0), p(l * .75, .03), p(r0, .018)], [(0, 1, 2, 3, 4)[::sd]], 'F2C24E' if q % 2 else 'E0A52F', b, m='gloss', rough=.25, sm=0).modifiers.new('s', 'SOLIDIFY').thickness = .014
    [mesh_v('Tl', [(o - .02, .02, .08), (o + .02, .02, .08), (o * 2.4 + .03, .05, -.24), (o * 2.4 - .03, .05, -.24)], [(0, 3, 2, 1)], 'E0A52F', b, m='gloss', sm=0).modifiers.new('s', 'SOLIDIFY').__setattr__('thickness', .012) for o in (-.05, 0, .05)]; return e


def wheel(parent, name, x, y, r=1.0, n=12, c='white2'):
    """a big wheel; the ring is a separate thing"""
    e = empty('WhB', (x, y, 0), parent); h = r + .25; [tube_v([(s * .42 * r, d, 0), (0, d * .4, h)], .03, e, c, 6) for s in (-1, 1) for d in (-.22, .22)]; w = empty(name, (x, y, h), parent)
    for d in (-.07, .07): paint(tube('Rg', [(r * cos(a), d, r * sin(a)) for a in [2 * pi * k / 36 for k in range(37)]], .017, V_('paint', .4), 4, w, False), c)
    led([(r * 1.03 * cos(a), -.08, r * 1.03 * sin(a)) for a in [2 * pi * k / 36 for k in range(37)]], .012, '9FF0FF', w, 4); [tube_v([(0, 0, 0), (r * cos(a), 0, r * sin(a))], .008, w, c, 3) for a in [2 * pi * k / n for k in range(n)]]; lathe_v([(0, -.12), (.07, -.1), (.07, .1), (0, .12)], w, 'azure', 12).rotation_euler = (pi / 2, 0, 0); return w


def yurt2(parent, x, y, s=1.0, c='white2', c2='coral'):
    """a white guest yurt of today: a glass front, a round window"""
    e = empty('Yurt', (x, y, 0), parent); e.scale = (s,) * 3; lathe_v([(.42, 0), (.43, .3), (.3, .47), (.12, .55), (.1, .58), (0, .59)], e, c, 24); lathe_v([(.436, .26), (.437, .3), (.41, .33)], e, c2, 24); mesh_v('YG', [(.445 * sin(a), -.445 * cos(a), z) for z in (.02, .25) for a in [-.5 + .2 * k for k in range(6)]], [(k, k + 1, k + 7, k + 6) for k in range(5)], 'ink', e, m='trainwin', sm=60); slab(ell(1.05, 1.05, 24), 0, .03, 'wood3', e); return e


def greenhouse(parent, x, y, w=1.4, d=.6, h=.34, rot=0):
    e = empty('Green', (x, y, 0), parent); e.rotation_euler = (0, 0, rot); n = 8; V = [(px, d / 2 * cos(a), h * sin(a)) for px in (-w / 2, w / 2) for a in [pi * k / n for k in range(n + 1)]]; mesh_v('Gh', V, [(k, k + 1, n + 2 + k, n + 1 + k)[::-1] for k in range(n)] + [tuple(range(n + 1)), tuple(range(n + 1, 2 * n + 2))[::-1]], 'C6F0DA', e, m='gloss', rough=.1, sm=50)
    for i in range(7): px = -w / 2 + w * i / 6; tube_v([(px, d / 2 * 1.01 * cos(a), h * 1.015 * sin(a)) for a in [pi * k / n for k in range(n + 1)]], .009, e, 'white2', 4)
    return e


def store(parent, x, y, rot=0, c='white2', led_c='8CF5B0'):
    """a container with batteries"""
    e = empty('Store', (x, y, 0), parent); e.rotation_euler = (0, 0, rot); box_v((1.0, .4, .42), (0, 0, .25), e, c, .015); [box_v((.13, .012, .3), (-.4 + .16 * k, -.202, .24), e, 'D5DDEE', .002) for k in range(6)]; led([(-.46, -.206, .43), (.46, -.206, .43)], .009, led_c, e, 4); [box_v((.1, .36, .04), (s * .4, 0, .02), e, 'graph', 0) for s in (-1, 1)]; box_v((.22, .22, .06), (.28, 0, .49), e, 'steel', .01); return e


def charger(parent, x, y, rot=0): e = empty('Chg', (x, y, 0), parent); e.rotation_euler = (0, 0, rot); box_v((.11, .08, .36), (0, 0, .18), e, 'white2', .015, m='gloss'); box_v((.07, .006, .06), (0, -.042, .28), e, 'ink', 0, m='gloss'); led([(-.045, -.043, .22), (.045, -.043, .22)], .007, '8CF5B0', e, 4); tube_v([(.055, 0, .2), (.1, -.05, .1), (.06, -.05, .24)], .006, e, 'graph', 4); return e


# ------------------------------------------------------------------ sky and light for still pictures
def daylight(res=(1200, 750), samples=32, engine='BLENDER_EEVEE', sun=(50, 6, -42), top='3F8BF0', low='E3F0FF', strength=1.0, energy=3.4, night=False, transparent=False, haze=0):
    """a gradient sky that the glass can reflect"""
    sc = bpy.context.scene; w = bpy.data.worlds.new('W'); sc.world = w; w.use_nodes = True; nt = w.node_tree; m, mix, L = nodes(nt); tc = nt.nodes.new('ShaderNodeTexCoord'); sp = nt.nodes.new('ShaderNodeSeparateXYZ'); L(tc.outputs['Generated'], sp.inputs[0]); r = nt.nodes.new('ShaderNodeValToRGB'); E = r.color_ramp.elements
    K = [(0, '1B2A5E'), (.46, '3B3F86'), (.5, 'F08A5D'), (.56, '6E5BA8'), (.72, '1E2C6B'), (1, '0B1333')] if night == 'dusk' else [(0, '0A1026'), (.49, '1C2B63'), (.52, '34509C'), (.7, '101B47'), (1, '070C22')] if night else [(0, 'A9BCD8'), (.47, 'D9E3F0'), (.5, low), (.62, '9CC8FA'), (1, top)]
    while len(E) < len(K): E.new(.5)
    for e, (p, c) in zip(E, K): e.position = p; e.color = srgb(c)
    L(m('MULTIPLY_ADD', sp.outputs[2], .5, .5), r.inputs[0]); bg = nt.nodes['Background']; L(r.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = strength * (.7 if night else 1)
    l = bpy.data.lights.new('Sun', 'SUN'); l.energy = energy * ((.35 if night is True else .8) if night else 1); l.angle = radians(3); l.color = ((.6, .7, 1) if night is True else (1, .62, .4)) if night else (1, .95, .86); o = link(bpy.data.objects.new('Sun', l)); o.rotation_euler = tuple(radians(a) for a in ((74, 0, -58) if night == 'dusk' else sun))
    sc.render.engine = engine; sc.render.resolution_x, sc.render.resolution_y = res; sc.render.film_transparent = transparent
    if engine == 'BLENDER_EEVEE':
        sc.eevee.taa_render_samples = samples
        for k, v in dict(use_raytracing=True, use_shadows=True, shadow_ray_count=2, shadow_step_count=6, use_fast_gi=True).items():
            try: setattr(sc.eevee, k, v)
            except Exception: pass
    else: sc.cycles.device = 'CPU'; sc.cycles.samples = samples; sc.cycles.use_denoising = True
    for vt in ('Khronos PBR Neutral', 'Standard'):
        try: sc.view_settings.view_transform = vt; break
        except Exception: pass
    return sc


# ------------------------------------------------------------------ the newest things of a street
def media(parent, key):
    """the frame of the big screen. The picture on it is drawn by the browser (src/three/screen.ts); both read src/data/screens.json"""
    import json
    q = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'data', 'screens.json'), encoding='utf8'))[key]; w, h, L = q['w'], q['h'], q['legs']; a, b = w / 2 + .035, h / 2 + .035
    e = empty('Media', q['at'], parent); e.rotation_euler = (0, 0, q['rot']); box_v((w + .1, .075, h + .1), (0, .05, 0), e, '0C1440', .014, m='gloss', rough=.3); led([(-a, .004, -b), (a, .004, -b), (a, .004, b), (-a, .004, b), (-a, .004, -b)], .013, '7FE9FF', e, 4)
    if L:
        for s in (-1, 1): tube_v([(s * w * .34, .08, -h / 2), (s * w * .28, .13, -h / 2 - L)], .03 if L > .3 else .02, e, 'white2', 8)
        if L > .5: P = [(x, y + .12) for x, y in rrect(w * .84, .34, .12, 5)]; slab(P, -h / 2 - L, -h / 2 - L + .07, 'white2', e); edge(off(P, .008), -h / 2 - L + .05, e, 'FFD98A', .009)
    return e


def supertree(parent, x, y, h=1.5, r=.52, z=0.0, c='white2', led_c='8CF5E6', n=16, seed=1):
    """a steel tree of a new park: ribs open like a flower, every second one shines, plants climb the trunk"""
    e = empty('Super', (x, y, z), parent); T = [k / 9 for k in range(10)]; R = lambda t: .05 + .035 * (1 - t) ** 4 + (r - .05) * max(0, (t - .42) / .58) ** 1.9; Z = lambda t: h * (t - .1 * max(0, (t - .72) / .28) ** 2)
    P = lambda a, t, d=0.0: (cos(a + .55 * t) * (R(t) + d), sin(a + .55 * t) * (R(t) + d), Z(t))
    for k in range(n):
        a = 2 * pi * k / n; tube_v([P(a, t) for t in T], .0095, e, c, 4)
        if k % 2 == 0: led([P(a, t, .011) for t in T[3:]], .0062, led_c, e, 3)
    for t in (.6, .74, .88, 1): tube_v([P(2 * pi * k / 28, t) for k in range(29)], .0085 if t < 1 else .013, e, c, 4)
    led([P(2 * pi * k / 28, 1, .014) for k in range(29)], .008, led_c, e, 3); lathe_v([(.075, 0), (.045, h * .2), (.036, h * .5)], e, 'graph', 12); rn = random.Random(seed)
    for k in range(26): t = rn.uniform(.02, .5); a = rn.uniform(0, 2 * pi); q = P(a, t, .012); ball_v(rn.uniform(.03, .055), q, e, rn.choice(('2F8F5B', '4FB36A', '8FD46A')), m='foliage', sub=1)
    slab(ell(.42, .42, 20), 0, .05, 'white2', e); slab(ell(.34, .34, 20), .05, .058, '4FA35C', e); return e


def smartstop(parent, x, y, rot=0, z=0.0, c='azure'):
    """a bus stop that lives from its own roof: solar cells above, a glass back, a board with the next buses"""
    e = empty('Stop', (x, y, z), parent); e.rotation_euler = (0, 0, rot); slab(rrect(1.24, .46, .06, 3), 0, .022, 'walk', e); box_v((1.2, .46, .035), (0, -.02, .53), e, 'white2', .014, m='gloss', rough=.3); w, d = 1.08, .36
    mesh_v('StopSun', [(-w / 2, -d / 2 - .02, .55), (w / 2, -d / 2 - .02, .55), (w / 2, d / 2 - .02, .55), (-w / 2, d / 2 - .02, .55)], [(0, 1, 2, 3)], '16307E', e, m='gloss', rough=.12); [box_v((.006, d, .003), (-w / 2 + w * k / 8, -.02, .552), e, '7FA3E8', 0) for k in range(1, 8)]
    led([(-.6, -.253, .52), (.6, -.253, .52)], .008, 'FFE1A0', e, 4); box_v((1.02, .012, .32), (0, .17, .27), e, 'BFDDFB', 0, m='gloss', rough=.08); [tube_v([(s * .54, .17, 0), (s * .54, .17, .52)], .015, e, 'graph', 6) for s in (-1, 1)]
    box_v((.62, .1, .02), (-.12, .08, .13), e, 'wood3', .004); [box_v((.02, .09, .12), (q, .08, .065), e, 'graph', .003) for q in (-.36, .12)]; box_v((.17, .035, .34), (.46, -.08, .27), e, '0C1440', .01, m='gloss', rough=.25); [box_v((q, .004, .02), (.46 - (.12 - q) / 2, -.1, .38 - .055 * k), e, t, 0, m='led') for k, (q, t) in enumerate(((.12, 'C5F04A'), (.09, '7FE9FF'), (.11, '7FE9FF'), (.07, 'FFC02E')))]; box_v((1.2, .47, .018), (0, -.02, .505), e, c, .004); return e
