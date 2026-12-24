import { BufferAttribute, BufferGeometry, Color, Fog, Group, LineBasicMaterial, LineSegments, Mesh, MeshStandardMaterial, BoxGeometry, PlaneGeometry, ShadowMaterial } from 'three'
import { Stage, Line3, ease, gltf, hero, shade, still, weak } from './stage'

export type HeroF = { f: (x: number) => number; tex: string }
/** Main scene: Iks walks along the x axis, Igrek flies at the height f(x), the graph is drawn behind them. */
export async function mountHero(box: HTMLElement, on: (x: number, y: number) => void) {
  const nar = box.clientWidth < 700, BG = 0x0436a7, st = new Stage(box, { pos: [0, 4.3, 14.2], look: [0, 2.5, 0], fov: 32, fitW: nar ? 8.6 : 13.4, shadow: 9.5 }); st.scene.fog = new Fog(BG, 15, 44); st.sun.position.set(-5, 13, 8)
  const lines: number[] = []; for (let i = -40; i <= 40; i++) lines.push(i, 0, 24, i, 0, -40); for (let j = -40; j <= 24; j++) lines.push(-40, 0, j, 40, 0, j)
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(lines), 3)); const grid = new LineSegments(g, new LineBasicMaterial({ color: new Color('#5f86e6'), transparent: true, opacity: .55 })); grid.position.y = -.01; st.scene.add(grid)
  const sh = new Mesh(new PlaneGeometry(90, 90), new ShadowMaterial({ color: 0x011a5c, opacity: .5 })); sh.rotation.x = -Math.PI / 2; sh.receiveShadow = true; sh.position.y = -.015; st.scene.add(sh)
  const wm = new MeshStandardMaterial({ color: '#ffffff', roughness: .5 }), ax = new Group(); const bar = new Mesh(new BoxGeometry(80, .035, .07), wm); ax.add(bar)
  for (let i = -30; i <= 30; i++) { const t = new Mesh(new BoxGeometry(.045, .035, i % 5 ? .26 : .5), wm); t.position.x = i; ax.add(t) } st.scene.add(ax)
  const [iks, igr] = await Promise.all([hero('iks', st, .86), hero('igrek', st, .86)]); st.scene.add(iks.root, igr.root); igr.play('Fly'); iks.play('Walk')
  const trail = new Line3(150, .07, '#e02745', 8, .3), ghost = new Line3(120, .016, '#ffffff', 5, .4), thread = new Line3(2, .012, '#ffc24a', 5, .8); (ghost.mesh.material as MeshStandardMaterial).transparent = true; (ghost.mesh.material as MeshStandardMaterial).opacity = .4; ghost.mesh.castShadow = thread.mesh.castShadow = false; st.scene.add(trail.mesh, ghost.mesh, thread.mesh)
  const tx = st.tag('x'), ty = st.tag('y'); const X = 6
  let F: HeroF = { f: Math.abs, tex: '' }, old = F.f, mixF = 1, x = -5.4, dir = 1, want: number | null = null, y = 5, idle = 0, a = x, b = x, joy = 0
  const f = (q: number) => { const p = old(q), n = F.f(q); return isFinite(p) && isFinite(n) ? p + (n - p) * mixF : n }
  const redraw = () => {
    const lo = isFinite(f(-X)) ? -X : Math.max(-X, 0); ghost.set(t => { const q = lo + (X - lo) * t; return [q, f(q), 0] }); const s = Math.max(lo, a), e = Math.max(s + .001, b); trail.set(t => { const q = s + (e - s) * t; return [q, f(q), 0] }); trail.mesh.visible = e - s > .05
  }
  const cities = async () => { const L: [string, number, number, number][] = nar || weak() ? [['samarqand', .4, -8.4, .95]] : [['xiva', -7.6, -8.4, 1.05], ['samarqand', 0, -9.6, 1.15], ['buxoro', 7.8, -8.4, 1.05]]; for (const [n, px, pz, s] of L) { const m = (await gltf('city_' + n)).scene.clone(true); shade(m); m.traverse(o => { const q = (o as Mesh).material as MeshStandardMaterial | undefined; if (q) q.fog = false }); m.position.set(px, 0, pz); m.scale.setScalar(s); st.scene.add(m); m.traverse(o => { if (o.name === 'TowerBody') o.scale.y = 3.1; if (o.name === 'TowerTop') o.position.y = 3.4 }); st.wake() } }
  st.upd.push((dt, t) => {
    if (mixF < 1) { mixF = Math.min(1, mixF + dt * 1.6); redraw() }
    const px = x; idle += dt
    if (want !== null) { const d = want - x, v = Math.min(Math.abs(d) * 6, 7) * dt; x += Math.sign(d) * Math.min(Math.abs(d), v); if (idle > 6) want = null } else if (!still()) { x += dir * dt * 1.15; if (x > X - .5) { dir = -1; joy = 1.1 } if (x < -X + .5) { dir = 1; joy = 1.1 } if (joy > 0) { joy -= dt; x = px } }
    x = Math.max(-X, Math.min(X, x)); const v = dt ? (x - px) / dt : 0
    if (x < a || x > b) { a = Math.min(a, x); b = Math.max(b, x); redraw() }
    iks.root.position.set(x, .02, .75); iks.play(Math.abs(v) > .05 ? 'Walk' : joy > 0 ? 'Joy' : 'Idle'); iks.speed(Math.abs(v) > .05 ? Math.min(2.6, .75 + Math.abs(v) * .55) : 1)
    const face = Math.abs(v) > .05 ? (v > 0 ? -.35 : Math.PI + .35) : -.9; let da = face - iks.root.rotation.y; da = Math.atan2(Math.sin(da), Math.cos(da)); iks.root.rotation.y += da * Math.min(1, dt * 8)
    const val = f(x), ok = isFinite(val); y = ease(y, ok ? val : 7.6, dt, 12); const hy = Math.max(y, .15); igr.root.position.set(x, hy + .1, 0); let db = (Math.abs(v) > .05 ? (v > 0 ? -.3 : Math.PI + .3) : -.3) - igr.root.rotation.y; db = Math.atan2(Math.sin(db), Math.cos(db)); igr.root.rotation.y += db * Math.min(1, dt * 6)
    igr.root.scale.setScalar(ease(igr.root.scale.x, ok ? 1 : .001, dt, 6)); thread.mesh.visible = ok && y > 1.95; const top = Math.max(1.96, y); thread.set(q => [x, 1.92 + (top - 1.92) * q, .62 * (1 - q)])
    st.look.x = ease(st.look.x, x * (nar ? .5 : .09), dt, 2); st.pos.x = st.look.x + Math.sin(t * .13) * .5
    tx.at.set(x, -.1, 1.5); ty.at.set(x, y + 1.25, 0); ty.on = ok; on(x, val)
  })
  redraw(); st.wake(); setTimeout(() => { cities().catch(() => {}) }, 400)
  const pick = (e: PointerEvent) => { const r = box.getBoundingClientRect(), nx = ((e.clientX - r.left) / r.width * 2 - 1); const d = st.cam.position.distanceTo(st.look); want = Math.max(-X, Math.min(X, st.look.x + nx * Math.tan(st.cam.fov * Math.PI / 360) * d * st.cam.aspect)); idle = 0; st.wake() }
  let down = false; const dn = (e: PointerEvent) => { down = true; pick(e) }, mv = (e: PointerEvent) => { if (down || (e.pointerType === 'mouse' && e.buttons === 1)) pick(e) }, up = () => { down = false }
  box.addEventListener('pointerdown', dn); box.addEventListener('pointermove', mv); addEventListener('pointerup', up); box.style.touchAction = 'pan-y'
  return { st, setF(n: HeroF) { old = f.bind(null); const o = F.f; old = mixF >= 1 ? o : F.f; F = n; mixF = isFinite(old(-1)) && isFinite(n.f(-1)) ? 0 : 1; redraw(); st.wake() }, tag: (sx: string, sy: string) => { tx.set(sx); ty.set(sy) }, dispose() { removeEventListener('pointerup', up); st.dispose() } }
}
