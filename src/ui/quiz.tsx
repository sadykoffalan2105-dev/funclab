import type { ComponentChildren } from 'preact'
import { useEffect, useMemo, useRef, useState } from 'preact/hooks'
import { R, tt, type T } from '../i18n'
import { build, itemById, type Q, type Tab } from '../data/items'
import { errById, type ErrId } from '../data/errors'
import { byId } from '../data/thesaurus'
import { href } from '../router'
import { record } from '../state'
import { Fx } from './formula'
import { Icon, Say, rise } from './kit'
import { Plot } from './plot'
import { Thread } from './thread'

export const LET = 'ABCD'
/** two rows of a table: arguments and values */
export function Tbl({ x, n, hl }: { x: Tab; n?: [ComponentChildren, ComponentChildren]; hl?: number }) {
  const cell = (v: string | number) => typeof v === 'number' ? (Object.is(v, -0) ? '0' : String(v).replace('-', '−').replace('.', ',')) : v.replace(/-(?=\d)/g, '−')
  return <div class="scrx"><table class="tbl"><tbody>{x.map((r, i) => <tr key={i}><th scope="row">{n?.[i] ?? <Fx f={i ? 'y' : 'x'} />}</th>{r.map((v, j) => <td key={j} class={j === hl ? 'hl' : ''}>{cell(v)}</td>)}</tr>)}</tbody></table></div>
}

export function Options({ q, sel, set, done, exam }: { q: Q; sel: number | null; set: (i: number) => void; done?: boolean; exam?: boolean }) {
  const pics = q.opts.some(o => o.plot)
  return <div class={'opts' + (pics ? ' pics' : '')} role="group" aria-label={tt('Javoblar', 'Ответы')}>{q.opts.map((o, i) => <button type="button" key={i} disabled={done} aria-pressed={sel === i} onClick={() => set(i)}
    class={'opt' + (done ? o.ok ? ' ok' : sel === i ? ' no' : '' : sel === i ? ' sel' : '') + (exam ? ' ex' : '')}><span class="opt-l">{done && o.ok ? <Icon n="check" s={18} /> : done && sel === i ? <Icon n="x" s={18} /> : LET[i]}</span>
    <span>{o.plot ? <Plot {...o.plot} /> : o.table ? <Tbl x={o.table} /> : <R x={o.x ?? ''} />}</span></button>)}</div>
}
export const Stem = ({ q }: { q: Q }) => <><p class="qq"><R x={q.q} /></p>{q.table ? <div class="q-fig"><Tbl x={q.table} /></div> : null}{q.plot ? <div class="q-fig" style={q.plot.mini ? 'max-width:340px' : undefined}><Plot {...q.plot} /></div> : null}</>

/** explanation after an answer: for a wrong one it names the torn link */
export function Verdict({ q, sel }: { q: Q; sel: number }) {
  const o = q.opts[sel], e = o.e ? errById[o.e] : null
  if (o.ok) return <Say pose="iks_joy" small tone="ok"><b>{tt('To‘g‘ri.', 'Верно.')}</b> <R x={q.why} /></Say>
  return <div class="col g8"><Say pose="iks_think" small tone="no"><b>{tt('Bu yerda ip uzildi.', 'Здесь нить порвалась.')}</b> <R x={q.why} /></Say>{e ? <div class="verd"><Thread a={byId[e.link[0]].n} b={byId[e.link[1]].n} st="bad" /><p class="sm"><b><R x={e.n} />.</b> <a href={href(`xato/${e.id}`)}>{tt('Bog‘lanishni tiklash', 'Связать нить')}</a></p></div> : null}</div>
}

/** training: one question at a time, a hint before the answer, an explanation after it */
export function Drill({ set, onEnd, onStep, quiet }: { set: [string, number][]; onEnd: (right: number, errs: ErrId[]) => void; onStep?: (res: boolean[]) => void; quiet?: boolean }) {
  const [i, go] = useState(0), [sel, pick] = useState<number | null>(null), [done, fin] = useState(false), [hint, setHint] = useState(false), [res, setRes] = useState<boolean[]>([]), errs = useRef<ErrId[]>([]), top = useRef<HTMLDivElement>(null)
  const key = set.map(s => s.join('.')).join(); useEffect(() => { go(0); pick(null); fin(false); setHint(false); setRes([]); errs.current = [] }, [key])
  const [id, v] = set[Math.min(i, set.length - 1)], q = useMemo(() => build(id, v), [id, v])
  const check = () => {
    if (sel === null) return; const o = q.opts[sel], r = [...res, !!o.ok]; fin(true); setRes(r); onStep?.(r); if (o.e) errs.current.push(o.e)
    if (!quiet) record(!!o.ok, o.e, q.opts.map(x => x.e).filter(Boolean) as ErrId[])
  }
  const next = () => { if (i + 1 >= set.length) { onEnd(res.filter(Boolean).length, errs.current); return } go(i + 1); pick(null); fin(false); setHint(false); rise(top.current) }
  if (!itemById[id]) return null
  return <div class="drill" ref={top}><div class="row sp"><div class="dots" role="img" aria-label={`${i + 1} / ${set.length}`}>{set.map((_, j) => <i key={j} class={j < res.length ? res[j] ? 'ok' : 'no' : j === i ? 'now' : ''} />)}</div><span class="muted sm">{tt(`${i + 1}-savol, jami ${set.length}`, `Вопрос ${i + 1} из ${set.length}`)}</span></div>
    <div class="mt16"><Stem q={q} /></div><div class="mt16"><Options q={q} sel={sel} set={pick} done={done} /></div>
    <div class="mt16" aria-live="polite">{done && sel !== null ? <Verdict q={q} sel={sel} /> : hint ? <Say pose="iks_hello" small><R x={q.hint} /></Say> : null}</div>
    <div class="row mt16">{done ? <button class="btn" onClick={next}>{i + 1 >= set.length ? tt('Natija', 'Результат') : tt('Keyingi savol', 'Следующий вопрос')}<Icon n="right" /></button> : <><button class="btn" disabled={sel === null} onClick={check}>{tt('Tekshirish', 'Проверить')}</button>{!hint ? <button class="btn line" onClick={() => setHint(true)}>{tt('Maslahat', 'Подсказка')}</button> : null}</>}</div></div>
}
export const plainT = (x: T): T => ({ uz: x.uz.replace(/\[\[\w+\|([^\]]*)\]\]/g, '$1'), ru: x.ru.replace(/\[\[\w+\|([^\]]*)\]\]/g, '$1') })
