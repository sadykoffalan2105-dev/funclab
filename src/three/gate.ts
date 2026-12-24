import { AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, CircleGeometry, Color, CylinderGeometry, DoubleSide, Fog, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, PointLight, Quaternion, Shape, ShapeGeometry, SphereGeometry, Sprite, SpriteMaterial, TorusGeometry, Vector3, type Material, type Object3D, type Texture } from 'three'
import { PLANE, quarters, trace } from '../data/gates'
import type { CityId } from '../data/items'
import { dot } from './life'
import { Line3, Stage, dress, gltf, hero, still } from './stage'

/** The gate of a city at night. The doors carry the graph of the city, its four parts and four lamps belong to the four criteria: a right answer lights a lamp and gilds a part of the graph.
 *  Three lamps open the doors: the sun rises and the next city can be seen behind them. The model: blender/fl_gate.py */
export interface GateApi { show(marks: (boolean | null)[], open: boolean): void; dispose(): void }
const NIGHT = .84, U = .4, OY = 1.66, HX = 1.64, NX = [-1.725, -.575, .575, 1.725], NY = 5.91, sm = (x: number) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t) }
/** colour of the domes and the ropes, patterns of the frame, of the field and of the panels, kind of the towers */
const SKIN: Record<CityId, [string, string, string, string, 0 | 1]> = {
  toshkent: ['#12a0a6', 'tiles', 'girih', 'bannai', 0], margilon: ['#cb2840', 'girih', 'tiles', 'bannai', 0], raboti: ['#d98a1f', 'bannai', 'tiles', 'girih', 1], urganch: ['#0c8f97', 'tiles', 'bannai', 'girih', 1], buxoro: ['#2f6fd0', 'girih', 'bannai', 'tiles', 1],
  xiva: ['#14b0a4', 'bannai', 'girih', 'tiles', 0], samarqand: ['#1f63dd', 'tiles', 'girih', 'bannai', 0], shahrisabz: ['#dba026', 'girih', 'tiles', 'bannai', 0], moynoq: ['#4c9a5e', 'tiles', 'bannai', 'girih', 1]
}
const NINE = Object.keys(SKIN) as CityId[]
/** light on the stones: bright at the doors, fading towards the viewer */
function ray() { const c = document.createElement('canvas'); c.width = 128; c.height = 256; const x = c.getContext('2d')!, a = x.createLinearGradient(0, 0, 0, 256); a.addColorStop(0, 'rgba(255,255,255,1)'); a.addColorStop(.35, 'rgba(255,255,255,.5)'); a.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = a; x.fillRect(0, 0, 128, 256); x.globalCompositeOperation = 'destination-in'; const b = x.createLinearGradient(0, 0, 128, 0); b.addColorStop(0, 'rgba(0,0,0,0)'); b.addColorStop(.28, '#000'); b.addColorStop(.72, '#000'); b.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = b; x.fillRect(0, 0, 128, 256); return new CanvasTexture(c) }

export async function mountGate(box: HTMLElement, id: CityId, next: CityId | undefined, marks0: (boolean | null)[], open0: boolean): Promise<GateApi> {
  const calm = still(), P = PLANE[id], st = new Stage(box, { pos: [0, 2.9, 17.2], look: [0, 3.95, 0], fov: 28.7, fitW: 7.7, turn: .34, shadow: 8.5 }), g = await gltf('gate'), root = g.scene.clone(true), node = (n: string) => root.getObjectByName(n) as Object3D; st.sway = .035; st.sun.position.set(-6, 12, 9)
  const own: { dispose(): void }[] = [], keep = <T extends { dispose(): void }>(x: T) => { own.push(x); return x }, V = (x: number, y: number, z: number) => new Vector3(x, y, z), glowing = (c: string, o = 0) => keep(new MeshBasicMaterial({ map: dot(), color: c, transparent: true, opacity: o, depthWrite: false, blending: AdditiveBlending, fog: false })), halo = (c: string, s: number, m: Object3D = st.scene) => { const q = new Sprite(keep(new SpriteMaterial({ map: dot(), color: c, transparent: true, opacity: 0, depthWrite: false, blending: AdditiveBlending, fog: false }))); q.scale.setScalar(s); m.add(q); return q }
  dress(root, st.U); st.scene.add(root); const fog = st.scene.fog = new Fog('#2b4aa8', 25, 62)

  /* the city chooses its patterns and the colour of its domes */
  const [tint, a, b, c, tower] = SKIN[id], maps = new Map<string, Texture>(), swap = { tiles: a, girih: b, bannai: c, minaret_xiva: tower ? 'minaret_buxoro' : 'minaret_xiva' } as Record<string, string>, mats = new Map<string, MeshStandardMaterial>()
  root.traverse(o => { const m = (o as Mesh).material as MeshStandardMaterial | undefined; if (!m?.name) return; const n = m.name.replace(/_v.*|\.\d+$/, ''); mats.set(n, m); if (m.map) maps.set(n, m.map) }); for (const [k, v] of Object.entries(swap)) { const m = mats.get(k), t = maps.get(v); if (m && t) m.map = t } mats.get('skin')!.color.set(tint); root.getObjectByName('S_minaret_buxoro')!.visible = false
  const pane = keep(new MeshBasicMaterial({ vertexColors: true, side: DoubleSide })), glass = root.getObjectByName('S_glassv_v') as Mesh; glass.material = pane; glass.castShadow = false

  /* the land: stones and grass come from the model, the ground and the hills behind the gate are drawn here */
  const soil = keep(new MeshStandardMaterial({ color: '#ddbf8c', roughness: .95 })), land = new Mesh(keep(new CircleGeometry(70, 40)), soil); land.rotation.x = -Math.PI / 2; land.position.y = -.005; land.receiveShadow = true; st.scene.add(land)
  const hills = [[-34, 3.4, '#a9b98a', '#22429c', 0], [-44, 5.2, '#9fb7cf', '#2c50b4', 2], [-56, 7.4, '#c3d6f0', '#3a62c8', 4]].map(([z, h, day, night, s]) => { const p = new Shape(); p.moveTo(-40, -1); for (let i = 0; i <= 60; i++) { const x = -40 + i * 80 / 60, k = x * .21 + (s as number); p.lineTo(x, (h as number) * (.55 + .28 * Math.sin(k) + .17 * Math.sin(k * 2.7 + 1))) } p.lineTo(40, -1); const m = keep(new MeshBasicMaterial({ fog: false })), o = new Mesh(keep(new ShapeGeometry(p)), m); o.position.z = z as number; st.scene.add(o); return { m, day: new Color(day as string), night: new Color(night as string) } })
  const sun = halo('#fff1c4', 17), core = halo('#ffffff', 5.2); sun.position.set(2.4, -4, -58); core.position.copy(sun.position)

  /* the lamps */
  const proto = node('Lamp'); proto.removeFromParent(); const lamps = NX.map(x => { const o = proto.clone(true); o.position.set(x, NY, -.1); let glow!: MeshStandardMaterial; o.traverse(q => { const m = q as Mesh; if (m.isMesh && /glow/.test((m.material as Material).name)) { glow = keep((m.material as MeshStandardMaterial).clone()); glow.color.set('#5a6cb4'); glow.emissive.set('#ffc04d'); glow.emissiveIntensity = 0; m.material = glow } }); st.scene.add(o); const h = halo('#ffb84a', 2.3), w = new Mesh(keep(new PlaneGeometry(1.25, 1.5)), glowing('#ffa63a')); h.position.set(x, NY, .32); w.position.set(x, NY + .02, -.36); st.scene.add(w); return { o, glow, h, w, k: 0 } })
  const lit = new PointLight('#ffb65c', 0, 12, 1.7), door = new PointLight('#ffc77a', 0, 16, 1.6), torch = new PointLight('#ffbe78', 0, 11, 1.5); torch.position.set(0, 3.2, 4.4); st.scene.add(torch); lit.position.set(0, 5.1, 2.9); door.position.set(0, 2.2, -2.6); st.scene.add(lit, door)

  /* the graph: a bronze line that waits and the golden one that covers it, both turn together with their door */
  const leaf = [node('LeafL'), node('LeafR')], Q = quarters(id), gold = keep(new MeshStandardMaterial({ color: '#ffd05a', roughness: .3, emissive: '#ffb32e', emissiveIntensity: 1.15 })), dim = keep(new MeshStandardMaterial({ color: '#c39a55', roughness: .45, emissive: '#c39a55', emissiveIntensity: .16 })), ball = keep(new SphereGeometry(.062, 18, 12)), spark = halo('#ffe2a0', 1)
  const part = Q.map(([x0, x1]) => { const s = x0 + x1 < 0 ? 0 : 1, T = trace(P.f, x0, x1, 61), z = .15, at = (t: number): [number, number, number] => { const j = Math.min(59.999, t * 60), i = Math.floor(j), k = j - i; return [U * (T[i][0] + (T[i + 1][0] - T[i][0]) * k) + (s ? -HX : HX), U * (T[i][1] + (T[i + 1][1] - T[i][1]) * k), z] }, A = new Line3(61, .027, '#c39a55', 8), B = new Line3(61, .036, '#ffd05a', 8); A.set(at); (A.mesh.material as Material).dispose(); A.mesh.material = dim; (B.mesh.material as Material).dispose(); B.mesh.material = gold; B.mesh.visible = false; A.mesh.castShadow = B.mesh.castShadow = false; leaf[s].add(A.mesh, B.mesh); return { s, at, B, x0, x1, nails: [] as Mesh[] } })
  P.pts.forEach(([x, y]) => { const s = x < 0 ? 0 : 1, m = new Mesh(ball, dim); m.position.set(U * x + (s ? -HX : HX), U * y, .15); leaf[s].add(m); part.forEach(q => { if (x >= q.x0 - 1e-6 && x <= q.x1 + 1e-6) q.nails.push(m) }) })
  const gild = (q: typeof part[0], k: number) => { q.B.mesh.visible = k > 0; if (k > 0) q.B.set(t => q.at(t * k)); if (k >= 1) q.nails.forEach(m => { m.material = gold }) }
  const seal = node('Seal'); seal.position.set(0, OY, .2)
  const tags = ([[P.ax?.[0] ?? 'x', 1.44, -.2], [P.ax?.[1] ?? 'y', .22, 1.42], ...(P.one === '' ? [] : [['1', U, -.21], ['1', -.17, U]])] as [string, number, number][]).map(([s, x, y]) => { const q = st.tag('ax' + (s === '1' ? ' one' : '')); q.set(s); q.at.set(x, OY + y, .22); return q })

  /* heroes: Iks waits on the left, Igrek lights the lamps, his chicks look out of the nest */
  const [iks, igr] = await Promise.all([hero('iks', st, .8), hero('igrek', st, .6)]), home = V(-3.05, 7.35, 1.1), IK = V(-2.3, .02, 3.1), fly = home.clone(), was = V(0, 0, 0), tmp = V(0, 0, 0); let face = -Math.PI * .72, hold = 0
  iks.root.position.copy(IK); iks.root.rotation.y = -.55; st.scene.add(iks.root, igr.root); igr.root.position.copy(home); igr.root.rotation.y = face; iks.play('Idle'); igr.play(calm ? 'Glide' : 'Fly'); if (calm) { iks.speed(0); igr.speed(0) }
  const chick = node('Chick'), chicks = [[-.24, .1, .5], [.2, .16, -.3], [.02, -.2, .1]].map(([x, z, r], i) => { const o = i ? chick.clone(true) : chick; o.position.set(-3.86 + x, 6.06, -.72 - z); o.rotation.y = r; root.add(o); return o })

  /* little stars fly out of the seal */
  const star = new Shape(); for (let i = 0; i < 16; i++) { const t = i / 8 * Math.PI, r = i % 2 ? .05 : .075; star[i ? 'lineTo' : 'moveTo'](Math.cos(t) * r, Math.sin(t) * r) } const NB = 46, bits = new InstancedMesh(keep(new ShapeGeometry(star)), keep(new MeshBasicMaterial({ side: DoubleSide })), NB), M4 = new Matrix4(), QQ = new Quaternion(), one = V(1, 1, 1), axis = V(0, 0, 1); own.push(bits); bits.frustumCulled = false; bits.visible = false; ['#f2ac2a', tint, '#ffffff', '#1f49b6'].forEach((c, k) => { for (let i = k; i < NB; i += 4) bits.setColorAt(i, new Color(c)) }); st.scene.add(bits)
  const burst = (k: number) => { bits.visible = k > 0 && k < 1; if (!bits.visible) return; for (let i = 0; i < NB; i++) { const f = i * 2.399, v = 1.1 + 2.2 * (i * .618 % 1), t = k * 1.5; tmp.set(Math.cos(f) * v * t, OY + Math.sin(f) * v * t + .9 * t - 1.9 * t * t, .3 + (i * .377 % 1) * 2.4 * t); axis.set(Math.sin(f), Math.cos(f * 2), .5).normalize(); bits.setMatrixAt(i, M4.compose(tmp, QQ.setFromAxisAngle(axis, k * 9 + i), one.setScalar(Math.min(1, 3 * (1 - k))))) } bits.instanceMatrix.needsUpdate = true }
  const shaft = new Mesh(keep(new BufferGeometry()), glowing('#ffd48a')); shaft.geometry.setAttribute('position', new BufferAttribute(new Float32Array([-1.6, .06, .3, 1.6, .06, .3, -2.7, .06, 7.6, 2.7, .06, 7.6]), 3)); shaft.geometry.setAttribute('uv', new BufferAttribute(new Float32Array([0, 1, 1, 1, 0, 0, 1, 0]), 2)); shaft.geometry.setIndex([0, 2, 1, 1, 2, 3]); const rays = keep(ray()); (shaft.material as MeshBasicMaterial).map = rays; shaft.frustumCulled = false; st.scene.add(shaft)
  const blaze = halo('#ffdf9e', 9); blaze.position.set(0, 2.1, -3.4)

  /* the next city: its model is the same as on its own page, so it is already loaded when the pupil gets there */
  const far = new Group(), pop = { value: 0 }; far.position.set(.1, .5, -8.4); far.rotation.x = .24; far.scale.setScalar(.69); st.scene.add(far); let city = 0
  /* behind the last gate the nine cities of the road stand together on a stepped plate */
  const all = async () => {
    const r = (await gltf('world')).scene.clone(true), T = [[2.95, 0], [2.02, .78], [1.12, 1.56]], stand = new Group(), wh = keep(new MeshStandardMaterial({ color: '#f7f5ee', roughness: .3 })), co = keep(new MeshStandardMaterial({ color: '#1a3a9c', roughness: .22 })), au = keep(new MeshStandardMaterial({ color: '#e2a92c', roughness: .3 })); dress(r, st.U, { cast: false })
    T.forEach(([q, y]) => { const c = new Mesh(keep(new CylinderGeometry(q, q, .78, 72)), [co, wh, co]), g = new Mesh(keep(new TorusGeometry(q, .035, 8, 90)), au); c.position.y = y - .39; g.rotation.x = Math.PI / 2; g.position.y = y - .02; stand.add(c, g) })
    const bits = NINE.map((id, i) => { const o = r.getObjectByName('L_' + id)!, tier = i < 4 ? 0 : i < 7 ? 1 : 2, n = [4, 3, 2][tier], k = i - [0, 4, 7][tier], w = (k - (n - 1) / 2) * [.68, .72, .95][tier], R = [2.44, 1.55, .58][tier], s = o.scale.x * [1.04, 1.06, 1.12][tier]; o.removeFromParent(); o.position.set(R * Math.sin(w), T[tier][1], R * Math.cos(w)); o.rotation.y = w * .5; stand.add(o); return { o, s } }); stand.position.set(.25, .3, 0); stand.scale.setScalar(1.14)
    grown = p => bits.forEach(({ o, s }, i) => { const k = Math.max(0, Math.min(1, (p - .25 - i * .16) / .6)), f = k - 1; o.scale.setScalar(Math.max(.001, s * (1 + 2.3 * f * f * f + 1.3 * f * f))) }); grown(0); return stand as Object3D
  }
  let grown: (p: number) => void = () => { /* the city grows in its own shader */ }
  const bring = () => { if (city) return; city = 1; const put = async (r: Object3D) => { r.traverse(o => { o.receiveShadow = false }); await st.warm(r); if (dead) return; far.add(r); await st.touch(r); if (calm) grown(99); city = 2; st.wake() }; if (!next) { all().then(put).catch(() => { city = 0 }); return } gltf('city_' + next).then(async q => { if (dead) return; const r = q.scene.clone(true), dry = r.getObjectByName('Dry'); if (dry) dry.visible = false; dress(r, { ...st.U, uPop: pop }, { cast: false }); await put(r) }).catch(() => { city = 0 }) }

  /* moves: every one of them is a function of 0..1 */
  let dead = false; const jobs: { t: number; d: number; f: (k: number) => void }[] = [], go = (d: number, f: (k: number) => void, wait = 0) => { if (calm) { f(1); return } jobs.push({ t: -wait, d, f }); st.wake() }
  let ajar = 0, day = 0, view = 0, day1 = 0, walk = 0, marks: (boolean | null)[] = [null, null, null, null], isOpen = false, growing = false
  const A = { p: V(0, 2.9, 17.2), l: V(0, 3.95, 0), w: 7.7 }, B = { p: V(0, 1.95, 13.4), l: V(0, 2.95, 0), w: 6.2 }; st.onSize = (_, h) => { if (h < 290) { A.p.set(0, 3.15, 14); A.l.set(0, 3.5, 0); A.w = 5 } else { A.p.set(0, 2.9, 17.2); A.l.set(0, 3.95, 0); A.w = 7.7 } place() }
  function place() { st.pos.lerpVectors(A.p, B.p, view); st.look.lerpVectors(A.l, B.l, view); st.fitW = A.w + (B.w - A.w) * view }
  function set() {
    leaf[0].rotation.y = ajar * 1.72; leaf[1].rotation.y = -ajar * 1.72; box.parentElement?.style.setProperty('--day', day.toFixed(3)); const n = lamps.reduce((s, l) => s + l.k, 0), dawn = Math.max(0, (day - .35) / .65); lit.intensity = 6 * n * (1 - .85 * dawn); torch.intensity = 11 * (1 - dawn); door.intensity = 60 * ajar * (1 - .55 * dawn); pane.color.setScalar(.2 + .07 * n + 1.15 * dawn)
    hills.forEach(h => h.m.color.lerpColors(h.night, h.day, dawn)); fog.color.set('#2b4aa8').lerp(tmpC.set('#ffe9c9'), dawn); const y = -3 + 9.4 * sm(dawn); sun.position.y = core.position.y = y; sun.material.opacity = .85 * dawn; core.material.opacity = dawn
    ;(shaft.material as MeshBasicMaterial).opacity = .5 * ajar * (1 - .55 * dawn); blaze.material.opacity = .75 * Math.sin(Math.min(1, ajar * 1.15) * Math.PI); lamps.forEach(l => { const k = l.k * (1 - .5 * dawn); l.glow.emissiveIntensity = 1.7 * l.k; l.glow.color.set('#5a6cb4').lerp(tmpC.set('#ffdf9a'), l.k); l.h.material.opacity = .8 * k; (l.w.material as MeshBasicMaterial).opacity = .62 * k }); tags.forEach(t => { t.on = ajar < .02 })
  }
  const tmpC = new Color(), light = () => { day1 = isOpen ? 1 : .07 * marks.filter(Boolean).length; const from = day; go(isOpen ? 3.4 : .9, k => { day = from + (day1 - from) * sm(k); st.setNight(NIGHT * (1 - sm(day))) }, isOpen ? 1.1 : 0) }
  /** Iks goes through the gate */
  const WAY = [IK, V(-1.5, .05, 2.6), V(-.95, .1, 1.1), V(-.92, .02, -1.5)], stride = (k: number) => { walk = k; const j = Math.min(2.999, k * 3), i = Math.floor(j), a = WAY[i], b = WAY[i + 1]; iks.root.position.lerpVectors(a, b, j - i); const w = Math.atan2(-(b.z - a.z), b.x - a.x), d = w - iks.root.rotation.y; iks.root.rotation.y += Math.atan2(Math.sin(d), Math.cos(d)) * (calm ? 1 : .12) }
  const turn = (to: number, d = .5) => { const from = iks.root.rotation.y, q = Math.atan2(Math.sin(to - from), Math.cos(to - from)); go(d, k => { iks.root.rotation.y = from + q * sm(k) }) }

  function lamp(i: number, ok: boolean, quick: boolean) {
    const l = lamps[i], q = part[i]; if (quick) { l.k = ok ? 1 : 0; gild(q, ok ? 1 : 0); return }
    if (!ok) { go(1.1, k => { l.k = k < 1 ? .55 * Math.max(0, Math.sin(k * 34) * (1 - k)) : 0 }, .15); iks.once('Sad'); return }
    fly.set(NX[i] + (i < 2 ? .72 : -.72), NY + .25, 1.25); hold = 2.2; go(.45, k => { l.k = sm(k) * (1 + .35 * Math.sin(k * Math.PI)) }, .75); go(1.25, k => { const e = sm(k); gild(q, e); const p = q.at(e); spark.position.set(p[0] + (q.s ? HX : -HX), OY + p[1], p[2] + .05); spark.material.opacity = k < 1 ? .95 : 0 }, 1); iks.once('Joy')
  }
  function shut(quick: boolean) {
    seal.visible = true; seal.scale.setScalar(1); growing = false; const f = ajar, v = view; if (quick) { ajar = view = 0; pop.value = 0; place() } else go(1.1, k => { ajar = f * (1 - sm(k)); view = v * (1 - sm(k)); if (k >= 1) pop.value = calm ? 0 : 0; place() }); if (walk) { walk = 0; iks.root.position.copy(IK) } iks.play('LookUp'); turn(.75); fly.copy(home)
  }
  function unlock(quick: boolean) {
    bring(); if (quick || calm) { seal.visible = false; ajar = view = 1; day = 1; st.setNight(0); pop.value = calm ? 99 : 0; growing = true; place(); stride(1); iks.root.rotation.y = -1.05; iks.play('Idle'); fly.set(1.35, 4.3, .9); return }
    go(.75, k => { seal.rotation.z = sm(k) * Math.PI * 1.5; seal.scale.setScalar(1 + .5 * Math.sin(k * Math.PI)); if (k >= 1) seal.visible = false }); go(1.6, burst, .7); go(2.7, k => { ajar = k < .16 ? .05 * Math.sin(k / .16 * Math.PI / 2) : .05 + .95 * sm((k - .16) / .84) }, .75); go(3.1, k => { view = sm(k); place() }, 1.1); go(.01, () => { growing = true }, 1.7)
    go(.01, () => iks.play('Walk'), 2.1); go(3.1, stride, 2.1); go(.01, () => { iks.play('Idle'); turn(-1.05, .7) }, 5.2); go(.01, () => { if (next) iks.once('Hello', 2); else iks.play('Dance') }, 5.9); go(.01, () => { fly.set(1.35, 4.3, .9); hold = 0 }, 1.3); go(.01, () => { igr.play('Clap', .4) }, 3.4)
  }

  st.upd.push((dt, t) => {
    for (let i = 0; i < jobs.length; i++) { const j = jobs[i]; j.t += dt; if (j.t < 0) continue; const k = Math.min(1, j.t / j.d); j.f(k); if (k >= 1) { const n = jobs.indexOf(j); if (n >= 0) { jobs.splice(n, 1); i = Math.min(i, n) - 1 } } }
    if (growing && city === 2 && pop.value < 90) { pop.value += dt; if (pop.value > 6) pop.value = 99; grown(pop.value) } set(); if (calm) return
    if (hold > 0 && (hold -= dt) <= 0 && !isOpen) fly.copy(home)
    const p = igr.root.position; was.copy(p); tmp.copy(fly); tmp.x += .16 * Math.sin(t * .9); tmp.y += .12 * Math.sin(t * 1.7); p.lerp(tmp, Math.min(1, dt * 3.1)); const vx = (p.x - was.x) / (dt || 1), fast = Math.abs(vx) > .5; face = fast ? (vx > 0 ? -.35 : -Math.PI + .35) : isOpen ? -Math.PI * .7 : hold > 0 ? (fly.x < 0 ? -Math.PI + .5 : -.5) : -Math.PI * .72; const w = face - igr.root.rotation.y; igr.root.rotation.y += Math.atan2(Math.sin(w), Math.cos(w)) * Math.min(1, dt * 5)
    chicks.forEach((o, i) => { const s = hold > 0 || isOpen ? 1 : .35; o.position.y = 6.06 + .05 * s * Math.abs(Math.sin(t * (3 + i * .7) + i * 2)); o.rotation.z = .1 * Math.sin(t * 1.3 + i * 2.1) }); lamps.forEach((l, i) => { l.o.rotation.z = .035 * Math.sin(t * 1.1 + i * 1.7) })
  })
  function show(m: (boolean | null)[], open: boolean, quick = false) {
    const begin = !quick && !m.some(x => x !== null) && (isOpen || marks.some(x => x !== null)); if (begin) { jobs.length = 0; burst(0); spark.material.opacity = 0; igr.play('Fly'); part.forEach(q => { gild(q, 0); q.nails.forEach(n => { n.material = dim }) }); lamps.forEach(l => { const f = l.k; go(.5, k => { l.k = f * (1 - k) }) }) }
    m.forEach((x, i) => { if (x !== marks[i] && x !== null) lamp(i, x, quick || calm) }); const n = m.filter(Boolean).length; if (n >= 2) bring(); marks = [...m]; const o = isOpen; isOpen = open
    if (open && !o) unlock(quick); else if (!open && (o || begin)) shut(false); if (quick) { day = day1 = open ? 1 : .07 * n; const k = NIGHT * (1 - sm(day)); st.setNight(k); st.U.uNight.value = k > .5 ? k - .01 : k + .01 /* a small step makes the stage set its lights */ } else light(); if (!open && !begin && !quick && m.some(x => x !== null) && iks) iks.play('LookUp'); st.wake()
  }
  show(marks0, open0, true); st.size(); place(); set(); await st.start()
  return { show: (m, o) => show(m, o), dispose() { dead = true; st.dispose(); own.forEach(o => o.dispose()); part.forEach(q => q.B.mesh.geometry.dispose()); box.parentElement?.style.removeProperty('--day') } }
}
