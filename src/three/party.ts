import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, CylinderGeometry, DoubleSide, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, PointLight, Points, PointsMaterial, Quaternion, Shape, ShapeGeometry, Vector3, type Fog, type Object3D } from 'three'
import { ARAL } from '../data/cities'
import { LOOK } from '../data/gates'
import type { CityId } from '../data/items'
import { Flock } from './flock'
import { screen } from './screen'
import { HILL, Line3, Stage, dress, gltf, hero, peaks, order, still } from './stage'
import { dot } from './life'

/** The feast after a finished city: a star-shaped stage under the evening sky of this city. Drones line up along its graph, Igrek draws the golden line through them, Iks dances. The stage is a part of gate.glb (blender/nx_gate.py) */

/** graph of the city behind the dancers: x from -1 to 1, value from 0 to 1; pieces are separate branches */
const G: Record<CityId, [(x: number) => number, number, number][]> = {
  toshkent: [[x => .5 + .5 * Math.sin(x * 4), -1, 1]], andijon: [[x => (x + 1) / 2, -1, 1]], navoiy: [[x => .2 + .35 * (x + 1), -1, 1]], beruniy: [[x => .5 + .062 / x, -1, -.124], [x => .5 + .062 / x, .124, 1]], buxoro: [[x => Math.abs(x), -1, 1]],
  xiva: [[x => Math.sqrt(x + .6) / 1.265, -.6, 1]], samarqand: [[x => 1 - x * x, -1, 1]], yangitosh: [[x => (x ** 3 + 1) / 2, -1, 1]], moynoq: [[x => { const q = 1960 + 27 * (x + 1); let i = 1; while (i < ARAL.length - 1 && ARAL[i][0] < q) i++; const [a, b] = [ARAL[i - 1], ARAL[i]]; return (a[1] + (b[1] - a[1]) * (q - a[0]) / (b[0] - a[0])) / 68 }, -1, 1]]
}

export async function mountParty(box: HTMLElement, id: CityId): Promise<() => void> {
  order('iks', 'igrek'); const calm = still(), [gate, live, town] = await Promise.all([gltf('gate'), gltf('live'), gltf('city_' + id)]), st = new Stage(box, { pos: [0, 2.9, 12.2], look: [0, 1.86, 0], fov: 32, fitW: 6.7, shadow: 4.8, air: 'night' }), [ca, cb] = LOOK[id]; let dead = false
  st.sway = .07; st.setNight(1, true); const fog = st.scene.fog as Fog; fog.near = 13; fog.far = 44; const own = <T extends Mesh | Points>(m: T) => { m.userData.own = true; return m }
  /* the city stands behind in the haze */
  const back = town.scene.clone(true), dry = back.getObjectByName('Dry'); if (dry && id !== 'moynoq') dry.visible = false; dress(back, st.U, { cast: false }); peaks(back, st, .8 * HILL[id], 90); back.position.set(0, -.62, -15); st.scene.add(back); screen(id, back, st)
  const set = gate.scene.getObjectByName('Stage')!.clone(true); set.position.set(0, 0, 0); dress(set, st.U); set.traverse(o => { const m = (o as Mesh).material as MeshStandardMaterial | undefined; if (m && /^skin/.test(m.name)) { m.color.set(ca); m.emissive.set(ca); m.emissiveIntensity = 1.2 } }); st.scene.add(set)
  const warm = new PointLight('#ffdca6', 30, 14, 1.4), cool = new PointLight(ca, 10, 12, 1.4); warm.position.set(1.2, 5.4, 4); cool.position.set(-3.2, 3.2, -1.4); st.scene.add(warm, cool)
  /* the graph with its axes and soft light behind it */
  const X = (x: number) => x * 2.55, YY = (v: number) => 1.05 + v * 2.55, Z = -1.5, glow = own(new Mesh(new PlaneGeometry(9, 6.4), new MeshBasicMaterial({ map: dot(), color: ca, transparent: true, opacity: .3, depthWrite: false, blending: AdditiveBlending, fog: false }))); glow.position.set(0, 2.4, Z - .7); st.scene.add(glow)
  const L = G[id].map(([f, a, b]) => ({ f, a, b, l: new Line3(120, .05, '#ffd05a', 10, 1.1) })), put = (k: number) => L.forEach(({ f, a, b, l }) => l.set(t => { const x = a + (b - a) * t * k; return [X(x), YY(f(x)), Z] })); L.forEach(q => { q.l.mesh.castShadow = false; st.scene.add(q.l.mesh) }); put(calm ? 1 : .001)
  const bar = new MeshBasicMaterial({ color: '#6f93f5', fog: false }), ox = own(new Mesh(new CylinderGeometry(.013, .013, 5.6, 6), bar)), oy = own(new Mesh(new CylinderGeometry(.013, .013, 3.1, 6), bar)); ox.rotation.z = Math.PI / 2; ox.position.set(0, YY(id === 'beruniy' || id === 'yangitosh' ? .5 : 0), Z - .06); oy.position.set(X(id === 'andijon' || id === 'navoiy' || id === 'moynoq' ? -1 : id === 'xiva' ? -.6 : 0), 2.4, Z - .06); st.scene.add(ox, oy)
  /* drones on the points of the graph */
  const all = L.reduce((s, q) => s + q.b - q.a, 0), D = L.flatMap(({ f, a, b }) => { const n = Math.max(3, Math.round(22 * (b - a) / all)); return Array.from({ length: n }, (_, i) => { const x = a + (b - a) * i / (n - 1); return [X(x), YY(f(x))] }) }), N = D.length, model = live.scene.clone(true); dress(model, st.U)
  const one1 = model.getObjectByName('LDrone') as Object3D; one1.removeFromParent(); one1.position.set(0, 0, 0); one1.updateMatrixWorld(true); const fleet = new Flock(one1, N, st.scene, { cast: false }), gp = new BufferAttribute(new Float32Array(N * 3), 3), gg = new BufferGeometry(); gg.setAttribute('position', gp); const lights = own(new Points(gg, new PointsMaterial({ map: dot(), color: cb, size: .8, transparent: true, depthWrite: false, blending: AdditiveBlending, fog: false }))); lights.frustumCulled = false; lights.renderOrder = 3; st.scene.add(lights)
  const fleetAt = (T: number, t: number) => { D.forEach(([x, y], i) => { const k = calm ? 1 : Math.max(0, Math.min(1, (T - .15 - i * .035) / 1.25)), e = k * k * (3 - 2 * k), a = i * 2.399, r = 2.9, u = (1 - e) * r * Math.cos(a) + e * x, v = .15 * (1 - e) + e * y + (calm ? 0 : .045 * Math.sin(t * 1.8 + i * 1.7)) + .9 * Math.sin(e * Math.PI) * (i % 3) * .3, w = (1 - e) * r * Math.sin(a) * .7 + e * Z; fleet.put(i, u, v, w, i * .7 + t * .3, .3, 0, 0); gp.setXYZ(i, u, v - .03, w + .02) }); fleet.done(); gp.needsUpdate = true }; fleetAt(calm ? 9 : 0, 0)
  const m4 = new Matrix4(), Q = new Quaternion(), ax = new Vector3(), p = new Vector3(), one = new Vector3(1, 1, 1)
  const [iks, igr] = await Promise.all([hero('iks', st, 1.02), hero('igrek', st, .96)]); if (dead) throw 0
  iks.root.position.set(-.85, 0, .55); iks.root.rotation.y = -Math.PI / 2 + .35; set.add(iks.root); st.scene.add(igr.root); igr.root.position.set(1.5, 2.5, .4); igr.root.rotation.y = -Math.PI * .78; iks.play(calm ? 'Idle' : 'Dance'); igr.play(calm ? 'Glide' : 'Fly'); const last = G[id][G[id].length - 1], tip = (q: number) => { const x = last[1] + (last[2] - last[1]) * q; return p.set(X(x), YY(last[0](x)) + .4, Z + .45) }; let sat = false; if (calm) { iks.speed(0); igr.speed(0) }
  /* little stars in the air */
  const NS = calm ? 0 : 60, sh = new Shape(); for (let i = 0; i < 16; i++) { const a = i / 8 * Math.PI, r = i % 2 ? .069 : .09; sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r) } const im = own(new InstancedMesh(new ShapeGeometry(sh), new MeshBasicMaterial({ side: DoubleSide }), Math.max(1, NS))), cols = [ca, '#ffd05a', cb, '#ffffff', '#ff6a52'].map(c => new Color(c)); im.count = NS; im.frustumCulled = false
  const V = Array.from({ length: NS }, (_, i) => ({ x: (Math.random() - .5) * 6.6, y: Math.random() * 6, z: (Math.random() - .7) * 4.4, v: .5 + Math.random() * .6, a: Math.random() * 6, w: 1.5 + Math.random() * 3, u: new Vector3(Math.random() - .5, Math.random() - .5, Math.random() - .5).normalize(), c: im.setColorAt(i, cols[i % 5]) })); if (NS) st.scene.add(im)
  let T = 0, k = calm ? 1 : 0; st.upd.push((dt, t) => {
    T += dt; if (calm) return; if (k < 1 && T > 1.7) { k = Math.min(1, k + dt / 1.5); put(Math.max(.001, k * k * (3 - 2 * k))) } fleetAt(T, t)
    /* Igrek draws the graph, then flies back to Iks and clatters with joy */
    if (T < 3.4) { tip(k * k * (3 - 2 * k)); igr.root.position.lerp(p, k > 0 ? 1 : Math.min(1, dt * 3)); igr.root.rotation.y += (-.35 - igr.root.rotation.y) * Math.min(1, dt * 4) } else { p.set(1.4 + Math.sin(t * .9) * .22, 1.95 + Math.sin(t * 1.7) * .12, .75); igr.root.position.lerp(p, Math.min(1, dt * 1.7)); const w = -Math.PI * .78 - igr.root.rotation.y; igr.root.rotation.y += w * Math.min(1, dt * 2.6); if (!sat && T > 4.6) { sat = true; igr.play('Clap', .4) } }
    set.rotation.y = Math.sin(t * .5) * .16; (glow.material as MeshBasicMaterial).opacity = .26 + .08 * Math.sin(t * 2.2); cool.intensity = 10 + 5 * Math.sin(t * 5.1)
    for (let i = 0; i < NS; i++) { const q = V[i]; q.y -= q.v * dt; q.a += q.w * dt; if (q.y < -.4) q.y = 5.6; im.setMatrixAt(i, m4.compose(p.set(q.x + Math.sin(t + i) * .14, q.y, q.z), Q.setFromAxisAngle(ax.copy(q.u), q.a), one)) } im.instanceMatrix.needsUpdate = true
  })
  st.size(); await st.start()
  return () => { dead = true; st.dispose() }
}
