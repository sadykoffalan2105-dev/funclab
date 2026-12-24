import { useState } from 'preact/hooks'
import { T_, t, tt } from '../i18n'
import { limits, MODELS, start, type WF, type XY } from '../math/fit'
import { pl } from '../data/items'
import { Area, work } from './notebook'
import { Fx } from './formula'
import { Icon, Say, Seg, Slider } from './kit'
import { COL, Plot } from './plot'

/** Story for a graph: every piece of the line must happen in the story. */
const LINES: [number, number][][] = [[[0, 0], [3, 6], [6, 6], [8, 2], [12, 2]], [[0, 5], [2, 5], [5, 8], [7, 0], [11, 0]], [[0, 0], [4, 2], [6, 8], [9, 8], [12, 0]], [[0, 8], [3, 3], [5, 3], [9, 7], [12, 7]]]
const WHAT = [T_('uydan masofa, km', 'расстояние от дома, км'), T_('hovuzdagi suv, m³', 'вода в бассейне, м³'), T_('zaryad, ×10%', 'заряд, ×10%'), T_('harorat, ×10 °C', 'температура, ×10 °C')], CC = [COL.main, COL.anor, COL.turq, COL.saf]
export function Story() {
  const w = work.use().story, L = LINES[w.g], set = (c: Partial<typeof w>) => work.set(x => ({ ...x, story: { ...x.story, ...c } })), n = L.length - 1, done = L.slice(1).filter((_, i) => (w.s[i] ?? '').trim().length > 5).length
  return <div class="cr"><div class="cr-l"><div class="row sp noprint"><Seg v={w.g} set={g => set({ g, s: [] })} items={LINES.map((_, i) => [i, String(i + 1)])} label={tt('Grafik raqami', 'Номер графика')} /><button class="btn sm line" onClick={() => print()}><Icon n="print" />{tt('Chop etish', 'Печать')}</button></div>
    <div class="mt16"><Plot x={[0, 13]} y={[0, 9.2]} ratio={.66} maxH={420} step={[1, 1]} lx={tt('vaqt, soat', 'время, ч')} ly={t(WHAT[w.y])} curves={L.slice(1).map((q, i) => ({ f: pl([L[i], q]), from: L[i][0], to: q[0], c: CC[i], w: 5 }))} pts={L.slice(1).map((q, i) => ({ x: (q[0] + L[i][0]) / 2, y: (q[1] + L[i][1]) / 2, c: CC[i], r: 1, label: String(i + 1) }))} label={tt('Siniq chiziq grafigi', 'График из отрезков')} /></div>
    <p class="mt16 noprint"><b>{tt('Vertikal o‘qda nima?', 'Что на вертикальной оси?')}</b></p><div class="chips mt8 noprint">{WHAT.map((x, i) => <button type="button" key={i} class={'chip' + (w.y === i ? ' on' : '')} aria-pressed={w.y === i} onClick={() => set({ y: i })}>{t(x)}</button>)}</div></div>
    <div class="col g24">{L.slice(1).map((q, i) => <Area key={w.g + '-' + i} v={w.s[i] ?? ''} rows={2} set={v => set({ s: Array.from({ length: n }, (_, j) => j === i ? v : w.s[j] ?? '') })} label={<><i class="cr-n" style={`background:${CC[i]}`}>{i + 1}</i>{tt(`${L[i][0]}-soatdan ${q[0]}-soatgacha nima bo‘ldi?`, `Что произошло с ${L[i][0]}-го по ${q[0]}-й час?`)}</>} />)}
      {done === n ? <Say pose="iks_joy" tone="ok"><p>{tt('Hikoya tayyor. Uni sinfdoshingizga o‘qib bering, u grafikni ko‘rmasdan chizsin. Chizmalar bir xil chiqsa, hikoyangiz aniq.', 'История готова. Прочитайте её однокласснику, пусть он начертит график, не видя вашего. Если чертежи совпадут, история точная.')}</p></Say> : <Say small>{tt('Grafik yo‘lning rasmi emas. Pastga tushgan chiziq «pastga yurdi» degani emas, balandlik nimani bildirishiga qarang.', 'График — это не рисунок пути. Линия вниз не значит «пошёл вниз»: смотрите, что отложено по вертикали.')}</Say>}</div></div>
}

/** The learner's own problem: situation, model, two questions with answers. */
const D: XY[] = [[0, 0], [10, 100]]
export function Own() {
  const w = work.use().own, set = (c: Partial<typeof w>) => work.set(x => ({ ...x, own: { ...x.own, ...c } })), M = MODELS[w.m], L = limits(w.m, D), [ans, show] = useState(true), X: [number, number] = [0, 11], v = Array.from({ length: 45 }, (_, i) => M.f(.25 + i * .24, w.p)).filter(isFinite), hi = Math.min(400, Math.max(10, ...v)), lo = Math.max(-200, Math.min(0, ...v))
  const one = (k: 'q' | 'a', i: number, s: string) => set({ [k]: w[k].map((x, j) => j === i ? s : x) } as Partial<typeof w>), left = [w.n.trim().length > 2, w.s.trim().length > 30, w.q.every(x => x.trim().length > 8), w.a.every(x => x.trim().length > 0)], names = [tt('nom', 'название'), tt('vaziyat', 'ситуация'), tt('ikki savol', 'два вопроса'), tt('javoblar', 'ответы')], rest = names.filter((_, i) => !left[i])
  return <div class="cr"><div class="cr-l"><div class="nb-m noprint" role="group" aria-label={tt('Funksiya', 'Функция')}>{(['prop', 'lin', 'inv', 'sqrt', 'quadv'] as WF[]).map(m => <button type="button" key={m} class={'fam' + (w.m === m ? ' on' : '')} aria-pressed={w.m === m} onClick={() => set({ m, p: start(m, D) })}><Fx f={MODELS[m].gen} /></button>)}</div>
    <div class="mt16"><Plot x={X} y={[lo - (lo < 0 ? 5 : 0), hi * 1.12]} ratio={.62} maxH={380} hover curves={[{ f: x => M.f(x, w.p), from: 0 }]} label={tt('Masala grafigi', 'График задачи')} /></div><p class="nb-fx mt16"><Fx f={M.tex(w.p)} big /></p><div class="noprint">{M.ks.map(k => <Slider key={w.m + k} k={k} v={w.p[k] ?? 0} {...L[k]} set={x => set({ p: { ...w.p, [k]: x } })} />)}</div></div>
    <div class="col g24"><label class="fld nb-f"><span>{tt('Masalaning nomi', 'Название задачи')}</span><input class="inp" value={w.n} onInput={e => set({ n: (e.target as HTMLInputElement).value })} /><p class="pr">{w.n}</p></label><Area v={w.s} set={s => set({ s })} rows={4} label={tt('Vaziyat: bu formula hayotda nimani tasvirlaydi?', 'Ситуация: что в жизни описывает эта формула?')} ph={tt('$x$ va $y$ nima, qaysi birlikda, kimga va nega kerak', 'Что такое $x$ и $y$, в каких единицах, кому и зачем это нужно').replace(/\$/g, '')} />
      {[0, 1].map(i => <div key={i} class="col g8"><Area v={w.q[i]} set={s => one('q', i, s)} rows={2} label={tt(`${i + 1}-savol`, `Вопрос ${i + 1}`)} ph={i ? tt('Fikrlashni talab qiladigan savol: nega, qachon, qaysi biri foydali', 'Вопрос на рассуждение: почему, когда, что выгоднее') : tt('Hisoblanadigan savol', 'Вопрос на вычисление')} /><div class={ans ? '' : 'noprint'}><Area v={w.a[i]} set={s => one('a', i, s)} rows={1} label={tt('Javobi', 'Ответ')} /></div></div>)}
      {rest.length ? <Say small>{tt(`Yana yozing: ${rest.join(', ')}.`, `Осталось написать: ${rest.join(', ')}.`)}</Say> : <Say pose="iks_joy" tone="ok">{tt('Masala tayyor. Javoblarsiz chop eting va sinfdoshingiz bilan almashing.', 'Задача готова. Распечатайте её без ответов и обменяйтесь с одноклассником.')}</Say>}
      <div class="row noprint"><button class="btn" onClick={() => print()}><Icon n="print" />{tt('Chop etish', 'Печать')}</button><label class="check"><input type="checkbox" checked={ans} onChange={() => show(!ans)} />{tt('javoblari bilan', 'с ответами')}</label></div></div></div>
}
