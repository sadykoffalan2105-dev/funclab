import { AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, Color, CustomBlending, CylinderGeometry, DynamicDrawUsage, Group, InstancedMesh, Mesh, MeshDepthMaterial, MeshStandardMaterial, Object3D, OneFactor, OneMinusSrcAlphaFactor, PlaneGeometry, Points, RGBADepthPacking, SRGBColorSpace, ShaderMaterial, Vector3, type Material, type PerspectiveCamera, type Fog, type WebGLProgramParametersWithUniforms } from 'three'
import type { CityId } from '../data/items'
import { PLAN, type Pt } from '../data/plan'
import { beam, type Beam } from './land'
import { Flock, things, way } from './flock'
import { birds, dot } from './life'
import { bursts, swarm, type Swarm } from './lights'
import { dress, ease, gltf, hero, peaks, Stage, order, still, weak } from './stage'

/** The city that the pupil builds. 45 parts, one for every step; a part that is not built yet is seen as a hologram, a new one is printed from the ground up. */
export interface MyView { /** which of the 45 parts are built */ built: boolean[]; /** the districts whose link in the thesaurus is broken */ bad: boolean[]; /** the part that comes next, -1 when all are ready */ next: number; /** names of the districts */ names: string[]; /** formulas on the plan */ forms: string[] }
export interface MyCity { set(v: MyView, show?: boolean): void; go(k: number): void; plan(on: boolean): void; night(on: boolean): void; /** the two heroes stand aside for a still picture */ crew(on: boolean): void; replay(step?: number): void; /** the night show: says which district is shown, 9 is the end, -1 the beginning; with `print` the whole city is printed first */ feast(say: (k: number) => void, print?: boolean): void; hush(): void; zoom(k: number): void; dispose(): void }
export const ORDER: CityId[] = ['toshkent', 'andijon', 'navoiy', 'beruniy', 'buxoro', 'xiva', 'samarqand', 'yangitosh', 'moynoq']
/** what the camera looks at when a district is chosen: x, y on the plan, height, distance, turn, rise */
const EYE: [number, number, number, number, number, number][] = [[-2, 2.6, 2.7, 12.5, .28, .15], [-.6, -.2, .7, 11.5, -.3, .34], [7, -5, .5, 11.5, .32, .32], [-6.7, 3, 1.7, 12.5, .1, .14], [0, -5.2, 1.1, 10.5, -.35, .36], [2.9, 6.3, 2.6, 12, 1.42, .16], [.2, -2.4, .7, 11, .5, .42], [8, 2.1, 1.2, 9.6, .34, .26], [-7, -6, .7, 10.5, -.3, .36]]
/** where the name of a district stands: x, y, height */
const TAG: [number, number, number][] = [[-2, 3, 6.4], [-6.2, -3.1, 1.2], [6, -4.6, 1], [-7, 2, 4], [0, -5.6, .9], [1.35, 5, 6], [3.4, -2.6, .7], [8, 2.3, 2.4], [-6.6, -6.4, 1.5]]
const V = (p: Pt, z = 0) => new Vector3(p[0], z, -p[1])

const VERT = `uniform float uB[ 46 ], uL[ 10 ]; attribute float _rel; varying float vRel, vGo, vLit;
float flGo( float lag ) { int i = int( lag + .002 ); return i > 44 ? 1. : clamp( uB[ i ] * 1.7 - ( lag - float( i ) ), 0., 1. ); }\n`
const BODY = (leaf: boolean) => `
{ int fi = int( _lag + .002 ); vGo = flGo( _lag ); vRel = _rel; vLit = uL[ fi / 5 ];
vec3 fo = vec3( _pop.x, _pop.z, -_pop.y ); ${leaf ? 'float f2 = vGo - 1.; transformed = fo + ( transformed - fo ) * ( 1. + 2.3 * f2 * f2 * f2 + 1.3 * f2 * f2 ); vRel = 0.;' : ''} if ( vGo <= 0. ) transformed = fo; }`

/** a standard material learns to appear part by part and to go dark with its district */
function built(m: MeshStandardMaterial, B: Record<string, { value: unknown }>) {
  if (m.userData.my) return; m.userData.my = true; const leaf = /foliage|saxaul/.test(m.name), was = m.onBeforeCompile, key = m.customProgramCacheKey()
  m.onBeforeCompile = (sh: WebGLProgramParametersWithUniforms, r) => {
    was.call(m, sh, r); Object.assign(sh.uniforms, B); sh.vertexShader = VERT + (/_pop;/.test(sh.vertexShader) ? '' : 'attribute vec3 _pop; attribute float _lag;\n') + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>' + BODY(leaf))
    let f = sh.fragmentShader.replace(/\buNight\b/g, 'flNight').replace(/uniform float ([^;]*)flNight;/, 'uniform float $1uNight; varying float vLit, vRel, vGo; uniform float uDay;\n#define flNight ( uNight * vLit )\n')
    if (!/varying float vLit/.test(f)) f = 'varying float vLit, vRel, vGo; uniform float uDay;\n' + f
    f = f.replace('void main() {', 'void main() { if ( vGo <= 0. || vRel > vGo * 1.02 ) discard;').replace('#include <opaque_fragment>', `outgoingLight = mix( vec3( dot( outgoingLight, vec3( .3, .59, .11 ) ) ) * vec3( .3, .34, .5 ), outgoingLight, .25 + .75 * clamp( vLit, 0., 1. ) );
{ float e = ( 1. - smoothstep( .0, .07, vGo * 1.02 - vRel ) ) * step( vGo, .998 ); outgoingLight = mix( outgoingLight, vec3( .5, 2.4, 3.2 ), e * .85 ); }
#include <opaque_fragment>`); sh.fragmentShader = f
  }
  m.customProgramCacheKey = () => 'my' + leaf + key; m.needsUpdate = true
}

/** everything that is not built yet, in one mesh of thin blue light */
function ghost(root: Object3D, B: Record<string, { value: unknown }>, U: Stage['U']) {
  const L: Mesh[] = []; root.updateMatrixWorld(true); root.traverse(o => { const m = o as Mesh; if (m.isMesh && m.geometry.attributes._lag && !/foliage|grass|water|farhill/.test((m.material as Material).name)) L.push(m) })
  let n = 0, k = 0; for (const m of L) { n += m.geometry.attributes.position.count; k += m.geometry.index!.count }
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), A = new Float32Array(n * 2), I = new Uint32Array(k), v = new Vector3(); let a = 0, b = 0
  for (const m of L) {
    const g = m.geometry, p = g.attributes.position, q = g.attributes.normal, l = g.attributes._lag, r = g.attributes._rel, x = g.index!
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld).toArray(P, (a + i) * 3); v.fromBufferAttribute(q, i).transformDirection(m.matrixWorld).toArray(N, (a + i) * 3); A[(a + i) * 2] = l.getX(i); A[(a + i) * 2 + 1] = r.getX(i) }
    for (let i = 0; i < x.count; i++) I[b + i] = x.getX(i) + a; a += p.count; b += x.count
  }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(P, 3)); g.setAttribute('normal', new BufferAttribute(N, 3)); g.setAttribute('aL', new BufferAttribute(A, 2)); g.setIndex(new BufferAttribute(I, 1))
  const vs = `uniform float uB[ 46 ]; attribute vec2 aL; varying float vRel, vGo, vNext; varying vec3 vN, vP; uniform float uNext;
void main() { int i = int( aL.x + .002 ); float go = i > 44 ? 1. : clamp( uB[ i ] * 1.7 - ( aL.x - float( i ) ), 0., 1. ); vGo = go; vRel = aL.y; vNext = 1. - step( .5, abs( float( i ) - uNext ) ); vN = normal; vec4 w = modelMatrix * vec4( position, 1. ); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; if ( go >= 1. ) gl_Position = vec4( 2., 2., 2., 1. ); }`
  const uni = { ...B, uNight: U.uNight, uT: U.uT }, group = new Group()
  const pre = new Mesh(g, new ShaderMaterial({ uniforms: uni, vertexShader: vs, fragmentShader: 'varying float vRel, vGo; void main() { if ( vRel < vGo ) discard; gl_FragColor = vec4( 0. ); }', colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, transparent: true }))
  const see = new Mesh(g, new ShaderMaterial({ uniforms: uni, vertexShader: vs, transparent: true, depthWrite: false, toneMapped: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
    fragmentShader: `varying float vRel, vGo, vNext; varying vec3 vN, vP; uniform float uNight, uT, uGhost;
void main() { if ( vRel < vGo ) discard; vec3 n = normalize( vN ), e = normalize( cameraPosition - vP ); float f = pow( 1. - abs( dot( n, e ) ), 1.6 ), w = fwidth( vP.y * 7. ), l = abs( fract( vP.y * 7. ) - .5 ), line = ( 1. - smoothstep( .06, .06 + w * 1.5, .5 - l ) ) * step( abs( n.y ), .6 ) * ( 1. - smoothstep( .3, .9, w ) );
float beat = .5 + .5 * sin( uT * 3. ), sweep = smoothstep( .93, 1., 1. - abs( fract( vP.y * .17 - uT * .12 ) - .5 ) ); vec3 day = mix( mix( vec3( .42, .66, 1. ), vec3( .02, .16, .86 ), clamp( line * 1.3 + f * 1.5, 0., 1. ) ), mix( vec3( .55, 1., .3 ), vec3( .05, .42, .08 ), clamp( line * 1.3 + f * 1.5, 0., 1. ) ), vNext ), dark = mix( vec3( .12, .62, 1. ), vec3( .72, 1., .16 ), vNext );
float a = ( .07 + .1 * max( n.y, 0. ) + .5 * f + .3 * line + .16 * sweep ) * mix( 1., 1.25 + .75 * beat, vNext ) * uGhost * mix( .62, .34, uNight ); gl_FragColor = vec4( mix( sRGBTransferOETF( vec4( day, 1. ) ).rgb * min( 1., a * 1.5 ), sRGBTransferOETF( vec4( dark * a, 1. ) ).rgb, uNight ), min( 1., a * mix( 1.5, .3, uNight ) ) );
}` }))
  pre.renderOrder = 4; see.renderOrder = 5; for (const m of [pre, see]) { m.frustumCulled = false; m.userData.own = true; group.add(m) } return group
}

/** steppe up to the horizon: it turns green where a district is ready, squared paper lies over it */
function steppe(B: Record<string, { value: unknown }>, U: Stage['U']) {
  const m = new MeshStandardMaterial({ color: '#ffffff', roughness: .96 }), C = (c: string) => ({ value: new Color(c) }), D = { uS1: C('#c9ab80'), uS2: C('#ead6b2'), uG1: C('#6fae52'), uG2: C('#a9cf74'), uInk: C('#1c3fd0') }
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, B, D, { uNight: U.uNight }); sh.vertexShader = 'varying vec3 vFl;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFl = ( modelMatrix * vec4( position, 1. ) ).xyz;')
    sh.fragmentShader = `varying vec3 vFl; uniform vec3 uS1, uS2, uG1, uG2, uInk; uniform vec4 uD[ 9 ]; uniform float uNight, uPlan;
float h2( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * .1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
float ns( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f ); return mix( mix( h2( i ), h2( i + vec2( 1., 0. ) ), f.x ), mix( h2( i + vec2( 0., 1. ) ), h2( i + vec2( 1., 1. ) ), f.x ), f.y ); }
float gr( vec2 g, float w ) { vec2 d = abs( fract( g - .5 ) - .5 ), f = fwidth( g ); vec2 l = 1. - smoothstep( vec2( w ), w + f * 1.3, d ); return max( l.x, l.y ) * ( 1. - smoothstep( .25, .7, max( f.x, f.y ) ) ); }
` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
{ vec2 p = vec2( vFl.x, -vFl.z ); float r = length( p * vec2( .8, 1. ) ), a = ns( p * .16 ), b = ns( p * .7 + 9. ), c = ns( p * 3.1 ), d = ns( vec2( p.x * .5 + b * 1.4, p.y * 2.6 + a * 5. ) ); vec3 s = mix( uS1, uS2, clamp( a * .6 + d * .5 + ( c - .5 ) * .18, 0., 1. ) ); s = mix( s, s * vec3( .84, .92, .72 ), smoothstep( .58, .8, ns( p * 1.3 + 4. ) ) * .6 ); s *= mix( vec3( 1. ), vec3( .4, .42, .86 ), uNight * .85 );
float g = 0.; for ( int i = 0; i < 9; i ++ ) { vec4 q = uD[ i ]; g = max( g, q.w * ( 1. - smoothstep( q.z * .5, q.z * 1.25, distance( p, q.xy ) + ( b - .5 ) * 1.8 + ( c - .5 ) * .7 ) ) ); } s = mix( s, mix( uG1, uG2, clamp( b * .7 + c * .5 - .1, 0., 1. ) ), g * .86 );
float fade = 1. - smoothstep( 8.5, 15.5, r ), k = max( gr( p, .012 ) * .34, gr( p * .2, .0045 ) * .62 ) * fade; diffuseColor.rgb = mix( s, uInk, k * ( .5 + .5 * uPlan ) ); vRim = k; }`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3( .1, .42, 1. ) * vRim * uNight * ( .5 + uPlan );').replace('void main() {', 'float vRim = 0.;\nvoid main() {').replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.a = 1. - .024 * step( .05, uNight ) * smoothstep( .05, .3, fogFactor );')
  }
  m.customProgramCacheKey = () => 'mysteppe'; const o = new Mesh(new PlaneGeometry(520, 420), m); o.rotation.x = -Math.PI / 2; o.position.set(0, -.006, -20); o.receiveShadow = true; o.userData.own = true; return o
}

/** numbers along the two avenues */
function numbers(U: Stage['U']) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const x = c.getContext('2d')!, L: [number, number, string][] = []; for (let v = -10; v <= 10; v += 2) if (v) L.push([v, -.78, String(v).replace('-', '−')]); for (let v = -8; v <= 8; v += 2) if (v && Math.abs(v + 4) > 1.5) L.push([-.8, v, String(v).replace('-', '−')]); L.push([-.42 - .3, -.72, '0'], [11.6, -.8, 'x'], [-.82, 9.1, 'y'])
  x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; const p: number[] = [], u: number[] = [], ix: number[] = []
  L.forEach(([a, b, s], i) => { const cx = i % 10, cy = i / 10 | 0; x.font = /[xy]/.test(s) ? 'italic 700 62px "STIX Two Text", serif' : '600 46px Onest, sans-serif'; x.fillText(s, cx * 102 + 51, cy * 64 + 34); const w = .5, h = .31, U0 = cx * 102 / 1024, U1 = (cx * 102 + 102) / 1024, V1 = 1 - cy * 64 / 256, V0 = V1 - .25, k = i * 4; p.push(a - w, .012, -b + h, a + w, .012, -b + h, a + w, .012, -b - h, a - w, .012, -b - h); u.push(U0, V0, U1, V0, U1, V1, U0, V1); ix.push(k, k + 1, k + 2, k, k + 2, k + 3) })
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array(u), 2)); g.setIndex(ix); const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 8
  const m = new ShaderMaterial({ uniforms: { uM: { value: t }, uNight: U.uNight }, transparent: true, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }', fragmentShader: 'varying vec2 vU; uniform sampler2D uM; uniform float uNight; void main() { gl_FragColor = vec4( mix( vec3( .01, .06, .5 ), vec3( .5, .82, 1. ), uNight ), texture2D( uM, vU ).a * .85 );\n#include <colorspace_fragment>\n}' })
  const o = new Mesh(g, m); o.renderOrder = 1; o.userData.own = true; return o
}

export async function mountMyCity(box: HTMLElement, first: MyView, o: { pick?: (k: number) => void; right?: number; night?: boolean; intro?: boolean; /** the district that is seen first */ at?: number; tags?: boolean; /** panels of the page that lie over the picture */ avoid?: () => DOMRect[] } = {}): Promise<MyCity> {
  order('mycity', 'things', 'iks', 'igrek'); const g = await gltf('mycity'), low = weak(), st = new Stage(box, { pos: [0, 8.4, 23.2], look: [0, 3.5, 0], fov: 35, fitW: 23, turn: .75, shadow: 13, air: 'gold', to: 'eve' }); st.cover = o.right ?? 0; st.size()
  const sc = st.sun.shadow.camera; sc.near = -22; sc.far = 46; sc.updateProjectionMatrix(); const fog = st.scene.fog as Fog; (st.cam as PerspectiveCamera).far = 320; st.cam.updateProjectionMatrix()
  const uB = { value: new Float32Array(46) }, uL = { value: new Float32Array(10).fill(1) }, uD = { value: new Float32Array(36) }, B = { uB, uL, uD, uNext: { value: -1 }, uGhost: { value: 1 }, uPlan: { value: 0 }, uDay: { value: 1 } }; uB.value[45] = 1
  PLACE.forEach((p, k) => uD.value.set([...p, 0], k * 4))
  const root = g.scene.clone(true), N = new Map<string, Object3D>(); root.traverse(q => { if (!N.has(q.name)) N.set(q.name, q) }); st.scene.add(root); root.updateMatrixWorld(true); const holo = ghost(root, B, st.U); st.scene.add(holo); dress(root, st.U)
  const deep = [false, true].map(leaf => { const m = new MeshDepthMaterial({ depthPacking: RGBADepthPacking }); m.onBeforeCompile = sh => { Object.assign(sh.uniforms, B); sh.vertexShader = VERT + 'attribute vec3 _pop; attribute float _lag;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>' + BODY(leaf)); sh.fragmentShader = 'varying float vRel, vGo;\n' + sh.fragmentShader.replace('void main() {', 'void main() { if ( vGo <= 0. || vRel > vGo ) discard;') }; m.customProgramCacheKey = () => 'mydeep' + leaf; return m })
  peaks(root, st, .15, 235)
  root.traverse(q => { const m = q as Mesh; if (m.isMesh && m.geometry.attributes._lag) { const s = m.material as MeshStandardMaterial; built(s, B); m.customDepthMaterial = deep[/foliage|saxaul/.test(s.name) ? 1 : 0]; m.frustumCulled = false } })
  const add = new Group(); st.scene.add(add, steppe(B, st.U), numbers(st.U))
  /* the nine graphs of the plan */
  const lines: Beam[][] = ORDER.map(id => PLAN[id].lines.map(l => { const b = beam(l.map(p => V(p, .07)), .13, st.U, '#1a3df0', '#9ff4ff', { run: 1, core: .7 }); b.lit.value = 1; b.a.value = 0; add.add(b.mesh); return b }))
  /* names of the districts: buttons for those who tap, the list below the picture says the same */
  const tags = ORDER.map((_, k) => { const q = st.tag('dst'), [x, y, z] = TAG[k]; q.at.set(x, z, -y); q.el.style.setProperty('--k', '0'); if (o.tags === false) q.on = false; return q }), forms = ORDER.map((id, k) => { const q = st.tag('form'), p = PLAN[id].at; q.at.copy(V(p, .1)); q.on = false; q.set(first.forms[k]); return q })
  const [th, iks, igrek] = await Promise.all([things(st), hero('iks', st, .62, .36), hero('igrek', st, .56, .36)]); add.add(iks.root, igrek.root); iks.root.position.set(2.35, .02, 8.3); iks.root.rotation.y = -.35; iks.play('Idle'); igrek.play('Glide')

  /* ---- things that move once a district is ready ---- */
  let v = first, dark = o.night !== false, plan = false, at = o.at ?? -1, show = false, act = -9, clk = 0, dusk = 0, gush = 1, say: ((k: number) => void) | null = null, sw: Swarm | null = null, fw: ReturnType<typeof bursts> | null = null; const cnt = () => v.built.filter(Boolean).length, ok = (k: number) => uB.value[k * 5 + 4] > .98
  const cab = N.get('Cab')!, tram = N.get('Tram')!, caps = N.get('Caps')!, arm = N.get('CraneA'), rot = [0, 1, 2, 3, 4].map(i => N.get('Rot' + i)!), cab0 = cab.position.y, caps0 = caps.position.y, FL = [2, 7, 4, 9, 0, 5, 8, 1, 6, 3], spin = rot.map(() => 0)
  const jetH = (x: number) => .5 + 1.25 * Math.max(0, 1 - (x / 3.6) ** 2), JX = Array.from({ length: 15 }, (_, i) => .45 * (i - 7)).filter(x => x), jm = new ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, uniforms: { uT: st.U.uT, uNight: st.U.uNight }, vertexShader: 'varying vec2 vU; varying float vI; void main() { vU = uv; vI = instanceMatrix[3].x; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4( position, 1. ); }', fragmentShader: 'varying vec2 vU; varying float vI; uniform float uT, uNight; void main() { float s = .5 + .5 * sin( vU.y * 26. - uT * 13. + vI * 5. ); float a = ( .4 + .5 * s ) * ( 1. - .45 * vU.y ); gl_FragColor = vec4( mix( vec3( .86, .96, 1. ), mix( vec3( .35, .85, 1. ), vec3( 1., .8, .45 ), .5 + .5 * sin( vI * 1.4 + uT * .6 ) ), uNight * .75 ), a );\n#include <colorspace_fragment>\n}' })
  const jg = new CylinderGeometry(.018, .034, 1, 6, 5, true); jg.translate(0, .5, 0); const jets = new InstancedMesh(jg, jm, JX.length * 3); jets.frustumCulled = false; jets.renderOrder = 6; jets.userData.own = true; add.add(jets); const J = new Object3D()
  const drones = new Flock(th('Drone'), low ? 13 : 21, add), nd = drones.n, fleet = new Flock(th('Car'), low ? 10 : 18, add), PAINT = ['#ffffff', '#ffc42e', '#ff7a62', '#5f93ff', '#b7e04a', '#c9d2e6', '#4fd3dd']; for (let i = 0; i < fleet.n; i++) fleet.tint(i, PAINT[i % 7])
  const up = (x: number) => Math.max(0, 1 - ((Math.abs(x) - 8) / .75) ** 2) * .09, roads = [1, -1].map(s => way(Array.from({ length: 25 }, (_, i) => { const x = s * (-11.6 + 23.2 * i / 24); return [x, -s * .125, .034 + up(x)] as [number, number, number] }))).concat([1, -1].map(s => way(Array.from({ length: 19 }, (_, i) => { const y = s * (-2.6 + 11.2 * i / 18); return [s * .125, y, .034 + Math.max(0, 1 - ((y + 3.2) / .7) ** 2) * .09] as [number, number, number] }))))
  const flock = new Group(); add.add(flock); flock.position.set(-6.6, -1.9, 6.4); flock.scale.setScalar(.95); birds(flock, st, 9, 2.4, 3.6, '#22325f'); flock.visible = false
  /* lights: lamps of the avenues, drones, energy on its way from the panels to the tower */
  const PATHS: { p: Pt[]; need: number; n: number; c: string; v: number; z: number }[] = [{ p: [[10.8, -4.9], [4.35, -3.29], [4.35, -6.5], [3.6, -6.5]], need: 13, n: 9, c: '#ffc42e', v: 1.5, z: .16 }, { p: [[10.8, -7.3], [4.35, -5.69], [4.35, -6.5], [3.6, -6.5]], need: 13, n: 7, c: '#ffc42e', v: 1.5, z: .16 }, { p: [[3.4, -6.2], [3, -4], [1.2, -1.2], [0, 0], [-2, 0], [-2, 2.2]], need: 14, n: 10, c: '#c5f04a', v: 1.7, z: .09 }, { p: [[-10.5, 1.33], [-7, 2], [-4.6, 3.04], [-3, 3], [-2, 3]], need: 19, n: 9, c: '#7fe9ff', v: 1.7, z: .1 }]
  const LAMP: Pt[] = []; for (let k = 0; k < 14; k++) { const x = -10.6 + 1.62 * k, s = k % 2 ? 1 : -1; if (Math.abs(x) > 1.3 && Math.abs(Math.abs(x) - 8) > .7) LAMP.push([x, s * .34]) } for (let k = 0; k < 8; k++) { const y = -2 + 1.45 * k; if (Math.abs(y) > 1.3) LAMP.push([(k % 2 ? 1 : -1) * .34, y]) }
  const nP = PATHS.reduce((s, p) => s + p.n, 0), nS = LAMP.length + nd + nP, sp = new BufferAttribute(new Float32Array(nS * 3), 3), sc3 = new BufferAttribute(new Float32Array(nS * 4), 4); sp.setUsage(DynamicDrawUsage); sc3.setUsage(DynamicDrawUsage); const sg = new BufferGeometry(); sg.setAttribute('position', sp); sg.setAttribute('aC', sc3); const uPx = { value: 1 }
  const spark = new Points(sg, new ShaderMaterial({ uniforms: { uPx, uM: { value: dot() } }, transparent: true, depthWrite: false, toneMapped: false, blending: AdditiveBlending, vertexShader: 'uniform float uPx; attribute vec4 aC; varying vec3 vC; void main() { vC = aC.rgb; vec4 p = modelViewMatrix * vec4( position, 1. ); gl_Position = projectionMatrix * p; gl_PointSize = aC.w * uPx / -p.z; }', fragmentShader: 'uniform sampler2D uM; varying vec3 vC; void main() { float a = texture2D( uM, gl_PointCoord ).a; gl_FragColor = vec4( vC * a * a + vec3( .6 ) * a * a * a * a * a * min( 1., dot( vC, vec3( 1.6 ) ) ), a );\n#include <colorspace_fragment>\n}' })); spark.frustumCulled = false; spark.renderOrder = 7; spark.userData.own = true; add.add(spark)
  const col = (i: number, c: Color, k: number, s: number) => sc3.setXYZW(i, c.r * k, c.g * k, c.b * k, s), warm = new Color('#ffb865'), lime = new Color('#c5f04a'), roadP = PATHS.map(p => ({ ...p, w: way(p.p.map(q => [q[0], q[1], p.z] as [number, number, number])), q: new Color(p.c) }))
  let power = .3
  const live = (dt: number, t: number) => {
    const T = still() ? 3 : t, N0 = st.U.uNight.value, E = (k: number) => ok(k) ? 1 : 0; uPx.value = st.ren.domElement.height / (2 * Math.tan(st.cam.fov * Math.PI / 360))
    { const q = T / 3.2, i = Math.floor(q), f = Math.min(1, (q - i) * 1.7), a = FL[i % 10], b = FL[(i + 1) % 10], e = f * f * (3 - 2 * f); cab.position.y = cab0 + E(0) * (.41 * (a + (b - a) * e)) }
    { const P = [-7.6, -6, 0, 6, 8.6, 6, 0, -6], q = T / 3.6 % 8, i = q | 0, f = Math.min(1, (q - i) * 1.35), e = f * f * (3 - 2 * f), a = P[i], b = P[(i + 1) % 8], x = ok(1) ? a + (b - a) * e : -3.2; tram.position.x = x; tram.position.z = -x / 2 }
    { const q = T % 14, h = q < 9 ? Math.sqrt(q / 9) : q < 10.5 ? 1 : 1 - ((q - 10.5) / 3.5) ** 2 * (3 - 2 * (q - 10.5) / 3.5); caps.position.y = caps0 + E(5) * 3.75 * h; caps.rotation.y = E(5) * T * .25 }
    rot.forEach((r, i) => { spin[i] += dt * E(3) * (2.1 - .16 * i) * (act === 3 ? 2.6 : 1); r.rotation.z = -spin[i] - i }); if (arm) arm.rotation.y = .6 * Math.sin(T * .22) * (ok(7) ? .25 : 1) - .6
    const F = E(6) * gush; JX.forEach((x, i) => { for (const s of [0, 1, 2]) { const h = jetH(x) * (.86 + .14 * Math.sin(T * 1.5 + x * 1.7)) * F * (s ? .5 : 1); J.position.set(x + (s ? (s - 1.5) * .22 : 0), .06, -(x * x / 20 - 3.2) + (s ? .1 : 0)); J.rotation.set(0, 0, s ? (1.5 - s) * .5 : 0); J.scale.set(1, Math.max(.0001, h), 1); J.updateMatrix(); jets.setMatrixAt(i * 3 + s, J.matrix) } }); jets.instanceMatrix.needsUpdate = true; jets.visible = F > 0
    const D = E(4); for (let i = 0; i < nd; i++) { const u = (i - (nd - 1) / 2) / ((nd - 1) / 2), wave = act === 4 ? 1 : .5 + .5 * Math.sin(T * .35), X = u * 2.6, Y = 2.5 + Math.abs(X) * (.5 + .7 * wave), i3 = LAMP.length + i, b = .05 * Math.sin(T * 1.8 + i); drones.put(i, X, Y + b, 5.1, Math.sin(T * .5 + i) * .3, D ? 1.15 : .0001); sp.setXYZ(i3, X, Y + b, 5.1); col(i3, lime, .85 * D * N0 * N0, .44) } drones.done()
    let sum = 0; for (let i = 0; i < 45; i++) sum += uB.value[i]; const nc = Math.min(fleet.n, Math.round(sum * .45)); for (let i = 0; i < fleet.n; i++) { const w = roads[i % 4], d = (T * (.8 + .1 * (i % 3)) + i * 5.37) % w.len, p = w.at(d), e = i < nc ? Math.min(1, d * 1.6, (w.len - d) * 1.6) : 0; fleet.put(i, p.x, p.z, -p.y, p.a, .62 * e, 0, p.p) } fleet.done()
    power = ease(power, ok(2) ? 1 : .3, dt, 1.5); LAMP.forEach(([x, y], i) => { sp.setXYZ(i, x, .57, -y); col(i, warm, uB.value[14] > .9 ? N0 * .75 : 0, .85) }); let j = LAMP.length + nd; for (const p of roadP) for (let i = 0; i < p.n; i++, j++) { const d = (T * p.v + p.w.len * i / p.n) % p.w.len, q = p.w.at(d), e = uB.value[p.need] > .95 ? Math.min(1, d * 2, (p.w.len - d) * 2) : 0; sp.setXYZ(j, q.x, q.z, -q.y); col(j, p.q, e * (.5 + .5 * N0), .34) } sp.needsUpdate = sc3.needsUpdate = true; flock.visible = ok(8)
    { const a = T * .16 + 2.2, R = 6.4; igrek.root.position.set(Math.cos(a) * R * 1.15, 5.6 + .5 * Math.sin(a * 2), Math.sin(a) * R * .8 - 1); igrek.root.rotation.y = -a; if (Math.sin(T * .5) > .55) igrek.play('Fly', .5); else igrek.play('Glide', .5) }
  }

  /* ---- building: every part has its own clock ---- */
  const from = new Float32Array(45).fill(-1); let clock = 0, wave = 0
  const target = () => { v.built.forEach((b, i) => { if (!b) { from[i] = -1; uB.value[i] = 0 } }) }
  const LEN = 2.3, grow = (dt: number) => {
    clock += dt; for (let i = 0; i < 45; i++) if (from[i] >= 0) uB.value[i] = Math.max(0, Math.min(1, (clock - from[i]) / LEN))
    for (let k = 0; k < 9; k++) { let s = 0; for (let j = 0; j < 5; j++) s += uB.value[k * 5 + j]; uD.value[k * 4 + 3] = ease(uD.value[k * 4 + 3], s / 5, dt, 2); const b = v.bad[k]; uL.value[k] = ease(uL.value[k], act >= 0 ? act === 9 ? 1.9 : act === k ? 2.6 : .8 : b ? .06 + .1 * Math.max(0, Math.sin(clock * 9 + k) * Math.sin(clock * 2.3)) : k === 2 || k === 3 ? Math.max(power, .75) : power, dt, 3); tags[k].el.style.setProperty('--k', String(Math.round(s * 20) / 100)) } uL.value[9] = power
    B.uNext.value = v.next; wave = ease(wave, plan ? 1 : 0, dt, 3); B.uPlan.value = wave; B.uGhost.value = 1 - .55 * wave; const f = show ? 0 : wave; lines.forEach((L, k) => L.forEach(b => { b.a.value = show ? ease(b.a.value, act === 9 || act === k ? 1 : 0, dt, 4) : Math.max(f, at === k ? .55 : 0) }))
  }
  /* ---- the camera: the whole city, one district, or the plan from above ---- */
  if (box.clientWidth < box.clientHeight * .95) { st.pos.set(0, 13.4, 19.5); st.look.set(.2, 1.5, -.6); st.fitW = 18.6 }      /* a phone held upright looks more from above */
  const base = { look: st.look.clone(), pos: st.pos.clone(), fit: st.fitW }, A = { look: base.look.clone(), pos: base.pos.clone(), fit: base.fit }; let zk = 1, zt = 1, fly = o.intro === false || still() ? 0 : 1
  const aim = () => {
    if (show) { const up = box.clientWidth < box.clientHeight * .95; A.look.set(0, up ? 4.4 : 4.1, -1); A.pos.set(0, up ? 13 : 9.4, up ? 22 : 28); A.fit = up ? 15.6 : 30; st.azT = 0 } else if (plan) { const nar = box.clientWidth < 860, X = nar || !o.avoid ? 0 : 1.9, Z = nar ? -2.2 : 0; A.look.set(X, 0, Z - .2); A.pos.set(X, 33, Z + 7.5); A.fit = 25; st.azT = 0 } else if (at >= 0) { const [x, y, h, d, r, u] = EYE[at]; A.look.set(x, h, -y); A.pos.set(x + Math.sin(r) * d * .94, h + d * u, -y + Math.cos(r) * d * .94); A.fit = d * .62 } else { A.look.copy(base.look); A.pos.copy(base.pos); A.fit = base.fit }
    st.apart = plan ? forms : []; tags.forEach((q, k) => { q.on = o.tags !== false && !show && (plan ? false : at < 0 || at === k); q.el.classList.toggle('sel', at === k); q.el.classList.toggle('off', !!v.bad[k]) }); forms.forEach((q, k) => { q.on = plan || at === k && !show; if (at === k && !plan) q.on = false }); st.wake()
  }
  /* names never lie under the panels of the page */
  let ck = 0; const under = (q: { at: Vector3 }, R: DOMRect[], b: DOMRect) => { const p = E0.copy(q.at).project(st.cam), x = b.left + (p.x + 1) / 2 * b.width, y = b.top + (1 - p.y) / 2 * b.height; return R.some(r => r.width > 0 && x > r.left - 46 && x < r.right + 46 && y > r.top - 6 && y < r.bottom + 34) }, E0 = new Vector3()
  const small = () => box.clientWidth < 700, spread = (L: typeof tags) => { const w = box.clientWidth, h = box.clientHeight, D: [number, number, number, number][] = []; for (const q of L) { if (!q.on) continue; const p = E0.copy(q.at).project(st.cam), s = q.el.firstElementChild as HTMLElement, a = s.offsetWidth / 2 + 3, b = s.offsetHeight / 2 + 2, x = (p.x + 1) / 2 * w, y = (1 - p.y) / 2 * h; let d = 0; for (let n = 0; n < 6; n++) { const hit = D.find(r => Math.abs(r[0] - x) < r[2] + a && Math.abs(r[1] - y - d) < r[3] + b); if (!hit) break; d = hit[1] - y + (y + d < hit[1] ? -1 : 1) * (hit[3] + b + 1) } D.push([x, y + d, a, b]); q.dy = (q.dy ?? 0) + (d - (q.dy ?? 0)) * .5 } }
  const clear = () => { if (ck++ % 6) return; const R = o.avoid?.() ?? [], b = box.getBoundingClientRect(), S = small(); tags.forEach((q, k) => { q.on = o.tags !== false && !show && !plan && (at < 0 || at === k && !S) && !under(q, R, b) }); if (plan) { forms.forEach(q => { q.on = !under(q, R, b) }); spread(forms) } else spread(tags) }
  /* the card at the right covers a part of the picture: a chosen district stands in the middle of the rest */
  const side = (c: number) => { if (Math.abs(c - st.cover) < .0004) return; const w = box.clientWidth, h = box.clientHeight, cam = st.cam as PerspectiveCamera; st.cover = c < .002 ? 0 : c; if (st.cover) cam.setViewOffset(w, h, w * c / 2, 0, w, h); else cam.clearViewOffset(); cam.updateProjectionMatrix() }
  const D0 = new Vector3(), move = (dt: number) => { zk = ease(zk, zt, dt, 5); fly = Math.max(0, fly - dt / 3.2); const k = still() ? 99 : 2.4, f = fly ** 3; st.look.lerp(A.look, Math.min(1, dt * k)); D0.copy(A.pos).sub(A.look).multiplyScalar(zk * (1 + .5 * f)); D0.y += 6 * f; st.pos.lerp(D0.add(A.look), Math.min(1, dt * k)); st.fitW = ease(st.fitW, A.fit * zk, dt, k); side(ease(st.cover, at >= 0 && box.clientWidth > 1000 ? .25 : o.right ?? 0, dt, k)); st.roam = .5 * f + (show ? .25 * Math.sin(clock * .2) : 0); const R = st.cam.position.distanceTo(st.look); fog.near = R * 1.25; fog.far = R * 1.6 + 62; clear() }
  /* ---- the night show: four seconds for every district, then all of them together ---- */
  const LAP = 4.2, party = (dt: number) => {
    const d = ease(dusk, show ? 1 : 0, dt, 1.4); if (d !== dusk) st.deepen(dusk = d); gush = ease(gush, act === 6 || act === 9 ? 1.75 : 1, dt, 2); sw?.step(dt, clock); fw?.step(dt)
    if (!show) return; clk += dt; const k = clk < 0 ? -1 : still() ? 9 : Math.min(9, Math.floor(clk / LAP)); if (k === act) return; act = k; if (k >= 0) sw!.go(k); if (k === 9) { fw!.want = still() ? 0 : 1; iks.once('Dance', 4); igrek.once('Clap', 3) } say?.(k)
  }
  st.upd.push(party, grow, live, move)
  const cascade = (step: number) => { let q = 0; v.built.forEach((b, i) => { if (b) from[i] = clock + q++ * step; else from[i] = -1; uB.value[i] = 0 }) }
  const text = () => { const S = small(), nk = Math.floor(v.next / 5); v.names.forEach((s, k) => tags[k].set(S && k !== nk ? String(k + 1) : s)); v.forms.forEach((s, k) => forms[k].set(s)) }
  text(); aim(); if (still() || o.intro === false) v.built.forEach((b, i) => { uB.value[i] = b ? 1 : 0 }); else cascade(Math.min(.35, 3.6 / Math.max(1, cnt()))); if (at >= 0) { st.look.copy(A.look); st.pos.copy(A.pos); st.fitW = A.fit; if (box.clientWidth > 1000) { st.cover = .25; st.size() } } st.setNight(dark ? 1 : 0, true); if (import.meta.env.DEV) (window as unknown as { my3: unknown }).my3 = Object.assign(st, { uB: uB.value }); fly && (st.pos.y += 9); await st.start()
  /* a tap on the picture chooses the nearest district */
  let x0 = 0, y0 = 0; const down = (e: PointerEvent) => { x0 = e.clientX; y0 = e.clientY }, tap = (e: PointerEvent) => { if (!o.pick || Math.hypot(e.clientX - x0, e.clientY - y0) > 7) return; const b = box.getBoundingClientRect(), p = new Vector3(); let best = -1, d0 = Math.max(56, b.width * .055); for (let k = 0; k < 9; k++) for (const h of [TAG[k][2], TAG[k][2] * .4]) { p.set(TAG[k][0], h, -TAG[k][1]).project(st.cam); const d = Math.hypot((p.x + 1) / 2 * b.width - (e.clientX - b.left), (1 - p.y) / 2 * b.height - (e.clientY - b.top)); if (d < d0) { d0 = d; best = k } } if (best >= 0) o.pick(best) }
  box.addEventListener('pointerdown', down); box.addEventListener('pointerup', tap)
  return {
    set(n, anim = true) { const was = v; v = n; target(); let q = 0; n.built.forEach((b, i) => { if (b && !was.built[i]) { if (anim && !still()) { from[i] = clock + .5 + q++ * 1.1 } else { from[i] = -1; uB.value[i] = 1 } } }); if (q) { iks.once('Joy'); igrek.once('Clap') } text(); aim() },
    go(k) { at = k; if (k >= 0) plan = false; st.azT = 0; aim() }, plan(on) { plan = on; if (on) at = -1; aim() }, night(on) { dark = on; st.setNight(on ? 1 : 0) }, zoom(k) { zt = Math.max(.45, Math.min(1.15, k)); st.wake() },
    crew(on) { iks.root.visible = igrek.root.visible = on; st.wake() },
    replay(step) { at = -1; plan = false; aim(); cascade(step ?? Math.min(.5, 11 / Math.max(1, cnt()))); st.wake() },
    feast(f, print) { sw ??= swarm(add, st); fw ??= bursts(add, st); say = f; show = true; act = -9; at = -1; plan = false; clk = -1.5; if (print && !still()) { cascade(.16); clk = -45 * .16 - 2.4 } aim(); st.setNight(1) },
    hush() { if (!show) return; show = false; act = -9; say = null; sw?.home(); if (fw) fw.want = 0; st.setNight(dark ? 1 : 0); aim() },
    dispose() { box.removeEventListener('pointerdown', down); box.removeEventListener('pointerup', tap); st.dispose() }
  }
}
/** centre and radius of the green around every district */
const PLACE: [number, number, number][] = [[-2, 3, 3], [0, 0, 3.4], [7.6, -5, 4.2], [-7, 4.6, 4.6], [0, -5.6, 3.6], [4.6, 7, 4.2], [0, -2.6, 4.4], [8, 2, 3.4], [-7, -6.2, 4.2]]
