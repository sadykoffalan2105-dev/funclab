import { nf } from '../math/fn'
import { createStore } from '../store'

/** Ornaments made of graphs. x runs along the radius (0..4), y across it. A petal is the area between y = f(x) and y = -f(x). */
export type MF = 'lin' | 'abs' | 'quad' | 'sqrt' | 'inv' | 'cube'
export interface Layer { t: 'gul' | 'hos'; fam: MF; k: number; n: number; r0: number; r1: number; c: number; half?: boolean; in?: boolean }
export interface Orn { bg: number; ly: Layer[] }
const c = (v: number) => nf(v, 4).replace('−', '-').replace(',', '{,}')
const co = (v: number) => Math.abs(Math.abs(v) - 1) < 1e-9 ? (v < 0 ? '-' : '') : c(v)
export const MOTIF: Record<MF, { f: (x: number, k: number) => number; tex: (k: number) => string }> = {
  lin: { f: (x, k) => k * (4 - x) / 4, tex: k => `y = ${co(-k / 4)}x + ${c(k)}` },
  abs: { f: (x, k) => k - k / 2 * Math.abs(x - 2), tex: k => `y = ${co(-k / 2)}\\abs{x - 2} + ${c(k)}` },
  quad: { f: (x, k) => k - k / 4 * (x - 2) ** 2, tex: k => `y = ${co(-k / 4)}(x - 2)^2 + ${c(k)}` },
  sqrt: { f: (x, k) => k / 2 * Math.sqrt(Math.max(0, x)), tex: k => `y = ${co(k / 2)}\\sqrt{x}` },
  inv: { f: (x, k) => k / (x + 1) - k / 5, tex: k => `y = \\frac{${c(k)}}{x + 1} - ${c(k / 5)}` },
  cube: { f: (x, k) => k / 64 * x ** 3, tex: k => `y = \\frac{x^3}{${c(64 / k)}}` }
}
export const MFS = Object.keys(MOTIF) as MF[]
export const PAL = ['#2f62ff', '#19c8d4', '#ffc02e', '#ff5a47', '#ffffff', '#0f1b46', '#c5f04a']
/** the screen at night, paper, two colours of glass */
export const BGS = ['#0a1238', '#ffffff', '#1b3fd0', '#00717c']
const P = (r: number, y: number) => `${r.toFixed(2)} ${y.toFixed(2)}`
/** petal along the radius: the scale is the same on both axes, so the shape is the true graph */
export function petal(l: Layer, s = 1, inset = 0) { const u = (l.r1 - l.r0) / 4, N = 28, f = MOTIF[l.fam].f, a: string[] = [], b: string[] = []; for (let i = 0; i <= N; i++) { const x = inset + (4 - 2 * inset) * i / N, y = f(x, l.k) * u * s; a.push(P(l.r0 + x * u, -y)); b.push(P(l.r0 + x * u, y)) } return `M${a.join('L')}L${b.reverse().join('L')}Z` }
/** border: the same graph repeated around the circle */
function border(l: Layer, s = 1) { const f = MOTIF[l.fam].f, N = 16, top = Math.max(...Array.from({ length: 33 }, (_, i) => f(i / 8, l.k))) || 1, step = 2 * Math.PI / l.n, sh = l.half ? step / 2 : 0; let d = ''
  for (let i = 0; i < l.n; i++) { const pt: string[] = []; for (let j = 0; j <= N; j++) { const x = 4 * j / N, a = (i + .5 + (j / N - .5) * (s < 1 ? .66 : 1)) * step + sh, r = l.r0 + (l.r1 - l.r0) * f(x, l.k) / top * s; pt.push(P(r * Math.cos(a), r * Math.sin(a))) } const a0 = (i + .5 - .5 * (s < 1 ? .66 : 1)) * step + sh, a1 = (i + .5 + .5 * (s < 1 ? .66 : 1)) * step + sh; d += `M${P(l.r0 * Math.cos(a0), l.r0 * Math.sin(a0))}L${pt.join('L')}L${P(l.r0 * Math.cos(a1), l.r0 * Math.sin(a1))}A${l.r0.toFixed(2)} ${l.r0.toFixed(2)} 0 0 0 ${P(l.r0 * Math.cos(a0), l.r0 * Math.sin(a0))}Z` } return d }
const light = (i: number) => [6, 4, 4, 2, 0, 6, 0][i], isDark = (bg: number) => bg !== 1

export function Ornament({ o, size, sel, id }: { o: Orn; size?: number; sel?: number; id?: string }) {
  const line = isDark(o.bg) ? '#ffffff' : '#0f1b46', bg = BGS[o.bg]
  return <svg id={id} class="orn" xmlns="http://www.w3.org/2000/svg" viewBox="-104 -104 208 208" width={size} height={size} role="img" aria-label="naqsh">
    <circle r="102" fill={bg} /><circle r="100.500" fill="none" stroke={isDark(o.bg) ? PAL[1] : PAL[0]} stroke-width="2.600" /><circle r="96.500" fill="none" stroke={line} stroke-opacity=".35" stroke-width=".7" />
    {o.ly.map((l, i) => { const w = sel === undefined || sel === i ? 1 : .95; if (l.t === 'hos') return <g key={i} opacity={w}><path d={border(l)} fill={PAL[l.c]} stroke={bg} stroke-width=".7" stroke-linejoin="round" />{l.in ? <path d={border(l, .56)} fill={PAL[light(l.c)]} /> : null}<circle r={l.r0} fill="none" stroke={PAL[l.c]} stroke-width="1" /></g>
      // first all areas, then all outlines, then the inner shapes: overlapping petals stay symmetric
      const d = petal(l), e = l.in ? petal(l, .52, .55) : '', st = 360 / l.n, all = (p: string) => Array.from({ length: l.n }, (_, j) => <path key={j} d={p} transform={`rotate(${(j * st).toFixed(3)})`} />)
      return <g key={i} opacity={w} transform={l.half ? `rotate(${st / 2})` : undefined}><g fill={PAL[l.c]}>{all(d)}</g><g fill="none" stroke={bg} stroke-width=".9" stroke-linejoin="round">{all(d)}</g>{e ? <g fill={PAL[light(l.c)]}>{all(e)}</g> : null}</g> })}
  </svg>
}
export const PRESETS: { n: [string, string]; o: Orn }[] = [
  { n: ['Neon', 'Неон'], o: { bg: 0, ly: [{ t: 'hos', fam: 'quad', k: 2, n: 32, r0: 84, r1: 94, c: 1 }, { t: 'gul', fam: 'quad', k: 1, n: 16, r0: 42, r1: 83, c: 0, in: true }, { t: 'gul', fam: 'abs', k: .75, n: 16, r0: 44, r1: 80, c: 3, in: true, half: true }, { t: 'gul', fam: 'quad', k: 1.25, n: 8, r0: 8, r1: 46, c: 1, in: true }, { t: 'gul', fam: 'lin', k: .75, n: 8, r0: 8, r1: 36, c: 2, half: true }] } },
  { n: ['Quyosh', 'Солнце'], o: { bg: 0, ly: [{ t: 'hos', fam: 'abs', k: 2, n: 36, r0: 84, r1: 95, c: 2 }, { t: 'gul', fam: 'sqrt', k: 1, n: 12, r0: 46, r1: 81, c: 3, in: true }, { t: 'gul', fam: 'quad', k: .5, n: 12, r0: 38, r1: 80, c: 2, half: true }, { t: 'gul', fam: 'quad', k: 1.5, n: 12, r0: 14, r1: 52, c: 2, in: true }, { t: 'gul', fam: 'quad', k: 1.25, n: 6, r0: 0, r1: 26, c: 3, in: true }] } },
  { n: ['Billur', 'Кристалл'], o: { bg: 2, ly: [{ t: 'hos', fam: 'abs', k: 2, n: 40, r0: 85, r1: 95, c: 1 }, { t: 'gul', fam: 'inv', k: 2.5, n: 16, r0: 30, r1: 86, c: 4 }, { t: 'gul', fam: 'abs', k: .75, n: 16, r0: 40, r1: 82, c: 6, half: true, in: true }, { t: 'gul', fam: 'abs', k: 1.5, n: 8, r0: 6, r1: 48, c: 1, in: true }, { t: 'gul', fam: 'lin', k: 1, n: 8, r0: 0, r1: 34, c: 4, half: true }] } },
  { n: ['Paxta guli', 'Хлопок'], o: { bg: 3, ly: [{ t: 'hos', fam: 'quad', k: 2, n: 28, r0: 86, r1: 95, c: 6 }, { t: 'gul', fam: 'sqrt', k: 1.75, n: 6, r0: 34, r1: 80, c: 4, in: true }, { t: 'gul', fam: 'quad', k: .75, n: 6, r0: 30, r1: 88, c: 2, half: true }, { t: 'gul', fam: 'quad', k: 1.5, n: 6, r0: 4, r1: 40, c: 6, in: true }, { t: 'gul', fam: 'inv', k: 2, n: 12, r0: 4, r1: 26, c: 3, half: true }] } }
]
export const orn = createStore<{ o: Orn }>({ o: PRESETS[0].o }, 'fl.naqsh')
/** order of rotation: greatest common divisor of all repeats */
export const order = (o: Orn) => { const g = (a: number, b: number): number => b ? g(b, a % b) : a; return o.ly.reduce((a, l) => g(a, l.n), 0) }
