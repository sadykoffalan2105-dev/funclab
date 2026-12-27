/** node relief.mjs OUT_DIR : the heights. Ranges are lifted, rivers cut them (stream power law, implicit scheme of Braun and Willett 2013), then the plains, plateaus, dunes and beds of the rivers are added.
 *  Writes h_far.f32 (0.02 per cell) and h_in.f32 (0.01 per cell, the frame of the country) */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { BOX, FAR, LAKES, MASS, MINE, P, PLATEAU, RAIL, RANGE, SEA60, TOWNS, WATERS, fbm, noise, ridge, sm, spline } from './geo.mjs'
import { blur, dist, grid, inside, read } from './grid.mjs'
const OUT = process.argv[2]; mkdirSync(OUT, { recursive: true }); const t0 = Date.now(), say = s => console.log(((Date.now() - t0) / 1000).toFixed(1).padStart(6), s)

/** lift and river cutting; `fix` cells keep their height */
function carve(z, U, fix, K, g, steps, dt, D) {
  const { w, h, d } = g, n = w * h, rec = new Int32Array(n), len = new Float32Array(n), nd = new Int32Array(n + 1), don = new Int32Array(n), st = new Int32Array(n), A = new Float32Array(n), tmp = new Float32Array(n), N = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, Math.SQRT2], [-1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, -1, Math.SQRT2]].map(([a, b, l]) => [b * w + a, l * d])
  for (let s = 0; s < steps; s++) {
    for (let i = 0; i < n; i++) if (!fix[i]) z[i] += U[i] * dt
    nd.fill(0); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = j * w + i; rec[k] = k; if (fix[k] || !i || !j || i === w - 1 || j === h - 1) continue; let b = 0; for (const [o, l] of N) { const q = (z[k] - z[k + o]) / l; if (q > b) { b = q; rec[k] = k + o; len[k] = l } } if (rec[k] !== k) nd[rec[k] + 1]++ }
    for (let k = 0; k < n; k++) nd[k + 1] += nd[k]; const at = nd.slice(); for (let k = 0; k < n; k++) if (rec[k] !== k) don[at[rec[k]]++] = k
    let top = 0; const go = []; for (let k = 0; k < n; k++) if (rec[k] === k) { go.push(k); while (go.length) { const q = go.pop(); st[top++] = q; for (let i = nd[q]; i < nd[q + 1]; i++) go.push(don[i]) } }
    A.fill(d * d); for (let i = n - 1; i >= 0; i--) { const k = st[i]; if (rec[k] !== k) A[rec[k]] += A[k] }
    for (let i = 0; i < n; i++) { const k = st[i], r = rec[k]; if (r !== k) { const F = K[k] * dt * Math.sqrt(A[k]) / len[k]; z[k] = (z[k] + F * z[r]) / (1 + F) } }
    const q = D * dt / d / d; for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) { const k = j * w + i; tmp[k] = fix[k] ? 0 : q * (z[k - 1] + z[k + 1] + z[k - w] + z[k + w] - 4 * z[k]) } for (let k = 0; k < n; k++) z[k] += tmp[k]
  }
  return A
}

/* ---------------------------------------------------------------- the lift; PLAINS=1 takes the mountains of the last run */
const keep = f => `${OUT}/${f}.f32`, save = (f, a) => writeFileSync(keep(f), Buffer.from(a.buffer, a.byteOffset, a.byteLength)), load = f => { const b = readFileSync(keep(f)); return new Float32Array(b.buffer, b.byteOffset, b.length / 4) }, quick = !!process.env.PLAINS && existsSync(keep('c_in')), G2 = grid(FAR, .02), G3 = grid(BOX, .01)
if (!quick) {
const G1 = grid(FAR, .04); const env = g => {
  const E = new Float32Array(g.w * g.h), at = new Int32Array(E.length), rd = new Float32Array(E.length), rm = new Float32Array(E.length), nm = new Float32Array(E.length)      /* the lines are read a little beside themselves, so that no range is straight */
  for (let k = 0; k < E.length; k++) { const x = g.x0 + k % g.w * g.d, y = g.y0 + (k / g.w | 0) * g.d, u = Math.round((x + .3 * noise(x * .8, y * .8, 61) + .13 * noise(x * 2.3, y * 2.3, 62) - g.x0) / g.d), v = Math.round((y + .3 * noise(x * .8, y * .8, 63) + .13 * noise(x * 2.3, y * 2.3, 64) - g.y0) / g.d); at[k] = u < 0 || v < 0 || u >= g.w || v >= g.h ? -1 : v * g.w + u; rd[k] = .5 + 1.05 * ridge(x * 1.15, y * 1.15, 3, 65); rm[k] = .25 + 1.1 * ridge(x * .95, y * .95, 4, 67); nm[k] = .5 * noise(x * .7, y * .7, 66) }
  for (const [L, z, w] of RANGE) { const D = dist(g, [spline(L.map(q => P(...q)), 8)], w * 3.6); for (let k = 0; k < E.length; k++) { if (at[k] < 0) continue; const s = D[at[k]]; if (s >= w * 3.6) continue
    const q = s / w, e = z * (Math.exp(-q * q) * .66 + .3 * Math.exp(-q * q * .3)) * rd[k]; E[k] = Math.max(E[k], e) + .3 * Math.min(E[k], e) } }
  for (const [lon, lat, a, b, r, z] of MASS) { const [cx, cy] = P(lon, lat), c = Math.cos(r), s = Math.sin(r); for (let k = 0; k < E.length; k++) { const x = g.x0 + k % g.w * g.d, y = g.y0 + (k / g.w | 0) * g.d, u = ((x - cx) * c + (y - cy) * s) / a, v = ((y - cy) * c - (x - cx) * s) / b, q = u * u + v * v; if (q < 2.2) E[k] += z * sm(2.2, .3, q + nm[k]) * rm[k] * .8 } }
  /* plains around the cities and a pass for the railway */
  for (const [c, r] of [...Object.keys(CITY).map(k => [CITY[k][1], TOWN[k][0]]), [MINE, .7]]) for (let k = 0; k < E.length; k++) { const q = Math.hypot(g.x0 + k % g.w * g.d - c[0], g.y0 + (k / g.w | 0) * g.d - c[1]); if (q < r * 2.2) E[k] *= sm(r * 1.05, r * 2.1, q) }
  const R = dist(g, [spline(RAIL, 6)], .5); for (let k = 0; k < E.length; k++) E[k] *= .12 + .88 * sm(.07, .42, R[k]); return E
}
let E = env(G1); say('lift'); const lith = g => Float32Array.from({ length: g.w * g.h }, (_, k) => .75 + .45 * fbm((g.x0 + k % g.w * g.d) * 2.1, (g.y0 + (k / g.w | 0) * g.d) * 2.1, 3, 11))
let z = Float32Array.from(E, (e, k) => e * .12 + .004 * noise((k % G1.w) * .31, (k / G1.w | 0) * .31, 8)), fix = Uint8Array.from(E, e => e < .012 ? 1 : 0); for (let k = 0; k < z.length; k++) if (fix[k]) z[k] = 0
const C = .52; carve(z, E.map(e => e * C), fix, lith(G1), G1, 90, .12, .0011); say('rivers cut, 0.04')
const finer = (a, g, q) => { const o = new Float32Array(q.w * q.h); for (let j = 0; j < q.h; j++) for (let i = 0; i < q.w; i++) o[j * q.w + i] = read(a, g, q.x0 + i * q.d, q.y0 + j * q.d); return o }
const E2 = finer(E, G1, G2); let z2 = finer(z, G1, G2), fix2 = Uint8Array.from(E2, e => e < .012 ? 1 : 0); for (let k = 0; k < z2.length; k++) z2[k] = fix2[k] ? 0 : Math.max(0, z2[k] + E2[k] * .05 * noise((k % G2.w) * .37, (k / G2.w | 0) * .37, 21))
carve(z2, E2.map(e => e * C), fix2, lith(G2), G2, 26, .06, .0005); say('rivers cut, 0.02')
/* heights of the crests: the wanted envelope */
{ let a = 0, b = 0; for (let k = 0; k < z2.length; k++) if (E2[k] > .3) { a += z2[k]; b += E2[k] } const k = .62 * b / a; say('mean height to lift ' + (a / b).toFixed(3) + ', scale ' + k.toFixed(2)); for (let i = 0; i < z2.length; i++) z2[i] *= k }
/* the frame of the country, twice finer: small valleys are cut once more */
const E3 = finer(E2, G2, G3); let z3 = finer(z2, G2, G3), fix3 = Uint8Array.from(E3, e => e < .012 ? 1 : 0); for (let k = 0; k < z3.length; k++) z3[k] = fix3[k] ? 0 : Math.max(0, z3[k] + E3[k] * .035 * noise((k % G3.w) * .41, (k / G3.w | 0) * .41, 25))
carve(z3, E3.map(e => e * C * .6), fix3, lith(G3), G3, 7, .03, .00022); say('rivers cut, 0.01'); save('c_far', z2); save('c_in', z3); save('e_far', E2); save('e_in', E3)
}

/* ---------------------------------------------------------------- plains */
const riv = WATERS.map(r => r.L), lakes = LAKES, shore = SEA60, ust = PLATEAU
function plains(h, g) {
  const dr = dist(g, riv, .5), dl = dist(g, Object.values(lakes), .25), inL = new Uint8Array(h.length); for (const L of Object.values(lakes)) { const M = inside(g, L); for (let k = 0; k < M.length; k++) inL[k] |= M[k] }
  const U = blur(Float32Array.from(inside(g, ust)), g.w, g.h, Math.max(1, Math.round(.022 / g.d))), sea = blur(Float32Array.from(inside(g, shore)), g.w, g.h, Math.round(.1 / g.d)), town = [...TOWNS.map(t => [t.x, t.y]), MINE], tr = [...TOWNS.map(t => t.r), .95], rail = dist(g, [spline(RAIL, 6)], .3)
  /* a lake among mountains lies as high as the lowest place of its bed */
  const own = new Float32Array(h.length).fill(-.022); for (const L of Object.values(lakes)) { const M = inside(g, L); let lo = 9; for (let k = 0; k < M.length; k++) if (M[k]) lo = Math.min(lo, h[k]); if (lo > .03) { const d = dist(g, [L], .3); for (let k = 0; k < M.length; k++) if (M[k] || d[k] < .3) own[k] = lo - .01 } }
  for (let j = 0; j < g.h; j++) for (let i = 0; i < g.w; i++) {
    const k = j * g.w + i, x = g.x0 + i * g.d, y = g.y0 + j * g.d; if (h[k] > .45) h[k] = .45 + .47 * (1 - Math.exp(-(h[k] - .45) / .47)); const flat = 1 - sm(.02, .12, h[k])      /* the highest peaks come closer to the others */
    let q = .028 * fbm(x * .55, y * .55, 3, 31) + .009 * fbm(x * 2.2, y * 2.2, 3, 33); q += .052 * sm(-8, -13, x) * -1 + .05 * sm(7, 12, x)
    /* long dunes of the Kyzylkum and the Karakum */
    const dry = sm(.12, .42, dr[k] + .06 * noise(x * 3, y * 3, 40)) * (1 - U[k]) * (1 - sea[k]) * sm(6.4, 4.2, x) * sm(-.35, .1, noise(x * .45, y * .45, 44) + .25), a = x * 1.0 + y * .34 + .22 * noise(x * .8, y * .8, 41) + .05 * noise(x * 3.1, y * 3.1, 42), s = Math.sin(a * 58 + 1.9 * noise(x * 2, y * 2, 43)); q += dry * (.0021 * s * Math.abs(s) * sm(-.5, .5, noise(x * .9, y * .9, 46)) + .0042 * fbm(x * 8, y * 8, 3, 45))
    q += U[k] * (.062 + .008 * fbm(x * 1.2, y * 1.2, 3, 36)) - sea[k] * (1 - U[k]) * .02
    let H = h[k] + q * (.35 + .65 * flat); H -= .016 * Math.exp(-((dr[k] / .1) ** 2)) * flat; const e = inL[k] ? 1 : 1 - sm(0, .08, dl[k]); H = H * (1 - e) + (own[k] > 0 ? own[k] : inL[k] ? -.022 : -.012) * e
    let m = 1, c = 0; for (let n = 0; n < town.length; n++) { const r = Math.hypot(x - town[n][0], y - town[n][1]); m = Math.min(m, .22 + .78 * sm(tr[n] * .5, tr[n] * 1.7, r + .16 * noise(x * 2.4, y * 2.4, 47))) } c = 1 - sm(.03, .16, rail[k]); H = H * m; H = H * (1 - c * .8) + .006 * c * .8; h[k] = H
  }
  return h
}
const far = plains(load('c_far').slice(), G2); save('h_far', far); const near = plains(load('c_in').slice(), G3); save('h_in', near); say('plains')
let mx = 0; for (const v of near) mx = Math.max(mx, v); let mf = 0; for (const v of far) mf = Math.max(mf, v); say(`highest inside the frame ${mx.toFixed(2)}, in all ${mf.toFixed(2)}`)
