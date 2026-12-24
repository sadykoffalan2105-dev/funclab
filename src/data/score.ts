import { LEVELS } from '../config'
import { T_, type T } from '../i18n'
import { alpha } from '../math/stats'
import { ERR, errById, type ErrId } from './errors'
import { build, itemById, OPEN, TESTS, type Crit, type Grade } from './items'
import { MOTIV } from './method'
import { depth, linkKey } from './thesaurus'

/** One written or typed test of one pupil. No name: a class code and a number. */
export interface Res { cls: string; no: number; g: Grade; v: number; s: Stg; day: string; ans: string; mot: string; min: number; open?: string; os?: number | null; src?: 'code' | 'paper' | 'demo' }
export type Stg = 0 | 1 | 2 | 3
export type Level = 'low' | 'mid' | 'high'
export const CRITS: Crit[] = ['c', 'g', 'm', 'a']
const key = new Map<string, { ok: number; e: (ErrId | undefined)[] }>()
/** right option and the error behind every other one */
export function itemKey(id: string, v: number) { const k = id + v; let r = key.get(k); if (!r) { const q = build(id, v); r = { ok: q.opts.findIndex(o => o.ok), e: q.opts.map(o => o.e) }; key.set(k, r) } return r }
/** variants are parallel, so neighbours get different ones and every pupil meets all three in turn */
export const variantOf = (no: number, s: Stg) => s === 3 ? 3 + (Math.max(1, no) - 1) % 3 : (Math.max(1, no) - 1 + s) % 3
export const STG: { n: T; d: T }[] = [
  { n: T_('Boshlang‘ich', 'Начальный'), d: T_('tajribadan oldin', 'до эксперимента') }, { n: T_('Yakuniy', 'Итоговый'), d: T_('tajribadan keyin', 'после эксперимента') },
  { n: T_('Kechiktirilgan', 'Отсроченный'), d: T_('bir necha oydan keyin', 'через несколько месяцев') }, { n: T_('Joriy', 'Текущий'), d: T_('mavzu yakunida', 'в конце темы') }
]
export const levelOf = (p: number): Level => p >= LEVELS.high ? 'high' : p >= LEVELS.mid ? 'mid' : 'low'

export interface Score { right: boolean[]; n: number; pct: number; crit: Record<Crit, number>; cog: number; act: number; errs: Partial<Record<ErrId, number>>; seen: Partial<Record<ErrId, number>>; level: Level; tez: number; mot: number | null; blank: number }
const memo = new WeakMap<Res, Score>()
export function score(r: Res): Score {
  const old = memo.get(r); if (old) return old
  const ids = TESTS[r.g], right: boolean[] = [], errs: Score['errs'] = {}, seen: Score['seen'] = {}, c: Record<Crit, [number, number]> = { c: [0, 0], g: [0, 0], m: [0, 0], a: [0, 0] }; let blank = 0
  ids.forEach((id, i) => {
    const k = itemKey(id, r.v), a = 'ABCD'.indexOf(r.ans[i] ?? '-'), ok = a === k.ok, z = c[itemById[id].crit]; right.push(ok); z[1]++; if (ok) z[0]++; if (a < 0) blank++
    for (const e of new Set(k.e)) if (e) seen[e] = (seen[e] ?? 0) + 1
    const e = a >= 0 ? k.e[a] : undefined; if (e) errs[e] = (errs[e] ?? 0) + 1
  })
  const p = (x: Crit) => Math.round(100 * c[x][0] / c[x][1]), n = right.filter(Boolean).length, pct = Math.round(100 * n / ids.length), st = (Object.keys(seen) as ErrId[]).map(e => errs[e] ?? 0)
  const s: Score = { right, n, pct, crit: { c: p('c'), g: p('g'), m: p('m'), a: p('a') }, cog: Math.round(100 * (c.c[0] + c.g[0]) / (c.c[1] + c.g[1])), act: Math.round(100 * (c.m[0] + c.a[0]) / (c.m[1] + c.a[1])), errs, seen, level: levelOf(pct), tez: Math.round(100 * st.reduce((q, x) => q + (x === 0 ? 1 : x === 1 ? .5 : 0), 0) / st.length), mot: motOf(r.mot), blank }
  memo.set(r, s); return s
}
/** mean of the questionnaire in percent, reversed statements are turned over; null when it is not filled in */
export function motOf(m: string): number | null { const v = motRow(m); return v ? Math.round((v.reduce((a, b) => a + b, 0) / v.length - 1) / 4 * 100) : null }
export function motRow(m: string): number[] | null { return m.length === MOTIV.length && /^[1-5]+$/.test(m) ? [...m].map((d, i) => MOTIV[i].rev ? 6 - +d : +d) : null }
/** torn links of a pupil: two wrong answers of one kind are a stable error, one is a suspicion; first those on which others rest */
export const torn = (s: Score) => (Object.keys(s.errs) as ErrId[]).sort((a, b) => (s.errs[b]! >= 2 ? 1 : 0) - (s.errs[a]! >= 2 ? 1 : 0) || deep(a) - deep(b) || s.errs[b]! - s.errs[a]!)
export const deep = (e: ErrId) => depth(errById[e].link[0]) + depth(errById[e].link[1])
export const errKey = (e: ErrId) => linkKey({ a: errById[e].link[0], b: errById[e].link[1] })
export const ERR_IDS = ERR.map(e => e.id)
export const reliability = (R: Res[]) => { const g = R[0]?.g; return g && R.every(r => r.g === g) ? alpha(R.map(r => score(r).right.map(Number))) : null }
export const openOf = (g: Grade, v: number) => OPEN[g][v % 3]
