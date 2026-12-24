import type { T } from '../i18n'
import { pick, rng, shuffle } from '../math/fn'
import { byId, C, LINKS, linkKey, type Link } from './thesaurus'

/** Questions about concepts are made from the thesaurus itself: definition -> term, picture -> term, term -> linked term */
export interface CQ { k: 'def' | 'pic' | 'link'; id: string; opts: { id: string; ok?: true }[]; link?: Link }
const near = (id: string) => LINKS.filter(l => l.a === id || l.b === id)
const mates = (id: string, not: Set<string>) => C.filter(c => c.id !== id && !not.has(c.id)).sort((a, b) => score(b.id, id) - score(a.id, id))
const score = (a: string, b: string) => (byId[a].g === byId[b].g ? 3 : 0) + (Math.abs(byId[a].gr - byId[b].gr) < 1 ? 1 : 0) + (near(a).some(l => l.a === b || l.b === b) ? 1 : 0)

export function conceptQ(id: string, kind: CQ['k'], r: () => number): CQ | null {
  const c = byId[id]; if (!c) return null
  if (kind === 'link') {
    const L = near(id).filter(l => l.k !== 'vs'); if (!L.length) return null; const l = pick(L, r), a = l.a === id ? l.b : l.a, all = new Set(near(id).flatMap(x => [x.a, x.b]))
    const w = shuffle(mates(id, all).slice(0, 9), r).slice(0, 3); return { k: kind, id, link: l, opts: shuffle([{ id: a, ok: true as const }, ...w.map(x => ({ id: x.id }))], r) }
  }
  if (kind === 'pic' && !Object.keys(c.plot?.hl ?? {}).length) return null
  const same = kind === 'pic' ? new Set(C.filter(x => !x.plot).map(x => x.id)) : new Set<string>()
  const w = shuffle(mates(id, same).slice(0, 7), r).slice(0, 3); return { k: kind, id, opts: shuffle([{ id, ok: true as const }, ...w.map(x => ({ id: x.id }))], r) }
}
export function conceptSet(ids: string[], n: number, seed: number): CQ[] {
  const r = rng(seed), order: CQ['k'][] = ['def', 'link', 'def', 'link', 'def', 'link', 'def', 'link'], out: CQ[] = [], pool = shuffle(ids, r); let i = 0
  for (const k of order.concat(order)) { if (out.length >= n) break; const q = conceptQ(pool[i++ % pool.length], k, r); if (q) out.push(q) }
  return out
}
export const cqKey = (q: CQ) => q.link ? linkKey(q.link) : null
export const ASK: Record<CQ['k'], T> = { def: { uz: 'Bu ta’rif qaysi tushunchaniki?', ru: 'Какому понятию принадлежит это определение?' }, pic: { uz: 'Rasmda qaysi tushuncha ajratib ko‘rsatilgan?', ru: 'Какое понятие выделено на рисунке?' }, link: { uz: 'Qaysi tushuncha bilan bevosita bog‘langan?', ru: 'С каким понятием связано напрямую?' } }
