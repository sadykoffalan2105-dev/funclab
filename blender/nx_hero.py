"""The scene of the home page: a street whose towers are as high as the values of a function, and the new skyline of the country behind it.
usage: blender -b --factory-startup --python nx_hero.py -- OUT export[,size,samples] | look:WxH:samples[:dusk|night]:abs|quad|sqrt|cube|lin"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from nx_kit import *
import nx_kit
from nx_cities import one_skin, APART
D_ = .74          # depth of a tower; its front wall stands exactly in the plane of the graph (y = 0)
PLAN = [turn(rrect(.78, D_, .07, 3), 0, 0, D_ / 2), turn(ell(.8, D_, 26), 0, 0, D_ / 2), turn(rrect(.74, D_, .03, 2), 0, 0, D_ / 2), turn(rrect(.8, D_, .05, 2), 0, 0, D_ / 2), turn(rrect(.76, D_, .22, 5), 0, 0, D_ / 2)]
KIND = [('G', 'sky', 'white2'), ('B', 'ice', 'white2'), ('V', 'gold', 'warm'), ('W', 'dark', 'white2'), ('G', 'teal', 'white2')]


def shaft(k, root):
    """one storey high: the browser pulls it up to f(x), the windows keep their size"""
    e = empty('Shaft%d' % k, (40 + 3 * k, 0, 0), root); P = PLAN[k]; kind, tint, c = KIND[k]; loft(P, 1, e, kind, bay=.13, fh=1, col=c, tint=tint, roof='white2')
    if k in (0, 4): ribs(off(P, .012), 0, 1, 8, .011, 'white2', e, m='gloss')
    if k == 3: [box_v((.05, .014, 1), (x, -.006, .5), e, 'coral', 0) for x in (-.36, .36)]
    if k == 2: ribs(off(P, .014), 0, 1, 14, .012, 'warm', e, m='paint')
    return e


def crown(k, root):
    """what stands on the roof; the front edge glows: this is the point of the graph"""
    e = empty('Crown%d' % k, (40 + 3 * k, 0, 6), root); P = PLAN[k]; slab(off(P, .03), -.05, .035, 'white2', e, m='gloss', rough=.3, bottom=True); front = [p for p in off(P, .035) if p[1] < .16]; front.sort(); led([(x, y, .0) for x, y in front], .022, 'C5F04A', e); C = (0, D_ / 2)
    if k == 0:
        lawn(off(P, -.08), e, z=.045, curb=False); [tree(x, y, s, 'ball', e, seed=i, z=.04) for i, (x, y, s) in enumerate(((-.2, .44, .3), (.2, .5, .26), (.0, .3, .2)))]
    if k == 1:
        slab(turn(ell(.5, .5, 24), 0, *C), .035, .06, 'azure', e, m='gloss'); edge(turn(ell(.5, .5, 24), 0, *C), .064, e, 'FFFFFF', .01); [box_v((.26, .035, .006), (*C, .064), e, 'white2', 0, (0, 0, s * pi / 4)) for s in (-1, 1)]
    if k == 2:
        slab(turn(rrect(.44, .3, .02, 2), 0, 0, .46), .035, .2, 'concrete', e); [tube_v([(x, .46, .2), (x, .46, h)], .012, e, 'white2', 6) for x, h in ((-.12, .62), (.12, .42))]; ball_v(.024, (-.12, .46, .62), e, 'coral', m='led')
    if k == 3:
        for x in (-.2, .2): panel(e, x, .42, 28, .34, .3, .13, name='Pn', z=.03)
    if k == 4:
        lathe_v([(.27, .03), (.27, .1), (.255, .16), (.2, .27), (.11, .345), (0, .375)], e, '17A5AE', 28, (*C, 0), m='gloss', rough=.2); tube_v([(*C, .37), (*C, .5)], [.012, .005], e, 'sun', 6)
    return e


def street(root):
    """the promenade before the towers, their lots, trees between the towers and the railway"""
    g = empty('GroundStreet', (0, 0, 0), root); mesh_v('Walk', [(-60, -9, 0), (60, -9, 0), (60, 1.3, 0), (-60, 1.3, 0)], [(0, 1, 2, 3)], 'F1F4FB', g, m='pave', rough=.72, sm=0); mesh_v('Far', [(-90, 1.3, -.01), (90, 1.3, -.01), (90, 60, -.01), (-90, 60, -.01)], [(0, 1, 2, 3)], 'CFE0EC', g, m='farland', rough=.95, sm=0)
    for x in range(-6, 7): slab(turn(rrect(.92, .92, .1, 3), 0, x, .4), 0, .028, 'DCE5F7', g)
    for s in (-1, 1): L = [(s * 6.9, .0), (s * 30, .0), (s * 30, 1.2), (s * 6.9, 1.2)]; lawn(L if s > 0 else L[::-1], g, z=.05)
    lawn([(-60, 1.5), (60, 1.5), (60, 3.1), (-60, 3.1)], g, z=.04, curb=False); rng = random.Random(3); e = empty('Trees', (0, 0, 0), root)
    for i in range(46):
        x = -27 + i * 1.2 + rng.uniform(-.3, .3); y = rng.uniform(1.8, 2.8); tree(x, y, rng.uniform(.75, 1.2), 'ball' if rng.random() < .7 else 'tall', e, seed=i)
    for s in (-1, 1):
        for i in range(7): x = s * (7.9 + i * 1.9); tree(x, .62, rng.uniform(.7, .95), 'ball', e, seed=90 + i + 20 * (s > 0)); i % 2 or lamp2(x + s * .9, -.35, g, h=1.0)
        shrubs([(s * 7.2, .1), (s * 22, .1), (s * 22, 1.1), (s * 7.2, 1.1)] if s > 0 else [(s * 22, .1), (s * 7.2, .1), (s * 7.2, 1.1), (s * 22, 1.1)], 26, e, seed=5 + s); flowers([(s * 7.2, .1), (s * 20, .1), (s * 20, .5), (s * 7.2, .5)] if s > 0 else [(s * 20, .1), (s * 7.2, .1), (s * 7.2, .5), (s * 20, .5)], g, 60, 4 + s)
    for s in (-1, 1):
        for i in range(4): x = s * (4.2 + i * 5.2); P = turn(rrect(2.6, .8, .38, 6), 0, x, -4.6); slab(P, 0, .16, 'white2', g, rough=.35); lawn(off(P, -.07), g, z=.17, curb=False); shrubs([(x - 1.1, -4.85), (x + 1.1, -4.85), (x + 1.1, -4.35), (x - 1.1, -4.35)], 9, e, seed=20 + i, r=(.09, .17), z=.17); flowers([(x - 1.1, -4.9), (x + 1.1, -4.9), (x + 1.1, -4.3), (x - 1.1, -4.3)], g, 26, 30 + i, z=.2)
    viaduct([(-46, 4.3), (46, 4.3)], root, z=.95, step=3.0); road([(-60, 6.4), (60, 6.4)], 1.3, g)


def skyline(root):
    """landmarks of the new cities stand together: a picture of the country, not a plan of one place"""
    e = lambda: root; tower_sail(root, -10.6, 9.6, 8.2, 1.7, 'sky', .3); tv_tower(root, -15.2, 13, 9.2); arena(root, -14.4, 8.2, 1.75, .3); tower_slab(root, -8.3, 8.6, 1.25, .7, 5.0, .15, 'dark'); tower_round(root, -18.4, 10.5, .75, 5.6, 'gold', 'warm', 12); tower_slab(root, -20.4, 9, 1.2, .8, 4.2, -.1, 'teal', kind='G')
    new_dome(root, 10.4, 8.6, 1.45, -.12); tower_twist(root, 14.0, 11.2, 7.2, 1.25, 80, 'teal', n=18); hotel_arc(root, 17.8, 11.5, 3.0, .7, 36, 4.6, -.25, 'sky', cut=.25); tower_round(root, 8.4, 10.6, .62, 6.2, 'ice', n=13, waist=.08); tower_slab(root, 12.2, 13.4, 1.2, .7, 6.4, -.1, 'sky', kind='G'); wheel(root, 'WheelF', 21.6, 9.4, 2.3, 16); book_hall(root, 14.2, 8.0, 1.0, .1)
    for x, y, h, k in ((-5.6, 14.5, 3.6, 'sky'), (-3.4, 16, 2.7, 'ice'), (-1.2, 14.6, 2.1, 'teal'), (1.2, 16, 2.4, 'sky'), (3.5, 14.8, 2.9, 'ice'), (5.8, 16.4, 3.8, 'teal')): tower_slab(root, x, y, 1.15, .75, h, .1 * (-1) ** int(h), k, kind='G' if h > 5 else 'B')
    rng = random.Random(8); F = empty('FarCity', (0, 0, 0), root); far_city(F, [(x + rng.uniform(-.5, .5), rng.uniform(19, 28)) for x in range(-34, 35, 2) if abs(x) > 9], rng, hs=(2.6, 7.4)); far_city(F, [(x + rng.uniform(-.5, .5), rng.uniform(20, 28)) for x in range(-9, 10, 2)], rng, hs=(1.4, 3.2)); far_city(F, [(s * (24 + i * 2.1), rng.uniform(8, 16)) for i in range(6) for s in (-1, 1)], rng, hs=(2.4, 5.2)); mount(root, y=44, h=7, w=150, seed=4)


FUN = dict(abs=abs, lin=lambda x: x / 2 + 3, quad=lambda x: x * x / 6, sqrt=lambda x: 2 * math.sqrt(x) if x >= 0 else 0, cube=lambda x: x ** 3 / 72 + 3)
ORDER = [0, 2, 1, 3, 4, 0, 1, 2, 4, 3, 0, 1, 4]


def build():
    root = empty('Hero'); street(root); skyline(root); [shaft(k, root) for k in range(5)]; [crown(k, root) for k in range(5)]
    return root, tuple('%s%d' % (n, k) for n in ('Shaft', 'Crown') for k in range(5)) + ('WheelF',)


if __name__ == '__main__':
    import time
    a = sys.argv[sys.argv.index('--') + 1:]; out, mode = a[0], a[1]; t0 = time.time(); reset(); q = mode.split(':') + [''] * 5; NIGHT[0] = 1.0 if q[3] else 0; root, keep = build(); print('HERO', tris(root), 'tris', round(time.time() - t0, 1), 's', flush=True)
    if mode.startswith('look'):
        f = FUN[q[4] or 'abs']
        for i in range(13):
            h = f(i - 6); k = ORDER[i]
            for n, at, sc in (('Shaft%d' % k, (i - 6, 0, 0), (1, 1, max(.001, h))), ('Crown%d' % k, (i - 6, 0, h), (1, 1, 1))):
                s = next(o for o in root.children if o.name == n); e = empty('C', at); e.scale = sc
                for o in descend(s):
                    if o.type == 'MESH': c = o.copy(); link(c, e); c.matrix_parent_inverse = s.matrix_world.inverted() if False else Matrix.Identity(4); c.matrix_local = s.matrix_world.inverted() @ o.matrix_world
        r = q[1].split('x'); daylight((int(r[0]), int(r[1])), int(q[2] or 16), night={'': False, 'night': True, 'dusk': 'dusk'}[q[3]]); T, D, M = radians(12.5), 23 * 1.04, 2.95; camera((0, -cos(T) * D, M + sin(T) * D + 0), (0, 0, M + .6), 36); c = bpy.context.scene.camera.data; c.sensor_fit = 'VERTICAL'; c.angle_y = radians(32); shot(os.path.join(out, 'look_hero.png')); print('VIEW', round(time.time() - t0, 1), 's'); sys.exit()
    q = mode.split(',')
    for o in list(descend(root)):
        for md in list(o.modifiers): bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier=md.name)
    fewer_materials(root, APART); one_skin(root); bpy.context.view_layer.update(); rng = random.Random(4)
    for top in root.children:
        for o in descend(top):
            if o.type != 'MESH': continue
            if o.data.users > 1: o.data = o.data.copy()
            P = [o.matrix_world @ Vector(c) for c in o.bound_box]; n = top.name.split('.')[0]
            if n.startswith(('Ground', 'Shaft', 'Crown', 'Via')): v = (0, 0, 0, 0)
            elif n in ('Trees', 'FarCity'): x, y = sum(p.x for p in P) / 8, sum(p.y for p in P) / 8; v = (x, y, 0, .2 + .035 * abs(x) + rng.uniform(0, .3))
            else: v = (top.location.x, top.location.y, 0, .3 + .05 * abs(top.location.x) + rng.uniform(0, .25))
            pop_attr(o.data, v)
    merge_static(root, keep); orient(root, keep, cut=False); n = tris(root); bake_shade(root, keep, int(q[1]) if len(q) > 1 else 1024, int(q[2]) if len(q) > 2 else 32, .8, APART, True); export(root, os.path.join(out, 'hero.glb'), colours='ACTIVE'); print('DONE', n, 'tris', round(time.time() - t0, 1), 's', flush=True)
