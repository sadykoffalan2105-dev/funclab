"""The nine small cities of the map (landmarks only: they stand right on the land, streets and ordinary houses come from blender/land), the fast train and the air taxi of Iks.
usage: blender -b --factory-startup --python nx_world.py -- OUT export[,atlas,samples] | view:RESxRES[t]:samples:X,Y,Z:TX,TY,TZ:lens [only]   (t: transparent)"""
import sys, os, json, time, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fl_more import *
from fl_chars import tint
from nx_kit import *
import nx_kit
from nx_cities import one_skin
from mathutils.geometry import delaunay_2d_cdt
a = sys.argv[sys.argv.index('--') + 1:]; out, mode = a[0], a[1]; t0 = time.time(); reset()
AT = json.load(open(os.path.join(HERE, '..', 'src', 'data', 'world.json')))['at']; K = .152          # places on the map (from land/mesh.mjs); K: how much smaller the little cities are than the big ones


def mesh_c(name, V, F, C, parent, m=None):
    o = mesh_obj(name, V, F, m or V_('paint', .6), None, 0, parent); o.data.shade_smooth(); ca = o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); o.data.color_attributes.active_color = ca
    for i, d in enumerate(ca.data): d.color = C[i]
    return o


def up(o):
    if sum(p.normal.z for p in o.data.polygons) < 0: o.data.flip_normals()


def wpool(parent, P, z=.03, loc=(0, 0)): vs, _, f, *_ = delaunay_2d_cdt([Vector(p) for p in P], [], [list(range(len(P)))], 1, 1e-6); o = mesh_obj('Pool', [(v.x + loc[0], v.y + loc[1], z) for v in vs], [tuple(q) for q in f], mat('water', .12), lambda fi, vi, c: (0, 0), 0, parent); up(o); return o


# ------------------------------------------------------------------ nine small cities: built with the big kit, then made five times smaller
def bt(e, x, y, w, d, h, tint='sky', c='white2', kind='G', rot=0, f=None, rows=1, r=.12, lc=None, fh=.3, bay=.26):
    """a plain tower with a line of light on the roof"""
    P = rrect(w, d, r, 2); loft(P, h, e, kind, (x, y, 0), f, rows, bay, fh, c, tint, 'white2', rot=rot)
    if lc: s = f(1)[0] if f else 1; edge(turn(P, rot + (f(1)[1] if f else 0), 0, 0, s * 1.02), h + .03, e, lc, .035, (x, y, 0))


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


# ------------------------------------------------------------------ the train and the air taxi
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


def pops(root):
    """moments when the things of the map grow"""
    rng = random.Random(4); bpy.context.view_layer.update()
    for top in root.children:
        obs = [o for o in descend(top) if o.type == 'MESH']; nm = top.name.split('.')[0]
        if not obs: continue
        for o in obs:
            if o.data.users > 1: o.data = o.data.copy()
        if nm.startswith(('Taxi', 'Train')): [pop_attr(o.data, (0, 0, 0, 0)) for o in obs]; continue
        i = list(SIGHT).index(nm[2:])
        for o in obs: pop_attr(o.data, (0, 0, 0, .5 + .13 * i))


def feet(e):
    """the ground that the landmarks take, in units of the map: ordinary houses keep away from it"""
    R = []; bpy.context.view_layer.update()
    for o in descend(e):
        if o.type != 'MESH': continue
        P_ = [o.matrix_world @ Vector(c) for c in o.bound_box]; x, y, z = [[p[i] for p in P_] for i in range(3)]
        if min(z) - e.location.z < .6 * K and max(x) - min(x) < 3.4 * K: R.append([round(v, 3) for v in (min(x) - e.location.x, min(y) - e.location.y, max(x) - e.location.x, max(y) - e.location.y)])
    return [r for i, r in enumerate(R) if not any(j != i and q[0] <= r[0] and q[1] <= r[1] and q[2] >= r[2] and q[3] >= r[3] and (q != r or j < i) for j, q in enumerate(R))]


# ------------------------------------------------------------------ build
only = a[2].split(',') if len(a) > 2 else None; root = empty('World'); FEET, HIGH = {}, {}
for k, f in SIGHT.items():
    if only and k not in only: continue
    x, y, z = AT[k][:3]; e = empty('L_' + k, (x, y, z), root); f(e); e.scale = (K,) * 3; FEET[k] = feet(e); HIGH[k] = round(max((o.matrix_world @ Vector(c)).z for o in descend(e) if o.type == 'MESH' for c in o.bound_box) - z, 3); print('SIGHT', k, tris(e), 'tris, high', HIGH[k], 'feet', len(FEET[k]), flush=True)
if not only or 'taxi' in only: taxi(root); train(root)
if mode.startswith('export'):
    q = mode.split(','); turning = tuple(o.name for o in descend(root) if re.fullmatch(r'Mast\dR|Boom\dA|Fan\d', o.name)); keep = tuple('L_' + k for k in SIGHT) + ('Taxi',) + tuple('Train%d' % i for i in range(5)) + turning; print('TURN', turning, flush=True)
    for o in list(descend(root)):
        for md in list(o.modifiers): bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier=md.name)
    for m in {o.data.materials[0] for o in descend(root) if o.type == 'MESH' and o.data.materials[0].name.startswith('water')}:
        nt = m.node_tree; bs = nt.nodes['Principled BSDF']; bs.inputs['Metallic'].default_value = 0; [nt.links.remove(l) for l in list(bs.inputs['Normal'].links)]; [nt.nodes.remove(n) for n in list(nt.nodes) if n.type == 'TEX_IMAGE' and not n.outputs['Color'].links or n.type == 'NORMAL_MAP']; [nt.nodes.remove(n) for n in list(nt.nodes) if n.type == 'TEX_IMAGE' and not n.outputs['Color'].links]
    fewer_materials(root); one_skin(root); pops(root); merge_static(root, keep); orient(root, keep); n = tris(root); bake_shade(root, keep, int(q[1]) if len(q) > 1 else 1024, int(q[2]) if len(q) > 2 else 64, .2, ('led',), True)
    json.dump(dict(feet=FEET, high=HIGH), open(os.path.join(out, 'feet.json'), 'w')); export(root, os.path.join(out, 'world.glb'), colours='ACTIVE'); print('WORLD', n, 'tris', round(time.time() - t0, 1), 's', flush=True)
elif mode == 'feet': json.dump(dict(feet=FEET, high=HIGH), open(os.path.join(out, 'feet.json'), 'w')); print('FEET', round(time.time() - t0, 1), 's', flush=True)
else:
    _, res, smp, loc, tgt, lens = mode.split(':'); v = lambda s: tuple(float(q) for q in s.split(',')); r = res.rstrip('t').split('x'); daylight((int(r[0]), int(r[-1])), int(smp), transparent=res.endswith('t')); camera(v(loc), v(tgt), float(lens)); shot(os.path.join(out, 'world.png')); print('VIEW', tris(root), round(time.time() - t0, 1), 's', flush=True)
