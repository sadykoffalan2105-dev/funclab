import { AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, Color, DoubleSide, Fog, Group, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, Object3D, Points, PointsMaterial, Raycaster, SRGBColorSpace, ShaderMaterial, Sprite, SpriteMaterial, Vector2, Vector3 } from 'three'
import { Line3, Stage, dress, ease, gltf, hero, peaks, order, still, weak } from './stage'
import { Flock, drive, things } from './flock'
import { birds, dot } from './life'

export type HeroF = { f: (x: number) => number; tex: string; city: string }
const FOV = 32, TILT = 12.5 * Math.PI / 180, MID = 2.95
/** which of the five towers stands at x = -6 … 6 */
const ORDER = [0, 2, 1, 3, 4, 0, 1, 2, 4, 3, 0, 1, 4]

/** a veil of light that hangs from the graph */
class Veil {
  mesh: Mesh; private pos: BufferAttribute
  constructor(private n: number) {
    const g = new BufferGeometry(), ix: number[] = [], uv = new Float32Array(n * 4); this.pos = new BufferAttribute(new Float32Array(n * 6), 3); g.setAttribute('position', this.pos); for (let i = 0; i < n; i++) { uv[i * 4] = uv[i * 4 + 2] = i / (n - 1); uv[i * 4 + 1] = 0; uv[i * 4 + 3] = 1; if (i) ix.push(i * 2 - 2, i * 2, i * 2 - 1, i * 2 - 1, i * 2, i * 2 + 1) } g.setAttribute('uv', new BufferAttribute(uv, 2)); g.setIndex(ix)
    this.mesh = new Mesh(g, new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, uniforms: { uT: { value: 0 } }, vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 vU; uniform float uT; void main() { float k = pow(1. - vU.y, 2.2), w = .82 + .18 * sin(vU.x * 60. - uT * 3.); gl_FragColor = vec4(mix(vec3(.77, .94, .29), vec3(1.), .25 * k), k * .62 * w); }' })); this.mesh.frustumCulled = false; this.mesh.userData.own = true; this.mesh.renderOrder = 2
  }
  set(s: number, e: number, f: (x: number) => number) { for (let i = 0; i < this.n; i++) { const x = s + (e - s) * i / (this.n - 1), y = f(x); this.pos.setXYZ(i * 2, x, y, .1); this.pos.setXYZ(i * 2 + 1, x, Math.max(0, y - .85), .1) } this.pos.needsUpdate = true }
}

/** the number of a house is its x */
const sign = (n: number) => {
  const c = document.createElement('canvas'); c.width = 128; c.height = 80; const x = c.getContext('2d')!; x.fillStyle = n ? '#2353f0' : '#c5f04a'; x.beginPath(); x.roundRect(4, 4, 120, 72, 26); x.fill(); x.font = '700 50px "Onest Variable", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = n ? '#ffffff' : '#0f1b46'; x.fillText(String(n).replace('-', '−'), 64, 43)
  const q = new CanvasTexture(c); q.colorSpace = SRGBColorSpace; const m = new Sprite(new SpriteMaterial({ map: q, transparent: true, depthWrite: false, fog: false, toneMapped: false })); m.scale.set(.64, .4, 1); m.userData.own = true; return m
}

/** Main scene: Iks walks along the x axis, Igrek flies at the height f(x), and behind them every tower is as high as the value of the function at its place. free() tells which part of the picture is not covered with text. */
export async function mountHero(box: HTMLElement, on: (x: number, y: number) => void, free: () => { t: number; b: number }) {
  const nar = box.clientWidth < 700, calm = still(), low = weak(), X = nar ? 5 : 6, st = new Stage(box, { pos: [0, 8, 23], look: [0, MID, 0], fov: FOV, shadow: 14, air: 'day' }); st.sway = .035; const fog = st.scene.fog as Fog
  st.sun.target.position.set(0, 0, -4); let D = 23, dead = false
  st.onSize = (w, h) => { const { t, b } = free(), s = Math.max(24, Math.min(w / (2 * X + 1), (b - t) / 8.4, 76)); D = h / s / 2 / Math.tan(FOV * Math.PI / 360); const c = b - (1.62 + MID) * s; st.cam.setViewOffset(w, h, 0, h / 2 - c, w, h); fog.near = D + 6; fog.far = D + 58 }; st.size()

  /* the street, the axis, the numbers of the houses */
  order('iks', 'igrek'); const M = (await gltf('hero')).scene.clone(true); dress(M, st.U); peaks(M, st, .13, 85); st.scene.add(M); const node = (n: string) => { const o = M.getObjectByName(n)!; o.removeFromParent(); o.position.set(0, 0, 0); o.updateMatrixWorld(true); return o }
  const N = 2 * X + 1, kind = (i: number) => ORDER[i - X + 6], town = new Group(); st.scene.add(town)
  const T5 = [0, 1, 2, 3, 4].map(k => { const at = Array.from({ length: N }, (_, i) => i).filter(i => kind(i) === k), sh = node('Shaft' + k), cr = node('Crown' + k); sh.traverse(o => { const m = o as Mesh; if (!m.isMesh || !/^fac/.test((m.material as MeshStandardMaterial).name)) return; const a = m.material as MeshStandardMaterial, b = a.clone(); b.onBeforeCompile = a.onBeforeCompile; b.customProgramCacheKey = () => a.customProgramCacheKey() + 'T'; b.defines = { ...b.defines, FL_TALL: '' }; m.material = b }); return at.length ? { at, sh: new Flock(sh, at.length, town), cr: new Flock(cr, at.length, town) } : null }).filter(q => !!q)
  const wm = new MeshStandardMaterial({ color: '#2353f0', roughness: .4, emissive: new Color('#2353f0'), emissiveIntensity: .25 }), bar = new Mesh(new BoxGeometry(80, .05, .09), wm), NT = 41, ticks = new InstancedMesh(new BoxGeometry(.06, .06, 1), wm, NT), M4 = new Matrix4(), S3 = new Vector3(), P3 = new Vector3(), Q0 = new Object3D().quaternion; bar.position.z = .5; bar.userData.own = ticks.userData.own = true; bar.receiveShadow = true; ticks.frustumCulled = false; st.scene.add(bar, ticks)
  document.fonts?.load('700 50px "Onest Variable"').catch(() => { /* another font will do */ }).then(() => { for (let i = -X; i <= X; i++) { const l = sign(i); if (nar) l.scale.multiplyScalar(1.34); l.position.set(i, .2, nar ? 2.8 : 2.7); st.scene.add(l) } st.wake() })
  if (!nar) { const sky = new Group(); sky.position.set(9.5, 2.2, -9); st.scene.add(sky); birds(sky, st, 6, 3.4, 3.6, '#ffffff') }
  const big = M.getObjectByName('WheelF')

  /* heroes, graph, threads */
  const [iks, igr] = await Promise.all([hero('iks', st, nar ? .92 : .86, .36), hero('igrek', st, nar ? .92 : .86, .36)]); st.scene.add(iks.root, igr.root); igr.play('Fly'); iks.play('Walk'); if (calm) { iks.play('Idle'); igr.play('Glide') }
  const veil = new Veil(170), core = new Line3(170, .062, '#c5f04a', 8, .95), rim = new Line3(170, .105, '#1236b8', 8, .3), ghost = new Line3(130, .026, '#ffffff', 5, .5), thread = new Line3(2, .02, '#ffc02e', 5, .9), gm = ghost.mesh.material as MeshStandardMaterial; gm.transparent = gm.forceSinglePass = true; gm.opacity = .7; for (const l of [core, rim, ghost, thread]) l.mesh.castShadow = false; (veil.mesh.material as ShaderMaterial).uniforms.uT = st.U.uT; st.scene.add(veil.mesh, core.mesh, rim.mesh, ghost.mesh, thread.mesh)
  const tx = st.tag('x'), ty = st.tag('y'), Z = 1.2
  let F: HeroF = { f: Math.abs, tex: '', city: '' }, old = F.f, mixF = 1, x = calm ? X - 2 : -X - 3, dir = 1, want: number | null = null, y = 6, idle = 0, a = -X, b = calm ? X : a, rest = 0, vy = 0, turn = 0, vs = 0
  const f = (q: number) => { const p = old(q), n = F.f(q); if (mixF >= 1) return n; const k = mixF * mixF * (3 - 2 * mixF); return isFinite(p) && isFinite(n) ? p + (n - p) * k : n }, lo = () => isFinite(f(-X)) ? -X : 0
  const line = () => { const s = lo(); ghost.set(t => { const q = s + (X - s) * t; return [q, f(q), .06] }) }
  const ribbon = () => { const s = Math.max(lo(), a), e = Math.max(s + .001, b), show = e - s > .06; veil.mesh.visible = core.mesh.visible = rim.mesh.visible = show; if (!show) return; veil.set(s, e, f); const at = (z: number) => (t: number): [number, number, number] => { const q = s + (e - s) * t; return [q, f(q), z] }; core.set(at(.2)); rim.set(at(.1)) }

  /* every tower is a spring that wants to be as high as f(x) */
  const H = new Float32Array(N), V = new Float32Array(N), K = new Float32Array(N); let quiet = false
  const towers = (dt: number) => {
    let busy = false; for (let i = 0; i < N; i++) { const q = i - X, w = f(q), ok = isFinite(w), open = ok && q >= a - .4 && q <= b + .4, to = open ? w : 0; if (calm) { H[i] = to; V[i] = 0; K[i] = open ? 1 : 0; continue } const n = Math.max(1, Math.round(dt / .008)), h = dt / n; for (let k = 0; k < n; k++) { V[i] += ((to - H[i]) * 95 - V[i] * 11) * h; H[i] += V[i] * h } K[i] = ease(K[i], open ? 1 : 0, dt, 7); if (Math.abs(V[i]) > .002 || Math.abs(K[i] - (open ? 1 : 0)) > .002 || Math.abs(q - x) < 1.6) busy = true }
    if (!busy && quiet) return; quiet = !busy; for (const t of T5) { t.at.forEach((i, n) => { const q = i - X, d = q - x, w = calm ? 0 : Math.exp(-d * d * 3.5) * .07, h = Math.max(0, H[i]); t.sh.tall(n, q, 0, 0, h > .015 ? K[i] + w : 0, h); t.cr.tall(n, q, h, 0, K[i] + w, K[i]) }); t.sh.done(); t.cr.done() }
  }

  /* sparks where the graph is drawn */
  const n = low ? 24 : 46, dp = new BufferAttribute(new Float32Array(n * 3).fill(-99), 3), dg = new BufferGeometry().setAttribute('position', dp), dv = Array.from({ length: n }, () => ({ t: 9, x: 0, y: 0, z: 0 })), dust = new Points(dg, new PointsMaterial({ map: dot(), color: '#f3ffb0', size: .2, transparent: true, depthWrite: false, blending: AdditiveBlending, fog: false })); dust.frustumCulled = false; dust.userData.own = true; let di = 0, dl = 0; if (!calm) st.scene.add(dust)

  /* trains, cars and a plane behind the towers */
  things(st).then(th => { if (dead) return; const g = new Group(); st.scene.add(g); drive(g, st, th, [{ k: 'Loco', pts: [[-44, 4.3], [44, 4.3]], z: 1.0, n: 1, v: 4.6, s: 1.25, tail: ['Wagon', 5, 1.52, 'Loco'] }, { k: 'Car', pts: [[-34, 6.1], [34, 6.1]], n: 7, v: 1.7, s: 1.5 }, { k: 'Car', pts: [[34, 6.7], [-34, 6.7]], n: 7, v: 2, s: 1.5 }, { k: 'Plane', pts: [[-40, 30, 13], [40, 24, 17]], n: 1, v: 2.4, s: 1.9 }]) }).catch(() => { /* the street lives without them */ })

  let T0 = 0
  st.upd.push((dt, t) => {
    T0 += dt; if (big && !calm) big.rotation.z -= dt * .12
    if (mixF < 1) { mixF = Math.min(1, mixF + dt * 1.5); line() }
    const px = x; idle += dt
    if (want !== null) { const d = want - x, v = Math.min(Math.abs(d) * 4.5, 7.5) * dt; if (Math.abs(d) < .012) { x = want; if (idle > 7) { want = null; dir = x > 0 ? -1 : 1 } } else x += Math.sign(d) * Math.min(Math.abs(d), Math.max(v, .004)) }
    else if (!calm) { if (rest > 0) rest -= dt; else { x += dir * dt * (T0 < 3 && x < -X + 1 ? 3.1 : 1.12); if (dir > 0 && x > X - .5) { dir = -1; rest = 2.6; iks.once(T0 < 14 ? 'Joy' : 'Hello', T0 < 14 ? 1 : 1) } else if (dir < 0 && x < -X + .5) { dir = 1; rest = 3.2; iks.once(Math.random() < .5 ? 'LookUp' : 'Dance') } } }
    x = Math.min(X, want === null && T0 < 6 ? x : Math.max(-X, x)); const v = dt ? (x - px) / dt : 0, sp = Math.abs(v), go = sp > .06; vs = ease(vs, sp, dt, 9)
    if (x > b) b = Math.min(X, x); ribbon(); towers(dt)
    iks.root.position.set(x, .02, Z); if (go && !iks.busy()) { const run = vs > 2.5; iks.play(run ? 'Run' : 'Walk'); iks.speed(run ? Math.min(1.6, vs / 2.9) : Math.max(.5, vs / 1.02)) } else if (!go) { iks.play('Idle'); if (!iks.busy()) iks.speed(calm ? 0 : 1) }
    const face = go ? (v > 0 ? -.3 : Math.PI + .3) : dir < 0 && rest > 0 ? -1.15 : -.95; let da = face - iks.root.rotation.y; da = Math.atan2(Math.sin(da), Math.cos(da)); iks.root.rotation.y += da * Math.min(1, dt * 8)
    /* the stork keeps the height of the graph and leans along it */
    const q = Math.max(-X, x), val = f(q), ok = isFinite(val), y0 = y; y = ease(y, ok ? val : 7.8, dt, 11); vy = ease(vy, dt ? (y - y0) / dt : 0, dt, 5); const sl = ok ? (f(Math.min(X, q + .06)) - f(Math.max(-X, q - .06))) / .12 : 0; igr.root.position.set(x, Math.max(y, .1) + .2, .34)
    const fb = go ? (v > 0 ? -.28 : Math.PI + .28) : -.4; let db = fb - turn; db = Math.atan2(Math.sin(db), Math.cos(db)); turn += db * Math.min(1, dt * 6); igr.root.rotation.set(0, turn, ease(igr.root.rotation.z, go && isFinite(sl) ? Math.atan(sl * Math.sign(v)) * .5 : 0, dt, 6)); if (!igr.busy()) { igr.play(vy < -.55 || calm ? 'Glide' : 'Fly'); igr.speed(calm ? 0 : Math.max(.8, Math.min(1.9, 1 + vy * .22))) }
    igr.root.scale.setScalar(ease(igr.root.scale.x, ok ? 1 : .001, dt, 6)); thread.mesh.visible = ok && y > 2.1; const top = Math.max(2.1, y); thread.set(k => [x, 2.02 + (top - 2.02) * k, .3 + (Z - .3) * (1 - k)])
    /* dust */
    if (!calm) { dl += dt; if (go && ok && dl > .045) { dl = 0; const p = dv[di = (di + 1) % n]; p.t = 0; p.x = x + (Math.random() - .5) * .5; p.y = val + (Math.random() - .5) * .3; p.z = .3 + Math.random() * .4 } for (let i = 0; i < n; i++) { const p = dv[i]; p.t += dt; if (p.t > 1.5) dp.setY(i, -99); else dp.setXYZ(i, p.x, p.y - p.t * p.t * .55, p.z) } dp.needsUpdate = true }
    /* ticks stand up near Iks */
    for (let i = 0; i < NT; i++) { const k = i - 20, d = Math.abs(k - x), w = Math.exp(-d * d * 1.4), big = k % 5 === 0 ? .62 : .34; ticks.setMatrixAt(i, M4.compose(P3.set(k, .025 + w * .05, .5), Q0, S3.set(1 + w * .8, 1 + w * 3, big * (1 + w * .5)))) } ticks.instanceMatrix.needsUpdate = true
    /* camera: follows a little, rises when the page is scrolled */
    const sc = Math.min(1, Math.max(0, -box.getBoundingClientRect().top / (box.clientHeight || 1))), in_ = calm ? 0 : Math.max(0, 1 - T0 / 1.8), z = in_ * in_ * in_, tl = TILT + sc * .5 + z * .22, dd = D * (1 + z * .3); st.look.set(ease(st.look.x, Math.max(-X, Math.min(X, x)) * (nar ? .06 : .05), dt, 1.6), MID, 0); st.pos.set(st.look.x, MID + Math.sin(tl) * dd, Math.cos(tl) * dd)
    tx.at.set(x, 0, nar ? 4.2 : 4.1); ty.at.set(x, y + (nar ? 1.5 : 1.32), 0); ty.on = ok && x >= -X; tx.on = x >= -X - .4; on(q, val)
  })
  line(); ribbon(); towers(.001); if (!calm) st.pop(); await st.start()

  /* the finger leads Iks; a tap on a hero makes him play */
  const ray = new Raycaster(), m2 = new Vector2(), hit = new Vector3()
  const at = (e: PointerEvent) => { const r = box.getBoundingClientRect(); m2.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(m2, st.cam); const o = ray.ray.origin, d = ray.ray.direction, k = -o.z / d.z; return hit.copy(d).multiplyScalar(k).add(o) }
  let down = false, sx = 0, sy = 0, moved = false
  const lead = (e: PointerEvent) => { want = Math.max(-X, Math.min(X, at(e).x)); idle = 0; rest = 0; T0 = Math.max(T0, 7); st.wake() }
  const dn = (e: PointerEvent) => { down = true; moved = false; sx = e.clientX; sy = e.clientY }, mv = (e: PointerEvent) => { if (down) { if (Math.hypot(e.clientX - sx, e.clientY - sy) > 6) moved = true; if (moved) lead(e) } else if (e.pointerType === 'mouse' && e.target instanceof HTMLCanvasElement) { const p = at(e); box.style.cursor = Math.hypot(p.x - x, p.y - 1) < 1.1 || Math.hypot(p.x - x, p.y - y) < .9 ? 'pointer' : 'ew-resize' } }
  const up = (e: PointerEvent) => { if (down && !moved && box.contains(e.target as Node)) { const p = at(e); if (Math.hypot(p.x - x, p.y - y - .2) < .9) igr.once('Clap'); else if (Math.hypot(p.x - x, p.y - 1) < 1.15) iks.once(['Hello', 'Dance', 'Joy'][Math.floor(Math.random() * 3)]); else lead(e) } down = false }
  box.addEventListener('pointerdown', dn); addEventListener('pointermove', mv, { passive: true }); addEventListener('pointerup', up); box.style.touchAction = 'pan-y'
  return {
    st, night: (k: boolean) => st.setNight(k ? 1 : 0), setF(q: HeroF) { const p = F.f; old = p; F = q; mixF = isFinite(p(-1)) && isFinite(q.f(-1)) && !calm ? 0 : 1; quiet = false; line(); if (!iks.busy()) iks.once('LookUp'); st.wake() }, tag: (a1: string, b1: string) => { tx.set(a1); ty.set(b1) },
    dispose() { dead = true; removeEventListener('pointermove', mv); removeEventListener('pointerup', up); st.dispose() }
  }
}
