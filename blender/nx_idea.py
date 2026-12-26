"""The idea of the method in one take, four parts.
1: a pupil reads the graph as a picture, the line becomes a mountain and the train climbs it. 2: in the sky of the thesaurus the thread between the graph and the model tears.
3: the simulator: the mountain sinks, the train rides on flat ground and stops at the station, the point draws the same line. 4: the thread is tied again, the sky lights up.
usage: blender -b --factory-startup --python nx_idea.py -- OUT still:FRAME[,FRAME] | loop:FROM:TO"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from nx_tasks import *
from fl_more import lin

B = (0, 78, 130, 242, 296)                                          # where the parts begin, and the end of the film
S = [(0, 0), (3, 3), (5.4, 3), (9, 6)]                             # minutes and kilometres of the ride
CORAL, AMBER, TEAL = 'FF5A6E', 'FFC42E', '5FE0D8'
SIZE = (960, 768)


def star8(parent, loc, s, c, lit=.32):
    """the cut star of the thesaurus"""
    at = lambda i: (cos((i + .5) / 8 * pi) * (.118 if i % 2 else .172), 0, sin((i + .5) / 8 * pi) * (.118 if i % 2 else .172)); V = [at(i) for i in range(16)] + [(0, -.085, 0), (0, .085, 0)]
    e = empty('Sta', loc, parent); o = mesh_v('Gem', V, [(i, (i + 1) % 16, 16) for i in range(16)] + [((i + 1) % 16, i, 17) for i in range(16)], GL, e, m='gloss', sm=0); only(o, mat('gloss', .22, col=c, emit=lit)); o.scale = (s,) * 3; return e


def scene():
    r = empty('Room'); pad(r, 6.3, 3.5, LM, '35B277'); g = Plane(r, (0, 9.7), (0, 6.7), (-2.3, .68, 4.6, 2.35), 1.2); L1 = Line(g, S, 'FFFFFF', True, .06); L2 = Line(g, S, LM, False, .085); km = L1.y; world = lambda m: g.at(m, km(m)); X0, X1 = world(0)[0], world(9)[0]
    line_z = lambda x: g.at(0, km(max(0, min(9, (x - g.b[0]) / g.b[2] * 9.7))))[2]
    # the mountain: its crest lies on the line when it is seen from the camera
    crest = lambda x: max(Z + .03, line_z(x) - .34) if x < X1 else Z + (line_z(X1) - .34 - Z) * (1 - smooth((x - X1 - .1) / .62)); n, m = 40, 10; rng = random.Random(4); V, F = [], []
    for j in range(m + 1):
        y = -1.15 + 2.25 * j / m; k = smooth((y + 1.15) / .98) if y < -.17 else 1 if y < .5 else 1 - .25 * smooth((y - .5) / .6)
        for i in range(n + 1): x = X0 - .1 + (X1 - X0 + .82) * i / n; h = (crest(x) - Z) * k; a = 0 if -.2 < y < .5 else .11 * min(1, h); V.append((x, y, max(0, h + rng.uniform(-a, a))))
    for j in range(m):
        for i in range(n): p, q = j * (n + 1) + i, (j + 1) * (n + 1) + i; F += [(p, p + 1, q + 1), (p, q + 1, q)] if (i + j) % 2 else [(p, p + 1, q), (p + 1, q + 1, q)]
    mt = empty('Mt', (0, 0, Z), r); o = mesh_v('Hill', V, F, 'FFFFFF', mt, m='paint', sm=0); ST = [(0, '35B277'), (.42, '5CCB7A'), (.8, '8E9BD6'), (1.3, 'C3CCF2'), (1.5, 'FFFFFF'), (9, 'FFFFFF')]
    for v, d in zip(o.data.vertices, o.data.color_attributes['Col'].data): h = v.co.z + .12 * sin(v.co.x * 5 + v.co.y * 4); i = next((q for q in range(len(ST) - 1) if h < ST[q + 1][0]), len(ST) - 2); u = max(0, min(1, (h - ST[i][0]) / (ST[i + 1][0] - ST[i][0]))); A, C = lin(ST[i][1]), lin(ST[i + 1][1]); d.color = tuple(A[w] + (C[w] - A[w]) * u for w in range(3)) + (1,)
    [wire([(x, .15 + s * .13, crest(x) - Z + .03) for x in [X0 + (X1 - X0) * i / 60 for i in range(61)]], .016, mat('gloss', .3, col='DDE5FA'), mt) for s in (-1, 1)]
    # the flat railway with a station, the train
    rails([(-2.95, .15), (2.95, .15)], empty('Way', (0, 0, 0), r), Z, .26); sx = lambda s: -1.95 + .62 * s; st = stop(r, 'St', (sx(3), .82, Z)); tr = empty('T', (0, 0, 0), r); train(tr, 'Tr', 0, 'coral', 'FFD25A'); tr.children[0].location = (0, 0, 0); tr.scale = (.6,) * 3
    [tree(x, y, s, k, r, i, Z) for i, (x, y, s, k) in enumerate(((2.8, 1.25, .95, 'tall'), (-2.85, 1.2, .8, 'ball')))]; folk('bola', r, -2.62, -1.2, 1.0, 34); folk('qiz', r, 2.62, -1.2, .92, -30)
    bar = wire([(0, 0, 0), (.01, 0, 0)], .045, glow(AMBER, 1.5), r); up = wire([(0, 0, 0), (0, 0, .01)], .045, glow(AMBER, 1.5), r); pt = orb(.16, 'FFFFFF', r, lit=.9)
    # the sky of the thesaurus over the graph
    ZS = 5.05; Y = .55; a, b = star8(r, (-1.75, Y, ZS), 3.7, TEAL), star8(r, (1.75, Y, ZS), 3.7, '7DE394'); O = [(-3.1, 1.3, 5.75, 1.9, 'FF8FA0'), (-.6, 1.6, 6.2, 2.1, '9DB5FF'), (1.0, 1.7, 6.0, 1.6, 'FFD35E'), (3.15, 1.3, 5.8, 1.9, 'C9AFFF'), (-3.45, 1.2, 4.35, 1.6, 'FFD35E'), (3.5, 1.2, 4.3, 1.7, 'FFFFFF')]; oth = [star8(r, q[:3], q[3], q[4], .2) for q in O]; far = mat('pale', .4, alpha=.45, col='9DB5FF', emit=.6)
    P = [Vector(q[:3]) for q in O]; A, C = Vector((-1.75, Y, ZS)), Vector((1.75, Y, ZS)); lit = [wire([tuple(p.lerp(q, i / 20) - Vector((0, 0, .16 * 4 * i / 20 * (1 - i / 20)))) for i in range(21)], .017, far, r) for p, q in ((A, P[0]), (A, P[1]), (A, P[4]), (C, P[2]), (C, P[3]), (C, P[5]), (P[0], P[1]), (P[1], P[2]), (P[2], P[3]))]
    for i in range(46): q = i * 2.39996; ball('Fs', rng.uniform(.012, .026), glow('BFD0FF', 1.0), (6.2 * cos(q) * (i / 46) ** .5, 3.4, 5.6 + 2.6 * sin(q) * (i / 46) ** .5), parent=r, sub=1)
    N = 44; sag = .36; xa, xb = -1.22, 1.22; cat = lambda u, v=0.0: (xa + (xb - xa) * u, Y, ZS - 4 * sag * u * (1 - u) + v * .05 * sin(u * 6 * pi)); Q = [cat(i / (N - 1)) for i in range(N)]
    whole = wire(Q, .05, glow(TEAL, 1.3), r); tied = wire(Q, .062, glow(LM, 1.5), r); HL = [wire(Q, .05, glow(CORAL, 1.5), r) for _ in (0, 1)]; FR = [[wire([(0, 0, 0), (0, 0, .1)], .022, glow(CORAL, 1.5), r) for _ in range(3)] for _ in (0, 1)]
    def half(f):
        """the left part of the torn thread, f = 0 at the moment of the tear, 1 when it hangs"""
        P = []
        for i in range(N): u = i / (N - 1); x, _, z = cat(u * .5); P.append((x - (x - xa) * .5 * f * u + .17 * f * sin(u * 7) * u, Y, z - f * 1.02 * u ** 1.7 + .11 * f * sin(u * 9 + 1) * u))
        return P
    kn = empty('Kn', cat(.5), r); [wire([(s * (.19 - .19 * cos(q)), -.02, s * .07 * (1 - cos(q)) * .5 + .1 * sin(q)) for q in [2 * pi * i / 28 for i in range(29)]], .034, glow(LM, 1.6), kn) for s in (-1, 1)]; ball('Kb', .075, glow('FFFFFF', 1.2), (0, -.03, 0), parent=kn, sub=3); fl = hoop(r, .5, .03, LM, cat(.5), (90, 0, 0), n=56); SP = [orb(.04, (LM, AMBER, 'FFFFFF', TEAL)[i % 4], r, lit=1.6) for i in range(22)]; pu = orb(.1, 'FFFFFF', r, lit=2.0)
    # the camera: what it looks at, the height of the picture there, the side from which it looks
    KEY = [(0, (0, .3, 1.92), 6.0, 2.5), (B[1], (0, .3, 1.92), 5.65, 2.0), (B[1] + 24, (0, .55, 5.0), 4.1, -1.3), (B[2], (0, .55, 4.95), 3.85, -1.0), (B[2] + 28, (0, .3, 1.9), 5.6, 1.8), (B[3], (0, .3, 1.9), 5.45, 1.2), (B[3] + 26, (0, .4, 3.02), 7.1, .5), (B[4], (0, .4, 3.02), 6.95, .1)]
    def view(f):
        i = next((k for k in range(len(KEY) - 1) if f <= KEY[k + 1][0]), len(KEY) - 2); p, q = KEY[i], KEY[i + 1]; u = (f - p[0]) / (q[0] - p[0]); u = smooth(u) if q[0] - p[0] < 40 else u; t = Vector(p[1]).lerp(Vector(q[1]), u); d = Vector((lerp(p[3], q[3], u), -12.6, 2.75)).normalized() * lerp(p[2], q[2], u) / .48; c = bpy.context.scene.camera; c.location = t + d; c.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    def move(f):
        T = lambda p, q: smooth((f - p) / (q - p)); t0, t1, t2 = B[1] + 30, B[2] + 40, B[3] - 6; t3 = B[3] + 26; view(f)
        # the wrong picture
        L1.to(9 * T(3, 30) if f < B[2] else 9 * (1 - T(B[2] + 6, B[2] + 26))); hill = T(20, 46) * (1 - T(B[2] + 6, B[2] + 28)); mt.scale.z = max(.001, hill); mt.location.z = Z - (.02 if hill < .02 else 0)
        # the right one
        m = 9 * max(0, min(1, (f - t1) / (t2 - t1))); s = km(m); on = T(t1 - 8, t1); L2.to(m if f > t1 else 0); x = lerp(-1.95, 1.42, T(40, 77)) if f < B[2] else lerp(1.42, -1.95, T(B[2] + 6, B[2] + 34)) if f < t1 else sx(s); p, q = crest(x - .42), crest(x + .42); tr.location = (x, .15, Z + .045 + hill * ((p + q) / 2 - Z + .02)); tr.rotation_euler = (0, -math.atan2((q - p) * hill, .84), 0); pop(st, .21, spring((f - B[2] - 26) / 12))
        w = world(m); hide(pt, on); pt.location = (w[0], w[1] - .1, w[2]); hide(up, 1 if on > .5 else 0); hide(bar, 1 if on > .5 else 0); put(up, [(w[0], w[1] - .06, g.at(0, 0)[2]), (w[0], w[1] - .06, max(w[2], g.at(0, 0)[2] + .002))]); put(bar, [(sx(0), -.36, Z + .06), (max(x, sx(0) + .002), -.36, Z + .06)])
        # the thread
        shake = T(B[1] + 12, t0) * sin(f * 2.4) if f < t0 else 0; put(whole, [cat(i / (N - 1), shake) for i in range(N)]); hide(whole, 1 if f < t0 else 0); f_ = min(1, (f - t0) / 14) if f < t3 - 18 else 1 - T(t3 - 18, t3); f_ = f_ + (.1 * sin(max(0, f - t0 - 14) * .45) * math.exp(-max(0, f - t0 - 14) / 9) if f < t3 - 18 else 0); H = half(max(0, f_)); torn = t0 <= f < t3
        for k, (o, sd) in enumerate(zip(HL, (1, -1))):
            G_ = [(sd * x_, y_, z_) for x_, y_, z_ in H]; put(o, G_); hide(o, 1 if torn else 0); e, e2 = Vector(G_[-1]), Vector(G_[-4]); an = math.atan2(e.z - e2.z, e.x - e2.x)
            for w_, o2 in zip((-.65, .05, .7), FR[k]): put(o2, [tuple(e), (e.x + .15 * cos(an + w_), e.y, e.z + .15 * sin(an + w_))]); hide(o2, 1 if torn else 0)
        hide(tied, 1 if f >= t3 else 0); pop(kn, 1, spring((f - t3) / 9)); u = (f - t3) / 16; fl.scale = (.3 + 2.1 * smooth(u),) * 3 if 0 < u < 1 else (.0001,) * 3
        for i, o in enumerate(SP): u = (f - t3) / 24; q = i * 2.39996; v = 1.0 + .75 * (i * 7 % 5) / 4; c = cat(.5); o.location = (c[0] + cos(q) * v * u * 1.3, Y - .25, c[2] + sin(q) * v * u * 1.1 - .7 * u * u); hide(o, 1 - u if 0 < u < 1 else 0)
        u = ((f - t3 - 8) / 16) % 1 if t3 + 8 <= f < t3 + 24 else -1; pu.location = cat(max(0, u)); hide(pu, 1 if u >= 0 else 0); k = 1 + .3 * sin(pi * min(1, max(0, (f - t3) / 14))) + .1 * T(t3, t3 + 14); [setattr(o, 'scale', (k,) * 3) for o in (a, b)]; [setattr(o, 'scale', (1 + .35 * spring((f - t3 - 6 - 2 * i) / 10),) * 3) for i, o in enumerate(oth)]; [setattr(o, 'rotation_euler', (0, .22 * sin(f * .045 + i * 1.3), .3 * sin(f * .05 + i))) for i, o in enumerate((a, b, *oth))]
    return r, move


if __name__ == '__main__':
    out, mode = sys.argv[sys.argv.index('--') + 1:][:2]; q = mode.split(':'); os.makedirs(out, exist_ok=True)
    try:
        reset(); SEED[0] = 0; NIGHT[0] = 0; r, move = scene(); studio('d', SIZE, 16); [setattr(o.data, 'energy', o.data.energy * 1.75) for o in bpy.data.objects if o.type == 'LIGHT']; camera((2, -12, 5), (0, 0, 2), 60); sc = bpy.context.scene; im = sc.render.image_settings
        if q[0] == 'still':
            sc.render.resolution_percentage = 60
            for f in q[1].split(','): move(int(f)); bpy.context.view_layer.update(); shot(os.path.join(out, 'idea_%s.png' % f))
        else:
            im.file_format = 'JPEG'; im.quality = 94
            for f in range(int(q[1]), int(q[2])): move(f); bpy.context.view_layer.update(); sc.render.filepath = os.path.join(out, 'f%04d.jpg' % (f + 1)); bpy.ops.render.render(write_still=True)
            print('ROOM idea', q[1], q[2], flush=True)
    except Exception as e: import traceback; traceback.print_exc(); print('FAIL', e, flush=True)
