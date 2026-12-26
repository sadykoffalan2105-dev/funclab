import { createStore } from './store'
import { ERR, errById, type Err, type ErrId } from './data/errors'
import { STEPS, type StepId } from './data/cities'
import type { CityId, Grade } from './data/items'
import { depth, linkKey } from './data/thesaurus'

/** Everything the learner does stays on this device. No name is asked anywhere: only a class code and a number. */
export interface Att { id: string; g: Grade; v: number; s: number; cls: string; no: string; day: string; ans: string; mot: string; min: number; open: string }
export interface ErrRec { n: number; ok: number; day: string; fix?: string; st?: number }
export interface St {
  cls: string; no: string
  step: Record<string, 1>; goal: Record<string, 1>; gate: Record<string, number>; lamp: Record<string, number>; tries: Record<string, number>   // lamp: which criteria were right in the best attempt, one bit for each
  link: Record<string, number>; err: Record<string, ErrRec>; unit: Record<string, (number | null)[]>; reg: Record<string, [number, number]>; best: Record<string, number>
  att: Att[]; seen: Record<string, 1>
}
const init: St = { cls: '', no: '', step: {}, goal: {}, gate: {}, lamp: {}, tries: {}, link: {}, err: {}, unit: {}, reg: {}, best: {}, att: [], seen: {} }
export const me = createStore<St>(init, 'fl.me')
/* four stops of the route have moved to new cities: whoever began the old route keeps the steps */
const MOVED: Record<string, string> = { margilon: 'andijon', raboti: 'navoiy', urganch: 'beruniy', shahrisabz: 'yangitosh' }, OLD = new RegExp(`^(c/)?(${Object.keys(MOVED).join('|')})(?=/|$)`)
{ const s = me.get(), fix = <V,>(o: Record<string, V>) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k.replace(OLD, (_, a = '', b: string) => a + MOVED[b]), v])); if ([s.step, s.goal, s.gate, s.lamp, s.tries, s.seen].some(o => Object.keys(o).some(k => OLD.test(k)))) me.set({ step: fix(s.step), goal: {}, gate: fix(s.gate), lamp: fix(s.lamp), tries: fix(s.tries), seen: fix(s.seen) }) }
/* the dutar has become a fountain: its best result goes with it */
{ const { dutor, ...b } = me.get().best; if (dutor !== undefined) me.set({ best: { ...b, favvora: Math.max(dutor, b.favvora ?? 0) } }) }
export const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }

export const isDone = (c: CityId, s: StepId, st = me.get()) => !!st.step[`${c}/${s}`]
export const doneCount = (c: CityId, st = me.get()) => STEPS.filter(s => isDone(c, s, st)).length
/** the last finished step: the reward card looks here */
export interface Win { c: CityId; s: StepId; n: number }
export const won = createStore<{ last: Win | null }>({ last: null })
export const doneStep = (c: CityId, s: StepId) => { if (isDone(c, s)) return; me.set(x => ({ ...x, step: { ...x.step, [`${c}/${s}`]: 1 } })); won.set({ last: { c, s, n: doneCount(c) } }) }

/** a wrong option shows which link is broken, a right one confirms every link the task was checking */
export function record(right: boolean, chosen: ErrId | undefined, checked: ErrId[]) {
  me.set(x => {
    const err = { ...x.err }, d = today()
    if (right) for (const e of new Set(checked)) { const r = err[e]; err[e] = r ? { ...r, ok: r.ok + 1 } : { n: 0, ok: 1, day: d } }
    else if (chosen) { const r = err[chosen]; err[chosen] = { n: (r?.fix ? 0 : r?.n ?? 0) + 1, ok: r?.ok ?? 0, day: d, ...r?.st && !r.fix ? { st: r.st } : {} } }   // a repair that is going on is not thrown back to its beginning
    return { ...x, err }
  })
}
export const fixErr = (e: ErrId) => me.set(x => ({ ...x, err: { ...x.err, [e]: { n: 0, ok: (x.err[e]?.ok ?? 0) + 1, day: x.err[e]?.day ?? today(), fix: today(), st: 3 } } }))
export const errStep = (e: ErrId, st: number) => me.set(x => { const r = x.err[e] ?? { n: 0, ok: 0, day: today() }; return (r.st ?? 0) >= st ? x : { ...x, err: { ...x.err, [e]: { ...r, st } } } })
export type LinkSt = 'none' | 'ok' | 'weak' | 'bad'
export const errState = (e: ErrId, st = me.get()): LinkSt => { const r = st.err[e]; if (!r || (!r.n && !r.ok)) return 'none'; return r.n === 0 ? 'ok' : r.n === 1 ? 'weak' : 'bad' }
const ERR_LINK = new Map<string, ErrId[]>()
for (const e of ERR) { const k = linkKey({ a: e.link[0], b: e.link[1] }); ERR_LINK.set(k, [...(ERR_LINK.get(k) ?? []), e.id]) }
export function linkState(key: string, st = me.get()): LinkSt {
  const own = st.link[key], es = (ERR_LINK.get(key) ?? []).map(e => errState(e, st)).filter(s => s !== 'none')
  if (es.includes('bad')) return 'bad'; if (es.includes('weak') || own === 0) return 'weak'
  return es.length || own ? 'ok' : 'none'
}
export const setLink = (key: string, ok: boolean) => me.set(x => ({ ...x, link: { ...x.link, [key]: ok ? (x.link[key] ?? 0) + 1 : 0 } }))
/** links to repair, first those on which others rest */
export const broken = (st = me.get()): Err[] => ERR.filter(e => { const s = errState(e.id, st); return s === 'bad' || s === 'weak' }).sort((a, b) => (depth(a.link[0]) + depth(a.link[1])) - (depth(b.link[0]) + depth(b.link[1])) || (st.err[b.id]?.n ?? 0) - (st.err[a.id]?.n ?? 0))
/** integrity of the thesaurus: share of checked links that hold, a link with a single error counts as a half */
export function integrity(states: LinkSt[]) { const c = states.filter(s => s !== 'none'); return c.length ? Math.round(100 * c.reduce((s, x) => s + (x === 'ok' ? 1 : x === 'weak' ? .5 : 0), 0) / c.length) : null }
export const errName = (e: ErrId) => errById[e].n
export const resetMe = () => me.set(() => ({ ...init }))
