import { Color, Group, Mesh, MeshStandardMaterial, Plane, PointLight, Raycaster, Vector2, Vector3, type Fog, type Object3D } from 'three'
import { along, type Fig } from '../data/drones'
import { Flock } from './flock'
import { Lights, Ray } from './glow'
import { Stage, dress, ease, gltf, hero, still, weak } from './stage'

/** The drone show. The coordinate plane hangs in the night sky. Iks rides along the horizontal axis, Igrek rises from him to the height y: first along, then up.
 *  A right pair of numbers calls a drone from the field to its point; when all the points shine, the whole swarm fills the figure and turns it. The model: blender/nx_lab.py */
export interface ShowApi { aim(x: number, y: number): void; lit(n: number): void; open(k: number): void; miss(): void; dispose(): void }
const S = .92, OY = 7.05, EYE = 4.2, FOV = 30, NX = 16, A = 'ABCDEFG', num = (v: number) => String(v).replace('-', '−')

export async function mountDrones(box: HTMLElement, F: Fig[], tap: (x: number, y: number) => void): Promise<ShowApi> {
  const calm = still(), low = weak(), [g, L] = await Promise.all([gltf('sky'), gltf('live')]), st = new Stage(box, { pos: [0, EYE, 25], look: [0, EYE, 0], fov: FOV, shadow: 9, air: 'night' }); st.sway = .018; const fog = st.scene.fog as Fog; fog.near = 27; fog.far = 100; st.setNight(1, true)
  const root = g.scene.clone(true); dress(root, st.U); st.scene.add(root); const wheel = root.getObjectByName('Wheel'); root.traverse(o => { if (o.name === 'Far') o.traverse(m => { m.castShadow = false }) })
  const X = (x: number) => x * S, Y = (y: number) => OY + y * S; let u = 40
  st.onSize = (w, h) => { u = Math.min(w / (14 * S), h / 14.8); const H = h / u; st.pos.z = H / (2 * Math.tan(FOV * Math.PI / 360)); st.cam.setViewOffset(w, h, 0, -(H / 2 - 2.05 - EYE) * u, w, h); st.cam.near = 4; st.cam.far = 150 }

  /* ---- the plane ---- */
  const net = new Group(); st.scene.add(net); const thin = Array.from({ length: 13 }, (_, i) => i - 6).filter(v => v).map(v => { const r = new Ray('#7f9bff', .05, net); r.set(X(v), Y(-5.4), X(v), Y(5.5), -.3); return r }).concat(Array.from({ length: 11 }, (_, i) => i - 5).filter(v => v).map(v => { const r = new Ray('#7f9bff', .05, net); r.set(X(-6.5), Y(v), X(6.5), Y(v), -.3); return r })), axes = [0, 1].map(k => { const r = new Ray('#9fc3ff', .16, net); if (k) r.set(0, Y(-5.5), 0, Y(5.75), -.28); else r.set(X(-6.7), OY, X(6.85), OY, -.28); return r })
  thin.forEach(r => { r.m.material.opacity = .3 }); const word = (s: string, x: number, y: number, cls: string) => { const t = st.tag(cls); t.at.set(x, y, -.2); t.set(s); return t }
  for (let v = -6; v <= 6; v++) if (v) word(num(v), X(v), OY - .3, 'dn'); for (let v = -5; v <= 5; v++) if (v) word(num(v), -.32, Y(v), 'dn'); word('x', X(6.75), OY + .42, 'dn ax'); word('y', .42, Y(5.5), 'dn ax')

  /* ---- the pilot: Iks on a platform, Igrek above him, two trails, the point ---- */
  const M = L.scene.clone(true); dress(M, st.U); const src = M.getObjectByName('LDrone') as Object3D; src.removeFromParent(); src.position.set(0, 0, 0); src.updateMatrixWorld(true); src.traverse(o => { const m = (o as Mesh).material as MeshStandardMaterial | undefined; if (m && !/^led/.test(m.name)) { m.emissive = new Color('#9db4ff'); m.emissiveIntensity = /gloss/.test(m.name) ? .42 : .3 } })
  const [iks, igr] = await Promise.all([hero('iks', st, .74), hero('igrek', st, .7)]), pad = src.clone(true), torch = [0, 1].map(() => { const l = new PointLight('#e6edff', 15, 6, 1.6); st.scene.add(l); return l }); pad.scale.set(1.8, 1.2, 1.8); st.scene.add(iks.root, igr.root, pad); iks.play('Idle'); igr.play(calm ? 'Glide' : 'Fly')
  const run = new Ray('#ff7b8d', .3, st.scene, true), up = new Ray('#57dcd9', .3, st.scene, true), here = st.tag('dn co'); let ax = 0, ay = 0, px = 0, py = 0, end = false, sad = 0

  /* ---- the swarm ---- */
  const rows = low ? 3 : 5, N = NX * rows, body = new Flock(src, N, st.scene, { cast: false }), glow = new Lights(N + 3, st.scene, st), home = (i: number) => new Vector3(-6.75 + .9 * (i % NX), .16, 6.4 - 1.1 * ((i / NX | 0) + (low ? 1 : 0)))
  const D = Array.from({ length: N }, (_, i) => ({ p: home(i), v: new Vector3(), t: home(i), h: home(i), wait: 0, k: -1, a: .25, c: new Color('#6e8df2'), to: new Color('#6e8df2') })), order = D.map((_, i) => i).sort((a, b) => Math.abs(a % NX - 7.5) - Math.abs(b % NX - 7.5)), letters = [...A].map(c => { const t = st.tag('dn pt'); t.set(c); t.on = false; return t })
  let fig = 0, count = 0, full = 0, spin = 0; const cA = new Color(), cB = new Color(), tone = (y: number, out: Color) => { const c = F[fig].c, q = Math.max(0, Math.min(1, (y + 5) / 10)) * 2; return q < 1 ? out.set(c[0]).lerp(cB.set(c[1]), q) : out.set(c[1]).lerp(cB.set(c[2]), q - 1) }
  const plan = () => {
    const f = F[fig], n = f.p.length; full = count >= n ? Math.max(full, .001) : 0; end = count >= n; const rest = end ? along(f, N - n) : []
    order.forEach((i, j) => {
      const d = D[i]; if (j < count) { if (d.k !== j) { d.k = j; d.wait = 0; d.v.set(0, 0, 0) } d.t.set(X(f.p[j][0]), Y(f.p[j][1]), 0); d.to.set('#ffffff') }
      else if (end) { const q = rest[j - n]; if (d.k !== 99) { d.k = 99; d.wait = .3 + (j - n) * .012 + Math.random() * .25 } d.t.set(X(q[0]), Y(q[1]), 0); tone(q[1], d.to) }
      else { if (d.k !== -1) { d.k = -1; d.wait = Math.random() * .5 } d.t.copy(d.h); d.to.set('#6e8df2') }
    })
  }
  st.upd.push((dt, t) => {
    if (wheel && !calm) wheel.rotation.z = -t * .12
    /* first along, then up */
    const v = (a: number, b: number, k: number) => calm ? b : Math.abs(b - a) < .004 ? b : a + Math.sign(b - a) * Math.min(Math.abs(b - a), Math.max(.4, Math.abs(b - a) * k) * dt * 2.4), was = px; px = v(px, ax, 3.4); if (Math.abs(px - ax) < .35) py = v(py, ay, 3.2); const sp = (px - was) / Math.max(dt, .001), bob = calm ? 0 : .03 * Math.sin(t * 2.2), sideX = end ? X(-5.6) : X(px), sideY = end ? 1.15 : OY
    pad.position.set(ease(pad.position.x, sideX, dt, end ? 2.4 : 40), ease(pad.position.y, sideY - .16, dt, end ? 2.4 : 40) + bob * .4, end ? .6 : .25); pad.rotation.set(0, calm ? 0 : t * .2, -sp * .03); iks.root.position.set(pad.position.x, pad.position.y + .16, pad.position.z); iks.root.rotation.y = ease(iks.root.rotation.y, end ? -.9 : sp < -.3 ? Math.PI + .5 : sp > .3 ? -.5 : -1.05, dt, 6)
    const q = end ? 5.6 : py === 0 && Math.abs(ay) < .5 ? 0 : 1, gx = q === 5.6 ? X(5.5) : X(px) + .85, gy = q === 5.6 ? 2.7 : q ? Y(py) - .1 : OY + 1.3; torch[0].position.set(iks.root.position.x + .5, iks.root.position.y + 1.3, 2.6); torch[1].position.set(igr.root.position.x - .4, igr.root.position.y + .9, 2.8); igr.root.position.set(ease(igr.root.position.x, gx, dt, end ? 2.4 : 16), ease(igr.root.position.y, gy, dt, end ? 2.4 : 16) + bob, end ? .8 : .1); igr.root.rotation.y = ease(igr.root.rotation.y, end ? Math.PI + .8 : -.75, dt, 5)
    if (sad > 0) sad -= dt; run.set(0, OY, X(px), OY, .12); up.set(X(px), OY, X(px), Y(py), .12); run.m.visible &&= !end; up.m.visible &&= !end; const w = sad > 0 && !calm ? .09 * Math.sin(sad * 40) * sad : 0; here.on = !end && Math.abs(px) + Math.abs(py) + Math.abs(ax) + Math.abs(ay) > .3; here.at.set(X(px) - .1 + w, Y(py) + .62, .3); here.set(`(${num(Math.round(px))}; ${num(Math.round(py))})`)
    glow.put(N, X(px) + w, Y(py), .2, sad > 0 ? '#ff5a47' : '#ffffff', end ? 0 : .95, 1 + (calm ? 0 : .16 * Math.sin(t * 5))); glow.put(N + 1, X(px), OY - .28, .3, '#7fe9ff', end ? 0 : .5, 1.7); glow.put(N + 2, 0, OY, 0, '#9fc3ff', end ? 0 : .5, .8)
    net.traverse(o => { const m = (o as Mesh).material as MeshStandardMaterial | undefined; if (m) { const to = axes.some(r => r.m === o) ? end ? .3 : 1 : end ? .1 : .3; m.opacity = ease(m.opacity, to, dt, 3) } })
    /* a full figure turns once like in a real show, then it only sways */
    if (full) { full += dt; const a = full - 3.2; spin = calm ? 0 : a < 0 ? 0 : a < 5.5 ? Math.PI * 2 * (() => { const z = a / 5.5; return z * z * (3 - 2 * z) })() : .3 * Math.sin((a - 5.5) * .7) } else spin = 0
    const cs = Math.cos(spin), sn = Math.sin(spin)
    D.forEach((d, i) => {
      if (d.wait > 0) d.wait -= dt; else { const K = 13, C = 6.4; d.v.x += ((d.t.x - d.p.x) * K - d.v.x * C) * dt; d.v.y += ((d.t.y - d.p.y) * K * 1.25 - d.v.y * C * 1.1) * dt; d.v.z += ((d.t.z - d.p.z) * K * .8 - d.v.z * C * .9) * dt; if (calm) { d.p.copy(d.t); d.v.set(0, 0, 0) } else d.p.addScaledVector(d.v, dt) }
      const fly = d.k >= 0, o = calm || !fly ? 0 : 1, x = d.p.x * cs + o * .03 * Math.sin(t * 1.1 + i), y = d.p.y + o * .045 * Math.sin(t * 1.7 + i * 2.1), z = d.p.z + (full ? -d.p.x * sn : 0), s = d.k >= 0 && d.k < 90 ? .62 : fly ? .4 : .46; if (full && d.k === 99) { tone((d.p.y - OY) / S + (calm ? 0 : 1.6 * Math.sin(t * 1.5 - d.p.x * .4)), cA); d.to.copy(cA) }
      d.c.lerp(d.to, Math.min(1, dt * 4)); d.a = ease(d.a, fly && d.wait <= 0 ? d.k < 90 ? 1.1 : .95 : .3 + (calm ? 0 : .12 * Math.sin(t * 2 + i * .7)), dt, 4); body.put(i, x, y, z, i * .7 + (fly ? t * .3 : 0), s, Math.max(-.5, Math.min(.5, d.v.z * .1)), Math.max(-.6, Math.min(.6, -d.v.x * .12))); glow.put(i, x, y - .02, z + .03, d.c, d.a, s * (d.k >= 0 && d.k < 90 ? 2.6 : 2.3))
      if (d.k >= 0 && d.k < 90) { const l = letters[d.k]; l.at.set(x + .42, y + .42, z); l.on = d.p.distanceTo(d.t) < 1.2 && cs > .3 }
    })
    letters.forEach((l, i) => { if (i >= count) l.on = false }); body.done(); glow.done()
  })

  /* ---- a tap on the plane ---- */
  const ray = new Raycaster(), pl = new Plane(new Vector3(0, 0, 1), 0), hit = new Vector3(), at = new Vector2(), click = (e: MouseEvent) => { const r = box.getBoundingClientRect(); at.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(at, st.cam); if (end || !ray.ray.intersectPlane(pl, hit)) return; const x = Math.round(hit.x / S), y = Math.round((hit.y - OY) / S); if (Math.abs(x) <= 6 && Math.abs(y) <= 5) tap(x, y) }; box.addEventListener('click', click)
  for (let i = 0; i < N; i++) body.tint(i, '#ffffff', /gloss/); st.size(); await st.start()
  return {
    aim(x, y) { ax = x; ay = y; st.wake() }, miss() { sad = .8; iks.once('Sad'); st.wake() },
    lit(n) { const more = n > count; count = n; plan(); if (more && !calm) { iks.once('Joy'); if (end) { iks.play('Dance') } } if (!end) iks.play('Idle'); st.wake() },
    open(k) { fig = k; count = 0; end = false; full = 0; plan(); iks.play('Idle'); st.wake() }, dispose() { box.removeEventListener('click', click); st.dispose() }
  }
}
