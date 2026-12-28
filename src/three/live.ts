import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, DoubleSide, Group, InstancedBufferAttribute, InstancedMesh, LineBasicMaterial, LineSegments, Matrix4, Mesh, MeshStandardMaterial, Object3D, PlaneGeometry, Points, ShaderMaterial, Vector3, type Fog } from 'three'
import type { CityId } from '../data/items'
import { pieces, Swarm, type Box, type Form, type Guest } from '../live/swarm'
import { showOf, WAYS } from './cities'
import { drive, Flock, things } from './flock'
import { screen } from './screen'
import { dot, salute } from './life'
import { dress, gltf, halos, HILL, Line3, peaks, Stage, still, weak } from './stage'

/** The sky of the live quiz: a city at night and above it the drones of the class. `free` tells which part of the canvas the panels leave open, in pixels. */
export interface LiveSky { people(L: Guest[]): void; form(f: Form): void; hop(no: number): void; fire(): void; size(): void; rest(on: boolean): void; dispose(): void }
const FOV = 34, D = 17, EYE = 3.1, LOOK = 5, Z = 2.4
const num = (v: number) => String(v).replace('-', '−').replace('.', ',')

export async function mountLive(box: HTMLElement, id: CityId, free: () => { l: number; r: number; t: number; b: number }): Promise<LiveSky> {
  const low = weak(), calm = still(), [g, L] = await Promise.all([gltf('city_' + id), gltf('live')]), st = new Stage(box, { pos: [.6, EYE, D], look: [0, LOOK, 0], fov: FOV, shadow: 9, air: 'night' }); st.sway = .025; (st.scene.fog as Fog).far = 60
  const root = g.scene.clone(true); dress(root, st.U); peaks(root, st, .8 * HILL[id]); const dry = root.getObjectByName('Dry'); if (dry && id === 'moynoq') dry.visible = true; st.scene.add(root); screen(id, root, st); root.updateMatrixWorld(true); const H = halos(root, st.U); st.scene.add(H.P); st.upd.push(() => H.upd()); st.setNight(1)
  const add = new Group(); st.scene.add(add); if (WAYS[id].length) drive(add, st, await things(st), WAYS[id])

  /* ---- the frame of the sky follows the panels ---- */
  const sw = new Swarm(low ? 48 : 72, calm); let u = 1                                             // u: units of the scene in one pixel at the plane of the drones
  st.onSize = (w, h) => {
    const f = free(), dist = D - Z; u = 2 * dist * Math.tan(FOV * Math.PI / 360) / h; const cx = (f.l + f.r) / 2; st.cam.setViewOffset(w, h, w / 2 - cx, 0, w, h)
    /* the city takes about three units above the ground, the drones stay over it */
    const mid = EYE + (LOOK - EYE) * dist / D, y = (py: number) => mid + (h / 2 - py) * u, base = Math.max(y(f.b) + .3, .7), top = y(f.t) - .5, half = (f.r - f.l) * u / 2 - .5
    const B: Box = { l: -half, r: half, b: Math.min(base, top - 2.4), t: top }; sw.wide = Math.max(2, Math.floor((f.r - f.l) / 142)); sw.size(B); plot()
  }

  /* ---- drones, their light and their names ---- */
  const M = L.scene.clone(true); dress(M, st.U); const node = (n: string) => { const o = M.getObjectByName(n)!; o.removeFromParent(); o.position.set(0, 0, 0); o.updateMatrixWorld(true); return o }, MAX = 64, dn = node('LDrone'); dn.traverse(o => { const m = (o as Mesh).material as MeshStandardMaterial | undefined; if (m && !/^led/.test(m.name)) { m.emissive = new Color('#9db4ff'); m.emissiveIntensity = /gloss/.test(m.name) ? .42 : .3 } }); const body = new Flock(dn, MAX + sw.spare, st.scene, { cast: false }), N = MAX + sw.spare
  for (let i = 0; i < N; i++) body.tint(i, '#ffffff', /gloss/)
  const gp = new BufferAttribute(new Float32Array(N * 3), 3), gc = new BufferAttribute(new Float32Array(N * 4), 4), gg = new BufferGeometry(); gg.setAttribute('position', gp); gg.setAttribute('aC', gc); const uPx = { value: 1 }
  const glow = new Points(gg, new ShaderMaterial({ uniforms: { uPx, uM: { value: dot() } }, transparent: true, depthWrite: false, blending: AdditiveBlending, vertexShader: 'uniform float uPx; attribute vec4 aC; varying vec4 vC; void main() { vec4 v = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * v; vC = aC; gl_PointSize = (.55 + 1.05 * min(aC.a, 1.7)) * uPx / -v.z; }', fragmentShader: 'uniform sampler2D uM; varying vec4 vC; void main() { float d = texture2D(uM, gl_PointCoord).a; gl_FragColor = vec4(vC.rgb * d * .95 + vec3(1.) * pow(d, 14.) * .9, d * min(1., vC.a)); }' })); glow.frustumCulled = false; glow.userData.own = true; glow.renderOrder = 4; st.scene.add(glow)
  const names = new Map<number, ReturnType<Stage['tag']>>(), paint = new Map<number, string>()

  /* ---- the graph: a tube of light, its grid and numbers ---- */
  const tubes = [0, 1].map(() => { const core = new Line3(150, .05, '#c5f04a', 7, 1.3), rim = new Line3(150, .1, '#2353f0', 7, .6), m = rim.mesh.material as MeshStandardMaterial; m.transparent = true; m.opacity = .55; for (const l of [core, rim]) { l.mesh.castShadow = false; l.mesh.visible = false; st.scene.add(l.mesh) } return { core, rim } })
  let net: LineSegments | null = null, tagN: ReturnType<Stage['tag']>[] = []
  function plot() {
    if (net) { st.scene.remove(net); net.geometry.dispose(); net = null } tagN.forEach(q => { q.el.remove(); st.tags.splice(st.tags.indexOf(q), 1) }); tagN = []; const F = sw.form, f = sw.fn; if (!f || F.k !== 'plot') return
    const P: number[] = [], C: number[] = [], seg = (x0: number, y0: number, x1: number, y1: number, k: number) => { const a = sw.at(f, x0, y0), b = sw.at(f, x1, y1); P.push(a[0], a[1], Z - .35, b[0], b[1], Z - .35); for (let i = 0; i < 2; i++) C.push(.42 * k, .58 * k, 1 * k) }, [x0, x1] = f.x, [y0, y1] = f.y, sx = x1 - x0 > 16 ? 5 : x1 - x0 > 13 ? 2 : 1, sy = y1 - y0 > 18 ? 4 : 2
    for (let x = Math.ceil(x0 / sx) * sx; x <= x1; x += sx) seg(x, y0, x, y1, x ? .2 : 1); for (let y = Math.ceil(y0 / sy) * sy; y <= y1; y += sy) seg(x0, y, x1, y, y ? .2 : 1)
    const q = new BufferGeometry(); q.setAttribute('position', new BufferAttribute(new Float32Array(P), 3)); q.setAttribute('color', new BufferAttribute(new Float32Array(C), 3)); net = new LineSegments(q, new LineBasicMaterial({ vertexColors: true, transparent: true, blending: AdditiveBlending, depthWrite: false, fog: false, toneMapped: false })); net.frustumCulled = false; net.userData.own = true; st.scene.add(net)
    const say = (x: number, y: number, s: string, c = 'lvn') => { const t = st.tag(c), a = sw.at(f, x, y); t.at.set(a[0], a[1], Z - .3); t.set(s); tagN.push(t) }; for (const x of F.s.xs) if (x) say(x, 0, num(x), 'lvn lvx'); for (let y = Math.ceil(y0 / sy) * sy; y <= y1; y += sy) if (y && y > y0 && y < y1) say(0 < x0 ? x0 : 0, y, num(y), 'lvn lvy')
  }

  /* ---- columns of light for the race, towers for the winners ---- */
  const pg = new PlaneGeometry(1, 1); pg.translate(0, .5, 0); const beam = new InstancedMesh(pg, new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending, vertexShader: 'varying vec2 vU; varying vec3 vC; attribute vec3 aT; void main() { vU = uv; vC = aT; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 vU; varying vec3 vC; void main() { float a = pow(vU.y, 1.4) * smoothstep(.5, .1, abs(vU.x - .5)); gl_FragColor = vec4(vC, a * .62); }' }), MAX), at = new InstancedBufferAttribute(new Float32Array(MAX * 3), 3); pg.setAttribute('aT', at); beam.frustumCulled = false; beam.userData.own = true; beam.visible = false; st.scene.add(beam)
  const sh = node('PodShaft'); sh.traverse(o => { const m = o as Mesh; if (!m.isMesh || !/^fac/.test((m.material as MeshStandardMaterial).name)) return; const a = m.material as MeshStandardMaterial, b = a.clone(); b.onBeforeCompile = a.onBeforeCompile; b.customProgramCacheKey = () => a.customProgramCacheKey() + 'T'; b.defines = { ...b.defines, FL_TALL: '' }; m.material = b }); const pod = { sh: new Flock(sh, 3, st.scene), cr: new Flock(node('PodCrown'), 3, st.scene), ba: new Flock(node('PodBase'), 3, st.scene) }, ph = [0, 0, 0], pv = [0, 0, 0]

  /* ---- one step ---- */
  const c = new Color(), m4 = new Matrix4(), v3 = new Vector3(), s3 = new Vector3(), q0 = new Object3D().quaternion; let T = 0, drawn = -1, key = ''
  st.upd.push((dt, t) => {
    st.U.uCloud.value = .12; uPx.value = st.ren.domElement.height / (2 * Math.tan(FOV * Math.PI / 360)); sw.step(dt); T += dt; const F = sw.form, k = Math.min(1.15, Math.max(.62, 17 * u * 1.6)), live = sw.G.length
    for (let i = 0; i < N; i++) {
      const q = i < MAX ? sw.G[i] : sw.H[i - MAX]; if (!q) { body.put(i, 0, -99, 0, 0, .0001); gc.setW(i, 0); gp.setXYZ(i, 0, -99, 0); continue }
      const o = calm ? 0 : 1, by = o * .055 * Math.sin(t * 1.7 + q.no * 2.1), bx = o * .035 * Math.sin(t * 1.1 + q.no), z = Z + q.z, s = q.s * (q.me ? .56 : .34) * k; body.put(i, q.x + bx, q.y + by, z, q.no * .7 + (q.me ? 0 : t * .3), s, Math.max(-.5, Math.min(.5, q.vz * .12)), Math.max(-.6, Math.min(.6, -q.vx * .13)))
      const col = sw.col(q); if (paint.get(i) !== col) { paint.set(i, col); body.tint(i, col, /gloss/) } c.set(col); gp.setXYZ(i, q.x + bx, q.y + by - .04, z + .02); const tw = q.me ? 1 : .75 + .25 * Math.sin(t * 3 + q.no * 1.9); gc.setXYZW(i, c.r, c.g, c.b, q.g * q.s * tw * k)
      if (q.me) { let n = names.get(q.no); if (!n) { n = st.tag('lvg'); names.set(q.no, n) } const nm = q.lab || q.n, txt = q.sub ? `${nm} · ${q.sub}` : nm; n.set(txt); n.on = q.say && q.s > .4; n.at.set(q.x + bx, q.y + by - .3 * q.s * k, z) }
    }
    body.done(); gp.needsUpdate = gc.needsUpdate = true; for (const { m } of body.L) if (m.instanceColor) m.instanceColor.needsUpdate = true
    if (names.size > live) { const on = new Set(sw.G.map(q => q.no)); for (const [no, n] of names) if (!on.has(no)) { n.el.remove(); st.tags.splice(st.tags.indexOf(n), 1); names.delete(no) } }
    /* the graph grows from left to right */
    const f = sw.fn, want = f && (F.k === 'graph' || F.k === 'plot') ? sw.line : 0
    if (want !== drawn || key !== F.k) { drawn = want; key = F.k; const P = f && want > .01 ? pieces(f) : [], X = f ? f.x[0] + (f.x[1] - f.x[0]) * want : 0; tubes.forEach(({ core, rim }, i) => { const p = P[i], on = !!p && X > p[0] + .02; core.mesh.visible = rim.mesh.visible = on; if (!on || !f) return; const e = Math.min(p[1], X), pt = (z: number) => (q: number): [number, number, number] => { const x = p[0] + (e - p[0]) * q, a = sw.at(f, x, f.f(x)); return [a[0], a[1], z] }; core.set(pt(Z - .1)); rim.set(pt(Z - .22)) }) }
    beam.visible = F.k === 'race'; if (beam.visible) { sw.G.forEach((q, i) => { const w = q.say ? .34 : .16; m4.compose(v3.set(q.x, 1.4, Z + q.z - .1), q0, s3.set(w, Math.max(.01, q.y - 1.4), 1)); beam.setMatrixAt(i, m4); c.set(q.c); at.setXYZ(i, c.r, c.g, c.b) }); beam.count = Math.min(MAX, live); beam.instanceMatrix.needsUpdate = at.needsUpdate = true }
    const P = F.k === 'podium' ? sw.peak : []; for (let i = 0; i < 3; i++) { const q = P[i], to = q && (calm || sw.since > .5 + (2 - i) * .8) ? q[1] - .72 : 0; if (calm) ph[i] = to; else { pv[i] += ((to - ph[i]) * 26 - pv[i] * 8) * dt; ph[i] = Math.max(0, ph[i] + pv[i] * dt) } const x = q ? q[0] : [0, -2.7, 2.7][i], s = ph[i] > .04 ? 1 : 0; pod.sh.tall(i, x, 0, Z + 1.2, s, ph[i]); pod.cr.tall(i, x, ph[i], Z + 1.2, s, s); pod.ba.tall(i, x, 0, Z + 1.2, s, s) } for (const p of [pod.sh, pod.cr, pod.ba]) p.done()
  })
  st.size(); await st.start()
  return {
    people(P) { sw.people(P.slice(0, MAX)); st.wake() }, form(f) { sw.set(f); if (f.k === 'plot') plot(); else if (net || tagN.length) plot(); st.wake() }, hop: no => sw.hop(no), fire() { if (!calm) { const s = showOf(id); s.z = -1; s.pts = s.pts.map(([x, y]) => [x * 1.6, y * 1.25 + 2] as [number, number]); void salute(add, st, s) } },
    size: () => st.size(), rest(on) { box.style.visibility = on ? 'hidden' : ''; if (!on) st.wake() }, dispose: () => st.dispose()
  }
}
