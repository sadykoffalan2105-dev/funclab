"""Nine places of the new Uzbekistan. Every function returns (root, names of the moving things, poster()).
usage: blender -b --factory-startup --python nx_cities.py -- OUT KEYS export[,atlas,samples] | look[:W:H:samples[:night|dusk]]"""
import sys, os, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from nx_kit import *
import nx_kit


def scene(key): r = empty('City_' + key); return r


def split_ground(r, y0, low, c='pave', c_low='pave', R=11.0):
    """two levels of the ground: the city above, a park in front of it below"""
    e = empty('Ground', (0, 0, 0), r); n = 40; up = [(R * cos(a), y0 + (R - y0) * sin(a)) for a in [pi * k / n for k in range(n + 1)]]; dn = [(R * cos(a), y0 + (R + y0) * sin(a) * .9) for a in [pi + pi * k / n for k in range(n + 1)]]
    for P, z, col in ((up, 0, c), (dn, low, c_low)): mesh_v('Pave', [(x, y, z) for x, y in P], [tuple(range(len(P)))], col, e, m='pave', rough=.75, sm=0)
    for P, z, s in ((up, 0, 1), (dn, low, -1)):
        far = [(60 * cos(a), y0 + 60 * sin(a) * (1 if s > 0 else .5)) for a in [(0 if s > 0 else pi) + pi * k / n for k in range(n + 1)]]; m = n + 1; o = mesh_v('Far', [(x, y, z) for x, y in P] + [(x, y, z) for x, y in far], [(i, m + i, m + i + 1, i + 1) for i in range(n)], 'D9E3F2', e, m='farland', rough=.95, sm=0); a_ = o.data.color_attributes['Col']; [setattr(a_.data[i], 'color', lin(c)) for i in range(m)]
    return e


# ------------------------------------------------------------------ 1. Tashkent: the lift is a function
FL = .3                                  # height of one floor


def toshkent():
    r = scene('toshkent'); Y = -1.15; LOW = -.95; split_ground(r, Y, LOW); rng = random.Random(4)
    # the wall between the levels, with a garage of three floors under the tower
    for x0, x1 in ((-60, -.95), (1.55, 60)): box_v((min(x1, 16) - max(x0, -16), .08, -LOW - .012), ((min(x1, 16) + max(x0, -16)) / 2, Y + .03, LOW / 2 - .006), r, 'D3DBEA', .004)
    for x0, x1 in ((-60, -3.6), (-2.3, -.95), (1.55, 60)): box_v((min(x1, 11) - max(x0, -11), .09, .05), ((min(x1, 11) + max(x0, -11)) / 2, Y - .02, .0), r, 'white2', .01)
    for x0, x1 in ((-8.4, -3.75), (-2.15, -1.05), (1.7, 8.4)):
        for j, (dy, zz) in enumerate(((.62, .24), (.34, .5))): slab(rrect(x1 - x0, .3, .05, 3) and [(x + (x0 + x1) / 2, y + Y - dy + .16) for x, y in rrect(x1 - x0, .3, .05, 3)], LOW, LOW + zz, 'white2', r); shrubs([(x0 + .1, Y - dy + .16), (x1 - .1, Y - dy + .16)], int((x1 - x0) * 5), r, int(x0 * 7) + j, (.07, .13), ('2F8F5B', '8FD46A') if j else ('3A9A55', 'B4E080'), LOW + zz)
    st = empty('Stairs', (-2.95, Y, LOW), r); [box_v((1.28, .13, .095), (0, -.06 - .1 * (9 - k) + .1, .047 + .095 * k), st, 'white2', .006) for k in range(10)]; [box_v((.05, 1.0, .06), (s * .66, -.5, .55), st, 'white2', .01, (radians(43), 0, 0)) for s in (-1, 1)]
    g = empty('Garage', (.3, Y, 0), r); w = 2.5; mesh_v('Gb', [(-w / 2, .9, LOW), (w / 2, .9, LOW), (w / 2, .9, 0), (-w / 2, .9, 0)], [(0, 1, 2, 3)], '33437A', g); [mesh_v('Gs', [(s * w / 2, 0, LOW), (s * w / 2, .9, LOW), (s * w / 2, .9, 0), (s * w / 2, 0, 0)], [(0, 1, 2, 3)[::s]], '3E5090', g) for s in (-1, 1)]
    for k in range(4):
        z = -FL * k; box_v((w + .02, .95, .045), (0, .47, z - .0 if k else -.022), g, 'white2', .008); led([(-w / 2, -.012, z - .03), (w / 2, -.012, z - .03)], .008, ('53D9FF', 'FFD25A', '8CF5B0', 'FF8FA0')[k], g, 4)
        if k < 3: [tube_v([(x, .06, z - FL), (x, .06, z - .03)], .03, g, 'white2', 8) for x in (-1.0, -.3, .4)]; [car(rng.choice(('azure', 'coral', 'white2', 'sun', 'cyan', 'steel')), g, (x, .42, z - FL + .022), radians(90 if rng.random() > .5 else -90), .62, 'GCar') for x in (-.95, -.66, -.02, .27)]
    # the tower with a lift
    t = empty('Hub', (0, 0, 0), r); P = [(x - .02, y - .62) for x, y in rrect(1.5, 1.02, .2, 6)]; H = 13 * FL; loft(P, H, t, 'G', bay=.125, fh=FL, col='white2', tint='sky', roof='white2'); fins(P, [FL * k - .018 for k in range(1, 14)], .035, .036, 'white2', t); f = lambda q: (1 - .1 * q, 0, 0, .02 * q); Q = [(x * .8 - .02, (y + .62) * .8 - .6) for x, y in rrect(1.5, 1.02, .2, 6)]; loft(Q, .46, t, 'G', (0, 0, H + .02), bay=.1, fh=.23, tint='ice', col='white2', roof='white2'); edge(off(Q, .02), H + .49, t, '7FE9FF', .014); edge(off(P, .04), .02, t, 'FFD98A', .01); tube_v([(-.3, -.6, H + .46), (-.3, -.6, H + 1.15)], [.018, .004], t, 'white2', 6); ball_v(.02, (-.3, -.6, H + 1.15), t, 'FF5C4D', m='led')
    s = empty('Shaft', (1.02, -.94, 0), r); q = .21; z0, z1 = LOW + .02, H + .12
    for sx in (-1, 1):
        for sy in (-1, 1): tube_v([(sx * q, sy * q, z0), (sx * q, sy * q, z1)], .017, s, 'white2', 6)
    led([(-q - .02, -q - .02, z0), (-q - .02, -q - .02, z1)], .009, '53D9FF', s, 4); led([(q + .02, -q - .02, z0), (q + .02, -q - .02, z1)], .009, '53D9FF', s, 4)
    for k in range(-3, 14): zz = FL * k; tube_v([(-q, -q, zz), (q, -q, zz), (q, q, zz), (-q, q, zz), (-q, -q, zz)], .008, s, 'steel', 4); k and box_v((.2, .3, .022), (-.3, .06, zz + .0), s, 'white2', .003) if k > -3 else None
    slab(rrect(.58, .58, .08, 4), z1, z1 + .09, 'white2', s); edge(rrect(.6, .6, .08, 4), z1 + .045, s, '7FE9FF', .012)
    cab = empty('Lift', (1.02, -.94, 0), r); box_v((.37, .37, .02), (0, 0, .02), cab, 'FFE7B5', .004, m='led'); box_v((.37, .37, .018), (0, 0, FL - .035), cab, 'white2', .004); [tube_v([(sx * .175, sy * .175, .02), (sx * .175, sy * .175, FL - .03)], .008, cab, 'sun', 4) for sx in (-1, 1) for sy in (-1, 1)]
    # the avenue, the metro on its pillars
    road([(-60, .62), (60, .62)], .62, r); road([(4.1, .9), (4.1, 20)], .5, r, z=.009); via = [(-30, 1.75), (-12, 1.62), (0, 1.5), (12, 1.62), (30, 1.75)]; viaduct(via, r, .66, 1.5); [crossing(x, .62, pi / 2, r, .56, 6, .2) for x in (-2.9, 2.2)]
    # towers
    tower_sail(r, -2.5, 3.0, 6.6, 1.25, 'sky', .25); tower_twist(r, -.55, 3.7, 4.7, .72, 75, 'teal'); tower_round(r, 1.35, 3.0, .42, 3.9, 'ice', n=12); tower_slab(r, 2.75, 3.6, .95, .5, 3.4, -.15, 'dark'); tower_slab(r, -4.3, 4.4, 1.0, .5, 3.9, .2, 'gold', 'warm', 'V'); tower_twist(r, 5.6, 4.6, 4.3, .74, -60, 'sky', c='white2'); tower_slab(r, 7.2, 3.6, .9, .55, 2.6, .1, 'teal', kind='G')
    arena(r, -6.6, 2.9, 1.5, .3); new_dome(r, 5.9, 2.55, 1.0, .12); tv_tower(r, -7.6, 8.4, 9.4)
    far_city(r, [(x, y) for x, y in ((-12, 7), (-10.4, 9.4), (-9.4, 6), (-5.6, 8.6), (-4.4, 10.4), (-2.9, 7.4), (-1.6, 9.4), (.3, 7), (1.4, 9.8), (2.7, 7.4), (4.2, 9.2), (5.6, 7.6), (7.2, 9.8), (8.4, 7), (9.8, 5.2), (10.8, 8.6), (12.4, 6.4), (-13.6, 4.4), (13.4, 3.6), (-11.6, 2.6), (10.8, 2.2), (14.6, 9.6), (-15, 9.8))], rng)
    # green on the upper level
    for x in (-8.4, -7.2, -6.1, -5.0, -3.9, -1.7, 2.3, 3.1, 4.9, 5.9, 7.0, 8.1): tree(x, .0 + .06 * sin(x * 3), rng.uniform(.62, .82), rng.choice(('ball', 'ball', 'tall')), r, int(x * 10))
    for x in (-5.6, -4.4, -1.4, .4, 2.0, 3.3, 4.8, 7.4): tree(x, 2.25 + .1 * sin(x * 5), rng.uniform(.55, .75), rng.choice(('tall', 'ball', 'young')), r, int(x * 13))
    [lawn([(x + dx, y - .42) for x, y in rrect(w_, .5, .2, 5)], r) for dx, w_ in ((-5.6, 3.4), (3.1, 1.5), (6.2, 3.4))]; [lamp2(x, .2, r, .55, -pi / 2) for x in (-6.8, -4.4, -2.0, 1.9, 4.3, 6.8)]
    # the park below: a lake with a fountain, paths, flowers
    lk = [(x - .1, y - 4.1) for x, y in ell(9.4, 2.7, 48, 2.6)]; pool2(lk, r, .03, out=.1, base=LOW)
    for x, rad, hh in ((-2.6, .34, .5), (2.4, .34, .5), (-.1, .5, .85)): jets(r, x, -4.1, 10, rad, hh, LOW + .03); jets(r, x, -4.1, 6, rad * .5, hh * 1.4, LOW + .03)
    for dx, w_, dy in ((-5.6, 3.0, -2.35), (5.4, 3.2, -2.35), (-2.4, 1.5, -2.42), (2.75, 1.4, -2.42)): L_ = [(x + dx, y + dy) for x, y in rrect(w_, .42, .2, 6)]; q_ = lawn(L_, r, .035); q_.location.z = LOW; fl = flowers(L_, r, int(w_ * 22), int(dx * 3)); fl.location.z = LOW
    for x, y, s_, k in ((-6.6, -2.3, .72, 'ball'), (-5.2, -2.4, .6, 'young'), (-4.5, -2.35, .7, 'ball'), (4.4, -2.35, .6, 'young'), (5.6, -2.3, .75, 'ball'), (6.7, -2.4, .62, 'tall'), (-7.6, -3.6, .8, 'ball'), (7.4, -3.7, .85, 'ball'), (-6.9, -5.4, .7, 'tall'), (6.9, -5.6, .7, 'ball')): tree(x, y, s_, k, r, int(x * 7), LOW)
    [bench(x, -2.05, 0, r, LOW) for x in (-4.0, 3.9)]; [lamp2(x, -2.75, r, .5, pi / 2, LOW) for x in (-6, -3.2, -1.2, 1.4, 3.3, 6)]; scooter(1.9, -1.95, .5, r, 'lime', LOW); scooter(2.06, -1.98, .6, r, 'coral', LOW)
    media(r, 'toshkent'); supertree(r, 3.72, -.02, 1.35, .48, seed=2); supertree(r, -4.47, -.12, 1.5, .54, led_c='9FD8FF', seed=3); smartstop(r, -3.3, 1.13)
    def poster(p): cab.location.z = 6 * FL
    return r, ('Lift',), poster


# ------------------------------------------------------------------ 2. New Andijan: k cars an hour
def andijon():
    r = scene('andijon'); plaza(r, 11); rng = random.Random(7); mount(r, 30, 6.4, seed=3)
    yard = [(x - .25, y - 1.92) for x, y in rrect(4.5, 3.15, .1, 3)]; e = empty('GroundYard', (0, 0, 0), r); slab(off(yard, .06), 0, .012, 'white2', e); slab(yard, 0, .02, 'asphalt', e)
    for j in range(7): x = -2.28 + .66 * j; ribbon([(x, -3.3), (x, -.55)], .018, .024, 'white2', e)
    for i in range(11): y = -3.29 + .27 * i; mesh_v('Ln', [(-2.28, y - .006, .023), (1.68, y - .006, .023), (1.68, y + .006, .023), (-2.28, y + .006, .023)], [(0, 1, 2, 3)], '8FA0CC', e, sm=0)
    # the plant with an open hall: the belt goes from the left to the right gate
    p = empty('Plant', (-.1, 1.85, 0), r); loft(rrect(7.6, 1.5, .06, 2), .98, p, 'B', bay=.32, fh=.49, tint='dark', roof='concrete'); box_v((7.9, .85, .07), (0, -1.12, 1.0), p, 'white2', .015); box_v((7.92, .02, .05), (0, -1.55, 1.0), p, 'coral', 0); led([(-3.9, -1.56, .955), (3.9, -1.56, .955)], .012, 'FFD98A', p)
    [tube_v([(x, -1.44, 0), (x, -1.44, .97)], .032, p, 'white2', 9) for x in (-3.75, -2.25, -.75, .75, 2.25, 3.75)]; box_v((7.1, .34, .13), (0, -1.12, .075), p, 'graph', .012); box_v((7.1, .28, .012), (0, -1.12, .146), p, '51618F', 0); led([(-3.5, -1.294, .1), (3.5, -1.294, .1)], .008, '53D9FF', p, 4)
    for k, x in enumerate((-2.5, -.9, .9, 2.5)): robot(r, f'Rob{k}', x - .1, 1.03, 0, radians(-90), 'sun' if k % 2 else 'FF8A3D', 1.0)
    for x in (-3.72, 3.72): box_v((.42, .62, .62), (x, -1.12, .31), p, 'white2', .03, m='gloss'); box_v((.43, .36, .34), (x, -1.12, .22), p, 'ink', .01); led([(x - .215 * (1 if x < 0 else -1), -1.32, .05), (x - .215 * (1 if x < 0 else -1), -1.32, .42), (x - .215 * (1 if x < 0 else -1), -.92, .42), (x - .215 * (1 if x < 0 else -1), -.92, .05)], .01, '8CF5B0', p, 4)
    for k in range(6):                   # teeth of the roof: light from the north, panels on the slope
        x0 = -3.6 + 1.22 * k; mesh_v('Tooth', [(x0, -.7, .98), (x0 + 1.1, -.7, .98), (x0 + 1.1, -.7, 1.34), (x0, -.7, 1.34), (x0, .72, .98), (x0 + 1.1, .72, .98)], [(0, 1, 2, 3), (3, 2, 5, 4), (0, 3, 4), (1, 5, 2)], 'white2', p, sm=0); mesh_v('TW', [(x0 + .05, -.708, 1.03), (x0 + 1.05, -.708, 1.03), (x0 + 1.05, -.708, 1.3), (x0 + .05, -.708, 1.3)], [(0, 1, 2, 3)], 'ink', p, m='trainwin'); f = lambda t, u: (x0 + .1 + .9 * u, -.6 + 1.2 * t, 1.34 - .36 * (.1 + 1.2 * t) / 1.42 + .012); cells([f(0, 0), f(0, 1), f(1, 1), f(1, 0)], 6, 6, p)
    q = empty('Clock', (-3.55, .1, 0), r); box_v((.62, .1, 2.0), (0, 0, 1.0), q, 'coral', .02, m='gloss'); box_v((.52, .012, .42), (0, -.055, 1.68), q, 'night', .004, m='gloss'); led([(-.31, -.055, .06), (.31, -.055, .06)], .01, 'FFD98A', q)
    for x, y in ((2.35, -.9), (2.35, -1.5), (2.35, -2.1)): charger(r, x, y, radians(90))
    [car(c, r, (2.75, y, .0), pi, .9, 'PCar') for c, y in (('lime', -.95), ('white2', -1.55), ('coral', -2.15))]
    road([(-60, -4.15), (60, -4.15)], .72, r); road([(4.55, -3.7), (4.55, 60)], .5, r, z=.009); crossing(3.7, -4.15, pi / 2, r, .6, 6, .22); crossing(-3.6, -4.15, pi / 2, r, .6, 6, .22)
    # the new town behind
    for k, (x, y, w, h, c) in enumerate(((-6.8, 3.4, 1.3, 1.9, 'coral'), (-5.2, 4.6, 1.2, 2.4, 'sun'), (-3.4, 4.9, 1.3, 2.7, 'cyan'), (-1.5, 4.8, 1.2, 2.2, 'coral'), (.5, 5.0, 1.4, 2.9, 'azure'), (2.6, 4.8, 1.2, 2.5, 'sun'), (6.0, 3.0, 1.3, 2.0, 'cyan'), (6.3, 5.4, 1.3, 2.8, 'coral'), (8.3, 4.4, 1.4, 2.3, 'azure'), (-8.9, 4.9, 1.4, 2.7, 'azure'))): house(r, x, y, w, .62, h, rng.uniform(-.06, .06), 'white2' if k % 2 else 'warm', c)
    tower_round(r, -2.5, 7.2, .5, 4.3, 'ice', n=13); tower_slab(r, 3.6, 7.0, 1.0, .55, 4.4, .1, 'sky'); tower_twist(r, 1.4, 8.0, 4.8, .8, 60, 'teal'); far_city(r, [(x, y) for x, y in ((-11, 7), (-8.6, 8.6), (-6, 7.6), (-4.4, 9.8), (-.6, 9.8), (5.6, 8.8), (7.6, 7.6), (10, 6.8), (11.6, 9), (-13, 5), (12.6, 4.6), (-10.6, 2.6), (10.4, 2.4))], rng, hs=(1.4, 3.2))
    for x in (-6.6, -5.6, -4.6, -2.4, -1.2, .1, 1.4, 2.6, 5.4, 6.6, 7.8): tree(x, -4.95 + .08 * sin(x * 3), rng.uniform(.5, .68), rng.choice(('ball', 'young', 'ball')), r, int(x * 11))
    [lawn([(x + dx, y + dy) for x, y in rrect(w, d, .16, 5)], r) for dx, dy, w, d in ((-4.6, -2.0, 2.4, 2.4), (6.4, -2.0, 2.7, 2.6), (-6.2, .9, 2.4, .9), (6.4, .8, 2.4, .9))]
    for x, y, k in ((-5.4, -1.3, 'ball'), (-4.4, -1.5, 'tall'), (-5.1, -2.6, 'young'), (-3.9, -2.7, 'ball'), (5.7, -1.4, 'ball'), (6.7, -1.2, 'tall'), (7.2, -2.5, 'ball'), (5.8, -2.6, 'young'), (-6.8, 1.0, 'ball'), (-5.7, 1.0, 'young'), (5.9, .9, 'ball'), (6.9, .9, 'ball')): tree(x, y, rng.uniform(.62, .85), k, r, int(x * 9))
    [lamp2(x, -3.62, r, .6, -pi / 2) for x in (-6, -2.9, 0, 2.7, 6)]; bench(-4.1, -.6, 0, r); scooter(-3.4, -.75, .4, r, 'lime'); scooter(-3.2, -.78, .5, r, 'coral')
    media(r, 'andijon'); supertree(r, -4.75, -2.1, 1.35, .5, seed=4); supertree(r, 6.35, -1.95, 1.5, .55, led_c='FFE1A0', seed=5); smartstop(r, -4.7, -3.52, c='coral')
    return r, ('Rob0', 'Rob1', 'Rob2', 'Rob3'), lambda p: None


# ------------------------------------------------------------------ 3. Navoiy: what is stored and what the sun adds
ES = .066                                # height of one MWh in the glass column


def navoiy():
    r = scene('navoiy'); plaza(r, 11, 'F6E9CC', far='EBD6AC'); rng = random.Random(5); mount(r, 27, 2.6, seed=8, c='D7AE7C', low='EBD0A2', snow='F2DDB6', at=.8); mount(r, 40, 4.6, seed=5, c='B99FB4', low='D8BFBE', snow='EAD9D2', at=.75)
    keep = []
    for k, y in enumerate((-2.75, -1.55, -.35, .85, 2.05, 3.25)): n = 9 if k < 5 else 11; keep.append(f'Row{k}'); panel_row(r, f'Row{k}', -3.35 - .12 * k, y, n, .36, .5, .74, 22)
    for k, y in enumerate((-.4, .8, 2.0, 3.2)): keep.append(f'Rov{k}'); panel_row(r, f'Rov{k}', 5.6 + .15 * k, y, 8, .36, .5, .74, 22)
    # the glass column of the battery
    H = 54 * ES; b = empty('Akku', (.95, -1.25, 0), r); slab(ell(1.7, 1.7, 36), 0, .06, 'white2', b); slab(ell(1.36, 1.36, 36), .06, .2, 'graph', b, m='gloss', rough=.3); edge(ell(1.4, 1.4, 36), .065, b, '53D9FF', .012); edge(ell(1.2, 1.2, 36), .205, b, '8CF5B0', .012)
    for k in range(4): a = pi / 4 + k * pi / 2; tube_v([(.55 * cos(a), .55 * sin(a), .2), (.55 * cos(a), .55 * sin(a), .24 + H)], .022, b, 'white2', 8, m='gloss')
    for k in range(6): edge(ell(1.1, 1.1, 32), .22 + 10 * k * ES, b, 'DCE8FF', .007)
    slab(ell(1.3, 1.3, 36), .24 + H, .36 + H, 'white2', b, m='gloss', rough=.25, ch=.03); slab(ell(.5, .5, 24), .36 + H, .46 + H, 'graph', b, m='gloss'); edge(ell(1.32, 1.32, 36), .28 + H, b, '8CF5B0', .013); mesh_v('Bolt', [(x * .5, -.67, .3 + H + z * .5) for x, z in ((.06, .5), (-.2, .02), (-.02, .02), (-.06, -.34), (.2, .16), (.02, .16))], [(0, 1, 2, 5), (5, 2, 3, 4)], 'FFD25A', b, m='led', sm=0)
    for k, y in enumerate((-.6, .1, .8)): store(r, 2.95, y, 0, 'white2', ('8CF5B0', '53D9FF', 'FFD98A')[k])
    st = empty('Station', (1.4, 1.75, 0), r); loft(rrect(1.8, .8, .06, 3), .5, st, 'G', bay=.16, fh=.25, col='white2', tint='sky', roof='white2'); slab(off(rrect(1.8, .8, .06, 3), .12), .5, .56, 'white2', st); edge(off(rrect(1.8, .8, .06, 3), .125), .53, st, 'FFD98A', .01); [cells([(x, -.32, .575), (x + .4, -.32, .575), (x + .4, .3, .69), (x, .3, .69)], 4, 6, st) for x in (-.85, -.42, .01, .44)]; tube_v([(.75, .2, .56), (.75, .2, 1.35)], [.02, .008], st, 'white2', 6); ball_v(.02, (.75, .2, 1.36), st, 'FF5C4D', m='led', sub=1)
    # the cable on the ground: light runs along it
    e = empty('GroundCable', (0, 0, 0), r); [ribbon(P, .09, .014, 'graph', e, k=8) for P in ([(-1.15, -2.75), (-.5, -2.6), (-.1, -1.7), (.3, -1.25)], [(-1.0, 3.2), (-.75, 1.5), (-.5, -.4), (.0, -1.0), (.35, -1.15)])]
    L = [(3.6, 2.6), (5.2, 5.6), (7.2, 9.6), (9.6, 14.6)]; [pylon(r, x, y, 2.5, -.65) for x, y in L]; wires(empty('GroundWire', (0, 0, 0), r), L, 2.5)
    far_city(r, [(x, y) for x, y in ((7.6, 15), (9, 13.4), (10.4, 15.4), (11.6, 13.6), (12.8, 15.2), (8.8, 17), (11.2, 17.4), (14, 16.6), (6.2, 17.4))], rng, hs=(1.0, 2.5), shades=('white2', 'warm', 'F2DEC0')); tower_slab(r, 10.2, 12.4, .8, .5, 3.1, .1, 'sky')
    road([(-60, -4.2), (60, -4.2)], .66, r, z=.012); [lamp2(x, -3.7, r, .55, -pi / 2) for x in (-5.5, -2, 1.6, 5)]
    for x, y in ((-6.2, -5.2), (-4.6, -5.0), (-2.8, -5.3), (3.4, -5.1), (5.2, -5.2), (6.8, -4.95), (2.4, 3.6), (.1, 3.9), (-.7, 4.6), (3.9, .2)): saxaul2(x, y, rng.uniform(.6, .95), r, int(x * 10))
    for x, y in ((2.2, -2.9), (3.1, -2.75), (4.0, -2.95), (4.9, -2.7)): tree(x, y, .62, 'young', r, int(x * 7))
    lawn([(x + 3.6, y - 2.85) for x, y in rrect(3.6, .5, .2, 5)], r); [tube_v([(-9 + k * .1, 0, 0), (-9 + k * .1, 0, .01)], .001, r, 'sandl', 3) for k in range(1)]; bench(2.6, -2.3, pi, r)
    media(r, 'navoiy'); smartstop(r, -4.3, -3.62, c='sun')
    return r, tuple(keep), lambda p: None


# ------------------------------------------------------------------ 4. Beruniy: the longer the blade, the slower it turns
def beruniy():
    r = scene('beruniy'); plaza(r, 11, 'E4EBD6', far='D5DDBB'); rng = random.Random(9); mount(r, 28, 2.4, seed=12, c='A9A887', low='CFCFA6', snow='E0DDBE', at=.8); mount(r, 44, 5.4, seed=2, c='9AA6C9', low='C6CFE4', snow='E6EBF6', at=.7)
    slab([(x - .5, y - 1.1) for x, y in ell(1.5, 1.5, 32)], 0, .05, 'white2', r); edge([(x - .5, y - 1.1) for x, y in ell(1.52, 1.52, 32)], .05, r, '53D9FF', .012)
    turbine(r, -.5, -1.1, 1.75, 2.45, 'Turb', z=.05)
    for n, x, y, L in (('TurA', -2.75, -.35, 20), ('TurB', 2.35, .35, 60)): q = L / 90; slab([(px + x, py + y) for px, py in ell(1.1, 1.1, 26)], 0, .04, 'white2', r); edge([(px + x, py + y) for px, py in ell(1.12, 1.12, 26)], .04, r, 'FFD25A', .01); turbine(r, x, y, 1.75, 2.45, n, z=.04)
    # storage and the substation
    for k, (x, y) in enumerate(((3.6, 1.7), (3.6, 2.4), (4.9, 1.7), (4.9, 2.4), (6.2, 1.7), (6.2, 2.4))): store(r, x, y, 0, 'white2', ('8CF5B0', '53D9FF')[k % 2])
    L = [(5.2, 3.6), (6.6, 7.0), (8.4, 11.4), (10.4, 16.4)]; [pylon(r, x, y, 2.4, -.55) for x, y in L]; wires(empty('GroundWire', (0, 0, 0), r), L, 2.4)
    # fields, a canal, greenhouses, houses with panels
    for k in range(7): x0 = -8.6 + 1.0 * k; [lawn([(x + x0 + .16 * (yy - 3), y + yy) for x, y in rrect(.78, 1.7, .06, 2)], r, .025, c, c2, False) for yy, (c, c2) in ((3.2, (('lawn', 'lawn2'), ('B7D968', '9CC957'), ('E6CF72', 'D8BC5B'))[k % 3]), (5.3, (('B7D968', '9CC957'), ('5DB65A', '3F9A57'), ('lawn', 'lawn2'))[k % 3]))]
    e = empty('GroundCanal', (0, 0, 0), r); [ribbon([(-20, 1.95), (-6, 1.9), (0, 2.0), (3, 2.9), (9, 4.6), (30, 9)], .07, .03, 'white2', e, k=8, o=s * .185) for s in (-1, 1)]; w = ribbon([(-20, 1.95), (-6, 1.9), (0, 2.0), (3, 2.9), (9, 4.6), (30, 9)], .3, .02, 'cyan', e, k=8); w.data.materials.clear(); w.data.materials.append(mat('water', .06))
    greenhouse(r, -5.6, .55, 1.7, .7, .4, .04); greenhouse(r, -5.5, -.45, 1.7, .7, .4, .04)
    for x, y, c, a in ((-7.6, -1.5, 'coral', .3), (-6.2, -2.5, 'azure', .1), (5.9, -.6, 'sun', -.2), (7.3, -1.7, 'cyan', -.3)):
        h = empty('Home', (x, y, 0), r); h.rotation_euler = (0, 0, a); loft(rrect(1.0, .75, .03, 2), .42, h, 'W', bay=.25, fh=.42, col='white2', tint='sky', roof='white2'); mesh_v('Hr', [(-.56, -.45, .4), (.56, -.45, .4), (.56, .45, .72), (-.56, .45, .72), (-.56, .45, .4), (.56, .45, .4)], [(0, 1, 2, 3), (1, 5, 2), (0, 3, 4), (2, 5, 4, 3)], c, h, sm=0); cells([(-.42, -.32, .455), (.42, -.32, .455), (.42, .26, .661), (-.42, .26, .661)], 8, 5, h); tree(x + .8, y + .1, .6, 'ball', r, int(x * 5)); tree(x - .8, y - .1, .5, 'young', r, int(x * 7))
    road([(-60, -3.7), (60, -3.7)], .62, r, z=.013); road([(1.0, -3.3), (1.0, -1.6), (.4, -1.2)], .3, r, z=.009, walk=.06, line=False)
    for x in (-7.2, -5.8, -4.6, 3.2, 4.4, 5.8, 7.2): tree(x, -4.7, rng.uniform(.55, .72), rng.choice(('ball', 'tall', 'young')), r, int(x * 9))
    lawn([(x - 4.4, y - 2.3) for x, y in rrect(2.0, 1.0, .3, 6)], r); lawn([(x + 3.9, y - 2.2) for x, y in rrect(2.6, 1.1, .3, 6)], r); flowers([(x + 3.9, y - 2.2) for x, y in rrect(2.3, .8, .3, 6)], r, 46, 4); bench(2.2, -2.2, .2, r); [saxaul2(x, y, .6, r, int(x * 5)) for x, y in ((-3.6, -1.4), (3.3, -1.0), (-1.9, 1.1), (.6, 1.1), (4.6, .5))]
    media(r, 'beruniy'); smartstop(r, -4.6, -3.12, c='cyan')
    return r, ('Turb', 'TurbR', 'TurA', 'TurAR', 'TurB', 'TurBR'), lambda p: None


# ------------------------------------------------------------------ 5. Bukhara: eleven drones, the height is a distance
DU = .56


def buxoro():
    r = scene('buxoro'); plaza(r, 11, 'EFE0D2', far='D8C3BE'); rng = random.Random(3)
    e = empty('Pads', (0, -1.55, 0), r); slab(rrect(11 * DU + .5, .86, .4, 8), 0, .1, 'white2', e, ch=.02); edge(rrect(11 * DU + .52, .88, .4, 8), .05, e, '53D9FF', .013); led([(-5 * DU, 0, .108), (5 * DU, 0, .108)], .009, 'FFD25A', e, 4)
    for k in range(-5, 6): slab([(x + k * DU, y) for x, y in ell(.42, .42, 22)], .1, .135, 'graph' if k else 'coral', e, m='gloss', rough=.25); edge([(x + k * DU, y) for x, y in ell(.44, .44, 22)], .135, e, 'FFD25A' if k == 0 else '8CF0FF', .011)
    pool2([(x, y - 3.1) for x, y in rrect(7.6, 1.15, .4, 8)], r, .03); edge([(x, y - 3.1) for x, y in rrect(7.78, 1.33, .48, 8)], .062, r, 'FFD98A', .01)
    # a guest house of brick colour with open pointed arches
    m = empty('Main', (-.1, 2.6, 0), r); loft(rrect(6.2, 1.3, .06, 2), 1.55, m, 'W', bay=.26, fh=.5, col='E8B98C', tint='gold', roof='white2'); slab(off(rrect(6.2, 1.3, .06, 2), .05), 1.55, 1.62, 'white2', m); edge(off(rrect(6.2, 1.3, .06, 2), .06), 1.6, m, 'FFC98A', .012)
    for s in (-1, 1): arch_screen(m, 2.36, 1.3, 5, .66, .3, (s * 1.92, -.95, 0), 'F6E3CF', .74, .07, 0, 'FFC98A'); box_v((2.46, .42, .06), (s * 1.92, -.8, 1.33), m, 'white2', .01)
    arch_screen(m, 1.35, 2.15, 1, 1.0, .62, (0, -1.0, 0), 'white2', .72, .16, 0, '53D9FF'); loft([(x, y - .55) for x, y in rrect(1.3, .7, .05, 2)], 2.1, m, 'G', bay=.16, fh=.3, tint='teal', col='white2', roof='white2')
    tower_round(r, -5.1, 3.4, .46, 3.5, 'gold', 'F3D9BC', 10, led_c='FFC98A'); tower_twist(r, 4.9, 4.0, 4.1, .74, 55, 'gold', 'F6E3CF', led_c='FFD08A'); terraces(r, 6.9, 2.7, 2.2, 1.0, 6, .24, -.12, 'F6E3CF', 'gold', seed=3); hotel_arc(r, -7.6, 4.6, 2.6, .5, 30, 2.3, .3, 'gold', 'F3D9BC', .3, 'FFC98A')
    wave_hall(r, -7.6, 1.4, 2.8, 1.1, .5, 4, .2, 'white2', 'E9C29A'); wave_hall(r, 7.9, 6.6, 4.4, 1.3, .6, 5, -.1); lathe_v([(.13, 0), (.09, 1.6), (.22, 1.7), (.27, 1.92), (.15, 2.0), (.02, 2.3)], r, 'white2', 16, (5.2, 7.4, 0), m='gloss'); lathe_v([(.228, 1.73), (.272, 1.9)], r, 'ink', 16, (5.2, 7.4, 0), m='trainwin')
    far_city(r, [(x, y) for x, y in ((-12, 7), (-10, 8.8), (-6, 8), (-4, 9.6), (-2.2, 7), (-.4, 9), (1.4, 7.2), (3.2, 9.4), (9.6, 9.6), (11.4, 6), (12.8, 8.6), (-13, 3.6), (13.4, 3))], rng, ('gold', 'dark', 'sky'), (1.2, 2.8), ('F3D9BC', 'E8B98C', 'white2', 'EBD0B8'))
    for s in (-1, 1): amphi(r, s * 4.75, -1.7, .72, 4, 110 if s < 0 else -70, 250 if s < 0 else 70, 'F6E3CF', step=.17, z=.09)
    for x in (-6.9, -5.8, -3.6, -2.7, 2.7, 3.6, 5.9, 7.0): tree(x, .75 + .1 * sin(x * 4), rng.uniform(.6, .8), rng.choice(('ball', 'tall')), r, int(x * 10))
    for x in (-6.8, -5.2, 5.0, 6.6): tree(x, -4.4, rng.uniform(.6, .8), 'ball', r, int(x * 12))
    [lawn([(x + dx, y + .75) for x, y in rrect(w, .55, .2, 5)], r) for dx, w in ((-5.0, 5.2), (5.0, 5.2))]; [lamp2(x, y, r, .6, a) for x, y, a in ((-3.4, -.5, 0), (3.4, -.5, pi), (-1.7, -.45, -pi / 2), (1.7, -.45, -pi / 2), (-4.3, -3.4, 0), (4.3, -3.4, pi), (-6, .3, 0), (6, .3, pi))]; bench(-2.6, -4.05, pi, r); bench(2.6, -4.05, pi, r); road([(-60, 5.4), (60, 5.4)], .6, r)
    media(r, 'buxoro'); supertree(r, -4.2, .72, 1.55, .55, led_c='FFD98A', seed=6); supertree(r, 4.25, .72, 1.55, .55, led_c='FFD98A', seed=7)
    return r, (), lambda p: None


# ------------------------------------------------------------------ 6. Khiva: the horizon is a square root
HS = .062


def xiva():
    r = scene('xiva'); plaza(r, 11, 'F3E2C6', far='E8D2AC'); rng = random.Random(6); H = 64 * HS
    t = empty('Mast', (.5, -.7, 0), r); slab(ell(1.9, 1.9, 36), 0, .05, 'white2', t); loft(ell(1.36, 1.36, 32), .34, t, 'G', (0, 0, .05), bay=.13, fh=.17, col='white2', tint='teal', roof='white2'); slab(ell(1.62, 1.62, 36), .39, .45, 'white2', t); edge(ell(1.64, 1.64, 36), .42, t, 'FFD25A', .012); lathe_v([(.13, .4), (.1, 1.2), (.085, H + .8), (.05, H + 1.15), (.012, H + 1.75)], t, 'white2', 20, m='gloss', rough=.25)
    for a in (0, pi / 2, pi, 1.5 * pi): led([(.1 * cos(a + .5), .1 * sin(a + .5), .5), (.088 * cos(a + .5), .088 * sin(a + .5), H + .8)], .008, '53D9FF', t, 4)
    ball_v(.024, (0, 0, H + 1.76), t, 'FF5C4D', m='led', sub=1); k = empty('Kapsula', (.5, -.7, .52), r); lathe_v([(.14, -.06), (.36, -.05), (.47, .03)], k, 'coral', 28, m='gloss', rough=.2); lathe_v([(.47, .03), (.485, .12), (.45, .21)], k, 'ink', 28, m='trainwin'); lathe_v([(.46, .205), (.36, .27), (.14, .29)], k, 'white2', 28, m='gloss', rough=.2); edge(ell(.97, .97, 28), .025, k, 'FFD25A', .012); edge(ell(.93, .93, 28), .215, k, '8CF0FF', .01)
    # the canal, bridges, the water stage
    C = [(-30, 1.5), (-7, 1.35), (-2, 1.5), (3, 1.2), (8, 1.5), (30, 1.9)]; e = empty('GroundCan', (0, 0, 0), r); [ribbon(C, .1, .04, 'white2', e, k=10, o=s * .51) for s in (-1, 1)]; w = ribbon(C, .92, .024, 'cyan', e, k=10); w.data.materials.clear(); w.data.materials.append(mat('water', .06)); [bridge(r, x, .72, 2.16, .46, .4) for x in (-4.2, 3.4)]
    pool2([(x - 4.3, y - 1.6) for x, y in ell(1.9, 1.9, 36)], r, .03); jets(r, -4.3, -1.6, 12, .62, .55, .03); jets(r, -4.3, -1.6, 7, .3, .9, .03); amphi(r, 5.4, -1.5, .85, 5, 50, 208, 'F6E6CB', step=.18, z=.1)
    # guest houses of the new Khiva: sand, pointed arches, turquoise
    terraces(r, -5.9, 3.6, 2.6, 1.0, 6, .25, .1, 'F0D2A6', 'teal', seed=2); m = empty('Mn', (-1.7, 3.9, 0), r); loft(rrect(3.4, 1.1, .06, 2), 1.5, m, 'W', bay=.24, fh=.38, col='E9BE86', tint='teal', roof='F0D2A6'); arch_screen(m, 3.4, 1.05, 7, .5, .26, (0, -.86, 0), 'F6E6CB', .74, .07, 0, 'FFC98A'); box_v((3.5, .4, .05), (0, -.7, 1.08), m, 'F6E6CB', .01); slab(off(rrect(3.4, 1.1, .06, 2), .05), 1.5, 1.57, 'white2', m); edge(off(rrect(3.4, 1.1, .06, 2), .06), 1.55, m, '7FE9D9', .012)
    hotel_arc(r, 2.2, 4.4, 2.4, .5, 36, 2.7, -.05, 'teal', 'F0D2A6', .28, '7FE9D9'); tower_round(r, 5.1, 4.0, .5, 3.7, 'teal', 'F0D2A6', 11, .06, '7FE9D9'); terraces(r, 7.4, 3.3, 2.2, 1.0, 5, .25, -.15, 'F0D2A6', 'gold', seed=5); wheel(r, 'Wheel', -8.6, 5.2, 1.7); lens_hall(r, -9.2, 2.9, 2.4, 1.3, .45, .1, tint='teal')
    far_city(r, [(x, y) for x, y in ((-12, 7.4), (-6.4, 7.6), (-4.4, 8.4), (-2, 7.8), (.4, 8.6), (3.4, 8), (6.2, 8.4), (9.4, 6.4), (11.8, 7.8), (12.4, 4))], rng, ('teal', 'gold', 'sky'), (.9, 2.2), ('F0D2A6', 'E9BE86', 'F6E6CB', 'white2')); T = [(-60, 6.3), (60, 6.3)]; rails(T, r); wave_hall(r, 7.4, 5.55, 3.2, .7, .42, 5, 0, 'white2', 'F0D2A6', 'teal')
    for x in (-7.6, -6.6, -5.4, -3.2, -2.2, -1.0, .2, 1.5, 2.5, 4.4, 5.6, 6.8, 8.0): tree(x, 2.45 + .08 * sin(x * 3), rng.uniform(.5, .7), rng.choice(('tall', 'ball', 'ball')), r, int(x * 10))
    [lawn([(x + dx, y + dy) for x, y in rrect(w, d, .2, 6)], r) for dx, dy, w, d in ((-6.9, -1.6, 2.2, 1.6), (-2.2, .25, 2.4, .5), (3.6, .25, 1.9, .5))]; flowers([(x - 2.2, y + .25) for x, y in rrect(2.1, .3, .12, 4)], r, 40, 5)
    for x, y, k_ in ((-7.4, -1.4, 'ball'), (-6.4, -1.9, 'tall'), (-7.0, -3.9, 'ball'), (-5.6, -4.3, 'young'), (6.4, -3.9, 'ball'), (7.5, -2.4, 'ball'), (7.6, -.4, 'tall'), (4.6, -4.4, 'young')): tree(x, y, rng.uniform(.62, .85), k_, r, int(x * 8))
    [lamp2(x, .55, r, .55, -pi / 2) for x in (-6, -3.2, -.9, 2.3, 5)]; bench(-3.0, -2.8, .5, r); bench(3.4, -3.0, -.4, r); scooter(3.0, -2.2, .8, r, 'coral')
    media(r, 'xiva'); supertree(r, -5.75, -.1, 1.55, .55, seed=8); supertree(r, 3.65, .22, 1.35, .48, led_c='FFE1A0', seed=9)
    return r, ('Kapsula', 'Wheel'), lambda p: None


# ------------------------------------------------------------------ 7. Samarkand: a parabola of water
SU = .56


def samarqand():
    r = scene('samarqand'); rng = random.Random(8); plaza(r, 11, 'pave', far='D3E0C9'); mount(r, 32, 5.2, seed=6, c='8B8FC4', low='D8C2CC', snow='FFF1E6', at=.55)
    # the rowing canal
    y0, y1 = -3.35, -.75; e = empty('GroundCanal', (0, 0, 0), r); P = [(-22, y0), (22, y0), (22, y1), (-22, y1)]; pool2(P, r, .02, 'white2', .1); [dashes([(-22, y), (22, y)], .42, .1, .035, .024, c, e) for y, c in ((-2.65, 'coral'), (-1.2, 'sun'))]; led([(-22, y1 + .1, .055), (22, y1 + .1, .055)], .011, '53D9FF', r, 4); led([(-22, y0 - .1, .055), (22, y0 - .1, .055)], .011, 'FFD98A', r, 4)
    n = empty('Nozzles', (0, -2.0, .02), r)
    for s in (-1, 1): lathe_v([(.2, 0), (.22, .05), (.17, .09), (.1, .12), (.055, .2), (.04, .2)], n, 'white2', 20, (s * 2 * SU, 0, 0), m='gloss', rough=.2); edge([(x + s * 2 * SU, y) for x, y in ell(.4, .4, 20)], .05, n, '8CF0FF' if s < 0 else 'FFD25A', .011)
    tube_v([(-2 * SU, 0, .03), (2 * SU, 0, .03)], .02, n, 'steel', 6); bridge(r, -5.0, -3.75, -.35, .5, .62); bridge(r, 7.6, -3.75, -.35, .5, .62)
    # eight guest houses around the congress centre
    lens_hall(r, .2, 2.0, 3.6, 1.5, .55, 0, tint='sky', lift=.42); hotel_arc(r, -3.5, 3.4, 2.6, .5, 33, 3.4, .14, 'sky', 'white2', .34); hotel_arc(r, 3.9, 3.4, 2.6, .5, 33, 3.4, -.14, 'sky', 'white2', .34); terraces(r, -6.6, 2.4, 2.5, 1.1, 7, .25, .16, 'white2', 'teal', seed=4); terraces(r, 6.9, 2.4, 2.5, 1.1, 7, .25, -.16, 'white2', 'gold', seed=7); tower_twist(r, -1.3, 5.2, 4.6, .8, 65, 'teal'); tower_round(r, 1.5, 5.4, .52, 4.2, 'ice', n=12); tower_sail(r, -8.9, 4.4, 4.6, 1.1, 'teal', .3); tower_slab(r, 9.4, 4.2, 1.2, .55, 3.6, -.2, 'sky')
    book_hall(r, 6.2, 9.6, 1.5, -.12); far_city(r, [(x, y) for x, y in ((-13, 6), (-11, 8.4), (-7.4, 8.8), (-5, 9.6), (-2.8, 9), (.4, 9.6), (2.4, 11), (11.6, 7), (13, 9.4), (14, 5))], rng, hs=(1.2, 3.0), shades=('white2', 'warm', 'E3E9F6'))
    # the embankment
    for x in (-8.2, -7.1, -6.1, -3.7, -2.6, -1.5, 1.6, 2.7, 3.8, 4.9, 6.0, 8.6): tree(x, .55 + .06 * sin(x * 4), rng.uniform(.55, .74), rng.choice(('ball', 'ball', 'tall')), r, int(x * 9))
    [lawn([(x + dx, y + .55) for x, y in rrect(w, .5, .2, 5)], r) for dx, w in ((-7.0, 3.2), (-2.6, 3.0), (3.6, 5.6))]; flowers([(x, y + .62) for x, y in rrect(1.0, .4, .18, 5)], r, 34, 3); [lamp2(x, -.02, r, .55, -pi / 2) for x in (-7.4, -5.8, -3.6, -1.8, 0, 1.8, 3.6, 5.4, 6.8)]; [bench(x, .15, 0, r) for x in (-2.7, 1.0, 4.4)]
    for x in (-6.8, -3.4, -1.9, 2.4, 4.0, 6.4): tree(x, -4.55 + .1 * sin(x), rng.uniform(.55, .7), rng.choice(('young', 'ball')), r, int(x * 13))
    [lawn([(x + dx, y - 4.5) for x, y in rrect(w, .5, .2, 5)], r) for dx, w in ((-2.8, 2.6), (3.3, 2.6), (-7.2, 2.2), (6.9, 2.2))]; scooter(.6, -3.9, .3, r, 'lime')
    media(r, 'samarqand'); [supertree(r, x, .6, h_, q, led_c=c_, seed=k) for k, (x, h_, q, c_) in enumerate(((2.12, 1.35, .46, '8CF5E6'), (3.25, 1.75, .6, '9FD8FF'), (4.4, 1.35, .46, '8CF5E6')))]
    return r, ('Nozzles',), lambda p: None


# ------------------------------------------------------------------ 8. New Tashkent: a cube of modules
def yangitosh():
    r = scene('yangitosh'); plaza(r, 11, 'E9E6DE', far='DDE2D2'); rng = random.Random(11); mount(r, 30, 6.0, seed=9)
    e = empty('GroundPad', (0, 0, 0), r); slab([(x, y - 1.35) for x, y in rrect(3.1, 3.1, .1, 3)], 0, .05, 'concrete', e); edge([(x, y - 1.35) for x, y in rrect(3.12, 3.12, .1, 3)], .045, e, 'FFD25A', .012)
    for s in (-1, 1): [box_v((.24, .06, .012), (s * (1.42 - .3 * k), -2.98, .05), e, 'sun' if k % 2 else 'graph', 0) for k in range(4)]
    crane(r, -2.35, .55, 4.1, 3.4, radians(-35), 'sun', 'Crane'); crane(r, 5.6, 4.2, 4.8, 2.4, radians(200), 'coral', 'Crane2')
    # parts that wait: modules on the ground and on a lorry
    for x, y, z in ((2.35, -.5, 0), (2.8, -.5, 0), (2.35, -.05, 0), (2.57, -.35, .4), (3.2, -.45, 0)): box_v((.4, .4, .4), (x, y, z + .2), r, ('white2', 'sun', 'cyan', 'coral', 'azure')[int(x * 100) % 5], .015); box_v((.24, .012, .22), (x, y - .203, z + .2), r, 'ink', 0, m='trainwin')
    frame_house(r, 4.3, 2.9, 1.5, .8, 11, .22, -.05, 4); frame_house(r, -5.0, 3.6, 1.3, .8, 9, .22, .08, 3, c2='sun')
    # what is ready
    terraces(r, -7.4, 2.6, 2.2, 1.0, 7, .25, .15, 'white2', 'sky', seed=6); tower_sail(r, .4, 5.0, 5.6, 1.1, 'sky', .1); tower_twist(r, 2.7, 6.2, 4.6, .78, 70, 'teal'); tower_slab(r, -2.6, 5.2, 1.1, .55, 3.8, .1, 'gold', 'warm', 'V'); tower_round(r, -.9, 7.6, .5, 4.0, 'ice'); lens_hall(r, -1.4, 2.7, 3.2, 1.4, .5, 0, tint='teal'); house(r, 7.2, 2.7, 1.4, .65, 2.2, -.1, 'white2', 'azure'); house(r, 8.9, 3.8, 1.4, .65, 2.6, -.1, 'warm', 'coral'); house(r, -9.4, 4.4, 1.4, .65, 2.4, .1, 'white2', 'sun')
    far_city(r, [(x, y) for x, y in ((-12, 7), (-9.8, 8.4), (-7, 6.6), (-5, 8.4), (4.6, 8.6), (6.8, 7), (8.8, 8.4), (11, 6.2), (12.6, 8.6), (-13.4, 4.4), (13, 3.4))], rng, hs=(1.6, 3.6))
    # a park with a fountain that dances
    pool2([(x - 4.7, y - 1.9) for x, y in ell(2.6, 2.0, 40, 2.4)], r, .03); [jets(r, x, -1.9, 8, .26, h, .03) for x, h in ((-5.4, .5), (-4.7, .95), (-4.0, .5))]; edge([(x - 4.7, y - 1.9) for x, y in ell(2.78, 2.18, 40, 2.4)], .062, r, '53D9FF', .012)
    [lawn([(x + dx, y + dy) for x, y in rrect(w, d, .22, 6)], r) for dx, dy, w, d in ((-4.7, -.25, 2.6, .6), (-7.2, -1.8, 1.4, 2.4), (6.0, -1.7, 2.4, 2.4), (5.2, .55, 3.2, .5))]
    for x, y, k in ((-5.6, -.2, 'ball'), (-4.6, -.3, 'tall'), (-3.7, -.2, 'ball'), (-7.2, -1.1, 'ball'), (-7.3, -2.4, 'ball'), (5.4, -1.1, 'ball'), (6.6, -1.0, 'tall'), (5.6, -2.4, 'young'), (6.7, -2.3, 'ball'), (4.2, .55, 'young'), (5.4, .6, 'young'), (6.4, .5, 'young')): tree(x, y, rng.uniform(.6, .82), k, r, int(x * 9))
    road([(-60, -4.05), (60, -4.05)], .72, r); road([(-60, 1.35), (60, 1.35)], .5, r, z=.009); [lamp2(x, -3.55, r, .6, -pi / 2) for x in (-6, -3, 0, 3, 6)]; [tree(x, -4.85, rng.uniform(.52, .68), 'young', r, int(x * 11)) for x in (-6, -4.2, -2.4, 2.4, 4.2, 6)]
    for a, b in (((-1.75, -3.15), (-1.75, .35)), ((-1.75, .35), (1.75, .35)), ((1.75, .35), (1.75, -3.15))):       # a light fence around the building site
        n = 9; [tube_v([(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, 0), (a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, .2)], .009, r, 'white2', 4) for k in range(n + 1)]; tube_v([(*a, .19), (*b, .19)], .011, r, 'coral', 4)
    media(r, 'yangitosh'); supertree(r, -6.35, -.45, 1.65, .58, seed=10); supertree(r, 4.8, .56, 1.45, .5, led_c='FFE1A0', seed=11); smartstop(r, 4.5, -3.42, c='lime')
    return r, ('CraneA', 'Crane2A'), lambda p: None


# ------------------------------------------------------------------ 9. Moynaq: the sea goes away, the saxaul comes
SEA = dict(x0=-.2, y0=-2.4, dx=-3.0, dy=1.7, R=5.4)


def sea_dry(x, y):
    """how far (0..10) the sea has left when a place becomes dry: the same formula moves the water in the browser"""
    q = SEA
    for i in range(1000):
        a = 67.5 - .06 * i; k = min(1, (67.5 - a) / 58)
        if math.hypot(x - q['x0'] - q['dx'] * k, y - q['y0'] - q['dy'] * k) > q['R'] * math.sqrt(max(0, a) / 67.5) + .15: return min(9.4, k * 10)
    return 99


def moynoq():
    r = scene('moynoq'); plaza(r, 11, 'F4E3BE', far='EBD5A6'); rng = random.Random(3); mount(r, 30, 2.2, seed=14, c='D9BC8C', low='EDD9AE', snow='F5E7C6', at=.85); ph = [rng.uniform(0, 6) for _ in range(4)]
    s = empty('Sea', (SEA['x0'], SEA['y0'], .012), r); n = 96; rad = lambda a: 1 + .03 * sin(3 * a + ph[0]) + .022 * sin(5 * a + ph[1]) + .012 * sin(9 * a + ph[2]); mat('water', .06); V = [(0, 0, .02)] + [(q * rad(a) * cos(a), q * rad(a) * sin(a), .016 if q < 1 else .004) for q in (.5, 1) for a in [2 * pi * i / n for i in range(n)]]; mesh_obj('SeaM', V, [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)] + [(1 + i, 1 + n + i, 1 + n + (i + 1) % n, 1 + (i + 1) % n) for i in range(n)], mat('water', .06), lambda f, v, c: (c.x, c.y), 0, s); s.scale = (SEA['R'], SEA['R'], 1)
    trawler(r, 'ShipA', (.95, -1.65, .02), .28, .92, seed=1); trawler(r, 'ShipB', (-2.0, -2.9, .02), -.5, .66, 'A34A2A', 'E9B44C', 4); trawler(r, 'ShipC', (3.3, -.55, .02), 2.6, .6, '9C4B30', '3E8F9E', 7)
    # the high shore: a museum, a light, a science station
    e = empty('GroundShore', (0, 0, 0), r); [slab([(x, y + 8.6 + q * .1) for x, y in rrect(44, 13.2 - q * .3, 1.2, 6)], .07 * q, .07 * (q + 1), ('EED9AC', 'F6E8C8', 'F1DEB5')[q], e) for q in range(3)]; H = .21; t = empty('Up', (0, 0, H), r)
    m = empty('Museum', (-1.2, 3.6, 0), t); loft(rrect(3.4, 1.0, .08, 3), .62, m, 'G', bay=.17, fh=.31, col='white2', tint='teal', roof='white2'); V = [(1.95 * (-1 + 2 * i / 20), y_, .7 + .34 * (abs(-1 + 2 * i / 20) ** 2.2) + .04) for i in range(21) for y_ in (-.8, .75)]; o = mesh_v('Rf', V, [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(20)], 'white2', m, m='gloss', rough=.25, sm=60); md = o.modifiers.new('s', 'SOLIDIFY'); md.thickness = .05; led([(x, y_ - .01, z) for x, y_, z in V[::2]], .012, 'FFD98A', m, 4); slab(rrect(4.2, 2.0, .1, 3), 0, .04, 'walk', m)
    l = empty('Light', (2.3, 2.9, 0), t); lathe_v([(.36, 0), (.34, .1), (.2, .12), (.12, 1.55), (.2, 1.62), (.2, 1.68), (.1, 1.69)], l, 'white2', 20, m='gloss', rough=.3); [lathe_v([(.213 - .056 * z, z), (.213 - .056 * (z + .26), z + .26)], l, 'coral', 20, m='gloss', rough=.3) for z in (.35, .9)]; lathe_v([(.09, 1.69), (.09, 1.86)], l, 'FFE1A0', 14, m='led'); lathe_v([(.14, 1.86), (.08, 1.95), (0, 2.0)], l, 'coral', 16, m='gloss')
    sc = empty('Science', (5.2, 3.6, 0), t); loft(rrect(1.7, .9, .08, 3), .5, sc, 'G', bay=.17, fh=.25, col='white2', tint='sky', roof='white2'); lathe_v([(.36, .5), (.36, .62), (.33, .78), (.2, .93), (0, .98)], sc, 'white2', 24, (.4, 0, 0), m='gloss'); [cells([(x, -.35, .56), (x + .34, -.35, .56), (x + .34, .25, .74), (x, .25, .74)], 3, 5, sc) for x in (-.78, -.42)]; tube_v([(-.95, .2, 0), (-.95, .2, 1.5)], [.02, .01], sc, 'white2', 6); [tube_v([(-.95, .2, z), (-.75, .2, z)], .008, sc, 'steel', 4) for z in (1.1, 1.4)]; slab(rrect(2.3, 1.5, .1, 3), 0, .04, 'walk', sc)
    greenhouse(t, -4.7, 3.0, 1.8, .74, .42, .06); greenhouse(t, -4.6, 4.1, 1.8, .74, .42, .06); [yurt2(t, x, y, .95, c2=c) for x, y, c in ((-7.0, 3.2, 'coral'), (-8.3, 4.0, 'azure'), (7.7, 3.4, 'sun'), (8.9, 4.4, 'coral'))]
    for k in range(3): panel_row(t, f'Prow{k}', 1.6, 5.0 + 1.0 * k, 9, .36, .5, .74, 24)
    turbine(t, -3.0, 7.0, 1.0, 2.3, 'WindA'); turbine(t, 7.6, 7.8, 1.0, 2.3, 'WindB'); [tree(x, y, rng.uniform(.5, .66), 'young', t, int(x * 9)) for x, y in ((-3.1, 2.75), (.9, 2.75), (3.6, 2.8), (4.1, 4.6), (6.7, 2.8), (-6.0, 2.9))]; [bench(x, 2.55, 0, t) for x in (-1.9, -.6)]
    # what grows on the dry bottom
    D = empty('Dry', (0, 0, 0), r); k = 0
    for j in range(6):
        for i in range(9):
            x, y = -1.0 + .82 * i + rng.uniform(-.1, .1) + .2 * (j % 2), -5.0 + .78 * j + rng.uniform(-.07, .07)
            if min(math.hypot(x - .95, (y + 1.65) * 1.7), math.hypot(x + 2, y + 2.9), math.hypot(x - 3.3, y + .55)) < 1.12 or y > .9: continue
            k += 1; saxaul2(x, y, rng.uniform(.5, .82), D, k)
    for x, y, a, s_ in ((-.8, -4.0, 1.0, .5), (4.6, -2.9, -.4, .55)): q = empty('Bt', (x, y, -.03), D); q.rotation_euler = (radians(12), radians(5), a); q.scale = (s_, s_, s_); trawler(q, 'Wreck', seed=int(x * 5))
    q = empty('Anc', (2.4, -3.1, .02), D); q.rotation_euler = (radians(-72), 0, .5); q.scale = (1.3,) * 3; tube_v([(0, 0, 0), (0, 0, .42)], .022, q, '8C4A2F', 7); tube_v([(-.17, 0, .12), (-.1, 0, .03), (0, 0, 0), (.1, 0, .03), (.17, 0, .12)], .02, q, '8C4A2F', 7); tube_v([(-.09, 0, .36), (.09, 0, .36)], .014, q, '8C4A2F', 6)
    [lathe_v([(0, .012), (.03, .008), (.045, 0), (.03, -.002), (0, 0)], D, 'white2', 7, (rng.uniform(-2, 4.6), rng.uniform(-5, 0), .012)) for _ in range(16)]
    media(r, 'moynoq')
    def poster(p): o = next(q for q in descend(r) if q.name == 'Sea'); o.scale = (2.4, 2.4, 1); o.location = (-3.0, -.9, .012)
    return r, ('Sea', 'ShipA', 'ShipB', 'ShipC', 'Dry', 'WindAR', 'WindBR'), poster


CITY = dict(toshkent=toshkent, andijon=andijon, navoiy=navoiy, beruniy=beruniy, buxoro=buxoro, xiva=xiva, samarqand=samarqand, yangitosh=yangitosh, moynoq=moynoq)
VIEW = dict(toshkent=((2.0, -13.6, 4.1), (.35, 0, 1.62)), andijon=((1.6, -12.8, 6.3), (0, 0, .95)), navoiy=((1.8, -13.0, 4.9), (0, 0, 1.45)), beruniy=((1.4, -13.4, 4.0), (0, 0, 1.75)), buxoro=((1.4, -13.6, 3.7), (0, 0, 1.75)), xiva=((2.0, -12.6, 6.6), (0, 0, 1.5)), samarqand=((1.6, -13.6, 3.9), (0, 0, 1.6)), yangitosh=((2.2, -13.0, 5.2), (0, 0, 1.45)), moynoq=((2.6, -12.4, 6.6), (.3, 0, .55)))


APART = ('water', 'pave', 'farland', 'farhill', 'led', 'facG', 'facW', 'facB', 'facV', 'grass', 'trainwin', 'jet', 'solar')


def one_skin(root):
    """a few materials for the whole city: every other colour lives in the vertices"""
    R = dict(gloss=.22, paint=.6, foliage=.7, grass=.85, pave=.72, trainwin=.1, jet=.2, farland=.95, farhill=.95, solar=.16)
    for o in descend(root):
        if o.type != 'MESH': continue
        n = o.data.materials[0].name.split('.')[0]
        if not n.endswith('_v') or n[:-2] not in R and n != 'led_v': continue
        if o.data.users > 1: o.data = o.data.copy()
        o.data.materials.clear(); o.data.materials.append(led_m() if n == 'led_v' else V_(n[:-2], R[n[:-2]]))


def export_city(k, out, size=1536, smp=48):
    t = time.time(); reset(); SEED[0] = 0; root, keep, _ = CITY[k]()
    for o in list(descend(root)):
        for md in list(o.modifiers): bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier=md.name)
    T = [time.time() - t]; fewer_materials(root, APART); one_skin(root); tag_pop(root, keep, dry=sea_dry); merge_static(root, keep); T.append(time.time() - t); orient(root, keep); T.append(time.time() - t); n = tris(root); bake_shade(root, keep, size, smp, 1.4, ('farland', 'farhill', 'jet', 'led')); T.append(time.time() - t); print('TIME', [round(x, 1) for x in T], flush=True)
    export(root, os.path.join(out, f'city_{k}.glb'), colours='ACTIVE'); print('CITY', k, n, 'tris', round(time.time() - t, 1), 's', flush=True)


if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:]; out, keys, mode = a[0], a[1].split(','), a[2]
    for k in keys:
        if mode.startswith('export'): q = mode.split(','); export_city(k, out, int(q[1]) if len(q) > 1 else 1536, int(q[2]) if len(q) > 2 else 48); continue
        q = mode.split(':') + [''] * 5; reset(); SEED[0] = 0; NIGHT[0] = 1.0 if q[4] else 0; root, keep, poster = CITY[k](); poster(None); daylight((int(q[1] or 1280), int(q[2] or 640)), int(q[3] or 16), night={'': False, 'night': True, 'dusk': 'dusk'}[q[4]]); v = VIEW[k]; camera(*v, 36 * (int(q[2] or 640) and 1) * 1.0); bpy.context.scene.camera.data.sensor_fit = 'VERTICAL'; bpy.context.scene.camera.data.angle_y = radians(31); shot(os.path.join(out, f'look_{k}{"_" + q[4] if q[4] else ""}.png')); print('TRIS', k, tris(root), flush=True)
