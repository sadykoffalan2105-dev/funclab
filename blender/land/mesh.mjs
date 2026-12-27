/** node mesh.mjs DIR OUT.glb OUT.json [TRIANGLES] : the land as a mesh that bends away like the globe, and the places of cities, ordinary houses, trees and the railway */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { BLOCK, BOX, FAR, LAKES, MINE, RAIL, TOWNS, WATERS, block, hash, sm, spline } from './geo.mjs'
import { grid, read } from './grid.mjs'
const [DIR, OUT, JS, TRI = '90000'] = process.argv.slice(2), ROOT = fileURLToPath(new URL('../../', import.meta.url)), req = createRequire(ROOT + 'package.json'), use = m => import(pathToFileURL(req.resolve(m)).href)
const { Document, NodeIO } = await use('@gltf-transform/core'), { ALL_EXTENSIONS } = await use('@gltf-transform/extensions'), { meshopt, weld } = await use('@gltf-transform/functions'), { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } = await use('meshoptimizer'); await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready, MeshoptSimplifier.ready])
const f32 = f => { const b = readFileSync(`${DIR}/${f}.f32`); return new Float32Array(b.buffer, b.byteOffset, b.length / 4) }, gi = grid(BOX, .01), gf = grid(FAR, .02), hi = f32('h_in'), hf = f32('h_far')

/** the land falls away from the eye: the far edge becomes a horizon. The same numbers stand in src/three/world.ts */
export const BEND = { x: .4, y: -1.2, a: .0075, b: .0175 }, drop = (x, y) => BEND.a * (x - BEND.x) ** 2 + BEND.b * (y - BEND.y) ** 2
const flat = (x, y) => { const e = Math.min(x - BOX.x0, BOX.x1 - x, y - BOX.y0, BOX.y1 - y); return e <= 0 ? read(hf, gf, x, y) : e > .3 ? read(hi, gi, x, y) : read(hf, gf, x, y) * (1 - e / .3) + read(hi, gi, x, y) * e / .3 }
export const zat = (x, y) => flat(x, y) - drop(x, y)

/* a net that is dense inside the frame of the country */
const line = (a, b, i0, i1, fine, wide) => { const o = []; for (let x = a; x < i0 - 1e-6; x += wide) o.push(x); for (let x = i0; x < i1 - 1e-6; x += fine) o.push(x); for (let x = i1; x < b + 1e-6; x += wide) o.push(x); return o }
const X = line(FAR.x0, FAR.x1, BOX.x0, BOX.x1, .04, .16), Y = line(FAR.y0, FAR.y1, BOX.y0, BOX.y1, .04, .16), w = X.length, h = Y.length, pos = new Float32Array(w * h * 3), idx = new Uint32Array((w - 1) * (h - 1) * 6)
for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = (j * w + i) * 3; pos[k] = X[i]; pos[k + 1] = zat(X[i], Y[j]); pos[k + 2] = -Y[j] }
let n = 0; for (let j = 0; j < h - 1; j++) for (let i = 0; i < w - 1; i++) { const a = j * w + i, b = a + 1, c = a + w, d = c + 1; if (Math.abs(pos[a * 3 + 1] - pos[d * 3 + 1]) < Math.abs(pos[b * 3 + 1] - pos[c * 3 + 1])) idx.set([a, b, d, a, d, c], n); else idx.set([a, b, c, b, d, c], n); n += 6 }
const [ix, err] = MeshoptSimplifier.simplify(idx, pos, 3, +TRI * 3, .02, ['LockBorder']), [map, count] = MeshoptSimplifier.compactMesh(ix), P2 = new Float32Array(count * 3); map.forEach((q, i) => { if (q !== 0xffffffff) P2.set(pos.subarray(i * 3, i * 3 + 3), q * 3) })
console.log(`net ${w} x ${h}, ${idx.length / 3} -> ${ix.length / 3} triangles, ${count} points, error ${err.toFixed(4)}`)

const doc = new Document(), buf = doc.createBuffer(), scene = doc.createScene('land'), acc = (t, a) => doc.createAccessor().setType(t).setArray(a).setBuffer(buf)
const add = (name, p, i) => { const m = doc.createPrimitive().setIndices(acc('SCALAR', i)).setAttribute('POSITION', acc('VEC3', p)).setMaterial(doc.createMaterial(name)); scene.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(m))) }
add('Land', P2, ix)
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder }); await doc.transform(weld(), meshopt({ encoder: MeshoptEncoder, level: 'high', quantizePosition: 16 })); await io.write(OUT, doc)

/* ------------------------------------------------- houses, trees, places */
const r3 = v => Math.round(v * 1000) / 1000, FEET = existsSync(`${DIR}/feet.json`) ? JSON.parse(readFileSync(`${DIR}/feet.json`)) : { feet: {}, high: {} }, house = [], tree = [], at = {}, RL = spline(RAIL, 10), nearRail = (x, y) => Math.min(...RL.map(p => Math.hypot(p[0] - x, p[1] - y))), wet = (x, y) => WATERS.some(r => r.L.some(p => Math.hypot(p[0] - x, p[1] - y) < r.w * .6 + .035)) || Object.values(LAKES).some(L => L.some(p => Math.hypot(p[0] - x, p[1] - y) < .06))
for (const T of TOWNS) {
  const F = FEET.feet[T.id] ?? []; at[T.id] = [T.x, T.y, zat(T.x, T.y) - .004, FEET.high[T.id] ?? 1].map(r3)
  for (let a = -20; a < 20; a++) for (let b = -20; b < 20; b++) {
    const w = block(T, a, b); if (!w) continue; const q = (u, v) => { const X = (a + .5 + u) * BLOCK, Y = (b + .5 + v) * BLOCK; return [X * T.c - Y * T.s, X * T.s + Y * T.c] }, [ox, oy] = q(0, 0), d = Math.hypot(ox, oy), busy = (x, y, r) => F.some(f => x > f[0] - r && x < f[2] + r && y > f[1] - r && y < f[3] + r); if (nearRail(T.x + ox, T.y + oy) < .06 || wet(T.x + ox, T.y + oy)) continue
    if (w === 2) { for (let t = 0; t < 4; t++) { const [x, y] = q((hash(a, b, T.n + 40 + t) - .5) * .8, (hash(a, b, T.n + 50 + t) - .5) * .8); if (!busy(x, y, .004)) tree.push([T.x + x, T.y + y, zat(T.x + x, T.y + y), .7 + .6 * hash(a, b, T.n + 60 + t)].map(r3)) } continue }
    const tall = sm(1, .25, d / T.r), two = hash(a, b, T.n + 2) > .45 ? 2 : 1; for (let t = 0; t < two; t++) { const [x, y] = q(two === 2 ? (t - .5) * .42 : 0, (hash(a, b, T.n + 6 + t) - .5) * .12), wx = (two === 2 ? .32 : .6) * BLOCK * (.75 + .35 * hash(a, b, T.n + 3 + t)), wy = .62 * BLOCK * (.6 + .5 * hash(a, b, T.n + 5 + t)); if (busy(x, y, Math.max(wx, wy) * .55) || hash(a, b, T.n + 11 + t) > .5 + .5 * tall) continue; const hh = .012 + .022 * hash(a, b, T.n + 7 + t) + .13 * tall * hash(a, b, T.n + 9 + t) ** 2.4; house.push([T.x + x, T.y + y, zat(T.x + x, T.y + y) - .004, wx, wy, hh, T.a].map(r3)) }
  }
}
at.mine = [...MINE, zat(...MINE), .95].map(r3)
writeFileSync(JS, JSON.stringify({ at, rail: spline(RAIL, 5).map(([x, y]) => [x, y, zat(x, y) + .02].map(r3)), house, tree })); console.log('houses', house.length, 'trees', tree.length)
