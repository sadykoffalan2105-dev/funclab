import { AddEquation, BufferAttribute, BufferGeometry, Color, CustomBlending, Group, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, OneFactor, Points, Quaternion, ShaderMaterial, Vector3, ZeroFactor } from 'three'
import { C, GROUPS, LINKS, linkKey, type Group as Gr } from '../data/thesaurus'
import { Stage, hero, still, type Tag } from './stage'

/** The thesaurus as a night sky: every concept is a cut star, the colour shows its group, every logical link is a thread of light. Igrek flies to the star that is chosen. */
export type LinkLook = 'norm' | 'none' | 'ok' | 'weak' | 'bad'
export interface SkyView { name(id: string): string; link(key: string): LinkLook; on(id: string): boolean; lit(id: string): boolean }
/** go: one star with its neighbours, or a chain of stars; zoom: 1 is the usual distance */
export interface Sky { set(v: SkyView): void; go(ids: string[] | null, chain?: boolean): void; zoom(k: number): void; dispose(): void }

const GS = Object.keys(GROUPS) as Gr[], IDS = C.map(c => c.id), IX = new Map(IDS.map((k, i) => [k, i])), DEG = IDS.map(k => LINKS.filter(l => l.a === k || l.b === k).length), ENDS = LINKS.map(l => [IX.get(l.a)!, IX.get(l.b)!] as const), NEAR = IDS.map((_, i) => [...new Set(ENDS.flatMap(([a, b]) => a === i ? [b] : b === i ? [a] : []))])
/** places in space: linked concepts attract each other, all others push away, the function itself stands in the middle */
let made: Vector3[] | null = null
function layout() {
  if (made) return made; const n = IDS.length, home = GS.map((_, i) => { const y = 1 - (2 * i + 1) / GS.length, r = Math.sqrt(1 - y * y), a = i * 2.39996; return new Vector3(Math.cos(a) * r, y, Math.sin(a) * r).multiplyScalar(3.6) }), g = C.map(c => GS.indexOf(c.g))
  const P = IDS.map((_, i) => { const a = i * 2.4, r = .7 + (i % 5) * .16; return home[g[i]].clone().add(new Vector3(Math.cos(a) * r, Math.sin(i * 1.7) * .8, Math.sin(a) * r)) }), F = P.map(() => new Vector3()), d = new Vector3(), mid = IX.get('funksiya')!
  for (let t = 0; t < 260; t++) { const cool = 1 - t / 260; F.forEach((f, i) => f.copy(home[g[i]]).sub(P[i]).multiplyScalar(.035))
    for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) { d.copy(P[i]).sub(P[j]); const q = d.lengthSq() + .04; d.multiplyScalar(1.3 / (q * Math.sqrt(q))); F[i].add(d); F[j].sub(d) }
    for (const [a, b] of ENDS) { d.copy(P[b]).sub(P[a]); const q = d.length() || .01; d.multiplyScalar((q - 1.9) * .05 / q); F[a].add(d); F[b].sub(d) }
    P.forEach((p, i) => { const v = F[i].length(); p.addScaledVector(F[i], Math.min(1, .5 * cool / Math.max(.001, v)) + .25 * cool); if (i === mid) p.set(0, 0, 0) }) }
  const R = Math.max(...P.map(p => Math.hypot(p.x, p.z))), H = Math.max(...P.map(p => Math.abs(p.y))); P.forEach(p => p.set(p.x / R, p.y / H, p.z / R)); return made = P
}
/** the eight-pointed star of the tiles, cut like a stone: sixteen facets in front, sixteen behind */
function gem() {
  const v: number[] = [], at = (i: number) => { const a = (i + .5) / 8 * Math.PI, r = i % 2 ? .118 : .172; return [Math.cos(a) * r, Math.sin(a) * r, 0] }
  for (let i = 0; i < 16; i++) { const a = at(i), b = at((i + 1) % 16); v.push(0, 0, .085, ...a, ...b, 0, 0, -.085, ...b, ...a) }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(v), 3)); g.computeVertexNormals(); return g
}
const raw = (h: string) => { const c = new Color(h).convertLinearToSRGB(); return [c.r, c.g, c.b] }
/* light is only added to the page behind the canvas, it never makes it darker */
const LIGHT = { transparent: true, depthWrite: false, blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor } as const
const DOTS = { v: 'attribute float aS;attribute vec3 aC;attribute float aP;uniform float uK,uT;varying vec3 vC;void main(){vC=aC*(.76+.24*sin(uT*1.4+aP*6.283));vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=max(1.5,aS*uK/-p.z);}', f: 'varying vec3 vC;void main(){float d=length(gl_PointCoord-.5)*2.;float a=(.6*exp(-d*d*8.)+.24*exp(-d*d*2.4))*(1.-smoothstep(.7,1.,d));gl_FragColor=vec4(vC*a,0.);}' }
const ROPE = {
  v: 'attribute vec3 aN,aC;attribute float aU,aI,aL,aH;varying vec3 vC;varying float vU,vI,vL,vH;uniform float uT,uW;void main(){vC=aC;vU=aU;vI=aI;vL=aL;vH=aH;vec3 q=position+aN*(.009+.014*aH*aH)*uW;if(aL>2.5){float e=min(aU,1.-aU);q.y-=.75*e*e*(1.+.12*sin(uT*1.6+aI));}gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);}',
  f: 'varying vec3 vC;varying float vU,vI,vL,vH;uniform float uT,uG;void main(){if(vU>uG)discard;if(vL>1.5&&vL<2.5&&fract(vU*11.)>.58)discard;if(vL>2.5&&abs(vU-.5)<.1)discard;float p=fract(vU-uT*.2+vI*.37)-.5,g=exp(-p*p*190.)*step(.3,vH)*step(vL,1.5);gl_FragColor=vec4(mix(vC,vec3(1.),g*.75),mix(.07,.92,vH*vH)+g*.6);}'
}
const LOOK: Record<LinkLook, number> = { none: 0, norm: 1, ok: 1, weak: 2, bad: 3 }

type Box = [x0: number, y0: number, x1: number, y1: number]
/** what lies over the picture, in pixels: a heading, a card on the right or at the bottom; names of stars keep away from the boxes */
export interface Room { top: number; right: number; bottom: number; over: Box[] }
export async function mountSky(box: HTMLElement, first: SkyView, pick: (id: string | null) => void, room: (star: boolean) => Room): Promise<Sky> {
  const calm = still(), st = new Stage(box, { pos: [0, 1, 14], look: [0, 0, 0], fov: 38, shadow: 1 }), P = layout(), n = P.length, U = { uT: { value: 0 }, uG: { value: calm ? 2 : 0 }, uK: { value: 600 }, uW: { value: 1 } }; st.sway = .03; st.sun.castShadow = false; st.sun.intensity = 2.3; st.sun.position.set(-7, 8, 9)
  let view = first, sel = -1, hov = -1, path: number[] | null = null, dead = false, sy = 1, sc = 1, dist = 12, near = 1, rot = -.5, rotT = -.5, tilt = .12, tiltT = .12, open = calm ? 1 : 0, dirty = true, tick = 0, ox = .8
  const own = <T extends Mesh | Points>(m: T) => { m.userData.own = true; m.frustumCulled = false; return m }, root = new Group(), far = new Group(); st.scene.add(far, root); const at = P.map(() => new Vector3()), base = P.map(() => new Vector3()), size = IDS.map((k, i) => k === 'funksiya' ? 2.5 : Math.min(1.75, .85 + DEG[i] * .1)), bright = new Float32Array(n).fill(1)
  const mt = new MeshStandardMaterial({ roughness: .2, metalness: .05, flatShading: true }); mt.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * .2;') }
  const stars = own(new InstancedMesh(gem(), mt, n)), tone = C.map(c => new Color(GROUPS[c.g].s)), dim = new Color('#33458f'), col = new Color(); st.scene.add(stars)
  /* light around the stars and small stars far away */
  const halo = new BufferGeometry(), hp = new Float32Array(n * 3), hs = new Float32Array(n), hc = new Float32Array(n * 3); halo.setAttribute('position', new BufferAttribute(hp, 3)); halo.setAttribute('aS', new BufferAttribute(hs, 1)); halo.setAttribute('aC', new BufferAttribute(hc, 3)); halo.setAttribute('aP', new BufferAttribute(Float32Array.from(IDS, (_, i) => i * .618 % 1), 1))
  const dots = () => new ShaderMaterial({ uniforms: U, vertexShader: DOTS.v, fragmentShader: DOTS.f, ...LIGHT }); root.add(own(new Points(halo, dots())))
  { const N = 520, p = new Float32Array(N * 3), s = new Float32Array(N), c = new Float32Array(N * 3), w = new Float32Array(N); for (let i = 0; i < N; i++) { const a = i * 2.39996, y = 1 - 2 * (i + .5) / N, r = Math.sqrt(1 - y * y), R = 17 + (i * 7.3 % 9); p.set([Math.cos(a) * r * R, y * R * .8, Math.sin(a) * r * R], i * 3); s[i] = .1 + (i * 13 % 10) * .02; w[i] = i * .381 % 1; c.set(i % 7 ? [.62, .72, 1] : [1, .85, .55], i * 3) } const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(p, 3)); g.setAttribute('aS', new BufferAttribute(s, 1)); g.setAttribute('aC', new BufferAttribute(c, 3)); g.setAttribute('aP', new BufferAttribute(w, 1)); far.add(own(new Points(g, dots()))) }
  /* threads: thin tubes, slightly bent away from the middle */
  const SEG = 14, K = 4, V = LINKS.length * (SEG + 1) * K, A = { p: new Float32Array(V * 3), n: new Float32Array(V * 3), c: new Float32Array(V * 3), u: new Float32Array(V), i: new Float32Array(V), l: new Float32Array(V), h: new Float32Array(V) }, rope = new BufferGeometry(), ix: number[] = []
  LINKS.forEach((_, m) => { for (let s = 0; s < SEG; s++) for (let k = 0; k < K; k++) { const a = (m * (SEG + 1) + s) * K + k, b = (m * (SEG + 1) + s) * K + (k + 1) % K; ix.push(a, a + K, b, b, a + K, b + K) } for (let s = 0; s <= SEG; s++) for (let k = 0; k < K; k++) { const v = (m * (SEG + 1) + s) * K + k; A.u[v] = s / SEG; A.i[v] = m } })
  rope.setIndex(ix); for (const [k, v, q] of [['position', A.p, 3], ['aN', A.n, 3], ['aC', A.c, 3], ['aU', A.u, 1], ['aI', A.i, 1], ['aL', A.l, 1], ['aH', A.h, 1]] as [string, Float32Array, number][]) rope.setAttribute(k, new BufferAttribute(v, q)); root.add(own(new Mesh(rope, new ShaderMaterial({ uniforms: U, vertexShader: ROPE.v, fragmentShader: ROPE.f, transparent: true, depthWrite: false }))))
  const place = () => {
    P.forEach((p, i) => { base[i].set(p.x * sc, p.y * sc * sy, p.z * sc); base[i].toArray(hp, i * 3) }); halo.attributes.position.needsUpdate = true; const q = new Vector3(), a = new Vector3(), b = new Vector3(), c = new Vector3(), t = new Vector3(), e = new Vector3(), f = new Vector3(), up = new Vector3(.13, 1, .21).normalize()
    ENDS.forEach(([i, j], m) => { a.copy(base[i]); b.copy(base[j]); c.copy(a).add(b).multiplyScalar(.5); const len = a.distanceTo(b); q.copy(c); if (q.length() < .3) q.copy(up); c.addScaledVector(q.normalize(), len * .13)
      for (let s = 0; s <= SEG; s++) { const u = s / SEG, w = 1 - u; q.set(0, 0, 0).addScaledVector(a, w * w).addScaledVector(c, 2 * u * w).addScaledVector(b, u * u); t.copy(c).sub(a).multiplyScalar(w).addScaledVector(b, u).addScaledVector(c, -u).normalize(); e.crossVectors(t, up).normalize(); f.crossVectors(t, e)
        for (let k = 0; k < K; k++) { const v = ((m * (SEG + 1) + s) * K + k) * 3, h = k / K * Math.PI * 2; q.toArray(A.p, v); A.n[v] = e.x * Math.cos(h) + f.x * Math.sin(h); A.n[v + 1] = e.y * Math.cos(h) + f.y * Math.sin(h); A.n[v + 2] = e.z * Math.cos(h) + f.z * Math.sin(h) } } })
    rope.attributes.position.needsUpdate = rope.attributes.aN.needsUpdate = true
  }
  const act = () => hov >= 0 ? hov : sel, step = (i: number, j: number) => { const a = path!.indexOf(i), b = path!.indexOf(j); return a >= 0 && b >= 0 && Math.abs(a - b) === 1 }
  /** colours after every change: what is chosen shines, the rest steps back */
  const paint = () => {
    const a = act(), way = a < 0 && path; IDS.forEach((k, i) => { const on = view.on(k), lit = view.lit(k), b = way ? way.includes(i) ? 1.1 : .2 : a >= 0 ? i === a ? 1.25 : NEAR[a].includes(i) ? 1 : .2 : on ? 1 : .2; bright[i] = b; stars.setColorAt(i, col.copy(tone[i]).lerp(dim, lit ? 0 : .78).lerp(dim, b < .5 ? .75 : 0)); const c = raw(GROUPS[C[i].g].s), z = lit ? b * .72 : b * .12; hc.set([c[0] * z, c[1] * z, c[2] * z], i * 3); hs[i] = size[i] * (i === a ? 1.5 : .95) })
    if (stars.instanceColor) stars.instanceColor.needsUpdate = true; halo.attributes.aC.needsUpdate = halo.attributes.aS.needsUpdate = true
    LINKS.forEach((l, m) => { const [i, j] = ENDS[m], s = view.link(linkKey(l)), on = view.on(l.a) && view.on(l.b), h = way ? step(i, j) ? 1 : .1 : a >= 0 ? i === a || j === a ? 1 : .1 : on ? s === 'none' ? .34 : s === 'norm' ? .56 : .82 : .1, c0 = raw(s === 'ok' ? '#5fe0d8' : s === 'weak' ? '#ffc83d' : s === 'bad' ? '#ff6b80' : s === 'none' ? '#7c90d8' : GROUPS[C[i].g].s), c1 = s === 'norm' ? raw(GROUPS[C[j].g].s) : c0
      for (let q = 0; q <= SEG; q++) for (let k = 0; k < K; k++) { const v = (m * (SEG + 1) + q) * K + k, u = q / SEG; A.c[v * 3] = c0[0] + (c1[0] - c0[0]) * u; A.c[v * 3 + 1] = c0[1] + (c1[1] - c0[1]) * u; A.c[v * 3 + 2] = c0[2] + (c1[2] - c0[2]) * u; A.l[v] = LOOK[s] + (l.k === 'vs' && LOOK[s] === 1 ? 1 : 0); A.h[v] = h } })
    for (const k of ['aC', 'aL', 'aH']) rope.attributes[k].needsUpdate = true; dirty = true; st.wake()
  }
  /* names: buttons in HTML, so that they can be reached with the keyboard and read aloud */
  const tags: (Tag & { b: HTMLButtonElement; w: number; force: boolean })[] = IDS.map((k, i) => { const el = document.createElement('div'), b = document.createElement('button'); el.className = 'osm-n'; b.type = 'button'; el.append(b); box.append(el); const g = { el, b, at: at[i], on: false, w: 0, force: false }; b.onclick = () => pick(i === sel ? null : k); b.onfocus = () => { if (b.matches(':focus-visible')) { g.force = true; dirty = true; st.wake() } }; b.onblur = () => { g.force = false; dirty = true }; b.onpointerenter = e => { if (e.pointerType === 'mouse') hover(i) }; b.onpointerleave = () => hover(-1); st.tags.push(g); return g })
  const v = new Vector3(), tan = Math.tan(19 * Math.PI / 180), scr = (i: number): [number, number, number, number] => { v.copy(at[i]).project(st.cam); return [(v.x + 1) / 2 * box.clientWidth, (1 - v.y) / 2 * box.clientHeight, v.z, .165 * size[i] * box.clientHeight / (2 * tan * Math.max(2, st.cam.position.distanceTo(at[i])))] }
  const cut = (a: Box, b: Box) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]
  /** a name stands under its star or above it; it must not cover other names and, where possible, other stars */
  const labels = () => {
    const a = act(), way = a < 0 && path, W = box.clientWidth, H = box.clientHeight, { right: cr, bottom: cb, over } = room(sel >= 0), put: Box[] = [], S = IDS.map((_, i) => scr(i)), max = a >= 0 || way ? 40 : W < 700 ? 12 : 30, body = S.map(([x, y, , r]): Box => [x - r * .8, y - r * .8, x + r * .8, y + r * .8])
    const L = IDS.map((k, i) => ({ i, s: tags[i].force ? 1e5 : i === a ? 1e4 : way ? way.includes(i) ? 2e3 - way.indexOf(i) : -1 : a >= 0 ? NEAR[a].includes(i) ? 1e3 + DEG[i] : -1 : view.on(k) ? DEG[i] * 7 + at[i].z * 7 + (tags[i].on ? 14 : 0) : -1 })).sort((p, q) => q.s - p.s); let m = 0
    for (const { i, s } of L) { const g = tags[i]; g.on = false; if (s >= 0 && m < max) { const [x, y, z, r] = S[i], w = g.w / 2 + 3, big = i === a ? 34 : 24, must = s >= 1e3; let ok = -1
        for (const q of must ? [0, 1, 2, 3] : [0, 1]) { const up = q % 2, t = up ? y - r - big - 1 : y + r + 1, b: Box = [x - w, t, x + w, t + big]; if (z >= 1 || b[0] < 2 || b[2] > W - cr - 2 || b[1] < 2 || b[3] > H - cb - 4 || over.some(o => cut(b, o)) || (i !== a && put.some(o => cut(b, o))) || (q < 2 && body.some((o, j) => j !== i && bright[j] > .5 && cut(b, o)))) continue; ok = up; put.push(b); break }
        if (ok >= 0) { g.on = true; m++; g.b.style.top = (ok ? -r - big : r + 1).toFixed(0) + 'px' } } g.el.classList.toggle('on', g.on); g.el.classList.toggle('sel', i === a) }
  }
  const hover = (i: number) => { if (i === hov) return; hov = i; box.style.cursor = i >= 0 ? 'pointer' : 'grab'; paint() }
  const hit = (x: number, y: number, r: number) => { let best = -1, bd = 1e9; for (let i = 0; i < n; i++) { const [a, b, z, q] = scr(i), d = Math.hypot(a - x, b - y) - q; if (z < 1 && d < r && d < bd) { bd = d; best = i } } return best }
  /* dragging turns the sky, a click chooses a star */
  let dn: { x: number; y: number; r: number; t: number; mv: boolean } | null = null; const loc = (e: PointerEvent) => { const r = box.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] as const }
  const down = (e: PointerEvent) => { if ((e.target as HTMLElement).closest('button,a,aside')) return; const [x, y] = loc(e); dn = { x, y, r: rotT, t: tiltT, mv: false } }, move = (e: PointerEvent) => { const [x, y] = loc(e); if (dn) { const dx = x - dn.x, dy = y - dn.y; if (!dn.mv && Math.hypot(dx, dy) < 6) return; dn.mv = true; rotT = dn.r + dx * .0062; if (e.pointerType === 'mouse') tiltT = Math.max(-.7, Math.min(.8, dn.t + dy * .004)); dirty = true; st.wake() } else if (e.pointerType === 'mouse' && e.target instanceof HTMLCanvasElement) hover(hit(x, y, 9)) }
  const up = (e: PointerEvent) => { const d = dn; dn = null; if (!d || d.mv) return; const [x, y] = loc(e), i = hit(x, y, e.pointerType === 'mouse' ? 12 : 20); hov = -1; if (i >= 0 || sel >= 0) pick(i >= 0 ? IDS[i] : null) }, stop = () => { dn = null }
  box.style.touchAction = 'pan-y'; box.style.cursor = 'grab'; box.addEventListener('pointerdown', down); addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', stop); st.off.push(() => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', stop) })
  const lookT = new Vector3(), posT = new Vector3()
  const turned = (o: Vector3, i: number, r: number, t: number) => { const p = base[i], x = p.x * Math.cos(r) + p.z * Math.sin(r), z = -p.x * Math.sin(r) + p.z * Math.cos(r); return o.set(x, p.y * Math.cos(t) - z * Math.sin(t), p.y * Math.sin(t) + z * Math.cos(t)) }, Q9 = P.map(() => new Vector3())
  /** the smallest distance from which all these stars are seen in the free part of the window */
  const fit = (ids: number[], r: number, t: number) => { const { top: ct, right: cr, bottom: cb } = room(sel >= 0), W = box.clientWidth, H = box.clientHeight, fx = (W - cr) / W, fy = (H - cb - ct) / H, tx = tan * W / H * fx, ty = tan * fy; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z = 0; ids.forEach((i, k) => { const q = turned(Q9[k], i, r, t); x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); z += q.z / ids.length }); const x = (x0 + x1) / 2, y = (y0 + y1) / 2; let d = 5.4; ids.forEach((_, k) => { const q = Q9[k]; d = Math.max(d, q.z - z + (Math.abs(q.x - x) + .85) / tx, q.z - z + (Math.abs(q.y - y) + .62) / ty) }); return { x: x + (1 - fx) * d * tan * W / H, y: y - (cb - ct) / H * d * tan, z, d, f: Q9[0].z } }
  /** where the camera goes: to the whole sky, or to one star with its neighbours, or to a chain; the sky turns to the side from which they are seen best */
  const aim = (turn = true) => {
    const ids = sel >= 0 ? [sel, ...NEAR[sel]] : path; if (!ids) { const { top, bottom } = room(false), y = (top - bottom) / box.clientHeight * dist * near * tan; lookT.set(0, y, 0); posT.set(0, .6 + y, dist * near); return }
    if (turn) { let best = 1e9, to = rot; for (let i = -12; i < 12; i++) { const r = rot + i / 12 * Math.PI, f = fit(ids, r, .06), c = f.d - (sel >= 0 ? .3 * f.f : 0) + Math.abs(i) * .1; if (c < best) { best = c; to = r } } rotT = to; tiltT = .06 }
    const f = fit(ids, rotT, tiltT), d = Math.min(f.d, dist * 1.05) * near; lookT.set(f.x, f.y, f.z); posT.set(f.x, f.y + .2, f.z + d)
  }
  st.onSize = (w, h) => { const as = w / h, tall = as < 1.05, { top, bottom } = room(false); sy = tall ? 1.04 : .56; sc = tall ? 4.1 : 5.4; ox = tall ? .5 : .8; dist = Math.max(sc * sy * 1.13 / tan * h / (h - top - bottom), sc * (tall ? .86 : 1.02) / (tan * as)); U.uK.value = h * st.ren.getPixelRatio() / (2 * tan); U.uW.value = Math.max(1, dist * 520 / (h * 14)); place(); aim(false); dirty = true }
  /* Igrek circles among the stars and comes to the one that is chosen; along a chain he flies from star to star */
  const igr = calm ? null : await hero('igrek', st, .46).catch(() => null), bp = new Vector3(-9, 3, 2), bv = new Vector3(), bt = new Vector3(), was = new Vector3(); let leg = 0, legT = 0, face = 0, mood = '', side = -1, lift = .2; if (igr) { st.scene.add(igr.root); igr.play('Fly') } const say = (k: string) => { if (mood !== k) { mood = k; igr!.play(k, .4) } }
  /** he comes from the side where he covers fewer neighbours and threads */
  const seat = () => { if (sel < 0) return; const c = turned(new Vector3(), sel, rotT, tiltT), q = new Vector3(); let best = 1e9; for (const s of [-1, 1]) for (const l of [.12, .5, -.34]) { let k = l === .12 ? 0 : .25; const x = c.x + s * (.62 + .1 * size[sel]), y = c.y + l; for (const j of NEAR[sel]) { turned(q, j, rotT, tiltT); for (const u of [1, .75, .5]) k += Math.exp(-(((c.x + (q.x - c.x) * u - x) / .5) ** 2) - ((c.y + (q.y - c.y) * u - y) / .3) ** 2) } if (k < best) { best = k; side = s; lift = l } } }
  const bird = (dt: number, t: number) => {
    if (!igr) return; const way = sel < 0 && path; if (sel >= 0) bt.copy(at[sel]).add(v.set(side * (.62 + .1 * size[sel]), lift + Math.sin(t * 1.9) * .05, .3)); else if (way) { legT += dt; if (legT > 1.15) { legT = 0; leg = (leg + 1) % (way.length + 2) } bt.copy(at[way[Math.min(leg, way.length - 1)]]).add(v.set(-.2, .42, .3)) } else bt.set(Math.cos(t * .27) * sc * ox, Math.sin(t * .41) * sc * sy * .55 + .4, Math.sin(t * .27) * sc * .7)
    was.copy(bp); const w = way ? 3.2 : sel >= 0 ? 2.4 : 1.3; bv.addScaledVector(v.copy(bt).sub(bp), w * w * dt).multiplyScalar(Math.max(0, 1 - 2 * w * dt)); bp.addScaledVector(bv, dt); igr.root.position.copy(bp); const s = bv.length(), there = sel >= 0 && s < .5, to = there ? side < 0 ? 0 : Math.PI : Math.atan2(-bv.z, bv.x); let df = (to - face) % (2 * Math.PI); if (df > Math.PI) df -= 2 * Math.PI; if (df < -Math.PI) df += 2 * Math.PI; if (there || s > .15) face += df * Math.min(1, dt * 3.5); igr.root.rotation.set(0, face, Math.max(-.5, Math.min(.5, bv.y * .22)), 'YXZ'); say(there || way || s > 2.2 || bv.y > .15 ? 'Fly' : 'Glide')
  }
  const m4 = new Matrix4(), Q = new Quaternion(), ax = new Vector3(0, 0, 1), s3 = new Vector3(), Y = new Vector3(0, 1, 0), Q2 = new Quaternion()
  st.upd.push((dt, t) => {
    if (!calm) U.uT.value += dt; if (open < 1) { open = Math.min(1, open + dt / 1.9); U.uG.value = Math.max(0, (open - .35) / .65) * 1.02; dirty = true }
    if (sel < 0 && hov < 0 && !path && !dn && !calm) { rotT += dt * .055 } const k = calm ? 1 : 1 - Math.exp(-dt * 4.2), k2 = calm ? 1 : 1 - Math.exp(-dt * 3); rot += (rotT - rot) * k; tilt += (tiltT - tilt) * k; st.look.lerp(lookT, k2); st.pos.lerp(posT, k2); root.rotation.set(tilt, rot, 0); far.rotation.set(tilt * .4, rot * .35, 0)
    const f = 1 - (1 - open) ** 3; root.scale.setScalar(.25 + .75 * f)
    for (let i = 0; i < n; i++) { turned(at[i], i, rot, tilt).multiplyScalar(.25 + .75 * f); const q = size[i] * (.62 + .38 * Math.min(1, bright[i])) * f; Q.setFromAxisAngle(ax, calm ? 0 : t * .22 + i); Q2.setFromAxisAngle(Y, calm ? .25 : Math.sin(t * .7 + i * 1.3) * .5); stars.setMatrixAt(i, m4.compose(at[i], Q2.multiply(Q), s3.setScalar(q))) } stars.instanceMatrix.needsUpdate = true
    bird(dt, t); if (dirty || ++tick % 9 === 0) { dirty = false; st.cam.updateMatrixWorld(); labels() }
  })
  const names = () => tags.forEach((g, i) => { const s = view.name(IDS[i]); if (g.b.textContent !== s) { g.b.textContent = s; g.w = g.b.offsetWidth } })
  names(); st.size(); st.pos.set(0, .6, dist * 1.25); aim(false); paint(); document.fonts?.ready.then(() => { if (!dead) { tags.forEach(g => { g.w = g.b.offsetWidth }); dirty = true } }); await st.start()
  return {
    set(q) { view = q; names(); paint() }, zoom(k) { near = Math.max(.45, Math.min(1.15, k)); aim(false); dirty = true; st.wake() }, dispose() { dead = true; st.dispose() },
    go(ids, chain) { const L = (ids ?? []).map(k => IX.get(k) ?? -1).filter(i => i >= 0), i = !chain && L.length ? L[0] : -1, w = chain && L.length ? L : null; if (i === sel && w?.join() === path?.join()) return; sel = i; path = w; hov = -1; leg = 0; legT = 0; aim(); seat(); paint() }
  }
}
