import { useEffect, useMemo, useRef, useState } from 'preact/hooks'
import { R, t, tt, lang } from '../i18n'
import { ASK, conceptSet, cqKey, type CQ } from '../data/quizgen'
import { byId } from '../data/thesaurus'
import { setLink } from '../state'
import { cardPlot, linkText } from './concept'
import { Icon, Say, rise } from './kit'
import { Plot } from './plot'
import { LET, plainT } from './quiz'

/** the definition must not give the term away */
const hide = (q: CQ) => { const c = byId[q.id], l = lang() === 'ru' ? 'ru' : 'uz', stem = c.n[l].split(/[ (]/)[0].slice(0, lang() === 'ru' ? 5 : 6).toLowerCase(), x = plainT(c.d); const cut = (s: string) => stem.length < 3 ? s : s.split(/(\$[^$]*\$)/).map((p, i) => i % 2 ? p : p.replace(/[\p{L}‘’]+/gu, w => w.toLowerCase().startsWith(stem) ? '…' : w)).join(''); return { uz: cut(x.uz), ru: cut(x.ru) } }

export function ConceptQuiz({ ids, n = 4, seed, onEnd }: { ids: string[]; n?: number; seed: number; onEnd: (right: number, all: number) => void }) {
  const set = useMemo(() => conceptSet(ids, n, seed), [ids.join(), n, seed]), [i, go] = useState(0), [s, pick] = useState<number | null>(null), [res, add] = useState<boolean[]>([]), top = useRef<HTMLDivElement>(null); useEffect(() => { go(0); pick(null); add([]) }, [set])
  const q = set[i]; if (!q) return null; const c = byId[q.id], good = q.opts.findIndex(o => o.ok)
  const choose = (k: number) => { if (s !== null) return; pick(k); add([...res, !!q.opts[k].ok]); const key = cqKey(q); if (key) setLink(key, !!q.opts[k].ok) }
  const next = () => { if (i + 1 >= set.length) onEnd(res.filter(Boolean).length, set.length); else { go(i + 1); pick(null); rise(top.current) } }
  return <div class="drill" ref={top}><div class="row sp"><div class="dots" role="img" aria-label={`${i + 1} / ${set.length}`}>{set.map((_, j) => <i key={j} class={j < res.length ? res[j] ? 'ok' : 'no' : j === i ? 'now' : ''} />)}</div><span class="muted sm">{tt(`${i + 1}-savol, jami ${set.length}`, `Вопрос ${i + 1} из ${set.length}`)}</span></div>
    <h3 class="mt16">{q.k === 'link' ? tt(`«${c.n.uz}» qaysi tushuncha bilan bevosita bog‘langan?`, `С каким понятием напрямую связано «${c.n.ru}»?`) : t(ASK[q.k])}</h3>
    {q.k === 'def' ? <blockquote class="cq-d"><R x={hide(q)} /></blockquote> : null}{q.k === 'pic' && c.plot ? <div class="q-fig"><Plot {...cardPlot(c.plot, null, true)} /></div> : null}
    <div class="opts mt16 two">{q.opts.map((o, k) => <button type="button" key={k} class={'opt' + (s !== null ? o.ok ? ' ok' : s === k ? ' no' : '' : '')} disabled={s !== null} onClick={() => choose(k)}><span class="opt-l">{s !== null && o.ok ? <Icon n="check" s={18} /> : s === k ? <Icon n="x" s={18} /> : LET[k]}</span><span>{t(byId[o.id].n)}</span></button>)}</div>
    <div class="mt16" aria-live="polite">{s !== null ? <Say small pose={s === good ? 'iks_joy' : 'iks_think'} tone={s === good ? 'ok' : 'no'}>{q.link ? linkText(q.link) + '.' : <><b>{t(c.n)}.</b> <R x={plainT(c.d)} /></>}</Say> : null}</div>
    {s !== null ? <button class="btn mt16" onClick={next}>{i + 1 >= set.length ? tt('Yakunlash', 'Завершить') : tt('Keyingi savol', 'Следующий вопрос')}<Icon n="right" /></button> : null}</div>
}
