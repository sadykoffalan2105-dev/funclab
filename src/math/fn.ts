import type { T } from '../i18n'

export type Par = Record<string, number>
export interface Iv { a: number; b: number; ca?: boolean; cb?: boolean }     // interval a..b, ca/cb: end belongs to it
export interface Props { D: Iv[]; E: Iv[]; zeros: number[]; y0: number | null; inc: Iv[]; dec: Iv[]; ext: { k: 'min' | 'max'; x: number; y: number } | null; par: 'even' | 'odd' | 'none' | 'both'; asy?: { x: number; y: number } }
export interface PDef { k: string; min: number; max: number; step: number; def: number; no0?: boolean }
export interface Family { id: FamId; name: T; gen: string; params: PDef[]; f(x: number, p: Par): number; tex(p: Par): string; props(p: Par): Props; grade: 7 | 8 | 9 }
export type FamId = 'prop' | 'lin' | 'inv' | 'abs' | 'sqrt' | 'quad' | 'quadv' | 'cube'

const INF = Infinity
export const R_: Iv = { a: -INF, b: INF }
const eps = 1e-9
export const rnd = (x: number, d = 2) => { const k = 10 ** d; const r = Math.round((x + Number.EPSILON) * k) / k; return Object.is(r, -0) ? 0 : r }
/** number with a decimal comma and a real minus sign */
export const nf = (x: number, d = 2) => { if (!isFinite(x)) return x > 0 ? '+∞' : '−∞'; const r = rnd(x, d); const [i, f] = Math.abs(r).toString().split('.'); return (r < 0 ? '−' : '') + (i.length > 4 ? i.replace(/\B(?=(\d{3})+$)/g, '\u202f') : i) + (f ? ',' + f : '') }
export const ivs = (v: Iv[]) => v.length === 0 ? '∅' : v.map(i => i.a === i.b ? `{${nf(i.a)}}` : `${i.ca ? '[' : '('}${nf(i.a)}; ${nf(i.b)}${i.cb ? ']' : ')'}`).join(' ∪ ')
export const has = (v: Iv[], x: number) => v.some(i => (x > i.a || (i.ca && x === i.a)) && (x < i.b || (i.cb && x === i.b)))

const num = (x: number) => nf(Math.abs(x)).replace('−', '')
/** coefficient before a letter: 1 is not written, the sign belongs to the coloured token */
const co = (key: string, v: number, first: boolean, body: string) => v === 0 ? '' : `\\t{${key}}{${first ? (v < 0 ? '-' : '') : v < 0 ? ' - ' : ' + '}${Math.abs(v) === 1 && body ? '' : num(v)}}${body}`
const add = (key: string, v: number) => v === 0 ? '' : `\\t{${key}}{ ${v < 0 ? '-' : '+'} ${num(v)}}`
const inner = (m: number) => m === 0 ? 'x' : `x\\t{m}{ ${m > 0 ? '-' : '+'} ${num(m)}}`
const wrap = (m: number, pw: string) => m === 0 ? `x^${pw}` : `(${inner(m)})^${pw}`
const fin = (s: string) => 'y = ' + (s.trim() || '0')

const lin = (k: number, b: number): Props => {
  if (k === 0) return { D: [R_], E: [{ a: b, b, ca: true, cb: true }], zeros: [], y0: b, inc: [], dec: [], ext: null, par: b === 0 ? 'both' : 'even' }
  return { D: [R_], E: [R_], zeros: [rnd(-b / k, 6)], y0: b, inc: k > 0 ? [R_] : [], dec: k < 0 ? [R_] : [], ext: null, par: b === 0 ? 'odd' : 'none' }
}
const quad = (a: number, m: number, n: number): Props => {
  const r = -n / a; const z = r < -eps ? [] : r < eps ? [m] : [m - Math.sqrt(r), m + Math.sqrt(r)]
  const L: Iv = { a: -INF, b: m, cb: true }, H: Iv = { a: m, b: INF, ca: true }
  return { D: [R_], E: [a > 0 ? { a: n, b: INF, ca: true } : { a: -INF, b: n, cb: true }], zeros: z, y0: a * m * m + n, inc: [a > 0 ? H : L], dec: [a > 0 ? L : H], ext: { k: a > 0 ? 'min' : 'max', x: m, y: n }, par: m === 0 ? 'even' : 'none' }
}
const p = (k: string, min: number, max: number, step: number, def: number, no0 = false): PDef => ({ k, min, max, step, def, no0 })

export const FAM: Record<FamId, Family> = {
  prop: { id: 'prop', grade: 7, name: { uz: 'To‘g‘ri proporsionallik', ru: 'Прямая пропорциональность' }, gen: 'y = \\t{k}{k}x', params: [p('k', -5, 5, .5, 2, true)], f: (x, q) => q.k * x, tex: q => fin(co('k', q.k, true, 'x')), props: q => lin(q.k, 0) },
  lin: { id: 'lin', grade: 7, name: { uz: 'Chiziqli funksiya', ru: 'Линейная функция' }, gen: 'y = \\t{k}{k}x \\t{b}{+ b}', params: [p('k', -5, 5, .5, 2), p('b', -6, 6, .5, -3)], f: (x, q) => q.k * x + q.b, tex: q => fin(q.k === 0 ? `\\t{b}{${nf(q.b)}}` : co('k', q.k, true, 'x') + add('b', q.b)), props: q => lin(q.k, q.b) },
  inv: { id: 'inv', grade: 8, name: { uz: 'Teskari proporsionallik', ru: 'Обратная пропорциональность' }, gen: 'y = \\frac{\\t{k}{k}}{x}', params: [p('k', -12, 12, 1, 6, true)], f: (x, q) => x === 0 ? NaN : q.k / x, tex: q => `y = ${q.k < 0 ? '\\t{k}{-}' : ''}\\frac{\\t{k}{${num(q.k)}}}{x}`,
    props: q => { const v: Iv[] = [{ a: -INF, b: 0 }, { a: 0, b: INF }]; return { D: v, E: v, zeros: [], y0: null, inc: q.k < 0 ? v : [], dec: q.k > 0 ? v : [], ext: null, par: 'odd', asy: { x: 0, y: 0 } } } },
  abs: { id: 'abs', grade: 8, name: { uz: 'Modul funksiyasi', ru: 'Функция модуля' }, gen: 'y = \\t{a}{a}\\abs{x \\t{m}{- m}} \\t{n}{+ n}', params: [p('a', -3, 3, .5, 1, true), p('m', -5, 5, 1, 0), p('n', -5, 5, 1, 0)], f: (x, q) => q.a * Math.abs(x - (q.m ?? 0)) + (q.n ?? 0),
    tex: q => fin(co('a', q.a, true, `\\abs{${inner(q.m ?? 0)}}`) + add('n', q.n ?? 0)), props: q => { const m = q.m ?? 0, n = q.n ?? 0, z = -n / q.a; return { ...quad(q.a, m, n), zeros: z < -eps ? [] : z < eps ? [m] : [m - z, m + z], y0: q.a * Math.abs(m) + n } } },
  sqrt: { id: 'sqrt', grade: 8, name: { uz: 'Kvadrat ildiz funksiyasi', ru: 'Функция квадратного корня' }, gen: 'y = \\t{a}{a}\\sqrt{x \\t{m}{- m}} \\t{n}{+ n}', params: [p('a', -3, 3, .5, 1, true), p('m', -5, 5, 1, 0), p('n', -5, 5, 1, 0)], f: (x, q) => { const u = x - (q.m ?? 0); return u < -eps ? NaN : q.a * Math.sqrt(Math.max(0, u)) + (q.n ?? 0) },
    tex: q => fin(co('a', q.a, true, `\\sqrt{${inner(q.m ?? 0)}}`) + add('n', q.n ?? 0)),
    props: q => { const m = q.m ?? 0, n = q.n ?? 0, D: Iv = { a: m, b: INF, ca: true }, z = -n / q.a; return { D: [D], E: [q.a > 0 ? { a: n, b: INF, ca: true } : { a: -INF, b: n, cb: true }], zeros: z < -eps ? [] : [m + z * z], y0: m <= 0 ? q.a * Math.sqrt(-m) + n : null, inc: q.a > 0 ? [D] : [], dec: q.a < 0 ? [D] : [], ext: { k: q.a > 0 ? 'min' : 'max', x: m, y: n }, par: 'none' } } },
  quad: { id: 'quad', grade: 9, name: { uz: 'Kvadratik funksiya', ru: 'Квадратичная функция' }, gen: 'y = \\t{a}{a}x^2 \\t{b}{+ b}x \\t{c}{+ c}', params: [p('a', -3, 3, .5, 1, true), p('b', -6, 6, 1, -4), p('c', -6, 6, 1, 3)], f: (x, q) => q.a * x * x + q.b * x + q.c,
    tex: q => fin(co('a', q.a, true, 'x^2') + co('b', q.b, false, 'x') + add('c', q.c)), props: q => { const m = rnd(-q.b / 2 / q.a, 6) , n = rnd(q.c - q.b * q.b / 4 / q.a, 6); return quad(q.a, m, n) } },
  quadv: { id: 'quadv', grade: 9, name: { uz: 'Kvadratik funksiya (uchi orqali)', ru: 'Квадратичная функция (через вершину)' }, gen: 'y = \\t{a}{a}(x \\t{m}{- m})^2 \\t{n}{+ n}', params: [p('a', -3, 3, .5, 1, true), p('m', -5, 5, 1, 0), p('n', -5, 5, 1, 0)], f: (x, q) => q.a * (x - q.m) ** 2 + q.n,
    tex: q => fin(co('a', q.a, true, wrap(q.m, '2')) + add('n', q.n)), props: q => quad(q.a, q.m, q.n) },
  cube: { id: 'cube', grade: 9, name: { uz: 'Kub funksiya', ru: 'Кубическая функция' }, gen: 'y = \\t{a}{a}(x \\t{m}{- m})^3 \\t{n}{+ n}', params: [p('a', -2, 2, .5, 1, true), p('m', -4, 4, 1, 0), p('n', -5, 5, 1, 0)], f: (x, q) => q.a * (x - (q.m ?? 0)) ** 3 + (q.n ?? 0),
    tex: q => fin(co('a', q.a, true, wrap(q.m ?? 0, '3')) + add('n', q.n ?? 0)), props: q => { const m = q.m ?? 0, n = q.n ?? 0; return { D: [R_], E: [R_], zeros: [rnd(m + Math.cbrt(-n / q.a), 6)], y0: q.a * (-m) ** 3 + n, inc: q.a > 0 ? [R_] : [], dec: q.a < 0 ? [R_] : [], ext: null, par: m === 0 && n === 0 ? 'odd' : 'none' } } }
}
export const FAMS = Object.values(FAM)
export const defaults = (f: Family): Par => Object.fromEntries(f.params.map(q => [q.k, q.def]))
export const basic: Record<FamId, Par> = { prop: { k: 1 }, lin: { k: 1, b: 0 }, inv: { k: 1 }, abs: { a: 1, m: 0, n: 0 }, sqrt: { a: 1, m: 0, n: 0 }, quad: { a: 1, b: 0, c: 0 }, quadv: { a: 1, m: 0, n: 0 }, cube: { a: 1, m: 0, n: 0 } }

/** seeded random numbers: the same seed gives the same tasks and the same order of options */
export function rng(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296 } }
export const shuffle = <A,>(v: A[], r: () => number) => { const o = v.slice(); for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [o[i], o[j]] = [o[j], o[i]] } return o }
export const pick = <A,>(v: A[], r: () => number) => v[Math.floor(r() * v.length)]
/** what people type: 3,5 or 3.5, spaces, a typographic minus */
export const toNum = (s: string) => { const c = s.trim().replace(/\s/g, '').replace(',', '.').replace(/[−–]/g, '-'); return /^[+-]?(\d+\.?\d*|\.\d+)$/.test(c) ? parseFloat(c) : null }
