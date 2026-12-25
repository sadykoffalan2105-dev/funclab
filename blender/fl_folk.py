"""People and animals of a modern city. One mesh, one material (vertex colours x a small atlas of fabrics) for each of them.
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


SK = dict(jeans='34528F', jeans2='5C7FBF', ink='14224F', coral='FF6B57', sun='FFC42E', lime='B7E04A', azure='2F6BFF', mint='7FE0C3', grey='8F9BB8', brown='4A2E1E', screen='8FE6FF', orange='FF7F1F', reflect='EEF6C2', pink='FF9DB0')
PAL.update({k: v for k, v in SK.items() if k not in PAL})


def legs(c, shoe='white', h=.3, w=.056, dx=(0, 0), z=0):
    return [q for i, s in enumerate((-1, 1)) for q in (Cp((s * w, 0, h), (s * w, dx[i], .066 + z), .054, .044, c), Lb(.05, (s * w, dx[i] - .026, .036 + z), shoe, (1, 1.55, .62), 2), Lb(.05, (s * w, dx[i] - .028, .013 + z), 'dark', (1.03, 1.6, .24), 1))]


def torso(c, z=0, k=1.0, tile='plain', skirt=None):
    p = [(0, .29), (.115, .29), (.127, .32), (.126, .5), (.112, .61), (.06, .665), (0, .672)] if not skirt else [(0, skirt[0]), (skirt[1], skirt[0]), (skirt[1] + .008, skirt[0] + .02), (.136, .42), (.126, .54), (.11, .615), (.06, .665), (0, .672)]
    return [Lt([(r * k, zz + z) for r, zz in p], 'white' if tile != 'plain' else c, None, tile, 20, uvs=(1, 1.1))]


def zipper(c='white', z=0): return [P_(box('f', (.016, .012, .27), FM(), (0, -.126, .475 + z), .004), c)]


def shirt_front(c, z=0): return [P_(box('f', (.085, .02, .26), FM(), (0, -.112, .48 + z), .008), c)]


def hood(c, z=0): return [Lb(.09, (0, .078, .655 + z), c, (1.25, .85, .7), 2)]


def hair(c='hair', long=0, z=0):
    o = [Lb(.1435, (0, .021, .838 + z), c, (1.0, .97, .95), 2)] + [Lb(.05, (s * .05, -.082, .925 + z), c, (1.35, .8, .5), 1, (0, radians(s * 18), 0)) for s in (-1, 1)]
    if long: o += [Lb(.1, (0, .08, .72 + z), c, (1.22, .72, 1.45 * long), 2)]
    return o


def cap_(c, c2=None, z=0, back=False): s = -1 if back else 1; return [Lt([(.149, 0), (.151, .03), (.128, .1), (.062, .135), (0, .14)], c, loc=(0, .01, .855 + z)), Lb(.1, (0, -.15 * s, .866 + z), c2 or c, (1.05, .92, .12), 2), Lb(.014, (0, .01, .997 + z), c2 or c, sub=1)]


def phones(c='coral', z=0): return [P_(tube('f', [(.153 * cos(q), .012, .83 + z + .16 * sin(q)) for q in [pi * i / 10 for i in range(11)]], .013, FM(), 6), 'dark')] + [Lb(.047, (s * .152, .004, .815 + z), c, (.52, 1, 1.12), 2) for s in (-1, 1)]


def pack(c, c2='white', z=0): return [P_(box('f', (.2, .11, .27), FM(), (0, .17, .49 + z), .045), c), P_(box('f', (.15, .05, .12), FM(), (0, .228, .425 + z), .02), c2)] + [P_(tube('f', [(s * .068, -.06, .645 + z), (s * .078, -.128, .56 + z), (s * .082, -.128, .42 + z), (s * .105, -.05, .36 + z)], .014, FM(), 6), c) for s in (-1, 1)]


def phone(p, c='dark'): x, y, z = p; q = [P_(box('f', (.06, .014, .112), FM(), (0, 0, 0), .006), c), P_(box('f', (.05, .004, .096), FM(), (0, .0085, 0), .002), 'screen')]; [setattr(o, 'location', (x, y, z)) for o in q]; q[1].location = (x, y + .008, z + .002); [setattr(o, 'rotation_euler', (radians(-24), 0, 0)) for o in q]; return q


def tablet(p): x, y, z = p; return [P_(box('f', (.2, .018, .145), FM(), (x, y, z), .008, None, (radians(-38), 0, 0)), 'ink'), P_(box('f', (.175, .006, .12), FM(), (x, y + .008, z + .009), .002, None, (radians(-38), 0, 0)), 'screen')]


def cup(p): return [Lt([(0, 0), (.023, 0), (.031, .072), (0, .072)], 'wood', loc=p, seg=12), Lt([(.033, .07), (.033, .082), (.02, .088), (0, .088)], 'white', loc=p, seg=12)]


def glasses(z=0, c='dark', r=.036): return [P_(tube('f', [(s * .053 + r * cos(2 * pi * i / 12), -.136 + .02 * abs(s * .053 + r * cos(2 * pi * i / 12)) / .09, .826 + z + r * sin(2 * pi * i / 12)) for i in range(13)], .0062, FM(), 5), c) for s in (-1, 1)] + [Cp((-.018, -.139, .83 + z), (.018, -.139, .83 + z), .006, .006, c, 5)]


def helmet(c, z=0): return [Lt([(.152, 0), (.156, .02), (.149, .07), (.112, .128), (.05, .152), (0, .155)], c, loc=(0, .006, .856 + z), seg=22), Lt([(.15, 0), (.18, .0), (.181, .01), (.15, .017)], c, loc=(0, -.004, .856 + z), seg=22), P_(tube('f', [(0, -.142 * cos(q) + .006, .862 + z + .154 * sin(q)) for q in [pi * i / 8 for i in range(9)]], .012, FM(), 6), c)]


def adult(skin='skin', brow='hair'): return head(.815, .138, skin, brow, skin == 'skin')


def bobo():
    o = legs('ink', 'brown', .32) + torso('4C6396') + shirt_front('white') + adult('skin2', 'white') + doppi(.878, 1.07)
    o += [Lb(.092, (0, -.085, .712), 'white', (.95, .62, 1.05), 2)] + [Cp((0, -.14, .772), (s * .074, -.112, .752), .021, .011, 'white', 6) for s in (-1, 1)] + [Lb(.05, (s * .125, .01, .78), 'white', (.5, 1, 1.3), 1) for s in (-1, 1)]
    return o + arm(-1, (-.2, -.17, .42), '4C6396', 'skin2') + arm(1, (.19, -.05, .36), '4C6396', 'skin2') + [P_(tube('f', [(-.21, -.18, 0), (-.21, -.18, .5), (-.2, -.15, .54), (-.2, -.11, .53)], .014, FM(), 6), 'wood')]


def opa():
    o = legs('ink', 'white', .22) + torso('white', tile='ikat', skirt=(.12, .2)) + adult() + hair('brown') + [Lb(.062, (0, .1, .935), 'brown', sub=2), Lt([(.128, .505), (.133, .515), (.128, .53)], 'sun')]
    return o + arm(-1, (-.1, -.21, .68), 'white', tile='ikat', el=(-.23, -.05, .52)) + phone((-.09, -.235, .75)) + arm(1, (.2, -.04, .38), 'white', tile='ikat') + [P_(box('f', (.15, .06, .13), FM(), (.225, -.03, .28), .02), 'coral'), P_(tube('f', [(.17, -.03, .34), (.19, -.035, .4), (.235, -.035, .4), (.27, -.03, .34)], .008, FM(), 5), 'coral')]


def ona():
    o = legs('jeans', 'white', .25) + torso('sun', skirt=(.21, .163)) + zipper('white') + adult() + hair('hair', 1.0)
    return o + arm(-1, (-.12, -.2, .56), 'sun', el=(-.22, -.04, .5)) + cup((-.12, -.225, .545)) + arm(1, (.2, -.05, .37), 'sun')


def talaba():
    o = legs('jeans', 'white', .32) + torso('azure') + hood('azure') + [P_(box('f', (.15, .03, .07), FM(), (0, -.115, .37), .012), '2457D6')] + adult('skin2') + hair('hair') + phones('lime')
    return o + arm(-1, (-.07, -.21, .6), 'azure', 'skin2', el=(-.21, -.05, .49)) + phone((-.06, -.235, .67)) + arm(1, (.1, -.15, .4), 'azure', 'skin2', el=(.23, .0, .48))


def muhandis():
    o = legs('ink', 'brown', .32) + torso('jeans2') + [Lt([(.13, .3), (.138, .4), (.137, .52), (.122, .616), (.08, .655)], 'orange', seg=20)] + [Lt([(.1385, z), (.1425, z + .007), (.142, z + .032), (.137, z + .04)], 'reflect', seg=20) for z in (.36, .46)] + shirt_front('jeans2') + adult('skin2') + helmet('white') + [Cp((0, -.14, .772), (s * .066, -.117, .768), .016, .009, 'hair', 6) for s in (-1, 1)]
    return o + arm(-1, (-.1, -.2, .5), 'jeans2', 'skin2') + arm(1, (.1, -.2, .5), 'jeans2', 'skin2') + tablet((0, -.23, .52))


def olim():
    o = legs('grey', 'ink', .3) + torso('white', skirt=(.15, .15)) + shirt_front('mint') + adult() + hair('brown', .7) + glasses()
    return o + [Lb(.02, (.07, -.13, .53), 'azure', (1.2, .4, 1.4), 1)] + arm(-1, (-.1, -.2, .5), 'white') + arm(1, (.1, -.2, .5), 'white') + tablet((0, -.23, .52))


def gitarachi():
    o = legs('dark', 'white', .32) + torso('white') + [Lt([(.129, .3), (.136, .4), (.135, .52), (.12, .614), (.075, .658)], 'jeans', seg=20)] + shirt_front('white') + adult() + hair('brown')
    g = [Lb(1, (.05, -.19, .4), 'wood', (.115, .04, .1), 2), Lb(1, (-.05, -.19, .45), 'wood', (.085, .038, .078), 2), Lb(1, (.03, -.226, .415), 'dark', (.03, .008, .03), 2), P_(box('f', (.3, .02, .03), FM(), (-.22, -.2, .53), .006, None, (0, radians(25), 0)), 'brown'), P_(box('f', (.07, .024, .045), FM(), (-.385, -.2, .607), .008, None, (0, radians(25), 0)), 'dark')]
    return o + g + arm(-1, (-.26, -.19, .54), 'jeans', el=(-.24, -.03, .5)) + arm(1, (.09, -.225, .43), 'jeans', el=(.24, -.06, .47))


def sayyoh():
    """a traveller with a camera and a backpack"""
    o = legs('E0C08A', 'brown', .32) + torso('mint') + adult() + hair('C98B4B')[:1] + pack('coral', 'sun') + [Lt([(.0, .1), (.1, .085), (.125, .02), (.205, 0), (.205, -.012), (.1, -.01)], 'bread2', loc=(0, .005, .885), seg=18)]
    return o + arm(-1, (-.07, -.2, .64), 'mint', el=(-.22, -.05, .53)) + arm(1, (.07, -.2, .64), 'mint', el=(.22, -.05, .53)) + [P_(box('f', (.13, .06, .09), FM(), (0, -.215, .68), .012), 'dark'), Lb(.034, (0, -.25, .68), 'screen', (1, .6, 1), 2)]


def kid(z=.765, skin='skin'): return head(z, .15, skin)


def kbody(c, z=0): return [Lt([(0, .27 + z), (.105, .27 + z), (.118, .32 + z), (.114, .5 + z), (.092, .585 + z), (.04, .62 + z), (0, .625 + z)], c, seg=18)]


def khair(c='hair', z=0): return [Lb(.1545, (0, .021, .79 + z), c, (1, .97, .97), 2)] + [Lb(.05, (s * .05, -.09, .885 + z), c, (1.4, .8, .5), 1, (0, radians(s * 18), 0)) for s in (-1, 1)]


def karm(a, b, c, tile='plain'): return arm(-1, a, c, sh=(.1, 0, .535), r=.042, tile=tile) + arm(1, b, c, sh=(.1, 0, .535), r=.042, tile=tile)


def bola(c='coral', arms=True):
    o = legs('jeans', 'white', .28) + kbody(c) + [P_(box('f', (.09, .012, .075), FM(), (0, -.114, .46), .006), 'white')] + kid() + khair()[:1] + [q for q in cap_('azure', 'sun', -.045, True)] + pack('azure', 'lime', -.06)
    return o + (karm((-.19, -.07, .36), (.19, -.07, .36), c) if arms else [])


def kite_boy(): return bola('sun', False)[:-6] + arm(-1, (-.12, -.16, .62), 'sun', sh=(.1, 0, .535), r=.042) + arm(1, (.16, -.12, .82), 'sun', sh=(.1, 0, .535), r=.042, el=(.2, -.04, .66))


def qiz(c='azure', bag='lime', tile='plain'):
    o = legs('white', 'coral', .2) + [Lt([(0, .13), (.18, .13), (.19, .15), (.145, .34), (.112, .47), (.1, .55), (.04, .62), (0, .625)], 'white' if tile != 'plain' else c, None, tile, 20)] + kid() + khair('hair') + doppi(.85, 1.1, 'CB2840') + pack(bag, 'white', -.06)
    for s in (-1, 1): o += [P_(tube('f', [(s * .125, .05, .74), (s * .165, .03, .6), (s * .15, -.02, .44)], [.03, .026, .014], FM(), 7), 'hair'), Lb(.022, (s * .15, -.022, .43), 'sun', sub=1)]
    return o + karm((-.2, -.07, .37), (.2, -.07, .37), c if tile == 'plain' else 'white', tile)


def qiz2():
    o = legs('jeans2', 'white', .28) + kbody('pink') + hood('pink', -.05) + kid() + khair('brown') + [Lb(.1, (0, .1, .7), 'brown', (1.2, .8, 1.3), 2)] + [Lb(.055, (s * .1, .03, .945), 'brown', sub=2) for s in (-1, 1)]
    return o + karm((-.09, -.18, .43), (.09, -.18, .43), 'pink') + [q for q in tablet((0, -.21, .46))]


def scooter(c='ink', c2='lime'):
    w = lambda y: Lt([(0, -.02), (.05, -.02), (.056, -.012), (.056, .012), (.05, .02), (0, .02)], 'dark', seg=16); o = []
    for y in (-.27, .24): q = w(y); q.rotation_euler = (0, radians(90), 0); q.location = (0, y, .056); o += [q, Lb(.022, (0, y, .056), c2, (1.4, 1, 1), 1)]
    return o + [P_(box('f', (.13, .42, .026), FM(), (0, 0, .066), .011), c), P_(box('f', (.09, .32, .006), FM(), (0, .01, .081), .002), c2), P_(tube('f', [(0, -.27, .075), (0, -.255, .16), (0, -.215, .56)], .016, FM(), 7), c), Cp((-.13, -.21, .565), (.13, -.21, .565), .015, .015, 'dark', 6), Lb(.018, (0, -.24, .5), 'sun', sub=1)]


def rider(c, trousers, top, skin='skin'):
    o = scooter(); z = .075; o += legs(trousers, 'white', .32 + z, .05, (-.08, .09), z) + torso(c, z) + head(.815 + z, .138, skin) + top
    return o + [q for s in (-1, 1) for q in arm(s, (s * .11, -.2, .59), c, skin, sh=(.12, 0, .6 + z), el=(s * .2, -.05, .53))]


def skuter(): return rider('lime', 'jeans', hair('hair', 0, .075)[:1] + helmet('coral', .075) + pack('azure', 'white', .075))


def kurer(): return rider('mint', 'ink', hair('brown', 0, .075)[:1] + helmet('white', .075) + [P_(box('f', (.3, .26, .3), FM(), (0, .27, .6), .02), '14B8A6'), P_(box('f', (.31, .27, .03), FM(), (0, .27, .74), .01), 'white'), P_(box('f', (.16, .01, .08), FM(), (0, .404, .6), .006), 'white')], 'skin2')


def it():
    """a white shepherd dog"""
    c = 'F4EFE4'; o = [Lb(1, (0, .06, .27), c, (.105, .22, .115), 2), Lb(1, (0, -.1, .31), c, (.1, .12, .125), 2), Lb(.105, (0, -.21, .45), c, sub=2), Lb(1, (0, -.3, .42), 'white', (.05, .07, .045), 2), Lb(.02, (0, -.362, .435), 'dark', sub=1), Lb(1, (.04, .1, .33), 'A98463', (.075, .11, .065), 1)]
    o += [Cp((s * .058, y, .22), (s * .06, y, .05), .042, .032, c, 7) for s in (-1, 1) for y in (-.12, .18)] + [Lb(.036, (s * .06, y - .015, .025), 'white', (1, 1.35, .7), 1) for s in (-1, 1) for y in (-.12, .18)] + [Lb(1, (s * .09, -.2, .475), 'A98463', (.022, .05, .07), 1, (0, radians(s * 24), 0)) for s in (-1, 1)] + [Lb(.016, (s * .045, -.298, .475), 'dark', sub=1) for s in (-1, 1)]
    return o + [P_(tube('f', [(0, .27, .32), (0, .36, .42), (0, .36, .53), (0, .29, .56)], [.035, .032, .026, .01], FM(), 7), c), Lt([(.092, -.012), (.1, 0), (.092, .012)], 'azure', loc=(0, -.17, .385), seg=16)]


def mushuk():
    c = 'E59A4A'; o = [Lb(1, (0, .02, .17), c, (.1, .13, .16), 2), Lb(.1, (0, -.06, .39), c, sub=2), Lb(1, (0, -.09, .12), 'white', (.06, .05, .1), 1)] + [P_(tube('f', [(s * .055, -.06, .46), (s * .062, -.06, .54)], [.035, .004], FM(), 5), c) for s in (-1, 1)]
    return o + [Lb(.016, (s * .042, -.15, .41), 'dark', (1, .6, 1.3), 1) for s in (-1, 1)] + [Lb(.012, (0, -.158, .375), 'F0A28E', sub=1), P_(tube('f', [(0, .13, .05), (.12, .2, .05), (.2, .12, .08), (.2, .05, .16)], [.03, .03, .028, .012], FM(), 6), c, 'white')] + [Lb(.035, (s * .05, -.1, .025), 'white', (1, 1.3, .7), 1) for s in (-1, 1)]


def ordak():
    return [Lb(1, (0, 0, .1), 'white', (.13, .2, .1), 2), Lb(.075, (0, -.16, .27), '2F7F58', sub=2), P_(tube('f', [(0, -.12, .12), (0, -.15, .22)], [.06, .045], FM(), 8), 'white'), Lb(1, (0, -.25, .255), 'saffron', (.035, .05, .014), 1), Lb(1, (0, .2, .15), 'white', (.05, .07, .03), 1, (radians(24), 0, 0))] + [Lb(1, (s * .11, .02, .13), 'A98463', (.035, .13, .065), 1) for s in (-1, 1)] + [Lb(.012, (s * .055, -.2, .295), 'dark', sub=1) for s in (-1, 1)]


KINDS = dict(bobo=bobo, opa=opa, ona=ona, talaba=talaba, muhandis=muhandis, olim=olim, gitarachi=gitarachi, sayyoh=sayyoh, bola=bola, kiteboy=kite_boy, qiz=qiz, qiz2=qiz2, atlas=lambda: qiz('white', 'coral', 'ikat2'), skuter=skuter, kurer=kurer, it=it, mushuk=mushuk, ordak=ordak)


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
        for i, k in enumerate(KINDS): o = person(k); o.location = ((i % 9) * .56 - 2.24, 0, -(i // 9) * 1.35); o.rotation_euler = (0, 0, radians(24))
        studio('DCE5F8', res=(1700, 860), samples=24, strength=.95); camera((0, -9, 1.4), (-.02, 0, -.12), 66); shot(os.path.join(a[0], 'folk.png'))
