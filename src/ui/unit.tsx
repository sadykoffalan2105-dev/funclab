import { useEffect, useState } from 'preact/hooks'
import { R, t, tt } from '../i18n'
import { PROC, unitById, type PQ, type Unit } from '../data/pisa'
import { toNum } from '../math/fn'
import { me } from '../state'
import { Icon, Say } from './kit'
import { Plot } from './plot'
import { LET, Tbl } from './quiz'
import { Bekat, Skeyt } from './widgets'

/** 2 points for a right answer at once, 1 for a partly right one or for the second attempt */
function Task({ q, n, got, give }: { q: PQ; n: number; got: number | null; give: (p: number) => void }) {
  const [v, set] = useState(''), [s, pick] = useState<number | null>(null), [tries, add] = useState(0), [msg, setMsg] = useState<string | null>(null), [end, fin] = useState<number | null>(null), [hint, setHint] = useState(false), [rub, setRub] = useState<boolean[]>([])
  const close = (p: number) => { fin(p); setMsg(null); give(p) }
  const wrong = (x: string, p = 0) => { if (tries >= 1) close(p); else { add(tries + 1); setMsg(x); if (p) give(p) } }
  const check = () => {
    if (q.k === 'num') { const a = toNum(v); if (a === null) { setMsg(tt('Son yozing, masalan 3,5.', 'Введите число, например 3,5.')); return }
      if (Math.abs(a - q.ans!) <= (q.tol ?? 1e-6)) { close(tries ? 1 : 2); return } const h = q.half?.find(h => Math.abs(a - h.v) <= (h.tol ?? 1e-6)); wrong(h ? t(h.say) : q.hint ? t(q.hint) : tt('Hisobni yana bir tekshiring.', 'Проверьте вычисления ещё раз.'), h ? 1 : 0) }
    if (q.k === 'one' && s !== null) { const o = q.opts![s]; if (o.ok) { close(tries ? 1 : 2); return } wrong(o.say ? t(o.say) : tt('Shartni yana bir o‘qing.', 'Прочитайте условие ещё раз.')) }
  }
  const pts = (p: number) => tt(`${p} ball`, p === 1 ? '1 балл' : p ? `${p} балла` : '0 баллов'), ready = q.k === 'num' ? !!v.trim() : s !== null
  return <li class={'pq' + (end !== null ? ' end' : '')}><div class="pq-h"><span class="pq-n">{n}</span><span class="tag">{t(PROC[q.proc])}</span>{got !== null ? <span class={'tag ' + (got === 2 ? 'ok' : got ? 'saf' : 'anor')}>{pts(got)}</span> : null}</div>
    <p class="qq"><R x={q.q} /></p>
    {q.k === 'num' ? <form class="row mt16" onSubmit={e => { e.preventDefault(); if (end === null) check() }}><input class="inp num" style="width:150px" inputMode="decimal" value={v} disabled={end !== null} aria-label={tt('Javob', 'Ответ')} onInput={e => set((e.target as HTMLInputElement).value)} />{q.unit ? <span>{t(q.unit)}</span> : null}</form> : null}
    {q.k === 'one' ? <div class="opts mt16">{q.opts!.map((o, i) => <button type="button" key={i} disabled={end !== null} aria-pressed={s === i} class={'opt' + (end !== null ? o.ok ? ' ok' : s === i ? ' no' : '' : s === i ? msg ? ' no' : ' sel' : '')} onClick={() => { pick(i); setMsg(null) }}><span class="opt-l">{LET[i]}</span><span><R x={o.x} /></span></button>)}</div> : null}
    {q.k === 'open' ? <div class="mt16 col g8"><textarea class="inp" rows={3} value={v} aria-label={tt('Javobingiz', 'Ваш ответ')} placeholder={tt('Fikringizni 2–3 gapda yozing', 'Напишите 2–3 предложения')} onInput={e => set((e.target as HTMLTextAreaElement).value)} />
      {end === null ? <button class="btn sm" style="align-self:flex-start" disabled={v.trim().length < 12} onClick={() => { fin(0); setRub(q.rub!.map(() => false)); give(0) }}>{tt('Namuna bilan solishtirish', 'Сравнить с образцом')}</button> : <div class="card flat"><b>{tt('Javobingizda bormi? O‘zingiz belgilang.', 'Есть ли это в вашем ответе? Отметьте сами.')}</b>{q.rub!.map((r, i) => <label class="check" key={i}><input type="checkbox" checked={!!rub[i]} onChange={() => { const c = rub.map((x, j) => j === i ? !x : x); setRub(c); give(Math.floor(2 * c.filter(Boolean).length / c.length + 1e-6)) }} /><span><R x={r} /></span></label>)}</div>}</div> : null}
    <div class="mt16" aria-live="polite">{msg ? <Say small pose="iks_think" tone="no"><R x={msg} /></Say> : hint && end === null && q.hint ? <Say small><R x={q.hint} /></Say> : end !== null ? <Say small pose={end ? 'iks_joy' : 'iks_hello'} tone={end ? 'ok' : undefined}><R x={q.why} /></Say> : null}</div>
    {q.k !== 'open' && end === null ? <div class="row mt16"><button class="btn sm" disabled={!ready || (q.k === 'one' && !!msg)} onClick={check}>{tries ? tt('Yana tekshirish', 'Проверить ещё раз') : tt('Tekshirish', 'Проверить')}</button>{q.hint && !hint && !msg ? <button class="btn sm line" onClick={() => setHint(true)}>{tt('Maslahat', 'Подсказка')}</button> : null}</div> : null}</li>
}
export const unitPts = (u: Unit, v?: (number | null)[]) => ({ got: (v ?? []).reduce<number>((a, b) => a + (b ?? 0), 0), all: u.qs.length * 2, n: (v ?? []).filter(x => x !== null && x !== undefined).length })

/** Situation on the left, questions on the right. Half of the points closes the task. */
export function UnitView({ id, onDone }: { id: string; onDone?: () => void }) {
  const u = unitById[id], st = me.use(), v = st.unit[id], p = unitPts(u, v), [k, again] = useState(0), good = p.n === u.qs.length && p.got * 2 >= p.all
  useEffect(() => { if (good) onDone?.() }, [good])
  const give = (i: number) => (pt: number) => me.set(x => { const a = (x.unit[id] ?? u.qs.map(() => null)).slice(); a[i] = u.qs[i].k === 'open' ? pt : Math.max(a[i] ?? 0, pt); return { ...x, unit: { ...x.unit, [id]: a } } })
  return <div class="unit"><div class="unit-s"><div class="unit-st"><p class="unit-l"><R x={u.lead} /></p>{u.table ? <div class="mt16"><Tbl x={u.table} n={u.tn ? [t(u.tn[0]), t(u.tn[1])] : undefined} /></div> : null}{u.plot ? <div class="mt16"><Plot {...u.plot} /></div> : null}{u.live ? <div class="mt16">{u.live === 'bekat' ? <Bekat /> : <Skeyt />}</div> : null}{u.note ? <p class="note mt16"><R x={u.note} /></p> : null}</div></div>
    <div><ol class="pqs" key={k}>{u.qs.map((q, i) => <Task key={i} q={q} n={i + 1} got={v?.[i] ?? null} give={give(i)} />)}</ol>
      <div class="unit-e"><b>{tt(`${p.got} / ${p.all} ball`, `${p.got} из ${p.all} баллов`)}</b>{p.n ? <button class="btn sm line" onClick={() => { me.set(x => { const c = { ...x.unit }; delete c[id]; return { ...x, unit: c } }); again(k + 1); window.scrollTo({ top: 0, behavior: 'smooth' }) }}><Icon n="redo" s={18} />{tt('Qaytadan yechish', 'Решить заново')}</button> : <span class="muted sm">{tt('To‘g‘ri javob — 2 ball, ikkinchi urinishda — 1 ball.', 'За верный ответ — 2 балла, со второй попытки — 1 балл.')}</span>}</div></div></div>
}
