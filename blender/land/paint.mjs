/** node paint.mjs DIR in|far [WIDTH] : colours and light of the relief, as from a satellite on a clear evening.
 *  Reads the heights of relief.mjs, writes DIR/day_<kind>.png, for the frame of the country also DIR/night.png (lights) and DIR/data.png (R: distance to the border, G: water, B: height of the towns) */
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { BLOCK, BOX, CITY, FAR, LAKES, MINE, OASIS, P, PLATEAU, RAIL, SEA60, SPOTS, TOWNS, WATERS, block, hash, hex, noise, sm, spline } from './geo.mjs'
import { blur, dist, grid, inside, read } from './grid.mjs'

/** towards the sun: x east, y north, z up; the same direction as in src/three/world.ts */
const SUN = (() => { const v = [-8, -3.4, 6.4], l = Math.hypot(...v); return v.map(q => q / l) })()
const lin = c => Math.pow(c / 255, 2.2), C = h => hex(h).map(lin), mix = (c, d, k) => { if (k <= 0) return c; if (k > 1) k = 1; c[0] += (d[0] - c[0]) * k; c[1] += (d[1] - c[1]) * k; c[2] += (d[2] - c[2]) * k; return c }
const SAND = C('E2BE8A'), SAND2 = C('EFD6A6'), RED = C('CF9462'), CLAY = C('F1E3C4'), UST = C('D9C49C'), UST2 = C('C5A87C'), CLIFF = C('F3E7D2'), CLIFF2 = C('B98A60'), SALT = C('F6EFE2'), SALT2 = C('D8C7A8'), STEP = C('C9BC84'), STEP2 = C('A9AF6B'), HAY = C('BFAE6C'), FOOT = C('97A35A'), JUN = C('566F3C'), ROCK = C('8F7A66'), ROCK2 = C('A98F78'), REDR = C('A9694A'), GREY = C('8D8C92'), SNOW = C('FFFFFF'), DEEP = C('17678F'), SHAL = C('3FB4B8'), SILT = C('6FA79C'), TREE = C('2F6B35'), ROAD = C('EFE7D6'), C_BED = C('8C8478')
const FIELD = ['5C8A3E', '739C47', '4A7A3C', '8AA94F', 'A9B25C', 'C9BB72', 'B4966A', '3D6E38', '66944A', '7E9E4A', '4F8442', '9A8A5E', '98AE55', '557F3F'].map(C)
const ROOF = ['CFC5B4', 'BDB09B', 'AE8F74', 'C9B497', 'A3A6A8', 'D8D1C4', 'B78A68', '8E8F92', 'C4BCAE'].map(C), PARK = C('4C7D3A'), STREET = C('CFC6B6'), DUST = C('B7A68A')

if (!isMainThread) {
  const { g, far, L, W, H, y0, y1, out, night, data, box, towns, kind } = workerData, px = (box.x1 - box.x0) / (W - 1), o = new Uint8Array(out), nt = new Uint8Array(night), dt = new Uint8Array(data), at = (a, x, y) => read(a, g, x, y)
  const bi = (a, x, y) => { const u = Math.min(g.w - 1.001, Math.max(0, (x - g.x0) / g.d)), v = Math.min(g.h - 1.001, Math.max(0, (y - g.y0) / g.d)), i = u | 0, j = v | 0, p = u - i, q = v - j, k = j * g.w + i; return (a[k] * (1 - p) + a[k + 1] * p) * (1 - q) + (a[k + g.w] * (1 - p) + a[k + g.w + 1] * p) * q }
  /* a height anywhere: the fine grid inside, the coarse one outside of it */
  const Z = (x, y) => far && (x < g.x0 || x > g.x1 || y < g.y0 || y > g.y1) ? (() => { const f = far.g, u = Math.min(f.w - 1.001, Math.max(0, (x - f.x0) / f.d)), v = Math.min(f.h - 1.001, Math.max(0, (y - f.y0) / f.d)), k = (v | 0) * f.w + (u | 0), p = u % 1, q = v % 1, a = far.h; return (a[k] * (1 - p) + a[k + 1] * p) * (1 - q) + (a[k + f.w] * (1 - p) + a[k + f.w + 1] * p) * q })() : bi(L.h, x, y)
  const DIR = Array.from({ length: 10 }, (_, i) => [Math.cos(i * Math.PI / 5 + .2), Math.sin(i * Math.PI / 5 + .2)]), STEP_ = [.012, .026, .05, .09, .16, .28, .46], sx = SUN[0], sy = SUN[1], sz = SUN[2], c = [0, 0, 0], sh = Math.hypot(sx, sy)
  for (let j = y0; j < y1; j++) {
    const y = box.y1 - j * px, q0 = j * W
    for (let i = 0; i < W; i++) {
      const x = box.x0 + i * px, h = at(L.h, x, y), e = .006, hx = (at(L.h, x + e, y) - at(L.h, x - e, y)) / (2 * e), hy = (at(L.h, x, y + e) - at(L.h, x, y - e)) / (2 * e), slope = Math.hypot(hx, hy), lift = bi(L.e, x, y), dr = bi(L.dr, x, y), U = bi(L.u, x, y), sea = bi(L.sea, x, y) * (1 - U), east = sm(3.2, 8, x)
      const wx = x + .008 * noise(x * 19, y * 19, 92), wy = y + .008 * noise(x * 19, y * 19, 94), hm = bi(L.hm, x, y), n1 = noise(x * .8, y * .8, 71), n2 = noise(x * 3.1, y * 3.1, 72), n3 = noise(x * 13, y * 13, 73), n4 = noise(x * 47, y * 47, 74), mount = sm(.035, .13, h + .012 * n2) * sm(.01, .05, lift)
      /* ---- sands */
      c[0] = SAND[0]; c[1] = SAND[1]; c[2] = SAND[2]; mix(c, SAND2, .5 + .6 * n1 + .2 * n2); mix(c, RED, .55 * sm(.05, .75, noise(x * .42 + 4, y * .42, 75) + .2 * n2)); const north = sm(3.2, 6.5, y + .9 * n1 + east * 2.4) * (1 - U); mix(c, STEP, north * .75 + east * .35); mix(c, STEP2, (north * .5 + east * .4) * sm(-.2, .6, noise(x * 1.4, y * 1.4, 76)))
      const pan = noise(x * 2.4, y * 2.4, 77) + .35 * noise(x * 7, y * 7, 78); mix(c, CLAY, .24 * sm(.45, 1, pan) * (1 - sea) * sm(.1, .5, noise(x * .6, y * .6, 60))); const spk = .93 + .07 * n3 + .06 * n4; c[0] *= spk; c[1] *= spk; c[2] *= spk
      if (sea > .01) { mix(c, SALT, sea * (.6 + .35 * n2 + .2 * n1)); const bands = Math.sin((bi(L.da, x, y) + .12 * n1 + .03 * n2) * 30 + 1.6 * n2); mix(c, SALT2, sea * .38 * sm(.1, .95, bands)); mix(c, UST2, sea * .4 * sm(.1, .7, noise(x * 1.9, y * 1.9, 97))); mix(c, STEP2, sea * .3 * sm(.35, .7, noise(x * 5, y * 5, 79))) }
      if (U > .01) { mix(c, UST, U); mix(c, UST2, U * .75 * sm(-.1, .8, n1 + .4 * n2)); mix(c, CLAY, U * .4 * sm(.45, .7, pan)) }
      const cl = sm(.18, .5, slope) * sm(.02, .3, U) * sm(1, .82, U); if (cl > 0) { mix(c, CLIFF, cl); mix(c, CLIFF2, cl * .8 * sm(.1, .9, Math.sin(h * 420 + n2 * 2))) }
      /* ---- irrigated land */
      const dry = sm(.16, .06, Math.max(h - .02, slope * .12)), oa = Math.max(bi(L.oa, x, y) + .24 * n2 + .12 * n3, sm(.085, .02, dr + .04 * n2 + .03 * n3) * .95 * sm(-.75, -.2, noise(x * 1.7, y * 1.7, 59))), green = sm(.46, .53, oa) * dry * (1 - .85 * sea) * (1 - U)
      if (green > 0) {
        const t = Math.floor((noise(x * .7, y * .7, 80) + 1) * 3) * .42, X = x * Math.cos(t) + y * Math.sin(t), Y = y * Math.cos(t) - x * Math.sin(t), big = noise(x * 1.1, y * 1.1, 81) > .12 ? .042 : .028, u = X / big, a = Math.floor(u), v = Y / big / 1.5 + hash(a, 7, 3) * .8, b = Math.floor(v), split = hash(a, b, 5) > .45, fa = split ? Math.floor((u - a) * 2) : 0, r = hash(a * 2 + fa, b, 9), f = FIELD[r * FIELD.length | 0], ed = Math.min(split ? Math.min((u * 2) % 1, 1 - (u * 2) % 1) / 2 : Math.min(u - a, 1 - u + a), Math.min(v - b, 1 - v + b) * 1.5), row = .94 + .06 * Math.sin((r > .5 ? X : Y) * 1100)
        const k = [f[0] * row, f[1] * row, f[2] * row]; mix(k, FIELD[(hash(Math.floor(x * 3), Math.floor(y * 3), 4) * 5) | 0], .3); mix(k, TREE, .5 * sm(.09, .03, ed)); mix(k, TREE, .5 * sm(.3, .7, noise(x * 17, y * 17, 82))); mix(k, HAY, .5 * sm(.15, .7, noise(x * 2.6, y * 2.6, 98))); const vill = noise(x * 9, y * 9, 83) + .5 * noise(x * 30, y * 30, 84); mix(k, ROAD, .8 * sm(.72, .86, vill) * (hash(Math.floor(x * 150), Math.floor(y * 150), 6) > .45 ? 1 : .15)); mix(c, k, green)
      }
      const thin = sm(.05, .012, dr + .02 * n3) * sm(-.4, .5, noise(x * 5, y * 5, 58)) * (1 - green) * dry * (1 - sm(.4, 1, sea)); if (thin > 0) mix(c, TREE, thin * (.55 + .4 * n3))
      /* ---- mountains */
      if (mount > 0) {
        const nor = hy < 0 ? 0 : Math.min(1, hy * 1.2), wet = sm(-1, 5, x), k = [HAY[0], HAY[1], HAY[2]]; mix(k, FOOT, wet * (.45 + .4 * n2) * sm(.02, .1, h)); const rl = h + .05 * n2 + .02 * n3 + .1 * (slope - .6)
        mix(k, ROCK, sm(.1, .26, rl)); mix(k, ROCK2, .6 * sm(.1, .7, noise(x * 4, y * 4, 85)) * sm(.1, .3, rl)); mix(k, REDR, .55 * sm(.35, .7, noise(x * 1.3 + 7, y * 1.3, 86) + .2 * Math.sin(h * 90 + 3 * n2)) * sm(.06, .2, h) * sm(.62, .4, h)); mix(k, JUN, .72 * wet * nor * sm(.1, .18, h) * sm(.44, .3, h) * sm(-.3, .4, n3 + .5 * noise(x * 28, y * 28, 87))); mix(k, GREY, sm(.36, .56, rl))
        const sn = sm(.53, .66, h + 1.3 * (h - hm) + .06 * n2 + .035 * n3 - .13 * Math.max(0, slope - .8) + .07 * nor - .1 * sm(8.2, 11, x) * sm(-1.6, -3.4, y) + .02 * n1); mix(k, SNOW, sn); const gr = (1 + .1 * n4 * (1 - sn) + .06 * n3) * (1 + Math.max(-.32, Math.min(.3, (h - hm) * 3.4)) * (1 - .6 * sn)); k[0] *= gr; k[1] *= gr; k[2] *= gr; mix(c, k, mount)
      }
      /* ---- built-up ground of the towns */
      let lamp = 0, paved = 0
      for (const T of towns) {
        const X0 = x - T.x, Y0 = y - T.y, d = Math.hypot(X0, Y0); if (d > T.r * 2) continue
        if (T.big) {
          const X = X0 * T.c + Y0 * T.s, Y = Y0 * T.c - X0 * T.s, u = X / BLOCK, v = Y / BLOCK, a = Math.floor(u), b = Math.floor(v), w = block(T, a, b), f = Math.min(Math.min(u - a, 1 - u + a), Math.min(v - b, 1 - v + b)), ave = Math.min(Math.abs(X), Math.abs(Y)); mix(c, T.col, .5 * sm(1.1, .25, d / T.r + .3 * noise(x * 2.7, y * 2.7, 88)))
          if (w) {
            const k = w === 2 ? [PARK[0], PARK[1], PARK[2]] : [T.col[0], T.col[1], T.col[2]], p3 = Math.floor(u * 4), q3 = Math.floor(v * 4), g3 = Math.min(Math.min(u * 4 - p3, 1 - u * 4 + p3), Math.min(v * 4 - q3, 1 - v * 4 + q3)), hs = hash(p3, q3, T.n + 30); if (w === 2) mix(k, TREE, .6 * sm(-.2, .5, noise(x * 55, y * 55, 89))); else { if (hs > .3) mix(k, ROOF[hs * 7919 % 9 | 0], .8 * sm(.05, .16, g3)); else mix(k, TREE, .6); mix(k, DUST, .3 * sm(0, .6, n3)) }
            mix(k, STREET, .55 * sm(.1, .05, f)); mix(k, ROAD, .6 * sm(.012, .006, ave)); mix(c, k, .92); paved = 1; lamp = Math.max(lamp, (w === 2 ? .1 : .2) + 1.5 * sm(.13, .04, f) * (.4 + .6 * hash(Math.floor(x * 95), Math.floor(y * 95), 8)) + 1.4 * sm(.02, .006, ave) + (w === 1 ? .8 * hs * hs * hs : 0))
          }
        } else { const s = 1 - sm(T.r * .4, T.r * 1.15, d + T.r * (.45 * noise(x * 6, y * 6, 88) + .2 * n3)); if (s > 0) { const p3 = Math.floor(x * 105), q3 = Math.floor(y * 105), q = hash(p3, q3, 12); mix(c, DUST, s * .6); mix(c, q > .68 ? TREE : ROOF[q * 7919 % 9 | 0], s * .72); lamp = Math.max(lamp, s * (.3 + 1.3 * q * q)) } }
        lamp += .16 * T.k * Math.exp(-((d / T.r / .95) ** 2))
      }
      /* ---- roads and the railway */
      const way = bi(L.way, x, y), rail = bi(L.rail, x, y), rw = sm(.0085, .0045, way) * (1 - paved), rr = sm(.02, .012, rail); mix(c, ROAD, rw * .55 * (1 - mount * .6)); mix(c, C_BED, rr * .6); lamp = Math.max(lamp, rw * .42 * (.25 + .75 * noise(x * 26, y * 26, 90) ** 2 * 2), rr * .5)
      lamp = Math.max(lamp, green * .55 * sm(.8, .95, hash(Math.floor(x * 120), Math.floor(y * 120), 13)) * hash(Math.floor(x * 120), Math.floor(y * 120), 14))
      /* ---- light */
      let vis = 1; for (let t = .009, k = 0; k < 46 && vis > 0; k++, t *= 1.115) { const zz = h + .002 + t * sz / sh, q = (zz - Z(x + sx / sh * t, y + sy / sh * t)) / t; if (q < .055) vis = Math.min(vis, Math.max(0, .5 + q * 9)); if (zz > 1.02) break }
      let ao = 0; for (const [a, b] of DIR) { let m = 0; for (const t of STEP_) { const q = (Z(x + a * t, y + b * t) - h) / t; if (q > m) m = q } ao += 1 / (1 + m * m * 1.6) } ao /= DIR.length
      const nn = Math.hypot(hx * 1.25, hy * 1.25, 1), dif = Math.max(0, (-hx * 1.25 * sx - hy * 1.25 * sy + sz) / nn), sun = dif / sz * vis
      const wat = bi(L.wat, wx, wy); let wet = sm(.38, .62, wat), wr = sm(1.25, .72, bi(L.wr, x + .012 * n3, y + .012 * noise(x * 13, y * 13, 99)) + .2 * n3)
      let R = c[0] * (.98 * sun + .4 * ao), G = c[1] * (.9 * sun + .47 * ao), Bl = c[2] * (.76 * sun + .63 * ao)
      if (wet > 0 || wr > 0) { const dp = sm(0, .16, bi(L.din, wx, wy)), k = [SHAL[0], SHAL[1], SHAL[2]]; mix(k, DEEP, dp * .95); const li = .62 + .38 * sun; k[0] *= li; k[1] *= li; k[2] *= li; const s = [SILT[0] * li, SILT[1] * li, SILT[2] * li]; const w = Math.max(wet, wr * dry); if (wet < wr) { k[0] = s[0]; k[1] = s[1]; k[2] = s[2] } R += (k[0] - R) * w; G += (k[1] - G) * w; Bl += (k[2] - Bl) * w; lamp *= 1 - w }
      /* a slightly stronger picture */
      const lum = R * .3 + G * .59 + Bl * .11, sat = 1.12, tm = v => { v = Math.max(0, v); v = v * (1 + v * .12) / (1 + v * .22); return Math.max(0, Math.min(255, Math.pow(v, 1 / 2.2) * 255 + (hash(i, j, 1) - .5))) }, q = (q0 + i) * 3; o[q] = tm(lum + (R - lum) * sat); o[q + 1] = tm(lum + (G - lum) * sat); o[q + 2] = tm(lum + (Bl - lum) * sat)
      if (nt.length) { const l = Math.min(1, lamp), cold = sm(.75, 1.1, lamp); nt[q] = 255 * Math.min(1, l * 1.06); nt[q + 1] = 255 * Math.min(1, l * (.68 + .24 * cold)); nt[q + 2] = 255 * Math.min(1, l * (.3 + .5 * cold)); dt[q] = Math.max(0, Math.min(255, 127.5 + bi(L.bd, x, y) * 255)); dt[q + 1] = 255 * Math.max(wet, wr * dry); dt[q + 2] = 255 * sm(.4, .6, h) * mount }
    }
  }
  parentPort.postMessage(1)
}
if (isMainThread) {
  const [DIR, kind = 'in', width = kind === 'in' ? '4096' : '1990'] = process.argv.slice(2), ROOT = fileURLToPath(new URL('../../', import.meta.url)), sharp = createRequire(ROOT + 'package.json')('sharp'), t0 = Date.now(), say = s => console.log(((Date.now() - t0) / 1000).toFixed(1).padStart(6), s)
  const box = kind === 'in' ? BOX : FAR, g = grid(box, kind === 'in' ? .01 : .02), fg = grid(FAR, .02), f32 = f => { const b = readFileSync(`${DIR}/${f}.f32`), s = new Float32Array(new SharedArrayBuffer(b.length)); s.set(new Float32Array(b.buffer, b.byteOffset, b.length / 4)); return s }, sh = a => { const s = new Float32Array(new SharedArrayBuffer(a.length * 4)); s.set(a); return s }
  const lines = o => o.map(q => P(...q)), ring = JSON.parse(readFileSync(ROOT + 'blender/tex/world.json')).ring, lakes = Object.values(LAKES), shore = SEA60, ust = PLATEAU
  const L = { h: f32('h_' + kind), e: f32('e_' + kind) }, riv = WATERS.map(r => ({ ...r, w: r.w * 1.2 })), RL = riv.map(r => r.L); L.dr = sh(dist(g, RL, .3)); L.hm = sh(blur(L.h, g.w, g.h, Math.round(.13 / g.d)))
  /* distance to a river in half widths of that river; it grows from its spring */
  { const D = new Float32Array(g.w * g.h).fill(9); riv.forEach((r, i) => { const n = 7; for (let s = 0; s < n; s++) { const l = RL[i], a = Math.floor(s / n * (l.length - 1)), b = Math.ceil((s + 1) / n * (l.length - 1)), w = Math.max(.011, r.w * .5 * (.45 + .55 * Math.min(1, (s + 1) / 4))), q = dist(g, [l.slice(a, b + 1)], w * 2.4); for (let k = 0; k < D.length; k++) if (q[k] < w * 2.4) D[k] = Math.min(D[k], q[k] / w) } }); L.wr = sh(D) }
  { const M = new Uint8Array(g.w * g.h); for (const l of lakes) { const m = inside(g, l); for (let k = 0; k < m.length; k++) M[k] |= m[k] } L.wat = sh(blur(Float32Array.from(M), g.w, g.h, 1)); const d = dist(g, lakes, .5); L.din = sh(d.map((v, k) => M[k] ? v : 0)) }
  L.da = sh(dist(g, [LAKES.aral], 3.4)); L.u = sh(blur(Float32Array.from(inside(g, ust)), g.w, g.h, Math.max(1, Math.round(.02 / g.d)))); L.sea = sh(blur(Float32Array.from(inside(g, shore)), g.w, g.h, Math.round(.09 / g.d)))
  { const a = new Float32Array(g.w * g.h); for (const [lon, lat, p, q, r] of OASIS) { const [cx, cy] = P(lon, lat), c = Math.cos(r), s = Math.sin(r), R = Math.max(p, q) * 1.6; for (let j = Math.max(0, Math.floor((cy - R - g.y0) / g.d)); j < Math.min(g.h, (cy + R - g.y0) / g.d); j++) for (let i = Math.max(0, Math.floor((cx - R - g.x0) / g.d)); i < Math.min(g.w, (cx + R - g.x0) / g.d); i++) { const x = g.x0 + i * g.d - cx, y = g.y0 + j * g.d - cy, u = (x * c + y * s) / p, v = (y * c - x * s) / q, k = j * g.w + i; a[k] = Math.max(a[k], 1 - .5 * Math.hypot(u, v) ** 1.6) } } L.oa = sh(a) }
  const S = Object.fromEntries(Object.entries(CITY).map(([k, v]) => [k, v[1]])), road = (...q) => spline(q, 8); L.rail = sh(dist(g, [spline(RAIL, 10)], .06)); L.way = sh(dist(g, [road(S.andijon, [7.3, -.72], [6.6, -.5], S.toshkent), road(S.toshkent, S.yangitosh, P(70.1, 41.65)), road(S.toshkent, P(68.75, 40.5), P(67.9, 40.15), S.samarqand), road(S.samarqand, P(66.3, 39.92), P(65.5, 40.15), S.buxoro), road(P(65.5, 40.15), S.navoiy, P(64.6, 41.35), MINE), road(S.buxoro, P(63.4, 40.2), P(62.2, 40.9), P(61.4, 41.55), S.xiva), road(S.xiva, P(60.9, 41.95), S.beruniy, MINE), road(S.xiva, P(60.0, 42.1), P(59.6, 42.5), P(59.0, 43.05), S.moynoq), road(S.samarqand, P(66.9, 39.15), P(66.2, 38.9), P(65.8, 38.85), S.buxoro), road(P(66.9, 39.15), P(66.95, 38.4), P(67.2, 37.3)), road(P(67.2, 37.3), P(67.8, 38.1), P(67.95, 38.5)), road(P(59.0, 43.05), P(57.4, 43.9), P(56.2, 45.2)), road(P(70.94, 40.53), P(71.78, 40.38), P(72.36, 40.77), P(71.67, 41.0), P(70.94, 40.53)), road(P(69.24, 41.3), P(69.6, 42.32), P(68.25, 43.3), P(65.5, 44.85)), road(P(69.6, 42.32), P(71.38, 42.9), P(74.6, 42.87), P(76.9, 43.25)), road(P(63.58, 39.1), P(61.83, 37.6), P(58.4, 37.95), P(54.4, 39.5)), road(P(68.8, 38.56), P(68.78, 37.83), P(68.3, 37.1), P(67.1, 36.72))], .06))
  if (kind === 'in') { const M = inside(g, ring), d = dist(g, [[...ring, ring[0]]], .55); L.bd = sh(d.map((v, k) => M[k] ? v : -v)) }
  const towns = [...TOWNS.map(t => ({ ...t, big: 1, k: 1.2, col: C(t.col) })), ...SPOTS.map(([lon, lat, q]) => { const [x, y] = P(lon, lat); return { x, y, r: .07 + .1 * q, big: 0, n: 1, k: .55 * q } }).filter(t => !TOWNS.some(p => Math.hypot(p.x - t.x, p.y - t.y) < .8))]
  say('fields are ready'); const W = +width, H = Math.round((W - 1) * (box.y1 - box.y0) / (box.x1 - box.x0)) + 1, out = new SharedArrayBuffer(W * H * 3), night = new SharedArrayBuffer(kind === 'in' ? W * H * 3 : 0), data = new SharedArrayBuffer(kind === 'in' ? W * H * 3 : 0), N = +(process.env.N ?? 7), step = 24; let row = 0
  const far = kind === 'in' ? { g: fg, h: f32('h_far') } : null; await Promise.all(Array.from({ length: N }, () => new Promise((ok, bad) => { const run = () => { if (row >= H) return ok(); const y0 = row, y1 = Math.min(H, row += step * 4), w = new Worker(new URL(import.meta.url), { workerData: { g, far, L, W, H, y0, y1, out, night, data, box, towns, kind } }); w.on('message', () => { w.terminate(); run() }); w.on('error', bad) }; run() })))
  say('painted'); const save = (b, f) => sharp(Buffer.from(b), { raw: { width: W, height: H, channels: 3 } }).png({ compressionLevel: 3 }).toFile(`${DIR}/${f}.png`); await Promise.all([save(out, 'day_' + kind), ...(kind === 'in' ? [save(night, 'night'), save(data, 'data')] : [])]); say(`${W} x ${H}`)
}
