import { BoxGeometry, CanvasTexture, CylinderGeometry, Group, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, PlaneGeometry, Quaternion, RepeatWrapping, SRGBColorSpace, ShadowMaterial, Vector3, type BufferGeometry, type Object3D } from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { Stage, dress, gltf, shade, still } from './stage'

/** Doubling: two strips of light, a square dance floor, a cube of cubes and 12 slices of pizza for x friends. What there was is blue, what was added is yellow.
 *  One renderer draws the four small pictures in turn and only while something moves. The stands: blender/nx_lab.py */
export interface FourApi { set(x: number, k: number, on: boolean): void; dispose(): void }
const OLD = '#3f7bff', NEW = '#ffc42e', END = 1.75, KIN = ['bola', 'qiz', 'talaba', 'qiz2', 'gitarachi', 'opa'], TALL = [2.3, 2.3, 2.4, 2.3, 2.4, 2.35]
/** the views: look at, turn, height angle, width and height that have to fit */
const VIEW = [{ y: .1, z: .1, az: 0, el: .74, w: 7.7, h: 5 }, { y: -.45, z: 0, az: .5, el: .78, w: 9.5, h: 8.3 }, { y: 2.3, z: 0, az: .64, el: .42, w: 9.8, h: 10.9 }, { y: .6, z: .1, az: 0, el: .64, w: 7.9, h: 5.5 }]
const sm = (x: number) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t) }, land = (q: number) => q < .72 ? 1 - (q / .72) ** 2 : .07 * Math.sin((q - .72) / .28 * Math.PI)

const pic = (w: number, h: number, f: (x: CanvasRenderingContext2D) => void) => { const k = document.createElement('canvas'); k.width = w; k.height = h; f(k.getContext('2d')!); const t = new CanvasTexture(k); t.colorSpace = SRGBColorSpace; t.anisotropy = 8; return t }
/** a tile of light: a dark rim and a bright square, brighter in the middle */
const glowTile = (c: string, hot: string) => pic(256, 256, x => { x.fillStyle = '#0c1746'; x.fillRect(0, 0, 256, 256); const g = x.createRadialGradient(128, 128, 8, 128, 128, 168); g.addColorStop(0, hot); g.addColorStop(.5, c); g.addColorStop(1, c); x.fillStyle = g; x.beginPath(); x.roundRect(15, 15, 226, 226, 26); x.fill(); x.strokeStyle = '#ffffff70'; x.lineWidth = 5; x.beginPath(); x.roundRect(30, 30, 196, 196, 18); x.stroke() })
/** a side of a cube: smooth plastic with a light rim */
const side = (c: string, rim: string) => pic(256, 256, x => { x.fillStyle = rim; x.fillRect(0, 0, 256, 256); x.fillStyle = c; x.beginPath(); x.roundRect(13, 13, 230, 230, 22); x.fill(); x.fillStyle = '#ffffff26'; x.beginPath(); x.roundRect(30, 30, 196, 86, 16); x.fill() })
/** a strip of diodes, one tile is as long as the strip is wide */
const diodes = (c: string, hot: string) => { const t = pic(128, 128, x => { x.fillStyle = '#0c1746'; x.fillRect(0, 0, 128, 128); x.fillStyle = c; x.fillRect(0, 10, 128, 7); x.fillRect(0, 111, 128, 7); x.shadowColor = c; x.shadowBlur = 16; for (const a of [32, 96]) { x.fillStyle = c; x.beginPath(); x.roundRect(a - 23, 34, 46, 60, 14); x.fill(); x.fillStyle = hot; x.beginPath(); x.roundRect(a - 12, 47, 24, 34, 9); x.fill() } }); t.wrapS = RepeatWrapping; return t }

export async function mountFour(box: HTMLElement): Promise<FourApi> {
  const cells = [...box.parentElement!.querySelectorAll<HTMLElement>('.sc3-c')], st = new Stage(box, { pos: [0, 5, 12], look: [0, 0, 0], fov: 22, shadow: 6.2 }), calm = still(), own: { dispose(): void }[] = [], keep = <T extends { dispose(): void }>(x: T) => { own.push(x); return x }
  const [g, folk] = await Promise.all([gltf('four'), gltf('folk')]), src = g.scene.clone(true); dress(src, st.U); const part = (n: string) => { const o = src.getObjectByName(n) as Object3D, p = o.clone(true); p.position.set(0, 0, 0); return p }
  const S = VIEW.map(() => { const q = new Group(); st.scene.add(q); return q }); S[0].add(part('Board')); S[1].add(part('Base')); S[2].add(part('Base')); S[3].add(part('Cloth'))
  const floor = new Mesh(keep(new PlaneGeometry(24, 24)), keep(new ShadowMaterial({ color: '#050c33', opacity: .34 }))); floor.rotation.x = -Math.PI / 2; floor.position.y = -.84; floor.receiveShadow = true; st.scene.add(floor); st.sun.position.set(-4, 13, 5.5)
  const paint = (map: CanvasTexture, roughness = .5, lit = 0) => keep(new MeshStandardMaterial({ map: keep(map), roughness, ...(lit ? { emissive: '#ffffff', emissiveMap: map, emissiveIntensity: lit } : {}) })), many = (geo: BufferGeometry, m: MeshStandardMaterial, n: number, to: Group) => { const o = new InstancedMesh(geo, m, n); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; own.push(o); to.add(o); return o }
  // two ribbons on a board, a reel at the end of each
  const strip = keep(new PlaneGeometry(1, 1.12).translate(.5, 0, 0).rotateX(-Math.PI / 2)), tube = keep(new CylinderGeometry(1, 1, 1.14, 24).rotateX(Math.PI / 2)), dark = keep(new MeshStandardMaterial({ color: '#0f1b46', roughness: .7 })), tick = keep(new BoxGeometry(.035, .012, 3.8))
  const ribs = [-.95, .95].map(z => { const [a, b, c] = [OLD, NEW, NEW].map(q => diodes(q, q === OLD ? '#d9e8ff' : '#fff6d0')); c.repeat.set(3, 1); const [o, n, r] = [new Mesh(strip, paint(a, .4, .85)), new Mesh(strip, paint(b, .4, .85)), new Mesh(tube, paint(c, .4, .6))], reel = part('Reel'); reel.scale.setScalar(.78); o.position.set(-3, .022, z); n.position.set(-3, .018, z); r.position.z = reel.position.z = z; o.receiveShadow = n.receiveShadow = r.castShadow = true; S[0].add(o, n, r, reel); return { o, n, r, reel, a, b } })
  const ticks = Array.from({ length: 7 }, () => { const m = new Mesh(tick, dark); m.position.y = .006; S[0].add(m); return m })
  // tiles of the floor, cubes of the cube
  const mA = paint(glowTile(OLD, '#bcd6ff'), .35, .55), mB = paint(glowTile(NEW, '#fff0b8'), .35, .55), mC = paint(side('#2f66f2', '#9fc0ff'), .28, .12), mD = paint(side('#ffbf24', '#fff0bf'), .28, .12), tile = keep(new RoundedBoxGeometry(1, 1, 1, 1, .04)), crate = keep(new RoundedBoxGeometry(1, 1, 1, 1, .055)), tO = many(tile, mA, 9, S[1]), tN = many(tile, mB, 36, S[1]), cO = many(crate, mC, 27, S[2]), cN = many(crate, mD, 216, S[2])
  // friends, their boards and the slices: six slices are one pizza, so everybody sees the share
  const one = part('Slice'), slices = Array.from({ length: 12 }, () => { const o = one.clone(true); S[3].add(o); return o }), guests = KIN.map(k => { const o = new Group(), b = folk.scene.getObjectByName(k)!.clone(true); b.position.set(0, 0, 0); b.rotation.set(0, 0, 0); o.add(shade(b)); S[3].add(o); return o })
  const mat = keep(new RoundedBoxGeometry(1, .05, 1, 1, .02)), mats = KIN.map((_, i) => { const o = new Mesh(mat, keep(new MeshStandardMaterial({ color: i ? '#ffffff' : OLD, roughness: .5 }))); o.receiveShadow = true; S[3].add(o); return o })
  const seat = (n: number, i: number) => (i - (n - 1) / 2) * Math.min(2.5, 6.6 / n), size = (n: number) => n === 1 ? .98 : n < 4 ? 1 : n === 4 ? .78 : .6, T60 = Math.PI / 3
  /** the place of a slice: the middle of the pizza and the turn */
  const lay = (n: number, b: number, o: Vector3) => { const m = 12 / n, i = Math.floor(b / m), j = b % m, r = Math.min(size(x), size(X)); o.set(seat(n, i) + (m === 12 ? (j < 6 ? -1 : 1) * (r + .06) : 0), .05, m > 5 ? 1.02 : m === 4 ? .82 : .52); return (j % 6 - (Math.min(m, 6) - 1) / 2) * T60 }

  let x = 1, X = 2, on = false, T = 0; const M = new Matrix4(), P = new Vector3(), P2 = new Vector3(), Q = new Quaternion(), Z = new Vector3(), E = new Vector3(1, 0, 0), dirty = [0, 0, 0, 0], turn = [0, 0, 0, 0], want = [0, 0, 0, 0]
  const put = (o: InstancedMesh, i: number) => o.setMatrixAt(i, M.compose(P, Q, Z))
  function pose() {
    const u = 6 / X, e = sm(T / 1.15), L = u * (x + (X - x) * e), R = .1 + .3 * Math.sqrt(Math.max(0, 1 - L / 6.6))
    for (const r of ribs) { r.o.scale.x = u * x; r.a.repeat.x = u * x / 1.12; r.n.scale.x = L; r.b.repeat.x = L / 1.12; r.n.visible = L > u * x + .01; r.r.scale.set(R, R, 1); r.r.position.x = r.reel.position.x = L - 3; r.r.position.y = r.reel.position.y = .5; r.r.rotation.z = r.reel.rotation.z = -L / .5 }
    ticks.forEach((m, i) => { m.visible = i <= X; m.position.x = i * u - 3 })
    let a = 0, b = 0; Q.identity(); const N2 = 2 * X - 1 - x
    for (let i = 0; i < X; i++) for (let j = 0; j < X; j++) { P.set(3 - (i + .5) * u, .09, 3 - (j + .5) * u); if (i < x && j < x) { Z.set(u, .18, u); put(tO, a++); continue } const q = Math.max(0, Math.min(1, (T - (Math.max(i, j) - x + (i + j) * .15) / N2 * 1.1) / .5)); P.y += land(q) * 2.6; Q.setFromAxisAngle(E, (1 - q) * -1.1); Z.set(u, .18, u).multiplyScalar(q ? .35 + .65 * sm(q * 2.4) : 0); put(tN, b++); Q.identity() }
    tO.count = a; tN.count = b; a = b = 0; const n = X ** 3 - x ** 3
    for (let l = 0; l < X; l++) for (let i = 0; i < X; i++) for (let j = 0; j < X; j++) { P.set(3 - (i + .5) * u, (l + .5) * u, 3 - (j + .5) * u); Z.setScalar(u * .985); if (i < x && j < x && l < x) { put(cO, a++); continue } const q = Math.max(0, Math.min(1, (T - b / n * 1.25) / .42)); P.y += land(q) * (2.4 + u); Z.multiplyScalar(q ? sm(q * 3) : 0); put(cN, b++) }
    cO.count = a; cN.count = b; for (const o of [tO, tN, cO, cN]) o.instanceMatrix.needsUpdate = true
    const Rz = Math.min(size(x), size(X)); slices.forEach((o, i) => { const q = sm((T - .1 - i * .055) / .75), r0 = lay(x, i, P), r1 = lay(X, i, P2), d = P.distanceTo(P2); o.position.lerpVectors(P, P2, q); o.position.y += Math.min(1.5, .35 * d + .5) * 4 * q * (1 - q) * (d > .02 ? 1 : 0); o.rotation.set(d > .02 ? Math.sin(q * Math.PI * 2) * .3 : 0, r0 + (r1 - r0) * q, 0, 'YXZ'); o.scale.setScalar(Rz) })
    guests.forEach((o, i) => { const q = i < x ? 1 : i < X ? sm((T - .05 - (i - x) * .1) / .4) : 0, s = sm(T / .8), k = i < x ? 1 : q * (1 + .25 * Math.sin(q * Math.PI)); o.visible = mats[i].visible = k > .01; const at = i < x ? seat(x, i) + (seat(X, i) - seat(x, i)) * s : seat(X, i), w = (n: number) => n === 1 ? 4 * Rz + .3 : Math.min(2 * Rz + .14, 6.6 / n - .07); o.position.set(at, .02, -.62); o.scale.setScalar(Math.max(.001, k * TALL[i])); mats[i].position.set(at, .03, 1.02); mats[i].scale.set((i < x ? w(x) + (w(X) - w(x)) * s : w(X)) * Math.max(.001, k), 1, 2 * Rz + .14) })
  }
  const pens = cells.map(c => { const cv = document.createElement('canvas'); c.append(cv); return cv.getContext('2d')! }), plain = st.frame.bind(st); let ready = false
  st.size = () => {
    const w = cells[0].clientWidth, h = cells[0].clientHeight; if (!w || !h) return; st.ren.setSize(w, h, false); st.cam.aspect = w / h; st.cam.updateProjectionMatrix(); const b = st.ren.domElement; for (const p of pens) if (p.canvas.width !== b.width || p.canvas.height !== b.height) { p.canvas.width = b.width; p.canvas.height = b.height } dirty.fill(2); st.wake()
  }
  st.frame = () => {
    if (!ready) { plain(); return } const t = Math.tan(st.cam.fov * Math.PI / 360)
    VIEW.forEach((v, i) => {
      if (dirty[i] <= 0) return; dirty[i]--; S.forEach((s, j) => { s.visible = i === j }); const d = Math.max(v.w / (2 * t * st.cam.aspect), v.h / (2 * t)), a = v.az + turn[i]; st.cam.position.set(Math.sin(a) * Math.cos(v.el) * d, v.y + Math.sin(v.el) * d, v.z + Math.cos(a) * Math.cos(v.el) * d); st.cam.lookAt(0, v.y, v.z); st.ren.render(st.scene, st.cam)
      const p = pens[i], c = p.canvas; p.clearRect(0, 0, c.width, c.height); p.drawImage(st.ren.domElement, 0, 0, c.width, c.height)
    })
  }
  st.upd.push(dt => {
    const to = on ? END : 0; if (T !== to) { T = calm ? to : on ? Math.min(END, T + dt) : Math.max(0, T - dt * 1.9); pose(); dirty.fill(2) }
    want.forEach((w, i) => { if (Math.abs(w - turn[i]) > .001) { turn[i] += (w - turn[i]) * Math.min(1, dt * 10); dirty[i] = 2 } })
  })
  // a sideways drag turns the picture, the page still scrolls up and down
  let hold = -1, x0 = 0, w0 = 0; const dn = cells.map((c, i) => (e: PointerEvent) => { hold = i; x0 = e.clientX; w0 = want[i]; c.setPointerCapture?.(e.pointerId) }), mv = (e: PointerEvent) => { if (hold >= 0) { want[hold] = Math.max(-.75, Math.min(.75, w0 - (e.clientX - x0) * .008)); st.wake() } }, up = () => { hold = -1 }
  cells.forEach((c, i) => c.addEventListener('pointerdown', dn[i])); addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up); st.off.push(() => { cells.forEach((c, i) => c.removeEventListener('pointerdown', dn[i])); removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up) })
  x = 1; X = 3; T = END; st.size(); pose(); await st.start(); x = 1; X = 2; T = 0; pose(); ready = true; st.size()
  return {
    set(a, k, o) { if (a !== x || a * k !== X) { x = a; X = a * k; T = 0; pose(); dirty.fill(2) } on = o; st.wake() },
    dispose() { own.forEach(q => q.dispose()); pens.forEach(p => p.canvas.remove()); st.dispose() }
  }
}
