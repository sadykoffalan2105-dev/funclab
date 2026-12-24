import { AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, Color, DoubleSide, Fog, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, PlaneGeometry, Points, PointsMaterial, Raycaster, RepeatWrapping, ShaderMaterial, ShadowMaterial, SphereGeometry, Sprite, SpriteMaterial, Vector2, Vector3 } from 'three'
import { Line3, Stage, dress, ease, gltf, hero, still, weak, type Uni } from './stage'
import { birds, dot } from './life'

export type HeroF = { f: (x: number) => number; tex: string; city: string }
const BG = 0x0436a7, FOV = 32, TILT = 12.5 * Math.PI / 180, MID = 2.95

/** squared paper without end: the lines glow around Iks and run away from him in waves */
const floor = () => new ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uX: { value: 0 }, uIn: { value: 0 }, uT: { value: 0 } },
  vertexShader: 'varying vec3 vP; void main() { vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: `varying vec3 vP; uniform float uX, uIn, uT;
float grid(vec2 p) { vec2 f = fwidth(p), g = abs(fract(p - .5) - .5) / f; return (1. - min(min(g.x, g.y), 1.)) * (1. - smoothstep(.22, .75, max(f.x, f.y))); }
void main() { vec2 c = vP.xz * vec2(.55, 1.) + vec2(0., 7.); float r = length(c), far = 1. - smoothstep(16., 40., r), k = 1. - smoothstep(uIn * 46. - 5., uIn * 46., r);
float d = length(vP.xz - vec2(uX, -.6)), w = exp(-d * d * .13), t = fract(uT * .3), e = d - t * 9., wave = exp(-e * e * 2.2) * (1. - t);
float a = grid(vP.xz) * (.3 + .5 * w + .45 * wave) + grid(vP.xz * .2) * .3 + w * .07 + wave * .035; gl_FragColor = vec4(mix(vec3(.5, .66, 1.), vec3(1.), min(1., w + wave)), a * far * k); }` })

/** a big rosette of suzani embroidery turns behind the city */
function rosette() {
  const c = document.createElement('canvas'), S = 1024; c.width = c.height = S; const x = c.getContext('2d')!; x.translate(S / 2, S / 2)
  const ring = (n: number, r: number, w: number, h: number, a: number, half = 0) => { x.fillStyle = `rgba(190,212,255,${a})`; for (let i = 0; i < n; i++) { x.save(); x.rotate((i + half) / n * Math.PI * 2); x.beginPath(); x.moveTo(0, -r); x.bezierCurveTo(w, -r - h * .3, w * .8, -r - h * .75, 0, -r - h); x.bezierCurveTo(-w * .8, -r - h * .75, -w, -r - h * .3, 0, -r); x.fill(); x.restore() } }
  const circ = (r: number, l: number, a: number) => { x.beginPath(); x.arc(0, 0, r, 0, 7); x.lineWidth = l; x.strokeStyle = `rgba(190,212,255,${a})`; x.stroke() }
  const dots = (n: number, r: number, q: number, a: number, half = 0) => { x.fillStyle = `rgba(190,212,255,${a})`; for (let i = 0; i < n; i++) { const t = (i + half) / n * Math.PI * 2; x.beginPath(); x.arc(Math.sin(t) * r, -Math.cos(t) * r, q, 0, 7); x.fill() } }
  circ(500, 5, .3); ring(48, 446, 15, 40, .24); circ(434, 3, .3); ring(16, 288, 52, 134, .17); ring(16, 318, 24, 84, .2); dots(16, 402, 11, .28, .5); circ(270, 4, .3); dots(32, 252, 6, .3); ring(12, 92, 44, 142, .19); ring(12, 128, 18, 78, .22, .5); circ(82, 6, .3); ring(8, 12, 22, 58, .26)
  return new CanvasTexture(c)
}

/** a ribbon of khan-atlas: its middle line is exactly the graph, only the edges move in the wind */
class Silk {
  mesh: Mesh; private pos: BufferAttribute; private uv: BufferAttribute
  constructor(private n: number, map?: import('three').Texture) {
    const K = 5, g = new BufferGeometry(), ix: number[] = []; this.pos = new BufferAttribute(new Float32Array(n * K * 3), 3); this.uv = new BufferAttribute(new Float32Array(n * K * 2), 2); g.setAttribute('position', this.pos); g.setAttribute('uv', this.uv)
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < K - 1; j++) { const a = i * K + j; ix.push(a, a + K, a + 1, a + 1, a + K, a + K + 1) } g.setIndex(ix); if (map) { map.wrapS = map.wrapT = RepeatWrapping; map.needsUpdate = true }
    this.mesh = new Mesh(g, new MeshStandardMaterial({ map: map ?? null, color: map ? '#ffffff' : '#e02745', roughness: .46, side: DoubleSide, emissive: new Color('#e02745'), emissiveIntensity: .07 })); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.mesh.userData.own = true
  }
  set(s: number, e: number, f: (x: number) => number, T: number) {
    const n = this.n, X: number[] = [], Y: number[] = [], len: number[] = [0]; for (let i = 0; i < n; i++) { X.push(s + (e - s) * i / (n - 1)); Y.push(f(X[i])); if (i) len.push(len[i - 1] + Math.hypot(X[i] - X[i - 1], Y[i] - Y[i - 1])) }
    const wide = Math.min(1, (e - s) / 1.2)
    for (let i = 0; i < n; i++) {
      let nx = 0, ny = 0; for (let k = -4; k <= 4; k++) { const a = Math.max(0, Math.min(n - 2, i + k)), dx = X[a + 1] - X[a], dy = Y[a + 1] - Y[a], l = Math.hypot(dx, dy) || 1; nx -= dy / l; ny += dx / l } const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l
      const q = len[i], end = Math.min(1, Math.min(q, len[n - 1] - q) / .5 + .35), w = .4 * wide * end
      for (let j = 0; j < 5; j++) { const v = (j - 2) / 2, up = v * w * .74, z = -v * w * .7, fl = (Math.sin(q * 1.9 - T * 2.1 + v) * .05 + Math.sin(q * 4.3 - T * 3.3) * .022) * v * v, o = i * 5 + j; this.pos.setXYZ(o, X[i] + nx * (up + fl), Y[i] + ny * (up + fl), z + fl * 1.2 + v * v * .05); this.uv.setXY(o, .5 + v * .42, q * .36) }
    }
    this.pos.needsUpdate = this.uv.needsUpdate = true; this.mesh.geometry.computeVertexNormals()
  }
}

/** a number under the axis */
const label = (s: string) => { const c = document.createElement('canvas'); c.width = 96; c.height = 64; const x = c.getContext('2d')!; x.font = '600 44px "Onest Variable", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#d5e2ff'; x.fillText(s, 48, 34); const m = new Sprite(new SpriteMaterial({ map: new CanvasTexture(c), transparent: true, depthWrite: false, fog: false, opacity: .9 })); m.scale.set(.78, .52, 1); return m }

interface City { g: Group; U: Uni; age: number; gone: boolean; cast: boolean; turn: ((dt: number) => void) | null }
/** Main scene: Iks walks along the x axis, Igrek flies at the height f(x) and unrolls a ribbon, the city of this function stands behind them. free() tells which part of the picture is not covered with text. */
export async function mountHero(box: HTMLElement, on: (x: number, y: number) => void, free: () => { t: number; b: number }) {
  const nar = box.clientWidth < 700, calm = still(), low = weak(), X = nar ? 5 : 6, st = new Stage(box, { pos: [0, 8, 23], look: [0, MID, 0], fov: FOV, shadow: 13 }); st.sway = .035; const fog = st.scene.fog = new Fog(BG, 30, 75)
  st.sun.position.set(-7, 15, 6); st.sun.target.position.set(0, 0, -4); let D = 23, dead = false
  st.onSize = (w, h) => { const { t, b } = free(), s = Math.max(24, Math.min(w / (2 * X + 1), (b - t) / 8.1, 76)); D = h / s / 2 / Math.tan(FOV * Math.PI / 360); const c = b - (1.35 + MID) * s; st.cam.setViewOffset(w, h, 0, h / 2 - c, w, h); fog.near = D + 7; fog.far = D + 52 }; st.size()

  /* ground, axis, sky */
  const fm = floor(), fl = new Mesh(new PlaneGeometry(170, 100), fm); fl.rotation.x = -Math.PI / 2; fl.position.set(0, -.02, -12); fl.renderOrder = -2; fl.userData.own = true; st.scene.add(fl); fm.uniforms.uT = st.U.uT; fm.uniforms.uIn.value = calm ? 1 : 0
  const sh = new Mesh(new PlaneGeometry(60, 60), new ShadowMaterial({ color: 0x011a5c, opacity: .42, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.receiveShadow = true; sh.position.set(0, -.015, -6); sh.renderOrder = -1; sh.userData.own = true; st.scene.add(sh)
  const wm = new MeshStandardMaterial({ color: '#ffffff', roughness: .45, emissive: new Color('#9db9ff'), emissiveIntensity: .35 }), bar = new Mesh(new BoxGeometry(80, .045, .08), wm), N = 41, ticks = new InstancedMesh(new BoxGeometry(.05, .05, 1), wm, N), M4 = new Matrix4(), S3 = new Vector3(), P3 = new Vector3(), Q0 = new Object3D().quaternion; bar.userData.own = ticks.userData.own = true; bar.receiveShadow = true; ticks.frustumCulled = false; st.scene.add(bar, ticks)
  document.fonts?.load('600 44px "Onest Variable"').catch(() => { /* another font will do */ }).then(() => { for (let i = -X; i <= X; i += nar ? 1 : 1) { if (nar && i % 5) continue; const l = label(String(i).replace('-', '−')); if (nar) l.scale.multiplyScalar(1.5); l.position.set(i, nar ? -.62 : -.4, .5); st.scene.add(l) } st.wake() })
  const sun = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ map: rosette(), transparent: true, depthWrite: false, fog: false })); sun.position.set(0, 3.4, -34); sun.scale.setScalar(nar ? 21 : 25); (sun.material as MeshBasicMaterial).opacity = .62; sun.renderOrder = -3; sun.userData.own = true; st.scene.add(sun)
  const cm = new MeshStandardMaterial({ color: '#5a88f5', roughness: 1, fog: false, transparent: true, opacity: .85 }), cg = new SphereGeometry(1, 18, 12), clouds: [Group, number][] = []
  for (const [x, y, z, s, v] of nar ? [[-9, 5.4, -22, 1, .1], [8, 7, -24, .9, .08]] : [[-27, 4.6, -30, 1.7, .05], [-12.5, 5.2, -40, .9, .04], [13, 5, -40, 1, .04], [27, 4.8, -30, 1.8, .05]]) {
    const L = [[0, 0, 0, 1], [1.05, -.12, .1, .78], [-1.05, -.16, .1, .74], [.45, .42, -.1, .72], [-.5, .34, 0, .66], [1.85, -.3, 0, .48], [-1.8, -.32, 0, .46]], im = new InstancedMesh(cg, cm, L.length), g = new Group(); L.forEach(([a, b, c, r], i) => im.setMatrixAt(i, M4.compose(P3.set(a, b, c), Q0, S3.set(r, r * .74, r * .8)))); im.userData.own = true; g.add(im); g.position.set(x, y, z); g.scale.setScalar(s); st.scene.add(g); clouds.push([g, v])
  }
  if (!nar) { const sky = new Group(); sky.position.set(8.2, 1.7, -13); st.scene.add(sky); birds(sky, st, 7, 3.4, 3.6, '#dbe6ff') }

  /* heroes, ribbon, threads */
  const [iks, igr] = await Promise.all([hero('iks', st, nar ? .92 : .86), hero('igrek', st, nar ? .92 : .86)]); st.scene.add(iks.root, igr.root); igr.play('Fly'); iks.play('Walk'); if (calm) { iks.play('Idle'); igr.play('Glide') }
  const silk = new Silk(170, iks.map), core = new Line3(170, .042, '#ffffff', 6, .7), ghost = new Line3(130, .02, '#ffffff', 5, .4), thread = new Line3(2, .014, '#ffc24a', 5, .9), gm = ghost.mesh.material as MeshStandardMaterial; gm.transparent = gm.forceSinglePass = true; gm.opacity = .42; for (const l of [core, ghost, thread]) l.mesh.castShadow = false; st.scene.add(silk.mesh, core.mesh, ghost.mesh, thread.mesh)
  const tx = st.tag('x'), ty = st.tag('y')
  let F: HeroF = { f: Math.abs, tex: '', city: '' }, old = F.f, mixF = 1, x = calm ? X - 2 : -X - 3, dir = 1, want: number | null = null, y = 6, idle = 0, a = calm ? -X + .5 : -X + .5, b = calm ? X - .5 : a, rest = 0, vy = 0, turn = 0, vs = 0
  const f = (q: number) => { const p = old(q), n = F.f(q); if (mixF >= 1) return n; const k = mixF * mixF * (3 - 2 * mixF); return isFinite(p) && isFinite(n) ? p + (n - p) * k : n }, lo = () => isFinite(f(-X)) ? -X : 0
  const line = () => { const s = lo(); ghost.set(t => { const q = s + (X - s) * t; return [q, f(q), 0] }) }
  const ribbon = (T: number) => { const s = Math.max(lo(), a), e = Math.max(s + .001, b), show = e - s > .06; silk.mesh.visible = core.mesh.visible = show; if (!show) return; silk.set(s, e, f, calm ? 0 : T); core.set(t => { const q = s + (e - s) * t; return [q, f(q), .1] }) }

  /* golden dust where the ribbon is drawn */
  const n = low ? 24 : 46, dp = new BufferAttribute(new Float32Array(n * 3).fill(-99), 3), dg = new BufferGeometry().setAttribute('position', dp), dv = Array.from({ length: n }, () => ({ t: 9, x: 0, y: 0, z: 0 })), dust = new Points(dg, new PointsMaterial({ map: dot(), color: '#ffd98a', size: .17, transparent: true, depthWrite: false, blending: AdditiveBlending, fog: false })); dust.frustumCulled = false; dust.userData.own = true; let di = 0, dl = 0; if (!calm) st.scene.add(dust)

  /* the city of the function: the old plate spins away, the new one spins in and the houses grow out of it */
  const here: City[] = []; let cur = ''
  const turner = (m: Object3D) => { const o = (q: string) => m.getObjectByName(q), W: [Object3D | undefined, number][] = [[o('GearA'), .3], [o('GearB'), -.44], [o('WheelA'), -.5], [o('WheelB'), -.32], [o('WheelC'), -.6]]; return W.some(q => q[0]) ? (dt: number) => { for (const [q, v] of W) if (q) q.rotation.z += v * dt } : null }
  const plate = async (id: string, at: [number, number, number], s: number, face = 0, cast = true) => {
    const src = (await gltf('city_' + id)).scene; if (dead) return null; const m = src.clone(true), U: Uni = { ...st.U, uPop: { value: calm ? 99 : 0 } }, g = new Group(), c: City = { g, U, age: calm ? 9 : 0, gone: false, turn: turner(m), cast: cast && !calm }
    dress(m, U, { cast: cast && calm }); m.traverse(o => { if (o.name === 'TowerBody') o.scale.y = 3.1; if (o.name === 'TowerTop') o.position.y = 3.4 }); m.scale.setScalar(s); m.rotation.y = face; g.add(m); g.position.set(...at); g.scale.setScalar(calm ? 1 : .001); await st.warm(g); if (dead) return null; st.scene.add(g); st.wake(); await st.touch(g); return dead ? null : c
  }
  const show = async (id: string) => { if (id === cur) return; cur = id; here.forEach(c => { c.gone = true }); const c = await plate(id, [0, 0, nar ? -8 : -10.4], nar ? 1.06 : 1.2).catch(() => null); if (!c) return; if (cur !== id || dead) { st.scene.remove(c.g); return } here.push(c) }
  const sides: City[] = []; if (!nar && !low && !(navigator as { connection?: { saveData?: boolean } }).connection?.saveData) setTimeout(async () => { for (const [id, p, s, r] of [['toshkent', [-15, 0, -18.5], 1.26, .5], ['urganch', [15, 0, -18.5], 1.34, -.5]] as [string, [number, number, number], number, number][]) { const c = await plate(id, p, s, r, false).catch(() => null); if (c) sides.push(c) } }, calm ? 0 : 1500)
  const live = (L: City[], dt: number) => {
    for (let i = L.length - 1; i >= 0; i--) {
      const c = L[i]; c.turn?.(calm ? 0 : dt); if (!c.gone && c.age > 7) continue
      if (c.gone) { c.age = Math.min(c.age, .5) - dt; const k = Math.max(0, c.age / .5); c.g.scale.setScalar(Math.max(.001, k * k)); c.g.rotation.y += dt * 7; if (k <= 0) { st.scene.remove(c.g); L.splice(i, 1) } continue }
      c.age += dt; if (c.cast && c.age > 3.4) { c.cast = false; c.g.traverse(o => { const m = o as Mesh; if (m.isMesh && !/^(water|glow)/.test((m.material as MeshStandardMaterial).name)) m.castShadow = true }) } const u = Math.min(1, c.age / .75) - 1; c.g.scale.setScalar(Math.max(.001, 1 + 2.1 * u * u * u + 1.1 * u * u)); c.g.rotation.y = -3.4 * u * u * (u < 0 ? 1 : 0); if (c.U.uPop.value < 90) c.U.uPop.value = c.age > 6.8 ? 99 : Math.max(0, c.age - .35)
    }
  }

  let T0 = 0
  st.upd.push((dt, t) => {
    T0 += dt; if (fm.uniforms.uIn.value < 1) fm.uniforms.uIn.value = Math.min(1, fm.uniforms.uIn.value + dt * .8); live(here, dt); live(sides, dt); if (!calm) { sun.rotation.z = t * .02; for (const [g, v] of clouds) { g.position.x += v * dt; if (g.position.x > 34) g.position.x = -34 } }
    if (mixF < 1) { mixF = Math.min(1, mixF + dt * 1.5); line() }
    const px = x; idle += dt
    if (want !== null) { const d = want - x, v = Math.min(Math.abs(d) * 4.5, 7.5) * dt; if (Math.abs(d) < .012) { x = want; if (idle > 7) { want = null; dir = x > 0 ? -1 : 1 } } else x += Math.sign(d) * Math.min(Math.abs(d), Math.max(v, .004)) }
    else if (!calm) { if (rest > 0) rest -= dt; else { x += dir * dt * (T0 < 3 && x < -X + 1 ? 3.1 : 1.12); if (dir > 0 && x > X - .5) { dir = -1; rest = 2.6; iks.once(T0 < 14 ? 'Joy' : 'Hello', T0 < 14 ? 1 : 1) } else if (dir < 0 && x < -X + .5) { dir = 1; rest = 3.2; iks.once(Math.random() < .5 ? 'LookUp' : 'Dance') } } }
    x = Math.min(X, want === null && T0 < 6 ? x : Math.max(-X, x)); const v = dt ? (x - px) / dt : 0, sp = Math.abs(v), go = sp > .06; vs = ease(vs, sp, dt, 9)
    if (x > b) b = Math.min(X, x); if (x < a && x >= -X) a = x; ribbon(t)
    iks.root.position.set(x, .02, -.95); if (go && !iks.busy()) { const run = vs > 2.5; iks.play(run ? 'Run' : 'Walk'); iks.speed(run ? Math.min(1.6, vs / 2.9) : Math.max(.5, vs / 1.02)) } else if (!go) { iks.play('Idle'); if (!iks.busy()) iks.speed(calm ? 0 : 1) }
    const face = go ? (v > 0 ? -.3 : Math.PI + .3) : dir < 0 && rest > 0 ? -1.15 : -.95; let da = face - iks.root.rotation.y; da = Math.atan2(Math.sin(da), Math.cos(da)); iks.root.rotation.y += da * Math.min(1, dt * 8)
    /* the stork keeps the height of the graph and leans along it */
    const q = Math.max(-X, x), val = f(q), ok = isFinite(val), y0 = y; y = ease(y, ok ? val : 7.8, dt, 11); vy = ease(vy, dt ? (y - y0) / dt : 0, dt, 5); const sl = ok ? (f(Math.min(X, q + .06)) - f(Math.max(-X, q - .06))) / .12 : 0; igr.root.position.set(x, Math.max(y, .1) + .16, 0)
    const fb = go ? (v > 0 ? -.28 : Math.PI + .28) : -.4; let db = fb - turn; db = Math.atan2(Math.sin(db), Math.cos(db)); turn += db * Math.min(1, dt * 6); igr.root.rotation.set(0, turn, ease(igr.root.rotation.z, go && isFinite(sl) ? Math.atan(sl * Math.sign(v)) * .5 : 0, dt, 6)); if (!igr.busy()) { igr.play(vy < -.55 || calm ? 'Glide' : 'Fly'); igr.speed(calm ? 0 : Math.max(.8, Math.min(1.9, 1 + vy * .22))) }
    igr.root.scale.setScalar(ease(igr.root.scale.x, ok ? 1 : .001, dt, 6)); thread.mesh.visible = ok && y > 2.1; const top = Math.max(2.1, y); thread.set(k => [x, 2.02 + (top - 2.02) * k, -.8 * (1 - k)])
    /* dust */
    if (!calm) { dl += dt; if (go && ok && dl > .045) { dl = 0; const p = dv[di = (di + 1) % n]; p.t = 0; p.x = x + (Math.random() - .5) * .5; p.y = val + (Math.random() - .5) * .3; p.z = Math.random() * .5 } for (let i = 0; i < n; i++) { const p = dv[i]; p.t += dt; if (p.t > 1.5) dp.setY(i, -99); else dp.setXYZ(i, p.x, p.y - p.t * p.t * .55, p.z) } dp.needsUpdate = true }
    /* ticks stand up near Iks */
    for (let i = 0; i < N; i++) { const k = i - 20, d = Math.abs(k - x), w = Math.exp(-d * d * 1.4), big = k % 5 === 0 ? .62 : .34; ticks.setMatrixAt(i, M4.compose(P3.set(k, .02 + w * .05, 0), Q0, S3.set(1 + w * .8, 1 + w * 3, big * (1 + w * .5)))) } ticks.instanceMatrix.needsUpdate = true
    /* camera: follows a little, rises when the page is scrolled */
    const sc = Math.min(1, Math.max(0, -box.getBoundingClientRect().top / (box.clientHeight || 1))), in_ = calm ? 0 : Math.max(0, 1 - T0 / 1.8), z = in_ * in_ * in_, tl = TILT + sc * .5 + z * .22, dd = D * (1 + z * .3); st.look.set(ease(st.look.x, Math.max(-X, Math.min(X, x)) * (nar ? .06 : .05), dt, 1.6), MID, 0); st.pos.set(st.look.x, MID + Math.sin(tl) * dd, Math.cos(tl) * dd)
    tx.at.set(x, nar ? -.75 : -.62, 1.5); ty.at.set(x, y + (nar ? 1.5 : 1.32), 0); ty.on = ok && x >= -X; tx.on = x >= -X - .4; fm.uniforms.uX.value = x; on(q, val)
  })
  line(); silk.set(-X, X, f, 0); core.set(t => [t, f(t), 0]); await st.start()

  /* the finger leads Iks; a tap on a hero makes him play */
  const ray = new Raycaster(), m2 = new Vector2(), hit = new Vector3()
  const at = (e: PointerEvent) => { const r = box.getBoundingClientRect(); m2.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(m2, st.cam); const o = ray.ray.origin, d = ray.ray.direction, k = -o.z / d.z; return hit.copy(d).multiplyScalar(k).add(o) }
  let down = false, sx = 0, sy = 0, moved = false
  const lead = (e: PointerEvent) => { want = Math.max(-X, Math.min(X, at(e).x)); idle = 0; rest = 0; T0 = Math.max(T0, 7); st.wake() }
  const dn = (e: PointerEvent) => { down = true; moved = false; sx = e.clientX; sy = e.clientY }, mv = (e: PointerEvent) => { if (down) { if (Math.hypot(e.clientX - sx, e.clientY - sy) > 6) moved = true; if (moved) lead(e) } else if (e.pointerType === 'mouse' && e.target instanceof HTMLCanvasElement) { const p = at(e); box.style.cursor = Math.hypot(p.x - x, p.y - 1) < 1.1 || Math.hypot(p.x - x, p.y - y) < .9 ? 'pointer' : 'ew-resize' } }
  const up = (e: PointerEvent) => { if (down && !moved && box.contains(e.target as Node)) { const p = at(e); if (Math.hypot(p.x - x, p.y - y - .2) < .9) igr.once('Clap'); else if (Math.hypot(p.x - x, p.y - 1) < 1.15) iks.once(['Hello', 'Dance', 'Joy'][Math.floor(Math.random() * 3)]); else lead(e) } down = false }
  box.addEventListener('pointerdown', dn); addEventListener('pointermove', mv, { passive: true }); addEventListener('pointerup', up); box.style.touchAction = 'pan-y'
  return {
    st, setF(q: HeroF) { const p = F.f; old = p; F = q; mixF = isFinite(p(-1)) && isFinite(q.f(-1)) && !calm ? 0 : 1; line(); show(q.city); if (!iks.busy()) iks.once('LookUp'); st.wake() }, tag: (a1: string, b1: string) => { tx.set(a1); ty.set(b1) },
    dispose() { dead = true; removeEventListener('pointermove', mv); removeEventListener('pointerup', up); st.dispose() }
  }
}
