"""People and animals of the bazaar. One mesh, one material (vertex colours x a small atlas of fabrics) for each of them.
They look to -Y and are one unit tall. usage: blender -b --factory-startup --python fl_folk.py -- OUT_DIR export|look"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fl_more import *

FM = lambda: mat('folk', .62, 'folk', vc=True)
TILE = dict(plain=0, ikat=1, ikat2=2, stripe=3)


def cloth_uv(o, tile):
    """fabric atlas: four columns; plain is white and leaves the vertex colour alone"""
    me = o.data; L = me.uv_layers.get('UV') or me.uv_layers.new(name='UV')
    for d in L.data:
        u, v = d.uv; d.uv = ((TILE[tile] + .06 + .88 * (u % 1.0001)) / 4, v) if tile != 'plain' else (.125, .5)
    return o


def P_(o, c, c2=None, tile='plain', **k): o.data.materials.clear(); o.data.materials.append(FM()); paint(o, c, c2, **k); return cloth_uv(o, tile)


def Lb(r, loc, c, scale=(1, 1, 1), sub=2, rot=None, c2=None): return P_(ball('f', r, FM(), loc, scale, None, sub, rot), c, c2)


def Cp(a, b, ra, rb, c, seg=8): return P_(capsule('f', a, b, ra, rb, FM(), None, seg), c)


def Lt(prof, c, c2=None, tile='plain', seg=20, loc=(0, 0, 0), uvs=(1, 1), smooth=50): return P_(lathe('f', prof, FM(), seg, None, uvs=uvs, loc=loc, smooth=smooth), c, c2, tile)


def doppi(z, s=1.0, c='15203F', y=.0):
    """the square Uzbek skullcap with a white pattern"""
    sq = lambda a: 1 / (abs(cos(a)) ** 6 + abs(sin(a)) ** 6) ** (1 / 6); V, F = [], []; prof = [(.118, 0), (.126, .035), (.124, .075), (.09, .1), (0, .115)]; n = 24
    for r, zz in prof:
        for i in range(n): a = 2 * pi * i / n; k = 1 + (sq(a) - 1) * .8; V.append((r * k * cos(a) * s, y + r * k * sin(a) * s, z + zz * s))
    F = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(prof) - 1) for i in range(n)]; o = [P_(mesh_obj('f', V, F, FM(), None, 60), c)]
    for q in range(4): a = pi / 4 + q * pi / 2; o.append(Lb(.024 * s, (.075 * s * cos(a), y + .075 * s * sin(a), z + .098 * s), 'white', (1.5, .8, .5), 1, (0, 0, a)))
    for q in range(12): a = 2 * pi * q / 12; k = 1 + (sq(a) - 1) * .8; o.append(Lb(.009 * s, (.128 * k * cos(a) * s, y + .128 * k * sin(a) * s, z + .022 * s), 'white', sub=1))
    return o


def head(z, r=.14, skin='skin', brow='hair', cheek=True):
    o = [Lb(r, (0, 0, z), skin, (1, .96, 1.04), 3), Lb(r * .16, (0, -r * .97, z - r * .12), skin, (1, 1, .9), 1)]
    for s in (-1, 1):
        o += [Lb(r * .125, (s * r * .38, -r * .87, z + r * .08), 'dark', (.85, .5, 1.25), 2), Lb(r * .04, (s * r * .38 + r * .04, -r * .945, z + r * .16), 'white', sub=1), Cp((s * r * .24, -r * .9, z + r * .41), (s * r * .5, -r * .84, z + r * .38), r * .032, r * .024, brow, 5), Lb(r * .2, (s * r * .97, 0, z - r * .05), skin, (.45, .8, 1), 1)]
        if cheek: o.append(Lb(r * .16, (s * r * .55, -r * .78, z - r * .26), 'F0A28E', (1, .35, .7), 1))
    o.append(P_(tube('f', [(r * .3 * cos(a), -r * .93 + r * .1 * abs(cos(a)), z - r * .3 - r * .16 * sin(a)) for a in [pi * k / 8 for k in range(9)]], r * .028, FM(), 4), '9C4A3C'))
    return o


def arm(s, hand, c, skin='skin', sh=(.125, 0, .6), r=.05, tile='plain', el=None):
    a = Vector((s * sh[0], sh[1], sh[2])); h = Vector(hand); m = Vector(el) if el else (a + h) / 2 + Vector((s * .05, .02, -.01)); o = P_(tube('f', [a, m, h], [r, r * .95, r * .8], FM(), 8), c, None, tile); return [o, Lb(r * .82, h, skin, sub=1), Lb(r * 1.02, a, c, sub=1)]


ROBE = [(0, 0), (.2, 0), (.212, .02), (.185, .2), (.15, .42), (.146, .56), (.12, .645), (.05, .69), (0, .695)]


def bobo():
    o = [Lt(ROBE, 'white', None, 'stripe', 24, uvs=(1, 1))] + head(.82, .14, 'skin2', 'white', False) + doppi(.885, 1.08)
    o += [Lb(.1, (0, -.085, .715), 'white', (.9, .6, 1.2), 2), Lb(.05, (0, -.125, .655), 'white', (.7, .7, 1.3), 1)] + [Cp((0, -.142, .775), (s * .075, -.115, .755), .022, .012, 'white', 6) for s in (-1, 1)]
    o += arm(-1, (-.2, -.17, .42), 'white', 'skin2', tile='stripe') + arm(1, (.19, -.05, .36), 'white', 'skin2', tile='stripe') + [P_(tube('f', [(-.21, -.18, 0), (-.21, -.18, .56), (-.2, -.15, .6)], .015, FM(), 6), 'wood')]
    o += [Lt([(.153, .36), (.158, .38), (.153, .4)], 'anor'), Lb(.045, (-.06, -.15, .012), 'dark', (1, 1.5, .6), 1), Lb(.045, (.06, -.15, .012), 'dark', (1, 1.5, .6), 1)]; return o


def opa(tile='ikat', scarf='white', tray=True):
    o = [Lt([(0, 0), (.225, 0), (.235, .02), (.2, .22), (.15, .44), (.142, .56), (.115, .645), (.05, .69), (0, .695)], 'white', None, tile, 24, uvs=(1, 1.1))] + head(.82, .135)
    o += [Lb(.155, (0, .022, .838), scarf, (1, .98, 1.02), 3), Lb(.09, (0, .12, .72), scarf, (1, .8, 1.3), 2)]
    h = o[-2]; [setattr(v, 'co', v.co * .84 if v.co.y < -.075 else v.co) for v in h.data.vertices]
    if tray:
        o += arm(-1, (-.13, -.05, .985), 'white', tile=tile, el=(-.24, 0, .78)) + arm(1, (.13, -.05, .985), 'white', tile=tile, el=(.24, 0, .78)); o += [Lt([(0, 0), (.21, 0), (.23, .03), (.215, .03), (.2, .012), (0, .012)], 'wood', loc=(0, 0, .995))]
        for x, y, z in ((-.09, -.05, 0), (.09, -.04, 0), (0, .09, 0), (0, 0, .04)): o.append(Lt([(0, .018), (.03, .012), (.055, .032), (.08, .024), (.082, 0), (0, 0)], 'bread', 'bread2', seg=12, loc=(x, y, 1.01 + z)))
    else: o += arm(-1, (-.1, -.17, .42), 'white', tile=tile) + arm(1, (.1, -.17, .42), 'white', tile=tile)
    return o


def usta(robe='turq', hat='15203F', skin='skin2'):
    o = [Lt(ROBE, robe, None, seg=22), Lt([(.152, .37), (.158, .39), (.152, .42)], 'yellow')] + head(.82, .14, skin) + doppi(.885, 1.06, hat) + [Cp((0, -.143, .775), (s * .07, -.12, .77), .018, .01, 'hair', 6) for s in (-1, 1)]
    o += [P_(tube('f', [(.02, -.155, .02), (.01, -.15, .3), (.0, -.13, .6)], .012, FM(), 5), 'white')] + arm(-1, (-.2, -.1, .38), robe, skin) + arm(1, (.2, -.12, .4), robe, skin) + [Lb(.045, (s * .06, -.15, .012), 'dark', (1, 1.5, .6), 1) for s in (-1, 1)]; return o


def legs(c, shoe, h=.3): return [Cp((s * .055, 0, h), (s * .055, 0, .06), .05, .042, c) for s in (-1, 1)] + [Lb(.048, (s * .055, -.025, .03), shoe, (1, 1.5, .62), 2) for s in (-1, 1)]


def bola(shirt='white', arms=True):
    o = legs('cobalt', 'dark') + [Lt([(0, .27), (.105, .27), (.118, .32), (.112, .5), (.09, .585), (.04, .62), (0, .625)], shirt, seg=18), Lt([(.122, .3), (.125, .4), (.118, .5), (.098, .575)], 'anor', seg=18)] + head(.765, .15) + [Lb(.153, (0, .022, .79), 'hair', (1, .95, .98), 2)] + doppi(.85, 1.12)
    return o + (arm(-1, (-.2, -.06, .36), shirt, sh=(.1, 0, .535), r=.042) + arm(1, (.2, -.06, .36), shirt, sh=(.1, 0, .535), r=.042) if arms else [])


def kite_boy(): return bola('yellow', False) + arm(-1, (-.12, -.16, .62), 'yellow', sh=(.1, 0, .535), r=.042) + arm(1, (.16, -.12, .82), 'yellow', sh=(.1, 0, .535), r=.042, el=(.2, -.04, .66))


def qiz(tile='ikat2'):
    o = legs('white', 'anor', .2) + [Lt([(0, .13), (.19, .13), (.2, .15), (.15, .34), (.105, .47), (.1, .55), (.04, .62), (0, .625)], 'white', None, tile, 20)] + head(.765, .15) + [Lb(.154, (0, .02, .79), 'hair', (1, .96, .98), 2)] + doppi(.85, 1.12, 'CB2840')
    for s in (-1, 1): o += [P_(tube('f', [(s * .12, .06, .74), (s * .15, .07, .6), (s * .14, .06, .42)], [.03, .026, .014], FM(), 7), 'hair'), Lb(.022, (s * .14, .06, .41), 'red', sub=1)]
    return o + arm(-1, (-.19, -.07, .36), 'white', sh=(.1, 0, .535), r=.04, tile=tile) + arm(1, (.19, -.07, .36), 'white', sh=(.1, 0, .535), r=.04, tile=tile)


def sayyoh():
    """a traveller with a camera and a backpack"""
    o = legs('E0C08A', 'dark', .34) + [Lt([(0, .3), (.12, .3), (.13, .34), (.128, .52), (.11, .625), (.05, .67), (0, .675)], '3E9AD8', seg=18), P_(box('f', (.2, .12, .28), FM(), (0, .15, .5), .04), 'saffron')] + head(.815, .138) + [Lb(.142, (0, .025, .835), 'C98B4B', (1, .95, .95), 2), Lt([(.0, .1), (.1, .085), (.125, .02), (.215, 0), (.215, -.012), (.1, -.01)], 'bread2', loc=(0, 0, .885), seg=18)]
    return o + arm(-1, (-.07, -.2, .66), '3E9AD8') + arm(1, (.07, -.2, .66), '3E9AD8') + [P_(box('f', (.13, .06, .09), FM(), (0, -.215, .7), .012), 'dark'), Lt([(0, .03), (.03, .03), (.032, 0)], 'white', seg=12, loc=(0, 0, 0))][:1]


def karnaychi():
    """a player of the karnay, the two-metre horn of every feast"""
    o = [Lt(ROBE, 'anor', None, seg=22), Lt([(.152, .37), (.158, .39), (.152, .42)], 'yellow')] + head(.82, .14, 'skin2') + doppi(.885, 1.06)
    p = Vector((0, -.14, .775)); d = Vector((0, -.62, .78)).normalized(); L = [p + d * t for t in (0, .5, .95, 1.1, 1.2)]; o += [P_(tube('f', L, [.012, .016, .022, .05, .11], FM(), 14), 'E2A92C')]
    return o + arm(-1, tuple(p + d * .28 + Vector((-.03, 0, -.02))), 'anor', 'skin2', el=(-.22, -.1, .66)) + arm(1, tuple(p + d * .42 + Vector((.03, 0, -.02))), 'anor', 'skin2', el=(.22, -.12, .7))


def doirachi():
    o = opa('ikat', 'yellow', False)[:-6] + arm(-1, (-.12, -.16, .66), 'white', tile='ikat', el=(-.23, -.03, .56)) + arm(1, (.12, -.19, .58), 'white', tile='ikat', el=(.23, -.04, .5)); q = P_(lathe('f', [(0, .02), (.15, .02), (.16, .03), (.16, -.03), (.145, -.03)], FM(), 24, smooth=30), 'bread2'); q.rotation_euler = (radians(76), 0, 0); q.location = (0, -.225, .62)
    return o + [q]


def eshak():
    """a donkey with two saddle bags"""
    g = 'A79B92'; o = [Lb(1, (0, 0, .5), g, (.17, .34, .18), 2), Lb(1, (0, -.3, .62), g, (.1, .14, .19), 2, (radians(-28), 0, 0)), Lb(1, (0, -.45, .8), g, (.1, .19, .105), 2, (radians(24), 0, 0)), Lb(1, (0, -.59, .74), 'stone', (.078, .08, .075), 2)]
    o += [Cp((s * .1, y, .45), (s * .1, y, .05), .06, .038, g) for s in (-1, 1) for y in (-.22, .22)] + [Lb(.045, (s * .1, y - .01, .025), 'dark', (1, 1.2, .7), 1) for s in (-1, 1) for y in (-.22, .22)] + [P_(tube('f', [(s * .05, -.38, .88), (s * .09, -.34, 1.0), (s * .1, -.36, 1.12)], [.032, .036, .008], FM(), 7), g, 'stone') for s in (-1, 1)]
    o += [Lb(.02, (s * .085, -.5, .84), 'dark', sub=1) for s in (-1, 1)] + [P_(tube('f', [(0, .32, .56), (0, .4, .44), (0, .4, .28)], [.022, .014, .02], FM(), 6), g), P_(tube('f', [(0, -.16, .7), (0, -.3, .84), (0, -.36, .92)], [.02, .03, .012], FM(), 6), 'hair')]
    k = P_(box('f', (.4, .24, .03), FM(), (0, .02, .68), .012), 'white', None, 'ikat'); o += [k] + [P_(box('f', (.09, .24, .24), FM(), (s * .21, .02, .52), .035), 'white', None, 'ikat') for s in (-1, 1)]; return o


def mushuk():
    c = 'E59A4A'; o = [Lb(1, (0, .02, .17), c, (.1, .13, .16), 2), Lb(.1, (0, -.06, .39), c, sub=2), Lb(1, (0, -.09, .12), 'white', (.06, .05, .1), 1)] + [P_(tube('f', [(s * .055, -.06, .46), (s * .062, -.06, .54)], [.035, .004], FM(), 5), c) for s in (-1, 1)]
    return o + [Lb(.016, (s * .042, -.15, .41), 'dark', (1, .6, 1.3), 1) for s in (-1, 1)] + [Lb(.012, (0, -.158, .375), 'F0A28E', sub=1), P_(tube('f', [(0, .13, .05), (.12, .2, .05), (.2, .12, .08), (.2, .05, .16)], [.03, .03, .028, .012], FM(), 6), c, 'white')] + [Lb(.035, (s * .05, -.1, .025), 'white', (1, 1.3, .7), 1) for s in (-1, 1)]


def ordak():
    return [Lb(1, (0, 0, .1), 'white', (.13, .2, .1), 2), Lb(.075, (0, -.16, .27), '2F7F58', sub=2), P_(tube('f', [(0, -.12, .12), (0, -.15, .22)], [.06, .045], FM(), 8), 'white'), Lb(1, (0, -.25, .255), 'saffron', (.035, .05, .014), 1), Lb(1, (0, .2, .15), 'white', (.05, .07, .03), 1, (radians(24), 0, 0))] + [Lb(1, (s * .11, .02, .13), 'A98463', (.035, .13, .065), 1) for s in (-1, 1)] + [Lb(.012, (s * .055, -.2, .295), 'dark', sub=1) for s in (-1, 1)]


KINDS = dict(bobo=bobo, opa=opa, ona=lambda: opa('ikat2', 'bloomA', False), usta=usta, savdogar=lambda: usta('leafA', 'CB2840'), bola=bola, kiteboy=kite_boy, qiz=qiz, qiz2=lambda: qiz('ikat'), sayyoh=sayyoh, karnaychi=karnaychi, doirachi=doirachi, eshak=eshak, mushuk=mushuk, ordak=ordak)


def person(kind, parent=None):
    had = set(bpy.data.objects); o = join(KINDS[kind](), kind); [bpy.data.objects.remove(x) for x in set(bpy.data.objects) - had - {o}]; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); o.parent = parent; return o


def crowd(key, parent):
    """the same people at the same places as in the browser"""
    import json
    for kind, x, y, a, s, *rest in json.load(open(os.path.join(HERE, '..', 'src', 'data', 'life.json'), encoding='utf8'))[key]:
        o = person(kind, parent); o.location = (x, y, G + (rest[0] if rest else 0)); o.scale = (s,) * 3; o.rotation_euler = (0, 0, radians(a))


if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:]; reset()
    if a[1] == 'export':
        top = empty('Folk'); [person(k, top) for k in KINDS]; print('TRIS', {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in top.children}, flush=True); export(top, os.path.join(a[0], 'folk.glb'))
    else:
        for i, k in enumerate(KINDS): o = person(k); o.location = ((i % 8) * .62 - 2.2, 0, -(i // 8) * 1.35); o.rotation_euler = (0, 0, radians(24))
        studio('DCE5F8', res=(1700, 860), samples=24, strength=.95); camera((0, -9, 1.4), (-.02, 0, -.12), 66); shot(os.path.join(a[0], 'folk.png'))
