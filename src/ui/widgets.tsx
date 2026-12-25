import { useState } from 'preact/hooks'
import { tt, T_ } from '../i18n'
import { nf } from '../math/fn'
import { COL, Plot } from './plot'
import { Slider } from './kit'

const V = [2, 5, 12]
/** One stop for three blocks of houses: the learner moves it, the sum of the distances leaves a trace on the graph. */
const HOUSE = ['#2353f0', '#00a3ab', '#cc8300'], win = (x: number, y: number, w: number, h: number) => { const q: preact.JSX.Element[] = []; for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) q.push(<rect key={i + '.' + j} x={x + i * 6} y={y + j * 7} width="3.600" height="4.200" rx=".8" fill="#fff" opacity=".85" />); return q }
export function Bekat() {
  const [x, setX] = useState(9), [seen, add] = useState<number[]>([9]), S = (q: number) => V.reduce((a, v) => a + Math.abs(q - v), 0), X = (q: number) => 20 + q * 32
  const mv = (q: number) => { setX(q); add(s => s.includes(q) ? s : [...s, q]) }
  return <div class="wid"><svg viewBox="0 0 490 172" role="img" aria-label={tt('Yo‘l, uchta mahalla va bekat', 'Дорога, три квартала и остановка')}><rect x="4" y="84" width="482" height="24" rx="12" fill="#2b3a72" /><path d="M20 96H474" stroke="#fff" stroke-width="2" stroke-dasharray="10 10" opacity=".7" />{Array.from({ length: 15 }, (_, i) => i % 2 ? null : <text key={i} x={X(i)} y="128" text-anchor="middle" class="w-n">{i}</text>)}
      {V.map((v, i) => <g key={v}><rect x={X(v) - 22} y="42" width="20" height="38" rx="3" fill={HOUSE[i]} opacity=".72" /><rect x={X(v) - 1} y="26" width="22" height="54" rx="3" fill={HOUSE[i]} />{win(X(v) - 18, 48, 2, 4)}{win(X(v) + 4, 32, 3, 6)}<path d={`M${X(v)} ${140 + i * 12}H${X(x)}`} stroke={HOUSE[i]} stroke-width="5" stroke-linecap="round" /></g>)}
      <g transform={`translate(${X(x)} 0)`}><path d="M0 14V84" stroke="#e4304f" stroke-width="4" /><rect x="-17" y="0" width="34" height="24" rx="7" fill="#e4304f" /><path d="M-9 8.500h18v7h-18zM-6 18.500h.1M6 18.500h.1" fill="none" stroke="#fff" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round" /></g></svg>
    <Slider k="m" c="#e4304f" v={x} min={0} max={14} step={.5} set={mv} label={tt('Bekat', 'Остановка')} unit={tt('km', 'км')} />
    <div class="lg">{V.map((v, i) => <span key={v}><i style={`--c:${HOUSE[i]}`} />{nf(Math.abs(x - v), 1)} {tt('km', 'км')}</span>)}</div>
    <Plot x={[0, 14.8]} y={[0, 28]} ratio={.44} maxH={230} step={[2, 4]} lx={T_('bekat, km', 'остановка, км')} ly={T_('yig‘indi, km', 'сумма, км')} curves={[]} pts={[...seen.filter(q => q !== x).map(q => ({ x: q, y: S(q), c: '#9fb0da', r: 4 })), { x, y: S(x), c: COL.anor, r: 7 }]} label={tt('Masofalar yig‘indisi', 'Сумма расстояний')} /></div>
}
/** Forty metres of fence by the canal: the area leaves a trace on the graph. */
export function Skeyt() {
  const [x, setX] = useState(3), [seen, add] = useState<number[]>([3]), S = (q: number) => q * (40 - 2 * q), w = 40 - 2 * x, u = 9.6, W = w * u, H = x * u
  const mv = (q: number) => { setX(q); add(s => s.includes(q) ? s : [...s, q]) }
  return <div class="wid"><svg viewBox="0 0 440 252" role="img" aria-label={tt(`Maydoncha: tomonlari ${nf(x)} va ${nf(w)} metr`, `Площадка: стороны ${nf(x)} и ${nf(w)} метров`)}><rect width="440" height="252" rx="16" fill="#cfeedd" /><path d="M0 16A16 16 0 0 1 16 0H424A16 16 0 0 1 440 16V34H0Z" fill="#14b8c4" /><path d="M0 14q18-7 36 0t36 0 36 0 36 0 36 0 36 0 36 0 36 0 36 0 36 0 36 0 36 0 36 0" fill="none" stroke="#fff" stroke-width="2.500" opacity=".7" />
      <g transform={`translate(${220 - W / 2} 34)`}><rect width={W} height={H} fill="#5b6892" /><g fill="none" stroke="#c5f04a" stroke-width="3" stroke-linecap="round" opacity={Math.min(1, Math.min(W, H) / 42)}><ellipse cx={W * .28} cy={H * .5} rx={Math.min(W * .19, 54)} ry={H * .3} /><path d={`M${W * .56} ${H * .24}V${H * .76}M${W * .66} ${H * .24}V${H * .76}M${W * .76} ${H * .3}q${W * .07} ${H * .2} 0 ${H * .4}`} /></g><path d={`M0 0V${H}H${W}V0`} fill="none" stroke="#0f1b46" stroke-width="5" /><path d={`M0 0V${H}H${W}V0`} fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="1.500 8" /><text x={W / 2} y={H + 21} text-anchor="middle" class="w-t">{nf(w)} {tt('m', 'м')}</text><text x={W + 10} y={H / 2 + 6} class="w-t">{nf(x)} {tt('m', 'м')}</text></g></svg>
    <Slider k="k" v={x} min={1} max={19} step={1} set={mv} label="x" unit={tt('m', 'м')} />
    <Plot x={[0, 21.5]} y={[0, 235]} ratio={.44} maxH={230} step={[2, 50]} lx={T_('x, m', 'x, м')} ly={T_('yuza, m²', 'площадь, м²')} curves={[]} pts={[...seen.filter(q => q !== x).map(q => ({ x: q, y: S(q), c: '#9fb0da', r: 4 })), { x, y: S(x), c: COL.anor, r: 7 }]} label={tt('Yuza', 'Площадь')} /></div>
}
