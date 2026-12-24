import { CylinderGeometry, Group, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, PlaneGeometry, Sprite, SpriteMaterial, Vector3, type Object3D } from 'three'
import { birds, dot, smoke } from './life'
import { Stage, dress, ease, gltf, hero, still, weave } from './stage'

/** The caravan road, always level: home at kilometre 0, a caravanserai at kilometre 10. A carpet rolls out behind the camel, its length is the distance from home.
 *  Every minute a stone is laid by the road: a pile means that the camel stood still, a long gap means that it went fast. The model: blender/fl_road.py */
export interface RoadApi { go(i: number, km: number, label: string): void; stones(i: number, at: number[]): void; dispose(): void }
const AT: Record<string, number> = { Home: 0, Camp: 2.75, Mid: 5.1, Cart: 7.45, Gate: 10 }, LANE = [-.05, -1.75], MAX = 12, W = .42

export async function mountRoad(box: HTMLElement, colors: string[]): Promise<RoadApi> {
  const two = colors.length > 1, calm = still(), st = new Stage(box, { pos: [5, 1, 1], look: [5, 1, 0], fov: 4, fitW: 11, shadow: 7.4 }); st.sway = 0
  const g = await gltf('road'), root = g.scene.clone(true); dress(root, st.U); st.scene.add(root); const node = (n: string) => root.getObjectByName(n) as Object3D, dull = (o: Object3D) => o.traverse(m => { m.castShadow = m.receiveShadow = false })
  const land = node('Land'), far = node('Far'), puff = node('Cloud'), base = land.parent!, own: { dispose(): void }[] = [], keep = <T extends { dispose(): void }>(x: T) => { own.push(x); return x }; dull(far); dull(puff); land.traverse(m => { m.castShadow = false })
  const posts = Array.from({ length: 11 }, (_, k) => { const p = node(k % 5 ? 'Post' : 'PostB').clone(true); base.add(p); return p }); node('Post').visible = node('PostB').visible = false
  const clouds = [puff, puff.clone(true), puff.clone(true)]; clouds.forEach((c, i) => { if (i) base.add(c); c.scale.setScalar([1, .72, .86][i]); c.position.y += [0, .3, -.12][i] })
  let K = 1, sc = .7, U = 60
  // kilometres stand closer together on a narrow screen, the numbers under the road stay in their places
  st.onSize = (w, h) => {
    const m = parseFloat(getComputedStyle(box).getPropertyValue('--m')) || 46, e = (two ? 18 : 13.5) * Math.PI / 180, wide = w >= 560; K = wide ? 1 : w >= 430 ? .8 : .62; sc = wide ? .7 : .84; st.fitW = 10 * K * w / (w - 2 * m); U = w / st.fitW
    for (const n in AT) node(n).position.x = AT[n] * K; node('Camp').visible = node('Cart').visible = wide; land.scale.x = far.scale.x = K; posts.forEach((p, k) => { p.position.x = k * K })
    st.look.set(5 * K, (h / 2 - 34) / (U * Math.cos(e)) - 1.34 * Math.tan(e), 0); st.pos.set(5 * K, st.look.y + Math.sin(e), Math.cos(e)); const D = st.fitW / (2 * Math.tan(st.cam.fov * Math.PI / 360) * w / h); st.cam.near = D - 18; st.cam.far = D + 26
    st.sun.position.set(5 * K - 5, 11, 8); st.sun.target.position.set(5 * K, 0, -1.2); for (const c of C) { c.x = NaN; c.n = -1 }
  }
  const strip = keep(new PlaneGeometry(1, W).translate(.5, 0, 0).rotateX(-Math.PI / 2)), tube = keep(new CylinderGeometry(1, 1, W + .02, 20).rotateX(Math.PI / 2)), pebble = keep(new CylinderGeometry(.1, .115, .075, 16)), M = new Matrix4(), O = new Vector3()
  const C = await Promise.all(colors.map(async (c, i) => {
    const z = LANE[two ? 1 - i : 0], iks = await hero('iks', st, 1), map = keep(weave(c)), map2 = keep(weave(c)); map2.repeat.set(3, 1); iks.root.position.z = z; iks.play('Idle'); if (calm) iks.speed(0); st.scene.add(iks.root)
    const rug = new Mesh(strip, keep(new MeshStandardMaterial({ map, roughness: .85 }))), roll = new Mesh(tube, keep(new MeshStandardMaterial({ map: map2, roughness: .85 }))), heap = new InstancedMesh(pebble, keep(new MeshStandardMaterial({ color: c, roughness: .22 })), MAX); rug.position.set(0, .02, z + .62); roll.position.z = z + .62; heap.position.z = z + .97
    rug.receiveShadow = roll.castShadow = heap.castShadow = heap.receiveShadow = true; heap.frustumCulled = false; heap.count = 0; own.push(heap); st.scene.add(rug, roll, heap); const tag = st.tag('km' + (two ? ' two' : '')); tag.el.style.setProperty('--c', c)
    return { iks, z, map, rug, roll, heap, tag, to: 0, x: NaN, v: 0, face: 1, turn: -.5, rest: 0, at: [] as number[], t: [] as number[], n: -1, dust: 0 }
  })); st.size()

  const life = new Group(), hot = new Group(); node('Home').add(life); smoke(life, st, [[1.62, -.2, .72, 0, .8]]); node('Camp').add(hot); smoke(hot, st, [[.05, -.98, .42, 0, .7]]); const sky = new Group(); sky.position.set(5 * K, -1.35, -5); st.scene.add(sky); birds(sky, st, 5, 2.6, 4)
  const haze = Array.from({ length: calm ? 0 : 14 }, () => { const s = new Sprite(keep(new SpriteMaterial({ map: dot(), color: '#ecd2a2', transparent: true, depthWrite: false, opacity: 0 }))); st.scene.add(s); return { s, k: 1, dx: 0 } }); let hz = 0

  st.upd.push((dt, t) => {
    clouds.forEach((c, i) => { c.position.x = ((i * 4.7 + 1.2 + t * (.05 + .015 * i)) % 14 - 2) * K })
    for (const c of C) {
      const to = c.to * K, old = c.x; c.x = calm || Number.isNaN(c.x) ? to : Math.abs(to - c.x) < .002 ? to : ease(c.x, to, dt, 15); const v = Number.isNaN(old) ? 0 : (c.x - old) / Math.max(dt, .001); c.v = ease(c.v, v, dt, 9); const a = Math.abs(c.v), r = c.iks.root, goes = a > .09
      if (goes) { c.rest = 0; if (a > .25) c.face = Math.sign(c.v); const run = a > 2.6 * sc; c.iks.play(run ? 'Run' : 'Walk'); if (!calm) c.iks.speed(run ? Math.min(1.7, a / (3.2 * sc)) : Math.max(.55, a / (1.13 * sc))) } else { c.rest += dt; if (c.rest > .12) { c.iks.play('Idle'); if (!calm) c.iks.speed(1) } }
      const look = c.face > 0 ? goes || c.rest < .5 ? -.12 : -.6 : goes || c.rest < .5 ? Math.PI + .12 : Math.PI + .6; c.turn = calm ? look : ease(c.turn, look, dt, 9); r.rotation.y = c.turn; r.scale.setScalar(sc); r.position.x = c.x
      // the carpet and what is left of its roll
      const L = Math.max(.001, c.x), R = Math.sqrt(.03 * .03 + Math.max(0, 10 - c.x / K) * .0024); c.rug.scale.x = L; c.rug.visible = L > .02; c.map.repeat.x = L / W; c.roll.scale.set(R, R, 1); c.roll.position.set(c.x, R + .01, c.roll.position.z); c.roll.rotation.z = -c.x / Math.max(.08, R)
      c.tag.at.set(c.x, 2.12 * sc + 17 / U, c.z)
      if (c.at.length !== c.n || c.t.some(q => q < 1)) {
        c.n = c.at.length; c.heap.count = c.n; c.at.forEach((p, i) => { c.t[i] = Math.min(1, (c.t[i] ?? (calm ? 1 : 0)) + dt * 2.6); let k = 0; for (let j = 0; j < i; j++) if (Math.abs(c.at[j] - p) * K < .2) k++; const q = c.t[i], fall = q < .7 ? 1 - (q / .7) ** 2 : .09 * Math.sin((q - .7) / .3 * Math.PI); M.makeRotationY(i * 1.3); M.setPosition(O.set(p * K, .045 + k * .078 + fall * 1.1, 0)); c.heap.setMatrixAt(i, M) }); c.heap.instanceMatrix.needsUpdate = true
      }
      if (haze.length && a > 1.1 * sc && (c.dust -= dt) < 0) { c.dust = .09; const h = haze[hz++ % haze.length]; h.k = 0; h.dx = -Math.sign(c.v) * .25; h.s.position.set(c.x - Math.sign(c.v) * .35 * sc, .1, c.z + (hz % 2 ? .12 : -.1)) }
    }
    for (const h of haze) if (h.k < 1) { h.k = Math.min(1, h.k + dt * 1.5); h.s.position.x += h.dx * dt; h.s.position.y += dt * .22; h.s.scale.setScalar(.14 + .5 * h.k); (h.s.material as SpriteMaterial).opacity = .55 * (1 - h.k) }
  })
  C.forEach(c => { c.at = [0]; c.to = 1; c.tag.set('0') }); await st.start(); C.forEach(c => { c.at = []; c.t = []; c.x = NaN; c.to = 0 })
  return {
    go(i, km, label) { C[i].to = km; C[i].tag.set(label); st.wake() },
    stones(i, at) { if (at.length < C[i].at.length) C[i].t = []; C[i].at = at.slice(0, MAX); C[i].n = -1; st.wake() },
    dispose() { own.forEach(x => x.dispose()); st.dispose() }
  }
}
