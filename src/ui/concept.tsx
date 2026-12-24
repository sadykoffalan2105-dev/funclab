import { useEffect, useState } from 'preact/hooks'
import { lang, R, t, toNew, tt } from '../i18n'
import { FAM, type Iv } from '../math/fn'
import { byId, GROUPS, KIND, LINKS, linkKey, type Card, type Concept, type Kind, type Link } from '../data/thesaurus'
import { me, linkState } from '../state'
import { Fx } from './formula'
import { COL, Plot, type Curve, type Mark, type ParC, type PlotProps, type Pt, type Seg } from './plot'
import { StTag } from './thread'
import { Tbl } from './quiz'

export const KC: Record<string, string> = { p1: COL.anor, p2: COL.turq, p3: COL.saf, p4: '#6a4bb0', k: COL.anor, a: COL.anor, b: COL.saf, c: COL.saf, n: COL.saf, m: COL.turq }
const brief = (id: string) => t(byId[id].n).split(' (')[0].split(':')[0]
const cool = (x: number) => x < 0 ? NaN : 20 + 70 * Math.exp(-x / 14)
/** picture of a concept: parts with the active key are bright, the other ones step back */
export function cardPlot(c: Card, on: string | null, mini = false): PlotProps {
  const x = c.x ?? [-5, 5], y = c.y ?? [-5, 5], curves: Curve[] = [], pts: Pt[] = [], segs: Seg[] = [], marks: Mark[] = [], pc: ParC[] = []
  c.extra?.forEach(e => curves.push({ f: q => FAM[e.fam].f(q, e.par), c: COL.ghost, w: 2, dash: '6 6' }))
  const f = c.free === 'cool' ? cool : c.fam ? (q: number) => FAM[c.fam!].f(q, c.par ?? {}) : null
  if (f) curves.unshift({ f }); if (c.free === 'circle') pc.push({ x: q => 3 * Math.cos(q), y: q => 3 * Math.sin(q), a: 0, b: 2 * Math.PI })
  for (const [k, list] of Object.entries(c.hl ?? {})) { const act = !on || on === k, col = KC[k] ?? COL.anor
    for (const h of list) { if (!act && h.k !== 'mk') { if (h.k === 'pt') pts.push({ x: h.x, y: h.y, c: '#a9b5d2', r: 4 }); continue } if (!act) continue
      if (h.k === 'pt') pts.push({ x: h.x, y: h.y, c: col, label: mini ? undefined : h.l }); else if (h.k === 'sg') segs.push({ a: h.a, b: h.b, c: col, w: 2.6, dash: h.dash ? '6 5' : undefined }); else if (h.k === 'mk') marks.push({ ax: h.ax, iv: h.iv as Iv[], c: col }); else if (f) curves.push({ f, from: h.a, to: h.b, c: col, w: mini ? 4 : 6 }) } }
  const st = (r: [number, number]) => { const w = r[1] - r[0]; return w <= 16 ? 1 : w <= 34 ? 2 : w <= 60 ? 5 : w <= 130 ? 10 : 20 }
  return { x, y, curves, pts, segs, marks, pc, mini, hover: !mini, maxH: mini ? 190 : 400, step: mini ? undefined : [st(x), st(y)] }
}

const say = (k: Kind, l: 'uz' | 'ru') => KIND[k].say[l]
/** a link as a sentence */
export function linkText(l: Link): string {
  const A = `«${brief(l.a)}»`, B = `«${brief(l.b)}»`
  if (lang() === 'ru') return `${A} ${say(l.k, 'ru')} ${B}`
  const w = t({ uz: say(l.k, 'uz'), ru: '' }); return l.k === 'rep' ? `${B} ${A}${w}` : l.k === 'has' ? `${A} ${w}: ${B}` : `${A} ${B}${w}`
}
/** neighbours grouped by the meaning of the link */
export const nearOf = (id: string) => LINKS.filter(l => l.a === id || l.b === id).map(l => ({ l, id: l.a === id ? l.b : l.a, out: l.a === id }))
const ORDER: [Kind, boolean][] = [['req', true], ['isa', true], ['part', true], ['has', true], ['rep', true], ['det', true], ['vs', true], ['isa', false], ['part', false], ['det', false], ['has', false], ['rep', false], ['req', false], ['vs', false]]
const NAME: Record<string, [string, string]> = { req1: ['Tayanadi', 'Опирается на'], isa1: ['Qaysi tushunchaning turi', 'Вид понятия'], part1: ['Nimaning qismi', 'Часть'], has1: ['Xossalari', 'Свойства'], rep1: ['Ko‘rinishlari', 'Представления'], det1: ['Belgilaydi', 'Определяет'], vs1: ['Farqlang', 'Не путайте с'], isa0: ['Turlari', 'Виды'], part0: ['Qismlari', 'Части'], det0: ['Nima belgilaydi', 'Чем определяется'], has0: ['Kimda bor', 'У кого есть'], rep0: ['Nimaning ko‘rinishi', 'Представляет'], req0: ['Unga tayanadi', 'На него опираются'], vs0: ['Farqlang', 'Не путайте с'] }

export function ConceptCard({ c, open, compact, page }: { c: Concept; open?: (id: string) => void; compact?: boolean; page?: boolean }) {
  const H = page ? 'h1' : 'h2'
  const [on, set] = useState<string | null>(null); useEffect(() => set(null), [c.id]); const st = me.use(), near = nearOf(c.id), other = lang() === 'ru' ? toNew(c.n.uz) : c.n.ru, keys = Object.keys(c.plot?.hl ?? {})
  const mark = (k: string, body: preact.ComponentChildren) => <button type="button" class={'mk mk-' + k + (on === k ? ' on' : '')} aria-pressed={on === k} onMouseEnter={() => set(k)} onMouseLeave={() => set(null)} onFocus={() => set(k)} onBlur={() => set(null)} onClick={() => set(k)}>{body}</button>
  const vs = new Set<string>()
  return <article class={'concept' + (on ? ' has-on on-' + on : '') + (compact ? ' compact' : '')}>
    <header><H class="cc-n">{t(c.n)}</H><p class="cc-o" lang={lang() === 'ru' ? 'uz' : 'ru'}>{other}</p><div class="row g6 mt8"><span class="tag"><i class="dot" style={`background:${GROUPS[c.g].c}`} />{t(GROUPS[c.g].n)}</span><span class="tag">{tt(`${c.gr}-sinf`, `${c.gr} класс`)}</span></div></header>
    <div class="cc-g"><div class="cc-l"><p class="cc-d"><R x={c.d} mark={mark} /></p>{c.f ? <p class="cc-f" onMouseOver={e => { const p = (e.target as HTMLElement).closest<HTMLElement>('[data-p]')?.dataset.p; if (p) set(p) }} onMouseLeave={() => set(null)} onClick={e => { const p = (e.target as HTMLElement).closest<HTMLElement>('[data-p]')?.dataset.p; if (p) set(p) }}><Fx f={c.f} big /></p> : null}
      {c.table ? <div class="mt16"><Tbl x={c.table} n={[<R key="a" x={'$' + c.table[0][0] + '$'} />, <R key="b" x={'$' + c.table[1][0] + '$'} />]} /></div> : null}{c.ex ? <p class="cc-e"><b>{tt('Misol.', 'Пример.')}</b> <R x={c.ex} /></p> : null}</div>
      {c.plot ? <div class="cc-p"><Plot {...cardPlot(c.plot, on)} label={t(c.n)} />{keys.length > 1 ? <p class="note mt8">{tt('Rangli so‘zga bosing: grafikda shu qism yonadi.', 'Нажмите на цветное слово: на графике загорится эта часть.')}</p> : null}</div> : null}</div>
    {open ? <div class="cc-links">{ORDER.map(([k, out]) => { const L = near.filter(x => x.l.k === k && x.out === out); if (!L.length || (k === 'vs' && vs.has('vs'))) return null; const all = k === 'vs' ? (vs.add('vs'), near.filter(x => x.l.k === 'vs')) : L
      return <div key={k + out}><h4>{tt(...NAME[k + (out ? 1 : 0)])}</h4><div class="chips">{all.map(x => { const q = linkState(linkKey(x.l), st); return <button type="button" key={x.id} class={'chip lk lk-' + q} title={linkText(x.l)} onClick={() => open(x.id)}><i class="dot" style={`background:${GROUPS[byId[x.id].g].c}`} />{t(byId[x.id].n)}{q === 'bad' || q === 'weak' ? <StTag s={q} /> : null}</button> })}</div></div> })}</div> : null}
  </article>
}
