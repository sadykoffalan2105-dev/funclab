import { rng } from '../math/fn'
import { createStore } from '../store'
import { ERR, type ErrId } from './errors'
import { itemById, TESTS, type CityId, type Crit, type Grade } from './items'
import { CRITS, deep, itemKey, score, torn, variantOf, type Level, type Res, type Stg } from './score'

/** Teacher's cabinet: everything lies in this browser. No names, only a class code and a number. */
export type Grp = 'e' | 'c' | ''
export interface Cls { id: string; g: Grade; t: Grp; n: number }
export interface Cab { cls: Cls[]; res: Res[] }
export const real = createStore<Cab>({ cls: [], res: [] }, 'fl.ustoz')
export const demoOn = createStore<{ on: boolean }>({ on: false }, 'fl.demo')
let demoData: Cab | null = null
/** the real data, or the invented class when the demo mode is on; the two never mix */
export function useCab(): Cab & { demo: boolean } { const r = real.use(), d = demoOn.use().on; return d ? { ...(demoData ??= makeDemo()), demo: true } : { ...r, demo: false } }

/** one result for a pupil and a stage; current tests are kept by day */
export const resKey = (r: Pick<Res, 'cls' | 'no' | 's' | 'day'>) => `${r.cls}|${r.no}|${r.s}${r.s === 3 ? '|' + r.day : ''}`
const same = (a: Res, b: Res) => a.ans === b.ans && a.v === b.v && a.g === b.g && a.mot === b.mot
export interface Added { add: Res[]; dup: number; conf: Res[] }
/** a second different answer sheet of the same pupil is not written over the first one silently: it goes to `conf` */
export function addRes(list: Res[]): Added {
  const now = real.get(), map = new Map(now.res.map(r => [resKey(r), r])), out: Added = { add: [], dup: 0, conf: [] }, cls = new Map(now.cls.map(c => [c.id, c]))
  for (const r of list) {
    const k = resKey(r), o = map.get(k)
    if (o) { if (same(o, r)) { out.dup++; if (r.open && !o.open) map.set(k, { ...o, open: r.open }) } else out.conf.push(r); continue }
    map.set(k, r); out.add.push(r); const c = cls.get(r.cls); if (!c) cls.set(r.cls, { id: r.cls, g: r.g, t: '', n: Math.max(r.no, 1) }); else if (r.no > c.n) cls.set(r.cls, { ...c, n: r.no })
  }
  real.set({ cls: [...cls.values()], res: [...map.values()] }); return out
}
export const putRes = (r: Res) => real.set(s => ({ ...s, res: [...s.res.filter(x => resKey(x) !== resKey(r)), r] }))
export const dropRes = (r: Res) => real.set(s => ({ ...s, res: s.res.filter(x => resKey(x) !== resKey(r)) }))
export const putCls = (c: Cls) => real.set(s => ({ ...s, cls: s.cls.some(x => x.id === c.id) ? s.cls.map(x => x.id === c.id ? c : x) : [...s.cls, c] }))
export const dropCls = (id: string) => real.set(s => ({ cls: s.cls.filter(c => c.id !== id), res: s.res.filter(r => r.cls !== id) }))
/** a saved copy: checked before it replaces or completes the data */
export function readBackup(text: string): Cab | null {
  try {
    const j = JSON.parse(text) as { kind?: string; cls?: Cls[]; res?: Res[] }; if (j.kind !== 'cabinet' || !Array.isArray(j.cls) || !Array.isArray(j.res)) return null
    const okR = (r: Res) => typeof r.cls === 'string' && Number.isInteger(r.no) && [7, 8, 9].includes(r.g) && [0, 1, 2, 3].includes(r.s) && r.v >= 0 && r.v < 6 && typeof r.ans === 'string' && r.ans.length === TESTS[r.g].length && /^[ABCD-]+$/.test(r.ans)
    const cls = j.cls.filter(c => typeof c.id === 'string' && [7, 8, 9].includes(c.g)).map(c => ({ id: c.id, g: c.g, t: (['e', 'c'].includes(c.t) ? c.t : '') as Grp, n: Math.max(1, Math.min(60, +c.n || 1)) })), res = j.res.filter(okR).map(r => ({ ...r, day: String(r.day ?? ''), mot: String(r.mot ?? ''), min: +r.min || 0 }))
    return { cls, res }
  } catch { return null }
}

/* ---------- one class, one stage ---------- */
/** latest result of every pupil of the class at the stage, by number */
export function sheet(R: Res[], cls: string, s: Stg): Res[] { const m = new Map<number, Res>(); for (const r of R) if (r.cls === cls && r.s === s) { const o = m.get(r.no); if (!o || o.day < r.day) m.set(r.no, r) } return [...m.values()].sort((a, b) => a.no - b.no) }
export interface ErrRow { e: ErrId; two: number[]; one: number[]; n: number }
/** who has the error twice (stable) and who once (suspicion); the most frequent first */
export function errRows(R: Res[]): ErrRow[] {
  const rows = ERR.map(({ id: e }) => { const two: number[] = [], one: number[] = []; let n = 0; for (const r of R) { const s = score(r); if (!s.seen[e]) continue; n++; const k = s.errs[e] ?? 0; if (k >= 2) two.push(r.no); else if (k === 1) one.push(r.no) } return { e, two, one, n } }).filter(x => x.n)
  return rows.sort((a, b) => b.two.length - a.two.length || b.one.length - a.one.length || deep(a.e) - deep(b.e))
}
export const levels = (R: Res[]): Record<Level, number[]> => { const o: Record<Level, number[]> = { low: [], mid: [], high: [] }; for (const r of R) o[score(r).level].push(r.no); return o }
export interface Group { e: ErrId | null; L: Level | null; no: number[] }
/** Groups for the next lesson: not by marks but by the first torn link; those without stable errors work by level. */
export function groups(R: Res[]): Group[] {
  const by = new Map<string, Group>()
  for (const r of R) { const s = score(r), e = torn(s).find(x => s.errs[x]! >= 2) ?? null, L = e ? null : s.level, k = e ?? 'L' + L, g = by.get(k) ?? { e, L, no: [] }; g.no.push(r.no); by.set(k, g) }
  return [...by.values()].sort((a, b) => (a.e ? 0 : 1) - (b.e ? 0 : 1) || b.no.length - a.no.length)
}
export interface ItemRow { id: string; i: number; crit: Crit; city: CityId; p: number; top: ErrId | null; topN: number; blank: number }
/** each task of the test: share of right answers and the error chosen most often */
export function itemRows(R: Res[]): ItemRow[] {
  if (!R.length) return []; const g = R[0].g
  return TESTS[g].map((id, i) => { let ok = 0, blank = 0; const m = new Map<ErrId, number>(); for (const r of R) { const k = itemKey(id, r.v), a = 'ABCD'.indexOf(r.ans[i]); if (a < 0) blank++; else if (a === k.ok) ok++; else { const e = k.e[a]; if (e) m.set(e, (m.get(e) ?? 0) + 1) } } const t = [...m].sort((a, b) => b[1] - a[1])[0]; return { id, i, crit: itemById[id].crit, city: itemById[id].city, p: ok / R.length, top: t?.[0] ?? null, topN: t?.[1] ?? 0, blank } })
}
export const meanCrit = (R: Res[]): Record<Crit, number> => Object.fromEntries(CRITS.map(c => [c, R.length ? Math.round(R.reduce((a, r) => a + score(r).crit[c], 0) / R.length) : 0])) as Record<Crit, number>
/** the city of the topic that brought most mistakes to the class */
export function weakTopic(R: Res[]): CityId | null { const m = new Map<CityId, [number, number]>(); for (const x of itemRows(R)) { const o = m.get(x.city) ?? [0, 0]; m.set(x.city, [o[0] + 1 - x.p, o[1] + 1]) } return [...m].filter(x => x[1][1] >= 2).sort((a, b) => b[1][0] / b[1][1] - a[1][0] / a[1][1])[0]?.[0] ?? null }

/* ---------- demo ---------- */
/** Invented pupils: every one gets a set of weak links, and the answers follow from them. Only to show the screens. */
export function makeDemo(): Cab {
  const cls: Cls[] = [{ id: 'DEMO-1', g: 8, t: 'e', n: 26 }, { id: 'DEMO-2', g: 8, t: 'c', n: 25 }], res: Res[] = [], r = rng(20261224), gauss = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r()), now = new Date(), Y = now.getFullYear() - (now.getMonth() > 8 ? 0 : 1), day = [`${Y}-01-12`, `${Y}-05-15`, `${Y}-09-14`] /* always the last school year */
  for (const c of cls) for (let no = 1; no <= c.n; no++) {
    const th = gauss(), weak = new Map<ErrId, number>(ERR.map(e => [e.id, Math.max(0, Math.min(1, .34 + .3 * gauss() - .16 * th))])), away = r() < .06 ? 1 : r() < .06 ? 2 : -1
    for (const s of [0, 1, 2] as Stg[]) {
      if (s === away) continue; const cut = s === 0 ? 1 : c.t === 'e' ? .15 + .36 * r() : .58 + .38 * r(), v = variantOf(no, s), back = s === 2 ? 1.12 : 1
      const ans = TESTS[c.g].map(id => { const k = itemKey(id, v), w = [0, 1, 2, 3].map(i => i === k.ok ? 1.15 + .3 * th : k.e[i] ? .04 + 1.6 * (weak.get(k.e[i]!)! * cut * back) ** 1.3 : .05).map(x => Math.max(.03, x)); if (r() < .012) return '-'; let z = r() * w.reduce((a, b) => a + b, 0), i = 0; while (i < 3 && (z -= w[i]) > 0) i++; return 'ABCD'[i] }).join('')
      const base = 3.1 + .45 * th + (s ? (c.t === 'e' ? .45 : .12) : 0), rev = [4, 9], mot = Array.from({ length: 10 }, (_, i) => { const x = Math.max(1, Math.min(5, Math.round(base + .8 * gauss()))); return rev.includes(i) ? 6 - x : x }).join('')
      res.push({ cls: c.id, no, g: c.g, v, s, day: day[s], ans, mot, min: Math.round(23 + 4 * gauss()), os: Math.max(0, Math.min(2, Math.round(.9 + .5 * th + (s && c.t === 'e' ? .4 : 0)))), src: 'demo' })
    }
  }
  return { cls, res }
}
