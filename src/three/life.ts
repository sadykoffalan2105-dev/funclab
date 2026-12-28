import { AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, Color, DoubleSide, Group, Line, LineBasicMaterial, Mesh, MeshBasicMaterial, MeshStandardMaterial, NormalBlending, Object3D, Points, Raycaster, ShaderMaterial, Vector2, Vector3 } from 'three'
import type { CityId } from '../data/items'
import DATA from '../data/life.json'
import { ANIMAL, SAY } from '../data/say'
import { t } from '../i18n'
import { gltf, soft as lamplit, still, weak, type Stage, type Tag } from './stage'

/** models are built in Blender: x to the right, y away from the viewer, z up */
const P = (x: number, y: number, z: number) => new Vector3(x, z, -y)
const G = 0
type Row = [string, number, number, number, number, number?, [number, number][]?]
interface Who { o: Group; b: Object3D; k: string; s: number; a: number; y: number; way: Vector3[]; seg: number; d: number; wait: number; ph: number; hop: number; born: number; kid: boolean; wet: number }
const PACE: Record<string, number> = { bobo: .13, ordak: .16, bola: .46, qiz: .43, qiz2: .42, opa: .24, skuter: .85, kurer: 1 }, WHEEL = /skuter|kurer/

/** the people of a city: they walk, look around, jump for joy and give hints when somebody taps them */
export async function crowd(id: CityId, add: Group, st: Stage, dry?: { value: number }) {
  const g = await gltf('folk'), L: Who[] = []
  for (const [i, [k, x, y, a, s, z = 0, way]] of (DATA as unknown as Record<CityId, Row[]>)[id].entries()) {
    const src = g.scene.getObjectByName(k); if (!src) continue; const b = new Group(), o = new Group(); b.add(src.clone(true)); o.add(b); o.position.copy(P(x, y, G + z)); o.rotation.y = a * Math.PI / 180; o.scale.setScalar(.0001)
    b.traverse(m => { if ((m as Mesh).isMesh) { m.castShadow = true; m.receiveShadow = true } }); lamplit(b, st.U); add.add(o)
    L.push({ o, b, k, s, a: o.rotation.y, y: G + z, way: way ? way.map(q => P(q[0], q[1], G + z)) : [], seg: 0, d: 0, wait: 0, ph: i * 1.7, hop: -1, born: 1.5 + i * .13, kid: /bola|qiz|kite|atlas/.test(k), wet: dry ? wetAt(x, y) : 0 })
  }
  const calm = still(), v = new Vector3(), kites = calm ? [] : L.filter(w => w.k === 'kiteboy').map(w => kite(w, add))
  const step = (dt: number, T: number) => {
    for (const w of L) {
      const age = dry && w.wet ? Math.min(9, dry.value - w.wet) : calm ? 9 : Math.min(9, st.U.uPop.value - w.born), q = Math.max(0, Math.min(1, age / .5)) - 1, sc = age <= 0 ? .0001 : w.s * (1 + 2.3 * q * q * q + 1.3 * q * q); w.o.scale.setScalar(sc); if (calm) continue
      let up = 0, tilt = 0, sq = 1; const n = w.way.length
      if (n && w.wait <= 0) {
        const A = w.way[w.seg], B = w.way[(w.seg + 1) % n], l = A.distanceTo(B), pace = PACE[w.k] ?? .18; w.d += pace * dt; const u = Math.min(1, w.d / l); w.o.position.lerpVectors(A, B, u); v.subVectors(B, A); const want = Math.atan2(v.x, v.z); let da = want - w.o.rotation.y; da = Math.atan2(Math.sin(da), Math.cos(da)); w.o.rotation.y += da * Math.min(1, dt * 6)
        if (WHEEL.test(w.k)) { up = 0; tilt = .025 * Math.sin(T * 2.3 + w.ph) } else if (w.k !== 'ordak') { const f = T * (w.kid ? 12 : 7.5) + w.ph; up = Math.abs(Math.sin(f)) * (w.kid ? .11 : .035); tilt = Math.sin(f) * (w.kid ? .07 : .045) } else { up = Math.sin(T * 2 + w.ph) * .02; tilt = Math.sin(T * 1.7 + w.ph) * .05 }
        if (u >= 1) { w.seg = (w.seg + 1) % n; w.d = 0; if (!w.kid && w.k !== 'ordak') w.wait = 1 + (w.ph * 37 % 1) * 2.4 }
      } else {
        w.wait -= dt; const f = T * 1.7 + w.ph; sq = 1 + .012 * Math.sin(f); if (!n) w.o.rotation.y = w.a + .22 * Math.sin(T * .31 + w.ph * 3) * Math.sin(T * .73 + w.ph); if (w.k === 'gitarachi') { tilt = .06 * Math.sin(T * 5.2); up = .03 * Math.abs(Math.sin(T * 5.2)) }
        if (w.kid && w.hop < 0 && Math.sin(T * .9 + w.ph * 5) > .9985) w.hop = 0
      }
      if (w.hop >= 0) { w.hop += dt; const h = w.hop % .52 / .52; up = Math.max(up, .42 * 4 * h * (1 - h)); sq = h < .12 || h > .88 ? .9 : 1.05; if (w.hop > (w.kid ? 1.04 : .52)) w.hop = -1 }
      w.b.position.y = up; w.b.rotation.z = tilt; w.b.scale.set(2 - sq, sq, 2 - sq)
    }
    kites.forEach(f => f(T))
  }
  step(0, 0); st.upd.push(step)
  /* taps: the nearest person under the finger says a hint */
  const ray = new Raycaster(), m2 = new Vector2(), tag = st.tag('sayt'), c = new Vector3(), el = st.box; tag.on = false; let who: Who | null = null, off = 0, said = 0, sx = 0, sy = 0
  const find = (e: PointerEvent) => { const r = el.getBoundingClientRect(); m2.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(m2, st.cam); let best: Who | null = null, bd = 1e9; for (const w of L) { if (w.o.scale.x < .1) continue; c.set(0, .5, 0).applyMatrix4(w.o.matrixWorld); const d = ray.ray.distanceToPoint(c); if (d < (e.pointerType === 'mouse' ? .3 : .42) && d < bd) { bd = d; best = w } } return best }
  const say = (w: Who) => { const P_ = SAY[id]; tag.set(t(ANIMAL[w.k] ?? P_[said++ % P_.length])); who = w; tag.on = true; w.hop = 0; off = performance.now() + 4600; st.wake() }
  const dn = (e: PointerEvent) => { sx = e.clientX; sy = e.clientY }, up = (e: PointerEvent) => { if (Math.hypot(e.clientX - sx, e.clientY - sy) < 9 && !(e.target as HTMLElement).closest('button')) { const w = find(e); if (w) say(w) } }, mv = (e: PointerEvent) => { if (e.pointerType === 'mouse' && !e.buttons) el.style.cursor = find(e) ? 'pointer' : 'grab' }
  el.addEventListener('pointerdown', dn); el.addEventListener('pointerup', up); el.addEventListener('pointermove', mv); st.off.push(() => { el.removeEventListener('pointerdown', dn); el.removeEventListener('pointerup', up); el.removeEventListener('pointermove', mv) })
  st.upd.push(() => { if (!who) return; tag.at.set(0, 1.35, 0).applyMatrix4(who.o.matrixWorld); if (performance.now() > off) { tag.on = false; who = null } })
  return { joy() { L.forEach((w, i) => setTimeout(() => { w.hop = 0 }, i * 90)) }, talk() { const w = L.filter(q => !ANIMAL[q.k] && q.o.scale.x > .1); if (w.length) say(w[said % w.length]) } }
}

/** how far (0..10) the sea of Moynoq has left when a place becomes dry: the same formula moves the water */
export function wetAt(x: number, y: number) { for (let i = 0; i < 1000; i++) { const a = 67.5 - .06 * i, k = Math.min(1, (67.5 - a) / 58); if (Math.hypot(x + .2 + 3 * k, y + 2.4 - 1.7 * k) > 5.4 * Math.sqrt(Math.max(0, a) / 67.5) + .2) return i ? Math.min(9.4, k * 10) : 0 } return 99 }

/** a kite above a child: it draws eights in the wind */
function kite(w: Who, add: Group) {
  const g = new BufferGeometry(), c = [new Color('#e4304f'), new Color('#ffc02e')], p = [0, .3, 0, -.19, .06, .03, 0, .06, 0, 0, .3, 0, 0, .06, 0, .19, .06, .03, 0, .06, 0, -.19, .06, .03, 0, -.28, 0, 0, .06, 0, 0, -.28, 0, .19, .06, .03], col: number[] = []
  for (let i = 0; i < 12; i++) col.push(...c[[0, 1, 1, 0][Math.floor(i / 3)]].toArray()); g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); g.setAttribute('color', new BufferAttribute(new Float32Array(col), 3)); g.computeVertexNormals()
  const k = new Mesh(g, new MeshStandardMaterial({ vertexColors: true, side: DoubleSide, roughness: .7 })); k.castShadow = true; k.userData.own = true; const N = 14, R = new BufferAttribute(new Float32Array((N + 1) * 3), 3), rg = new BufferGeometry().setAttribute('position', R), rope = new Line(rg, new LineBasicMaterial({ color: '#8b93b8', transparent: true, opacity: .8 })), T1 = 10, tb = new BufferAttribute(new Float32Array(T1 * 6), 3), tg = new BufferGeometry().setAttribute('position', tb), ix: number[] = []
  for (let i = 0; i < T1 - 1; i++) ix.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2); tg.setIndex(ix); const tail = new Mesh(tg, new MeshBasicMaterial({ color: '#14b8c4', side: DoubleSide })); rope.frustumCulled = tail.frustumCulled = false; add.add(k, rope, tail); const h = new Vector3(), e = new Vector3()
  return (T: number) => {
    const on = w.o.scale.x > w.s * .9; k.visible = rope.visible = tail.visible = on; if (!on) return; h.set(.16, .82, .12).applyMatrix4(w.o.matrix); e.set(w.o.position.x + 1.1 + .4 * Math.sin(T * .8), 3.0 + .28 * Math.sin(T * 1.6), w.o.position.z - 1.5 + .15 * Math.cos(T * .8)); k.position.copy(e); k.rotation.set(-.35, -.3, -.35 * Math.cos(T * .8) - .1)
    for (let i = 0; i <= N; i++) { const q = i / N; R.setXYZ(i, h.x + (e.x - h.x) * q, h.y + (e.y - h.y) * q - .5 * q * (1 - q), h.z + (e.z - h.z) * q) } R.needsUpdate = true
    for (let i = 0; i < T1; i++) { const q = i / (T1 - 1), x = e.x + .06 + .1 * Math.sin(T * 5 - i * .9) * q, y = e.y - .26 - q * .62, z = e.z - .1 * q; tb.setXYZ(2 * i, x - .025, y, z); tb.setXYZ(2 * i + 1, x + .025, y, z) } tb.needsUpdate = true
  }
}

/** swallows circle over the roofs */
export function birds(add: Group, st: Stage, n = 6, r = 3, h = 3.9, c = '#24356f') {
  if (still()) return; const g = new BufferGeometry(), a = new BufferAttribute(new Float32Array(n * 18), 3); g.setAttribute('position', a); const m = new Mesh(g, new MeshBasicMaterial({ color: c, side: DoubleSide })); m.frustumCulled = false; m.userData.own = true; add.add(m); const p = new Vector3(), q = new Vector3(), d = new Vector3(), w = new Vector3()
  const at = (T: number, i: number, o: Vector3) => { const f = T * .42 + i * .19 + (i % 3) * .05, R = r * (1 + .12 * Math.sin(i * 2.4)); return o.set(Math.cos(f) * R, h + .35 * Math.sin(f * 1.7 + i) + (i % 3) * .17, Math.sin(f) * R * .8 - .5) }
  st.upd.push((_, T) => { for (let i = 0; i < n; i++) { at(T, i, p); at(T + .06, i, q); d.subVectors(q, p).normalize(); w.set(-d.z, 0, d.x); const f = Math.sin(T * 11 + i * 1.9) * (Math.sin(T * .8 + i) > -.2 ? .1 : .015) + .02, s = .16; const V = [p.x + d.x * .1, p.y, p.z + d.z * .1, p.x - d.x * .05, p.y, p.z - d.z * .05]; for (const k of [0, 1]) { const j = i * 6 + k * 3, z = k ? 1 : -1; a.setXYZ(j, V[0], V[1], V[2]); a.setXYZ(j + 1, V[3], V[4], V[5]); a.setXYZ(j + 2, p.x + w.x * s * z - d.x * .05, p.y + f, p.z + w.z * s * z - d.z * .05) } } a.needsUpdate = true })
}

let soft: CanvasTexture | null = null
export const dot = () => { if (soft) return soft; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!, g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.4, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return soft = new CanvasTexture(c) }
const PXS = 'uniform float uPx; '
/** pixel size of points follows the canvas */
const px = (st: Stage, u: { value: number }) => { const f = () => { u.value = st.ren.domElement.height / (2 * Math.tan(st.cam.fov * Math.PI / 360)) }; f(); st.upd.push(f) }

/** steam and smoke [x, y, z, kind, size]; kind 0 is steam, 1 is sparks of a fire */
export function smoke(add: Group, st: Stage, src: [number, number, number, 0 | 1, number?][]) {
  if (still()) return; for (const kind of [0, 1] as const) {
    const S = src.filter(s => s[3] === kind); if (!S.length) continue; const n = weak() ? 9 : 14, a = new Float32Array(S.length * n * 3), b = new Float32Array(S.length * n * 4)
    S.forEach((s, i) => { for (let j = 0; j < n; j++) { const k = i * n + j; P(s[0], s[1], s[2]).toArray(a, k * 3); b.set([j / n + (k * .37 % 1) / n, kind ? .75 : .26, (s[4] ?? 1) * (kind ? .1 : .34), k * 2.4], k * 4) } })
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(a, 3)); g.setAttribute('aS', new BufferAttribute(b, 4)); const uPx = { value: 1 }; px(st, uPx)
    const m = new ShaderMaterial({ uniforms: { uT: st.U.uT, uPop: st.U.uPop, uNight: st.U.uNight, uPx, uM: { value: dot() } }, transparent: true, depthWrite: false, blending: kind ? AdditiveBlending : NormalBlending,
      vertexShader: PXS + `uniform float uT, uPop; attribute vec4 aS; varying float vA; void main() { float l = fract(uT * aS.y + aS.x); vec3 p = position + vec3(cos(aS.w) * l * ${kind ? '.12' : '.16'} + sin(uT * .9 + l * 4.) * .09 * l, l * ${kind ? '.55' : '.95'}, sin(aS.w) * l * .12); vec4 v = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; gl_PointSize = aS.z * ${kind ? '(1. - .6 * l)' : '(.35 + l)'} * uPx / -v.z; vA = smoothstep(0., .18, l) * (1. - l) * smoothstep(1.6, 2.6, uPop); }`,
      fragmentShader: `uniform sampler2D uM; uniform float uNight; varying float vA; void main() { float a = texture2D(uM, gl_PointCoord).a * vA; ${kind ? 'gl_FragColor = vec4(1., .56, .16, a);' : 'gl_FragColor = vec4(mix(vec3(.93, .95, 1.), vec3(.55, .6, .85), uNight), a * .62);'} }` })
    const q = new Points(g, m); q.frustumCulled = false; q.userData.own = true; q.renderOrder = 3; add.add(q)
  }
}

export interface Show { pts: [number, number][]; axes: [number, number, number, number]; z?: number }
/** a firework whose sparks stop on the points of the graph of the city */
export function salute(add: Group, st: Stage, s: Show) {
  const C = ['#ff3f5e', '#ffc02e', '#14b8c4', '#ff7a45'].map(c => new Color(c)), W = new Color('#ffe9b0'), n = weak() ? 240 : 330, z = s.z ?? 1.1, T: number[] = [], B: number[] = [], K: number[] = [], R: number[] = [], [ax0, ax1, ay0, ay1] = s.axes, ox = s.pts.length ? Math.min(...s.pts.map(p => p[0])) : 0, oX = Math.max(...s.pts.map(p => p[0])), M = 5
  const one = (x: number, y: number, k: number, c: Color, size: number, i: number) => { const bx = ax0 + (ax1 - ax0) * (k + .5) / M; T.push(x, y, z); B.push(bx, 3.7 + .5 * ((k * 7) % 3), z); K.push(c.r, c.g, c.b); R.push(k * .23, (i * .618) % 1, size, (i * .382) % 1) }
  for (let i = 0; i < n; i++) { const p = s.pts[Math.floor((i * .618 % 1) * s.pts.length)], k = Math.min(M - 1, Math.floor((p[0] - ox) / (oX - ox + 1e-6) * M)); one(p[0] + .045 * Math.sin(i * 12.9), p[1] + .045 * Math.cos(i * 7.7), k, C[(k + (i % 5 === 0 ? 1 : 0)) % 4], .085 + .1 * (i * .37 % 1), i) }
  for (let i = 0; i < 90; i++) { const u = i / 89; one(ax0 + (ax1 - ax0) * u, 0 + s.axes[2], Math.floor(u * 4.99), W, .06, i); one(0, ay0 + (ay1 - ay0) * u, i % M, W, .06, i) }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(T), 3)); g.setAttribute('aB', new BufferAttribute(new Float32Array(B), 3)); g.setAttribute('aC', new BufferAttribute(new Float32Array(K), 3)); g.setAttribute('aR', new BufferAttribute(new Float32Array(R), 4)); const uS = { value: 0 }, uPx = { value: 1 }; px(st, uPx)
  const m = new ShaderMaterial({ uniforms: { uS, uPx, uM: { value: dot() } }, transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending,
    vertexShader: PXS + `uniform float uS; attribute vec3 aB, aC; attribute vec4 aR; varying vec3 vC; varying float vA; void main() { float t = uS - aR.x, a = 1., s = aR.z; vec3 p;
if (t < .85) { float k = max(t, 0.) / .85; k = 1. - (1. - k) * (1. - k); p = mix(vec3(aB.x * .4, .4, aB.z), aB, k); p.y -= aR.y * .3 * (1. - k * .6); p.x += (aR.w - .5) * .05; a = t < 0. || aR.y > .3 ? 0. : 1. - aR.y * 2.; s *= .8; }
else { float u = min((t - .85) / 1.05, 1.); u = 1. - pow(1. - u, 3.); vec3 b = aB + vec3(cos(aR.y * 6.28), sin(aR.y * 6.28), aR.w - .5) * .9 * sin(u * 3.14); p = mix(b, position, u); float f = max(0., t - 5. - aR.w * .7); p.y -= f * f * .8; p.x += f * (aR.y - .5) * .4; a = 1. - smoothstep(0., 1., f); s *= 1. + .5 * sin(uS * 9. + aR.y * 40.); }
vec4 v = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; gl_PointSize = s * 1.9 * uPx / -v.z; vC = aC; vA = a; }`,
    fragmentShader: 'uniform sampler2D uM; varying vec3 vC; varying float vA; void main() { float d = texture2D(uM, gl_PointCoord).a; gl_FragColor = vec4(vC * .8 + vec3(.55) * d * d * d * d, d * d * vA); }' })
  const q = new Points(g, m); q.frustumCulled = false; q.userData.own = true; q.renderOrder = 9; add.add(q); let end: (() => void) | null = null
  const f = (dt: number) => { uS.value += dt; if (uS.value > 7.4) { add.remove(q); g.dispose(); m.dispose(); st.upd.splice(st.upd.indexOf(f), 1); end?.() } }; st.upd.push(f); st.wake()
  return new Promise<void>(r => { end = r })
}
export type { Tag }
