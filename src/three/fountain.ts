import { AdditiveBlending, Color, CylinderGeometry, DoubleSide, Group, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, PlaneGeometry, PointLight, ShaderMaterial, type BufferGeometry, type Fog, type Object3D } from 'three'
import { Flock } from './flock'
import { Lights, Ray } from './glow'
import { Stage, dress, ease, gltf, hero, shade, still, weak } from './stage'

/** The singing fountain: a row of jets along the axis Ox. The height of a jet is the value of the function and the height of the sound; where there is no value there is no water.
 *  Iks walks evenly along the promenade, Igrek flies at the top of the jet that sounds. The model: blender/nx_lab.py */
export interface Row { h: (number | null)[]; names: string[]; grid: [string, number, boolean?][]; two?: [number, number] }
export interface FountainApi { row(r: Row): void; hide(on: boolean): void; hit(i: number, ms: number): void; rest(): void; dispose(): void }
const EYE = 3.5, FOV = 24, BASE = .1, MAX = 18, DROPS = 14, high = (k: number) => .34 + 3.5 * k, HUE = ['#4e7bff', '#5fd8ff', '#c5f04a', '#ffc42e', '#ff6b57'].map(c => new Color(c))
/** the higher the sound, the warmer the light */
export const warmth = (k: number, out: Color) => { const q = Math.max(0, Math.min(.9999, k)) * 4, i = Math.floor(q); return out.copy(HUE[i]).lerp(HUE[i + 1], q - i) }

/** many equal bodies of water or light: x, height and strength of every jet */
function jets(src: BufferGeometry, n: number, vert: string, frag: string, u: Record<string, { value: number }>) {
  const g = new InstancedBufferGeometry(); g.index = src.index; g.setAttribute('position', src.getAttribute('position')); g.setAttribute('uv', src.getAttribute('uv')); const P = new InstancedBufferAttribute(new Float32Array(n * 3), 3), C = new InstancedBufferAttribute(new Float32Array(n * 3), 3); g.setAttribute('aP', P); g.setAttribute('aC', C); g.instanceCount = n
  const m = new Mesh(g, new ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending, vertexShader: `uniform float uT; attribute vec3 aP, aC; varying vec2 vU; varying vec3 vC, vP; void main() { vU = uv; vC = aC; vP = aP; vec3 p = position; ${vert} gl_Position = projectionMatrix * modelViewMatrix * vec4( p, 1. ); }`, fragmentShader: `uniform float uT; varying vec2 vU; varying vec3 vC, vP; void main() { ${frag} }` })); m.frustumCulled = false; m.userData.own = true; m.renderOrder = 3; return { m, P, C }
}

export async function mountFountain(box: HTMLElement): Promise<FountainApi> {
  const calm = still(), low = weak(), [g, folk] = await Promise.all([gltf('fountain'), gltf('folk')]), st = new Stage(box, { pos: [0, EYE, 20], look: [0, EYE, 0], fov: FOV, shadow: 9, air: 'night' }); st.sway = .02; const fog = st.scene.fog as Fog; fog.near = 24; fog.far = 95; st.setNight(1, true)
  const root = g.scene.clone(true); dress(root, st.U); st.scene.add(root); root.traverse(o => { if (o.name === 'Far') o.traverse(m => { m.castShadow = false }) }); const nz = root.getObjectByName('Nozzle') as Object3D; nz.removeFromParent(); nz.position.set(0, 0, 0); nz.updateMatrixWorld(true); const cups = new Flock(nz, MAX, st.scene, { cast: false })
  const u = { uT: st.U.uT as { value: number } }, tube = new CylinderGeometry(1, 1, 1, 9, 22, true); tube.translate(0, .5, 0); const veil = new CylinderGeometry(1, 1, 1, 10, 12, true); veil.translate(0, .5, 0); const flat = new PlaneGeometry(1, 1); flat.translate(0, -.5, 0); flat.rotateX(-Math.PI / 2)
  const A = jets(tube, MAX, 'float y = p.y; p.xz *= mix( .045, .1, y * y ) * ( .5 + .5 * aP.z ); p.x += ( .03 * sin( uT * 8. + y * 7. + aP.x * 3. ) ) * y * y; p.y = y * aP.y; p.x += aP.x;', 'float y = vU.y * vP.y, s = .5 + .5 * sin( vU.x * 37.7 + sin( y * 9. - uT * 13. + vP.x * 2. ) * 2.2 ), r = .5 + .5 * sin( y * 15. - uT * 21. + vU.x * 12.6 ); vec3 c = mix( vC, vec3( 1. ), .22 + .5 * s * r ); gl_FragColor = vec4( c, ( .34 + .5 * s ) * mix( 1.05, .6, vU.y ) * min( 1., vP.z ) );', u)
  const B = jets(veil, MAX, 'float y = p.y, f = 1. - y; p.xz *= ( .1 + .16 * sqrt( max( f, 0. ) ) ) * ( .6 + .4 * vP.z ); p.y = vP.y - f * min( vP.y, .5 + vP.y * .22 ) + .05; p.x += aP.x;', 'float s = pow( .5 + .5 * sin( vU.x * 56.5 + vP.x * 9. ), 2. ), r = .5 + .5 * sin( vU.y * 17. + uT * 11. + vU.x * 19. ); gl_FragColor = vec4( mix( vC, vec3( 1. ), .45 ), ( .06 + .3 * s * r ) * smoothstep( 0., .5, vU.y ) * min( 1., vP.z ) );', u)
  const W = jets(flat, MAX, 'float q = position.z; p = vec3( position.x * ( .3 + .1 * q ) + aP.x + .05 * sin( position.z * 16. + uT * 5. ) * position.z, 0., .12 + position.z * 1.15 );', 'float e = 1. - abs( vU.x - .5 ) * 2.; gl_FragColor = vec4( vC, pow( e, 1.6 ) * vU.y * vU.y * .75 * min( 1., vP.y * .35 ) * ( .8 + .2 * sin( vU.y * 40. - uT * 6. ) ) * min( 1., vP.z ) );', u)
  A.m.position.y = B.m.position.y = BASE; W.m.position.y = .062; const N = low ? 8 : DROPS; st.scene.add(A.m, B.m, W.m); const glow = new Lights(MAX * (N + 2), st.scene, st)

  /* the row of values: lines for y, numbers under the jets for x */
  const net = new Group(); st.scene.add(net); const lines: { r: Ray; k: number }[] = Array.from({ length: 9 }, () => ({ r: new Ray('#8fa9ff', .045, net), k: -1 })), tx = Array.from({ length: MAX }, () => { const t = st.tag('dn fx'); t.on = false; return t }), ty = lines.map(() => { const t = st.tag('dn fy'); t.on = false; return t })
  let R: Row = { h: [], names: [], grid: [] }, n = 17, step = 1, wide = 20, hid = false, now = -1, when = 0, beat = 235, play = false; const X = (i: number) => (i - (n - 1) / 2) * step
  const [iks, igr] = await Promise.all([hero('iks', st, .82), hero('igrek', st, .66)]), torch = [new PointLight('#e6edff', 12, 6, 1.6), new PointLight('#e6edff', 9, 5, 1.6)]; st.scene.add(iks.root, igr.root, ...torch); iks.play('Idle'); igr.play(calm ? 'Glide' : 'Fly')
  const guests = ['qiz2', 'bola', 'opa'].map((k, i) => { const o = new Group(), b = folk.scene.getObjectByName(k)!.clone(true); b.position.set(0, 0, 0); b.rotation.set(0, 0, 0); o.add(shade(b)); o.scale.setScalar(.66); o.rotation.y = Math.PI + (i ? .4 : -.4); st.scene.add(o); return o })
  /* what stands in front of the jets comes nearer to the middle, so that it is seen right before them */
  const near = (z: number) => 1 - z / st.pos.z
  const lay = () => {
    iks.root.scale.setScalar(wide < 12 ? .74 : 1); n = Math.max(2, R.h.length || 17); step = Math.min(1.08 * 16 / (n - 1), (wide - (wide > 14 ? 5 : 2.1)) / (n - 1)); const x0 = X(0), side = Math.max(.55, Math.min(1.1, step))
    for (let i = 0; i < MAX; i++) { cups.put(i, i < n ? X(i) : 0, i < n ? 0 : -99, 0, 0, Math.min(1, .5 + step * .55)); const nm = R.names[i] ?? '', t = tx[i]; t.on = i < n && !!nm; t.at.set(X(i), -.76, 0); if (nm) t.set(nm) } cups.done()
    lines.forEach((l, i) => { const q = R.grid[i], t = ty[i]; l.r.m.visible = !!q; t.on = !!q && !hid; if (!q) return; const y = BASE + high(q[1]); l.r.set(x0 - side * .7, y, X(n - 1) + side * .7, y, -.4); l.r.m.scale.y = q[2] ? .1 : .045; l.r.m.material.opacity = hid ? 0 : q[2] ? .9 : .34; t.at.set(X(n - 1) + side * .7 + .26, y, -.4); t.set(q[0]) })
    guests.forEach((o, i) => { const z = 3.1 + .3 * (i % 2); o.visible = wide > 17; o.position.set((i ? 1 : -1) * (wide / 2 - [.5, .5, 1.35][i]) * near(z), 0, z) })
  }
  st.onSize = (w, h) => { const H = Math.max(6.4, 5.6), px = h / H; wide = w / px; st.pos.z = H / (2 * Math.tan(FOV * Math.PI / 360)); st.cam.setViewOffset(w, h, 0, -(H / 2 - 1.15 - EYE) * px, w, h); st.cam.near = 4; st.cam.far = 140; lay() }

  const J = Array.from({ length: MAX }, () => ({ h: 0, v: 0, e: 0, p: 0 })), c = new Color(), ph = Array.from({ length: MAX * DROPS }, (_, i) => (i * .618) % 1)
  st.upd.push((dt, t) => {
    const at = play && now >= 0 ? Math.min(n - 1, now + Math.min(1, (performance.now() - when) / beat)) : 0
    for (let i = 0; i < MAX; i++) {
      const j = J[i], second = i === MAX - 1 && n < MAX && R.two ? R.two : null, w = second ? second[0] : i, v = second ? second[1] : i < n ? R.h[i] : null, sound = play && w === now, heard = !play || w <= now, k = v ?? 0, x = X(w) + (second ? .3 : 0); let to = 0
      if (i < n || second) { if (hid) to = sound && v !== null ? 1.5 : .22; else to = v === null || !heard ? 0 : high(k) } j.p = Math.max(0, j.p - dt * 2.6); if (sound && j.p <= 0 && v !== null && performance.now() - when < 60) j.p = 1
      if (calm) j.h = to; else { j.v += ((to - j.h) * 95 - j.v * 12) * dt; j.h = Math.max(0, j.h + j.v * dt) } j.e = ease(j.e, to > 0 ? sound ? 1.25 : 1 : 0, dt, 9); const H = j.h * (1 + (calm ? 0 : .012 * Math.sin(t * 9 + i * 2) + .05 * j.p)); if (hid) c.set('#8fb4ff'); else if (second) c.set('#ff4a5f'); else warmth(k, c); if (sound) c.lerp(new Color('#ffffff'), .3)
      for (const q of [A, B, W]) { q.P.setXYZ(i, x, H, j.e); q.C.setXYZ(i, c.r, c.g, c.b) }
      for (let d = 0; d < N; d++) { const o = i * (N + 2) + d, s = (t * 1.05 + ph[i * DROPS + d]) % 1, a = d * 2.4 + i, r = (.16 + .3 * ((d * 7) % 5) / 5) * s * (.6 + step * .4), y = BASE + H + .22 * s - 1.5 * s * s; if (y > BASE && H > .2 && !calm) glow.put(o, x + Math.cos(a) * r, y, Math.sin(a) * r, c, j.e * (1 - s) * .55, .13); else glow.put(o, 0, -9, 0, c, 0, 0) }
      const o = i * (N + 2) + N; glow.put(o, x, BASE + .08, .1, c, j.e * (sound ? .85 : .4), sound ? 1.5 : .8); glow.put(o + 1, x, BASE + H, .1, c, j.e * (hid ? 0 : sound ? 1.1 : .34), sound ? 1.3 : .5)
    }
    for (const q of [A, B, W]) q.P.needsUpdate = q.C.needsUpdate = true; glow.done()
    /* Iks is x, Igrek is y */
    const ix = (play ? X(at) : X(0) - Math.min(1, step)) * near(2.55), was = iks.root.position.x; iks.root.position.set(calm ? ix : ease(was, ix, dt, play ? 22 : 3), 0, 2.55); const sp = (iks.root.position.x - was) / Math.max(dt, .001), go = Math.abs(sp) > .25; iks.play(go ? 'Walk' : 'Idle', .15); iks.speed(calm ? 0 : go ? Math.min(2.6, Math.max(1, Math.abs(sp) * .6)) : 1); iks.root.rotation.y = ease(iks.root.rotation.y, go ? sp > 0 ? -.12 : Math.PI + .12 : .75, dt, 8)
    const m = play && now >= 0 ? now : 0, val = R.h[m], y = hid || !play ? 4.35 : val === null || val === undefined ? 1.1 : BASE + J[m].h + .42, gx = hid ? X(n - 1) + Math.min(1.4, step) : play ? X(at) + .12 : X(n - 1); igr.root.position.set(calm ? gx : ease(igr.root.position.x, gx, dt, 9), calm ? y : ease(igr.root.position.y, y, dt, 9) + (calm ? 0 : .02 * Math.sin(t * 3)), .5); igr.root.rotation.y = ease(igr.root.rotation.y, play && !hid ? -.35 : Math.PI + .6, dt, 4)
    torch[0].position.set(iks.root.position.x + .3, 1.7, 4.6); torch[1].position.set(igr.root.position.x, igr.root.position.y + .8, 2.6)
    if (!calm) guests.forEach((o, i) => { o.position.y = play ? .035 * Math.abs(Math.sin(t * 6.7 + i)) : 0 })
  })
  R = { h: Array.from({ length: 17 }, (_, i) => i / 16), names: [], grid: [['0', 0, true]] }; st.size(); await st.start()
  return {
    row(r) { R = r; lay(); st.wake() }, hide(on) { hid = on; lay(); st.wake() },
    hit(i, ms) { play = true; now = i; when = performance.now(); beat = ms; st.wake() }, rest() { play = false; now = -1; st.wake() }, dispose() { [tube, veil, flat].forEach(x => x.dispose()); st.dispose() }
  }
}
