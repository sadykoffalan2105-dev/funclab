import { Color, Euler, InstancedMesh, Matrix4, Mesh, Object3D, Quaternion, Vector3, type Group } from 'three'
import { dress, gltf, still, weak, type Stage } from './stage'

/** Many equal things in one draw: cars of a street, drones, boats, far turbines. */
export class Flock {
  L: { m: InstancedMesh; rel: Matrix4 | null }[] = []; private M = new Matrix4(); private Q = new Quaternion(); private V = new Vector3(); private S = new Vector3(); private E = new Euler(); private R = new Matrix4()
  constructor(src: Object3D, public n: number, add: Object3D, o: { skip?: Object3D; cast?: boolean } = {}) {
    src.updateMatrixWorld(true); const inv = src.matrixWorld.clone().invert(), id = new Matrix4()
    const walk = (x: Object3D) => { if (x === o.skip) return; const m = x as Mesh; if (m.isMesh) { const i = new InstancedMesh(m.geometry, m.material, n), rel = new Matrix4().multiplyMatrices(inv, m.matrixWorld); i.frustumCulled = false; i.castShadow = m.castShadow && o.cast !== false; i.receiveShadow = m.receiveShadow; this.L.push({ m: i, rel: rel.equals(id) ? null : rel }); add.add(i) } x.children.forEach(walk) }
    walk(src); for (let i = 0; i < n; i++) this.put(i, 0, -99, 0, 0, .0001); this.done()
  }
  put(i: number, x: number, y: number, z: number, ry = 0, s = 1, rx = 0, rz = 0) { this.M.compose(this.V.set(x, y, z), this.Q.setFromEuler(this.E.set(rx, ry, rz, 'YXZ')), this.S.setScalar(Math.max(.0001, s))); for (const { m, rel } of this.L) m.setMatrixAt(i, rel ? this.R.multiplyMatrices(this.M, rel) : this.M) }
  /** a thing pulled up to its height: s across, h along */
  tall(i: number, x: number, y: number, z: number, s: number, h: number) { this.M.compose(this.V.set(x, y, z), this.Q.identity(), this.S.set(Math.max(.0001, s), Math.max(.0001, h), Math.max(.0001, s))); for (const { m, rel } of this.L) m.setMatrixAt(i, rel ? this.R.multiplyMatrices(this.M, rel) : this.M) }
  tint(i: number, c: string, on = /gloss|paint/) { const q = new Color(c); for (const { m } of this.L) if (on.test((m.material as { name?: string }).name ?? '')) m.setColorAt(i, q) }
  done() { for (const { m } of this.L) m.instanceMatrix.needsUpdate = true }
}

/** the moving things of the whole site: Car, Bus, Loco, Wagon, MetroA, MetroB, Plane, Drone, Boat */
export async function things(st: Stage) {
  const g = await gltf('things'), r = g.scene.clone(true); dress(r, st.U); const N = new Map<string, Object3D>(); r.traverse(o => { N.set(o.name, o) })
  return (k: string) => { const o = N.get(k)!; o.position.set(0, 0, 0); o.updateMatrixWorld(true); return o }
}
export type Things = Awaited<ReturnType<typeof things>>

/** a line on the ground with its length, sampled once */
export function way(P: [number, number, number?][], z = 0) {
  const n = Math.max(2, (P.length - 1) * 14), X: number[] = [], Y: number[] = [], Z: number[] = [], D = [0]
  const at = (i: number) => P[Math.max(0, Math.min(P.length - 1, i))], cr = (a: number, b: number, c: number, d: number, t: number) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t)
  for (let i = 0; i <= n; i++) { const u = i / n * (P.length - 1), k = Math.min(P.length - 2, u | 0), t = u - k, a = at(k - 1), b = at(k), c = at(k + 1), d = at(k + 2); if (P.length === 2) { X.push(b[0] + (c[0] - b[0]) * t); Y.push(b[1] + (c[1] - b[1]) * t); Z.push((b[2] ?? z) + ((c[2] ?? z) - (b[2] ?? z)) * t) } else { X.push(cr(a[0], b[0], c[0], d[0], t)); Y.push(cr(a[1], b[1], c[1], d[1], t)); Z.push(cr(a[2] ?? z, b[2] ?? z, c[2] ?? z, d[2] ?? z, t)) } if (i) D.push(D[i - 1] + Math.hypot(X[i] - X[i - 1], Y[i] - Y[i - 1], Z[i] - Z[i - 1])) }
  const len = D[n]; return { len, at(s: number) { s = Math.max(0, Math.min(len, s)); let i = 1; while (i < n && D[i] < s) i++; const t = (s - D[i - 1]) / ((D[i] - D[i - 1]) || 1), dx = X[i] - X[i - 1], dy = Y[i] - Y[i - 1], dz = Z[i] - Z[i - 1]; return { x: X[i - 1] + dx * t, y: Y[i - 1] + dy * t, z: Z[i - 1] + dz * t, a: Math.atan2(dy, dx), p: Math.atan2(dz, Math.hypot(dx, dy)) } } }
}

/** traffic: things that run along lines of a city. Coordinates are those of Blender (y away from the viewer) */
export interface Way { k: string; pts: [number, number, number?][]; z?: number; n: number; v: number; s?: number; c?: string[]; tail?: [string, number, number, string?]; wave?: number }
const PAINT = ['#ffffff', '#ffc42e', '#ff7a62', '#5f93ff', '#b7e04a', '#c9d2e6', '#ffffff', '#4fd3dd']
export function drive(add: Group, st: Stage, th: Things, W: Way[]) {
  const low = weak(); for (const w of W) {
    const L = way(w.pts, w.z ?? 0), n = w.tail ? 1 : low ? Math.max(1, Math.ceil(w.n * .6)) : w.n, F = new Flock(th(w.k), n, add), s = w.s ?? 1, cars = w.k === 'Car', T = w.tail ? new Flock(th(w.tail[0]), w.tail[1], add) : null, E = w.tail?.[3] ? new Flock(th(w.tail[3]), 1, add) : null; if (cars) for (let i = 0; i < n; i++) F.tint(i, (w.c ?? PAINT)[(i * 3 + (w.v > 0 ? 1 : 0)) % (w.c ?? PAINT).length])
    const run = (_: number, t: number) => {
      const q = still() ? 7 : t; for (let i = 0; i < n; i++) { const d = ((q * Math.abs(w.v) + L.len * (i + .5 * Math.sin(i * 7.3)) / n) % L.len + L.len) % L.len, p = L.at(d), e = Math.min(1, d * 2, (L.len - d) * 2); F.put(i, p.x, p.z + (w.wave ? w.wave * Math.sin(t * 2.1 + i * 2) : 0), -p.y, p.a, s * e, 0, p.p + (w.wave ? .03 * Math.sin(t * 2.6 + i) : 0))
        if (T && w.tail) for (let j = 0; j <= w.tail[1]; j++) { const last = j === w.tail[1]; if (last && !E) break; const o = d - w.tail[2] * (j + 1) * s, r = L.at(o), k = o > 0 ? Math.min(1, o * 2) : 0; (last ? E! : T).put(last ? 0 : j, r.x, r.z, -r.y, r.a + (last ? Math.PI : 0), s * Math.min(k, e)) } }
      F.done(); T?.done(); E?.done()
    }
    run(0, 7); st.upd.push(run)
  }
}
