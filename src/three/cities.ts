import { AdditiveBlending, CanvasTexture, Color, CylinderGeometry, DoubleSide, Euler, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, PlaneGeometry, Quaternion, RingGeometry, SRGBColorSpace, SphereGeometry, Vector3 } from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { nf } from '../math/fn'
import { aral, cityById } from '../data/cities'
import type { CityId } from '../data/items'
import { tt } from '../i18n'
import { Line3, Stage, dress, ease, gltf, halos, hero, shade, still, weak, type Hero3 } from './stage'
import { birds, crowd, salute, type Show } from './life'
import { Flock, drive, things, type Things, type Way } from './flock'
import { screen } from './screen'

type V = Record<string, number>
interface Ctx { dry: { value: number }; st: Stage; root: Object3D; add: Group; th: Things; node: (n: string) => Object3D | undefined; mood: (k: number) => void; iks: Hero3; igrek: Hero3 }
type Rig = { set(v: V): void }
/** the models are built in Blender: x to the right, y away from the viewer, z up */
const P = (x: number, y: number, z: number) => new Vector3(x, z, -y)
const M = (c: string, r = .3, glow = 0) => new MeshStandardMaterial({ color: c, roughness: r, emissive: new Color(c), emissiveIntensity: glow })
const own = <T extends Mesh>(m: T) => { m.userData.own = true; return m }
const ball = (r: number, c: string, glow = 0) => { const m = own(new Mesh(new SphereGeometry(r, 28, 20), M(c, .22, glow))); m.castShadow = true; return m }
const at = (o: Object3D, p: Vector3, out: Vector3) => out.copy(p).applyMatrix4(o.matrixWorld)
const FONT = '"Onest Variable", sans-serif'

/** a strip with numbers: the vertical axis stands in the city itself */
export function ruler(from: number, to: number, u: number, o: { w?: number; c?: string; hot?: string; f?: (n: number) => string; every?: number } = {}) {
  const n = to - from + 1, k = document.createElement('canvas'), H = 64; k.width = 128; k.height = n * H; const x = k.getContext('2d')!, tx = new CanvasTexture(k); tx.colorSpace = SRGBColorSpace; tx.anisotropy = 8; let cur = NaN
  const draw = (hot: number) => { if (hot === cur) return; cur = hot; x.clearRect(0, 0, 128, k.height); for (let i = 0; i < n; i++) { const v = from + i, y = k.height - (i + .5) * H, on = v === hot; if (o.every && v % o.every && !on) continue; x.fillStyle = on ? o.hot ?? '#ff5a47' : '#ffffffe6'; x.beginPath(); x.roundRect(8, y - 25, 112, 50, 14); x.fill(); x.fillStyle = on ? '#fff' : o.c ?? '#14224f'; x.font = `700 38px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(o.f ? o.f(v) : nf(v), 64, y + 2) } tx.needsUpdate = true }
  draw(NaN); cur = Infinity; draw(NaN); const w = o.w ?? .4, m = own(new Mesh(new PlaneGeometry(w, n * u), new MeshBasicMaterial({ map: tx, transparent: true, side: DoubleSide, depthWrite: false }))); return { m, hot: draw }
}
/** a small board with a text that lies on the ground or stands */
function label(s: string, w: number, h: number, o: { flat?: boolean; bg?: string; c?: string } = {}) {
  const k = document.createElement('canvas'); k.width = Math.round(w * 360); k.height = Math.round(h * 360); const x = k.getContext('2d')!, tx = new CanvasTexture(k); tx.colorSpace = SRGBColorSpace; tx.anisotropy = 8; let cur = ''
  const set = (q: string) => { if (q === cur) return; cur = q; x.clearRect(0, 0, k.width, k.height); if (o.bg) { x.fillStyle = o.bg; x.beginPath(); x.roundRect(0, 0, k.width, k.height, k.height * .24); x.fill() } x.fillStyle = o.c ?? '#fff'; x.font = `700 ${Math.round(k.height * .66)}px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(q, k.width / 2, k.height * .53, k.width * .94); tx.needsUpdate = true }
  set(s); const m = own(new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false }))); if (o.flat) m.rotation.x = -Math.PI / 2; m.renderOrder = 2; return { m, set }
}
/** Iks shows the argument, Igrek shows the value */
const walk = (h: Hero3, x: number, y: number, z: number, dt: number, run = 'Walk', rest = -.6) => { const p = h.root.position, dx = x - p.x, dz = -y - p.z, d = Math.hypot(dx, dz); if (still() || d > 6) { p.set(x, z, -y); h.play('Idle'); h.root.rotation.y = rest; return } const go = d > .04, v = Math.min(d, Math.max(.7, d * 2.6) * dt); if (go) { p.x += dx / d * v; p.z += dz / d * v } p.y = z; h.play(go ? run : 'Idle'); const w = go ? Math.atan2(-dz, dx) : rest; let a = w - h.root.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); h.root.rotation.y += a * Math.min(1, dt * 8) }

/* ---------- 1. one button always brings the lift to one floor: y = 2x - 3 */
const toshkent = (c: Ctx): Rig => {
  const F = .3, cab = c.node('Lift'), tx = c.st.tag('x'), ty = c.st.tag('y'), R = ruler(-3, 13, F), low = -.95; R.m.position.copy(P(1.56, -1.2, F * 5.5)); c.add.add(R.m); const Y = (y: number) => y * F + .02; let x = 2, y = 1, T = 1, seen = false
  const ik = c.iks, ig = c.igrek; ik.root.position.copy(P(2.28, -2.1, low)); ik.root.rotation.y = 2.5; ik.play('Idle')
  /* the panel with the buttons */
  const pan = new Group(), k = document.createElement('canvas'), q = k.getContext('2d')!, pt = new CanvasTexture(k); k.width = 288; k.height = 288; pt.colorSpace = SRGBColorSpace; const face = own(new Mesh(new PlaneGeometry(.62, .62), new MeshBasicMaterial({ map: pt }))), body = own(new Mesh(new RoundedBoxGeometry(.72, .72, .09, 3, .05), M('#14224f', .3))), leg = own(new Mesh(new CylinderGeometry(.035, .05, .5, 12), M('#8e9bbb', .4))); face.position.z = .047; body.add(face); body.position.y = .84; body.rotation.x = -.16; leg.position.y = .25; pan.add(body, leg); shade(pan); face.castShadow = false; pan.position.copy(P(1.62, -1.72, low)); pan.rotation.y = -.12; c.add.add(pan)
  const keys = () => { q.fillStyle = '#14224f'; q.fillRect(0, 0, 288, 288); for (let i = 0; i < 9; i++) { const on = i === x, cx = 48 + i % 3 * 96, cy = 48 + (i / 3 | 0) * 96; q.beginPath(); q.arc(cx, cy, 39, 0, 7); q.fillStyle = on ? '#ffc42e' : '#eaf0ff'; q.fill(); q.fillStyle = '#14224f'; q.font = `700 48px ${FONT}`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(String(i), cx, cy + 3) } pt.needsUpdate = true }
  keys(); c.st.upd.push(dt => {
    const o = y, d = T - y; y += Math.sign(d) * Math.min(Math.abs(d), Math.max(1.1, Math.min(7, Math.abs(d) * 2.6)) * dt); if (still()) y = T; const go = Math.abs(y - o) > .001; if (cab) cab.position.y = Y(y); R.hot(go ? NaN : Math.round(y)); ig.root.position.copy(P(1.02, -.94, 0)); ig.root.position.y = Y(y) + F - .02; ig.root.rotation.y = -1.1; ig.play(go ? 'Fly' : 'Idle')
    at(c.add, ig.root.position, ty.at); ty.at.y += .62; at(c.add, P(1.62, -1.78, low + 1.28), tx.at); ty.on = !go || still()
  })
  return { set(v) { if (seen && v.x === x) return; x = v.x; T = 2 * x - 3; keys(); if (seen) ik.once('Clap'); seen = true; tx.set(`x = ${x}`); ty.set(`y = ${nf(T)}`) } }
}

/* ---------- 2. an hour is a column of k cars: the product is a rectangle on the yard */
const andijon = (c: Ctx): Rig => {
  const X = (j: number) => -1.95 + .66 * j, Y = (i: number) => -3.155 + .27 * i, F = new Flock(c.th('Car'), 60, c.add), px = new Float32Array(60).fill(2.3), C = ['#ffffff', '#ffc42e', '#ff7a62', '#5f93ff', '#b7e04a', '#4fd3dd']; for (let n = 0; n < 60; n++) F.tint(n, C[n / 10 | 0])
  const B = new Flock(c.th('Car'), 7, c.add), box = new Line3(5, .018, '#2353f0', 6, .6), tx = c.st.tag('x'), ty = c.st.tag('y'), tk = c.st.tag('k'), rob = [0, 1, 2, 3].map(i => c.node('Rob' + i)), a0 = rob.map(r => r?.rotation.y ?? 0); box.mesh.castShadow = false; c.add.add(box.mesh); for (let i = 0; i < 7; i++) B.tint(i, C[(i * 2 + 1) % 6])
  const clock = label('8:00', .5, .22), hrs = [0, 1, 2, 3, 4, 5].map(j => label(String(j + 1), .3, .2, { flat: true, c: '#ffffff' })); clock.m.position.copy(P(-3.55, .03, 1.7)); c.add.add(clock.m); hrs.forEach((h, j) => { h.m.position.copy(P(X(j), -3.46, .03)); c.add.add(h.m) })
  let T: V = { k: 6, x: 2 }, w = 0, h = 0, belt = 0; c.iks.root.position.copy(P(-.8, -3.75, 0)); c.igrek.play('Idle')
  c.st.upd.push((dt, t) => {
    for (let j = 0; j < 6; j++) { const m = Math.round(T.k * Math.max(0, Math.min(1, T.x - j))); for (let i = 0; i < 10; i++) { const n = j * 10 + i, to = i < m ? X(j) : 2.3, d = to - px[n]; px[n] = still() ? to : px[n] + Math.sign(d) * Math.min(Math.abs(d), Math.max(.5, Math.abs(d) * 3.4) * dt * (1 - .035 * i)); F.put(n, px[n], .022, -Y(i), Math.PI, .82 * Math.max(0, Math.min(1, (2.25 - px[n]) * 5))) } } F.done()
    belt = (belt + dt * (still() ? 0 : .035 * T.k)) % 1; for (let i = 0; i < 7; i++) { const x = -3.6 + 7.1 * ((i + belt) % 7) / 7; B.put(i, x, .155, -.73, 0, .8 * Math.min(1, (x + 3.6) * 5, (3.5 - x) * 5)) } B.done(); rob.forEach((r, i) => { if (r && !still()) r.rotation.y = a0[i] + .55 * Math.sin(t * (.5 + .28 * T.k) + i * 1.7) })
    w = ease(w, .66 * T.x, dt); h = ease(h, .27 * T.k, dt); const x0 = -2.28, y0 = -3.29, Q = [[x0, y0], [x0 + w, y0], [x0 + w, y0 + h], [x0, y0 + h], [x0, y0]]; box.set(q => { const i = Math.round(q * 4); return [Q[i][0], .05, -Q[i][1]] }); box.mesh.visible = w > .05
    walk(c.iks, x0 + w, -3.62, 0, dt); at(c.add, P(x0 + w, -3.62, .95), tx.at); at(c.add, P(x0 - .1, y0 + h / 2, .1), tk.at); const top = P(x0 + w / 2, y0 + h, .16); c.igrek.root.position.lerp(P(x0 + w - .2, y0 + h + .1, .12), Math.min(1, dt * 5)); c.igrek.root.rotation.y = -1; at(c.add, top, ty.at); ty.at.y += .5
    tk.on = T.x > 0
  })
  return { set(v) { T = v; const m = Math.round(v.x * 60); clock.set(`${8 + Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`); tx.set(`x = ${nf(v.x)} ${tt('soat', 'ч')}`); tk.set(`k = ${v.k}`); ty.set(`y = ${nf(v.k * v.x)}`) } }
}

/* ---------- 3. a glass column: blue was stored before, yellow comes from the sun */
const navoiy = (c: Ctx): Rig => {
  const ES = .066, z0 = .22, ax = .95, ay = -1.25, cyl = (col: string, r: number, o = 1) => { const g = new CylinderGeometry(r, r, 1, 40); g.translate(0, .5, 0); const m = own(new Mesh(g, new MeshStandardMaterial({ color: col, roughness: .18, emissive: new Color(col), emissiveIntensity: .42, transparent: o < 1, opacity: o, depthWrite: o === 1 }))); m.position.copy(P(ax, ay, z0)); c.add.add(m); return m }
  const A = cyl('#2f6bff', .47), B = cyl('#ffc02e', .47), Gh = cyl('#9db8ff', .47, .22), glass = cyl('#dcecff', .52, .13); glass.scale.y = 54 * ES; const R = ruler(0, 5, 10 * ES, { f: n => String(n * 10), w: .36 }); R.m.position.copy(P(ax + .82, ay - .1, z0 + 10 * ES * 2.5)); c.add.add(R.m)
  const rows = Array.from({ length: 10 }, (_, i) => c.node(i < 6 ? 'Row' + i : 'Rov' + (i - 6))), W: [number, number, number][][] = [[[-1.15, -2.75, .05], [-.5, -2.6, .05], [-.1, -1.7, .05], [.4, -1.3, .08]], [[-1, 3.2, .05], [-.75, 1.5, .05], [-.5, -.4, .05], [.4, -1.1, .08]], [[1.5, -1.1, .08], [2.2, .9, .05], [3.6, 2.6, 1.9], [5.2, 5.6, 1.9], [7.2, 9.6, 1.9]]]
  const N = weak() ? 7 : 12, sp = W.map((_, i) => { const m = new InstancedMesh(new SphereGeometry(.05, 10, 8), new MeshBasicMaterial({ color: i < 2 ? '#ffc02e' : '#53d9ff' }), N); own(m as unknown as Mesh); m.frustumCulled = false; c.add.add(m); return m }), m4 = new Matrix4(), on = (L: [number, number, number][], u: number) => { const q = u * (L.length - 1), i = Math.min(L.length - 2, q | 0), f = q - i; return P(L[i][0] + (L[i + 1][0] - L[i][0]) * f, L[i][1] + (L[i + 1][1] - L[i][1]) * f, L[i][2] + (L[i + 1][2] - L[i][2]) * f) }
  const tx = c.st.tag('x'), tb = c.st.tag('k'), ty = c.st.tag('y'); let b = 10, e = 10, f = 0, T: V = { b: 10, k: 4, x: 1 }; c.iks.root.position.copy(P(.2, -2.75, 0)); c.iks.root.rotation.y = .5; c.iks.play('Idle')
  c.st.upd.push(dt => {
    b = ease(b, T.b, dt); e = ease(e, Math.max(0, T.b + T.k * T.x), dt, 4); A.scale.y = Math.max(.001, Math.min(b, e) * ES); B.visible = e > b + .02; B.position.y = z0 + b * ES; B.scale.y = Math.max(.001, (e - b) * ES); Gh.visible = e < b - .02; Gh.position.y = z0 + e * ES; Gh.scale.y = Math.max(.001, (b - e) * ES)
    const sun = T.k > 0 ? 52 - 10 * T.x : T.k ? -8 : 22; rows.forEach((r, i) => { if (r) r.rotation.x = ease(r.rotation.x, sun * Math.PI / 180, dt, 2.4 - .1 * i) }); if (!still()) f = (f + dt * Math.abs(T.k) * .05) % 1
    sp.forEach((s, i) => { const go = i < 2 ? T.k > 0 : T.k < 0 && e > .05; s.visible = go; if (go) { for (let j = 0; j < N; j++) { const p = on(W[i], (j / N + f) % 1); s.setMatrixAt(j, m4.makeTranslation(p.x, p.y, p.z)) } s.instanceMatrix.needsUpdate = true } })
    at(c.add, P(ax - .5, ay, z0 + b * ES), tb.at); tb.at.x -= .55; const ig = c.igrek.root; ig.position.copy(P(ax, ay, z0 + e * ES + .02)); ig.rotation.y = -1; c.igrek.play(Math.abs(e - (T.b + T.k * T.x)) > .5 && e > .1 ? 'Fly' : 'Idle'); at(c.add, ig.position, ty.at); ty.at.y += .66; at(c.add, P(.2, -2.75, .95), tx.at)
  })
  return { set(v) { T = v; c.mood(v.k < 0 ? .72 : 0); tb.set(`b = ${nf(v.b)}`); tx.set(`t = ${nf(v.x)} ${tt('soat', 'ч')}`); ty.set(`E = ${nf(Math.max(0, v.b + v.k * v.x))}`) } }
}

/* ---------- 4. the tips of all blades fly equally fast, so the longer blade turns slower */
const beruniy = (c: Ctx): Rig => {
  const q0 = 1.75 / 90, N = [['Turb', 40], ['TurA', 20], ['TurB', 60]] as const, U = N.map(([n, L]) => ({ t: c.node(n), r: c.node(n + 'R'), L, a: L * .1, arc: new Line3(30, .022, L === 40 ? '#ff5a47' : '#ffc02e', 6, .7) })), tx = c.st.tag('x'), ty = c.st.tag('y'), t2 = c.st.tag('v'), t3 = c.st.tag('v'), v3 = new Vector3(); U.forEach(u => { u.arc.mesh.castShadow = false; c.add.add(u.arc.mesh) })
  /* 23 more behind: there are 26 of them in Beruniy district */
  const T0 = U[0].t, R0 = U[0].r, far = T0 && R0 ? [new Flock(T0, 23, c.add, { skip: R0, cast: false }), new Flock(R0, 23, c.add, { cast: false })] : [], pl = Array.from({ length: 23 }, (_, i) => { const r = i % 3; return [-15 + i * 1.42 + Math.sin(i * 5.1) * .5, 6.6 + r * 3.6 + Math.sin(i * 3.3), .86] }); let x = 40, T: V = { k: 480, x: 40 }, s = 0
  pl.forEach(([a, b, k], i) => far[0]?.put(i, a, 0, -b, 0, k)); far[0]?.done(); c.iks.root.position.copy(P(-1.2, -2.1, 0)); c.iks.root.rotation.y = .4; c.iks.play('Idle')
  c.st.upd.push(dt => {
    x = ease(x, T.x, dt, 5); const calm = still(); U.forEach((u, i) => {
      const L = i ? u.L : x, R = L * q0, w = T.k / L * Math.PI / 30; if (!calm) u.a -= w * dt; if (u.r) { u.r.rotation.z = u.a; u.r.scale.setScalar(L / 90) } if (!u.t || !u.r) return; u.r.getWorldPosition(v3); c.add.worldToLocal(v3); const sp = Math.min(6.2, w); u.arc.set(t => { const a = u.a + Math.PI / 2 + sp * t; return [v3.x + Math.cos(a) * R, v3.y + Math.sin(a) * R, v3.z + .02] })
      const g = i === 0 ? ty : i === 1 ? t2 : t3; at(c.add, v3, g.at); g.at.y += i ? R + .32 : .1; if (!i) { g.at.x += .2; c.igrek.root.position.lerp(new Vector3(v3.x - .75, v3.y + .35, v3.z + .5), Math.min(1, dt * 4)); c.igrek.root.rotation.y = -.5; c.igrek.play('Fly') }
    }); if (!calm) s += dt * 1.1; pl.forEach(([a, b, k], i) => far[1]?.put(i, a, 2.48 * k, -b + .17 * k, 0, k, 0, -s - i * 1.3)); far[1]?.done(); at(c.add, P(-.5, -2.0, .05), tx.at)
  })
  return { set(v) { T = v; tx.set(`x = ${nf(v.x)} ${tt('m', 'м')}`); ty.set(`y = ${nf(v.k / v.x, 1)}`); t2.set(`20 ${tt('m', 'м')} → ${nf(v.k / 20, 1)}`); t3.set(`60 ${tt('m', 'м')} → ${nf(v.k / 60, 1)}`) } }
}

/* ---------- 5. every drone hangs as high as its number is far from m */
const buxoro = (c: Ctx): Rig => {
  const D = .56, u = .5, y0 = -1.55, F = new Flock(c.th('Drone'), 11, c.add), H = new Float32Array(11), z = (h: number) => .42 + h * u, beam = new InstancedMesh(new CylinderGeometry(.012, .012, 1, 6).translate(0, .5, 0), new MeshBasicMaterial({ color: '#8cf0ff', transparent: true, opacity: .5, blending: AdditiveBlending, depthWrite: false }), 11), glow = new InstancedMesh(new SphereGeometry(.075, 14, 10), new MeshBasicMaterial({ color: '#ffffff' }), 11), m4 = new Matrix4(), q = new Quaternion(), s3 = new Vector3(), p3 = new Vector3(), th = new Line3(2, .017, '#ff5a47', 6, .9)
  for (const o of [beam, glow]) { own(o as unknown as Mesh); o.frustumCulled = false; c.add.add(o) } c.add.add(th.mesh); th.mesh.castShadow = false; const nums = Array.from({ length: 11 }, (_, i) => { const l = label(nf(i - 5), .36, .22, { bg: '#0f1b46' }); l.m.position.copy(P((i - 5) * D, y0 - .52, .13)); l.m.rotation.x = -.6; c.add.add(l.m); return l }); void nums
  const tx = c.st.tag('x'), ty = c.st.tag('y'), tm = c.st.tag('k'), hot = new Color('#ff5a47'), cold = new Color('#7fe9ff'), low = new Color('#ffd75e'); let x = -2, m = 0, T: V = { x: -2, m: 0 }; c.iks.root.position.copy(P(-2 * D, -.85, 0)); c.igrek.play('Fly')
  c.st.upd.push((dt, t) => {
    x = ease(x, T.x, dt, 6); m = ease(m, T.m, dt, 5); for (let i = 0; i < 11; i++) {
      const n = i - 5, to = Math.abs(n - T.m), d = to - H[i]; H[i] = still() ? to : H[i] + d * Math.min(1, dt * (2.2 + .16 * i)); const on = n === T.x, w = still() ? 0 : .035 * Math.sin(t * 2.2 + i * 1.3), y = z(H[i]) + w; F.put(i, n * D, y, -y0, .2 * Math.sin(t * .5 + i), on ? 1.7 : 1.25, 0, still() ? 0 : -d * .16)
      m4.compose(p3.set(n * D, .15, -y0), q.identity(), s3.set(on ? 2.4 : 1, Math.max(.01, y - .2), on ? 2.4 : 1)); beam.setMatrixAt(i, m4); m4.compose(p3.set(n * D, y - .075, -y0), q.identity(), s3.setScalar(on ? 1.25 : .8)); glow.setMatrixAt(i, m4); glow.setColorAt(i, on ? hot : n === T.m ? low : cold)
    } F.done(); beam.instanceMatrix.needsUpdate = glow.instanceMatrix.needsUpdate = true; if (glow.instanceColor) glow.instanceColor.needsUpdate = true
    const y = Math.abs(x - m); th.set(k => [m * D + (x - m) * D * k, .2, -y0 + .3]); th.mesh.visible = y > .05; walk(c.iks, x * D, -.85, 0, dt); const ig = c.igrek.root; ig.position.lerp(p3.set(x * D + .42, z(y) + .12, -y0 + .35), Math.min(1, dt * 5)); ig.rotation.y = -.7
    at(c.add, P(x * D, y0 - .55, .12), tx.at); tx.at.y -= .42; at(c.add, P(x * D, y0, z(y) + .5), ty.at); at(c.add, P(m * D, y0, .1), tm.at); tm.at.y -= .52; tm.at.z += .7; tm.on = Math.abs(x - m) > .8
  })
  return { set(v) { T = v; tx.set(`x = ${nf(v.x)}`); ty.set(`y = ${nf(Math.abs(v.x - v.m))}`); tm.set(`m = ${nf(v.m)}`) } }
}

/* ---------- 6. four times higher, twice as far */
const xiva = (c: Ctx): Rig => {
  const K = c.node('Kapsula'), W = c.node('Wheel'), HS = .062, cx = .5, cy = -.7, rg = (r0: number, r1: number, col: string, o: number, z: number) => { const m = own(new Mesh(new RingGeometry(r0, r1, 96), new MeshBasicMaterial({ color: col, transparent: true, opacity: o, side: DoubleSide, depthWrite: false }))); m.rotation.x = -Math.PI / 2; m.position.copy(P(cx, cy, z)); m.renderOrder = 1; c.add.add(m); return m }
  const disc = rg(0, 1, '#ffc02e', .2, .034), ring = rg(.975, 1.0, '#ff5a47', 1, .04); for (const d of [10, 20]) { rg(d * .1 - .008, d * .1 + .008, '#2353f0', .55, .036); const l = label(`${d} ${tt('km', 'км')}`, .52, .19, { flat: true, bg: '#2353f0' }); l.m.position.copy(P(cx + d * .1 * Math.cos(-1.15), cy + d * .1 * Math.sin(-1.15), .044)); c.add.add(l.m) }
  const eye = new Line3(2, .016, '#ff5a47', 5, .9); eye.mesh.castShadow = false; c.add.add(eye.mesh); const th = c.st.tag('x'), td = c.st.tag('y'); let h = 16, T: V = { x: 16 }; const R = (q: number) => .02 + .357 * Math.sqrt(Math.max(0, q)); c.iks.root.position.copy(P(1.7, -1.9, 0)); c.iks.root.rotation.y = 2.4; c.iks.play('Idle')
  c.st.upd.push(dt => {
    h = ease(h, T.x, dt, 4); const z = .52 + h * HS, r = R(h); if (K) K.position.y = z; if (W && !still()) W.rotation.z += dt * .12; disc.scale.set(r, r, 1); ring.scale.set(r, r, 1)
    const a = -2.2, e = P(cx + r * Math.cos(a), cy + r * Math.sin(a), .06), s = P(cx, cy, z + .1); eye.set(q => [s.x + (e.x - s.x) * q, s.y + (e.y - s.y) * q, s.z + (e.z - s.z) * q]); const ig = c.igrek.root; ig.position.lerp(new Vector3(e.x - .15, .02, e.z + .12), Math.min(1, dt * 5)); ig.rotation.y = -.6; c.igrek.play(Math.abs(h - T.x) > .4 ? 'Fly' : 'Idle')
    at(c.add, P(cx, cy, z + .1), th.at); th.at.x += 1.15; at(c.add, e, td.at); td.at.y -= .22; td.at.x -= .3
  })
  return { set(v) { T = v; th.set(`h = ${nf(v.x)} ${tt('m', 'м')}`); td.set(`d ≈ ${nf(3.57 * Math.sqrt(v.x), 1)} ${tt('km', 'км')}`) } }
}

/* ---------- 7. the jet over the canal is a parabola */
const samarqand = (c: Ctx): Rig => {
  const u = .56, z0 = .2, yy = -2, N = c.node('Nozzles'), jets = [-.07, 0, .07].map((d, i) => { const l = new Line3(70, i === 1 ? .055 : .026, i === 1 ? '#bdf0ff' : '#ffffff', 9, .45); (l.mesh.material as MeshStandardMaterial).transparent = true; (l.mesh.material as MeshStandardMaterial).opacity = i === 1 ? .92 : .7; c.add.add(l.mesh); return { l, d } }), top = ball(.1, '#e4304f', .35), drop = ball(.13, '#ffc02e', .4), n0 = weak() ? 26 : 46, sp = new InstancedMesh(new SphereGeometry(.035, 8, 6), new MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .85 }), n0), m4 = new Matrix4(), q4 = new Quaternion(), s3 = new Vector3()
  own(sp as unknown as Mesh); sp.frustumCulled = false; c.add.add(top, drop, sp); const waves = [0, 1, 2].map(() => { const w = own(new Mesh(new RingGeometry(.86, 1, 40), new MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .5, depthWrite: false, side: DoubleSide }))); w.rotation.x = -Math.PI / 2; c.add.add(w); return w })
  const axis = new Line3(2, .009, '#ffffff', 5, .6); axis.mesh.castShadow = false; c.add.add(axis.mesh); const tv = c.st.tag('v'), tx = c.st.tag('y'); let n = 4, m = 0, x = -1, T: V = { n: 4, m: 0, x: -1 }; c.iks.root.position.copy(P(-1, -3.72, 0)); c.igrek.play('Fly')
  c.st.upd.push((dt, t) => {
    n = ease(n, T.n, dt, 5); m = ease(m, T.m, dt, 5); x = ease(x, T.x, dt, 6); const f = (q: number) => -n / 4 * (q - m) ** 2 + n, p = (q: number, d = 0) => new Vector3(q * u, z0 + f(q) * u, -yy + d); if (N) N.position.x = m * u
    for (const { l, d } of jets) l.set(k => { const v = p(m - 2 + 4 * k, d), w = still() ? 0 : .02 * Math.sin(k * 22 - t * 9 + d * 40) * k; return [v.x, v.y + w, v.z] }); top.position.copy(p(m, .1)); axis.set(k => [m * u, .12 + (z0 + n * u - .12) * k, -yy + .02])
    for (let i = 0; i < n0; i++) { const k = ((still() ? 0 : t * .5) + i / n0 + (i % 5) * .013) % 1, v = p(m - 2 + 4 * k), r = .02 + .13 * k; m4.compose(v.set(v.x + r * Math.sin(i * 7.7) * .6, v.y + r * Math.cos(i * 4.3), v.z + r * Math.sin(i * 3.1)), q4, s3.setScalar(.6 + .7 * ((i * .37) % 1))); sp.setMatrixAt(i, m4) } sp.instanceMatrix.needsUpdate = true
    waves.forEach((w, i) => { const k = ((still() ? .4 : t * .7) + i / 3) % 1; w.position.set((m + 2) * u + .1, .07, -yy); w.scale.set(.12 + .55 * k, .12 + .55 * k, 1); (w.material as MeshBasicMaterial).opacity = .55 * (1 - k) })
    const y = f(x); drop.visible = y > -.3; drop.position.copy(p(x, .14)); tx.on = drop.visible; at(c.add, top.position, tv.at); tv.at.y += .36; at(c.add, drop.position, tx.at); if (Math.abs(x - m) < .75) tx.at.y -= .5; else tx.at.x += Math.sign(x - m || 1) * .85
    walk(c.iks, x * u, -3.72, 0, dt); const ig = c.igrek.root; ig.position.lerp(new Vector3(m * u - .55, z0 + n * u + .12, -yy + .3), Math.min(1, dt * 4)); ig.rotation.y = -.3
  })
  return { set(v) { T = v; tv.set(`(${nf(v.m)}; ${nf(v.n)})`); tx.set(`y = ${nf(-v.n / 4 * (v.x - v.m) ** 2 + v.n)}`) } }
}

/* ---------- 8. x cubed is a real house of modules */
const yangitosh = (c: Ctx): Rig => {
  const u = .5, k = document.createElement('canvas'), q = k.getContext('2d')!; k.width = k.height = 128; q.fillStyle = '#fff'; q.fillRect(0, 0, 128, 128); q.fillStyle = '#14224f'; q.beginPath(); q.roundRect(30, 34, 68, 56, 8); q.fill(); const gr = q.createLinearGradient(30, 34, 98, 90); gr.addColorStop(0, '#9fd6ff'); gr.addColorStop(.5, '#2f6bd8'); gr.addColorStop(1, '#173a8c'); q.fillStyle = gr; q.beginPath(); q.roundRect(35, 39, 58, 46, 5); q.fill(); q.fillStyle = '#fff'; q.fillRect(62, 38, 4, 48); const map = new CanvasTexture(k); map.colorSpace = SRGBColorSpace; map.anisotropy = 8
  const inst = new InstancedMesh(new RoundedBoxGeometry(u * .96, u * .96, u * .96, 2, .026), new MeshStandardMaterial({ map, roughness: .32 }), 125), C = ['#ff7a62', '#ffc42e', '#4fd3dd', '#6b97ff', '#ffffff'].map(w => new Color(w)); inst.castShadow = inst.receiveShadow = true; inst.frustumCulled = false; own(inst as unknown as Mesh); c.add.add(inst)
  const L: [number, number, number, number][] = []; for (let z = 0; z < 5; z++) for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) L.push([i, j, z, Math.max(i, j, z)]); L.forEach((p, i) => inst.setColorAt(i, C[p[3]]))
  /* the crane carries a module */
  const arm = c.node('CraneA'), arm2 = c.node('Crane2A'), rope = own(new Mesh(new CylinderGeometry(.007, .007, 1, 5).translate(0, -.5, 0), M('#2b3a63', .5))), load = own(new Mesh(new RoundedBoxGeometry(.44, .44, .44, 2, .026), new MeshStandardMaterial({ map, roughness: .32 }))); load.castShadow = true; const hook = new Group(); hook.add(rope, load); hook.position.set(2.35, .13, 0); arm?.add(hook)
  const s = new Float32Array(125), m4 = new Matrix4(), Q = new Quaternion(), one = new Vector3(), v3 = new Vector3(), ty = c.st.tag('y'), tx = c.st.tag('x'); let n = 2, w = 2, sw = 0, a = -.6, dn = 1.2; c.iks.root.position.copy(P(-1, -3.3, 0)); c.igrek.play('Idle')
  c.st.upd.push((dt, t) => {
    w = ease(w, n, dt, 6); sw = Math.max(0, sw - dt); L.forEach(([i, j, z, r], p) => { const on = r < n, d = on ? 5 + 2.2 * Math.max(0, n - r) + (p % 7) * .3 : 9; s[p] = ease(s[p], on ? 1 : 0, dt, d); const up = still() ? 0 : (1 - s[p]) * 1.3; v3.set((i - (w - 1) / 2) * u, .05 + u * (z + .5) + up, 1.35 + ((w - 1) / 2 - j) * u); one.setScalar(Math.max(.0001, s[p])); m4.compose(v3, Q, one); inst.setMatrixAt(p, m4) }); inst.instanceMatrix.needsUpdate = true
    const to = still() ? -.6 : sw > .2 ? -.62 : -.15 + .55 * Math.sin(t * .22); a += (to - a) * Math.min(1, dt * 1.6); if (arm) arm.rotation.y = a; if (arm2 && !still()) arm2.rotation.y = 3.4 + .7 * Math.sin(t * .13); dn = ease(dn, sw > .2 ? Math.max(.35, 3.9 - n * u) : 1.1, dt, 2); rope.scale.y = dn; load.position.y = -dn - .22
    const ig = c.igrek.root; ig.position.lerp(v3.set(-(w - 1) / 2 * u, .05 + u * w, 1.35 + (w - 1) / 2 * u), Math.min(1, dt * 6)); ig.rotation.y = -.7; walk(c.iks, -(w * u) / 2 - .5, -3.08, 0, dt); at(c.add, v3.set(.1, .05 + u * w, 1.35), ty.at); ty.at.y += .5; at(c.add, v3.set(0, 0, 1.35 + w * u / 2 + .3), tx.at)
  })
  return { set(v) { if (v.x !== n) sw = 1.6; n = v.x; load.material.color.copy(C[Math.min(4, n)]); ty.set(`${n}³ = ${n ** 3}`); tx.set(`x = ${n}`) } }
}

/* ---------- 9. the Aral Sea: real data move the shore */
const moynoq = (c: Ctx): Rig => {
  const S = c.node('Sea'), sh: [string, number, number, number, number][] = [['ShipA', .95, -1.65, .28, .92], ['ShipB', -2, -2.9, -.5, .66], ['ShipC', 3.3, -.55, 2.6, .6]], N = sh.map(([n]) => ({ o: c.node(n), k: 0 })), ty = c.st.tag('y'), tx = c.st.tag('x'), W = ['WindAR', 'WindBR'].map(n => c.node(n)), E = new Euler(), Dr = new Flock(c.th('Drone'), 2, c.add); let y = 1960, T: V = { x: 1960 }; c.iks.root.position.copy(P(.6, 1.75, .21)); c.iks.root.rotation.y = -1.3; c.iks.play('Idle'); c.igrek.play('Fly')
  c.st.upd.push((dt, t) => {
    y = ease(y, T.x, dt, 3); const a = aral(Math.max(1960, Math.min(2014, y))), r = 5.4 * Math.sqrt(a / 67.5), k = Math.min(1, (67.5 - a) / 58), px = -.2 - 3 * k, py = -2.4 + 1.7 * k, cm = still(); c.dry.value = cm ? (k > .5 ? 99 : 0) : c.st.U.uPop.value < 3 ? 0 : k * 10; if (S) { S.scale.set(r, 1, r); S.position.set(px, .012, -py) }
    sh.forEach(([, x, yy, rot, s], i) => { const b = N[i], o = b.o; if (!o) return; const dry = Math.hypot(x - px, yy - py) > r * .97; b.k = ease(b.k, dry ? 1 : 0, dt, 2.2); const w = cm ? 0 : 1 - b.k; o.position.y = .02 + (1 - b.k) * (.06 + .03 * Math.sin(t * 1.6 + i * 2) * w) * s - .03 * b.k; E.set((i % 2 ? -.2 : .19) * b.k + .035 * Math.sin(t * 1.2 + i) * w, rot, .05 * b.k + .02 * Math.sin(t + i) * w, 'YXZ'); o.rotation.copy(E) })
    if (!cm) W.forEach((w, i) => { if (w) w.rotation.z -= dt * (1.1 + i * .2) }); for (let i = 0; i < 2; i++) { const q = t * .22 + i * 2.6; Dr.put(i, 1.8 + 2.1 * Math.sin(q), 1.25 + .1 * Math.sin(t * 1.7 + i), 2.3 + 1.5 * Math.cos(q * 1.4), q, k > .45 ? 1.5 : 0) } Dr.done()
    const ig = c.igrek.root; ig.position.lerp(P(px - .2, py - .2, .75), Math.min(1, dt * 3)); ig.rotation.y = -.4; at(c.add, P(px, py, .1), ty.at); ty.at.y += 1.5; at(c.add, P(.95, -1.65, 1.62), tx.at)
  })
  return { set(v) { T = v; tx.set(String(v.x)); ty.set(`S ≈ ${nf(aral(v.x), 1)}`) } }
}

const RIG: Record<CityId, (c: Ctx) => Rig> = { toshkent, andijon, navoiy, beruniy, buxoro, xiva, samarqand, yangitosh, moynoq }
interface Cam { pos: [number, number, number]; look: [number, number, number]; w: number }
export const CAM: Record<CityId, Cam> = {
  toshkent: { pos: [2, 4.1, 13.6], look: [.5, 1.62, 0], w: 7.2 }, andijon: { pos: [1.3, 7.2, 12.6], look: [-.15, .55, .7], w: 6.8 }, navoiy: { pos: [1.9, 4.9, 13.2], look: [-.3, 1.55, 0], w: 6.6 }, beruniy: { pos: [1.3, 4.0, 13.6], look: [-.2, 1.95, 0], w: 7.4 }, buxoro: { pos: [1.3, 3.8, 13.8], look: [0, 1.9, 0], w: 7.2 },
  xiva: { pos: [1.8, 6.6, 13], look: [.1, 1.6, .4], w: 7 }, samarqand: { pos: [1.4, 4.0, 13.8], look: [0, 1.75, 0], w: 6.6 }, yangitosh: { pos: [2.6, 5.4, 13.2], look: [-.1, 1.55, 0], w: 6.4 }, moynoq: { pos: [2.6, 6.8, 13], look: [.2, .55, .6], w: 8 }
}
const lane = (y: number, d = .15, v = 1.1, n = 6): Way[] => [{ k: 'Car', pts: [[-15, y - d], [15, y - d]], n, v, s: .86 }, { k: 'Car', pts: [[15, y + d], [-15, y + d]], n: n - 1, v: v * .92, s: .86 }, { k: 'Bus', pts: [[-17, y - d], [17, y - d]], n: 1, v: v * .8, s: .9 }]
/** what moves along the streets, rails, canals and in the sky */
export const WAYS: Record<CityId, Way[]> = {
  toshkent: [...lane(.62, .15, 1.2, 7), { k: 'MetroA', pts: [[-22, 1.7], [-12, 1.62], [0, 1.5], [12, 1.62], [22, 1.7]], z: .665, n: 1, v: 1.7, s: .9, tail: ['MetroB', 3, 1.1, 'MetroA'] }, { k: 'Drone', pts: [[-9, 1.2, 2.1], [-4.6, 0.5, 2.55], [-1.2, 1.4, 5.0], [2.6, 0.8, 2.9], [5.2, 0.4, 2.0], [9, 1.4, 2.7]], n: 3, v: 0.7, s: .78 }, { k: 'Plane', pts: [[-26, 20, 8], [28, 16, 10.5]], n: 1, v: 1.6, s: 1.1 }],
  andijon: [...lane(-4.15, .17), { k: 'Car', pts: [[4.68, -3.5], [4.68, 18]], n: 4, v: 1, s: .86 }, { k: 'Car', pts: [[4.42, 18], [4.42, -3.5]], n: 4, v: 1, s: .86 }, { k: 'Drone', pts: [[9, 0.2, 1.8], [4.2, 1.6, 2.4], [0.4, 2.6, 3.1], [-3.6, 0.6, 2.1], [-9, -0.4, 1.7]], n: 3, v: 0.7, s: .78 }, { k: 'Plane', pts: [[26, 20, 11], [-28, 22, 8]], n: 1, v: 1.5, s: 1.1 }],
  navoiy: [{ k: 'Car', pts: [[-15, -4.36], [15, -4.36]], n: 3, v: 1, s: .86 }, { k: 'Bus', pts: [[15, -4.05], [-15, -4.05]], n: 2, v: .9, s: .9 }], beruniy: [{ k: 'Car', pts: [[-15, -3.85], [15, -3.85]], n: 4, v: 1, s: .86 }, { k: 'Bus', pts: [[15, -3.55], [-15, -3.55]], n: 1, v: .9, s: .9 }],
  buxoro: [...lane(5.4, .15, 1.1, 6), { k: 'Plane', pts: [[-24, 18, 9], [2, 16, 6.4], [24, 12, 2.6]], n: 1, v: 1.7, s: 1.1 }], xiva: [{ k: 'Loco', pts: [[-24, 6.3], [24, 6.3]], z: .04, n: 1, v: 2.6, s: .95, tail: ['Wagon', 5, 1.52] }, { k: 'Boat', pts: [[-12, 1.45], [-7, 1.2], [-2, 1.35], [3, 1.05], [8, 1.35], [12, 1.45]], z: .02, n: 3, v: .32, s: .62, wave: .01 }, { k: 'Boat', pts: [[12, 1.75], [8, 1.65], [3, 1.35], [-2, 1.65], [-7, 1.5], [-12, 1.7]], z: .02, n: 2, v: .28, s: .62, wave: .01 }],
  samarqand: [{ k: 'Boat', pts: [[-12, -3.0], [12, -3.0]], z: .03, n: 3, v: .55, s: .85, wave: .012 }, { k: 'Boat', pts: [[12, -.98], [-12, -.98]], z: .03, n: 3, v: .48, s: .85, wave: .012 }, { k: 'Drone', pts: [[-9, 0.8, 2.0], [-5.2, 0.2, 2.5], [-2.2, 1.2, 3.9], [2.6, 1.0, 3.6], [5.4, 0.2, 2.3], [9, 0.8, 2.0]], n: 3, v: 0.7, s: .78 }, { k: 'Plane', pts: [[4, 14, .6], [10, 15, 2.2], [24, 18, 8]], n: 1, v: 1.3, s: 1.2 }],
  yangitosh: [...lane(-4.05, .17), { k: 'Car', pts: [[-15, 1.24], [15, 1.24]], n: 4, v: 1, s: .8 }, { k: 'Bus', pts: [[15, 1.46], [-15, 1.46]], n: 2, v: .9, s: .82 }, { k: 'Drone', pts: [[9, 0.4, 1.9], [4.4, 0.2, 2.5], [1.8, 2.4, 3.9], [-3.4, 1.2, 2.9], [-9, 0.2, 2.0]], n: 3, v: 0.7, s: .78 }], moynoq: []
}
const seaside = (i: number) => aral(1960 + 54 * i / 499)
/** the graph that the firework draws above the city */
const graph = (f: (x: number) => number, a: number, z: number, y0: number, u = 1, v = 1, skip = 0): Show => { const pts: [number, number][] = [], N = 600; for (let i = 0; i <= N; i++) { const x = a + (z - a) * i / N; if (Math.abs(x) < skip) continue; pts.push([x * u, y0 + f(x) * v]) } return { pts, axes: [-2.7, 2.7, y0, y0 + 1.75] } }
function word(s: string): Show {
  const c = document.createElement('canvas'); c.width = 320; c.height = 150; const x = c.getContext('2d')!; x.font = 'italic 700 118px "STIX Two Text", Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, 160, 74); const d = x.getImageData(0, 0, 320, 150).data, pts: [number, number][] = []
  for (let j = 0; j < 150; j += 3) for (let i = 0; i < 320; i += 3) if (d[(j * 320 + i) * 4 + 3] > 128) pts.push([(i - 160) / 62 - 1.4, 4.7 - (j - 75) / 62]); pts.sort((p, q) => p[0] - q[0]); return { pts, axes: [-3.6, .8, 3.6, 3.6] }
}
const SHOW: Record<CityId, () => Show> = {
  toshkent: () => word('y = f(x)'), andijon: () => graph(x => .5 * x, -2.5, 2.5, 3.7), navoiy: () => graph(x => .4 * x + .5, -2.5, 2.5, 3.9), beruniy: () => graph(x => .42 / x, -2.5, 2.5, 4.4, 1, 1, .29), buxoro: () => graph(Math.abs, -2, 2, 3.7, 1.1, .9), xiva: () => graph(x => 1.05 * Math.sqrt(x), 0, 2.5, 3.8),
  samarqand: () => graph(x => 1.8 - .7 * x * x, -1.9, 1.9, 3.7), yangitosh: () => graph(x => .17 * x ** 3, -2, 2, 4.2), moynoq: () => ({ ...graph(x => aral(x) / 42, 1960, 2014, 3.4, 1), pts: Array.from({ length: 500 }, (_, i) => [-2.4 + 4.8 * i / 499, 3.4 + seaside(i) / 42] as [number, number]) })
}

export const showOf = (id: CityId) => SHOW[id]()
export interface CityApi { set(v: V): void; night(on: boolean): void; salute(): Promise<void>; talk(): void; zoom(k: number): void; cover(right: number): void; dispose(): void }
/** `right` is the part of the width that a panel covers: the city stands in the middle of the rest. `fly` brings the camera down to the city */
export async function mountCity(box: HTMLElement, id: CityId, o: { right?: number; fly?: boolean } = {}): Promise<CityApi> {
  const cam = CAM[id]; const g = await gltf('city_' + id); const st = new Stage(box, { pos: cam.pos, look: cam.look, fov: 31, fitW: cam.w, turn: .6, shadow: 8.6, air: cityById[id].air }); st.U.uHill.value = HILL[id]; st.cover = o.right ?? 0; st.size()
  const root = g.scene.clone(true), names = new Map<string, Object3D>(); root.traverse(q => { if (!names.has(q.name)) names.set(q.name, q) }); const dry = { value: 0 }, D = names.get('Dry')
  if (D) dress(D, { ...st.U, uPop: dry }, { cast: false }); dress(root, st.U); st.scene.add(root); const city = names.get('City_' + id) ?? root, add = new Group(); city.add(add); root.updateMatrixWorld(true); const H = halos(root, st.U); st.scene.add(H.P); st.upd.push(() => H.upd())
  let dark = false, show = false, mood = 0; const light = () => st.setNight(show || dark ? 1 : mood)
  const [th, iks, igrek] = await Promise.all([things(st), hero('iks', st, .36, .36), hero('igrek', st, .32, .36)]); add.add(iks.root, igrek.root)
  const ctx: Ctx = { st, dry, root, add, th, iks, igrek, node: n => names.get(n), mood: k => { mood = k; light() } }, rig = RIG[id](ctx), led = screen(id, root, st); drive(add, st, th, WAYS[id]); const folk = await crowd(id, add, st, id === 'moynoq' ? dry : undefined); if (id !== 'buxoro') birds(add, st, 6, 4.2, 5.1, id === 'moynoq' ? '#7f8bb5' : '#24356f'); st.pop(); await st.start()
  const len = st.pos.distanceTo(st.look), dir = st.pos.clone().sub(st.look).normalize(), fit = st.fitW, y0 = st.look.y; let zk = 1, zt = 1, up = 0, far = o.fly && !still() ? 1 : 0
  const move = (dt: number) => { const g = show ? 1 : 0; if (Math.abs(zt - zk) > .001 || Math.abs(g - up) > .001 || far > 0) { zk = ease(zk, zt, dt, 5); up = ease(up, g, dt, 2); far = Math.max(0, far - dt / 3.1); const f = far ** 3, k = zk * (1 + .1 * up + .95 * f); st.look.y = y0 + 1.25 * up + 1.1 * f; st.pos.copy(st.look).addScaledVector(dir, len * k); st.pos.y += 3.4 * f - .9 * up; st.fitW = fit * k; st.roam = -.62 * f } }; move(0); st.upd.push(move)
  return { set: v => { rig.set(v); led.set(v); st.wake() }, night: on => { dark = on; light() }, talk: () => folk.talk(), zoom: k => { zt = Math.max(.42, Math.min(1.1, k)); st.wake() }, cover: k => { st.cover = k; st.size() },
    async salute() { if (show || still()) return; show = true; light(); iks.once('Dance', 2); folk.joy(); await salute(add, st, SHOW[id]()); show = false; light() }, dispose: () => st.dispose() }
}
/** how high the mountains stand on the horizon: the Tian Shan near Tashkent, the Zarafshan range near Samarkand, low hills near Navoi and Beruniy, a plain elsewhere */
const HILL: Record<CityId, number> = { toshkent: .128, andijon: .15, navoiy: .075, beruniy: .06, buxoro: 0, xiva: 0, samarqand: .122, yangitosh: .135, moynoq: 0 }
