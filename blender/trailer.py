"""The film: Iks walks along the x axis past nine cities, Igrek draws the graph of each city's function.
usage: blender -b --python trailer.py -- OUT_DIR WIDTH SAMPLES frames   (frames: 12,200,470 or 1-480)"""
import sys, os, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fl_cities import *
a = sys.argv[sys.argv.index('--') + 1:]; out, W, SMP, fr = a[0], int(a[1]), int(a[2]), a[3]; BG = a[4] if len(a) > 4 else '1A3A9C'
D, N1, N2 = 11.6, 384, 480                 # spacing, start of the final camera move, end of the film
G_ = [lambda u: 5.0 + .8 * sin(1.7 * u), lambda u: 5.4 + .95 * u, lambda u: 5.9 + .5 * u, lambda u: 3.5 + 2.5 / (u + 3.15), lambda u: 4.0 + 1.35 * abs(u),
      lambda u: 3.7 + 1.95 * math.sqrt(max(0, u + 2.6)), lambda u: 8.7 - .68 * u * u, lambda u: 5.8 + .16 * u ** 3, lambda u: 5.0 + .55 * cos(1.8 * u)]


def path(x):
    """height of Igrek: the graph of the nearest city, blended smoothly between neighbours"""
    i = max(0, min(8, int(math.floor(x / D + .5)))); u = (x - i * D) / 1.62
    if abs(u) <= 2.6: return G_[i](u)
    j = i + (1 if u > 0 else -1)
    if j < 0 or j > 8: return G_[i](2.6 if u > 0 else -2.6)
    lo, hi = min(i, j), max(i, j); y0, y1 = G_[lo](2.6), G_[hi](-2.6); x0, x1 = lo * D + 2.6 * 1.62, hi * D - 2.6 * 1.62
    t = (x - x0) / (x1 - x0); t = t * t * (3 - 2 * t); return y0 + (y1 - y0) * t


reset(); sc = bpy.context.scene
for i, k in enumerate(CITIES):
    root, keep, poster = CITIES[k](); p = empty('Poster_' + k); poster(p); merge_static(root, ()); (k != 'raboti') and merge_static(p, ()); pl = finish(root, (p,)); top = empty('Top_' + k, (i * D, 0, .27))
    for o in (root, p, pl): o.parent = top
YA = -6.3
tm = mat('table', 1, col='17318C'); tm.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value = 0; box('Table', (1400, 1400, .2), tm, (60, 60, -.1), 0)
gm = mat('grid', 1, col='4C68C4'); gr = empty('Grid')
nt = gm.node_tree; ge = nt.nodes.new('ShaderNodeNewGeometry'); sx = nt.nodes.new('ShaderNodeSeparateXYZ'); mr = nt.nodes.new('ShaderNodeMapRange'); mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'
mr.inputs['From Min'].default_value = 6; mr.inputs['From Max'].default_value = 60; nt.links.new(ge.outputs['Position'], sx.inputs[0]); nt.links.new(sx.outputs['Y'], mr.inputs['Value']); nt.links.new(mr.outputs[0], mx.inputs[0]); mx.inputs[6].default_value = srgb('4C68C4'); mx.inputs[7].default_value = srgb('17318C'); nt.links.new(mx.outputs[2], nt.nodes['Principled BSDF'].inputs['Base Color']); nt.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value = 0   # the grid melts into the table far away
for i in range(-14, 76): box('g', (.035, 90, .01), gm, (i * 2, 15, .004), 0, gr)
for j in range(-12, 28): box('g', (190, .035, .01), gm, (50, j * 2 + YA % 2, .004), 0, gr)
wm = mat('white', .4); box('Axis', (190, .11, .03), wm, (50, YA, .012), 0, gr)
for i in range(-10, 72): box('t', (.06, .5 if i % 5 else .9, .03), wm, (i * 2, YA, .012), 0, gr)
merge_static(gr, ())
X0, X1 = -8.5, 8 * D + 13
c = iks(); animate_iks(c); merge_rigid(c['root']); play(c['root'], 'Walk'); c['root'].scale = (1.35,) * 3
s = igrek(); animate_igrek(s); merge_rigid(s['root']); play(s['root'], 'Fly'); s['root'].scale = (1.25,) * 3
for o in descend(c['root']):               # quick steps
    if o.animation_data:
        for tr in o.animation_data.nla_tracks:
            for st in tr.strips: st.scale = .62
xs = lambda f: X0 + (X1 - X0) * (f - 1) / (N2 - 1)
for f in range(1, N2 + 1, 2):
    x = xs(f); c['root'].location = (x, YA, .03); c['root'].keyframe_insert('location', frame=f)
    s['root'].location = (x, YA, path(x)); s['root'].keyframe_insert('location', frame=f)
    s['root'].rotation_euler = (0, -math.atan((path(x + .2) - path(x - .2)) / .4) * .5, 0); s['root'].keyframe_insert('rotation_euler', frame=f)
cu = bpy.data.curves.new('Trail', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = .105; cu.bevel_resolution = 3; sp = cu.splines.new('POLY'); n = 900; sp.points.add(n - 1)
xe = xs(N2)
for i in range(n): x = X0 - 2 + (xe - X0 + 2) * i / (n - 1); sp.points[i].co = (x, YA, path(x), 1)
cu.materials.append(mat('anor', .22)); tr = link(bpy.data.objects.new('Trail', cu)); cu.bevel_factor_mapping_end = 'SPLINE'
L = [0]
for i in range(1, n): L.append(L[-1] + math.dist(sp.points[i].co[:3], sp.points[i - 1].co[:3]))
for f in range(1, N2 + 1, 2):
    q = (xs(f) - .35 - (X0 - 2)) / (xe - X0 + 2) * (n - 1); q = max(1, min(n - 1, q)); cu.bevel_factor_end = L[int(q)] / L[-1]; cu.keyframe_insert('bevel_factor_end', frame=f)
thread = tube('Thread', [(0, 0, 0), (0, 0, 1)], .018, mat('saffron', .4, emit=.5), 6)     # the ordinate that ties them together
for f in range(1, N2 + 1, 2): x = xs(f); thread.location = (x, YA, 2.75); thread.scale = (1, 1, max(.05, path(x) - 2.95)); thread.keyframe_insert('location', frame=f); thread.keyframe_insert('scale', frame=f)
# the formula of the city rises behind it letter by letter while Iks walks past
FT = [bpy.data.fonts.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'font', n)) for n in ('stix-italic.ttf', 'stix.ttf')]
FORM = ['y = f(x)', 'y = kx', 'y = kx + b', 'y = k/x', 'y = |x|', 'y = √x', 'y = ax²', 'y = x³', 'S(t)']
ink = mat('formula', .5, col='FFFFFF', emit=.12); ed = bpy.context.preferences.edit


def formula(i, txt, size=5.8, y=19, up=2.2):
    """letters are italic, signs are upright; a fraction and a root are built by hand"""
    G, x, k = [], 0, 0
    def put(ch, x0, z=0, s=1):
        cu = bpy.data.curves.new('F', 'FONT'); cu.font = FT[0 if ch.isalpha() else 1]; cu.body = ch; cu.size = size * s; cu.extrude = .16; cu.bevel_depth = .025; cu.resolution_u = 6; o = link(bpy.data.objects.new('F', cu)); o.rotation_euler = (radians(90), 0, 0); cu.materials.append(ink)
        bpy.context.view_layer.update(); b = [v[0] for v in o.bound_box]; o['p'] = (x0 - min(b), z); G.append([o]); return x0 + max(b) - min(b)
    while k < len(txt):
        ch = txt[k]
        if ch == ' ': x += .2 * size
        elif txt[k + 1:k + 2] == '/':
            a = put(ch, x, .37 * size, .76); n = len(G) - 1; b = put(txt[k + 2], x, -.19 * size, .76); w = max(a, b) - x + .16 * size
            for o, e in ((G[n][0], a), (G[n + 1][0], b)): o['p'] = (o['p'][0] + (w - (e - x)) / 2, o['p'][1])
            br = box('F', (w, .32, .055 * size), ink, (0, 0, 0), .01); br['p'] = (x + w / 2, .25 * size); G[n] += G.pop() + [br]; x += w + .07 * size; k += 2
        elif ch == '√':
            h = .64 * size; a = put(txt[k + 1], x + .47 * size); t_ = tube('F', [(0, 0, .3 * size), (.09 * size, 0, .34 * size), (.22 * size, 0, 0), (.44 * size, 0, h), (a - x + .1 * size, 0, h)], .026 * size, ink, 6); t_['p'] = (x, 0); G[-1].append(t_); x = a + .14 * size; k += 1
        else: x = put(ch, x) + .035 * size
        k += 1
    fr_ = lambda q: 1 + (q - X0) / (X1 - X0) * (N2 - 1)
    for n, L_ in enumerate(G):
        for o in L_:
            px_, pz = o['p']; X_ = i * D + px_ - x / 2; keys = [(-1.7 * size, fr_(i * D - 6.6) + n * 1.6, 'BACK'), (pz + up, fr_(i * D - 3.9) + n * 1.6, 'BEZIER'), (pz + up, fr_(i * D + 4.6) + n, 'SINE'), (-1.7 * size + pz, fr_(i * D + 6.6) + n, 'BEZIER')]
            for z, f, m in keys: ed.keyframe_new_interpolation_type = m; o.location = (X_, y, z); o.keyframe_insert('location', frame=f)
    ed.keyframe_new_interpolation_type = 'BEZIER'


for i, q in enumerate(FORM): formula(i, q)
studio(BG, strength=1.0, sun=3.4, samples=SMP, res=(W, W * 9 // 16)); bpy.data.objects['Fill'].hide_render = True; sc.eevee.use_raytracing = False
cam = camera((0, -25, 10.5), (0, 0, 3.4), 36); cam.data.clip_end = 900
for f in range(1, N2 + 1, 2):
    q = max(0, (f - N1) / (N2 - N1)); q = q * q * (3 - 2 * q); x = xs(f); ang = radians(-90 + 62 * q); rad = 19.5 - 3.2 * q
    pos = Vector((x - .8 + rad * cos(ang) * (1 if q else 0), YA + rad * sin(ang), 10.4 - 4.2 * q)); tgt = Vector((x - .4 - 5.0 * q, YA * q, 3.7 - .75 * q))
    cam.location = pos; cam.rotation_euler = (tgt - pos).to_track_quat('-Z', 'Y').to_euler(); cam.keyframe_insert('location', frame=f); cam.keyframe_insert('rotation_euler', frame=f)
# the background takes the exact linear colour of the lit table, so there is no horizon line
import tempfile
sc.frame_set(200); sc.render.image_settings.file_format = 'OPEN_EXR'; sc.render.resolution_percentage = 12; q_ = os.path.join(tempfile.gettempdir(), 'fl_probe.exr'); sc.render.filepath = q_; bpy.ops.render.render(write_still=True)
im = bpy.data.images.load(q_); w_, h_ = im.size; i_ = (int(h_ * .82) * w_ + w_ // 2) * 4; px = list(im.pixels[i_:i_ + 3]); sc.render.resolution_percentage = 100
[n for n in sc.world.node_tree.nodes if n.type == 'BACKGROUND'][1].inputs[0].default_value = (*px, 1); print('TABLE', [round(x, 4) for x in px], flush=True)
sc.render.fps = 24; sc.render.image_settings.file_format = 'JPEG'; sc.render.image_settings.quality = 93
F = [f for part in fr.split(',') for f in (range(int(part.split('-')[0]), int(part.split('-')[1]) + 1) if '-' in part else [int(part)])]
for f in F:
    p = os.path.join(out, f'f{f:04d}.jpg')
    if os.path.exists(p): continue
    t = time.time(); sc.frame_set(f); sc.render.filepath = p; bpy.ops.render.render(write_still=True); print('FRAME', f, round(time.time() - t, 1), flush=True)
