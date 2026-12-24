"""The function machine of the laboratory: it stands on a low table, a number falls into the funnel, the answer rolls down the chute into the tray.
usage: blender -b --factory-startup --python fl_machine.py -- OUT_DIR export[,atlas,samples] | view:WIDTH:HEIGHT:SAMPLES[:T]   (T: transparent webp)"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fl_cities import *

KEEP = ('Body', 'GearA', 'GearB', 'GearC', 'Needle', 'Lever', 'Spring')     # moved by the browser, see src/three/machine.ts
FUN = (-.62, 0, 1.84)                                                        # foot of the funnel
WAY = [(1.18, -.1, 1.06), (1.56, -.12, .99), (2.0, -.34, .82), (2.24, -.8, .6), (2.16, -1.36, .4)]     # axis of the chute


def wheel(nm, r, teeth, loc, c, p, hub, d=.11):
    """a toothed wheel that stands in the plane of the picture"""
    g = empty(nm, loc, p); V = []; n = teeth * 4
    for y in (0, -d):
        for i in range(n): q = r * (.8 if i % 4 in (0, 3) else 1); a = 2 * pi * (i // 4 + (.0, .16, .44, .6)[i % 4]) / teeth; V.append((q * cos(a), y, q * sin(a)))
    F = [tuple(range(n - 1, -1, -1)), tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    o = mesh_obj(nm + 'M', V, F, c, None, 25, g); b = o.modifiers.new('b', 'BEVEL'); b.width = .012; b.segments = 1; b.limit_method = 'ANGLE'
    rx(lathe('Rim', [(r * .7, 0), (r * .7, .014), (r * .62, .014), (r * .62, 0)], hub, 36, parent=g, loc=(0, -d + .002, 0)))
    rx(lathe('Hub', [(0, .05), (r * .2, .05), (r * .27, .02), (r * .27, -.01)], hub, 24, parent=g, loc=(0, -d, 0))); ball('Bolt', r * .1, mat('gold', .25), (0, -d - .05, 0), (1, .5, 1), g, 2)
    for k in range(6): a = 2 * pi * k / 6 + .3; rx(lathe('Eye', [(0, .004), (r * .085, .004), (r * .1, -.004)], mat('deep', .4), 14, parent=g, loc=(r * .45 * cos(a), -d, r * .45 * sin(a))))
    return g


def gutter(pts, r, t, c, p, n=14):
    """half a pipe along a path"""
    P = [Vector(q) for q in spline(pts, 8)]; V = []; L = len(P)
    for i, q in enumerate(P):
        d = (P[min(i + 1, L - 1)] - P[max(i - 1, 0)]).normalized(); s = d.cross(Vector((0, 0, 1))).normalized(); u = s.cross(d)
        for k in range(n + 1): a = pi + pi * k / n; V.append(tuple(q + s * (r * cos(a)) + u * (r * sin(a))))
    o = mesh_obj('Gutter', V, [(i * (n + 1) + k, i * (n + 1) + k + 1, (i + 1) * (n + 1) + k + 1, (i + 1) * (n + 1) + k) for i in range(L - 1) for k in range(n)], c, None, 60, p); m = o.modifiers.new('s', 'SOLIDIFY'); m.thickness = t; m.offset = -1
    for sgn in (0, n): tube('Edge', [V[i * (n + 1) + sgn] for i in range(L)], .03, mat('gold', .25), 8, p)
    return o


def letter(txt, size, loc, c, p, depth=.03):
    cu = bpy.data.curves.new('t', 'FONT'); cu.body = txt; cu.font = bpy.data.fonts.load(os.path.join(HERE, 'font', 'stix-italic.ttf'), check_existing=True); cu.size = size; cu.extrude = depth; cu.bevel_depth = .008; cu.resolution_u = 6; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'
    t = link(bpy.data.objects.new('L', cu), p); bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(t.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(t); me.materials.clear(); me.materials.append(c); o = link(bpy.data.objects.new('Letter', me), p); shade(me, 40)
    x = [v.co.x for v in me.vertices]; y = [v.co.y for v in me.vertices]; mx, my = (min(x) + max(x)) / 2, (min(y) + max(y)) / 2
    for v in me.vertices: v.co.x -= mx; v.co.y -= my
    o.location = loc; o.rotation_euler = (radians(90), 0, 0); return o


def machine3():
    r = empty('Machine'); b = empty('Body', (0, 0, .36), r); z0 = .36; L = lambda x, y, z: (x, y, z - z0)
    co, sf, tq, an, wh, gd, dk, dp = mat('cobalt', .18), mat('saffron', .22), mat('turq', .2), mat('anor', .22), mat('white', .22), mat('gold', .25), mat('dark', .5), mat('deep', .3)
    # body: a glazed box between two turquoise belts
    box('Case', (2.5, 1.25, 1.36), co, L(0, 0, 1.06), .17, b, seg=5); box('Lid', (2.16, 1.0, .16), tq, L(0, 0, 1.77), .07, b, seg=3); box('Sole', (2.2, 1.0, .1), dp, L(0, 0, .38), .04, b)
    for s in (-1, 1):
        box('Belt', (.17, 1.33, 1.2), tq, L(s * 1.03, 0, 1.06), .05, b, seg=3)
        for y in (-.672, .672): [ball('Rivet', .036, gd, L(s * 1.03, y, .6 + .23 * k), (1, .6, 1), b, 2) for k in range(5)]
    for z, m in ((.52, 'bannai'), (1.625, 'bannai')): box('Frieze', (1.84, .03, .1), mat('white', .25, m), L(0, -.632, z), .008, b, uvscale=2.2)
    # face: the dial with the name of the function, wheels, lamps, a gauge
    D = L(-.5, -.625, 1.07); rx(lathe('Dial', [(0, .05), (.37, .05), (.4, .03), (.4, -.02)], wh, 48, parent=b, loc=D)); rx(lathe('DialR', [(.385, 0), (.45, .02), (.47, .07), (.44, .1), (.4, .09), (.385, .05)], sf, 48, parent=b, loc=D))
    for k in range(24): a = 2 * pi * k / 24; box('Tick', (.012 if k % 6 else .02, .01, .03 if k % 6 else .05), dp, (D[0] + .335 * cos(a), D[1] - .055, D[2] + .335 * sin(a)), 0, b, (0, -a + pi / 2, 0))
    letter('f', .74, (D[0], D[1] - .085, D[2]), an, b, .035)
    wheel('GearA', .33, 14, (.3, -.66, .93), sf, r, wh); wheel('GearB', .235, 10, (.8, -.66, .77), tq, r, wh); wheel('GearC', .16, 7, (.63, -.66, 1.1), an, r, wh)
    for k, c in enumerate(('anor', 'saffron', 'turq')): x = .13 + .2 * k; ball('Lamp', .058, mat('glow', .12, emit=.6, col=PAL[c]), L(x, -.645, 1.43), parent=b, sub=3); rx(lathe('LampR', [(.06, 0), (.078, .012), (.074, .03), (.058, .032)], gd, 24, parent=b, loc=L(x, -.63, 1.43)))
    Q = L(.84, -.63, 1.38); rx(lathe('Gauge', [(0, .03), (.12, .03), (.135, .01), (.135, -.02)], wh, 32, parent=b, loc=Q)); rx(lathe('GaugeR', [(.125, .01), (.15, .02), (.155, .045), (.135, .055), (.125, .03)], gd, 32, parent=b, loc=Q))
    for k in range(7): a = pi * (.12 + .76 * k / 6); box('Tk', (.008, .006, .022), an if k < 2 else dp, (Q[0] + .095 * cos(a), Q[1] - .032, Q[2] + .095 * sin(a)), 0, b, (0, -a + pi / 2, 0))
    nd = empty('Needle', (.84, -.668, 1.35), r); box('Nd', (.014, .01, .1), an, (0, 0, .045), .003, nd); ball('NdB', .02, dk, (0, -.004, 0), (1, .6, 1), nd, 1)
    # funnel, chimney, lever
    F = L(*FUN); lathe('Collar', [(.25, 0), (.25, .05), (.19, .09), (.17, .09)], gd, 40, parent=b, loc=F); lathe('Funnel', [(.16, .03), (.18, .16), (.3, .3), (.56, .62), (.6, .62), (.6, .58), (.33, .27), (.21, .12), (.19, .03)], sf, 56, parent=b, loc=F); lathe('FunnelR', [(.565, .6), (.6, .585), (.655, .62), (.655, .68), (.6, .71), (.565, .69), (.565, .6)], an, 56, parent=b, loc=F)
    lathe('Throat', [(0, .1), (.17, .1)], dk, 24, parent=b, loc=F)
    tube('Pipe', [L(.62, .18, 1.8), L(.62, .18, 2.06), L(.69, .18, 2.2), L(.84, .18, 2.27)], .085, gd, 14, b); lathe('Cap', [(.09, 0), (.1, .06), (.16, .13), (.16, .19), (.12, .19), (.09, .1)], an, 28, parent=b, loc=L(.86, .18, 2.2)); lathe('PipeR', [(.13, 0), (.13, .04), (.09, .06)], an, 24, parent=b, loc=L(.62, .18, 1.84))
    o = lathe('Pivot', [(0, .06), (.12, .06), (.15, .03), (.15, 0)], gd, 24, parent=b, loc=L(-1.24, -.1, 1.12)); o.rotation_euler = (0, radians(-90), 0)
    lv = empty('Lever', (-1.31, -.1, 1.12), r); capsule('Rod', (0, 0, 0), (-.16, 0, .58), .035, .03, wh, lv, 12); ball('Knob', .11, an, (-.18, 0, .64), parent=lv, sub=3)
    # the answer comes out here
    o = lathe('Gate', [(0, .012), (.31, .012), (.33, .05), (.39, .05), (.4, 0)], gd, 40, parent=b, loc=L(1.235, -.1, 1.07)); o.rotation_euler = (0, radians(90), 0); o = lathe('GateIn', [(0, .02), (.315, .02)], dk, 32, parent=b, loc=L(1.235, -.1, 1.07)); o.rotation_euler = (0, radians(90), 0)
    gutter(WAY, .3, .04, tq, r); tube('Prop', [(2.26, -.66, .3), (2.26, -.5, .0)], .035, gd, 8, r)
    # the machine jumps on four springs
    for sx in (-1, 1):
        for sy in (-1, 1):
            p = (sx * .86, sy * .4, 0); lathe('Foot', [(.2, 0), (.2, .03), (.12, .06), (0, .06)], dp, 28, parent=r, loc=p); s = empty('Spring', (p[0], p[1], .05), r); tube('Coil', [(.105 * cos(2 * pi * t / 14), .105 * sin(2 * pi * t / 14), .02 + .28 * t / 56) for t in range(57)], .024, wh, 6, s)
    # table, cloth, tray, a bowl with numbers, tea
    wd = WD(); box('Top', (6.0, 3.6, .2), mat('wood', .5, 'carved'), (-.02, -.18, -.1), .05, r, uvscale=.42, seg=3); box('Rim', (6.12, 3.72, .07), mat('wood', .45), (-.02, -.18, -.19), .03, r)
    for sx in (-1, 1):
        for sy in (-1, 1): lathe('Leg', [(.0, -.9), (.09, -.9), (.13, -.84), (.08, -.74), (.17, -.55), (.12, -.4), (.18, -.3), (.18, -.2)], mat('wood', .45), 24, parent=r, loc=(sx * 2.6, sy * 1.45 - .18, 0))
    box('Cloth', (3.7, 1.95, .02), mat('white', .85, 'carpet'), (-.1, .16, .012), .004, r)
    for sx in (-1, 1): [box_v((.09, .022, .012), (-.1 + sx * 1.89, .16 - .93 + 1.86 * k / 30, .012), r, 'cream', 0) for k in range(31)]
    y = WAY[-1][1]; box('TrayB', (4.95, .6, .06), tq, (-.05, y, .035), .02, r); [box('TrayS', (4.95, .07, .19), tq, (-.05, y + s * .315, .11), .03, r, seg=3) for s in (-1, 1)]; [box('TrayE', (.07, .7, .19), tq, (x, y, .11), .03, r, seg=3) for x in (-2.52, 2.46)]
    for sx, sy in ((-2.52, -.315), (-2.52, .315), (2.46, -.315), (2.46, .315)): ball('Stud', .058, gd, (sx, y + sy, .22), parent=r, sub=3)
    for q, x, yy, z, p, ring in (('x', FUN[0], -.52, FUN[2] + .36, b, an), ('y', -.02, -2.06, -.12, r, sf)):      # argument and value
        loc = L(x, yy, z) if p is b else (x, yy, z); rx(lathe('Badge', [(0, .03), (.17, .03), (.185, .01), (.185, -.02)], wh, 36, parent=p, loc=loc)); rx(lathe('BadgeR', [(.175, .01), (.2, .02), (.205, .045), (.185, .055), (.175, .03)], ring, 36, parent=p, loc=loc)); letter(q, .33, (loc[0], loc[1] - .045, loc[2]), dp, p, .012)
    k = (-2.3, .12); lathe('Kosa', [(0, .03), (.16, .03), (.17, 0), (.2, 0), (.2, .05), (.38, .18), (.5, .38), (.53, .4), (.5, .4), (.36, .21), (.18, .1), (0, .09)], mat('white', .2), 48, parent=r, loc=(*k, 0)); lathe('KosaR', [(.505, .335), (.525, .375), (.5, .37)], co, 48, parent=r, loc=(*k, 0)); lathe('KosaB', [(.3, .118), (.345, .148), (.33, .15)], co, 48, parent=r, loc=(*k, 0))
    for a, q, z in ((.4, .2, .3), (1.9, .22, .3), (3.4, .2, .3), (4.8, .21, .3), (2.6, .02, .52)): ball('Num', .19, an, (k[0] + q * cos(a), k[1] + q * sin(a), z), parent=r, sub=3)
    teapot(2.3, 1.0, 0, r, 6.2)
    for x, yy in ((1.72, 1.2), (2.72, .42)): lathe('Piala', [(0, .02), (.09, .02), (.1, 0), (.12, 0), (.12, .03), (.2, .13), (.22, .22), (.2, .22), (.16, .1), (0, .05)], mat('white', .2), 32, parent=r, loc=(x, yy, 0)); lathe('PialaR', [(.213, .17), (.226, .205), (.2, .2)], co, 32, parent=r, loc=(x, yy, 0)); lathe('Tea', [(0, .16), (.19, .16)], mat('soil', .15, col='8A4B1E'), 24, parent=r, loc=(x, yy, 0))
    return r


def ship(root, keep, path, mode='export', rigid=False):
    """a small scene of the laboratory: few materials, baked shade, one file; mode: export[,size of the atlas,samples]; rigid: the nodes stay on the ground, their hidden faces may go"""
    m = mode.split(',')
    for o in list(descend(root)):
        for md in list(o.modifiers): bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier=md.name)
    fewer_materials(root); merge_static(root, keep); orient(root, () if rigid else keep); top = empty('Scene'); root.parent = top; print('SHIP', tris(top), 'tris', flush=True)
    bake_shade(top, keep, int(m[1]) if len(m) > 1 else 1024, int(m[2]) if len(m) > 2 else 96); export(top, path)


if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:]; out, mode = a[0], a[1]; reset(); root = machine3()
    if mode.startswith('export'): ship(root, KEEP, os.path.join(out, 'machine.glb'), mode)
    else:
        _, w, h, smp, *t = mode.split(':'); clear = t == ['T']; studio('E6EEFC', res=(int(w), int(h)), samples=int(smp), transparent=clear, strength=.9, sun=3.0); camera((1.5, -11.6, 5.0), (0, -.3, 1.12), 58); shot(os.path.join(out, 'machine.' + ('webp' if clear else 'png')), clear)
