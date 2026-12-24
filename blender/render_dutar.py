"""The dutar of the listening trainer, without strings: the page draws them, because they tremble.
usage: blender -b --factory-startup --python render_dutar.py -- OUT_DIR [width] [samples]   prints where the strings go, as parts of the picture"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fl_cities import *
from bpy_extras.object_utils import world_to_camera_view
a = sys.argv[sys.argv.index('--') + 1:]; out = a[0]; W = int(a[1]) if len(a) > 1 else 1600; smp = int(a[2]) if len(a) > 2 else 96
reset(); r = empty('Dutar')
light, dark, red = mat('w1', .32, col='D9954A'), mat('w2', .32, col='8A4A20'), mat('w3', .35, col='6A3214'); top = mat('w4', .42, col='F0CF95'); bone, ink = mat('ivory', .3), mat('deep', .3)
NUT, BR, END, JO = -2.62, 3.42, 4.12, 1.55
def grain(m, c1, c2, k=9, dist=5):
    """long fibres of wood along the instrument"""
    nt = m.node_tree; b = nt.nodes['Principled BSDF']; tc, mp, nz, rp = (nt.nodes.new('ShaderNode' + n) for n in ('TexCoord', 'Mapping', 'TexNoise', 'ValToRGB'))
    mp.inputs['Scale'].default_value = (.32, k, k); nz.inputs['Scale'].default_value = 2.2; nz.inputs['Detail'].default_value = 6; nz.inputs['Distortion'].default_value = .35
    e = rp.color_ramp.elements; e[0].position, e[1].position = .36, .68; e[0].color, e[1].color = srgb(c1), srgb(c2)
    nt.links.new(tc.outputs['Object'], mp.inputs[0]); nt.links.new(mp.outputs[0], nz.inputs[0]); nt.links.new(nz.outputs[0], rp.inputs[0]); nt.links.new(rp.outputs[0], b.inputs['Base Color']); b.inputs['Coat Weight'].default_value = .5; b.inputs['Coat Roughness'].default_value = .12
grain(light, 'C07A32', 'E8AE64'); grain(dark, '6E3513', '9A5626'); grain(red, '56260D', '86431C', 16); grain(top, 'E2B873', 'F7DEAE', 11)
def topz(x, y): i = min(range(len(P)), key=lambda q: abs(P[q][0] - x)); w = P[i][1]; q = min(1, abs(y) / w); return .012 + .055 * (1 - q * q) * min(1, w / .5)

# the bowl: nine staves of two kinds of wood
P = spline([(JO, .12, 0), (1.95, .27, 0), (2.35, .5, 0), (2.8, .71, 0), (3.25, .8, 0), (3.65, .72, 0), (3.95, .47, 0), (4.09, .2, 0), (END, .02, 0)], 6); P = [(p[0], max(.02, p[1])) for p in P]; S = 54
for odd, m in ((0, light), (1, dark)):
    V = [(x, -w * cos(pi * j / S), -w * .98 * sin(pi * j / S)) for x, w in P for j in range(S + 1)]; F = [(i * (S + 1) + j, i * (S + 1) + j + 1, (i + 1) * (S + 1) + j + 1, (i + 1) * (S + 1) + j) for i in range(len(P) - 1) for j in range(S) if (j // 6) % 2 == odd]; mesh_obj('Bowl', V, F, m, None, 50, r)
# the soundboard is slightly raised, with small holes and a rim of bone and dark wood
R = 7; V, F = [], []
for i, (x, w) in enumerate(P):
    for j in range(2 * R + 1): q = j / R - 1; V.append((x, q * w, .012 + .055 * (1 - q * q) * min(1, w / .5)))
F = [(i * (2 * R + 1) + j, (i + 1) * (2 * R + 1) + j, (i + 1) * (2 * R + 1) + j + 1, i * (2 * R + 1) + j + 1) for i in range(len(P) - 1) for j in range(2 * R)]; mesh_obj('Top', V, F, top, None, 60, r)
def along(step):
    L = [(x, s * w) for s in (-1, 1) for x, w in (P if s < 0 else P[::-1])]; acc, k = 0, 0
    for (x0, y0), (x1, y1) in zip(L, L[1:]):
        d = math.hypot(x1 - x0, y1 - y0)
        while acc <= d and d > 0: yield k, x0 + (x1 - x0) * acc / d, y0 + (y1 - y0) * acc / d, math.atan2(y1 - y0, x1 - x0); k += 1; acc += step
        acc -= d
for k, x, y, q in along(.092): box('Rim', (.094, .05, .05), bone if k % 2 else ink, (x, y * .985, .012), .006, r, (0, 0, q), seg=1)
for x, y in [(2.62, 0)] + [(2.62 + .15 * cos(pi * q / 3), .15 * sin(pi * q / 3)) for q in range(6)]:
    lathe('Hole', [(0, .007), (.03, .007), (.032, 0)], ink, 18, parent=r, loc=(x, y, topz(x, y))); lathe('HoleR', [(.03, 0), (.034, .012), (.046, .012), (.05, 0)], bone, 22, parent=r, loc=(x, y, topz(x, y)))
# the neck with inlay and gut frets; the frets stand where the tempered scale needs them
def neck(x0, x1, w0, w1, h, m, n=10, z=.075): V = [(x, -w * cos(pi * j / n), z - h * sin(pi * j / n) ** .8) for x, w in ((x0, w0), (x1, w1)) for j in range(n + 1)]; k = n + 1; mesh_obj('Neck', V, [(j, j + 1, k + j + 1, k + j) for j in range(n)] + [(0, k, 2 * k - 1, k - 1), tuple(range(k)), tuple(range(2 * k - 1, k - 1, -1))], m, None, 40, r)
neck(-2.72, 1.72, .088, .118, .2, red); neck(-3.42, -2.71, .062, .088, .15, red, z=.0752)
L = BR - NUT; fr = [NUT + L * (1 - 2 ** (-k / 12)) for k in range(1, 18)]
for x in fr: w = .088 + (x + 2.72) / 4.44 * .03; tube('Fret', [(x, -w - .008, .02), (x, -w - .006, .078), (x, -w * .5, .087), (x, w * .5, .087), (x, w + .006, .078), (x, w + .008, .02)], .0115, mat('fr', .4, col='F6E7C0'), 6, r)
for i, (x0, x1) in enumerate(zip([NUT] + fr, fr)):
    if i in (2, 4, 6, 8, 11): x = (x0 + x1) / 2; mesh_obj('Loz', [(x - .055, 0, .0775), (x, -.036, .0775), (x + .055, 0, .0775), (x, .036, .0775)], [(0, 1, 2, 3)], bone, None, 0, r)
for k in range(9):
    for s in (-1, 1): x = 1.3 + .05 * k; mesh_obj('Tri', [(x, s * .112, .0785), (x + .05, s * .112, .0785), (x + .025, s * .05, .0785)], [(0, 1, 2) if s < 0 else (0, 2, 1)], bone if k % 2 else mat('turq', .3), None, 0, r)
box('Nut', (.035, .19, .06), bone, (NUT, 0, .09), .008, r); box('Bridge', (.05, .34, .075), dark, (BR, 0, .1), .014, r); box('BridgeTop', (.022, .3, .014), bone, (BR, 0, .142), .004, r)
lathe('Pin', [(0, 0), (.05, 0), (.062, .05), (.03, .09), (.055, .15), (0, .19)], ink, 20, parent=r, loc=(END - .02, 0, -.03)).rotation_euler = (0, radians(90), 0)
# two pegs, one from above and one from the side, and a silk tassel
peg = [(0, 0), (.024, 0), (.03, .22), (.05, .27), (.035, .32), (.095, .4), (.1, .46), (.05, .51), (0, .52)]
lathe('Peg', peg, light, 24, parent=r, loc=(-3.22, 0, .05)); lathe('Peg', peg, light, 24, parent=r, loc=(-2.98, -.05, .0)).rotation_euler = (radians(90), 0, 0)
ball('Fin', .085, bone, (-3.46, 0, .02), (1.1, 1, 1), r)
for i, c in enumerate(('anor', 'cobalt', 'saffron')):
    b = 1.9 + .62 * i; pts = spline([(-3.43, -.02, .0), (-3.5 - .03 * i, -.16, -.12), (-3.42 + .1 * i, -.34 - .05 * i, -.34), (-3.4 + .13 * i, -.5 - .07 * i, -.56)], 6); tube('Cord', pts, .013, mat(c, .6), 6, r); e = Vector(pts[-1])
    ball('Knot', .05, mat(c, .6), e, (1, 1, 1), r)
    for k in range(11): q = 2 * pi * k / 11; tube('Silk', [tuple(e + Vector((.024 * cos(q), .024 * sin(q), -.02))), tuple(e + Vector((.045 * cos(q) + .02, .035 * sin(q) - .09, -.13))), tuple(e + Vector((.055 * cos(q) + .03, .04 * sin(q) - .2, -.2)))], .0125, mat(c, .7), 5, r)
studio('12A0A6', res=(W, round(W * .33)), samples=smp, engine='CYCLES', transparent=True, strength=.95, sun=3.0, sun_rot=(38, -14, -30))
bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, -.8)); bpy.context.object.is_shadow_catcher = True
camera((.33, -8.4, 9.6), (.33, -.06, -.08), ortho=8.1); sc = bpy.context.scene; bpy.context.view_layer.update()
for n, p in (('nut', (NUT, 0, .125)), ('nut-', (NUT, -.042, .125)), ('bridge', (BR, 0, .15)), ('bridge-', (BR, -.06, .15)), ('end', (END, 0, .0)), ('peg', (-3.2, 0, .1)), ('peg-', (-2.98, -.02, .1))): v = world_to_camera_view(sc, sc.camera, Vector(p)); print('PT', n, round(v.x, 4), round(1 - v.y, 4))
shot(os.path.join(out, 'dutar.webp'), True)
