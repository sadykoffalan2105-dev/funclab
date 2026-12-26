import { CanvasTexture, CatmullRomCurve3, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Quaternion, SRGBColorSpace, ShadowMaterial, SphereGeometry, Sprite, SpriteMaterial, Vector3, type Object3D } from 'three'
import { dot } from './life'
import { Stage, dress, ease, gltf, still } from './stage'

/** The function machine of the laboratory: a robot. A ball with a number jumps out of the bowl into the funnel, the screen says f(3) = 7, the answer rolls down the chute into the tray.
 *  A number without an answer is thrown back: it is not in the domain. The model and its sizes: blender/nx_lab.py */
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

/** a ball: the white band shows how it rolls */
function skin(c: string) {
  const k = document.createElement('canvas'); k.width = 256; k.height = 128; const x = k.getContext('2d')!; x.fillStyle = c; x.fillRect(0, 0, 256, 128); x.fillStyle = '#fff'; x.fillRect(0, 52, 256, 24); x.fillStyle = c; x.fillRect(0, 60, 256, 8)
  const t = new CanvasTexture(k); t.colorSpace = SRGBColorSpace; t.anisotropy = 4; return t
}

type Mood = 'calm' | 'eat' | 'think' | 'joy' | 'no'
/** The face of the robot: two eyes of light and under them the record of what the machine does. The argument has the colour of the ball that fell in, the value has the colour of the ball that comes out */
function face() {
  const W = 560, H = 370, k = document.createElement('canvas'); k.width = W; k.height = H; const x = k.getContext('2d')!, map = new CanvasTexture(k); map.colorSpace = SRGBColorSpace; map.anisotropy = 4; let sig = ''; const q = (v: number, n = 24) => Math.round(v * n) / n
  const word = (p: [string, string, boolean?][], y: number) => { let s = 98; const f = (i?: boolean) => { x.font = `${i ? 'italic ' : ''}600 ${s}px "STIX Two Text", Georgia, serif` }, wide = () => p.reduce((a, [t, , i]) => { f(i); return a + x.measureText(t).width }, 0), w = wide(); if (w > W - 70) s = Math.floor(s * (W - 70) / w); let a = (W - wide()) / 2; x.textBaseline = 'alphabetic'; for (const [t, c, i] of p) { f(i); x.fillStyle = c; x.fillText(t, a, y); a += x.measureText(t).width } }
  /** up: 0 a large face, 1 the eyes go up and leave the place to the record; open: 0 closed eyes */
  return { map, draw(m: Mood, up: number, open: number, lx: number, ly: number, p: [string, string, boolean?][] | null, dots: number) {
    up = q(up); open = q(open, 8); lx = q(lx, 14); ly = q(ly, 14); const s = [m, up, open, lx, ly, dots, p?.map(a => a[0]).join('')].join(); if (s === sig) return; sig = s; x.clearRect(0, 0, W, H); x.save(); x.shadowColor = m === 'no' ? '#ff5a47' : '#36d8ff'; x.shadowBlur = 26; x.strokeStyle = x.fillStyle = m === 'no' ? '#ff9d8f' : '#a8f3ff'; x.lineCap = 'round'; x.lineJoin = 'round'; x.lineWidth = 17 - 4 * up
    const y = 148 - 62 * up + ly * 16, d = 96 - 14 * up, w = 58 - 14 * up, h = (92 - 34 * up) * Math.max(.1, open), c = W / 2 + lx * 26
    for (const e of [-1, 1]) { const a = c + e * d; x.beginPath(); if (m === 'joy') { x.arc(a, y + 16, w * .62, Math.PI * 1.08, Math.PI * 1.92); x.stroke() } else if (m === 'no') { x.moveTo(a - e * w * .5, y - w * .42); x.lineTo(a + e * w * .4, y); x.lineTo(a - e * w * .5, y + w * .42); x.stroke() } else { const r = m === 'eat' ? 1.12 : m === 'think' ? .86 : 1; x.roundRect(a - w * r / 2, y - h * r * (m === 'think' ? .3 : .5), w * r, h * r * (m === 'think' ? .6 : 1), Math.min(w, h) * r * .48); x.fill() } }
    if (up < .6) { x.globalAlpha = 1 - up / .6; x.beginPath(); if (m === 'eat') { x.ellipse(c, 252, 30, 34, 0, 0, 7); x.fill() } else if (m === 'no') { x.arc(c, 292, 44, Math.PI * 1.2, Math.PI * 1.8); x.stroke() } else { x.arc(c, 206, 52, Math.PI * .2, Math.PI * .8); x.stroke() } x.globalAlpha = 1 }
    x.restore(); if (p) { x.globalAlpha = Math.max(0, up * 1.6 - .6); word(dots >= 0 ? [...p, [' …'.slice(0, 1) + '.'.repeat(dots) + '\u2008'.repeat(3 - dots), '#ffffff']] : p, 286); x.globalAlpha = 1 } map.needsUpdate = true
  } }
}

interface Ball { o: Mesh; tag: ReturnType<Stage['tag']>; to?: Vector3 }

export async function mountMachine(box: HTMLElement): Promise<MachineApi> {
  const st = new Stage(box, { pos: [1.5, 5, 11.6], look: [0, 1.12, .3], fov: 30, fitW: 6.9, turn: .55, shadow: 4.6 }), g = await gltf('machine'), root = g.scene.clone(true), calm = still(); st.sway = .04
  const wide = box.clientWidth > 470, N = wide ? 8 : 6, slot = (i: number) => V(-2.18 + i * (wide ? .53 : .72), -1.36, FLOOR)       // places in the tray
  dress(root, st.U); st.scene.add(root); const node = (n: string) => root.getObjectByName(n) as Object3D, body = node('Body'), gears = ['GearA', 'GearB', 'GearC'].map(node), lever = node('Lever'), coils: Object3D[] = []
  root.traverse(o => { if (/^Spring/.test(o.name) && !(o as Mesh).isMesh) coils.push(o) }); root.updateMatrixWorld(true); [...gears, lever].forEach(o => body.attach(o))
  const F = face(), pic = new Mesh(new PlaneGeometry(1.24, .82), new MeshBasicMaterial({ map: F.map, transparent: true, toneMapped: false })); pic.position.copy(V(-.34, -.724, 1.15)); pic.userData.own = true; st.scene.add(pic); pic.updateMatrixWorld(true); body.attach(pic)
  const lamps: MeshStandardMaterial[] = []; root.traverse(o => { const m = (o as Mesh).material as MeshStandardMaterial | undefined, i = m ? ['glow_FF6B57', 'glow_FFC42E', 'glow_B7E04A'].findIndex(n => m.name.startsWith(n)) : -1; if (i >= 0) lamps[i] = m! })
  const floor = new Mesh(new PlaneGeometry(16, 12), new ShadowMaterial({ color: '#050c33', opacity: .34 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -.92; floor.receiveShadow = true; floor.userData.own = true; st.scene.add(floor)

  const geo = new SphereGeometry(R, 32, 20), look = { x: new MeshStandardMaterial({ map: skin('#ff3f5c'), roughness: .2 }), y: new MeshStandardMaterial({ map: skin('#ffb81f'), roughness: .2 }) }
  const ball = (k: 'x' | 'y', s: string, at: Vector3): Ball => { const o = new Mesh(geo, look[k]); o.castShadow = o.receiveShadow = true; o.position.copy(at); o.rotation.set(.5, 0, .35); st.scene.add(o); const tag = st.tag('num3'); tag.set(s); tag.at = o.position; return { o, tag } }
  const untag = (t: Ball['tag']) => { const i = st.tags.indexOf(t); if (i >= 0) st.tags.splice(i, 1); t.el.remove() }, gone = (b: Ball) => { st.scene.remove(b.o); untag(b.tag) }

  // short jobs that run frame by frame, in real time
  const jobs = new Set<(d: number) => void>(); let last = 0, dead = false
  const run = (s: number, f: (k: number, d: number) => void) => new Promise<void>(ok => { let t = 0; const j = (d: number) => { t += d; const k = Math.min(1, t / s); f(k, d); if (k === 1) { jobs.delete(j); ok() } }; jobs.add(j) })
  const q = new Quaternion(), ax = new Vector3(), dv = new Vector3(), pt = new Vector3()
  const roll = (o: Object3D, p: Vector3) => { dv.copy(p).sub(o.position); const l = dv.length(); if (l > 1e-5) o.quaternion.premultiply(q.setFromAxisAngle(ax.set(dv.z, 0, -dv.x).normalize(), l / R)); o.position.copy(p) }

  // the body on its springs, power, lamps, needle, steam
  let p = 0, v = 0, power = 0, busy = 0, bad = 0, good = 0, pull = 0, spin = 0, next = 0, idle = 2.4
  // the face: it looks at the pointer, at the ball, thinks, is glad or sorry
  const talk = { m: 'calm' as Mood, p: null as [string, string, boolean?][] | null, dots: false, till: 0, up: 0, lx: 0, ly: 0, wink: 2, px: 0, py: 0 }, RED = '#ff9c8d', GOLD = '#ffd25a', call = (x: string): [string, string, boolean?][] => [['f', '#ffffff', true], ['\u200a(', '#ffffff'], [x, RED], [')', '#ffffff']]
  const say = (m: Mood, p: typeof talk.p, s: number, dots = false) => { talk.m = m; talk.p = p; talk.dots = dots; talk.till = performance.now() / 1000 + s }, eye = (e: PointerEvent) => { const r = box.getBoundingClientRect(); talk.px = Math.max(-1, Math.min(1, (e.clientX - r.left - r.width * .45) / 420)); talk.py = Math.max(-1, Math.min(1, (e.clientY - r.top - r.height * .5) / 320)) }
  addEventListener('pointermove', eye, { passive: true }); st.off.push(() => removeEventListener('pointermove', eye))
  const puffs = Array.from({ length: calm ? 0 : 18 }, () => { const s = new Sprite(new SpriteMaterial({ map: dot(), transparent: true, depthWrite: false, opacity: 0 })); s.visible = false; s.renderOrder = 3; st.scene.add(s); return { s, t: 9, k: 1, v: new Vector3() } }); let pi = 0
  const puff = (n: number, c: string, k = 1) => { for (let i = 0; i < n && puffs.length; i++) { const f = puffs[pi++ % puffs.length]; f.t = -i * .09; f.k = k; f.s.material.color.set(c); f.s.position.copy(CHIM); f.v.set((Math.random() - .3) * .5, 1 + Math.random() * .5, (Math.random() - .5) * .3) } }
  st.upd.push((_, t) => {
    const d = last ? Math.min(.25, t - last) : 0; last = t; for (const j of [...jobs]) j(d)
    for (let i = 0, h = d / 4; i < 4; i++) { v += (-p * 230 - v * 8.5) * h; p += v * h }
    power = ease(power, busy > 0 ? 1 : 0, d, busy > 0 ? 9 : 3.2); bad = Math.max(0, bad - d); good = Math.max(0, good - d); const w = calm ? 0 : power, shake = w * (bad ? 2.4 : 1)
    body.scale.set(1 + p * .45, 1 - p, 1 + p * .45); body.position.y = .36 - p * .55 + (calm ? 0 : Math.sin(t * 1.9) * .006); body.rotation.z = Math.sin(t * 43) * .007 * shake; body.rotation.x = Math.sin(t * 37 + 1) * .005 * shake; body.rotation.y = spin * Math.PI * 2; coils.forEach(c => { c.scale.y = Math.max(.4, 1 - p * 1.9) })
    if (!calm) { const s = d * (.22 + 7.5 * power); gears[0].rotation.z -= s; gears[1].rotation.z += s * 1.4; gears[2].rotation.z += s * 2 }
    lamps.forEach((m, i) => { m.emissiveIntensity = ease(m.emissiveIntensity, bad ? i ? .1 : 3.2 : good ? i === 2 ? 3 : .2 : busy > 0 && Math.sin(t * 13 - i * 2.1) > .1 ? 2.6 : .4, d, 16) })
    if (t > talk.till && talk.m !== 'calm') { talk.m = 'calm'; talk.p = null } if ((talk.wink -= d) < -.13) talk.wink = 2 + Math.random() * 3; const think = talk.m === 'think'
    talk.up = calm ? talk.p ? 1 : 0 : ease(talk.up, talk.p ? 1 : 0, d, 11); talk.lx = ease(talk.lx, think ? Math.sin(t * 11) * .9 : talk.m === 'eat' ? -.7 : calm ? 0 : talk.px, d, 9); talk.ly = ease(talk.ly, talk.m === 'eat' ? -1 : think || calm ? 0 : talk.py, d, 9)
    F.draw(talk.m, talk.up, talk.m === 'calm' && !calm && talk.wink < 0 ? 0 : 1, talk.lx, talk.ly, talk.p, talk.dots ? Math.floor(t * 9) % 4 : -1); lever.rotation.z = pull * .85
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
    const b = ball('x', x, BOWL); say('eat', null, FLY + .3); await arc(b, BOWL, MOUTH, 1.2, FLY); await run(GULP, k => { b.o.position.lerpVectors(MOUTH, THROAT, k); b.o.scale.setScalar(1 - .4 * k); if (k > .35) b.tag.on = false }); b.o.visible = false
    busy++; say('think', [...call(x), [' = ', '#ffffff']], WORK + .5, true); v += 1.9; run(.13, k => { pull = k }).then(() => run(.55, k => { pull = 1 - k * k * (3 - 2 * k) })); puff(4, '#d9f7ff'); await run(WORK, () => {}); if (dead) return
    if (y === null) {
      bad = 1.3; say('no', [...call(x), [': ', '#ffffff'], [none, RED]], 2.6); v -= 2.4; puff(8, '#ff9c8d', 1.2); flash(none); b.o.visible = true; b.tag.on = true; await run(.14, k => { b.o.position.lerpVectors(THROAT, MOUTH, k); b.o.scale.setScalar(.6 + .4 * k) }); await arc(b, MOUTH, BOWL, 1.1, .7); gone(b); busy--; return
    }
    gone(b); good = .7; say('joy', [...call(x), [' = ', '#ffffff'], [y, GOLD]], 2.8); puff(3, '#c5f04a', .8); v -= 1.1; const o = ball('y', y, WAY.getPointAt(0)); o.tag.on = false; run(.25, () => {}).then(() => { busy-- })
    await run(.86, k => { const u = .42 * k + .58 * k * k; roll(o.o, WAY.getPointAt(u, pt)); o.tag.on = u > .2 }); seat(o)
  }
  // both balls and the smoke are drawn once before the start, so that the first throw does not freeze
  const first = [ball('x', '', BOWL), ball('y', '', slot(0))]; await st.start(); first.forEach(gone); if (!calm) v = 1.3

  return {
    give(x, y, none) {
      if (calm) { say(y === null ? 'no' : 'joy', y === null ? [...call(x), [': ', '#ffffff'], [none, RED]] : [...call(x), [' = ', '#ffffff'], [y, GOLD]], 9); if (y === null) flash(none); else { const b = ball('y', y, slot(Math.min(row.length, N - 1))); seat(b) } st.wake(); return 60 }
      const now = performance.now(), wait = Math.max(0, next - now); next = now + wait + 260; setTimeout(() => { if (!dead) { feed(x, y, none); st.wake() } }, wait); return wait + (FLY + GULP + WORK + .22) * 1000
    },
    clear() { row.splice(0).forEach((b, i) => { b.to = undefined; setTimeout(() => leave(b), calm ? 0 : i * 45) }); say('calm', null, 0); if (!calm) { v = 1.6; puff(5, '#d9f7ff'); run(.8, k => { spin = k === 1 ? 0 : k * k * (3 - 2 * k) }) } st.wake() },
    dispose() { dead = true; F.map.dispose(); geo.dispose(); Object.values(look).forEach(m => { m.map?.dispose(); m.dispose() }); puffs.forEach(f => f.s.material.dispose()); st.dispose() }
  }
}
