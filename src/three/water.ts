import { BackSide, CircleGeometry, FrontSide, Group, LatheGeometry, Mesh, MeshStandardMaterial, PlaneGeometry, ShaderMaterial, ShadowMaterial, SphereGeometry, TorusGeometry, Vector2, type Material, type Object3D, type Side } from 'three'
import { Line3, Stage, dress, ease, gltf, still } from './stage'

/** Water and vessel: ten equal glasses hang on a merry-go-round, each in its turn pours the water into the vessel.
 *  `set(v)` is the number of poured glasses, everything else follows from it. The model: blender/fl_water.py */
export interface WaterApi { vessel(r: (h: number) => number, level: (v: number) => number): void; set(v: number, label: string): void; dispose(): void }
const RR = 1.75, ZC = -.75, HINGE = 3.46, VZ = 1.37, V0 = .52, VH = 2.35, R0 = 1.12, LOW = .44, STEP = Math.PI / 5
const sm = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

const VERT = 'varying vec3 vP, vN, vV; varying float vUp; void main() { vP = position; vUp = normal.y; vec4 m = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vV = normalize(-m.xyz); gl_Position = projectionMatrix * m; }'
/** thin glass: clear in the middle, bright on the edges, two lamps are reflected in it */
const glass = (side: Side, k = 1) => new ShaderMaterial({ uniforms: { uK: { value: k } }, transparent: true, depthWrite: false, side, vertexShader: VERT, fragmentShader: `uniform float uK; varying vec3 vP, vN, vV; varying float vUp;
void main() { vec3 n = normalize(vN) * (gl_FrontFacing ? 1. : -1.), v = normalize(vV); float rim = pow(1. - max(0., dot(n, v)), 2.4); vec3 r = reflect(-v, n);
float s = smoothstep(.95, .99, dot(r, normalize(vec3(-.6, .55, .58)))) + .5 * smoothstep(.93, .985, dot(r, normalize(vec3(.75, .25, .6)))); gl_FragColor = vec4(mix(vec3(.45, .72, .86), vec3(1.), clamp(s + rim * .35, 0., 1.)), min(.95, uK * (.08 + .72 * rim) + .8 * s)); }` })
const water = (u: { uT: { value: number }; uLv: { value: number } }) => new ShaderMaterial({ uniforms: u, transparent: true, side: FrontSide, vertexShader: VERT, fragmentShader: `uniform float uT, uLv; varying vec3 vP, vN, vV; varying float vUp;
void main() { if (vP.y > uLv + .008 * sin(vP.x * 9. + uT * 3.) * sin(vP.z * 8. - uT * 2.6)) discard; float f = pow(1. - abs(dot(normalize(vN), normalize(vV))), 2.); vec3 c = mix(vec3(.02, .47, .60), vec3(.10, .70, .78), clamp(vP.y / 2.2, 0., 1.)); c = mix(c, vec3(.62, .92, .94), step(.9, vUp) * .75); gl_FragColor = vec4(c + .2 * f, .86); }` })

export async function mountWater(box: HTMLElement): Promise<WaterApi> {
  const st = new Stage(box, { pos: [1.2, 5.2, 13.5], look: [0, 2.62, .1], fov: 31.5, fitW: 5.75, turn: .5, shadow: 4.6 }), g = await gltf('water'), root = g.scene.clone(true), calm = still(); st.sway = .04; dress(root, st.U); st.scene.add(root)
  const ring = root.getObjectByName('Ring') as Object3D, ptr = root.getObjectByName('Ptr') as Object3D, own: { dispose(): void }[] = [], keep = <T extends { dispose(): void }>(x: T) => { own.push(x); return x }
  const floor = new Mesh(keep(new PlaneGeometry(16, 14)), keep(new ShadowMaterial({ color: '#0a2f4f', opacity: .2 }))); floor.rotation.x = -Math.PI / 2; floor.position.y = -.05; floor.receiveShadow = true; st.scene.add(floor)
  const back = keep(glass(BackSide, .8)), front = keep(glass(FrontSide)), uLv = { value: 0 }, wet = keep(water({ uT: st.U.uT, uLv })), full = keep(water({ uT: st.U.uT, uLv: { value: 99 } })), order = (m: Mesh, n: number) => { m.renderOrder = n; return m }

  // ten glasses on their hinges
  const wall = keep(new LatheGeometry([[0, 0], [.19, 0], [.212, .03], [.262, .8]].map(p => new Vector2(p[0], p[1])), 30)), drop = keep(new LatheGeometry([[0, .035], [.192, .035], [.238, .7], [0, .7]].map(p => new Vector2(p[0], p[1])), 30)), lip = keep(new TorusGeometry(.262, .012, 6, 30))
  const cups = Array.from({ length: 10 }, (_, i) => {
    const h = new Group(), w = new Mesh(drop, full), e = new Mesh(lip, front); h.position.set(RR * Math.sin(i * STEP), HINGE, RR * Math.cos(i * STEP)); h.rotation.order = 'YXZ'; h.rotation.y = i * STEP
    const a = order(new Mesh(wall, back), 1), b = order(new Mesh(wall, front), 4); order(w, 2); order(e, 4); e.rotation.x = Math.PI / 2; e.position.y = .8 - LOW; for (const m of [a, w, b]) m.position.y = -LOW; h.add(a, w, b, e); ring.add(h); return { h, w, fill: 1 }
  })

  // the vessel in work, the water in it and the marks of every poured glass
  const pot = new Group(), stage = new Group(); stage.position.set(0, V0, VZ); stage.add(pot); st.scene.add(stage); let R = (_: number) => .5, H = (v: number) => v, cur = 0, goal = 0, shown = 0, grow = 1, bits: { dispose(): void }[] = [], marks: Mesh[] = []
  const gold = keep(new MeshStandardMaterial({ color: '#ffc02e', roughness: .3, emissive: '#ffc02e', emissiveIntensity: .25 }))
  const uP = { value: 0 }, uR = { value: 1 }, skin = keep(new ShaderMaterial({ uniforms: { uT: st.U.uT, uP, uR }, transparent: true, vertexShader: 'varying vec2 vU; void main() { vU = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `uniform float uT, uP, uR; varying vec2 vU;
void main() { float d = length(vU), w = uP * sin(d * 30. * uR - uT * 13.) * exp(-2.6 * d) + .28 * sin(vU.x * 7. * uR + uT * 2.1) * sin(vU.y * 6. * uR - uT * 1.7); vec3 c = mix(vec3(.26, .77, .83), vec3(.80, .97, .98), clamp(.4 + .6 * w, 0., 1.)); c = mix(c, vec3(1.), smoothstep(.88, 1., d) * .45); gl_FragColor = vec4(c, .95); }` }))
  const top = order(new Mesh(keep(new CircleGeometry(1, 56)), skin), 3); top.rotation.x = -Math.PI / 2; const body = order(new Mesh(undefined, wet), 2)
  const jet = new Line3(12, .042, '#7fdbe4', 8, .25), jm = jet.mesh.material as MeshStandardMaterial; jm.transparent = true; jm.opacity = .88; jm.roughness = .1; jet.mesh.castShadow = false; jet.mesh.renderOrder = 3; st.scene.add(jet.mesh)
  const bead = keep(new SphereGeometry(.026, 8, 6)), beads = Array.from({ length: calm ? 0 : 9 }, (_, i) => { const m = new Mesh(bead, jm); m.renderOrder = 3; st.scene.add(m); return { m, a: i * 2.4, k: .6 + (i * .37 % 1) * .8, p: i / 9 } })

  function vessel(r: (h: number) => number, level: (v: number) => number) {
    R = r; H = level; cur = goal = 0; grow = calm ? 1 : 0; pot.clear(); bits.forEach(b => b.dispose()); bits = []; marks = []; const N = 48, P: Vector2[] = [new Vector2(0, 0)], W: Vector2[] = [new Vector2(0, .05)], mine = <T extends { dispose(): void }>(x: T) => { bits.push(x); return x }
    for (let i = 0; i <= N; i++) { const h = i / N; P.push(new Vector2(r(h) * R0, h * VH)); if (h > .015) W.push(new Vector2(r(h) * R0 - .045, h * VH)) }
    const L = mine(new LatheGeometry(P, 64)), foot = mine(new LatheGeometry([[0, .0], [r(0) * R0 + .03, 0], [r(0) * R0 + .03, .05], [r(0) * R0 - .02, .075], [0, .075]].map(p => new Vector2(p[0], p[1])), 56)), brim = mine(new TorusGeometry(r(1) * R0, .03, 10, 56)); body.geometry = mine(new LatheGeometry(W, 64))
    const e = order(new Mesh(brim, front), 5); e.rotation.x = Math.PI / 2; e.position.y = VH; pot.add(order(new Mesh(L, back), 1), body, top, order(new Mesh(foot, front), 4), order(new Mesh(L, front), 5), e)
    for (let k = 1; k <= 10; k++) { const h = level(k) / 10, m = new Mesh(mine(new TorusGeometry(r(Math.min(1, h)) * R0 + .012, .012, 6, 60)), gold); m.rotation.x = Math.PI / 2; m.position.y = h * VH; m.visible = false; marks.push(m); pot.add(m) }
  }
  const tag = st.tag('y'); tag.set('0')
  st.upd.push((dt, t) => {
    grow = Math.min(1, grow + dt * 2.2); const q = grow - 1; pot.scale.setScalar(Math.max(.001, 1 + 2.3 * q * q * q + 1.3 * q * q)); const up = goal >= cur; cur = up ? goal : ease(cur, goal, dt, 7); if (!up && cur - goal < .02) cur = goal
    const k = Math.min(9, Math.floor(cur + 1e-6)), u = up && cur < 10 ? cur - k : 0, lv = H(cur) / 10, tilt = 2 * sm(0, .24, u) * (1 - sm(.84, .97, u)), flow = u > .13 && u < .97
    ring.rotation.y = ease(ring.rotation.y, -(k + (cur >= 9.999 ? 1 : 0) + sm(.88, 1, u)) * STEP, dt, up && u > .88 ? 40 : 12)
    cups.forEach((c, i) => { c.h.rotation.x = i === k ? tilt : ease(c.h.rotation.x, calm ? 0 : .02 * Math.sin(t * 1.7 + i * 2), dt, 9); c.fill = i === k && u > 0 ? 1 - sm(.1, .82, u) : ease(c.fill, i < cur - 1e-3 ? 0 : 1, dt, 8); c.w.visible = c.fill > .03; c.w.scale.y = Math.max(.03, c.fill) })
    uLv.value = lv * VH; body.visible = top.visible = lv > .004; top.position.y = Math.max(.052, lv * VH); top.scale.setScalar(Math.max(.05, R(lv) * R0 - .047)); uR.value = R(lv) * R0; uP.value = ease(uP.value, flow ? 1 : 0, dt, 4)
    marks.forEach((m, i) => { const on = cur > i + .985; if (on !== m.visible) { m.visible = on; m.scale.set(1.25, 1.25, 1) } if (on) { const s = ease(m.scale.x, 1, dt, 9); m.scale.set(s, s, 1) } })
    // the jet leaves the lip of the front glass, falls and goes out
    const y0 = V0 + lv * VH, ly = HINGE + (.8 - LOW) * Math.cos(tilt) - .255 * Math.sin(tilt), lz = ZC + RR + (.8 - LOW) * Math.sin(tilt) + .255 * Math.cos(tilt), fall = Math.max(.1, ly - y0), a = sm(.84, .96, u), b = sm(.13, .24, u); jet.mesh.visible = flow && b > a
    if (jet.mesh.visible) jet.set(s => { const e = a + (b - a) * s; return [.006 * Math.sin(t * 31 + s * 9), ly - fall * e * e * .8 - fall * e * .2, lz + (VZ - lz) * e] })
    for (const c of beads) { c.p = (c.p + dt * 2.6) % 1; c.m.visible = flow && b > .95; if (c.m.visible) { const d = c.p * .3 * c.k; c.m.position.set(Math.cos(c.a) * d * uR.value, y0 + 1.1 * c.k * c.p * (1 - c.p), VZ + Math.sin(c.a) * d * uR.value); c.m.scale.setScalar(1.2 - c.p) } }
    shown = ease(shown, lv, dt, 14); ptr.position.y = V0 + shown * VH; tag.at.set(2.06, ptr.position.y, VZ)
  })
  // every material is seen once before the start
  vessel(() => .5, v => v); marks[0].visible = true; await st.start(); vessel(() => .5, v => v)
  return {
    vessel(r, level) { vessel(r, level); st.wake() }, set(v, label) { goal = v; tag.set(label); st.wake() },
    dispose() { own.forEach(x => x.dispose()); bits.forEach(x => x.dispose()); jet.mesh.geometry.dispose(); (jm as Material).dispose(); st.dispose() }
  }
}
