import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, DynamicDrawUsage, Points, ShaderMaterial, type Group } from 'three'
import { dot } from './life'
import { still, weak, type Stage } from './stage'

/** The night over the finished city. A swarm of lights draws the graph of every district in the sky, one after another; at the end it ties the nine districts into one net, because the city stands on links. */
type P2 = [number, number]
const X = 6.6, LO = 7.1, HI = 13.5, Z = -5
/** o: where the axes cross; L: branches of the graph; c: its colour */
const SHOW: { o: P2; c: string; L: { f: (x: number) => number; a: number; b: number }[] }[] = [
  { o: [-5.8, 7.5], c: '#8fb4ff', L: [{ f: x => 10.2 + 1.7 * Math.sin(.85 * (x + 1.4)) + .13 * x, a: -5.6, b: 6.2 }] },
  { o: [0, 10.1], c: '#ff8fa0', L: [{ f: x => 10.1 + .5 * x, a: -5.8, b: 5.8 }] },
  { o: [-3.6, 8.1], c: '#ffd166', L: [{ f: x => 12 - .42 * (x + 3.6), a: -6, b: 5.4 }] },
  { o: [0, 10.2], c: '#62e6e2', L: [{ f: x => 10.2 - 2.9 / x, a: -6.2, b: -.98 }, { f: x => 10.2 - 2.9 / x, a: .98, b: 6.2 }] },
  { o: [0, 9.3], c: '#c3b2ff', L: [{ f: x => 7.5 + .95 * Math.abs(x), a: -5.8, b: 5.8 }] },
  { o: [-5.8, 7.5], c: '#ffa873', L: [{ f: x => 8.7 + 1.38 * Math.sqrt(x + 4.8), a: -4.8, b: 6 }] },
  { o: [0, 9.6], c: '#8ccaff', L: [{ f: x => 7.5 + .165 * x * x, a: -5.9, b: 5.9 }] },
  { o: [-4.6, 7.5], c: '#ffcc55', L: [{ f: x => 10.4 + .036 * (x - .6) ** 3, a: -3.6, b: 4.8 }] },
  { o: [-5.8, 7.5], c: '#96f27a', L: [{ f: x => 7.5 + .5 * 1.25 ** (x + 5.8), a: -5.8, b: 5.3 }] }
]
/** the nine districts and the links between them */
const NODE: P2[] = [[0, 10.4], [-3.2, 12.3], [.4, 13.1], [3.6, 12.2], [5.9, 10.4], [3.4, 8.5], [-.3, 7.6], [-3.9, 8.5], [-6, 10.6]], LINK: P2[] = [[0, 1], [0, 2], [0, 3], [0, 5], [0, 6], [0, 7], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 1]]

export interface Swarm { go(k: number): void; home(): void; step(dt: number, t: number): void; on: number }
export function swarm(add: Group, st: Stage): Swarm {
  const NC = weak() ? 84 : 124, NA = 40, n = NC + 2 * NA, pos = new BufferAttribute(new Float32Array(n * 3), 3), col = new BufferAttribute(new Float32Array(n * 4), 4), A = new Float32Array(n * 3), B = new Float32Array(n * 3), CA = new Float32Array(n * 4), CB = new Float32Array(n * 4); pos.setUsage(DynamicDrawUsage); col.setUsage(DynamicDrawUsage)
  const g = new BufferGeometry().setAttribute('position', pos).setAttribute('aC', col), u = { uPx: { value: 1 }, uOn: { value: 0 }, uM: { value: dot() } }
  const m = new ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, toneMapped: false, blending: AdditiveBlending, vertexShader: 'uniform float uPx; attribute vec4 aC; varying vec3 vC; void main() { vC = aC.rgb; vec4 p = modelViewMatrix * vec4( position, 1. ); gl_Position = projectionMatrix * p; gl_PointSize = aC.w * uPx / -p.z; }', fragmentShader: 'uniform sampler2D uM; uniform float uOn; varying vec3 vC; void main() { float a = texture2D( uM, gl_PointCoord ).a; gl_FragColor = vec4( ( vC * vC * a * a * 1.5 + vec3( .5 ) * a * a * a * a * a * a * a * a * dot( vC, vec3( .5 ) ) ) * uOn, a * uOn );\n#include <colorspace_fragment>\n}' })
  const q = new Points(g, m); q.frustumCulled = false; q.userData.own = true; q.renderOrder = 9; q.visible = false; add.add(q)
  const put = (i: number, x: number, y: number, z: number, c: Color, k: number, s: number) => { B.set([x, y, z], i * 3); CB.set([c.r * k, c.g * k, c.b * k, s], i * 4) }, axis = new Color('#a9c6ff'), lime = new Color('#c5f04a'), hue = SHOW.map(s => new Color(s.c))
  const home = () => { for (let i = 0; i < n; i++) { const r = 1.15 * Math.sqrt(i * .618 % 1), a = i * 2.4; put(i, r * Math.cos(a), .16, 5.6 + r * Math.sin(a) * .9, lime, .8, .2) } }
  const shape = (k: number) => {
    if (k > 8) {      /* one net: a ring of lights in every knot, the rest runs along the links */
      let i = 0; NODE.forEach(([x, y], j) => { for (let e = 0; e < 8; e++, i++) { const a = e / 7 * 2 * Math.PI; put(i, x + (e < 7 ? .36 * Math.cos(a) : 0), y + (e < 7 ? .36 * Math.sin(a) : 0), Z, hue[j], 1, e < 7 ? .3 : .8) } })
      const L = LINK.map(([a, b]) => Math.hypot(NODE[a][0] - NODE[b][0], NODE[a][1] - NODE[b][1])), all = L.reduce((a, b) => a + b, 0), rest = n - i; for (let e = 0; e < rest; e++, i++) { let d = (e + .5) / rest * all, j = 0; while (d > L[j]) d -= L[j++]; const [a, b] = LINK[j].map(w => NODE[w]), f = (.42 + (L[j] - .84) * d / L[j]) / L[j]; put(i, a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, Z, lime, .75, .24) }
      return
    }
    const s = SHOW[k], P: P2[] = [], W: number[] = []; let len = 0; for (const l of s.L) for (let i = 0; i <= 300; i++) { const x = l.a + (l.b - l.a) * i / 300, y = l.f(x), p = P[P.length - 1]; if (i && p) len += Math.hypot(x - p[0], y - p[1]); P.push([x, y]); W.push(len) }
    let j = 0; for (let i = 0; i < NC; i++) { const d = len * i / (NC - 1); while (j < W.length - 2 && W[j + 1] < d) j++; const f = Math.min(1, (d - W[j]) / (W[j + 1] - W[j] || 1)); put(i, P[j][0] + (P[j + 1][0] - P[j][0]) * f, P[j][1] + (P[j + 1][1] - P[j][1]) * f, Z, hue[k], 1, .46) }
    for (let i = 0; i < NA; i++) { const e = NA - 5, f = Math.min(1, i / e), w = i > e ? [[-.2, .13], [-.2, -.13], [-.38, .24], [-.38, -.24]][i - e - 1] : [0, 0]; put(NC + i, -X + 2 * X * f + w[0], s.o[1] + w[1], Z, axis, .5, .2); put(NC + NA + i, s.o[0] + w[1], LO + (HI - LO) * f + w[0], Z, axis, .5, .2) }
  }
  let k = 1, want = 0, first = true
  const start = () => { A.set(pos.array as Float32Array); CA.set(col.array as Float32Array); k = still() ? 1 : 0 }
  const S: Swarm = {
    on: 0,
    go(i) { if (first) { first = false; home(); (pos.array as Float32Array).set(B); (col.array as Float32Array).set(CB) } start(); shape(i); want = 1; q.visible = true },
    home() { if (first) return; start(); home(); want = 0 },
    step(dt, t) {
      if (!q.visible) return; k = Math.min(1, k + dt / 1.6); S.on += (want - S.on) * Math.min(1, dt * (want ? 4 : 1.6)); u.uOn.value = S.on; u.uPx.value = st.ren.domElement.height / (2 * Math.tan(st.cam.fov * Math.PI / 360)); if (!want && S.on < .02) { q.visible = false; first = true; S.on = 0; return }
      const p = pos.array as Float32Array, c = col.array as Float32Array
      for (let i = 0; i < n; i++) { const d = i * .618 % 1 * .38, x = Math.max(0, Math.min(1, (k * 1.38 - d))), f = x * x * x * (x * (x * 6 - 15) + 10), w = Math.sin(Math.PI * f) * .85, i3 = i * 3, i4 = i * 4, b = still() ? 0 : .022
        p[i3] = A[i3] + (B[i3] - A[i3]) * f + w * Math.cos(i * 2.4) + b * Math.sin(t * 1.9 + i); p[i3 + 1] = A[i3 + 1] + (B[i3 + 1] - A[i3 + 1]) * f + w * Math.sin(i * 1.7) + b * Math.cos(t * 1.6 + i * 2); p[i3 + 2] = A[i3 + 2] + (B[i3 + 2] - A[i3 + 2]) * f + w * 1.3 * Math.sin(i * 3.1); for (let j = 0; j < 4; j++) c[i4 + j] = CA[i4 + j] + (CB[i4 + j] - CA[i4 + j]) * f }
      pos.needsUpdate = col.needsUpdate = true
    }
  }
  return S
}

/** fireworks on both sides of the picture; they go on until `want` is 0 */
export function bursts(add: Group, st: Stage) {
  const low = weak(), M = low ? 5 : 8, K = low ? 46 : 72, AT = [[-9.6, 10.4], [9.4, 11.6], [-12.4, 13], [12.6, 9.2], [-7.4, 14.6], [7.8, 14.4], [-14.6, 9.4], [15, 12.8]], C = ['#ff5a6e', '#ffc94a', '#5fe3e0', '#c5f04a', '#c3b2ff', '#ff9d5c'].map(c => new Color(c)), D: number[] = [], B: number[] = [], H: number[] = [], R: number[] = []
  for (let b = 0; b < M; b++) for (let i = 0; i < K; i++) { const y = 1 - 2 * (i + .5) / K, r = Math.sqrt(1 - y * y), a = i * 2.39996; D.push(r * Math.cos(a), y, r * Math.sin(a)); B.push(AT[b][0], AT[b][1], -8 - b % 3); const c = C[(b + (i % 6 === 0 ? 1 : 0)) % C.length]; H.push(c.r, c.g, c.b); R.push(b * .377 % 1, 1.9 + .9 * (b * .618 % 1) + .25 * (i * .37 % 1), .3 + .12 * (i * .73 % 1), i / K) }
  const g = new BufferGeometry(); for (const [k, v, s] of [['position', D, 3], ['aB', B, 3], ['aC', H, 3], ['aR', R, 4]] as [string, number[], number][]) g.setAttribute(k, new BufferAttribute(new Float32Array(v), s)); const u = { uPx: { value: 1 }, uS: { value: 0 }, uOn: { value: 0 }, uM: { value: dot() } }
  const m = new ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, toneMapped: false, blending: AdditiveBlending, vertexShader: `uniform float uPx, uS; attribute vec3 aB, aC; attribute vec4 aR; varying vec3 vC; varying float vA;
void main() { float s = uS / 4.4 - aR.x, n = floor( s ), t = ( s - n ) * 4.4, a = 0.; vec3 c = aB + vec3( sin( n * 2.1 + aB.x ) * 1.5, sin( n * 1.3 + aB.y ) * .9, 0. ), p = c;
if ( s > 0. && t < 1. ) { float k = 1. - ( 1. - t ) * ( 1. - t ); p = mix( vec3( c.x * .85, .5, c.z ), c, k ); p.y -= aR.w * 1.6 * ( 1. - k * .7 ); a = aR.w > .24 ? 0. : .4 - aR.w * 1.6; }
else if ( s > 0. ) { float w = t - 1.; p = c + position * aR.y * ( 1. - exp( -2.6 * w ) ); p.y -= .5 * w * w; a = exp( -1.1 * w ) * ( 1. - smoothstep( 2.3, 3.3, w ) ) * ( .74 + .26 * sin( w * 23. + aR.w * 41. ) ) * 1.3; }
vec4 v = modelViewMatrix * vec4( p, 1. ); gl_Position = projectionMatrix * v; gl_PointSize = aR.z * uPx / -v.z; vC = aC; vA = a; }`, fragmentShader: 'uniform sampler2D uM; uniform float uOn; varying vec3 vC; varying float vA; void main() { float d = texture2D( uM, gl_PointCoord ).a; gl_FragColor = vec4( ( vC * vC * d * d * 1.7 + vec3( .4 ) * d * d * d * d * d * d ) * vA * uOn, d );\n#include <colorspace_fragment>\n}' })
  const q = new Points(g, m); q.frustumCulled = false; q.userData.own = true; q.renderOrder = 8; q.visible = false; add.add(q)
  const S = { want: 0, step(dt: number) { u.uOn.value += (S.want - u.uOn.value) * Math.min(1, dt * 2.5); q.visible = u.uOn.value > .01; if (!q.visible) { if (!S.want) u.uS.value = 0; if (!S.want) return } u.uS.value += dt; u.uPx.value = st.ren.domElement.height / (2 * Math.tan(st.cam.fov * Math.PI / 360)) } }; return S
}
