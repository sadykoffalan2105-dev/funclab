import { BufferAttribute, BufferGeometry, CanvasTexture, Color, ConeGeometry, CylinderGeometry, DoubleSide, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, Plane, PlaneGeometry, Quaternion, RepeatWrapping, SRGBColorSpace, ShadowMaterial, SphereGeometry, TorusGeometry, Vector3, type Object3D } from 'three'
import { places, type Carpet } from '../lab/carpets'
import { nf } from '../math/fn'
import { Line3, Stage, dress, ease, gltf, hero, shade, still } from './stage'

/** The carpet of functions: x goes to the right, y up, the coefficient away from the viewer. The gate carries a glass coordinate plane, its section with the carpet is the graph.
 *  A needle through the point A meets the carpet exactly at the thread that passes through A. From the front everything becomes the flat drawing of a textbook. The loom: blender/fl_loom.py */
export interface LoomApi { carpet(c: Carpet, at: number): void; set(p: number, label: string): void; pierce(on: boolean, ok: boolean): void; light(on: boolean): void; front(on: boolean): void; dispose(): void }
const H = 4, D = 3, NEAR = 4.6, sm = (x: number) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t) }
const canvas = (w: number, h: number, f: (x: CanvasRenderingContext2D) => void, old?: CanvasTexture) => { const c = (old?.image as HTMLCanvasElement | undefined) ?? document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')!); const t = old ?? new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; return t }

/** the pattern of the carpet: turquoise for negative coefficients, red for positive ones, almost white at zero */
function pattern() {
  const W = 512, L = 1536, A = new Color('#0c7d85'), B = new Color('#cb2840'), O = new Color('#fdf3e2'), c = new Color(), dia = (x: CanvasRenderingContext2D, u: number, v: number, r: number, f: string) => { x.fillStyle = f; x.beginPath(); x.moveTo(u - r, v); x.lineTo(u, v - r); x.lineTo(u + r, v); x.lineTo(u, v + r); x.fill() }
  const t = canvas(W, L, x => {
    for (let i = 0; i < L; i++) { const p = 1 - 2 * i / L, q = Math.min(1, Math.abs(p) * 1.25) ** .8; c.copy(O).lerp(p > 0 ? B : A, .16 + .84 * q); x.fillStyle = '#' + c.getHexString(); x.fillRect(0, i, W, 1) }
    x.fillStyle = '#ffffff1f'; for (let i = 0; i < L; i += 16) x.fillRect(0, i, W, 5); x.fillStyle = '#00000012'; for (let i = 0; i < W; i += 8) x.fillRect(i, 0, 3, L)
    for (let b = 0; b < 6; b++) { const v = (b + .5) * L / 6, far = b < 3, dark = far ? '#7d1426' : '#07525a', on = Math.abs(b - 2.5) > .6; for (let u = 0; u < 2; u++) { const X = 128 + u * 256; dia(x, X, v, 84, on ? '#fff6e6' : dark); dia(x, X, v, 62, on ? dark : '#fff6e6'); dia(x, X, v, 34, '#f2ac2a'); dia(x, X, v, 14, dark); for (const s of [-1, 1]) dia(x, (X + s * 128 + W) % W, v, 26, on ? '#fff6e6' : dark), dia(x, (X + s * 128 + W) % W, v, 13, '#f2ac2a') } x.fillStyle = on ? '#fff6e6' : dark; for (const s of [-1, 1]) { x.fillRect(0, v + s * 108 - 3, W, 6); for (let u = 0; u < 16; u++) dia(x, u * 32 + 16, v + s * 121, 7, on ? '#fff6e6' : dark) } }
  }); t.wrapS = RepeatWrapping; return t
}
/** the glass of the gate: a light plane with a grid, the axes and their numbers */
const glass = () => canvas(1024, 1024, x => {
  const u = 1024 / 8.2, at = (v: number) => 512 + v * u; x.clearRect(0, 0, 1024, 1024); x.strokeStyle = '#1f49b63d'; x.lineWidth = 3; for (let i = -4; i <= 4; i++) { x.beginPath(); x.moveTo(at(i), 0); x.lineTo(at(i), 1024); x.moveTo(0, at(i)); x.lineTo(1024, at(i)); x.stroke() }
  x.strokeStyle = x.fillStyle = '#10205c'; x.lineWidth = 6; x.beginPath(); x.moveTo(0, 512); x.lineTo(1010, 512); x.moveTo(512, 1024); x.lineTo(512, 14); x.stroke(); for (const [a, b, c, d, e, f] of [[1022, 512, 992, 498, 992, 526], [512, 2, 498, 32, 526, 32]]) { x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.lineTo(e, f); x.fill() }
  x.font = '700 42px "Onest Variable", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'top'; for (const i of [-3, -2, -1, 1, 2, 3]) { x.fillText(nf(i), at(i), 524); x.textAlign = 'right'; x.textBaseline = 'middle'; x.fillText(nf(i), 498, at(-i)); x.textAlign = 'center'; x.textBaseline = 'top' }
  x.font = 'italic 700 58px "STIX Two Text", serif'; x.fillText('x', 984, 530); x.textAlign = 'left'; x.fillText('y', 534, 4)
})
/** numbers of the coefficient on the shelf */
const scale = (c: Carpet, old?: CanvasTexture) => canvas(226, 1580, x => {
  x.fillStyle = '#fbf0d8'; x.fillRect(0, 0, 226, 1580); x.fillStyle = '#10205c'; const at = (p: number) => 687 - p / c.p * 615.6; x.textAlign = 'center'; x.textBaseline = 'middle'
  for (let p = -c.p; p <= c.p + 1e-9; p += c.step) { const whole = Math.abs(p - Math.round(p)) < 1e-9; x.fillRect(0, at(p) - 5, whole ? 52 : 28, 10); if (whole) { x.font = '800 118px "Onest Variable", sans-serif'; x.fillStyle = p ? '#10205c' : '#a86a00'; x.fillText(nf(p), 138, at(p) + 5); x.fillStyle = '#10205c' } }
  x.font = 'italic 700 170px "STIX Two Text", serif'; x.fillStyle = '#cb2840'; x.fillText(c.k, 124, 1452)
}, old)

export async function mountLoom(box: HTMLElement, first: Carpet, at0: number): Promise<LoomApi> {
  await Promise.all(['700 42px "Onest Variable"', 'italic 700 58px "STIX Two Text"'].map(f => document.fonts.load(f, '0123xyk').catch(() => [])))
  const st = new Stage(box, { pos: [8, 6, 30], look: [0, -.4, 0], fov: 19, turn: 1.1, shadow: 10 }), calm = still(), g = await gltf('loom'), root = g.scene.clone(true); st.ren.localClippingEnabled = true; dress(root, st.U); st.scene.add(root)
  const own: { dispose(): void }[] = [], keep = <T extends { dispose(): void }>(x: T) => { own.push(x); return x }, node = (n: string) => { const o = root.getObjectByName(n) as Object3D; o.position.set(0, 0, 0); return o }, gate = node('Gate'), rod = node('Needle'), eye = node('Eye'), shuttle = node('Shuttle'), side = node('Side'), roll = node('Roll')
  const floor = new Mesh(keep(new PlaneGeometry(40, 30)), keep(new ShadowMaterial({ color: '#10205c', opacity: .13 }))); floor.rotation.x = -Math.PI / 2; floor.position.y = -5.62; floor.receiveShadow = true; st.scene.add(floor)
  const lid = new Plane(new Vector3(0, -1, 0), H), ground = new Plane(new Vector3(0, 1, 0), H), loomed = new Plane(new Vector3(0, 0, 1), 9), cut = [lid, ground, loomed], flat = [lid, ground]
  // carpet, drawn threads, fringe
  const cloth = keep(new MeshStandardMaterial({ map: keep(pattern()), roughness: .92, side: DoubleSide, transparent: true, forceSinglePass: true, clippingPlanes: cut, clipShadows: true })), yarn = keep(new MeshStandardMaterial({ vertexColors: true, roughness: .8, clippingPlanes: cut, clipShadows: true }))
  const rug = new Mesh(new BufferGeometry(), cloth), warp = new Mesh(new BufferGeometry(), yarn), gold = keep(new MeshStandardMaterial({ color: '#f2ac2a', roughness: .3, emissive: '#f2ac2a', emissiveIntensity: .45, clippingPlanes: flat })); rug.renderOrder = -1; rug.castShadow = rug.receiveShadow = warp.castShadow = true; rug.frustumCulled = warp.frustumCulled = false; st.scene.add(rug, warp)
  const TAS = 96, tuft = new InstancedMesh(keep(new CylinderGeometry(.028, .012, .4, 5).translate(0, -.2, 0)), keep(new MeshStandardMaterial({ color: '#fff3dc', roughness: .95, clippingPlanes: [loomed] })), TAS); own.push(tuft); tuft.frustumCulled = false; tuft.castShadow = true; st.scene.add(tuft)
  // the graph in the glass, and the same graph seen faintly through the carpet
  const lines = [0, 1].map(() => { const l = new Line3(120, .1, '#1f49b6', 10, .3), m = l.mesh.material as MeshStandardMaterial; m.clippingPlanes = flat; const q = new Mesh(l.mesh.geometry, keep(new MeshBasicMaterial({ color: '#1f49b6', transparent: true, opacity: .5, depthTest: false, depthWrite: false, clippingPlanes: flat }))); q.renderOrder = 9; q.frustumCulled = false; st.scene.add(l.mesh, q); return { l, q } })
  const pane = new Mesh(keep(new PlaneGeometry(8.2, 8.2)), keep(new MeshBasicMaterial({ map: keep(glass()), transparent: true, depthWrite: false, side: DoubleSide, toneMapped: false }))); pane.renderOrder = 3; gate.add(pane)
  const plain = (o: number) => keep(new MeshBasicMaterial({ color: '#fff', transparent: true, opacity: o, depthWrite: false, side: DoubleSide, toneMapped: false })), haze = new Mesh(pane.geometry, plain(.43)), sheet = new Mesh(pane.geometry, plain(0)); haze.renderOrder = 2; gate.add(haze); sheet.renderOrder = -3; sheet.position.z = -3.4; st.scene.add(sheet) // the white of the glass; the paper behind the drawing when it is seen from the front
  const arrow = new Mesh(keep(new ConeGeometry(.17, .62, 4)), keep(new MeshStandardMaterial({ color: '#1f49b6', roughness: .35, emissive: '#1f49b6', emissiveIntensity: .3 }))); arrow.rotation.z = -Math.PI / 2 - .73; arrow.position.set(5.35, .54, 0); arrow.castShadow = true; gate.add(arrow)
  const num = keep(new MeshStandardMaterial({ roughness: .6 })), shelf = new Mesh(keep(new PlaneGeometry(1.1, 7.7)), num); shelf.rotation.set(-Math.PI / 2, 0, -.73, 'ZYX'); shelf.position.set(5.73 + .058 * Math.sin(.73), .058 * Math.cos(.73), .5); shelf.receiveShadow = true; st.scene.add(shelf); let nums: CanvasTexture | undefined
  const hit = new Mesh(keep(new TorusGeometry(.24, .055, 10, 32)), gold), hint = new Line3(70, .075, '#f2ac2a', 8, .5); (hint.mesh.material as MeshStandardMaterial).clippingPlanes = flat; hint.mesh.visible = false; st.scene.add(hit, hint.mesh)
  const bits = Array.from({ length: calm ? 0 : 28 }, (_, i) => { const m = new Mesh(spark, keep(new MeshStandardMaterial({ color: ['#f2ac2a', '#12a0a6', '#cb2840', '#1f49b6'][i % 4], roughness: .4 }))); m.visible = false; st.scene.add(m); return { m, a: i * 2.4, u: .5 + (i * .618 % 1), k: 1 } })
  // the master and Iks stand beside the loom when there is room
  const cast = new Group(), folk = await gltf('folk'), her = new Group(), body = folk.scene.getObjectByName('ona')!.clone(true); body.position.x = body.position.z = 0; her.add(shade(body)); her.position.set(7.1, -4.95, 1.25); her.scale.setScalar(3.1); cast.add(her); const iks = await hero('iks', st, 1.55); iks.root.position.set(-6.9, -4.95, 2.1); iks.root.rotation.y = -.35; iks.play('Idle'); if (calm) iks.speed(0); cast.add(iks.root); cast.position.z = side.position.z = -1.6; st.scene.add(cast)
  const tagK = st.tag('km'), tagA = st.tag('pt')

  let C: Carpet | null = null, X: number[][] = [], to = 0, gz = NaN, w = 1, v = 0, face = false, stab = 0, inn = false, good = false, burst = 1, A = new Vector3(), zA = 0, W = 1, Ht = 1, wide = true
  const zOf = (p: number) => -p / C!.p * D, pOf = (z: number) => -z / D * C!.p, M = new Matrix4(), Q = new Quaternion(), P = new Vector3(), S = new Vector3(), cl = (y: number) => Math.max(-30, Math.min(30, y))
  function graph(z: number) { const p = pOf(z); lines.forEach(({ l, q }, i) => { const xs = X[i]; l.mesh.visible = q.visible = !!xs && !(C!.no0 && Math.abs(p) < 1e-6); if (!xs) return; l.set(t => { const j = t * (xs.length - 1), a = Math.floor(j), x = xs[a] + ((xs[a + 1] ?? xs[a]) - xs[a]) * (j - a); return [x, cl(C!.f(p, x)), z] }) }) }
  function sew(c: Carpet) {
    // the surface
    const pos: number[] = [], uv: number[] = [], ix: number[] = [], K = 60; for (const xs of places(c, 64)) { const b = pos.length / 3, n = xs.length; for (let j = 0; j <= K; j++) for (const x of xs) { const p = -c.p + 2 * c.p * j / K; pos.push(x, cl(c.f(p, x)), zOf(p)); uv.push((x + 4) / 2, j / K) } for (let j = 0; j < K; j++) for (let i = 0; i < n - 1; i++) { const a = b + j * n + i; ix.push(a, a + 1, a + n, a + 1, a + n + 1, a + n) } }
    const G = new BufferGeometry(); G.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); G.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2)); G.setIndex(ix); G.computeVertexNormals(); rug.geometry.dispose(); rug.geometry = G
    // the threads that are drawn on it
    const vp: number[] = [], vn: number[] = [], vc: number[] = [], vi: number[] = [], k = 6, col = new Color(), xs = places(c, 70); for (let p = -c.p; p <= c.p + 1e-9; p += c.th) { const zero = Math.abs(p) < 1e-9; if (zero && c.no0) continue; col.set(zero ? '#f2ac2a' : p > 0 ? '#8d1a2f' : '#075d66'); const r = zero ? .062 : .036, z = zOf(p); for (const L of xs) { const b = vp.length / 3, Y = L.map(x => cl(c.f(p, x))); L.forEach((x, i) => { const i0 = Math.max(0, i - 1), i1 = Math.min(L.length - 1, i + 1), dx = L[i1] - L[i0], dy = Y[i1] - Y[i0], h = Math.hypot(dx, dy) || 1; for (let q = 0; q < k; q++) { const a = q / k * Math.PI * 2, nx = -dy / h * Math.cos(a), ny = dx / h * Math.cos(a), nz = Math.sin(a); vp.push(x + nx * r, Y[i] + ny * r, z + nz * r); vn.push(nx, ny, nz); vc.push(col.r, col.g, col.b); if (i < L.length - 1) { const s = b + i * k + q, e = b + i * k + (q + 1) % k; vi.push(s, s + k, e, e, s + k, e + k) } } }) } }
    const T = new BufferGeometry(); T.setAttribute('position', new BufferAttribute(new Float32Array(vp), 3)); T.setAttribute('normal', new BufferAttribute(new Float32Array(vn), 3)); T.setAttribute('color', new BufferAttribute(new Float32Array(vc), 3)); T.setIndex(vi); warp.geometry.dispose(); warp.geometry = T
    // the fringe on both free edges, only where the edge is not cut
    let n = 0; for (const p of [-c.p, c.p]) for (let i = 0; i < TAS / 2; i++) { const L = c.dom[Math.min(c.dom.length - 1, Math.floor(i / (TAS / 2) * c.dom.length))], m = TAS / 2 / c.dom.length, x = L[0] + (L[1] - L[0]) * ((i % m) + .5) / m, y = c.f(p, x), ok = Math.abs(y) < H - .02; M.compose(P.set(x, y, zOf(p)), Q.setFromAxisAngle(S.set(1, 0, 0), p > 0 ? .5 : -.5), new Vector3().setScalar(ok ? 1 : 0)); tuft.setMatrixAt(n++, M) } tuft.instanceMatrix.needsUpdate = true
  }
  const el = .36, az = .52
  function view() {
    const s = sm(v), a = az * (1 - s) - st.az * s, e = el * (1 - s), fov = Math.exp(Math.log(19) * (1 - s) + Math.log(1.6) * s), T = Math.tan(fov * Math.PI / 360), wd = (wide ? 17.7 : 13.2) * (1 - s) + 9.3 * s, ht = (wide ? 13.6 : 14) * (1 - s) + 10.4 * s, d = Math.max(wd / (2 * T * W / Ht), ht / (2 * T))
    st.look.set((wide ? .25 : .45) * (1 - s), (wide ? -1 : -.9) * (1 - s) + .5 * s, 0); st.pos.set(st.look.x + Math.sin(a) * Math.cos(e) * d, st.look.y + Math.sin(e) * d, Math.cos(a) * Math.cos(e) * d); st.cam.fov = fov; st.cam.near = d - 13; st.cam.far = d + 15; st.cam.updateProjectionMatrix(); st.sway = .045 * (1 - s)
    cloth.opacity = 1 - .88 * s; cloth.depthWrite = s < .4; yarn.color.setScalar(1 + 1.5 * s); (haze.material as MeshBasicMaterial).opacity = .43 * (1 - s); (sheet.material as MeshBasicMaterial).opacity = s; sheet.visible = s > 0; roll.visible = tuft.visible = arrow.visible = s < .6; rug.castShadow = s < .5; side.visible = cast.visible = wide && s < .7
  }
  st.onSize = (a, b) => { W = a; Ht = b; wide = a >= 480; view() }
  st.sun.position.set(-3.5, 14, 8)

  st.upd.push((dt, t) => {
    if (!C) return; if (v !== (face ? 1 : 0)) { v = calm ? (face ? 1 : 0) : Math.max(0, Math.min(1, v + (face ? dt : -dt) / 1.15)) } view()
    // weaving: the gate goes from the near edge to the far one and leaves the carpet behind it
    const goal = zOf(to); let z = goal; if (w < 1) { w = Math.min(1, w + dt / 2.3); z = D + .15 - (2 * D + .3) * sm(w); loomed.constant = -z } else { loomed.constant = 9; if (!calm && !Number.isNaN(gz)) z = ease(gz, goal, dt, 11); if (Math.abs(z - goal) < .002) z = goal }
    if (z !== gz) { gz = gate.position.z = z; graph(Math.max(-D, Math.min(D, z))) }
    shuttle.visible = w < 1 && v < .5; if (shuttle.visible) { const p = pOf(Math.max(-D, Math.min(D, gz))), a = X[0][0], b = X[X.length - 1][X[X.length - 1].length - 1], x = (a + b) / 2 + (b - a) * .46 * Math.sin(w * 26), y = Math.max(-H + .3, Math.min(H - .3, cl(C.f(p, x) || 0))); shuttle.position.set(x, y + .12, gz + .25); shuttle.rotation.z = .12 * Math.cos(w * 26) }
    // the needle leaves its ring and goes through the carpet
    const want = inn ? 1 : 0; stab = calm ? want : inn ? Math.min(1, stab + dt / .55) : Math.max(0, stab - dt / .3); rod.visible = stab > .01; rod.scale.z = Math.max(.001, sm(stab)); rod.position.set(A.x, A.y, NEAR); eye.position.set(A.x, A.y, NEAR)
    const tip = NEAR - 9.6 * sm(stab); hit.visible = stab > 0 && tip < zA; hit.position.set(A.x, A.y, zA); const s = good ? 1.15 + .12 * Math.sin(t * 5) : 1; hit.scale.setScalar(calm ? 1 : ease(hit.scale.x, s, dt, 8))
    if (burst < 1) { burst = Math.min(1, burst + dt / 1.1); for (const b of bits) { const d = burst * 2.3 * b.u; b.m.visible = burst < 1; b.m.position.set(A.x + Math.cos(b.a) * d, A.y + Math.sin(b.a) * d * .9 + 1.3 * burst - 3.4 * burst * burst, zA + .3 * Math.sin(b.a * 3)); b.m.scale.setScalar(1 - burst) } }
    tagK.at.set(0, H + .78 + .3 * sm(v), gz); tagA.at.set(A.x + (A.x > 3 ? -.55 : .62), A.y + .1, NEAR); her.rotation.y = -.75 + (calm ? 0 : .06 * Math.sin(t * 1.3))
  })

  const api: LoomApi = {
    carpet(c, at) { C = c; X = places(c, 90); sew(c); nums = scale(c, nums); num.map = nums; A.set(c.A[0], c.A[1], NEAR); zA = zOf(c.ans); tagA.el.classList.toggle('lf', A.x > 3); tagA.set(`A(${nf(c.A[0])}; ${nf(c.A[1])})`); to = at; w = calm ? 1 : 0; gz = NaN; stab = 0; inn = good = false; hint.mesh.visible = false; if (c.mark) { const m = c.mark; hint.set(q => { const p = -c.p + 2 * c.p * q, [x, y] = m(p); return [x, y + .02, zOf(p)] }) } st.wake() },
    set(p, label) { to = p; tagK.set(label); st.wake() },
    pierce(on, ok) { if (ok && !good) { burst = 0; iks.once('Joy', 2) } inn = on; good = ok; st.wake() },
    light(on) { hint.mesh.visible = on && !!C?.mark; st.wake() },
    front(on) { face = on; st.wake() },
    dispose() { nums?.dispose(); rug.geometry.dispose(); warp.geometry.dispose(); for (const { l } of [...lines, { l: hint }]) { l.mesh.geometry.dispose(); (l.mesh.material as MeshStandardMaterial).dispose() } own.forEach(x => x.dispose()); st.dispose() }
  }
  // everything is shown once before the start, then the weaving begins
  api.carpet(first, at0); w = stab = 1; hit.visible = hint.mesh.visible = rod.visible = true; bits.forEach(b => { b.m.visible = true }); st.size(); await st.start(); bits.forEach(b => { b.m.visible = false }); api.carpet(first, at0); return api
}
const spark = new SphereGeometry(.13, 8, 6)
