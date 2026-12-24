import { nf, type Par } from './fn'

/** Models for measured data: the learner turns the sliders, the computer can find the least squares values. */
export type WF = 'prop' | 'lin' | 'inv' | 'sqrt' | 'quadv' | 'cube'
export type XY = [number, number]
export interface Model { ks: string[]; gen: string; f: (x: number, p: Par) => number; tex: (p: Par) => string; fit: (d: XY[]) => Par | null; size: (d: XY[]) => Record<string, number> }
const sum = (d: XY[], f: (x: number, y: number) => number) => d.reduce((s, [x, y]) => s + f(x, y), 0)
const one = (a: number, b: number): number | null => b > 1e-12 ? a / b : null
/** three significant digits, as in school reports */
export const sig = (v: number) => v === 0 ? '0' : nf(v, Math.max(0, Math.min(5, 2 - Math.floor(Math.log10(Math.abs(v))))))
const T = (k: string, v: number) => `\\t{${k}}{${sig(v)}}`, pm = (k: string, v: number) => v === 0 ? '' : ` ${v < 0 ? '-' : '+'} \\t{${k}}{${sig(Math.abs(v))}}`
export const nice = (v: number) => { if (!(v > 0) || !isFinite(v)) return 1; const e = 10 ** Math.floor(Math.log10(v)), m = v / e; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * e }
const X = (d: XY[]) => Math.max(...d.map(p => Math.abs(p[0])), 1e-9), Y = (d: XY[]) => Math.max(...d.map(p => Math.abs(p[1])), 1e-9), span = (d: XY[], i: 0 | 1) => Math.max(...d.map(p => p[i])) - Math.min(...d.map(p => p[i]))

export const MODELS: Record<WF, Model> = {
  prop: { ks: ['k'], gen: 'y = \\t{k}{k}x', f: (x, p) => p.k * x, tex: p => `y = ${T('k', p.k)}x`, fit: d => { const k = one(sum(d, (x, y) => x * y), sum(d, x => x * x)); return k === null ? null : { k } }, size: d => ({ k: 2 * Y(d) / X(d) }) },
  lin: { ks: ['k', 'b'], gen: 'y = \\t{k}{k}x + \\t{b}{b}', f: (x, p) => p.k * x + p.b, tex: p => `y = ${T('k', p.k)}x${pm('b', p.b)}`,
    fit: d => { const n = d.length, mx = sum(d, x => x) / n, my = sum(d, (_, y) => y) / n, k = one(sum(d, (x, y) => (x - mx) * (y - my)), sum(d, x => (x - mx) ** 2)); return k === null ? null : { k, b: my - k * mx } }, size: d => ({ k: 3 * span(d, 1) / (span(d, 0) || 1), b: 1.4 * Y(d) }) },
  inv: { ks: ['k'], gen: 'y = \\frac{\\t{k}{k}}{x}', f: (x, p) => p.k / x, tex: p => `y = \\frac{${T('k', p.k)}}{x}`, fit: d => { const q = d.filter(p => p[0] !== 0), k = one(sum(q, (x, y) => y / x), sum(q, x => 1 / (x * x))); return k === null ? null : { k } }, size: d => ({ k: 2 * Math.max(...d.map(p => Math.abs(p[0] * p[1])), 1e-9) }) },
  sqrt: { ks: ['a'], gen: 'y = \\t{a}{a}\\sqrt{x}', f: (x, p) => p.a * Math.sqrt(x), tex: p => `y = ${T('a', p.a)}\\sqrt{x}`, fit: d => { const q = d.filter(p => p[0] >= 0), a = one(sum(q, (x, y) => y * Math.sqrt(x)), sum(q, x => x)); return a === null ? null : { a } }, size: d => ({ a: 2 * Y(d) / Math.sqrt(X(d)) }) },
  quadv: { ks: ['a', 'm', 'n'], gen: 'y = \\t{a}{a}(x - \\t{m}{m})^2 + \\t{n}{n}', f: (x, p) => p.a * (x - p.m) ** 2 + p.n, tex: p => `y = ${T('a', p.a)}${p.m === 0 ? 'x^2' : `(x ${p.m < 0 ? '+' : '-'} \\t{m}{${sig(Math.abs(p.m))}})^2`}${pm('n', p.n)}`,
    fit: d => {
      if (new Set(d.map(p => p[0])).size < 3) return null
      const c = sum(d, x => x) / d.length, h = span(d, 0) / 2, q = d.map(([x, y]): XY => [(x - c) / h, y]), s = [0, 1, 2, 3, 4].map(k => sum(q, x => x ** k)), r = [0, 1, 2].map(k => sum(q, (x, y) => y * x ** k))
      const D = (m: number[][]) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0])
      const M = [[s[4], s[3], s[2]], [s[3], s[2], s[1]], [s[2], s[1], s[0]]], R = [r[2], r[1], r[0]], w = D(M); if (Math.abs(w) < 1e-12) return null
      const [a, b, e] = [0, 1, 2].map(j => D(M.map((row, i) => row.map((v, k) => k === j ? R[i] : v))) / w); if (Math.abs(a) < 1e-9) return null
      return { a: a / (h * h), m: c - b / (2 * a) * h, n: e - b * b / (4 * a) }
    }, size: d => ({ a: 3 * Y(d) / (span(d, 0) || 1) ** 2, m: 1.2 * X(d), n: 1.3 * Y(d) }) },
  cube: { ks: ['a'], gen: 'y = \\t{a}{a}x^3', f: (x, p) => p.a * x ** 3, tex: p => `y = ${T('a', p.a)}x^3`, fit: d => { const a = one(sum(d, (x, y) => y * x ** 3), sum(d, x => x ** 6)); return a === null ? null : { a } }, size: d => ({ a: 2 * Y(d) / X(d) ** 3 }) }
}
/** slider limits that suit the data */
export const limits = (m: WF, d: XY[]) => Object.fromEntries(Object.entries(MODELS[m].size(d)).map(([k, v]) => { const R = nice(v), step = R / 100; return [k, { min: k === 'm' && d.every(p => p[0] >= 0) ? 0 : -R, max: R, step, d: Math.max(0, Math.ceil(-Math.log10(step) - 1e-9)) }] })) as Record<string, { min: number; max: number; step: number; d: number }>
export const start = (m: WF, d: XY[]): Par => { const L = limits(m, d); return Object.fromEntries(MODELS[m].ks.map(k => [k, k === 'm' || k === 'n' || k === 'b' ? 0 : L[k].max / 10])) }
/** models whose sliders make sense for these numbers */
export const usable = (d: XY[]) => (Object.keys(MODELS) as WF[]).filter(m => Object.values(limits(m, d)).every(l => l.step >= 1e-5) && !(m === 'inv' && d.some(p => p[0] === 0)) && !(m === 'sqrt' && d.some(p => p[0] < 0)))
/** mean distance from the points to the graph along y */
export const miss = (m: WF, p: Par, d: XY[]) => d.reduce((s, [x, y]) => s + Math.abs(y - MODELS[m].f(x, p)), 0) / d.length
