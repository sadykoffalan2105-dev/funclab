import { AdditiveBlending, CanvasTexture, CircleGeometry, Color, CylinderGeometry, DoubleSide, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Quaternion, SRGBColorSpace, Shape, ShapeGeometry, Vector3 } from 'three'
import { ARAL } from '../data/cities'
import type { CityId } from '../data/items'
import { Line3, Stage, hero, still } from './stage'
import { dot } from './life'

/** graph of the city behind the dancers: x from -1 to 1, value from 0 to 1; pieces are separate branches */
const G: Record<CityId, [(x: number) => number, number, number][]> = {
  toshkent: [[x => .5 + .5 * Math.sin(x * 4), -1, 1]], margilon: [[x => (x + 1) / 2, -1, 1]], raboti: [[x => .2 + .35 * (x + 1), -1, 1]], urganch: [[x => .5 + .062 / x, -1, -.124], [x => .5 + .062 / x, .124, 1]], buxoro: [[x => Math.abs(x), -1, 1]],
  xiva: [[x => Math.sqrt(x + .6) / 1.265, -.6, 1]], samarqand: [[x => 1 - x * x, -1, 1]], shahrisabz: [[x => (x ** 3 + 1) / 2, -1, 1]], moynoq: [[x => { const q = 1960 + 27 * (x + 1); let i = 1; while (i < ARAL.length - 1 && ARAL[i][0] < q) i++; const [a, b] = [ARAL[i - 1], ARAL[i]]; return (a[1] + (b[1] - a[1]) * (q - a[0]) / (b[0] - a[0])) / 68 }, -1, 1]]
}

/** the evening behind the stage; it is part of the picture, so that the soft lights stay warm */
function evening() { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d')!, g = x.createRadialGradient(128, 118, 8, 128, 118, 190); g.addColorStop(0, '#3f78f0'); g.addColorStop(.5, '#0c40b8'); g.addColorStop(1, '#021a66'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); const m = new CanvasTexture(c); m.colorSpace = SRGBColorSpace; return m }
/** the painted plate is a stage: petals, dots and a gold rim, all pieces are glazed */
function paint() {
  const c = document.createElement('canvas'), R = 512; c.width = c.height = R * 2; const x = c.getContext('2d')!; x.translate(R, R); const disc = (r: number, f: string) => { x.beginPath(); x.arc(0, 0, r, 0, 7); x.fillStyle = f; x.fill() }
  disc(R, '#1a3a9c'); disc(R * .93, '#ffffff'); disc(R * .915, '#12a0a6'); disc(R * .9, '#fbfaf4')
  for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; x.beginPath(); x.arc(Math.cos(a) * R * .965, Math.sin(a) * R * .965, 7, 0, 7); x.fillStyle = '#fff'; x.fill() }
  const petal = (r0: number, r1: number, w: number, f: string, l?: string) => { for (let i = 0; i < 16; i++) { x.save(); x.rotate(i / 16 * Math.PI * 2); x.beginPath(); x.moveTo(0, -r0); x.bezierCurveTo(w, -r0 - (r1 - r0) * .35, w, -r0 - (r1 - r0) * .75, 0, -r1); x.bezierCurveTo(-w, -r0 - (r1 - r0) * .75, -w, -r0 - (r1 - r0) * .35, 0, -r0); x.fillStyle = f; x.fill(); if (l) { x.lineWidth = 9; x.strokeStyle = l; x.stroke() } x.restore() } }
  petal(R * .55, R * .88, 62, '#ffffff', '#1a3a9c'); petal(R * .6, R * .82, 36, '#f2ac2a'); petal(R * .64, R * .77, 17, '#cb2840'); disc(R * .555, '#12a0a6'); disc(R * .54, '#ffffff'); disc(R * .52, '#1a3a9c')
  for (const [s, f] of [[.5, '#0c7d85'], [.4, '#ffffff'], [.375, '#1a3a9c'], [.26, '#f2ac2a'], [.23, '#1a3a9c']] as [number, string][]) { x.fillStyle = f; x.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 8 * Math.PI, r = R * s * (i % 2 ? .77 : 1); x.lineTo(Math.cos(a) * r, Math.sin(a) * r) } x.fill() }
  const m = new CanvasTexture(c); m.colorSpace = SRGBColorSpace; m.anisotropy = 8; return m
}

export async function mountParty(box: HTMLElement, id: CityId): Promise<() => void> {
  const calm = still(), st = new Stage(box, { pos: [0, 3.5, 10.6], look: [0, 1.62, 0], fov: 32, fitW: 6.1, shadow: 4.6 }); st.scene.background = evening(); st.sway = .09; st.sun.position.set(-4, 10, 6); let dead = false
  const own = <T extends Mesh>(m: T) => { m.userData.own = true; return m }, plate = new Group(); st.scene.add(plate)
  const top = own(new Mesh(new CircleGeometry(2.9, 72), new MeshStandardMaterial({ map: paint(), roughness: .2 }))); top.rotation.x = -Math.PI / 2; top.position.y = .002; top.receiveShadow = true; const rim = own(new Mesh(new CylinderGeometry(2.9, 2.35, .3, 72, 1, true), new MeshStandardMaterial({ color: '#1a3a9c', roughness: .25 }))); rim.position.y = -.15; plate.add(top, rim)
  /* the graph with soft light behind it */
  const glow = own(new Mesh(new PlaneGeometry(9, 7), new MeshBasicMaterial({ map: dot(), color: '#ffd98a', transparent: true, opacity: .5, depthWrite: false, blending: AdditiveBlending }))); glow.position.set(0, 2.1, -2.2); st.scene.add(glow)
  const L = G[id].map(([f, a, b]) => ({ f, a, b, l: new Line3(120, .062, '#ffc247', 10, .55) })), put = (k: number) => L.forEach(({ f, a, b, l }) => l.set(t => { const x = a + (b - a) * t * k; return [x * 2.5, .55 + f(x) * 2.75, -1.35] })); L.forEach(q => { q.l.mesh.castShadow = false; st.scene.add(q.l.mesh) }); put(calm ? 1 : .001)
  const bar = new MeshStandardMaterial({ color: '#7d94d8', roughness: .5 }), ox = own(new Mesh(new CylinderGeometry(.022, .022, 5.5, 8), bar)), oy = own(new Mesh(new CylinderGeometry(.022, .022, 3.5, 8), bar)); ox.rotation.z = Math.PI / 2; ox.position.set(0, .55, -1.45); oy.position.set(id === 'margilon' || id === 'raboti' || id === 'moynoq' ? -2.5 : id === 'urganch' ? 0 : id === 'xiva' ? -1.5 : 0, 2.05, -1.45); if (id === 'urganch' || id === 'shahrisabz') ox.position.y = 1.925; st.scene.add(ox, oy)
  const m4 = new Matrix4(), Q = new Quaternion(), ax = new Vector3(), p = new Vector3(), one = new Vector3(1, 1, 1)
  const [iks, igr] = await Promise.all([hero('iks', st, 1.02), hero('igrek', st, .96)]); if (dead) throw 0
  iks.root.position.set(-.95, 0, .35); iks.root.rotation.y = -Math.PI / 2 + .35; plate.add(iks.root); st.scene.add(igr.root); igr.root.position.set(1.5, 2.5, .3); igr.root.rotation.y = -Math.PI * .78; iks.play(calm ? 'Idle' : 'Dance'); igr.play(calm ? 'Glide' : 'Fly'); const last = G[id][G[id].length - 1], tip = (q: number) => { const x = last[1] + (last[2] - last[1]) * q; return p.set(x * 2.5, .95 + last[0](x) * 2.75, -.95) }; let sat = false; if (calm) { iks.speed(0); igr.speed(0) }
  /* tiles in the air */
  const N = calm ? 0 : 84, sh = new Shape(); for (let i = 0; i < 16; i++) { const a = i / 8 * Math.PI, r = i % 2 ? .073 : .1; sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r) } const im = own(new InstancedMesh(new ShapeGeometry(sh), new MeshStandardMaterial({ roughness: .3, side: DoubleSide }), Math.max(1, N))), cols = ['#1a3a9c', '#12a0a6', '#f2ac2a', '#cb2840', '#ffffff'].map(c => new Color(c)); im.count = N; im.frustumCulled = false; im.castShadow = false
  const V = Array.from({ length: N }, (_, i) => ({ x: (Math.random() - .5) * 6.4, y: Math.random() * 6, z: (Math.random() - .7) * 4.4, v: .5 + Math.random() * .6, a: Math.random() * 6, w: 1.5 + Math.random() * 3, u: new Vector3(Math.random() - .5, Math.random() - .5, Math.random() - .5).normalize(), c: im.setColorAt(i, cols[i % 5]) })); if (N) st.scene.add(im)
  let T = 0, k = calm ? 1 : 0; st.upd.push((dt, t) => {
    T += dt; if (k < 1 && T > .5) { k = Math.min(1, k + dt / 1.5); put(Math.max(.001, k * k * (3 - 2 * k))) } if (calm) return;
    /* Igrek draws the graph, then flies back to Iks and clatters with joy */
    if (T < 2.3) { tip(k * k * (3 - 2 * k)); igr.root.position.copy(p); if (T > .55 && k < 1) igr.root.rotation.y = -.35 } else { p.set(1.45 + Math.sin(t * .9) * .22, 2.35 + Math.sin(t * 1.7) * .12, .35); igr.root.position.lerp(p, Math.min(1, dt * 1.7)); const w = -Math.PI * .78 - igr.root.rotation.y; igr.root.rotation.y += w * Math.min(1, dt * 2.6); if (!sat && T > 3.6) { sat = true; igr.play('Clap', .4) } }
    plate.rotation.y = Math.sin(t * .5) * .16; (glow.material as MeshBasicMaterial).opacity = .42 + .1 * Math.sin(t * 2.2)
    for (let i = 0; i < N; i++) { const q = V[i]; q.y -= q.v * dt; q.a += q.w * dt; if (q.y < -.4) q.y = 5.6; im.setMatrixAt(i, m4.compose(p.set(q.x + Math.sin(t + i) * .14, q.y, q.z), Q.setFromAxisAngle(ax.copy(q.u), q.a), one)) } im.instanceMatrix.needsUpdate = true
  })
  st.size(); await st.start();
  return () => { dead = true; st.dispose() }
}
