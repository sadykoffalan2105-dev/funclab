import { BufferAttribute, BufferGeometry, Color, CylinderGeometry, DoubleSide, Euler, Group, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, Object3D, Quaternion, RingGeometry, SphereGeometry, Vector3 } from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { nf } from '../math/fn'
import { aral } from '../data/cities'
import type { CityId } from '../data/items'
import { tt } from '../i18n'
import { Line3, Stage, dress, ease, gltf, halos, hero, shade, still } from './stage'
import { birds, crowd, salute, smoke, type Show } from './life'

type V = Record<string, number>
interface Ctx { dry: { value: number }; st: Stage; root: Object3D; add: Group; node: (n: string) => Object3D | undefined; mat: (m: string) => MeshStandardMaterial | undefined }
type Rig = { set(v: V): void }
const G = .3
/** the models are built in Blender: x to the right, y away from the viewer, z up */
const P = (x: number, y: number, z: number) => new Vector3(x, z, -y)
const M = (c: string, r = .3, glow = 0) => new MeshStandardMaterial({ color: c, roughness: r, emissive: new Color(c), emissiveIntensity: glow })
const ball = (r: number, c: string, glow = 0) => { const m = new Mesh(new SphereGeometry(r, 28, 20), M(c, .22, glow)); m.castShadow = true; m.userData.own = true; return m }
const world = (o: Object3D, p: Vector3, out: Vector3) => out.copy(p).applyMatrix4(o.matrixWorld)

/* the machine: a number falls in, another one rolls out */
const toshkent = (c: Ctx): Rig => {
  const a = c.node('GearA'), b = c.node('GearB'), i = ball(.17, '#12a0a6'), o = ball(.17, '#cb2840'); c.add.add(i, o); const ti = c.st.tag('x'), to = c.st.tag('y'); let x = 0, t = 9, seen = false
  const way = [P(.98, -.85, G + .58), P(1.42, -.85, G + .5), P(2.02, -.87, G + .32), P(2.3, -1.02, G + .17), P(2.42, -1.1, G + .17)]
  const run = (k: number, v: Vector3) => { const q = Math.max(0, Math.min(.9999, k)) * (way.length - 1), n = Math.floor(q); return v.lerpVectors(way[n], way[n + 1], q - n) }
  c.st.upd.push(dt => {
    t += dt; const spin = t > .45 && t < 1.5 ? 5 : .25; if (a) a.rotation.z += dt * spin; if (b) b.rotation.z -= dt * spin * 1.45
    const f = Math.min(1, t / .5); i.position.copy(P(.38, -.85, 3.05 - 1.5 * f * f)); i.visible = t < .52; ti.on = i.visible || t > 2.3; world(c.add, i.visible ? i.position : P(.38, -.85, 2.35), ti.at); ti.at.y += i.visible ? .42 : 0
    const u = (t - 1.15) / .95; o.visible = u > 0; run(1 - (1 - Math.min(1, Math.max(0, u))) ** 2, o.position); o.rotation.z = -u * 6; to.on = o.visible; world(c.add, o.position, to.at); to.at.y += .5
  })
  return { set(v) { if (seen && v.x === x) return; x = v.x; seen = true; t = still() ? 3 : 0; ti.set(`x = ${nf(x)}`); to.set(`y = ${nf(2 * x + 1)}`) } }
}

/* a ribbon of khan-atlas is the graph of the price */
const margilon = (c: Ctx): Rig => {
  const N = 48, g = new BufferGeometry(), pos = new BufferAttribute(new Float32Array((N + 1) * 6), 3), uv = new BufferAttribute(new Float32Array((N + 1) * 4), 2), ix: number[] = []
  for (let i = 0; i < N; i++) ix.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2); g.setAttribute('position', pos); g.setAttribute('uv', uv); g.setIndex(ix)
  const src = c.mat('ikat'), m = src ? new MeshStandardMaterial({ map: src.map, roughness: .5 }) : M('#cb2840', .6); m.side = DoubleSide; const silk = new Mesh(g, m); silk.castShadow = silk.receiveShadow = true; silk.frustumCulled = false; silk.userData.own = true
  const th = new Line3(2, .016, '#f2ac2a', 6, .5), dot = ball(.09, '#1a3a9c'); c.add.add(silk, th.mesh, dot); const tx = c.st.tag('x'), ty = c.st.tag('y'); let L = 0, k = 25, T: V = { k: 25, x: 2 }
  const X = (q: number) => -1.2 + 3.7 * q / 6, Z = (q: number, kk: number) => G + .82 + 1.9 * kk * q / 360
  c.st.upd.push((dt, t) => {
    L = ease(L, T.x, dt, 6); k = ease(k, T.k, dt, 6)
    for (let i = 0; i <= N; i++) { const q = L * i / N, w = still() ? 0 : .02 * Math.sin(q * 2.4 + t * 1.6) * Math.min(1, q); for (let s = 0; s < 2; s++) { const y = -.75 + (s - .5) * .62; pos.setXYZ(2 * i + s, X(q), Z(q, k) + w * (s ? 1 : -.6) + (s - .5) * .56, -y); uv.setXY(2 * i + s, s * .62 + .19, q * .44) } }
    pos.needsUpdate = uv.needsUpdate = true; g.computeVertexNormals(); const e = P(X(L), -.75, Z(L, k)); th.set(q => [e.x, G + (e.y - G) * q, e.z]); dot.position.copy(e); world(c.add, P(X(L), -.95, G + .02), tx.at); tx.at.y -= .12; world(c.add, e, ty.at); ty.at.y += .42
  })
  return { set(v) { T = v; tx.set(`x = ${nf(v.x)} ${tt('m', 'м')}`); ty.set(`y = ${nf(v.k * v.x)}`) } }
}

/* the caravan starts at kilometre b and walks k kilometres an hour */
const raboti = async (c: Ctx): Promise<Rig> => {
  const X = (s: number) => -2.5 + s / 10, hs = await Promise.all([0, 1, 2].map(() => hero('iks', c.st, 1))); const w = [.46, .4, .4], back = [0, .82, 1.55]
  hs.forEach((h, i) => { h.root.scale.setScalar(w[i]); h.play(i ? 'Idle' : 'Idle'); c.add.add(h.root) })
  const pole = new Mesh(new CylinderGeometry(.018, .018, .85, 10), M('#7a5230', .6)), flag = new Mesh(new BufferGeometry(), M('#f2ac2a', .6)); flag.geometry.setAttribute('position', new BufferAttribute(new Float32Array([0, .84, 0, .42, .72, 0, 0, .58, 0]), 3)); flag.geometry.computeVertexNormals(); (flag.material as MeshStandardMaterial).side = DoubleSide; pole.position.y = .42
  const mark = new Group(); mark.add(pole, flag); shade(mark); c.add.add(mark); const tb = c.st.tag('x'), ts = c.st.tag('y'); let s = 10, b = 10, T: V = { b: 10, k: 4, x: 1 }
  c.st.upd.push(dt => {
    const goal = T.b + T.k * T.x, o = s; b = ease(b, T.b, dt); const d = goal - s; s += Math.sign(d) * Math.min(Math.abs(d), Math.max(1.2, Math.abs(d) * 1.8) * dt); const v = dt ? (s - o) / dt : 0, go = Math.abs(v) > .15
    hs.forEach((h, i) => { h.play(go ? 'Walk' : 'Idle'); h.speed(go ? Math.min(2.4, .8 + Math.abs(v) * .14) : 1); h.root.position.copy(P(X(s) - back[i] * .72, -1.0, G + .03)); h.root.rotation.y = ease(h.root.rotation.y, go && v < 0 ? Math.PI : 0, dt, 9); h.root.visible = X(s) - back[i] * .72 > -2.95 })
    mark.position.copy(P(X(b), -1.4, G)); world(c.add, P(X(b), -1.4, G - .02), tb.at); world(c.add, P(X(s), -1, G + 1.22), ts.at)
  })
  return { set(v) { T = v; tb.set(`b = ${nf(v.b)}`); ts.set(`s = ${nf(v.b + v.k * v.x)} ${tt('km', 'км')}`) } }
}

/* three water wheels in one stream: the larger the wheel, the slower it turns */
const urganch = (c: Ctx): Rig => {
  const A = c.node('WheelA'), S = c.node('StandA'), B = c.node('WheelB'), C = c.node('WheelC'), tx = c.st.tag('x'), ty = c.st.tag('y'); let r = 2, T: V = { k: 6, x: 2 }
  c.st.upd.push(dt => {
    r = ease(r, T.x, dt, 6); const s = r / 6, W = (q: number) => dt * T.k / q * .32 * (still() ? .25 : 1); if (A) { A.scale.setScalar(s); A.position.y = G + .035 + (1.05 - .07) * s; A.rotation.z -= W(r) } S?.scale.setScalar(Math.max(.001, s)); if (B) B.rotation.z -= W(3.77); if (C) C.rotation.z -= W(2.17)
    world(c.add, P(-1.25, -.85, G + .1 + 2.1 * s), ty.at); ty.at.y += .38; world(c.add, P(-1.25, -1.6, G), tx.at)
  })
  return { set(v) { T = v; tx.set(`x = ${nf(v.x)}`); ty.set(`y = ${nf(v.k / v.x, 1)}`) } }
}

/* the stork is as high as it is far from the point m */
const buxoro = async (c: Ctx): Promise<Rig> => {
  const u = .35, [ik, ig] = await Promise.all([hero('iks', c.st, .34), hero('igrek', c.st, .36)]); c.add.add(ik.root, ig.root); ik.play('Idle'); ig.play('Fly')
  const gr = new Line3(121, .032, '#e02745', 8, .3), th = new Line3(2, .011, '#f2ac2a', 5, .6), dot = ball(.075, '#1a3a9c', .2); c.add.add(gr.mesh, th.mesh, dot); const tx = c.st.tag('x'), ty = c.st.tag('y'); let x = -3, m = 0, T: V = { x: -3, m: 0 }; const Z = (y: number) => G + .1 + y * u
  c.st.upd.push(dt => {
    const o = x; x = ease(x, T.x, dt, 5); m = ease(m, T.m, dt, 7); const y = Math.abs(x - m), go = Math.abs(x - o) > dt * .12; gr.set(t => { const q = -5 + 10 * t; return [q * u, Z(Math.abs(q - m)), .75] }); dot.position.set(m * u, Z(0), .75)
    ik.root.position.copy(P(x * u, -1.72, G)); ik.play(go ? 'Walk' : 'Idle'); ik.root.rotation.y = ease(ik.root.rotation.y, go ? (x > o ? 0 : Math.PI) : -.7, dt, 8); ig.root.position.set(x * u, Z(y) + .06, .75); ig.root.rotation.y = ease(ig.root.rotation.y, x > o + 1e-4 ? -.3 : x < o - 1e-4 ? Math.PI + .3 : -.5, dt, 7); th.set(q => [x * u, Z(0) + (Z(y) - Z(0)) * q, .75])
    world(c.add, P(x * u, -1.95, G - .1), tx.at); world(c.add, new Vector3(x * u, Z(y) + .62, .75), ty.at)
  })
  return { set(v) { T = v; tx.set(`x = ${nf(v.x)}`); ty.set(`y = ${nf(Math.abs(v.x - v.m))}`) } }
}

/* four times higher minaret, twice as far horizon */
const xiva = (c: Ctx): Rig => {
  const B = c.node('TowerBody'), Tp = c.node('TowerTop'), ring = new Mesh(new RingGeometry(.965, 1, 96), new MeshStandardMaterial({ color: '#f2ac2a', emissive: '#f2ac2a', emissiveIntensity: .35, side: DoubleSide })), eye = new Line3(2, .012, '#ffffff', 5, .8), disc = new Mesh(new RingGeometry(0, .965, 72), new MeshStandardMaterial({ color: '#f2ac2a', transparent: true, opacity: .17, side: DoubleSide, depthWrite: false }))
  for (const q of [ring, disc]) { q.rotation.x = -Math.PI / 2; q.userData.own = true; c.add.add(q) } eye.mesh.castShadow = false; c.add.add(eye.mesh); const th = c.st.tag('x'), td = c.st.tag('y'); let h = 16, T: V = { x: 16 }; const R = (q: number) => .02 + 2.85 * Math.sqrt(q / 64)
  c.st.upd.push(dt => {
    h = ease(h, T.x, dt, 6); const H = .15 + h / 64 * 2.95, r = R(h); if (B) B.scale.y = H; if (Tp) Tp.position.y = G + H; for (const q of [ring, disc]) { q.position.copy(P(1.05, -.35, G + .035 + (q === ring ? .004 : 0))); q.scale.set(r, r, 1) }
    const a = -2.35, e = P(1.05 + r * Math.cos(a), -.35 + r * Math.sin(a), G + .05), s = P(1.05, -.35, G + H + .42); eye.set(q => [s.x + (e.x - s.x) * q, s.y + (e.y - s.y) * q, s.z + (e.z - s.z) * q]); world(c.add, P(1.05, -.35, G + H + 1.2), th.at); world(c.add, e, td.at); td.at.y -= .1
  })
  return { set(v) { T = v; th.set(`h = ${nf(v.x)} ${tt('m', 'м')}`); td.set(`d ≈ ${nf(3.57 * Math.sqrt(v.x), 1)} ${tt('km', 'км')}`) } }
}

/* the jet of the fountain is a parabola */
const samarqand = (c: Ctx): Rig => {
  const u = .475, z0 = G + .3, N = c.node('Nozzles'), jet = new Line3(80, .05, '#7fdfe6', 10, .25), top = ball(.09, '#cb2840', .15), drop = ball(.11, '#f2ac2a', .2); c.add.add(jet.mesh, top, drop); const sp = Array.from({ length: 16 }, () => { const b = ball(.036, '#d8f7fa', .3); c.add.add(b); return b })
  const tv = c.st.tag('v'), tx = c.st.tag('y'); let n = 4, m = 0, x = -1, T: V = { n: 4, m: 0, x: -1 }
  c.st.upd.push((dt, t) => {
    n = ease(n, T.n, dt, 5); m = ease(m, T.m, dt, 5); x = ease(x, T.x, dt, 6); const f = (q: number) => -n / 4 * (q - m) ** 2 + n, p = (q: number) => new Vector3(q * u, z0 + f(q) * u, 1); if (N) N.position.x = m * u
    jet.set(k => { const v = p(m - 2 + 4 * k); return [v.x, v.y, v.z] }); top.position.copy(p(m)); sp.forEach((b, i) => { const k = ((still() ? 0 : t * .42) + i / 16) % 1, v = p(m - 2 + 4 * k); b.position.set(v.x, v.y + .05 * Math.sin(i * 7 + t * 5), v.z + .07 * Math.sin(i * 4.1)) })
    const y = f(x); drop.visible = y > -.45; drop.position.copy(p(x)); tx.on = drop.visible; world(c.add, top.position, tv.at); tv.at.y += .4; world(c.add, drop.position, tx.at); if (Math.abs(x - m) < .75) tx.at.y -= .55; else { tx.at.x += Math.sign(x - m || 1) * .85 }
  })
  return { set(v) { T = v; tv.set(`(${nf(v.m)}; ${nf(v.n)})`); tx.set(`y = ${nf(-v.n / 4 * (v.x - v.m) ** 2 + v.n)}`) } }
}

/* x cubed is a real cube of tiles */
const shahrisabz = (c: Ctx): Rig => {
  const u = .285, g = new RoundedBoxGeometry(u * .94, u * .94, u * .94, 2, .022), inst = new InstancedMesh(g, new MeshStandardMaterial({ color: '#ffffff', roughness: .25 }), 125), C = ['#12a0a6', '#1a3a9c', '#f2ac2a', '#cb2840', '#e9eef9'].map(q => new Color(q)); inst.castShadow = inst.receiveShadow = true; inst.userData.own = true; inst.frustumCulled = false; c.add.add(inst)
  const at: [number, number, number, number][] = []; for (let k = 0; k < 5; k++) for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) at.push([i, j, k, Math.max(i, j, k)]); at.forEach((q, i) => inst.setColorAt(i, C[q[3]]))
  const s = new Float32Array(125), M4 = new Matrix4(), Q = new Quaternion(), one = new Vector3(), v3 = new Vector3(), ty = c.st.tag('y'), tx = c.st.tag('x'); let n = 2, w = 2
  c.st.upd.push(dt => {
    w = ease(w, n, dt, 6); at.forEach(([i, j, k, r], q) => { const on = r < n, d = on ? 5 + 2.2 * (n - r) + (q % 7) * .3 : 9; s[q] = ease(s[q], on ? 1 : 0, dt, d); const y = still() ? 0 : (1 - s[q]) * .9; v3.set((i - (w - 1) / 2) * u, G + .06 + u * (k + .5) + y, .95 + ((w - 1) / 2 - j) * u * .9); one.setScalar(Math.max(.0001, s[q])); M4.compose(v3, Q, one); inst.setMatrixAt(q, M4) }); inst.instanceMatrix.needsUpdate = true
    world(c.add, new Vector3(0, G + .06 + u * w, .95), ty.at); ty.at.y += .45; world(c.add, new Vector3(0, G, .95 + w * u / 2 + .25), tx.at)
  })
  return { set(v) { n = v.x; ty.set(`${n}³ = ${n ** 3}`); tx.set(`x = ${n}`) } }
}

/* the Aral Sea: real data, a real model of the shrinking water */
const moynoq = (c: Ctx): Rig => {
  const S = c.node('Sea'), H = c.node('Ship'); const ty = c.st.tag('y'), tx = c.st.tag('x'); let y = 1960, T: V = { x: 1960 }, tilt = 0; const E = new Euler()
  c.st.upd.push((dt, t) => {
    y = ease(y, T.x, dt, 3); const a = aral(Math.max(1960, Math.min(2014, y))), r = 2.75 * Math.sqrt(a / 67.5), k = Math.min(1, (67.5 - a) / 55), px = -1 * k, py = .75 * k; c.dry.value = still() ? (k > .5 ? 99 : 0) : c.st.U.uPop.value < 3 ? 0 : k * 10; if (S) { S.scale.set(r, 1, r); S.position.set(px, 0, -py) }
    const dry = Math.hypot(.75 - px, -.75 - py) > r * .98; tilt = ease(tilt, dry ? 1 : 0, dt, 2.5); if (H) { const w = still() ? 0 : (1 - tilt); H.position.y = G + .04 + (1 - tilt) * (.05 + .025 * Math.sin(t * 1.7) * w); E.set(.157 * tilt + .03 * Math.sin(t * 1.3) * w, -.2 * tilt, -.05 * tilt - .02 * Math.sin(t * 1.1) * w); H.rotation.copy(E) }
    world(c.add, P(px, py, G + .12), ty.at); ty.at.y += .3; world(c.add, P(.75, -.75, G + 1.9), tx.at)
  })
  return { set(v) { T = v; tx.set(String(v.x)); ty.set(`S ≈ ${nf(aral(v.x), 1)}`) } }
}

const RIG: Record<CityId, (c: Ctx) => Rig | Promise<Rig>> = { toshkent, margilon, raboti, urganch, buxoro, xiva, samarqand, shahrisabz, moynoq }
const CAM: Partial<Record<CityId, { pos: [number, number, number]; look: [number, number, number] }>> = { samarqand: { pos: [2.2, 4.8, 13.4], look: [0, 1.75, 0] }, buxoro: { pos: [1.6, 4.9, 13.6], look: [0, 1.7, 0] }, margilon: { pos: [1.8, 5.2, 13.4], look: [.1, 1.5, 0] }, raboti: { pos: [1.6, 5.2, 13.2], look: [0, 1.35, 0] }, xiva: { pos: [3.2, 7.2, 12.4], look: [0, 1.75, 0] }, moynoq: { pos: [3.4, 7.6, 11.8], look: [0, .9, 0] }, urganch: { pos: [1.8, 4.6, 13.4], look: [0, 1.4, 0] }, toshkent: { pos: [3.4, 5.2, 13], look: [.2, 1.6, 0] }, shahrisabz: { pos: [3.8, 5.6, 12.6], look: [0, 1.5, 0] } }

/** places of steam (0) and fire (1) */
const SMOKE: Partial<Record<CityId, [number, number, number, 0 | 1, number?][]>> = { toshkent: [[.88, -.67, G + 1.58, 0, .8]], margilon: [[2.36, -.35, G + .4, 0, 1.1], [2.12, -.42, G + .06, 1, .8]], raboti: [[.95, -2.12, G + .22, 0, .7], [.95, -2.12, G + .06, 1, 1.2]], urganch: [[1.65, .35, G + .38, 0, .9], [1.65, .35, G + .3, 1, .6]], xiva: [[-.42, -1.78, G + .38, 0, .8], [-.42, -1.78, G + .3, 1, .6]] }
/** the graph that the firework draws above the city */
const graph = (f: (x: number) => number, a: number, z: number, y0: number, u = 1, v = 1, skip = 0): Show => { const pts: [number, number][] = [], N = 600; for (let i = 0; i <= N; i++) { const x = a + (z - a) * i / N; if (Math.abs(x) < skip) continue; pts.push([x * u, y0 + f(x) * v]) } return { pts, axes: [-2.7, 2.7, y0, y0 + 1.75] } }
function word(s: string): Show {
  const c = document.createElement('canvas'); c.width = 320; c.height = 150; const x = c.getContext('2d')!; x.font = 'italic 700 118px "STIX Two Text", Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, 160, 74); const d = x.getImageData(0, 0, 320, 150).data, pts: [number, number][] = []
  for (let j = 0; j < 150; j += 3) for (let i = 0; i < 320; i += 3) if (d[(j * 320 + i) * 4 + 3] > 128) pts.push([(i - 160) / 62, 4.35 - (j - 75) / 62]); pts.sort((p, q) => p[0] - q[0]); return { pts, axes: [-2.2, 2.2, 3.2, 3.2] }
}
const SHOW: Record<CityId, () => Show> = {
  toshkent: () => word('y = f(x)'), margilon: () => graph(x => .55 * x, -2.5, 2.5, 4.2), raboti: () => graph(x => .4 * x + .5, -2.5, 2.5, 3.8), urganch: () => graph(x => .42 / x, -2.5, 2.5, 4.3, 1, 1, .29), buxoro: () => graph(Math.abs, -2, 2, 3.5, 1.1, .9), xiva: () => graph(x => 1.05 * Math.sqrt(x), 0, 2.5, 3.7),
  samarqand: () => graph(x => 1.8 - .7 * x * x, -1.9, 1.9, 3.5), shahrisabz: () => graph(x => .17 * x ** 3, -2, 2, 4.2), moynoq: () => ({ ...graph(x => aral(x) / 42, 1960, 2014, 3.4, 1), pts: Array.from({ length: 500 }, (_, i) => [-2.4 + 4.8 * i / 499, 3.4 + aral(1960 + 54 * i / 499) / 42] as [number, number]) })
}

export interface CityApi { set(v: V): void; night(on: boolean): void; salute(): Promise<void>; talk(): void; zoom(k: number): void; dispose(): void }
export async function mountCity(box: HTMLElement, id: CityId): Promise<CityApi> {
  const cam = CAM[id] ?? { pos: [3, 5.6, 13], look: [0, 1.5, 0] }; const g = await gltf('city_' + id); const st = new Stage(box, { ...cam, fov: 31, fitW: 10.6, turn: 1.25, shadow: 5.6 } as ConstructorParameters<typeof Stage>[1])
  const root = g.scene.clone(true), names = new Map<string, Object3D>(); root.traverse(o => { if (!names.has(o.name)) names.set(o.name, o) }); const dry = { value: 0 }, D = names.get('Dry')
  if (D) dress(D, { ...st.U, uPop: dry }, { cast: false }); dress(root, st.U); st.scene.add(root); const city = names.get('City_' + id) ?? root, add = new Group(); city.add(add); root.updateMatrixWorld(true); const H = halos(root, st.U); st.scene.add(H.P); st.upd.push(() => H.upd())
  const ctx: Ctx = { st, dry, root, add, node: n => names.get(n), mat: k => { let r: MeshStandardMaterial | undefined; root.traverse(o => { const m = (o as Mesh).material as MeshStandardMaterial | undefined; if (m?.name && m.name.includes(k) && m.map) r ??= m }); return r } }
  const [rig, folk] = await Promise.all([RIG[id](ctx), crowd(id, add, st, id === 'moynoq' ? dry : undefined)]); smoke(add, st, SMOKE[id] ?? []); birds(add, st, id === 'moynoq' ? 5 : 6, 3, id === 'buxoro' ? 4.5 : id === 'shahrisabz' ? 4.1 : 3.8, id === 'moynoq' ? '#7f8bb5' : '#24356f'); st.pop(); await st.start()
  let dark = false, show = false; const len = st.pos.distanceTo(st.look), dir = st.pos.clone().sub(st.look).normalize(), fit = st.fitW, y0 = st.look.y; let zk = 1, zt = 1, up = 0; st.upd.push(dt => { const g = show ? 1 : 0; if (Math.abs(zt - zk) > .001 || Math.abs(g - up) > .001) { zk = ease(zk, zt, dt, 5); up = ease(up, g, dt, 2); const k = zk * (1 + .1 * up); st.look.y = y0 + 1.25 * up; st.pos.copy(st.look).addScaledVector(dir, len * k); st.pos.y -= .9 * up; st.fitW = fit * k } })
  return { set: v => { rig.set(v); st.wake() }, night: on => { dark = on; if (!show) st.setNight(on ? 1 : 0) }, talk: () => folk.talk(), zoom: k => { zt = Math.max(.42, Math.min(1.1, k)); st.wake() },
    async salute() { if (show || still()) return; show = true; st.setNight(1); folk.joy(); await salute(add, st, SHOW[id]()); show = false; st.setNight(dark ? 1 : 0) }, dispose: () => st.dispose() }
}
