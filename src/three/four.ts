import { BoxGeometry, CanvasTexture, CylinderGeometry, Group, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, PlaneGeometry, Quaternion, SRGBColorSpace, ShadowMaterial, Vector3, type BufferGeometry, type Object3D } from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { Stage, dress, gltf, shade, still, weave } from './stage'

/** Doubling: two ribbons, a square carpet, a cube of boxes and 12 loaves for x guests. What there was is blue, what was added is yellow.
 *  One renderer draws the four small pictures in turn and only while something moves. The stands: blender/fl_four.py */
export interface FourApi { set(x: number, k: number, on: boolean): void; dispose(): void }
const OLD = '#2450c4', NEW = '#ffc02e', END = 1.75, KIN = ['talaba', 'qiz', 'muhandis', 'ona', 'bola', 'olim'], TALL = [2.4, 2.3, 2.4, 2.35, 2.3, 2.4]
/** the views: look at, turn, height angle, width and height that have to fit */
const VIEW = [{ y: .1, z: .1, az: 0, el: .74, w: 7.7, h: 5 }, { y: -.45, z: 0, az: .5, el: .78, w: 9.5, h: 8.3 }, { y: 2.3, z: 0, az: .64, el: .42, w: 9.8, h: 10.9 }, { y: .82, z: .1, az: 0, el: .46, w: 7.9, h: 5 }]
const sm = (x: number) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t) }, land = (q: number) => q < .72 ? 1 - (q / .72) ** 2 : .07 * Math.sin((q - .72) / .28 * Math.PI)

/** a painted side: frame, eight-pointed star, middle */
function star(c: string, a: string, m: string) {
  const k = document.createElement('canvas'); k.width = k.height = 256; const x = k.getContext('2d')!, S = (r: number, f: string) => { x.fillStyle = f; for (const q of [0, 1]) { x.save(); x.translate(128, 128); x.rotate(q * Math.PI / 4); x.fillRect(-r, -r, 2 * r, 2 * r); x.restore() } }
  x.fillStyle = a; x.fillRect(0, 0, 256, 256); x.fillStyle = c; x.fillRect(20, 20, 216, 216); x.strokeStyle = '#ffffffc0'; x.lineWidth = 5; x.strokeRect(36, 36, 184, 184); S(50, '#fff'); S(40, a); S(24, m)
  const t = new CanvasTexture(k); t.colorSpace = SRGBColorSpace; t.anisotropy = 8; return t
}

export async function mountFour(box: HTMLElement): Promise<FourApi> {
  const cells = [...box.parentElement!.querySelectorAll<HTMLElement>('.sc3-c')], st = new Stage(box, { pos: [0, 5, 12], look: [0, 0, 0], fov: 22, shadow: 6.2 }), calm = still(), own: { dispose(): void }[] = [], keep = <T extends { dispose(): void }>(x: T) => { own.push(x); return x }
  const [g, folk] = await Promise.all([gltf('four'), gltf('folk')]), src = g.scene.clone(true); dress(src, st.U); const part = (n: string) => { const o = src.getObjectByName(n) as Object3D, p = o.clone(true); p.position.set(0, 0, 0); return p }
  const S = VIEW.map(() => { const q = new Group(); st.scene.add(q); return q }); S[0].add(part('Board')); S[1].add(part('Base')); S[2].add(part('Base')); S[3].add(part('Cloth'))
  const floor = new Mesh(keep(new PlaneGeometry(24, 24)), keep(new ShadowMaterial({ color: '#0f1b46', opacity: .16 }))); floor.rotation.x = -Math.PI / 2; floor.position.y = -.84; floor.receiveShadow = true; st.scene.add(floor); st.sun.position.set(-4, 13, 5.5)
  const paint = (map: CanvasTexture, roughness = .5) => keep(new MeshStandardMaterial({ map: keep(map), roughness })), many = (geo: BufferGeometry, m: MeshStandardMaterial, n: number, to: Group) => { const o = new InstancedMesh(geo, m, n); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; own.push(o); to.add(o); return o }
  // two ribbons on a board, a reel at the end of each
  const strip = keep(new PlaneGeometry(1, 1.12).translate(.5, 0, 0).rotateX(-Math.PI / 2)), tube = keep(new CylinderGeometry(1, 1, 1.14, 24).rotateX(Math.PI / 2)), dark = keep(new MeshStandardMaterial({ color: '#0f1b46', roughness: .7 })), tick = keep(new BoxGeometry(.035, .012, 3.8))
  const ribs = [-.95, .95].map(z => { const [a, b, c] = [OLD, NEW, NEW].map(q => weave(q)); c.repeat.set(3, 1); const [o, n, r] = [new Mesh(strip, paint(a, .7)), new Mesh(strip, paint(b, .7)), new Mesh(tube, paint(c, .7))], reel = part('Reel'); reel.scale.setScalar(.78); o.position.set(-3, .022, z); n.position.set(-3, .018, z); r.position.z = reel.position.z = z; o.receiveShadow = n.receiveShadow = r.castShadow = true; S[0].add(o, n, r, reel); return { o, n, r, reel, a, b } })
  const ticks = Array.from({ length: 7 }, () => { const m = new Mesh(tick, dark); m.position.y = .006; S[0].add(m); return m })
  // tiles of the carpet, boxes of the cube
  const A = keep(star(OLD, '#14307f', '#ffc02e')), B = keep(star(NEW, '#c97f0a', '#2353f0')), mA = paint(A), mB = paint(B), tile = keep(new RoundedBoxGeometry(1, 1, 1, 1, .04)), crate = keep(new RoundedBoxGeometry(1, 1, 1, 1, .055)), tO = many(tile, mA, 9, S[1]), tN = many(tile, mB, 36, S[1]), cO = many(crate, mA, 27, S[2]), cN = many(crate, mB, 216, S[2])
  // guests, their mats and the loaves
  const loaf = part('Bread'), loaves = Array.from({ length: 12 }, () => { const o = loaf.clone(true); S[3].add(o); return o }), guests = KIN.map(k => { const o = new Group(), b = folk.scene.getObjectByName(k)!.clone(true); b.position.set(0, 0, 0); b.rotation.set(0, 0, 0); o.add(shade(b)); S[3].add(o); return o })
  const mat = keep(new RoundedBoxGeometry(1, .05, 1.35, 1, .02)), mats = KIN.map((_, i) => { const o = new Mesh(mat, keep(new MeshStandardMaterial({ color: i ? '#c9d6f2' : OLD, roughness: .8 }))); o.receiveShadow = true; S[3].add(o); return o })
  const seat = (n: number, i: number) => (i - (n - 1) / 2) * Math.min(2.5, 6.5 / n), cols = (n: number) => n === 1 ? 3 : n < 4 ? 2 : 1
  const lay = (n: number, b: number, o: Vector3) => { const m = 12 / n, i = Math.floor(b / m), c = cols(n), j = b % m; return o.set(seat(n, i) + (j % c - (c - 1) / 2) * .98, .05 + Math.floor(j / c) * .155, .95 + .06 * ((j * 7) % 3 - 1)) }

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
    loaves.forEach((o, i) => { const q = sm((T - .1 - i * .055) / .75); lay(x, i, P); lay(X, i, P2); const d = P.distanceTo(P2); o.position.lerpVectors(P, P2, q); o.position.y += Math.min(1.5, .35 * d + .5) * 4 * q * (1 - q) * (d > .02 ? 1 : 0); o.rotation.set(0, i * 1.1, d > .02 ? Math.sin(q * Math.PI * 2) * .35 : 0); o.scale.setScalar(.9) })
    guests.forEach((o, i) => { const q = i < x ? 1 : i < X ? sm((T - .05 - (i - x) * .1) / .4) : 0, s = sm(T / .8), k = i < x ? 1 : q * (1 + .25 * Math.sin(q * Math.PI)); o.visible = mats[i].visible = k > .01; const at = i < x ? seat(x, i) + (seat(X, i) - seat(x, i)) * s : seat(X, i), w = (n: number) => cols(n) * .98 + .06; o.position.set(at, .02, -.62); o.scale.setScalar(Math.max(.001, k * TALL[i])); mats[i].position.set(at, .035, .95); mats[i].scale.set((i < x ? w(x) + (w(X) - w(x)) * s : w(X)) * Math.max(.001, k), 1, 1) })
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
