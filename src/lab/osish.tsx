import { useEffect, useState } from 'preact/hooks'
import { R, tt, T_ } from '../i18n'
import { nf } from '../math/fn'
import { Fx } from '../ui/formula'
import { Icon, Say, Seg } from '../ui/kit'
import type { FourApi } from '../three/four'
import { Ask, use3, useDone, type ToolP } from './common'

interface W { id: string; tex: string; f: (x: number) => number; n: [string, string]; say: (k: number) => [string, string] }
const WS: W[] = [
  { id: 'l', tex: 'y = 2x', f: x => 2 * x, n: ['Ikki LED-lenta', 'Две LED-ленты'], say: k => [`Lentalar ${k} marta uzaydi: ${k} marta ko‘p.`, `Ленты стали в ${k} раза длиннее: ровно в ${k} раза больше.`] },
  { id: 's', tex: 'y = x^2', f: x => x * x, n: ['Nurli raqs maydonchasi', 'Светящийся танцпол'], say: k => [`Bo‘yi ham, eni ham ${k} marta ortdi: $${k} \\cdot ${k} = ${k * k}$.`, `И длина, и ширина выросли в ${k} раза: $${k} \\cdot ${k} = ${k * k}$.`] },
  { id: 'c', tex: 'y = x^3', f: x => x ** 3, n: ['Kubiklardan yig‘ilgan kub', 'Куб из кубиков'], say: k => [`Uch tomonga ${k} martadan: $${k} \\cdot ${k} \\cdot ${k} = ${k ** 3}$.`, `По трём направлениям в ${k} раза: $${k} \\cdot ${k} \\cdot ${k} = ${k ** 3}$.`] },
  { id: 'i', tex: 'y = \\frac{12}{x}', f: x => 12 / x, n: ['12 bo‘lak pitsa x do‘stga', '12 кусков пиццы на x друзей'], say: k => [`Do‘stlar ${k} marta ko‘p, har biriga ${k} marta kam bo‘lak tegadi.`, `Друзей в ${k} раза больше, каждому достаётся в ${k} раза меньше кусков.`] }
]
/** small pictures: the old size is dark, what was added is light */
function Pic({ id, x, k, full }: { id: string; x: number; k: number; full: number }) {
  const X = x * k, u = 132 / full
  if (id === 'l') return <svg viewBox="0 0 150 150" aria-hidden="true">{[48, 88].map(y => <g key={y}><rect class="a2" x="8" y={y} width={X * u} height="20" rx="4" /><rect class="a1" x="8" y={y} width={x * u} height="20" rx="4" /></g>)}</svg>
  if (id === 's') { const q: preact.JSX.Element[] = []; for (let i = 0; i < X; i++) for (let j = 0; j < X; j++) q.push(<rect key={i + '.' + j} class={i < x && j < x ? 'a1' : 'a2'} x={8 + i * u + .7} y={142 - (j + 1) * u + .7} width={u - 1.4} height={u - 1.4} rx="2.500" />); return <svg viewBox="0 0 150 150" aria-hidden="true">{q}</svg> }
  if (id === 'c') { const s = 70 / full, cx = 75, by = 146, q: preact.JSX.Element[] = [], P = (a: number, b: number, c: number) => `${(cx + (a - b) * s * .87).toFixed(1)},${(by - (a + b) * s * .5 - c * s).toFixed(1)}`
    const face = (p: string, c: string, key: string) => q.push(<polygon key={key} points={p} class={c} />)
    for (let i = 0; i < X; i++) for (let j = 0; j < X; j++) { const old = (a: number, b: number) => a < x && b < x ? 'a1' : 'a2'
      face([P(i, 0, j), P(i + 1, 0, j), P(i + 1, 0, j + 1), P(i, 0, j + 1)].join(' '), old(i, j) + ' r', `r${i}.${j}`); face([P(0, i, j), P(0, i + 1, j), P(0, i + 1, j + 1), P(0, i, j + 1)].join(' '), old(i, j) + ' l', `l${i}.${j}`); face([P(i, j, X), P(i + 1, j, X), P(i + 1, j + 1, X), P(i, j + 1, X)].join(' '), 'a2 t', `t${i}.${j}`) }
    return <svg viewBox="0 0 150 150" aria-hidden="true">{q}</svg> }
  const per = 12 / X, q: preact.JSX.Element[] = []; for (let i = 0; i < 12; i++) { const mine = i < per; q.push(<circle key={i} class={mine ? 'a1' : 'a3'} cx={24 + (i % 4) * 34} cy={36 + Math.floor(i / 4) * 38} r="14" />) } return <svg viewBox="0 0 150 150" aria-hidden="true">{q}</svg>
}

/** Doubling x: only one of four quantities doubles with it. */
export default function Osish({ done }: ToolP) {
  const [x, setX] = useState(1), [k, setK] = useState(2), [on, set] = useState(false), [a, ans] = useState<Record<string, string>>({}), [s, pick] = useState<number | null>(null)
  const [box, api, seen] = use3<FourApi>(async b => (await import('../three/four')).mountFour(b)); useEffect(() => { api.current?.set(x, k, on) }, [x, k, on, seen])
  const opts = [`1/${k}`, String(k), String(k * k), String(k ** 3)], right = (w: W) => { const r = w.f(x * k) / w.f(x); return r < 1 ? `1/${k}` : String(Math.round(r)) }, okN = WS.filter(w => a[w.id] === right(w)).length, all = okN === WS.length; useDone(all && s === 0, done)
  const reset = (f: () => void) => { f(); set(false); ans({}); pick(null) }, name = (o: string) => o[1] === '/' ? tt(`${k} marta kam`, `в ${k} раза меньше`) : tt(`${o} marta ko‘p`, `в ${o} ${+o < 5 ? 'раза' : 'раз'} больше`)
  return <div class="tool"><div class="row sp"><div class="row g20"><div class="row"><span><Fx f="x" /> {tt('boshida', 'вначале')}</span><Seg v={x} set={v => reset(() => { setX(v); if (v * k > 6) setK(2) })} label="x" items={[[1, '1'], [2, '2'], [3, '3']]} /></div><div class="row"><span>{tt('Necha marta orttiramiz?', 'Во сколько раз увеличим?')}</span><Seg v={k} set={v => reset(() => { setK(v); if (v * x > 6) setX(1) })} label="k" items={[[2, '2'], [3, '3']]} /></div></div>
      <button class="btn saf" onClick={() => set(!on)}>{on ? tt(`Qaytarish: x = ${x}`, `Вернуть: x = ${x}`) : tt(`x ni ${x} dan ${x * k} ga oshirish`, `Увеличить x с ${x} до ${x * k}`)}</button></div>
    <p class="mt16">{tt('Har bir miqdor necha marta o‘zgaradi? Avval javob bering, keyin tugmani bosib tekshiring.', 'Во сколько раз изменится каждая величина? Сначала ответьте, потом нажмите кнопку и проверьте.')}</p>
    <div class="q3-w mt16"><div class="q3-gl" ref={box} aria-hidden="true" /><div class="grow4">{WS.map(w => { const r = right(w), v = a[w.id], ok = v === r; return <article key={w.id} class={'gr gr-' + w.id + (v ? ok ? ' ok' : ' no' : '')}><h3>{tt(...w.n)}</h3><div class={'sc3' + (seen ? ' on' : '')}><Pic id={w.id} x={x} k={on ? k : 1} full={x * k} /><div class="sc3-c" /></div><p class="gr-v"><Fx f={w.tex} /><b>{nf(w.f(on ? x * k : x))}</b></p>
      <div class="chips" role="group" aria-label={tt('Necha marta', 'Во сколько раз')}>{opts.map(o => <button type="button" key={o} class={'chip' + (v === o ? ok ? ' ok' : ' no' : '')} disabled={ok} onClick={() => ans(v => ({ ...v, [w.id]: o }))} aria-label={name(o)}>{o[1] === '/' ? <Fx f={`\\cdot \\frac{1}{${k}}`} /> : `× ${o}`}</button>)}</div>{v ? <p class="sm" aria-live="polite">{ok ? <R x={T_(...w.say(k))} /> : tt('Rasmni oshirib ko‘ring va bo‘laklarni sanang.', 'Увеличьте рисунок и посчитайте части.')}</p> : null}</article> })}</div></div>
    {all ? <Ask q={<R x={T_('$x$ necha marta ortsa, $y$ ham shuncha marta ortadi. Bu qaysi funksiyaga xos?', 'Во сколько раз растёт $x$, во столько же раз растёт $y$. Какой функции это свойственно?')} />} sel={s} set={pick} opts={[[<Fx key="1" f="y = 2x" />, true], [<Fx key="2" f="y = x^2" />, false], [tt('Barcha o‘suvchi funksiyalarga', 'Всем возрастающим функциям'), false], [<Fx key="4" f="y = \\frac{12}{x}" />, false]]} /> : null}
    {s === 0 ? <Say small pose="iks_joy" tone="ok">{tt('Faqat to‘g‘ri proporsionallik shunday. «Ikki marta ko‘p» degani har doim ham «ikki marta ortadi» degani emas.', 'Так ведёт себя только прямая пропорциональность. «Растёт» ещё не значит «растёт во столько же раз».')} <button class="btn sm line" onClick={() => reset(() => { setX(x === 1 ? 2 : 1); setK(x === 1 ? 3 : 2) })}><Icon n="redo" s={18} />{tt('Boshqa sonlar', 'Другие числа')}</button></Say> : null}</div>
}
