import { AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, CatmullRomCurve3, Color, DoubleSide, Fog, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, PointLight, Quaternion, SRGBColorSpace, ShaderMaterial, Shape, ShapeGeometry, SphereGeometry, Sprite, SpriteMaterial, Vector3, Vector4, type Material, type Object3D } from 'three'
import { LOOK, PLANE, SPRING as SP, bow, crown as barsOf, half as AW, pattern, quarters, rise as AR, trace } from '../data/gates'
import type { CityId, Crit } from '../data/items'
import { SIGN } from '../ui/crit'
import type { Seg } from '../ui/girih'
import { dot } from './life'
import { screen } from './screen'
import { Line3, Stage, dress, gltf, hero, peaks, order, still } from './stage'

/** The gate of a city at night. The doors are dark glass with the coordinate plane; the graph of the city, its four parts, four star lamps and four nested arches of light belong to the four criteria: a right answer lights a lamp, an arch and a part of the graph.
 *  The bars on the top show the same function as a row of values, and the stars of the girih at the sides get sharper where the function is bigger.
 *  Three lamps open the doors: the sun rises and the next city can be seen behind them. The model and its sizes: blender/nx_gate.py */
export interface GateApi { show(marks: (boolean | null)[], open: boolean): void; dispose(): void }
const NIGHT = 1, U = .4, OY = 1.66, HX = 1.64, NX = [-1.725, -.575, .575, 1.725], NY = 5.97, NZ = .83, NEST = [-3.62, 4.94, -.45], TOP = 6.755, CR: Crit[] = ['c', 'g', 'm', 'a'], sm = (x: number) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t) }
const NINE = Object.keys(LOOK) as CityId[]

/* ------------------------------ the arch: four steps, the first one is next to the doors */
const AZ = (i: number) => -.14 + .21 * i
/** from the top of an arch down to the ground on both sides; `s` is the way from the top, 0..1 */
function edge(i: number, d: number) {
  const a = AW(i) + d, r = AR(i) + d * 1.18, H: [number, number][] = []; for (let k = 0; k <= 20; k++) { const q = Math.sin(k / 20 * Math.PI / 2); H.push([a * q, SP + bow(q, r)]) } for (let k = 1; k <= 9; k++) H.push([a, SP + (.06 - SP) * k / 9])
  const L = [0]; for (let k = 1; k < H.length; k++) L.push(L[k - 1] + Math.hypot(H[k][0] - H[k - 1][0], H[k][1] - H[k - 1][1])); const n = L[L.length - 1]
  return [...H.map(([x, y], k) => [-x, y, L[k] / n]).reverse(), ...H.slice(1).map(([x, y], k) => [x, y, L[k + 1] / n])]
}
/** flat bands along the arches: [ring, offset and depth of the first line, of the second one, light at the first line, at the second one] */
function bands(B: [number, number, number, number, number, number, number][]) {
  const P: number[] = [], A: number[] = [], X: number[] = []
  for (const [i, d0, z0, d1, z1, v0, v1] of B) { const a = edge(i, d0), b = edge(i, d1), n = a.length, o = P.length / 3; a.forEach((p, k) => { P.push(p[0], p[1], z0, b[k][0], b[k][1], z1); A.push(p[2], v0, i, b[k][2], v1, i) }); for (let k = 0; k < n - 1; k++) { const j = o + k * 2; X.push(j, j + 1, j + 2, j + 2, j + 1, j + 3) } }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(P), 3)); g.setAttribute('a', new BufferAttribute(new Float32Array(A), 3)); g.setIndex(X); return g
}
const ARC_V = 'attribute vec3 a; varying vec3 vA; void main() { vA = a; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }'
const ARC_F = `uniform vec4 uK; uniform vec3 uC[4]; uniform float uT, uF, uW, uG; varying vec3 vA;
void main() { vec4 m = step( abs( vec4( 0., 1., 2., 3. ) - vA.z ), vec4( .5 ) ); float k = dot( uK, m ); vec3 c = uC[0] * m.x + uC[1] * m.y + uC[2] * m.z + uC[3] * m.w;
float on = k > .001 ? 1. - smoothstep( k * 1.04 - .03, k * 1.04, vA.x ) : 0., run = pow( .5 + .5 * sin( vA.x * 13. - uT * 2.6 + vA.z * .9 ), 3. ), head = k > .001 && k < .999 ? smoothstep( .07, 0., abs( vA.x - k * 1.04 ) ) : 0., w = smoothstep( .16, 0., abs( vA.x + vA.z * .12 - uW * 1.7 + .2 ) );
vec3 o = uG > .5 ? c * pow( 1. - vA.y, 2.6 ) * ( on * ( .5 + .22 * run ) + head + w * 1.4 ) * uF : mix( c * ( .1 + .1 * uF ), mix( c, vec3( 1. ), .06 + .5 * run ), on ) + vec3( head + w );
gl_FragColor = vec4( o, 1. );
#include <colorspace_fragment>
}`
/** glass with light behind it: the field above the doors and the two screens at the sides, where the light climbs with every lamp */
const PANE_V = 'varying vec3 vP; void main() { vec4 p = modelMatrix * vec4( position, 1. ); vP = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }'
const PANE_F = `uniform vec3 uA, uB; uniform float uL, uT, uF, uS; varying vec3 vP;
void main() { vec3 o; vec3 deep = vec3( .008, .02, .1 );
if ( uS > .5 ) { float y = ( vP.y - .64 ) / 4.72, e = smoothstep( uL + .004, uL - .012, y ), top = smoothstep( .05, 0., abs( y - uL ) ) * step( .01, uL ); vec3 c = mix( uA, uB, y ); o = mix( deep + c * .05, c * ( .62 + .22 * sin( y * 22. - uT * 2. ) ) * uF, e ) + top * c * .8; }
else { float y = ( vP.y - 3.5 ) / 1.05, r = length( vec2( vP.x * .62, y * .9 ) ); vec3 c = mix( uB, uA, clamp( r, 0., 1. ) ); o = deep + c * ( .1 + .75 * uL ) * ( 1. - .55 * r ) * uF * ( .9 + .1 * sin( uT * 1.3 + vP.x * 3. ) ); }
gl_FragColor = vec4( o, 1. );
#include <colorspace_fragment>
}`

/** light on the stones: bright at the doors, fading towards the viewer */
function ray() { const c = document.createElement('canvas'); c.width = 128; c.height = 256; const x = c.getContext('2d')!, a = x.createLinearGradient(0, 0, 0, 256); a.addColorStop(0, 'rgba(255,255,255,1)'); a.addColorStop(.35, 'rgba(255,255,255,.5)'); a.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = a; x.fillRect(0, 0, 128, 256); x.globalCompositeOperation = 'destination-in'; const b = x.createLinearGradient(0, 0, 128, 0); b.addColorStop(0, 'rgba(0,0,0,0)'); b.addColorStop(.28, '#000'); b.addColorStop(.72, '#000'); b.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = b; x.fillRect(0, 0, 128, 256); return new CanvasTexture(c) }
/** the sign of a criterion for the glass of its lamp */
function sign(k: Crit) { const c = document.createElement('canvas'); c.width = c.height = 192; const x = c.getContext('2d')!; x.scale(8, 8); x.strokeStyle = '#fff'; x.lineWidth = 2.1; x.lineCap = x.lineJoin = 'round'; x.stroke(new Path2D(SIGN[k])); const m = new CanvasTexture(c); m.colorSpace = SRGBColorSpace; m.anisotropy = 4; return m }

export async function mountGate(box: HTMLElement, id: CityId, next: CityId | undefined, marks0: (boolean | null)[], open0: boolean): Promise<GateApi> {
  order('gate', 'iks', 'igrek'); const calm = still(), P = PLANE[id], st = new Stage(box, { pos: [0, 2.9, 17.2], look: [0, 3.95, 0], fov: 28.7, fitW: 7.7, turn: .34, shadow: 8.5, air: 'gold' }), g = await gltf('gate'), root = g.scene.clone(true), node = (n: string) => root.getObjectByName(n) as Object3D; st.sway = .035
  const own: { dispose(): void }[] = [], keep = <T extends { dispose(): void }>(x: T) => { own.push(x); return x }, V = (x: number, y: number, z: number) => new Vector3(x, y, z), glowing = (c: string, o = 0) => keep(new MeshBasicMaterial({ map: dot(), color: c, transparent: true, opacity: o, depthWrite: false, blending: AdditiveBlending, fog: false })), halo = (c: string, s: number, m: Object3D = st.scene) => { const q = new Sprite(keep(new SpriteMaterial({ map: dot(), color: c, transparent: true, opacity: 0, depthWrite: false, blending: AdditiveBlending, fog: false }))); q.scale.setScalar(s); m.add(q); return q }
  st.glow = .22; node('Stage').removeFromParent(); dress(root, st.U); peaks(root, st, .125, 100); st.scene.add(root); const fog = st.scene.fog as Fog; fog.near = 23; fog.far = 92

  /* the colours of the city: enamel strips, glass above the doors, screens at the sides, four arches */
  const [ca, cb] = LOOK[id], A = new Color(ca), B = new Color(cb), enamel: MeshStandardMaterial[] = [], uT = st.U.uT, uF = { value: 1 }, uL = { value: 0 }
  const pane = (s: number) => keep(new ShaderMaterial({ vertexShader: PANE_V, fragmentShader: PANE_F, side: DoubleSide, toneMapped: false, uniforms: { uA: { value: A }, uB: { value: B }, uL, uT, uF, uS: { value: s } } })), PM = pane(0), SM = pane(1)
  root.traverse(o => { const m = o as Mesh, n = (m.material as Material | undefined)?.name ?? ''; if (/^pane/.test(n) || /^screen/.test(n)) { m.material = n[0] === 'p' ? PM : SM; m.castShadow = m.receiveShadow = false } else if (/^skin/.test(n)) { const s = m.material as MeshStandardMaterial; s.color.copy(A); s.emissive.copy(A); if (!enamel.includes(s)) enamel.push(s) } })
  const AU = { uK: { value: new Vector4() }, uC: { value: [0, 1, 2, 3].map(i => new Color().lerpColors(B, A, i / 3)) }, uT, uF, uW: { value: 0 } }, arc = (g: number) => keep(new ShaderMaterial({ vertexShader: ARC_V, fragmentShader: ARC_F, toneMapped: false, side: DoubleSide, uniforms: { ...AU, uG: { value: g } }, ...(g ? { transparent: true, depthWrite: false, blending: AdditiveBlending } : {}) }))
  const four = [0, 1, 2, 3], core = new Mesh(keep(bands(four.map(i => [i, .025, AZ(i) + .008, .072, AZ(i) + .008, 0, 0]))), arc(0)), aura = new Mesh(keep(bands(four.flatMap(i => [[i, .048, AZ(i) + .005, .168, AZ(i) + .005, 0, .92], [i, .048, AZ(i) + .005, .002, AZ(i) + .005, 0, .3], [i, .002, AZ(i), .002, i ? AZ(i - 1) + .01 : -.3, .3, 1]] as [number, number, number, number, number, number, number][]))), arc(1)); core.frustumCulled = aura.frustumCulled = false; aura.renderOrder = 2; st.scene.add(core, aura)

  /* the girih: thin bars of metal; at the sides the angle of the stars follows the function of the city */
  const metal = keep(new MeshStandardMaterial({ color: '#f3f6ff', roughness: .32 })), brass = keep(new MeshStandardMaterial({ color: '#e6c27c', roughness: .28 })), unit = keep(new BoxGeometry(1, 1, 1)), M4 = new Matrix4(), QQ = new Quaternion(), one = V(1, 1, 1), axis = V(0, 0, 1), tmp = V(0, 0, 0)
  const lay = (S: [Seg[], number, number][], w: number, d: number, m: Material) => { const n = S.reduce((q, [s]) => q + s.length, 0), I = new InstancedMesh(unit, m, n); let i = 0; axis.set(0, 0, 1); for (const [s, dx, z] of S) for (const [x0, y0, x1, y1] of s) I.setMatrixAt(i++, M4.compose(tmp.set((x0 + x1) / 2 + dx, (y0 + y1) / 2, z), QQ.setFromAxisAngle(axis, Math.atan2(y1 - y0, x1 - x0)), one.set(Math.hypot(x1 - x0, y1 - y0) + w * .8, w, d))); I.receiveShadow = true; I.frustumCulled = false; own.push(I); st.scene.add(I) }
  const G = pattern(id); lay([[G.side, -2.575, .725], [G.side, 2.575, .725], [G.top, 0, -.3]], .019, .03, metal); lay([[G.field, 0, .706]], .017, .016, brass)

  /* the lamps: a star of glass with the sign of its criterion */
  const proto = node('Lamp'), face = keep(new PlaneGeometry(.5, .5)); proto.removeFromParent(); const lamps = NX.map((x, i) => {
    const o = proto.clone(true); o.position.set(x, NY, NZ); let glow!: MeshStandardMaterial; o.traverse(q => { const m = q as Mesh; if (m.isMesh && /^glow/.test((m.material as Material).name)) { glow = keep((m.material as MeshStandardMaterial).clone()); glow.onBeforeCompile = () => { /* a plain material */ }; glow.vertexColors = false; glow.color.set('#2a3f9a'); glow.emissive.set('#ffbe4a'); glow.emissiveIntensity = 0; m.material = glow; m.castShadow = false } })
    const mark = keep(new MeshBasicMaterial({ map: keep(sign(CR[i])), color: '#a9bcff', transparent: true, depthWrite: false, toneMapped: false, fog: false })), I = new Mesh(face, mark); I.position.z = .085; o.add(I); st.scene.add(o); const h = halo('#ffc25a', 2.5), w = new Mesh(keep(new PlaneGeometry(1.5, 1.4)), glowing('#ff9a3a')); h.position.set(x, NY, NZ + .3); w.position.set(x, NY, NZ - .04); st.scene.add(w); return { o, glow, mark, h, w, k: 0 } })
  const lit = new PointLight('#ffc27a', 0, 13, 1.6), door = new PointLight(cb, 0, 16, 1.6), torch = new PointLight('#c4d4ff', 0, 15, 1.35); torch.position.set(0, 6.4, 6.5) /* its reflection stays above the doors */; lit.position.set(0, 5.4, 3.6); door.position.set(0, 2.2, -2.6); st.scene.add(torch, lit, door)

  /* the graph: a thin line that waits and the golden one that covers it, both turn together with their door */
  const leaf = [node('LeafL'), node('LeafR')], Q = quarters(id), gold = keep(new MeshStandardMaterial({ color: '#ffd05a', roughness: .3, emissive: '#ffb32e', emissiveIntensity: 1.35 })), dim = keep(new MeshStandardMaterial({ color: '#8ea6f0', roughness: .4, emissive: '#7f9bf5', emissiveIntensity: .42 })), ball = keep(new SphereGeometry(.062, 18, 12)), spark = halo('#ffe2a0', 1)
  const part = Q.map(([x0, x1]) => { const s = x0 + x1 < 0 ? 0 : 1, T = trace(P.f, x0, x1, 61), z = .15, at = (t: number): [number, number, number] => { const j = Math.min(59.999, t * 60), i = Math.floor(j), k = j - i; return [U * (T[i][0] + (T[i + 1][0] - T[i][0]) * k) + (s ? -HX : HX), U * (T[i][1] + (T[i + 1][1] - T[i][1]) * k), z] }, a = new Line3(61, .02, '#8ea6f0', 8), b = new Line3(61, .037, '#ffd05a', 8); a.set(at); (a.mesh.material as Material).dispose(); a.mesh.material = dim; (b.mesh.material as Material).dispose(); b.mesh.material = gold; b.mesh.visible = false; a.mesh.castShadow = b.mesh.castShadow = false; leaf[s].add(a.mesh, b.mesh); return { s, at, B: b, x0, x1, nails: [] as Mesh[] } })
  P.pts.forEach(([x, y]) => { const s = x < 0 ? 0 : 1, m = new Mesh(ball, dim); m.position.set(U * x + (s ? -HX : HX), U * y, .15); leaf[s].add(m); part.forEach(q => { if (x >= q.x0 - 1e-6 && x <= q.x1 + 1e-6) q.nails.push(m) }) })
  const seal = node('Seal'); seal.position.set(0, OY, .2)
  const tags = ([[P.ax?.[0] ?? 'x', 1.44, -.2], [P.ax?.[1] ?? 'y', .22, 1.42], ...(P.one === '' ? [] : [['1', U, -.21], ['1', -.17, U]])] as [string, number, number][]).map(([s, x, y]) => { const q = st.tag('ax' + (s === '1' ? ' one' : '')); q.set(s); q.at.set(x, OY + y, .22); return q })

  /* the crown: bars whose height is the value of the same function; the bars of a lit part turn into gold */
  const bars = barsOf(id).map(b => ({ x: b.x * .685, h: .14 + 1.02 * b.h, q: b.q, k: 0 })), crown = [metal, gold].map(m => { const I = new InstancedMesh(unit, m, bars.length); I.frustumCulled = false; own.push(I); st.scene.add(I); return I }); crown[0].castShadow = true; QQ.identity()
  bars.forEach((b, i) => crown[0].setMatrixAt(i, M4.compose(tmp.set(b.x, TOP + b.h / 2, .45), QQ, one.set(.074, b.h, .15)))); const raise = () => { QQ.identity(); bars.forEach((b, i) => { const h = Math.max(1e-4, b.h * b.k); crown[1].setMatrixAt(i, M4.compose(tmp.set(b.x, TOP + h / 2, .46), QQ, one.set(b.k > 0 ? .082 : 1e-4, h + .012, .16))) }); crown[1].instanceMatrix.needsUpdate = true }
  const gild = (i: number, k: number) => { const q = part[i]; q.B.mesh.visible = k > 0; if (k > 0) q.B.set(t => q.at(t * k)); if (k >= 1) q.nails.forEach(m => { m.material = gold }); const L = bars.filter(b => b.q === i); L.forEach((b, j) => { b.k = k >= 1 ? 1 : sm(k * 1.6 - .6 * j / Math.max(1, L.length - 1)) }); raise() }; raise()

  /* the sun behind the hills */
  const sun = halo('#ffd79a', 17), disc = halo('#fff4d6', 4.4); sun.position.set(2.4, -4, -58); disc.position.copy(sun.position)
  /* heroes: Iks waits on the left, Igrek lights the lamps, the chicks look out of the nest */
  const [iks, igr] = await Promise.all([hero('iks', st, .8, .22), hero('igrek', st, .6, .22)]), home = V(-3.05, 6.35, 1.3), IK = V(-2.35, .02, 3.1), fly = home.clone(), was = V(0, 0, 0); let look = -Math.PI * .72, hold = 0
  iks.root.position.copy(IK); iks.root.rotation.y = -.55; st.scene.add(iks.root, igr.root); igr.root.position.copy(home); igr.root.rotation.y = look; iks.play('Idle'); igr.play(calm ? 'Glide' : 'Fly'); if (calm) { iks.speed(0); igr.speed(0) }
  const shade = new Mesh(keep(new PlaneGeometry(2, 1.15)), keep(new MeshBasicMaterial({ map: dot(), color: '#0a1238', transparent: true, opacity: .5, depthWrite: false }))); shade.rotation.x = -Math.PI / 2; shade.position.y = .012; iks.root.add(shade)
  const chick = node('Chick'), chicks = [[-.17, .08, .5], [.16, .12, -.3], [.02, -.16, .1]].map(([x, z, r], i) => { const o = i ? chick.clone(true) : chick; o.scale.setScalar(.86); o.position.set(NEST[0] + x, NEST[1], NEST[2] - z); o.rotation.y = r; root.add(o); return o }), jet = [node('JetL'), node('JetR')]

  /* little stars fly out of the seal */
  const star = new Shape(); for (let i = 0; i < 16; i++) { const t = i / 8 * Math.PI, r = i % 2 ? .057 : .075; star[i ? 'lineTo' : 'moveTo'](Math.cos(t) * r, Math.sin(t) * r) } const NS = 64, bits = new InstancedMesh(keep(new ShapeGeometry(star)), keep(new MeshBasicMaterial({ side: DoubleSide, toneMapped: false })), NS); own.push(bits); bits.frustumCulled = false; bits.visible = false; ['#ffd05a', ca, '#ffffff', cb].forEach((c, k) => { for (let i = k; i < NS; i += 4) bits.setColorAt(i, new Color(c)) }); st.scene.add(bits)
  const burst = (k: number) => { bits.visible = k > 0 && k < 1; if (!bits.visible) return; for (let i = 0; i < NS; i++) { const f = i * 2.399, v = 1.2 + 2.6 * (i * .618 % 1), t = k * 1.6; tmp.set(Math.cos(f) * v * t, OY + Math.sin(f) * v * t + 1.1 * t - 1.9 * t * t, .3 + (i * .377 % 1) * 2.6 * t); axis.set(Math.sin(f), Math.cos(f * 2), .5).normalize(); bits.setMatrixAt(i, M4.compose(tmp, QQ.setFromAxisAngle(axis, k * 9 + i), one.setScalar(Math.min(1, 3 * (1 - k))))) } bits.instanceMatrix.needsUpdate = true }
  const shaft = new Mesh(keep(new BufferGeometry()), glowing('#ffe0a8')); shaft.geometry.setAttribute('position', new BufferAttribute(new Float32Array([-1.6, .07, .3, 1.6, .07, .3, -2.7, .07, 7.6, 2.7, .07, 7.6]), 3)); shaft.geometry.setAttribute('uv', new BufferAttribute(new Float32Array([0, 1, 1, 1, 0, 0, 1, 0]), 2)); shaft.geometry.setIndex([0, 2, 1, 1, 2, 3]); const rays = keep(ray()); (shaft.material as MeshBasicMaterial).map = rays; shaft.frustumCulled = false; st.scene.add(shaft)
  const blaze = halo('#fff0cf', 9); blaze.position.set(0, 2.1, -3.4)

  /* the next city: its model is the same as on its own page, so it is already loaded when the pupil gets there */
  const far = new Group(), pop = { value: 0 }; far.position.set(.1, .5, -8.4); far.rotation.x = .24; far.scale.setScalar(.69); st.scene.add(far); let city = 0
  /* behind the last gate lies the whole way: nine cities along one road */
  const all = async () => {
    const r = (await gltf('world')).scene.clone(true), S = [[-2.5, 2.9], [0, 2.75], [2.5, 2.35], [2.7, .3], [.2, .1], [-2.4, -.15], [-2.75, -2.3], [-.1, -2.5], [2.6, -2.75]], land = new Group(), way = new CatmullRomCurve3(S.map(([x, z]) => V(x, .03, z + .72)), false, 'catmullrom', .6), p = way.getSpacedPoints(120), W: number[] = [], X: number[] = []; dress(r, st.U, { cast: false }); far.rotation.x = .42; far.position.y = .95
    const strip = (w: number, y: number, m: Material) => { W.length = X.length = 0; p.forEach((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(120, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1, nx = -(b.z - a.z) / l * w, nz = (b.x - a.x) / l * w; W.push(q.x + nx, y, q.z + nz, q.x - nx, y, q.z - nz); if (i) X.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1) }); const g = keep(new BufferGeometry()); g.setAttribute('position', new BufferAttribute(new Float32Array(W), 3)); g.setIndex([...X]); g.computeVertexNormals(); land.add(new Mesh(g, m)) }
    const lawn = new Mesh(keep(new PlaneGeometry(9.4, 9.6)), keep(new MeshStandardMaterial({ color: '#8fd28a', roughness: .9 }))); lawn.rotation.x = -Math.PI / 2; lawn.position.set(0, .005, .2); land.add(lawn)
    strip(.24, .03, keep(new MeshStandardMaterial({ color: '#eef2fb', roughness: .6, side: DoubleSide }))); strip(.05, .05, keep(new MeshBasicMaterial({ color: '#2353f0', side: DoubleSide, toneMapped: false })))
    const L = NINE.map((id, i) => { const o = r.getObjectByName('L_' + id)!, s = o.scale.x * 1.87; o.removeFromParent(); o.position.set(S[i][0], 0, S[i][1]); land.add(o); return { o, s } })
    grown = p => L.forEach(({ o, s }, i) => { const k = Math.max(0, Math.min(1, (p - .25 - i * .16) / .6)), f = k - 1; o.scale.setScalar(Math.max(.001, s * (1 + 2.3 * f * f * f + 1.3 * f * f))) }); grown(0); return land as Object3D
  }
  let grown: (p: number) => void = () => { /* the city grows in its own shader */ }
  const bring = () => { if (city) return; city = 1; const put = async (r: Object3D) => { r.traverse(o => { o.receiveShadow = false; if (/^far(land|hill)/.test(((o as Mesh).material as Material | undefined)?.name ?? '')) o.visible = false }); await st.warm(r); if (dead) return; far.add(r); await st.touch(r); r.traverse(o => { if (/^far(land|hill)/.test(((o as Mesh).material as Material | undefined)?.name ?? '')) o.visible = false }); if (calm) grown(99); city = 2; st.wake() }; if (!next) { all().then(put).catch(() => { city = 0 }); return } gltf('city_' + next).then(async q => { if (dead) return; const r = q.scene.clone(true), dry = r.getObjectByName('Dry'); if (dry) dry.visible = false; dress(r, { ...st.U, uPop: pop }, { cast: false }); screen(next, r, st, pop); await put(r) }).catch(() => { city = 0 }) }

  /* moves: every one of them is a function of 0..1 */
  let dead = false; const jobs: { t: number; d: number; f: (k: number) => void }[] = [], go = (d: number, f: (k: number) => void, wait = 0) => { if (calm) { f(1); return } jobs.push({ t: -wait, d, f }); st.wake() }
  let ajar = 0, day = 0, view = 0, day1 = 0, walk = 0, marks: (boolean | null)[] = [null, null, null, null], isOpen = false, growing = false; const ring = [0, 0, 0, 0], tmpC = new Color()
  const FAR = { p: V(0, 2.9, 17.2), l: V(0, 3.95, 0), w: 7.7 }, NEAR = { p: V(0, 2.1, 14.5), l: V(0, 3.32, 0), w: 6.4 }; st.onSize = (_, h) => { if (h < 290) { FAR.p.set(0, 3.15, 14.6); FAR.l.set(0, 3.62, 0); FAR.w = 5 } else { FAR.p.set(0, 2.9, 17.2); FAR.l.set(0, 3.95, 0); FAR.w = 7.7 } place() }
  function place() { st.pos.lerpVectors(FAR.p, NEAR.p, view); st.look.lerpVectors(FAR.l, NEAR.l, view); st.fitW = FAR.w + (NEAR.w - FAR.w) * view }
  function set() {
    leaf[0].rotation.y = ajar * 1.72; leaf[1].rotation.y = -ajar * 1.72; const n = lamps.reduce((s, l) => s + l.k, 0), dawn = Math.max(0, (day - .35) / .65); lit.intensity = 5.5 * n * (1 - .9 * dawn); torch.intensity = 34 * (1 - dawn); door.intensity = 46 * ajar * (1 - .92 * dawn)
    AU.uK.value.set(ring[0], ring[1], ring[2], ring[3]); uF.value = 1 - .45 * dawn; uL.value += (Math.max(ajar, n / 4) - uL.value) * (calm ? 1 : .08); enamel.forEach(m => { m.emissiveIntensity = .25 + .85 * (1 - dawn) }); jet.forEach(j => { j.scale.y = .3 + .12 * n + .22 * ajar })
    const y = -3 + 10.6 * sm(dawn); sun.position.y = disc.position.y = y; sun.material.opacity = .55 * dawn; disc.material.opacity = dawn
    ;(shaft.material as MeshBasicMaterial).opacity = .5 * ajar * (1 - .55 * dawn); blaze.material.opacity = .75 * Math.sin(Math.min(1, ajar * 1.15) * Math.PI); lamps.forEach(l => { const k = l.k * (1 - .5 * dawn); l.glow.emissiveIntensity = 1.25 * l.k; l.glow.color.set('#2a3f9a').lerp(tmpC.set('#ffdf9a'), l.k); l.mark.color.set('#a9bcff').lerp(tmpC.set('#5a2c00'), Math.min(1, l.k)); l.h.material.opacity = .5 * k; (l.w.material as MeshBasicMaterial).opacity = .42 * k }); tags.forEach(t => { t.on = ajar < .02 })
  }
  const light = () => { day1 = isOpen ? 1 : .07 * marks.filter(Boolean).length; const from = day; go(isOpen ? 3.4 : .9, k => { day = from + (day1 - from) * sm(k); st.setNight(NIGHT * (1 - sm(day))) }, isOpen ? 1.1 : 0) }
  /** Iks goes through the gate */
  const WAY = [IK, V(-1.5, .05, 2.6), V(-.95, .1, 1.1), V(-.92, .05, -1.5)], stride = (k: number) => { walk = k; const j = Math.min(2.999, k * 3), i = Math.floor(j), a = WAY[i], b = WAY[i + 1]; iks.root.position.lerpVectors(a, b, j - i); const w = Math.atan2(-(b.z - a.z), b.x - a.x), d = w - iks.root.rotation.y; iks.root.rotation.y += Math.atan2(Math.sin(d), Math.cos(d)) * (calm ? 1 : .12) }
  const turn = (to: number, d = .5) => { const from = iks.root.rotation.y, q = Math.atan2(Math.sin(to - from), Math.cos(to - from)); go(d, k => { iks.root.rotation.y = from + q * sm(k) }) }

  function lamp(i: number, ok: boolean, quick: boolean) {
    const l = lamps[i], q = part[i]; if (quick) { l.k = ring[i] = ok ? 1 : 0; gild(i, ok ? 1 : 0); return }
    if (!ok) { go(1.1, k => { l.k = k < 1 ? .55 * Math.max(0, Math.sin(k * 34) * (1 - k)) : 0 }, .15); iks.once('Sad'); return }
    fly.set(NX[i] + (i < 2 ? .85 : -.85), NY + .15, 1.95); hold = 2.4; go(.45, k => { l.k = sm(k) * (1 + .35 * Math.sin(k * Math.PI)) }, .75); go(1.15, k => { ring[i] = k }, .95); go(1.35, k => { const e = sm(k); gild(i, e); const p = q.at(e); spark.position.set(p[0] + (q.s ? HX : -HX), OY + p[1], p[2] + .05); spark.material.opacity = k < 1 ? .95 : 0 }, 1.5); iks.once('Joy')
  }
  function shut(quick: boolean) {
    seal.visible = true; seal.scale.setScalar(1); growing = false; const f = ajar, v = view; if (quick) { ajar = view = 0; pop.value = 0; place() } else go(1.1, k => { ajar = f * (1 - sm(k)); view = v * (1 - sm(k)); if (k >= 1) pop.value = 0; place() }); if (walk) { walk = 0; iks.root.position.copy(IK) } iks.play('LookUp'); turn(.75); fly.copy(home)
  }
  function unlock(quick: boolean) {
    bring(); if (quick || calm) { seal.visible = false; ajar = view = 1; day = 1; st.setNight(0); pop.value = calm ? 99 : 0; growing = true; place(); stride(1); iks.root.rotation.y = -1.05; iks.play('Idle'); fly.set(1.35, 4.5, 1.2); return }
    go(.75, k => { seal.rotation.z = sm(k) * Math.PI * 1.5; seal.scale.setScalar(1 + .5 * Math.sin(k * Math.PI)); if (k >= 1) seal.visible = false }); go(1.5, k => { AU.uW.value = k < 1 ? k : 0 }, .1); go(1.6, burst, .7); go(2.7, k => { ajar = k < .16 ? .05 * Math.sin(k / .16 * Math.PI / 2) : .05 + .95 * sm((k - .16) / .84) }, .75); go(3.1, k => { view = sm(k); place() }, 1.1); go(.01, () => { growing = true }, 1.7)
    go(.01, () => iks.play('Walk'), 2.1); go(3.1, stride, 2.1); go(.01, () => { iks.play('Idle'); turn(-1.05, .7) }, 5.2); go(.01, () => { if (next) iks.once('Hello', 2); else iks.play('Dance') }, 5.9); go(.01, () => { fly.set(1.35, 4.5, 1.2); hold = 0 }, 1.3); go(.01, () => { igr.play('Clap', .4) }, 3.4)
  }

  st.upd.push((dt, t) => {
    for (let i = 0; i < jobs.length; i++) { const j = jobs[i]; j.t += dt; if (j.t < 0) continue; const k = Math.min(1, j.t / j.d); j.f(k); if (k >= 1) { const n = jobs.indexOf(j); if (n >= 0) { jobs.splice(n, 1); i = Math.min(i, n) - 1 } } }
    if (growing && city === 2 && pop.value < 90) { pop.value += dt; if (pop.value > 6) pop.value = 99; grown(pop.value) } set(); if (calm) return
    if (hold > 0 && (hold -= dt) <= 0 && !isOpen) fly.copy(home)
    const p = igr.root.position; was.copy(p); tmp.copy(fly); tmp.x += .16 * Math.sin(t * .9); tmp.y += .12 * Math.sin(t * 1.7); p.lerp(tmp, Math.min(1, dt * 3.1)); const vx = (p.x - was.x) / (dt || 1), fast = Math.abs(vx) > .5; look = fast ? (vx > 0 ? -.35 : -Math.PI + .35) : isOpen ? -Math.PI * .7 : hold > 0 ? (fly.x < 0 ? -Math.PI + .5 : -.5) : -Math.PI * .72; const w = look - igr.root.rotation.y; igr.root.rotation.y += Math.atan2(Math.sin(w), Math.cos(w)) * Math.min(1, dt * 5)
    chicks.forEach((o, i) => { const s = hold > 0 || isOpen ? 1 : .35; o.position.y = NEST[1] + .05 * s * Math.abs(Math.sin(t * (3 + i * .7) + i * 2)); o.rotation.z = .1 * Math.sin(t * 1.3 + i * 2.1) })
  })
  function show(m: (boolean | null)[], open: boolean, quick = false) {
    const begin = !quick && !m.some(x => x !== null) && (isOpen || marks.some(x => x !== null)); if (begin) { jobs.length = 0; burst(0); AU.uW.value = 0; spark.material.opacity = 0; igr.play('Fly'); part.forEach((q, i) => { gild(i, 0); q.nails.forEach(n => { n.material = dim }) }); lamps.forEach((l, i) => { const f = l.k, r = ring[i]; go(.5, k => { l.k = f * (1 - k); ring[i] = r * (1 - k) }) }) }
    m.forEach((x, i) => { if (x !== marks[i] && x !== null) lamp(i, x, quick || calm) }); const n = m.filter(Boolean).length; if (n >= 2) bring(); marks = [...m]; const o = isOpen; isOpen = open
    if (open && !o) unlock(quick); else if (!open && (o || begin)) shut(false); if (quick) { day = day1 = open ? 1 : .07 * n; st.setNight(NIGHT * (1 - sm(day)), true) } else light(); if (!open && !begin && !quick && m.some(x => x !== null) && iks) iks.play('LookUp'); st.wake()
  }
  show(marks0, open0, true); st.size(); place(); set(); await st.start()
  return { show: (m, o) => show(m, o), dispose() { dead = true; st.dispose(); own.forEach(o => o.dispose()); part.forEach(q => q.B.mesh.geometry.dispose()) } }
}
