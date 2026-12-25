"""Iks the baby Bactrian camel (the argument x) and Igrek the stork (the value y): skinned bodies, painted fur and feathers, clips for every mood.
Both look to +X, z is up. iks() / igrek() return dict(root, arm); animate_* adds the clips; play(root, clip) chooses one for rendering."""
import bpy, math, random
from math import sin, cos, pi, radians
from mathutils import Vector, Matrix, Euler, Quaternion
from mathutils.bvhtree import BVHTree
from fl_lib import *
from fl_more import paint, V_, lin

PAL.update(fur='F4E3BF', fur2='FCF4E1', honey='DDA35C', honey2='F2CB8B', cocoa='8B5A35', cocoa2='B98252', blush='F2A88F', plume='FFFFFF', plume2='D5E0F3', coal='1D2233', coal2='3A4260', beakA='E8512F', beakB='F58A4B', sport='2353F0', lime='C5F04A', coral='FF5A47', sunny='FFC42E', ink='14224F', lens='7FE3FF')


# ------------------------------------------------------------------ rig helpers
def armature(name, bones, parent):
    """bones: name -> (head, tail, parent, deform)"""
    a = bpy.data.armatures.new(name); o = link(bpy.data.objects.new(name, a), parent); bpy.context.view_layer.objects.active = o; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.ops.object.mode_set(mode='EDIT')
    for n, (h, t, p, d) in bones.items():
        b = a.edit_bones.new(n); b.head, b.tail = h, t; b.use_deform = d; b.use_connect = False
        if p: b.parent = a.edit_bones[p]
    bpy.ops.object.mode_set(mode='OBJECT')
    for pb in o.pose.bones: pb.rotation_mode = 'QUATERNION'
    return o


def bake_xform(o):
    for md in list(o.modifiers): bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier=md.name)
    bpy.context.view_layer.update(); mw = o.matrix_world.copy(); o.parent = None; o.data.transform(mw); o.matrix_world = Matrix.Identity(4); return o


class Skin:
    """collects parts that follow one bone (or several with weights), then joins them with the soft body"""
    def __init__(s): s.parts = []

    def add(s, o, bone):
        bake_xform(o); W = bone if callable(bone) else (lambda c, w=(bone if isinstance(bone, dict) else {bone: 1}): w)
        for v in o.data.vertices:
            for b, w in W(v.co).items():
                if w > 0: (o.vertex_groups.get(b) or o.vertex_groups.new(name=b)).add([v.index], w, 'REPLACE')
        s.parts.append(o); return o

    def close(s, body, arm, name):
        for bn in arm.data.bones: bn.use_deform = bn.name not in ('root', 'body') or name.startswith('Igrek')      # auto weights were made without the small bones
        obs = ([body] if body else []) + s.parts
        for o in obs:
            if not o.data.color_attributes.get('Col'): paint(o, (1, 1, 1))
            if not o.data.uv_layers: o.data.uv_layers.new(name='UV')
            for l in o.data.uv_layers: l.name = 'UV'
        o = join(obs, name)
        if not any(m.type == 'ARMATURE' for m in o.modifiers): o.modifiers.new('A', 'ARMATURE').object = arm
        o.parent = arm; shade_in(o); return o


def shade_in(o, n=22, dist=.55, dark=.6):
    """soft contact shade painted into the vertices"""
    me = o.data; T = BVHTree.FromPolygons([v.co.copy() for v in me.vertices], [tuple(p.vertices) for p in me.polygons]); D = []
    for i in range(n): z = 1 - 2 * (i + .5) / n; r = math.sqrt(1 - z * z); a = i * 2.39996; D.append(Vector((r * cos(a), r * sin(a), z)))
    C = me.color_attributes['Col'].data
    for v, c in zip(me.vertices, C):
        k = m = 0
        for d in D:
            if d.dot(v.normal) > .1: m += 1; k += T.ray_cast(v.co + v.normal * .012, d, dist)[0] is None
        q = dark + (1 - dark) * (k / m if m else 1); c.color = (c.color[0] * q, c.color[1] * (q * .97 + .03 * q * q), c.color[2] * (q * .95 + .05 * q * q), 1)


def tint(o, fn):
    """colour of every vertex by a function of its place"""
    me = o.data; a = me.color_attributes.get('Col') or me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    for v, d in zip(me.vertices, a.data): c = fn(v.co); d.color = (c[0], c[1], c[2], 1)
    me.color_attributes.active_color = a; return o


def mix(a, b, t): t = max(0, min(1, t)); return tuple(a[i] + (b[i] - a[i]) * t for i in range(3))
def sm(a, b, x): t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t)


FUR = lambda: V_('fur', .62)
GLOSS = lambda: V_('glaze', .14)


def tuft(p, d, L, r, bend=(0, 0, 0), c='honey', c2='honey2', seg=6):
    """a pointed lock of wool"""
    p, d, b = Vector(p), Vector(d).normalized(), Vector(bend); T = (0, .22, .5, .78, 1); R = (.7, 1, .78, .42, .04); o = tube('tf', [p + d * L * t + b * t * t for t in T], [r * k for k in R], FUR(), seg); me = o.data; a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); A, B = lin(c), lin(c2)
    for i, q in enumerate(a.data): t = min(4, i // seg) / 4; q.color = mix(A, B, t) + (1,)
    return o


def blob(r, loc, c, scale=(1, 1, 1), sub=2, rot=None, c2=None, m=None): return paint(ball('bl', r, m or FUR(), loc, scale, None, sub, rot), c, c2)


# ------------------------------------------------------------------ Iks
def puck(p, ax, r, h, m, c, seg=20):
    """a flat round thing on the axis ax"""
    o = lathe('pk', [(0, 0), (r * .9, 0), (r, h * .3), (r, h * .7), (r * .88, h), (0, h)], m, seg, smooth=50); o.data.transform(Matrix.Translation(p) @ Vector(ax).normalized().to_track_quat('Z', 'Y').to_matrix().to_4x4()); return paint(o, c)


def iks(parent=None, name='Iks'):
    root = empty(name, (0, 0, 0), parent); m = FUR(); S = Skin(); B = {}
    B['root'] = ((0, 0, 0), (0, 0, .25), None, False); B['body'] = ((0, 0, .86), (0, 0, 1.16), 'root', False); B['hips'] = ((-.02, 0, 1.0), (-.42, 0, 1.0), 'body', True); B['chest'] = ((.0, 0, 1.0), (.4, 0, 1.03), 'body', True)
    B['hump1'] = ((.19, 0, 1.16), (.19, 0, 1.52), 'chest', True); B['hump2'] = ((-.27, 0, 1.16), (-.27, 0, 1.52), 'hips', True); B['neck1'] = ((.44, 0, 1.08), (.67, 0, 1.29), 'chest', True); B['neck2'] = ((.67, 0, 1.29), (.74, 0, 1.56), 'neck1', True); B['head'] = ((.74, 0, 1.56), (1.12, 0, 1.7), 'neck2', True); B['bell'] = ((.83, 0, 1.06), (.83, 0, .94), 'neck1', False); B['tail1'] = ((-.62, 0, 1.1), (-.72, 0, .92), 'hips', False); B['tail2'] = ((-.72, 0, .92), (-.77, 0, .7), 'tail1', False)
    for n, s in (('L', 1), ('R', -1)):
        B['ear' + n] = ((.65, s * .22, 1.87), (.58, s * .37, 1.93), 'head', False); B['lid' + n] = ((.965, s * .19, 1.79), (1.03, s * .29, 1.8), 'head', False)
        for f, x, x2, x3, p in (('F', .3, .315, .3, 'chest'), ('B', -.34, -.375, -.35, 'hips')): B[f + n + 'u'] = ((x, s * .19, .86), (x2, s * .2, .47), p, True); B[f + n + 'l'] = ((x2, s * .2, .47), (x3, s * .2, .14), f + n + 'u', True); B[f + n + 'f'] = ((x3, s * .2, .14), (x3 + .13, s * .2, .05), f + n + 'l', True)
    arm = armature(name + '_Rig', B, root); b = lambda r, loc, sc=(1, 1, 1), rot=None: ball('p', r, m, loc, sc, None, 3, rot)
    P = [b(1, (0, 0, .98), (.55, .36, .33)), b(1, (.3, 0, 1.0), (.33, .335, .335)), b(1, (-.32, 0, .99), (.345, .35, .34)), b(1, (.0, 0, .87), (.42, .3, .26)), b(1, (.19, 0, 1.3), (.168, .165, .25)), b(1, (-.27, 0, 1.29), (.18, .175, .26)),
         b(1, (.48, 0, 1.06), (.23, .22, .235)), b(.19, (.6, 0, 1.17)), b(.176, (.675, 0, 1.3)), b(.168, (.715, 0, 1.43)), b(.17, (.735, 0, 1.55)), b(1, (.8, 0, 1.755), (.305, .285, .262)), b(1, (1.06, 0, 1.655), (.2, .19, .15)), b(1, (1.03, 0, 1.57), (.16, .14, .095))]
    for s in (-1, 1):
        P += [b(.088, (1.165, s * .062, 1.64)), b(1, (.95, s * .16, 1.655), (.13, .11, .115)), b(1, (.3, s * .185, .84), (.155, .13, .22)), b(1, (-.34, s * .19, .86), (.19, .14, .24))]
        for x, x2, x3 in ((.3, .315, .3), (-.345, -.375, -.35)):
            y = s * .2; P += [capsule('p', (x, y, .78), (x2, y, .5), .12, .086, m), b(.096, (x2, y, .47)), capsule('p', (x2, y, .45), (x3, y, .14), .076, .07, m), b(1, (x3 + .035, y, .075), (.13, .108, .072))] + [b(.062, (x3 + .125, y + q * .046, .058)) for q in (-1, 1)]
    body = fuse(P, name + '_Skin', .034, 5, .32); fur, fur2, hon, coc, coc2, pk = (lin(c)[:3] for c in ('fur', 'fur2', 'honey', 'cocoa', 'cocoa2', 'blush'))

    def coat(c):
        x, y, z = c; q = mix(fur, fur2, sm(1.02, .72, z) * sm(.62, .3, abs(x)) * .9)
        if x < .5 and z > 1.2: q = mix(q, hon, sm(1.3, 1.52, z) * .85)                                   # humps
        if z < .62: q = mix(q, coc2, sm(.36, .14, z) * .55); q = mix(q, coc, sm(.125, .075, z))           # stockings and feet
        if x > .5 and z > 1.45: q = mix(q, fur2, sm(.98, 1.14, x) * .9); q = mix(q, hon, sm(1.9, 2.03, z) * .8 + sm(.62, .5, x) * sm(1.55, 1.75, z) * .5)
        if z > 1.5: d = math.dist((x, abs(y), z), (1.0, .2, 1.655)); q = mix(q, pk, sm(.105, .03, d) * .85)   # cheeks
        return q
    for v in body.data.vertices: v.co.z = max(v.co.z, .022)            # flat soles
    tint(body, coat); bpy.ops.object.select_all(action='DESELECT'); body.select_set(True); arm.select_set(True); bpy.context.view_layer.objects.active = arm; bpy.ops.object.parent_set(type='ARMATURE_AUTO')
    rng = random.Random(7)
    for bn, hx, hz in (('hump1', .19, 1.5), ('hump2', -.27, 1.505)):                                         # woolly tops
        for k in range(20): a = k * 2.4; q = .008 + .118 * math.sqrt(k / 19); S.add(tuft((hx + q * cos(a), q * sin(a), hz + .015 - 5.2 * q * q), (cos(a) * q * 10, sin(a) * q * 10, 1 - q * 5), rng.uniform(.085, .12), .05, (cos(a) * .03, sin(a) * .03, -.02 - .5 * q), 'honey', 'honey2', 5), bn)
    T = BVHTree.FromPolygons([v.co.copy() for v in body.data.vertices], [tuple(p.vertices) for p in body.data.polygons])
    for r in range(8):                                                                                       # a beard down the neck: it starts on the skin itself
        t = r / 7; o = Vector((.745 - .1 * t, 0, 1.56 - .33 * t)); w = 46 - 12 * t
        for q in range(4 if r % 2 else 3): a = radians((q - (1.5 if r % 2 else 1)) * w * (.72 if r % 2 else 1)); d = Vector((cos(a), sin(a), -.1)); h = T.ray_cast(o, d, 1); p = (h[0] if h[0] and h[3] < .27 else o + d.normalized() * .19) - d.normalized() * .02; S.add(tuft(p, d * .5 + Vector((0, 0, -1)), rng.uniform(.12, .155), .05, (.02 * cos(a), .02 * sin(a), 0), 'fur', 'honey', 5), 'neck2' if t < .4 else 'neck1')
    for k in range(11): a = radians(-80 + 16 * k); S.add(tuft((.845 + .135 * cos(a), .2 * sin(a), 1.957 - .02 * abs(sin(a))), (cos(a) * 1.0, sin(a) * .9, -.2), .115 + .025 * (k % 2), .043, (.02 * cos(a), .02 * sin(a), -.06), 'honey', 'honey2'), 'head')   # a fringe under the cap
    for k in range(5): S.add(tuft((.53, -.1 + .05 * k, 1.86 - .06 * abs(k - 2)), (-1, (k - 2) * .25, -.6), .12, .04, (0, 0, -.05), 'honey', 'honey2'), 'head')
    for n, s in (('L', 1), ('R', -1)):
        for f, x in (('F', .315), ('B', -.375)):
            for k in range(9): a = 2 * pi * k / 9 + .3; S.add(tuft((x + .058 * cos(a), s * .2 + .058 * sin(a), .53), (cos(a) * .5, sin(a) * .5, -1), .1, .043, (-.012 * cos(a), -.012 * sin(a), -.01), 'fur', 'honey', 5), f + n + 'l')
        e = 'ear' + n; S.add(blob(1, (.615, s * .3, 1.905), 'fur', (.055, .115, .068), 2, (radians(s * 24), 0, radians(s * 22))), e); S.add(blob(1, (.642, s * .306, 1.908), 'blush', (.036, .082, .046), 2, (radians(s * 24), 0, radians(s * 22))), e); [S.add(tuft((.62, s * (.35 + .02 * q), 1.925), (-.1 + .15 * q, s, .3), .07, .022, (0, 0, .01), 'honey', 'honey2', 5), e) for q in (-1, 0, 1)]
        c = Vector((.965, s * .19, 1.79)); n_ = Vector((.55, s * .82, .12)).normalized(); rot = n_.to_track_quat('Y', 'Z').to_euler()
        S.add(tint(ball('eye', 1, GLOSS(), c, (.074, .053, .102), None, 2, rot), lambda v, c=c: mix(lin('6A3A1E')[:3], lin('130D14')[:3], sm(-.075, .0, v.z - c.z))), 'head')
        S.add(blob(.0235, c + n_ * .043 + Vector((.016, 0, .034)), 'white', sub=2, m=V_('shine', .2)), 'head'); S.add(blob(.0115, c + n_ * .047 + Vector((-.02, 0, -.03)), 'white', sub=1, m=V_('shine', .2)), 'head')
        lid = ball('lid', 1, FUR(), (0, 0, 0), (.088, .067, .114), None, 2); me = lid.data; ax = n_.cross(Vector((0, 0, 1))).normalized()
        import bmesh
        bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, 0), plane_no=(0, 0, 1), clear_inner=True); bm.to_mesh(me); bm.free(); lid.rotation_euler = rot; lid.location = c; tint(lid, lambda v: mix(lin('cocoa')[:3], lin('honey2')[:3], sm(.012, .03, v.z))); bake_xform(lid); lid.data.transform(Matrix.Translation(c) @ Matrix.Rotation(radians(-74) , 4, -ax) @ Matrix.Translation(-c)); S.add(lid, 'lid' + n)
        for q in range(3): v = c + n_ * .05 + Vector((-.035 + .035 * q, 0, .07)); S.add(paint(capsule('lash', v, v + Vector((-.022 + .022 * q, s * .04, .038)), .0065, .003, GLOSS(), None, 5), 'coal'), 'head')
        S.add(tuft(c + Vector((.02, -s * .005, .135)), (-1, s * .25, .12), .1, .017, (0, 0, -.02), 'cocoa2', 'cocoa2', 5), 'head'); S.add(blob(.019, (1.236, s * .062, 1.692), 'cocoa', (.6, 1.1, .8), 1), 'head')
    S.add(paint(tube('smile', [(1.05 + .186 * cos(a), .172 * sin(a), 1.566 + .1 * abs(sin(a)) ** 2.1) for a in [radians(-74 + 148 * i / 16) for i in range(17)]], [.004] + [.0105] * 15 + [.004], GLOSS(), 6), 'cocoa'), 'head')
    # tail
    S.add(tint(tube('tail', [(-.6, 0, 1.12), (-.68, 0, 1.0), (-.73, 0, .86), (-.76, 0, .74)], [.05, .037, .03, .03], FUR(), 8), lambda v: fur), lambda v: {'tail2': sm(1.0, .84, v.z), 'tail1': 1 - sm(1.0, .84, v.z)}); [S.add(tuft((-.755, 0, .77), (cos(a) * .45, sin(a) * .45, -1), .2, .045, (0, 0, .0), 'honey', 'honey2'), 'tail2') for a in [2 * pi * k / 5 for k in range(5)]]
    # a sports pad between the humps and two hard travel bags
    mid = {'chest': .5, 'hips': .5}

    def wrap(x0, x1, a0, k, up): V, F = [], []; n = 22; [V.append((x0 + (x1 - x0) * j / k, .378 * up * sin(radians(-a0 + 2 * a0 * i / n)), .985 + .345 * up * cos(radians(a0 - 2 * a0 * i / n)) + .02)) for j in range(k + 1) for i in range(n + 1)]; [F.append((j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i)) for j in range(k) for i in range(n)]; o = mesh_obj('wrap', V, F, FUR(), None, 60); o.modifiers.new('s', 'SOLIDIFY').thickness = .024; return bake_xform(o)
    S.add(paint(wrap(-.16, .12, 106, 5, 1.08), 'sport'), mid); [S.add(paint(wrap(x, x + .034, 107, 1, 1.095), 'lime'), mid) for x in (-.188, .116)]
    for s in (-1, 1):
        R_ = (radians(s * 6), 0, 0); S.add(paint(box('bag', (.31, .125, .24), GLOSS(), (-.02, s * .452, .95), .05, None, R_), 'white'), mid); S.add(paint(box('lid', (.322, .137, .075), GLOSS(), (-.02, s * .448, 1.06), .03, None, R_), 'sport'), mid)
        S.add(paint(box('ln', (.27, .012, .02), FUR(), (-.02, s * .517, .925), .004, None, R_), 'lime'), mid); S.add(paint(box('ln', (.2, .012, .02), FUR(), (-.055, s * .52, .885), .004, None, R_), 'coral'), mid); S.add(paint(box('cl', (.055, .03, .05), GLOSS(), (-.02, s * .518, 1.02), .01, None, R_), 'coral'), mid)
    # headphones around the neck and a tag with the letter x that swings
    T_n = Matrix.Translation((.6, 0, 1.175)) @ Matrix.Rotation(radians(40), 4, 'Y')
    hp = tube('hp', [tuple(T_n @ Vector((.247 * cos(radians(q)), .247 * sin(radians(q)), 0))) for q in range(52, 309, 16)], .024, GLOSS(), 9); S.add(paint(hp, 'ink'), 'neck1')
    for s in (-1, 1):
        q = radians(s * 38); p = Vector((.255 * cos(q), .255 * sin(q), 0)); ax = Vector((.25 * cos(q), .25 * sin(q), 1)).normalized()
        for r, h0, h1, col, mt in ((.088, -.012, .03, 'ink', FUR()), (.094, .03, .062, 'coral', GLOSS()), (.05, .062, .07, 'lime', GLOSS())): S.add(puck(T_n @ (p + ax * h0), T_n.to_3x3() @ ax, r, h1 - h0, mt, col), 'neck1')
    S.add(paint(tube('ch', [(.79, 0, 1.13), (.825, 0, 1.07), (.84, 0, 1.03)], .012, FUR(), 6), 'ink'), 'bell'); S.add(paint(box('tg', (.03, .135, .135), GLOSS(), (.846, 0, .965), .028), 'sunny'), 'bell')
    for s in (-1, 1): S.add(paint(capsule('xx', (.864, -s * .032, .93), (.864, s * .032, 1.0), .011, .011, FUR(), None, 6), 'ink'), 'bell')
    # do'ppi
    cap = empty('cap', (.735, 0, 1.955)); cap.rotation_euler = (0, radians(-10), 0); sq = lambda a: 1 / (abs(cos(a)) ** 7 + abs(sin(a)) ** 7) ** (1 / 7); V, F = [], []; prof = [(.182, 0), (.192, .05), (.194, .115), (.182, .145), (.1, .182), (.0, .205)]; sg = 32
    for r, z in prof:
        for i in range(sg): a = 2 * pi * i / sg; k = 1 + (sq(a) - 1) * .82; V.append((r * k * cos(a), r * k * sin(a), z))
    for j in range(len(prof) - 1): F += [(j * sg + i, j * sg + (i + 1) % sg, (j + 1) * sg + (i + 1) % sg, (j + 1) * sg + i) for i in range(sg)]
    S_ = [paint(mesh_obj('cp', V, F, V_('fur', .62), None, 60, cap), '15203F')]
    for q in range(4):
        w = pi / 4 + q * pi / 2; pts, rs = [], []
        for i in range(9): t = i / 8; an = w; rr = .186 - .13 * t; pts.append((rr * cos(an), rr * sin(an), .138 + .062 * t)); rs.append(.027 * (sin(pi * min(1, t * .92 + .1)) ** .7) + .002)
        S_.append(paint(tube('pp', pts, rs, FUR(), 6, cap), 'white'))
    S_ += [paint(ball('dt', .0088, FUR(), (.196 * (1 + (sq(a) - 1) * .82) * cos(a), .196 * (1 + (sq(a) - 1) * .82) * sin(a), .02), parent=cap, sub=1), 'white') for a in [2 * pi * i / 22 for i in range(22)]]
    [S.add(o, 'head') for o in S_]; bpy.data.objects.remove(cap); S.close(body, arm, name + '_Mesh'); bpy.data.objects.remove(bpy.data.objects['lid']) if 'lid' in bpy.data.objects else None
    return dict(root=root, arm=arm)


# ------------------------------------------------------------------ Igrek
def blade(p, d, L, w, c, c2, z=0, tip=.55, up=.012):
    """a feather: rounded blade with a raised shaft, one layer"""
    p, d = Vector(p), Vector((d[0], d[1], 0)).normalized(); n = Vector((-d.y, d.x, 0)); T = (0, .2, .5, .78, .93, 1); W = (.5, .92, 1, .86, tip, .06); V, F = [], []
    for t, k in zip(T, W):
        b = p + d * L * t + Vector((0, 0, z - .035 * t * t * L)); V += [b + n * w * k, b + Vector((0, 0, up)), b - n * w * k]
    for i in range(5): F += [(3 * i, 3 * i + 1, 3 * i + 4, 3 * i + 3), (3 * i + 1, 3 * i + 2, 3 * i + 5, 3 * i + 4)]
    o = mesh_obj('fe', [tuple(v) for v in V], F, FUR(), None, 80); A, B_ = lin(c), lin(c2); a = o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    for i, q in enumerate(a.data): q.color = mix(A, B_, (T[i // 3]) + (.25 if i % 3 == 1 else 0)) + (1,)
    if o.data.polygons[0].normal.z < 0: o.data.flip_normals()
    return o


def igrek(parent=None, name='Igrek'):
    root = empty(name, (0, 0, 0), parent); S = Skin(); m = FUR(); B = dict(root=((0, 0, -.3), (0, 0, -.1), None, False), body=((-.1, 0, 0), (.3, 0, .04), 'root', True), neck=((.42, 0, .08), (.66, 0, .26), 'body', True), head=((.66, 0, .26), (.92, 0, .37), 'neck', True), jaw=((.9, 0, .325), (1.3, 0, .29), 'head', False), legs=((-.22, 0, -.12), (-.6, 0, -.2), 'body', False), tail=((-.42, 0, .02), (-.7, 0, .02), 'body', False), sc1=((.5, 0, .3), (.28, 0, .4), 'neck', False), sc2=((.28, 0, .4), (.02, 0, .44), 'sc1', False))
    for n, s in (('L', 1), ('R', -1)): B['w1' + n] = ((.1, s * .12, .11), (.13, s * .48, .13), 'body', False); B['w2' + n] = ((.13, s * .48, .13), (.17, s * .88, .13), 'w1' + n, False); B['w3' + n] = ((.17, s * .88, .13), (.06, s * 1.42, .11), 'w2' + n, False); B['lid' + n] = ((.885, s * .115, .385), (.9, s * .2, .39), 'head', False)
    arm = armature(name + '_Rig', B, root); b = lambda r, loc, sc=(1, 1, 1): ball('p', r, m, loc, sc, None, 3)
    body = fuse([b(1, (0, 0, 0), (.43, .205, .2)), b(1, (.25, 0, .02), (.26, .19, .19)), b(1, (-.33, 0, .015), (.3, .145, .115)), b(.13, (.46, 0, .1)), b(.107, (.58, 0, .19)), b(.1, (.68, 0, .28)), b(1, (.81, 0, .355), (.175, .15, .147)), b(1, (.92, 0, .35), (.09, .085, .08))], name + '_Skin', .027, 5, .6)
    w1, w2 = lin('plume')[:3], lin('plume2')[:3]; tint(body, lambda v: mix(w1, w2, sm(.02, -.19, v.z) * .8)); bpy.ops.object.select_all(action='DESELECT'); body.select_set(True); arm.select_set(True); bpy.context.view_layer.objects.active = arm; bpy.ops.object.parent_set(type='ARMATURE_AUTO')
    S.add(tint(tube('bu', [(.92, 0, .362), (1.12, 0, .338), (1.3, 0, .31), (1.45, 0, .285)], [.056, .038, .022, .006], GLOSS(), 10), lambda v: mix(lin('beakA')[:3], lin('beakB')[:3], sm(1.0, 1.45, v.x))), 'head'); S.add(paint(tube('bl', [(.92, 0, .325), (1.1, 0, .308), (1.4, 0, .28)], [.042, .027, .005], GLOSS(), 9), 'beakA'), 'jaw')
    for n, s in (('L', 1), ('R', -1)):
        c = Vector((.888, s * .112, .388)); S.add(blob(1, (.882, s * .1, .382), 'coal', (.068, .036, .05)), 'head'); S.add(blob(.033, c + Vector((0, s * .012, 0)), '130D14', sub=2, m=GLOSS()), 'head'); S.add(blob(.0115, c + Vector((.012, s * .039, .013)), 'white', sub=1, m=V_('shine', .2)), 'head'); S.add(blob(1, (.945, s * .085, .325), 'blush', (.03, .02, .02)), 'head')
        S.add(paint(tube('lg', [(-.2, s * .07, -.13), (-.5, s * .075, -.2), (-.98, s * .08, -.21)], [.032, .021, .018], GLOSS(), 7), 'beakA'), 'legs'); S.add(blob(.032, (-.56, s * .075, -.203), 'beakA', m=GLOSS()), 'legs'); [S.add(paint(capsule('to', (-.97, s * .08, -.21), (-1.12, s * .08 + q * .045, -.21 + .02 * abs(q)), .013, .008, GLOSS(), None, 5), 'beakB'), 'legs') for q in (-1, 0, 1)]
        y1, y2 = .48, .88

        def W(v, n=n, s=s): y = s * v.y; a, c_ = sm(y1 - .1, y1 + .1, y), sm(y2 - .1, y2 + .1, y); return {'w1' + n: 1 - a, 'w2' + n: a * (1 - c_), 'w3' + n: c_}

        def feather(p, d, L, w, c, c2, z, **k): o = blade((p[0], s * p[1], .12), (d[0], s * d[1]), L, w, c, c2, z, **k); u = Vector((0, s * p[1], 0)); q = W(u); S.add(o, q)
        for k in range(11): t = k / 10; an = radians(178 - 88 * t ** .9); feather((.13 - .1 * t, .84 + .54 * t), (cos(an), sin(an)), .56 + .1 * sin(pi * t), .062, 'coal2', 'coal', -.004 * k - .01, tip=.6)     # primaries
        for k in range(11): t = k / 10; feather((.02 + .06 * t, .13 + .72 * t), (-1, .12 * t), .4 + .05 * t, .062, 'coal2', 'coal', -.03 + .002 * k, tip=.7)      # secondaries
        for k in range(16): t = k / 15; an = radians(180 - 62 * max(0, t - .62) / .38); feather((.1 + .03 * sin(pi * t) - .08 * max(0, t - .7), .1 + 1.08 * t), (cos(an), sin(an)), .33 - .05 * t, .06, 'plume2', 'plume', .012 + .001 * k, tip=.75)
        for k in range(14): t = k / 13; an = radians(180 - 55 * max(0, t - .65) / .35); feather((.155 + .03 * sin(pi * t) - .08 * max(0, t - .7), .1 + 1.05 * t), (cos(an), sin(an)), .2 - .03 * t, .058, 'plume2', 'plume', .034 + .001 * k, tip=.8)
        ed = tube('ed', [(.12, s * .06, .12), (.175, s * .3, .15), (.2, s * .56, .155), (.2, s * .86, .15), (.13, s * 1.12, .14), (.05, s * 1.38, .12)], [.075, .06, .048, .04, .028, .012], FUR(), 8); S.add(tint(ed, lambda v: mix(w1, w2, .15)), W)
    for k in range(7): a = radians(-33 + 11 * k); S.add(blade((-.46, .012 * (k - 3), .03), (-cos(a), sin(a)), .36, .06, 'plume2', 'plume', .004 * (3 - abs(k - 3))), 'tail')
    for r in range(3):
        for k in range(7 - r % 2): a = radians((k - (3 if r % 2 == 0 else 2.5)) * 21); S.add(tuft((.5 - .07 * r + .02 * cos(a), .105 * sin(a), .045 - .055 * r), (-.55, sin(a) * .55, -.8), .15, .042, (-.05, 0, .03), 'plume', 'plume2', 5), {'neck': .5 - .2 * r, 'body': .5 + .2 * r})
    # flying goggles on the forehead
    el = lambda d, k=1.0: Vector((.81, 0, .355)) + Vector((d.normalized().x * .175, d.normalized().y * .15, d.normalized().z * .147)) * k
    S.add(paint(tube('sp', [tuple(el(Vector((cos(q), sin(q), .42 + .42 * cos(q))), 1.035)) for q in [2 * pi * i / 24 for i in range(25)]], .017, FUR(), 6), 'ink'), 'head')
    for s in (-1, 1):
        d = Vector((.66, s * .37, .92)); c = el(d, 1.05); n_ = Vector((.62, s * .2, .76)).normalized(); S.add(puck(c - n_ * .022, n_, .054, .05, GLOSS(), 'coral'), 'head'); S.add(puck(c + n_ * .02, n_, .042, .018, GLOSS(), 'lens'), 'head')
    # a silk scarf that flies behind
    ring = lathe('sc', spline([(.108, -.04), (.14, -.022), (.142, .024), (.108, .045)], 3), FUR(), 22, loc=(.575, 0, .19)); ring.rotation_euler = (0, radians(50), 0); S.add(paint(bake_xform(ring), 'sport'), 'neck'); S.add(blob(.045, (.5, 0, .31), 'sport', (1, 1, .8)), 'neck')
    for s in (-1, 1):
        V, F, UV = [], [], []; n = 9
        for i in range(n): t = i / (n - 1); x, z = .5 - .52 * t, .31 + .13 * sin(t * 1.9) - .05 * t * (1 if s > 0 else 0); w = .03 + .035 * t; V += [(x, s * .035 * t + s * .02 - w * .5, z), (x, s * .035 * t + s * .02 + w * .5, z + .015)]; UV += [(0, t * 1.4), (.35, t * 1.4)]
        o = mesh_obj('rb', V, [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(n - 1)], FUR(), UV, 80); tint(o, lambda v: mix(lin('sport')[:3], lin('lime')[:3], sm(.2, .02, v.x) if s > 0 else sm(.12, -.02, v.x))); S.add(o, lambda v: {'neck': sm(.42, .52, v.x), 'sc1': (1 - sm(.42, .52, v.x)) * sm(.14, .3, v.x), 'sc2': 1 - sm(.14, .3, v.x)})
    S.close(body, arm, name + '_Mesh'); return dict(root=root, arm=arm)


# ------------------------------------------------------------------ moves
class Clip:
    """keys in the axes of the model, whatever the roll of the bone"""
    def __init__(s, arm): s.arm = arm; s.R = {b.name: b.matrix_local.to_3x3() for b in arm.data.bones}

    def k(s, n, f, rot=(0, 0, 0), loc=None, scale=None):
        pb = s.arm.pose.bones[n]; R = s.R[n]; q = rot if isinstance(rot, Quaternion) else Euler([radians(a) for a in rot], 'XYZ').to_quaternion(); m = R.inverted() @ q.to_matrix() @ R; pb.rotation_quaternion = m.to_quaternion(); pb.keyframe_insert('rotation_quaternion', frame=f)
        pb.location = R.inverted() @ Vector(loc or (0, 0, 0)); pb.keyframe_insert('location', frame=f); pb.scale = scale or (1, 1, 1); pb.keyframe_insert('scale', frame=f)

    def make(s, name, frames, fn, step=1):
        o = s.arm; act = bpy.data.actions.new(name); o.animation_data_create(); o.animation_data.action = act
        for f in list(range(0, frames, step)) + [frames]: fn(f / frames * 2 * pi, f + 1, f / frames)
        ad = o.animation_data; slot = ad.action_slot; tr = ad.nla_tracks.new(); tr.name = name; st = tr.strips.new(name, 1, act)
        try: st.action_slot = slot
        except Exception: pass
        ad.action = None; tr.mute = True


def animate_iks(c):
    C = Clip(c['arm']); K = C.k; LEG = ('FL', 'FR', 'BL', 'BR')

    def lids(f, k): [K('lid' + n, f, Quaternion(Vector((.55, s * .82, .12)).normalized().cross(Vector((0, 0, 1))).normalized(), radians(-152 * k))) for n, s in (('L', 1), ('R', -1))]
    def wink(p, *at): return max([max(0, 1 - abs(p - a) / .022) for a in at] + [0])
    def ears(f, l, r=None): K('earL', f, (l, 0, -l * .4)); K('earR', f, (-(l if r is None else r), 0, (l if r is None else r) * .4))
    def stand(f): [K(n + j, f) for n in LEG for j in 'ulf']
    def humps(f, a, b): K('hump1', f, (0, a, 0)); K('hump2', f, (0, b, 0))

    def walk(t, f, p):                   # camels pace: both legs of one side go together
        for n in LEG:
            q = t + (0 if n[1] == 'L' else pi) + (.45 if n[0] == 'F' else 0); u, l = -24 * sin(q), 42 * max(0, cos(q)) ** 1.4; K(n + 'u', f, (0, u, 0)); K(n + 'l', f, (0, l, 0)); K(n + 'f', f, (0, -(u + l) * .55, 0))
        K('root', f); K('body', f, (3 * sin(t), 1.4 * sin(2 * t), 1.5 * sin(t)), (0, 0, .034 * abs(cos(t)) - .016)); K('hips', f, (2.5 * sin(t), 0, 0)); K('chest', f, (-2.5 * sin(t), 0, 0)); humps(f, 7 * sin(2 * t - .8), 7 * sin(2 * t - 1.5))
        K('neck1', f, (0, 4.5 * sin(2 * t + .6), 0)); K('neck2', f, (0, -3 * sin(2 * t + .2), 0)); K('head', f, (0, 3.5 * sin(2 * t - .2), 2.5 * sin(t))); K('bell', f, (0, 16 * sin(2 * t - .5), 0)); K('tail1', f, (18 * sin(t), 8, 0)); K('tail2', f, (16 * sin(t - .9), 6, 0)); ears(f, 9 * sin(2 * t - .9)); lids(f, 0)

    def run(t, f, p):                    # a clumsy gallop
        for n in LEG: q = t + (0 if n[1] == 'L' else .55) + (0 if n[0] == 'F' else pi * .9); u, l = -38 * sin(q), 62 * max(0, cos(q)) ** 1.2; K(n + 'u', f, (0, u, 0)); K(n + 'l', f, (0, l, 0)); K(n + 'f', f, (0, -(u + l) * .4, 0))
        K('root', f); K('body', f, (0, 7 * sin(t + .5), 0), (0, 0, .09 * max(0, sin(t + 1)))); K('hips', f, (0, -5 * sin(t), 0)); K('chest', f, (0, 5 * sin(t), 0)); humps(f, 13 * sin(t - .9), 13 * sin(t - 1.6)); K('neck1', f, (0, 12 + 8 * sin(t + .4), 0)); K('neck2', f, (0, -8, 0)); K('head', f, (0, -10 + 5 * sin(t), 0)); K('bell', f, (0, 38 * sin(t - .5), 0)); K('tail1', f, (0, 52 + 14 * sin(t), 0)); K('tail2', f, (0, 14 * sin(t - 1), 0)); ears(f, 18 + 12 * sin(t - 1)); lids(f, 0)

    def idle(t, f, p):
        stand(f); K('root', f); K('body', f, (0, 0, 0), (0, 0, .006 * sin(2 * t))); K('hips', f, (1.2 * sin(t), 0, 0)); K('chest', f, (0, 0, 0), None, (1, 1 + .018 * sin(2 * t), 1 + .018 * sin(2 * t))); humps(f, 1.5 * sin(2 * t), 1.5 * sin(2 * t - .6))
        look = sm(.08, .2, p) - 1.7 * sm(.42, .56, p) + .7 * sm(.84, .97, p); K('neck1', f, (0, 2.4 * sin(2 * t), 5 * look)); K('neck2', f, (0, 0, 7 * look)); K('head', f, (4 * look, 2 * sin(2 * t - .5), 10 * look)); K('bell', f, (0, 3 * sin(2 * t), 5 * look)); K('tail1', f, (24 * sin(3 * t), 0, 0)); K('tail2', f, (20 * sin(3 * t - .9), 0, 0)); ears(f, 3 * sin(t) + 26 * wink(p, .33, .36), 3 * sin(t) + 26 * wink(p, .7, .73)); lids(f, wink(p, .15, .52, .57, .9))

    def look(t, f, p):                   # looks up at Igrek
        q = sm(.0, .25, p) * sm(1, .75, p); stand(f); K('root', f); K('body', f); K('hips', f); K('chest', f, (0, -2 * q, 0)); humps(f, 0, 0); K('neck1', f, (0, -9 * q, 0)); K('neck2', f, (0, -9 * q, 0)); K('head', f, (0, -15 * q, 6 * sin(2 * t) * q)); K('bell', f, (0, 8 * q, 0)); K('tail1', f, (14 * sin(2 * t), 0, 0)); K('tail2', f, (12 * sin(2 * t - .9), 0, 0)); ears(f, 14 * q); lids(f, wink(p, .4, .62))

    def joy(t, f, p):                    # two jumps
        s = sin(2 * t); j = max(0, s) ** .8; sq = max(0, -s) ** 2 * .1
        for n in LEG: w = 1 if n[0] == 'F' else -1; K(n + 'u', f, (0, -30 * w * j + 10 * sq * w * 6, 0)); K(n + 'l', f, (0, 44 * j if w > 0 else 24 * j, 0)); K(n + 'f', f, (0, -10 * j, 0))
        K('root', f, (0, 0, 0), None, (1 + sq * .5, 1 + sq * .5, 1 - sq)); K('body', f, (0, -6 * sin(2 * t + .6), 0), (0, 0, .36 * j)); K('hips', f, (0, 4 * j, 0)); K('chest', f, (0, -5 * j, 0)); humps(f, 14 * sin(2 * t - 1), 14 * sin(2 * t - 1.7)); K('neck1', f, (0, -8 * j, 0)); K('neck2', f, (0, -4 * j, 0)); K('head', f, (7 * sin(t), -8 * j, 0)); K('bell', f, (0, 34 * sin(2 * t - .8), 0)); K('tail1', f, (34 * sin(4 * t), 30 * j, 0)); K('tail2', f, (30 * sin(4 * t - .9), 0, 0)); ears(f, 26 * j - 6); lids(f, sm(.3, .8, j))

    def hello(t, f, p):                  # waves a front leg
        q = sm(0, .16, p) * sm(1, .84, p); stand(f); w = sin(5 * t) * q; K('FRu', f, (0, -62 * q, 0)); K('FRl', f, (0, 78 * q + 24 * w, 0)); K('FRf', f, (0, 18 * w, 0)); K('root', f); K('body', f, (4 * q, -3 * q, 0), (0, .02 * q, 0)); K('hips', f); K('chest', f, (0, -2 * q, 0)); humps(f, 3 * w, 3 * w); K('neck1', f, (0, -4 * q, -4 * q)); K('neck2', f, (4 * q, 0, -5 * q)); K('head', f, (11 * q, -4 * q + 2 * w, -8 * q)); K('bell', f, (0, 12 * w, 0)); K('tail1', f, (26 * sin(4 * t), 0, 0)); K('tail2', f, (22 * sin(4 * t - .9), 0, 0)); ears(f, 12 * q + 6 * w); lids(f, wink(p, .3, .72))

    def think(t, f, p):                  # tilts the head and taps with a foot
        q = sm(0, .2, p) * sm(1, .8, p); stand(f); tp = max(0, sin(6 * t)) * q * (p > .3) * (p < .7); K('FLu', f, (0, -9 * tp, 0)); K('FLl', f, (0, 16 * tp, 0)); K('FLf', f, (0, -8 * tp, 0)); K('root', f); K('body', f); K('hips', f, (1.5 * q, 0, 0)); K('chest', f); humps(f, 0, 0); K('neck1', f, (0, 3 * q, 7 * q)); K('neck2', f, (6 * q, 0, 4 * q)); K('head', f, (15 * q, -9 * q, 7 * q + 2 * sin(2 * t))); K('bell', f, (0, 0, 0)); K('tail1', f, (9 * sin(2 * t), 0, 0)); K('tail2', f, (9 * sin(2 * t - 1), 0, 0)); ears(f, 18 * q, -10 * q); lids(f, .24 * q + .76 * wink(p, .25, .66))

    def sad(t, f, p):
        b = sin(t); stand(f); K('root', f); K('body', f, (0, 2, 0), (0, 0, .004 * b)); K('hips', f); K('chest', f, (0, 3, 0)); humps(f, 5 + b, 5 + b); K('neck1', f, (0, 25 + 1.5 * b, 3 * b)); K('neck2', f, (0, 12, 0)); K('head', f, (0, -2 + 2 * b, 7 * b)); K('bell', f, (0, -30, 0)); K('tail1', f, (5 * b, 0, 0)); K('tail2', f, (4 * b, 0, 0)); ears(f, -36 + 3 * b); lids(f, .42 + .4 * wink(p, .3, .8))

    def dance(t, f, p):                  # lazgi: steps, shoulders, head
        s = sin(2 * t)
        for n in LEG: up = max(0, s if n in ('FL', 'BR') else -s); K(n + 'u', f, (0, -20 * up, 0)); K(n + 'l', f, (0, 36 * up, 0)); K(n + 'f', f, (0, -12 * up, 0))
        K('root', f); K('body', f, (6 * s, 0, 8 * sin(t)), (0, -.035 * s, .03 * abs(cos(2 * t)))); K('hips', f, (7 * s, 0, 0)); K('chest', f, (-7 * s, 0, 0)); humps(f, 9 * sin(4 * t), 9 * sin(4 * t - .8)); K('neck1', f, (0, 6 * sin(4 * t), 0)); K('neck2', f, (0, 0, 9 * s)); K('head', f, (12 * s, 0, 9 * s)); K('bell', f, (24 * s, 14 * sin(4 * t), 0)); K('tail1', f, (32 * sin(4 * t), 14, 0)); K('tail2', f, (28 * sin(4 * t - .9), 0, 0)); ears(f, 14 * sin(4 * t)); lids(f, sm(.6, .95, abs(sin(t))) * .9)
    for n, L, fn in (('Walk', 28, walk), ('Run', 16, run), ('Idle', 168, idle), ('LookUp', 84, look), ('Joy', 44, joy), ('Hello', 84, hello), ('Think', 108, think), ('Sad', 96, sad), ('Dance', 56, dance)): C.make(n, L, fn, 1 if L < 60 else 2)


def animate_igrek(c):
    C = Clip(c['arm']); K = C.k; S = (('L', 1), ('R', -1))

    def lids(f): [K('lid' + n, f) for n, _ in S]
    def scarf(f, t, a): K('sc1', f, (0, a * .35 * sin(t) - 4, 7 * sin(t + .8))); K('sc2', f, (0, a * .6 * sin(t - 1.1), 10 * sin(t - .4)))

    def fly(t, f, p):
        fold = max(0, cos(t)) ** 1.3                                                                          # the wing folds a little on its way up
        for n, s in S: K('w1' + n, f, (s * (8 + 31 * sin(t)), -5 * cos(t), s * -7 * fold)); K('w2' + n, f, (s * (-5 + 21 * sin(t - .85)), 0, s * 15 * fold)); K('w3' + n, f, (s * (-6 + 27 * sin(t - 1.5)), 6 * cos(t - .8), s * -19 * fold))
        K('root', f); K('body', f, (0, 2.4 * sin(t), 0), (0, 0, -.062 * sin(t))); K('neck', f, (0, -3 * sin(t), 0)); K('head', f, (0, 2 * sin(t - .3), 0)); K('jaw', f); K('legs', f, (0, 3.5 * sin(t - .9), 0)); K('tail', f, (0, 6 * sin(t - .6), 0)); scarf(f, 2 * t, 18); lids(f)

    def glide(t, f, p):
        for n, s in S: K('w1' + n, f, (s * (11 + 2 * sin(t)), 0, 0)); K('w2' + n, f, (s * (-7 + 2.5 * sin(t - .6)), 0, 0)); K('w3' + n, f, (s * (4 + 4 * sin(t - 1.1)), 0, s * -3))
        K('root', f); K('body', f, (3.5 * sin(t), 0, 0), (0, 0, .015 * sin(t))); K('neck', f, (-2 * sin(t), 0, 0)); K('head', f, (-2 * sin(t), 0, 7 * sin(t + .7))); K('jaw', f); K('legs', f, (0, 1.5 * sin(t), 0)); K('tail', f, (4 * sin(t), 2, 0)); scarf(f, 3 * t, 13); lids(f)

    def clap(t, f, p):                   # storks greet each other by clattering
        q = sm(0, .15, p) * sm(1, .85, p); a = 4 * t
        for n, s in S: K('w1' + n, f, (s * (14 + 24 * sin(a)), 0, 0)); K('w2' + n, f, (s * (-4 + 17 * sin(a - .85)), 0, 0)); K('w3' + n, f, (s * (-4 + 20 * sin(a - 1.5)), 0, 0))
        K('root', f); K('body', f, (0, -14 * q, 0), (0, 0, -.05 * sin(a))); K('neck', f, (0, -22 * q, 0)); K('head', f, (0, -12 * q, 0)); K('jaw', f, (0, 13 * q * max(0, sin(12 * t)), 0)); K('legs', f, (0, 18 * q, 0)); K('tail', f, (0, 7 * sin(a), 0)); scarf(f, 2 * a, 15); lids(f)
    C.make('Fly', 24, fly); C.make('Glide', 72, glide, 2); C.make('Clap', 96, clap)


def play(root, clip):
    """choose one clip for rendering and loop it"""
    for o in descend(root):
        if o.animation_data:
            for tr in o.animation_data.nla_tracks:
                tr.mute = tr.name != clip
                if tr.name == clip:
                    for st in tr.strips: st.repeat = 60


def merge_rigid(root): return root
