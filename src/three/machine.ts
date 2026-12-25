import { CanvasTexture, CatmullRomCurve3, Mesh, MeshStandardMaterial, PlaneGeometry, Quaternion, SRGBColorSpace, ShadowMaterial, SphereGeometry, Sprite, SpriteMaterial, Vector3, type Object3D } from 'three'
import { dot } from './life'
import { Stage, dress, ease, gltf, still } from './stage'

/** The function machine of the laboratory. A ball with a number jumps out of the bowl into the funnel, the answer rolls down the chute into the tray.
 *  A number without an answer is thrown back: it is not in the domain. The model and its sizes: blender/fl_machine.py */
export interface MachineApi {
  /** returns the time in ms after which the answer can be seen; `none` is the word for "no answer" */
  give(x: string, y: string | null, none: string): number
  /** another machine: the tray is emptied and the body turns round */
  clear(): void
  dispose(): void
}
/** Blender (x, y, z) to the browser */
const V = (x: number, y: number, z: number) => new Vector3(x, z, -y)
const R = .25, FLOOR = .065 + R, FLY = .62, GULP = .16, WORK = .46
const BOWL = V(-2.28, .12, .56), MOUTH = V(-.62, 0, 2.52), THROAT = V(-.62, 0, 1.8), CHIM = V(.86, .18, 2.42), GATE = V(1.5, -.2, 1.5)
const WAY = new CatmullRomCurve3([[.75, -.1, 1.04], [1.18, -.1, 1.03], [1.56, -.12, .96], [2, -.34, .79], [2.24, -.8, .57], [2.16, -1.36, FLOOR]].map(([x, y, z]) => V(x, y, z)))

/** a painted wooden ball: the band shows how it rolls */
function skin(c: string) {
  const k = document.createElement('canvas'); k.width = 256; k.height = 128; const x = k.getContext('2d')!; x.fillStyle = c; x.fillRect(0, 0, 256, 128); x.fillStyle = '#fff'; x.fillRect(0, 54, 256, 20); x.fillStyle = c
  for (let i = 0; i < 14; i++) { const a = (i + .5) * 256 / 14; x.beginPath(); x.moveTo(a - 6, 64); x.lineTo(a, 57); x.lineTo(a + 6, 64); x.lineTo(a, 71); x.fill() }
  const t = new CanvasTexture(k); t.colorSpace = SRGBColorSpace; t.anisotropy = 4; return t
}

interface Ball { o: Mesh; tag: ReturnType<Stage['tag']>; to?: Vector3 }

export async function mountMachine(box: HTMLElement): Promise<MachineApi> {
  const st = new Stage(box, { pos: [1.5, 5, 11.6], look: [0, 1.12, .3], fov: 30, fitW: 6.9, turn: .55, shadow: 4.6 }), g = await gltf('machine'), root = g.scene.clone(true), calm = still(); st.sway = .04
  const wide = box.clientWidth > 470, N = wide ? 8 : 6, slot = (i: number) => V(-2.18 + i * (wide ? .53 : .72), -1.36, FLOOR)       // places in the tray
  dress(root, st.U); st.scene.add(root); const node = (n: string) => root.getObjectByName(n) as Object3D, body = node('Body'), gears = ['GearA', 'GearB', 'GearC'].map(node), needle = node('Needle'), lever = node('Lever'), coils: Object3D[] = []
  root.traverse(o => { if (/^Spring/.test(o.name) && !(o as Mesh).isMesh) coils.push(o) }); root.updateMatrixWorld(true); [...gears, needle, lever].forEach(o => body.attach(o))
  const lamps: MeshStandardMaterial[] = []; root.traverse(o => { const m = (o as Mesh).material as MeshStandardMaterial | undefined, i = m ? ['glow_CB2840', 'glow_F2AC2A', 'glow_12A0A6'].findIndex(n => m.name.startsWith(n)) : -1; if (i >= 0) lamps[i] = m! })
  const floor = new Mesh(new PlaneGeometry(16, 12), new ShadowMaterial({ color: '#0a2f4f', opacity: .2 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -.92; floor.receiveShadow = true; floor.userData.own = true; st.scene.add(floor)

  const geo = new SphereGeometry(R, 32, 20), look = { x: new MeshStandardMaterial({ map: skin('#e4304f'), roughness: .3 }), y: new MeshStandardMaterial({ map: skin('#ffc02e'), roughness: .3 }) }
  const ball = (k: 'x' | 'y', s: string, at: Vector3): Ball => { const o = new Mesh(geo, look[k]); o.castShadow = o.receiveShadow = true; o.position.copy(at); o.rotation.set(.5, 0, .35); st.scene.add(o); const tag = st.tag('num3'); tag.set(s); tag.at = o.position; return { o, tag } }
  const untag = (t: Ball['tag']) => { const i = st.tags.indexOf(t); if (i >= 0) st.tags.splice(i, 1); t.el.remove() }, gone = (b: Ball) => { st.scene.remove(b.o); untag(b.tag) }

  // short jobs that run frame by frame, in real time
  const jobs = new Set<(d: number) => void>(); let last = 0, dead = false
  const run = (s: number, f: (k: number, d: number) => void) => new Promise<void>(ok => { let t = 0; const j = (d: number) => { t += d; const k = Math.min(1, t / s); f(k, d); if (k === 1) { jobs.delete(j); ok() } }; jobs.add(j) })
  const q = new Quaternion(), ax = new Vector3(), dv = new Vector3(), pt = new Vector3()
  const roll = (o: Object3D, p: Vector3) => { dv.copy(p).sub(o.position); const l = dv.length(); if (l > 1e-5) o.quaternion.premultiply(q.setFromAxisAngle(ax.set(dv.z, 0, -dv.x).normalize(), l / R)); o.position.copy(p) }

  // the body on its springs, power, lamps, needle, steam
  let p = 0, v = 0, power = 0, busy = 0, bad = 0, good = 0, pull = 0, spin = 0, next = 0, idle = 2.4
  const puffs = Array.from({ length: calm ? 0 : 18 }, () => { const s = new Sprite(new SpriteMaterial({ map: dot(), transparent: true, depthWrite: false, opacity: 0 })); s.visible = false; s.renderOrder = 3; st.scene.add(s); return { s, t: 9, k: 1, v: new Vector3() } }); let pi = 0
  const puff = (n: number, c: string, k = 1) => { for (let i = 0; i < n && puffs.length; i++) { const f = puffs[pi++ % puffs.length]; f.t = -i * .09; f.k = k; f.s.material.color.set(c); f.s.position.copy(CHIM); f.v.set((Math.random() - .3) * .5, 1 + Math.random() * .5, (Math.random() - .5) * .3) } }
  st.upd.push((_, t) => {
    const d = last ? Math.min(.25, t - last) : 0; last = t; for (const j of [...jobs]) j(d)
    for (let i = 0, h = d / 4; i < 4; i++) { v += (-p * 230 - v * 8.5) * h; p += v * h }
    power = ease(power, busy > 0 ? 1 : 0, d, busy > 0 ? 9 : 3.2); bad = Math.max(0, bad - d); good = Math.max(0, good - d); const w = calm ? 0 : power, shake = w * (bad ? 2.4 : 1)
    body.scale.set(1 + p * .45, 1 - p, 1 + p * .45); body.position.y = .36 - p * .55 + (calm ? 0 : Math.sin(t * 1.9) * .006); body.rotation.z = Math.sin(t * 43) * .007 * shake; body.rotation.x = Math.sin(t * 37 + 1) * .005 * shake; body.rotation.y = spin * Math.PI * 2; coils.forEach(c => { c.scale.y = Math.max(.4, 1 - p * 1.9) })
    if (!calm) { const s = d * (.22 + 7.5 * power); gears[0].rotation.z -= s; gears[1].rotation.z += s * 1.4; gears[2].rotation.z += s * 2 }
    lamps.forEach((m, i) => { m.emissiveIntensity = ease(m.emissiveIntensity, bad ? i ? .1 : 3.2 : good ? i === 2 ? 3 : .2 : busy > 0 && Math.sin(t * 13 - i * 2.1) > .1 ? 2.6 : .4, d, 16) })
    needle.rotation.z = ease(needle.rotation.z, bad ? -1.12 : busy > 0 ? -.45 + .3 * Math.sin(t * 19) : .95 + (calm ? 0 : .05 * Math.sin(t * 2.3)), d, 9); lever.rotation.z = pull * .85
    for (const f of puffs) if (f.t < 1.7) { f.t += d; const k = Math.max(0, f.t / 1.7); f.s.visible = f.t > 0 && k < 1; if (f.s.visible) { f.s.position.addScaledVector(f.v, d); f.v.multiplyScalar(1 - d * .9); f.s.scale.setScalar(f.k * (.2 + .62 * k)); f.s.material.opacity = .9 * Math.min(1, k * 7) * (1 - k) } }
    if (!calm && (idle -= d) < 0) { idle = 3.4 + Math.random() * 2; puff(2, '#ffffff', .7) }
    for (const b of row) if (b.to) { const s = b.to.x - b.o.position.x; if (Math.abs(s) > .002) roll(b.o, pt.copy(b.o.position).setX(b.o.position.x + Math.sign(s) * Math.min(Math.abs(s), Math.max(.12, Math.min(3.6, Math.abs(s) * 4.6)) * d))) }
  })

  const row: Ball[] = [], leave = (b: Ball) => { b.tag.on = false; run(.24, k => b.o.scale.setScalar(1 - k)).then(() => gone(b)) }
  /** the ball takes the next place in the tray; a full tray lets the oldest one go */
  const seat = (b: Ball) => { if (row.length >= N) { leave(row.shift()!); row.forEach((r, i) => { r.to = slot(i) }) } row.push(b); b.to = slot(row.length - 1) }
  const arc = (b: Ball, a: Vector3, e: Vector3, h: number, s: number) => run(s, (k, d) => { b.o.position.lerpVectors(a, e, k); b.o.position.y += 4 * h * k * (1 - k); b.o.rotation.z -= d * 6 * Math.sign(e.x - a.x); b.o.scale.setScalar(Math.min(1, .75 + k)) })
  const flash = (s: string) => { const t = st.tag('num3 none'); t.set(s); t.at = GATE.clone(); setTimeout(() => { t.on = false; st.wake(); setTimeout(() => untag(t), 300) }, 1500) }
  async function feed(x: string, y: string | null, none: string) {
    const b = ball('x', x, BOWL); await arc(b, BOWL, MOUTH, 1.2, FLY); await run(GULP, k => { b.o.position.lerpVectors(MOUTH, THROAT, k); b.o.scale.setScalar(1 - .4 * k); if (k > .35) b.tag.on = false }); b.o.visible = false
    busy++; v += 1.9; run(.13, k => { pull = k }).then(() => run(.55, k => { pull = 1 - k * k * (3 - 2 * k) })); puff(4, '#ffffff'); await run(WORK, () => {}); if (dead) return
    if (y === null) {
      bad = 1.3; v -= 2.4; puff(8, '#4b5688', 1.35); flash(none); b.o.visible = true; b.tag.on = true; await run(.14, k => { b.o.position.lerpVectors(THROAT, MOUTH, k); b.o.scale.setScalar(.6 + .4 * k) }); await arc(b, MOUTH, BOWL, 1.1, .7); gone(b); busy--; return
    }
    gone(b); good = .7; v -= 1.1; const o = ball('y', y, WAY.getPointAt(0)); o.tag.on = false; run(.25, () => {}).then(() => { busy-- })
    await run(.86, k => { const u = .42 * k + .58 * k * k; roll(o.o, WAY.getPointAt(u, pt)); o.tag.on = u > .2 }); seat(o)
  }
  // both balls and the smoke are drawn once before the start, so that the first throw does not freeze
  const first = [ball('x', '', BOWL), ball('y', '', slot(0))]; await st.start(); first.forEach(gone); if (!calm) v = 1.3

  return {
    give(x, y, none) {
      if (calm) { if (y === null) flash(none); else { const b = ball('y', y, slot(Math.min(row.length, N - 1))); seat(b) } st.wake(); return 60 }
      const now = performance.now(), wait = Math.max(0, next - now); next = now + wait + 260; setTimeout(() => { if (!dead) { feed(x, y, none); st.wake() } }, wait); return wait + (FLY + GULP + WORK + .22) * 1000
    },
    clear() { row.splice(0).forEach((b, i) => { b.to = undefined; setTimeout(() => leave(b), calm ? 0 : i * 45) }); if (!calm) { v = 1.6; puff(5, '#ffffff'); run(.8, k => { spin = k === 1 ? 0 : k * k * (3 - 2 * k) }) } st.wake() },
    dispose() { dead = true; geo.dispose(); Object.values(look).forEach(m => { m.map?.dispose(); m.dispose() }); puffs.forEach(f => f.s.material.dispose()); st.dispose() }
  }
}
