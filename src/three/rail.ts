import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, PlaneGeometry, Points, PointsMaterial, SphereGeometry, Vector3, type Object3D } from 'three'
import { beam } from './glow'
import { dot } from './life'
import { Stage, dress, ease, gltf, hero, still } from './stage'

/** The straight railway: home at kilometre 0, the last station at kilometre 10. A line of light grows behind the train, its length is the distance from home.
 *  Every minute a lamp is lit by the track: a pile means that the train stood still, a long gap means that it went fast. The model: blender/nx_lab.py */
export interface RailApi { go(i: number, km: number, label: string): void; lamps(i: number, at: number[]): void; dispose(): void }
const AT: Record<string, number> = { Home: 0, Camp: 2.75, Mid: 5.1, Cart: 7.45, Gate: 10 }, LANE = [-.05, -1.75], MAX = 12

export async function mountRail(box: HTMLElement, colors: string[]): Promise<RailApi> {
  const two = colors.length > 1, calm = still(), st = new Stage(box, { pos: [5, 1, 1], look: [5, 1, 0], fov: 4, fitW: 11, shadow: 7.4 }); st.sway = 0; st.setNight(.78, true)
  const g = await gltf('rail'), root = g.scene.clone(true); dress(root, st.U); st.scene.add(root); const node = (n: string) => root.getObjectByName(n) as Object3D
  const land = node('Land'), far = node('Far'), fan = node('TurbR'), base = land.parent!, own: { dispose(): void }[] = [], keep = <T extends { dispose(): void }>(x: T) => { own.push(x); return x }; far.traverse(m => { m.castShadow = m.receiveShadow = false }); land.traverse(m => { m.castShadow = false })
  const posts = Array.from({ length: 11 }, (_, k) => { const p = node(k % 5 ? 'Post' : 'PostB').clone(true); base.add(p); return p }); node('Post').visible = node('PostB').visible = false; if (!two) node('TrainB').visible = false
  let K = 1, sc = 1, U = 60
  const iks = await hero('iks', st, .62); iks.play('Idle'); if (calm) iks.speed(0); st.scene.add(iks.root); let away = false
  const strip = keep(new PlaneGeometry(1, .8).translate(.5, 0, 0).rotateX(-Math.PI / 2)), lamp = keep(new SphereGeometry(.085, 18, 12)), halo = dot(), M = new Matrix4(), O = new Vector3()
  const C = colors.map((c, i) => {
    const z = LANE[two ? 1 - i : 0], car = node(two && !i ? 'TrainB' : 'TrainA'), ray = new Mesh(strip, keep(new MeshBasicMaterial({ map: keep(beam(c)), transparent: true, depthWrite: false, toneMapped: false }))), heap = new InstancedMesh(lamp, keep(new MeshBasicMaterial({ color: new Color(c).lerp(new Color('#fff'), .72), toneMapped: false })), MAX), pos = new BufferAttribute(new Float32Array(MAX * 3), 3), gg = keep(new BufferGeometry()), air = new Points(gg, keep(new PointsMaterial({ map: halo, color: c, size: 30, sizeAttenuation: false, transparent: true, opacity: .8, depthWrite: false, depthTest: false, blending: AdditiveBlending })))
    car.position.set(0, 0, z); ray.position.set(0, .03, z + .5); gg.setAttribute('position', pos); gg.setDrawRange(0, 0); heap.position.z = air.position.z = z + .92; heap.frustumCulled = air.frustumCulled = false; heap.count = 0; own.push(heap); for (const m of [ray, heap, air]) m.userData.own = true; st.scene.add(ray, heap, air); const tag = st.tag('km' + (two ? ' two' : '')); tag.el.style.setProperty('--c', c)
    return { car, z, ray, heap, pos, gg, air, tag, to: 0, x: NaN, v: 0, lean: 0, at: [] as number[], t: [] as number[], n: -1 }
  })
  // kilometres stand closer together on a narrow screen, the numbers under the track stay in their places
  st.onSize = (w, h) => {
    const m = parseFloat(getComputedStyle(box).getPropertyValue('--m')) || 62, e = (two ? 18 : 13.5) * Math.PI / 180, wide = w >= 560; K = wide ? 1 : w >= 430 ? .8 : .62; sc = wide ? 1 : .82; st.fitW = 10 * K * w / (w - 2 * m); U = w / st.fitW
    for (const n in AT) node(n).position.x = AT[n] * K; node('Camp').visible = node('Cart').visible = wide; land.scale.x = far.scale.x = K; posts.forEach((p, k) => { p.position.x = k * K }); iks.root.position.set(-.62 * K, .1, -2.5)
    st.look.set(5 * K, (h / 2 - 34) / (U * Math.cos(e)) - 1.34 * Math.tan(e), 0); st.pos.set(5 * K, st.look.y + Math.sin(e), Math.cos(e)); for (const c of C) (c.air.material as PointsMaterial).size = U * .5; const D = st.fitW / (2 * Math.tan(st.cam.fov * Math.PI / 360) * w / h); st.cam.near = D - 18; st.cam.far = D + 30
    st.sun.position.set(5 * K - 5, 11, 8); st.sun.target.position.set(5 * K, 0, -1.2); for (const c of C) { c.x = NaN; c.n = -1 }
  }
  st.size()

  st.upd.push((dt, t) => {
    if (!calm) fan.rotation.z = -t * 1.6; let lead = C[C.length - 1]
    for (const c of C) {
      const to = c.to * K, old = c.x; c.x = calm || Number.isNaN(c.x) ? to : Math.abs(to - c.x) < .002 ? to : ease(c.x, to, dt, 13); const v = Number.isNaN(old) ? 0 : (c.x - old) / Math.max(dt, .001), a = ease(c.v, v, dt, 9); c.lean = ease(c.lean, Math.max(-.05, Math.min(.05, (v - c.v) * .02)), dt, 6); c.v = a
      c.car.position.set(c.x, calm ? 0 : .004 * Math.sin(t * 31) * Math.min(1, Math.abs(a)), c.z); c.car.rotation.z = c.lean; c.car.scale.setScalar(sc); c.ray.scale.x = Math.max(.001, c.x); c.ray.visible = c.x > .02; c.tag.at.set(c.x, .74 * sc + 17 / U, c.z)
      if (c.at.length !== c.n || c.t.some(q => q < 1)) {
        c.n = c.at.length; c.heap.count = c.n; c.at.forEach((p, i) => { c.t[i] = Math.min(1, (c.t[i] ?? (calm ? 1 : 0)) + dt * 2.6); let k = 0; for (let j = 0; j < i; j++) if (Math.abs(c.at[j] - p) * K < .15) k++; const q = c.t[i], fall = q < .7 ? 1 - (q / .7) ** 2 : .09 * Math.sin((q - .7) / .3 * Math.PI); O.set(p * K, .09 + k * .15 + fall * 1.1, 0); c.pos.setXYZ(i, O.x, O.y, 0); M.makeTranslation(O.x, O.y, 0); c.heap.setMatrixAt(i, M) }); c.heap.instanceMatrix.needsUpdate = c.pos.needsUpdate = true; c.gg.setDrawRange(0, c.n)
      }
    }
    // Iks sees the train off and meets it
    const r = iks.root, dx = lead.x - r.position.x; r.rotation.y = ease(r.rotation.y, -Math.atan2(2.1, Math.max(.6, dx)) * .8, dt, 5); const gone = lead.to > 1.4; if (gone !== away) { away = gone; if (!calm) iks.once(gone ? 'Hello' : 'Joy', 1) }
  })
  C.forEach(c => { c.at = [0]; c.to = 1; c.tag.set('0') }); await st.start(); C.forEach(c => { c.at = []; c.t = []; c.x = NaN; c.to = 0 })
  return {
    go(i, km, label) { C[i].to = km; C[i].tag.set(label); st.wake() },
    lamps(i, at) { if (at.length < C[i].at.length) C[i].t = []; C[i].at = at.slice(0, MAX); C[i].n = -1; st.wake() },
    dispose() { own.forEach(x => x.dispose()); st.dispose() }
  }
}
