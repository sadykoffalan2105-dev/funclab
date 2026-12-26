import { useEffect, useState } from 'preact/hooks'
import { R, tt, T_ } from '../i18n'
import { nf } from '../math/fn'
import type { ReliefApi } from '../three/relief'
import { Fx } from '../ui/formula'
import { Icon, Say, Seg, Slider } from '../ui/kit'
import { COL, Plot, type Curve } from '../ui/plot'
import { places, RELIEFS, type Relief } from './reliefs'
import { Ask, Mission, use3, useDone, type ToolP } from './common'

const range = (c: Relief, d: number) => { const o: number[] = []; for (let p = -c.p; p <= c.p + 1e-9; p += d) if (!(c.no0 && Math.abs(p) < 1e-9)) o.push(Math.round(p * 100) / 100); return o }
const lines = (c: Relief, p: number, o: Partial<Curve>): Curve[] => c.dom.map(([a, b]) => ({ f: x => c.f(p, x), from: a || (c.id === 'inv' ? .02 : 0), to: b || -.02, ...o }))

/** without 3D: the lines of the relief in an oblique projection */
function Wire({ c, p, pin }: { c: Relief; p: number; pin: boolean }) {
  const at = (q: number, x: number, y: number) => { const d = (q / c.p + 1) / 2; return `${(214 + x * 40 + d * 92).toFixed(1)} ${(258 - y * 36 - d * 84).toFixed(1)}` }, xs = places(c, 60)
  const line = (q: number) => xs.map(L => { let s = '', on = false; for (const x of L) { const y = c.f(q, x); if (Math.abs(y) > 4) { on = false; continue } s += (on ? 'L' : 'M') + at(q, x, y); on = true } return s }).join('')
  const [x0, y0] = c.A, dot = (q: number, r: number) => { const [x, y] = at(q, x0, y0).split(' '); return <circle cx={x} cy={y} r={r} fill="#fff" stroke="#ffc02e" stroke-width="4" /> }
  return <svg viewBox="0 0 520 420" aria-hidden="true"><path d={`M${at(-c.p, -4, -4)}L${at(-c.p, 4, -4)}L${at(c.p, 4, -4)}L${at(c.p, -4, -4)}Z`} fill="#0c1846" stroke="#7fa2ff" stroke-width="2" />{range(c, c.th).map(q => <path key={q} d={line(q)} fill="none" stroke={q ? q > 0 ? '#ff8796' : '#5be4f5' : '#ffd25a'} stroke-width={q ? 2 : 4} opacity={q ? .8 : 1} stroke-linecap="round" />)}<path d={`M${at(p, -4, -4)}L${at(p, 4, -4)}L${at(p, 4, 4)}L${at(p, -4, 4)}Z`} fill="#0d1c6399" stroke="#fff" stroke-width="2" /><path d={line(p)} fill="none" stroke="#c5f04a" stroke-width="6" stroke-linecap="round" />{pin ? <><path d={`M${at(-c.p * 1.5, x0, y0)}L${at(c.p * 1.5, x0, y0)}`} stroke="#ffd25a" stroke-width="3" />{dot(c.ans, 8)}</> : null}{dot(-c.p * 1.5, 7)}<text x={+at(-c.p * 1.5, x0, y0).split(' ')[0] - 12} y={+at(-c.p * 1.5, x0, y0).split(' ')[1] - 12} text-anchor="end" font-size="19" font-weight="700" fill="#fff">A</text></svg>
}

/** A family of functions as one relief: the slider walks from line to line, a ray from the point A finds the coefficient. */
export default function Relyef({ done, par }: ToolP) {
  const [i, go] = useState(() => Math.max(0, RELIEFS.findIndex(x => x.id === par?.get('g')))), c = RELIEFS[i], [p, move] = useState(1), [pin, stick] = useState(false), [found, find] = useState(false), [sel, pick] = useState<number | null>(null), [flat, look] = useState(false), [won, win] = useState<string[]>([])
  const [x0, y0] = c.A, y = c.f(p, x0), here = Math.abs(p - c.ans) < 1e-9, hit = pin && here, right = sel !== null && c.opts[sel][1]; useDone(won.length >= 3, done)
  useEffect(() => { if (hit) find(true) }, [hit]); useEffect(() => { if (right && !won.includes(c.id)) win([...won, c.id]) }, [right])
  const [box, api, on] = use3<ReliefApi>(async b => (await import('../three/relief')).mountRelief(b, c, p))
  useEffect(() => { if (on) api.current?.relief(c, p) }, [i, on]); useEffect(() => { api.current?.set(p, `${c.k} = ${nf(p)}`) }, [p, i, on]); useEffect(() => { api.current?.ray(pin, hit) }, [pin, hit, i, on]); useEffect(() => { api.current?.light(right) }, [right, i, on]); useEffect(() => { api.current?.front(flat) }, [flat, on])
  const open = (n: number) => { go(n); move(1); stick(false); find(false); pick(null) }
  return <div class="tool"><div class="chips" role="group" aria-label={tt('Relyeflar', 'Рельефы')}>{RELIEFS.map((x, n) => <button type="button" key={x.id} class={'chip' + (n === i ? ' on' : '')} aria-pressed={n === i} onClick={() => open(n)}>{won.includes(x.id) ? <Icon n="check" s={16} /> : null}<Fx f={x.gen} /></button>)}</div>
    <div class="two-c wide-l"><div class="col"><div class={'sc3 lm-b' + (on ? ' on' : '')}><Wire c={c} p={p} pin={pin} /><div class="sc3-c" ref={box} /></div>
      <Slider k={c.k} v={p} min={-c.p} max={c.p} step={c.step} no0={c.no0} set={move} label={<Fx f={`\\t{${c.k}}{${c.k}}`} />} />
      <div class="row sp"><button type="button" class="btn saf" disabled={pin} onClick={() => stick(true)}>{tt('Nurni yoqish', 'Включить луч')}</button>{on ? <Seg v={flat ? 1 : 0} set={v => look(v === 1)} label={tt('Ko‘rinish', 'Вид')} items={[[0, tt('Hajmda', 'Объём')], [1, tt('Oldidan', 'Спереди')]]} /> : null}</div>
      <div aria-live="polite">{found ? <Say small pose="iks_joy" tone="ok"><R x={T_(`Grafik topildi: $${c.chk}$.`, `График найден: $${c.chk}$.`)} /></Say>
        : pin ? <Say small pose="iks_think" tone="no"><R x={T_(`$x = ${x0}$ da bu grafik ${nf(y)} balandlikda o‘tadi, $A$ nuqta esa ${nf(y0)} balandlikda. Skanerni nur relyefga tekkan joyga suring.`, `При $x = ${x0}$ этот график проходит на высоте ${nf(y)}, а точка $A$ — на высоте ${nf(y0)}. Подвиньте сканер туда, где луч встретил рельеф.`)} /></Say>
        : <p class="note"><R x={flat ? T_('Oldidan qaralganda relyef darslikdagi rasmga aylanadi: bitta tekislikda ko‘p grafik.', 'Спереди рельеф превращается в рисунок из учебника: много графиков на одной плоскости.') : T_(`Chiziq bo‘ylab $x$ o‘zgaradi, chiziqdan chiziqqa $${c.k}$ o‘zgaradi. Skaner oynasi — tanlangan grafikning koordinatalar tekisligi.`, `Вдоль линии меняется $x$, от линии к линии меняется $${c.k}$. Стекло сканера — координатная плоскость выбранного графика.`)} /></p>}</div></div>
      <div class="col"><Mission items={[[<R key="1" x={T_(`$A(${nf(x0)}; ${nf(y0)})$ nuqtadan o‘tadigan grafikni toping va nur bilan tekshiring`, `Найдите график, который проходит через точку $A(${nf(x0)}; ${nf(y0)})$, и проверьте лучом`)} />, found], [tt('Relyef haqidagi savolga javob bering', 'Ответьте на вопрос о рельефе'), right], [tt(`Uchta relyefni o‘rganing: ${Math.min(3, won.length)} / 3`, `Исследуйте три рельефа: ${Math.min(3, won.length)} из 3`), won.length >= 3]]} />
        <Plot x={[-4, 4]} y={[-4, 4]} ratio={1} step={[1, 1]} maxH={350} curves={[...range(c, c.th).flatMap(q => lines(c, q, { c: q ? q > 0 ? COL.anor : COL.turq : COL.saf, w: 1.5, op: .3 })), ...lines(c, p, { w: 4 })]} segs={pin && !here ? [{ a: [x0, y], b: [x0, y0], c: COL.anor, dash: '5 5', w: 2.5 }] : []} pts={[{ x: x0, y: y0, c: COL.anor, label: 'A' }]} label={tt('Tanlangan grafik va butun oila', 'Выбранный график и всё семейство')} />
        <p class="lm-f"><Fx f={c.tex(p)} /></p>
        {found ? <Ask q={<R x={c.q} />} sel={sel} set={pick} opts={c.opts.map(([x, ok], n) => [<R key={n} x={x} />, ok])} /> : null}
        {sel !== null ? <div aria-live="polite"><Say small pose={right ? 'iks_joy' : 'iks_think'} tone={right ? 'ok' : 'no'}><R x={c.opts[sel][2]} /></Say></div> : null}
        {right ? <button type="button" class="btn" onClick={() => open((i + 1) % RELIEFS.length)}>{tt('Keyingi relyef', 'Следующий рельеф')}<Icon n="right" /></button> : null}</div></div></div>
}
