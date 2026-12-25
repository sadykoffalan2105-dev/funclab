"""FuncLab 7-9: shared Blender helpers (materials, lathe, architecture, characters, export, render)."""
import bpy, bmesh, math, os, random
from math import sin, cos, pi, radians
from mathutils import Vector, Matrix

HERE = os.path.dirname(os.path.abspath(__file__))
TEX = os.path.join(HERE, 'tex')

PAL = dict(white='F7F5EE', ivory='F1DFB8', cream='FBF3DF', cobalt='1A3A9C', deep='0F1F58', turq='12A0A6', aqua='7ED2CF', saffron='F2AC2A',
           anor='CB2840', sand='E3BE8A', clay='E8CDA3', brick='C4986A', soil='B98A5C', stone='E9E1CF', leaf='4E9A62', leaf2='7DB96A',
           wood='9A6238', dark='1C1E27', hoof='6E4A2E', rust='A5502B', rust2='7A3A22', water='2BB2C4', gold='E2A92C', beak='E2432F', tuft='D9A256')


def srgb(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple((x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4) for x in c) + (1.0,)


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    M.clear()


M = {}


def mat(name, rough=.32, tex=None, metal=0.0, alpha=1.0, emit=0.0, col=None, nrm=None, vc=False):
    """nrm: a normal map out of tex/, vc: the colour is taken from the vertices"""
    key = f'{name}|{rough}|{tex}|{metal}|{alpha}|{emit}|{nrm}|{vc}|{col}'
    if key in M:
        return M[key]
    m = bpy.data.materials.new((tex or name) + ('_v' if vc else '') + (f'_{col}' if name == 'glow' and col not in (None, 'FFD98A') else ''))      # lamps keep the plain name: the browser puts halos on them
    m.use_nodes = True
    nt = m.node_tree; b = nt.nodes['Principled BSDF']
    c = srgb(col or PAL.get(name, 'FFFFFF'))
    b.inputs['Base Color'].default_value = c
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if emit:
        b.inputs['Emission Color'].default_value = c; b.inputs['Emission Strength'].default_value = emit
    if tex:
        img = bpy.data.images.load(os.path.join(TEX, tex + '.png'), check_existing=True)
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = img
        nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
    if vc:
        q = nt.nodes.new('ShaderNodeVertexColor'); q.layer_name = 'Col'
        if tex:
            mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1; nt.links.new(t.outputs['Color'], mx.inputs[6]); nt.links.new(q.outputs['Color'], mx.inputs[7]); nt.links.new(mx.outputs[2], b.inputs['Base Color'])
        else: nt.links.new(q.outputs['Color'], b.inputs['Base Color'])
    if nrm:
        i2 = bpy.data.images.load(os.path.join(TEX, nrm + '.png'), check_existing=True); i2.colorspace_settings.name = 'Non-Color'
        t2 = nt.nodes.new('ShaderNodeTexImage'); t2.image = i2; nm = nt.nodes.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value = .28 if nrm == 'adobe_n' else .7; nt.links.new(t2.outputs['Color'], nm.inputs['Color']); nt.links.new(nm.outputs['Normal'], b.inputs['Normal'])
    if alpha < 1:
        b.inputs['Alpha'].default_value = alpha
        try: m.surface_render_method = 'BLENDED'
        except Exception: pass
    M[key] = m
    return m


def link(ob, parent=None):
    bpy.context.scene.collection.objects.link(ob)
    if parent is not None:
        ob.parent = parent
    return ob


def empty(name, loc=(0, 0, 0), parent=None):
    e = bpy.data.objects.new(name, None); e.location = loc
    return link(e, parent)


def mesh_obj(name, verts, faces, m=None, uvs=None, smooth=35, parent=None, loc=(0, 0, 0)):
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.validate()
    if uvs:
        l = me.uv_layers.new(name='UV')
        for p in me.polygons:
            for li, vi in zip(p.loop_indices, p.vertices):
                l.data[li].uv = uvs(p.index, vi, Vector(me.vertices[vi].co)) if callable(uvs) else uvs[vi]
    ob = bpy.data.objects.new(name, me); ob.location = loc
    if m: me.materials.append(m)
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    shade(me, smooth)
    return link(ob, parent)


def shade(me, angle=35):
    if angle:
        me.shade_smooth(); me.set_sharp_from_angle(angle=radians(angle))


def spline(pts, n=6):
    """Catmull-Rom through 2D points"""
    out = []
    P = [pts[0]] + list(pts) + [pts[-1]]
    for i in range(1, len(P) - 2):
        for k in range(n):
            t = k / n; a, b, c, d = P[i - 1], P[i], P[i + 1], P[i + 2]
            out.append(tuple(.5 * ((2 * b[j]) + (-a[j] + c[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (-a[j] + 3 * b[j] - 3 * c[j] + d[j]) * t ** 3) for j in range(len(b))))
    out.append(tuple(pts[-1]))
    return out


def lathe(name, prof, m, seg=48, ribs=None, uv='wrap', uvs=(1, 1), smooth=35, parent=None, loc=(0, 0, 0), sq=None):
    """revolve (r,z) profile; ribs=(count, depth) gives a melon dome; uv: wrap | top"""
    V, F = [], []; n = len(prof); z0 = min(p[1] for p in prof); z1 = max(p[1] for p in prof)
    L = [0]
    for i in range(1, n): L.append(L[-1] + math.dist(prof[i], prof[i - 1]))
    tot = L[-1] or 1
    for j in range(seg + 1):
        a = 2 * pi * j / seg
        for i, (r, z) in enumerate(prof):
            k = 1
            if ribs:
                k = 1 + ribs[1] * (abs(cos(ribs[0] * a / 2)) - .5) * min(1, r / max(p[0] for p in prof) * 1.6)
            V.append((r * k * cos(a), r * k * sin(a), z))
    for j in range(seg):
        for i in range(n - 1):
            a, b = j * n + i, (j + 1) * n + i
            q = [a, b, b + 1, a + 1]
            if prof[i][0] < 1e-6: q = [a, b + 1, a + 1]
            elif prof[i + 1][0] < 1e-6: q = [a, b, a + 1]
            F.append(q)
    R = max(p[0] for p in prof)
    if uv == 'top': UV = [(v[0] / R / 2 + .5, v[1] / R / 2 + .5) for v in V]
    else: UV = [(j / seg * uvs[0], L[i] / tot * uvs[1]) for j in range(seg + 1) for i in range(n)]
    ob = mesh_obj(name, V, F, m, UV, 0, parent, loc)
    bm = bmesh.new(); bm.from_mesh(ob.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(ob.data); bm.free(); shade(ob.data, smooth)
    return ob


def box(name, size, m, loc=(0, 0, 0), bevel=.03, parent=None, rot=None, uvscale=None, seg=2):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts: v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
    if bevel: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(bevel, min(size) * .45), segments=seg, affect='EDGES', profile=.5)
    uvl = bm.loops.layers.uv.new('UV'); s = uvscale or 1
    for f in bm.faces:
        n = f.normal; ax = max(range(3), key=lambda i: abs(n[i]))
        for l in f.loops:
            c = l.vert.co; l[uvl].uv = ((c.y if ax == 0 else c.x) * s, (c.y if ax == 2 else c.z) * s)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); me.materials.append(m); shade(me, 35)
    ob = bpy.data.objects.new(name, me); ob.location = loc
    if rot: ob.rotation_euler = rot
    return link(ob, parent)


def ball(name, r, m, loc=(0, 0, 0), scale=(1, 1, 1), parent=None, sub=3, rot=None):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=r)
    for v in bm.verts: v.co = Vector((v.co.x * scale[0], v.co.y * scale[1], v.co.z * scale[2]))
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); me.materials.append(m); me.shade_smooth()
    ob = bpy.data.objects.new(name, me); ob.location = loc
    if rot: ob.rotation_euler = rot
    return link(ob, parent)


def tube(name, pts, r, m, seg=10, parent=None, caps=True, loc=(0, 0, 0)):
    """tube along 3D points; r is a number or a list"""
    V, F = [], []; n = len(pts); P = [Vector(p) for p in pts]
    up = Vector((0, 0, 1)); prev = None
    for i, p in enumerate(P):
        t = (P[min(i + 1, n - 1)] - P[max(i - 1, 0)]).normalized()
        if prev is None:
            a = t.cross(up);  a = a.normalized() if a.length > 1e-3 else Vector((1, 0, 0))
        else:
            a = (prev - t * prev.dot(t)).normalized()
        prev = a; b = t.cross(a); rr = r[i] if isinstance(r, (list, tuple)) else r
        for k in range(seg):
            q = 2 * pi * k / seg; V.append(tuple(p + a * cos(q) * rr + b * sin(q) * rr))
    for i in range(n - 1):
        for k in range(seg):
            F.append((i * seg + k, i * seg + (k + 1) % seg, (i + 1) * seg + (k + 1) % seg, (i + 1) * seg + k))
    if caps:
        F.append(tuple(range(seg))[::-1]); F.append(tuple((n - 1) * seg + k for k in range(seg)))
    UV = [(k / seg, i / (n - 1) * 2) for i in range(n) for k in range(seg)]
    return mesh_obj(name, V, F, m, UV, 50, parent, loc)


def capsule(name, a, b, ra, rb, m, parent=None, seg=14):
    a, b = Vector(a), Vector(b); d = b - a; pts, rs = [], []
    for i in range(6):
        q = pi / 2 * i / 5; pts.append(a - d.normalized() * ra * cos(q)); rs.append(max(ra * sin(q), 1e-3))
    for i in range(6):
        q = pi / 2 * (1 - i / 5); pts.append(b + d.normalized() * rb * cos(q)); rs.append(max(rb * sin(q), 1e-3))
    return tube(name, pts, rs, m, seg, parent)


def join(obs, name):
    dg = bpy.context.view_layer; dg.update()
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs: o.select_set(True)
    dg.objects.active = obs[0]; bpy.ops.object.join(); o = dg.objects.active; o.name = name; o.data.name = name
    return o


def fuse(obs, name, voxel=.045, smooth=8, dec=None):
    """merge parts into one soft porcelain body"""
    o = join(obs, name)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)   # origin back to zero, children keep their coordinates
    a = o.modifiers.new('r', 'REMESH'); a.mode = 'VOXEL'; a.voxel_size = voxel; a.use_smooth_shade = True
    b = o.modifiers.new('s', 'SMOOTH'); b.factor = .5; b.iterations = smooth
    if dec:
        c = o.modifiers.new('d', 'DECIMATE'); c.ratio = dec
    bpy.context.view_layer.objects.active = o
    for md in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=md.name)
    o.data.shade_smooth()
    return o


# ------------------------------------------------------------------ plate and ground
def plate(key, parent=None):
    prof = spline([(0, .02), (3.35, .02), (3.62, .09), (3.95, .27), (4.65, .55), (4.93, .66), (5.0, .64)], 4) + [(4.97, .58), (4.65, .43), (3.9, .12), (3.5, -.1), (3.35, -.24), (3.05, -.26), (3.0, -.12), (0, -.12)]
    return lathe('Plate', prof, mat('white', .16, 'plate_' + key), 96, uv='top', parent=parent, smooth=40)


def ground(m, r=3.02, h=.3, parent=None, bumps=0, seed=1, side=None):
    prof = [(0, h)] + [(r * k / 9, h) for k in range(1, 9)] + [(r * .965, h), (r * .985, h - .012)]
    g = lathe('Ground', prof, m, 72, uv='top', parent=parent, smooth=50)
    if side: lathe('GroundS', [(r * .985, h - .012), (r * .999, h - .035), (r * .999, .03)], side, 72, uvs=(16, .3), parent=g, smooth=50)      # a cut of the soil, like a slice of cake
    if bumps:
        rng = random.Random(seed); hs = [(rng.uniform(-2.4, 2.4), rng.uniform(-2.4, 2.4), rng.uniform(.5, 1.1), rng.uniform(.4, 1)) for _ in range(9)]
        for v in g.data.vertices:
            if v.co.z > h - .02:
                rr = math.hypot(v.co.x, v.co.y); fall = max(0, 1 - (rr / (r * .93)) ** 4)
                v.co.z += bumps * fall * sum(a * math.exp(-((v.co.x - x) ** 2 + (v.co.y - y) ** 2) / s ** 2) for x, y, s, a in hs)
        g.data.update()
    return g


# ------------------------------------------------------------------ architecture
DOME = [(1.0, 0), (1.07, .16), (1.06, .38), (.95, .68), (.72, .98), (.42, 1.22), (.16, 1.38), (.05, 1.47), (0, 1.5)]


def dome(r, loc, m, ribs=(24, .09), drum=None, drum_m=None, parent=None, finial=True, h=1.0, seg=96, name='Dome'):
    x, y, z = loc
    if drum:
        lathe(name + 'Drum', [(r * .93, 0), (r * .93, drum), (r * 1.02, drum), (r * 1.02, drum + .05), (0, drum + .05)], drum_m or mat('w', .3, 'tiles'), 40, uvs=(6, .8), parent=parent, loc=loc)
        z += drum + .04
    p = [(a * r, b * r * h) for a, b in spline(DOME, 4)]
    d = lathe(name, p, m, seg, ribs, parent=parent, loc=(x, y, z), smooth=0 if not ribs else 60)
    if not ribs: d.data.shade_smooth()
    if finial:
        t = z + 1.47 * r * h
        tube('Finial', [(x, y, t - .02), (x, y, t + r * .34)], [r * .035, r * .012], mat('gold', .25, metal=.0), 8, parent)
        ball('FinialBall', r * .075, mat('gold', .25), (x, y, t + r * .12), parent=parent, sub=2)
    return d


def arch_y(t, rise):
    t = min(1, abs(t)); return rise * ((1 - t) ** .5 * .72 + (1 - t) * .28)


def portal(w, h, d, aw, spring, rise, front, inner, loc=(0, 0, 0), parent=None, rot=0, trim=None, uvs=.55, n=14, name='Portal', door=True):
    """pishtaq: a tall frame with a pointed arch and a deep niche. The front looks to -Y"""
    e = empty(name, loc, parent); e.rotation_euler = (0, 0, rot)
    xs = [-w / 2, -aw / 2] + [-aw / 2 + aw * i / n for i in range(1, n)] + [aw / 2, w / 2]
    V, F = [], []

    def quad(a, b, c, dd): i = len(V); V.extend([a, b, c, dd]); F.append((i, i + 1, i + 2, i + 3))
    bot = lambda i: 0 if i in (0, len(xs) - 1) else spring + arch_y(xs[i] / (aw / 2), rise)
    for i in range(len(xs) - 1):
        x0, x1 = xs[i], xs[i + 1]
        if i == 0 or i == len(xs) - 2: b0 = b1 = 0
        else: b0, b1 = spring + arch_y(x0 / (aw / 2), rise), spring + arch_y(x1 / (aw / 2), rise)
        quad((x0, 0, b0), (x1, 0, b1), (x1, 0, h), (x0, 0, h)); quad((x1, d, b1), (x0, d, b0), (x0, d, h), (x1, d, h))
        quad((x0, 0, h), (x1, 0, h), (x1, d, h), (x0, d, h))
        if 0 < i < len(xs) - 2: quad((x0, d, b0), (x1, d, b1), (x1, 0, b1), (x0, 0, b0))
    for s in (-1, 1):
        quad((s * w / 2, 0, 0), (s * w / 2, d, 0), (s * w / 2, d, h), (s * w / 2, 0, h))
        quad((s * aw / 2, 0, 0), (s * aw / 2, d, 0), (s * aw / 2, d, spring), (s * aw / 2, 0, spring))
    mesh_obj(name + 'Frame', V, F, front, lambda fi, vi, c: ((c.x + c.y) * uvs + .5, c.z * uvs), 30, e)
    box(name + 'Back', (aw * 1.04, .06, spring + rise), inner, (0, d * .82, (spring + rise) / 2), .0, e, uvscale=uvs)
    if w > .5: box(name + 'Cap', (w * 1.03, d * 1.04, .035 * max(w, .8)), trim or front, (0, d / 2, h + .012), .006, e, seg=1)
    if door:
        lathe_door = [(-.5, 0), (.5, 0)] + [(.5 * cos(a), 1.0 + arch_y(cos(a), .42)) for a in [pi * k / 10 for k in range(11)]]
        s = aw * .42; V = [(x * s, d * .82 - .035, z * s) for x, z in lathe_door]
        mesh_obj(name + 'Door', V, [tuple(range(len(V)))], mat('deep', .5), None, 0, e)
    if trim:
        t = .05 * w
        for s in (-1, 1): box(name + 'Trim', (t, .05, h), trim, (s * (w / 2 - t / 2), -.02, h / 2), .012, e)
        box(name + 'Trim', (w - 2 * t, .05, t), trim, (0, -.02, h - t / 2), .012, e)
        pts = [(-aw / 2 - .03, -.02, 0)] + [(aw / 2 * q * 1.06, -.02, spring + arch_y(q, rise) + .03) for q in [-1 + 2 * k / 20 for k in range(21)]] + [(aw / 2 + .03, -.02, 0)]
        tube(name + 'ArchTrim', pts, .028 * w ** .5, trim, 6, e)
    return e


def minaret(r0, r1, h, m, loc, top_m, parent=None, cap='lantern', name='Minaret', seg=36):
    """tapered tower with ornamented belts"""
    e = empty(name, loc, parent)
    lathe(name + 'Body', [(r0, 0), (r1, h)], m, seg, parent=e, smooth=60)
    if cap == 'lantern':
        lathe(name + 'Cornice', spline([(r1, h - .02), (r1 * 1.1, h + .06), (r1 * 1.45, h + .17), (r1 * 1.5, h + .22)], 3) + [(r1 * 1.5, h + .26), (0, h + .26)], top_m, seg, parent=e)
        for k in range(8):
            a = 2 * pi * k / 8; tube(name + 'Col', [(r1 * 1.05 * cos(a), r1 * 1.05 * sin(a), h + .24), (r1 * 1.05 * cos(a), r1 * 1.05 * sin(a), h + .24 + r1 * 1.9)], r1 * .13, mat('clay', .6), 6, e)
        zz = h + .24 + r1 * 1.9
        lathe(name + 'Roof', [(r1 * 1.35, zz), (r1 * 1.35, zz + .06), (r1 * 1.05, zz + .1)] + [(r1 * 1.02 * cos(q), zz + .1 + r1 * 1.15 * sin(q)) for q in [pi / 2 * i / 7 for i in range(8)]], top_m, seg, parent=e)
        ball(name + 'Tip', r1 * .16, mat('gold', .25), (0, 0, zz + .12 + r1 * 1.25), parent=e, sub=2)
    return e


def tree(loc, s=1, kind='round', parent=None, seed=0, m=None):
    rng = random.Random(seed); e = empty('Tree', loc, parent); e.scale = (s, s, s); w = mat('wood', .7)
    if kind == 'poplar':
        tube('Trunk', [(0, 0, 0), (0, 0, .5)], [.05, .035], w, 7, e)
        lathe('Crown', spline([(0, .28), (.17, .42), (.23, .8), (.18, 1.35), (.07, 1.8), (0, 1.95)], 3), m or mat('leaf', .55), 14, parent=e, smooth=80)
    else:
        tube('Trunk', [(0, 0, 0), (.03, .02, .3), (-.02, 0, .62)], [.085, .06, .045], w, 8, e)
        for k in range(5):
            a = k * 2.4 + rng.random(); q = .0 if k == 0 else .25
            ball('Crown', rng.uniform(.27, .36) if k else .4, m or mat('leaf' if k % 2 else 'leaf2', .55), (q * cos(a), q * sin(a), .88 + rng.uniform(-.1, .14) + (.12 if k == 0 else 0)), (1, 1, .86), e, 2)
    return e


def bush(loc, s=1, parent=None, seed=0, name='leaf2'):
    rng = random.Random(seed); e = empty('Bush', loc, parent); e.scale = (s, s, s)
    for k in range(4): ball('B', rng.uniform(.1, .17), mat(name, .6), (rng.uniform(-.14, .14), rng.uniform(-.14, .14), .09), (1, 1, .8), e, 2)
    return e


# ------------------------------------------------------------------ export and render
def descend(o):
    out = [o]
    for c in o.children: out += descend(c)
    return out


def merge_static(root, keep=()):
    """join children that share a material so the browser gets few draw calls; objects under names in keep stay apart"""
    bpy.context.view_layer.update()
    groups = {}
    skip = set()
    for o in descend(root):
        if o.name.split('.')[0] in keep: skip.update(descend(o))
    for o in descend(root):
        if o.type == 'MESH' and o not in skip and len(o.data.materials) == 1:
            for md in list(o.modifiers): bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier=md.name)
            groups.setdefault(o.data.materials[0].name, []).append(o)
    for name, obs in groups.items():
        for o in obs:
            if o.data.users > 1: o.data = o.data.copy()
            mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = mw
        bpy.ops.object.select_all(action='DESELECT')
        for o in obs:
            o.select_set(True)
            for l in o.data.uv_layers: l.name = 'UV'
        bpy.context.view_layer.objects.active = obs[0]
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        if len(obs) > 1: bpy.ops.object.join()
        j = bpy.context.view_layer.objects.active; j.name = 'S_' + name.replace('.', '_'); j.parent = root
    while True:                          # empty groups go away from the leaves to the root
        E = [x for x in descend(root) if x.type == 'EMPTY' and x is not root and x not in skip and not x.children]
        if not E: break
        for o in E: bpy.data.objects.remove(o)
    for k in [x for x in skip if x.name.split('.')[0] in keep]:      # a moving node keeps one mesh per material
        g = {}; inner = set()
        for q in descend(k):
            if q is not k and q.name.split('.')[0] in keep: inner.update(descend(q))            # a moving part of a moving thing
        for o in descend(k):
            if o in inner: continue
            if o.type == 'MESH' and len(o.data.materials) == 1: g.setdefault(o.data.materials[0].name, []).append(o)
        kn = k.name; inv = k.matrix_world.inverted()
        for name, obs in g.items():
            for o in obs:
                if o.data.users > 1: o.data = o.data.copy()
                for md in list(o.modifiers): bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier=md.name)
                mw = inv @ o.matrix_world; o.parent = None; o.matrix_world = mw
                for l in o.data.uv_layers: l.name = 'UV'
            bpy.ops.object.select_all(action='DESELECT')
            for o in obs: o.select_set(True)
            bpy.context.view_layer.objects.active = obs[0]; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
            if len(obs) > 1: bpy.ops.object.join()
            j = bpy.context.view_layer.objects.active; j.name = kn + '_' + name.replace('.', '_'); j.parent = k; j.matrix_parent_inverse.identity(); j.matrix_basis.identity()
        for o in [x for x in descend(k) if x.type == 'EMPTY' and x is not k and x not in inner and not x.children]: bpy.data.objects.remove(o)


def export(root, path, anim=False, colours='MATERIAL'):
    bpy.ops.object.select_all(action='DESELECT')
    for o in descend(root): o.select_set(True)
    kw = dict(filepath=path, export_format='GLB', use_selection=True, export_yup=True, export_apply=True, export_animations=anim, export_attributes=True, export_vertex_color=colours, export_all_vertex_colors=False, export_active_vertex_color_when_no_material=False)
    if anim: kw.update(export_animation_mode='NLA_TRACKS', export_force_sampling=True, export_optimize_animation_size=True)
    bpy.ops.export_scene.gltf(**kw)
    print('GLB', os.path.basename(path), round(os.path.getsize(path) / 1024), 'KB', flush=True)


def studio(bg='12A0A6', strength=.75, sun=3.2, sun_rot=(48, 8, -38), engine='BLENDER_EEVEE', samples=24, res=(640, 640), transparent=False, sky='DDEFF2'):
    sc = bpy.context.scene
    w = bpy.data.worlds.new('W'); sc.world = w; w.use_nodes = True; nt = w.node_tree
    bgn = nt.nodes['Background']; bgn.inputs[0].default_value = srgb(sky); bgn.inputs[1].default_value = strength
    if not transparent:                      # the camera sees the flat page colour, objects are lit by a soft sky
        lp = nt.nodes.new('ShaderNodeLightPath'); mx = nt.nodes.new('ShaderNodeMixShader'); b2 = nt.nodes.new('ShaderNodeBackground')
        b2.inputs[0].default_value = srgb(bg); b2.inputs[1].default_value = 1
        nt.links.new(lp.outputs['Is Camera Ray'], mx.inputs[0]); nt.links.new(bgn.outputs[0], mx.inputs[1]); nt.links.new(b2.outputs[0], mx.inputs[2])
        nt.links.new(mx.outputs[0], nt.nodes['World Output'].inputs[0])
    l = bpy.data.lights.new('Sun', 'SUN'); l.energy = sun; l.angle = radians(7); l.color = (1, .95, .86)
    o = link(bpy.data.objects.new('Sun', l)); o.rotation_euler = tuple(radians(a) for a in sun_rot)
    l2 = bpy.data.lights.new('Fill', 'AREA'); l2.energy = 260; l2.size = 9; l2.color = (.8, .93, 1)
    o2 = link(bpy.data.objects.new('Fill', l2)); o2.location = (-9, -5, 7); o2.rotation_euler = (Vector((0, 0, 1)) - o2.location).to_track_quat('-Z', 'Y').to_euler()
    sc.render.engine = engine; sc.render.resolution_x, sc.render.resolution_y = res; sc.render.film_transparent = transparent
    if engine == 'BLENDER_EEVEE':
        sc.eevee.taa_render_samples = samples
        for k, v in dict(use_raytracing=True, use_shadows=True, shadow_ray_count=2, shadow_step_count=6, use_fast_gi=True).items():
            try: setattr(sc.eevee, k, v)
            except Exception: pass
    else:
        sc.cycles.device = 'CPU'; sc.cycles.samples = samples; sc.cycles.use_denoising = True
    for vt in ('Khronos PBR Neutral', 'Standard'):
        try: sc.view_settings.view_transform = vt; break
        except Exception: pass
    return sc


def camera(loc, target, lens=50, ortho=None):
    c = bpy.data.cameras.new('Cam'); c.lens = lens
    if ortho: c.type = 'ORTHO'; c.ortho_scale = ortho
    o = link(bpy.data.objects.new('Cam', c)); o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.scene.camera = o
    return o


def fit(root, pad=.05):
    """zoom and shift the camera so that the model fills a square picture"""
    from bpy_extras.object_utils import world_to_camera_view as w2c
    sc = bpy.context.scene; cam = sc.camera; bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); P = []; cam.data.shift_x = cam.data.shift_y = 0
    for o in descend(root):
        if o.type == 'MESH': e = o.evaluated_get(dg); m = e.to_mesh(); P += [w2c(sc, cam, e.matrix_world @ v.co) for v in list(m.vertices)[::2]]; e.to_mesh_clear()
    x0, x1, y0, y1 = min(p.x for p in P), max(p.x for p in P), min(p.y for p in P), max(p.y for p in P); s = max(x1 - x0, y1 - y0) / (1 - 2 * pad); cam.data.lens /= s; cam.data.shift_x = ((x0 + x1) / 2 - .5) / s; cam.data.shift_y = ((y0 + y1) / 2 - .5) / s


def shot(path, webp=False):
    sc = bpy.context.scene; s = sc.render.image_settings
    s.file_format = 'WEBP' if webp else 'PNG'; s.color_mode = 'RGBA' if sc.render.film_transparent else 'RGB'
    if webp: s.quality = 88
    sc.render.filepath = path; bpy.ops.render.render(write_still=True); print('SHOT', os.path.basename(path), flush=True)
