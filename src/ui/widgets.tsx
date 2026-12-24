import { useState } from 'preact/hooks'
import { tt, T_ } from '../i18n'
import { nf } from '../math/fn'
import { COL, Plot } from './plot'
import { Slider } from './kit'

const V = [2, 5, 12]
/** One stop for three villages: the learner moves it, the sum of the distances leaves a trace on the graph. */
export function Bekat() {
  const [x, setX] = useState(9), [seen, add] = useState<number[]>([9]), S = (q: number) => V.reduce((a, v) => a + Math.abs(q - v), 0), X = (q: number) => 20 + q * 32
  const mv = (q: number) => { setX(q); add(s => s.includes(q) ? s : [...s, q]) }
  return <div class="wid"><svg viewBox="0 0 490 150" role="img" aria-label={tt('Yo‘l, uchta qishloq va bekat', 'Дорога, три кишлака и остановка')}><rect x="6" y="66" width="478" height="20" rx="10" fill="#d9c08e" /><path d="M20 76H474" stroke="#fff" stroke-width="2.500" stroke-dasharray="9 9" />{Array.from({ length: 15 }, (_, i) => i % 2 ? null : <text key={i} x={X(i)} y="106" text-anchor="middle" class="w-n">{i}</text>)}
      {V.map((v, i) => <g key={v}><path d={`M${X(v) - 13} 60V44l13-12 13 12v16z`} fill="#1a3a9c" /><path d={`M${X(v)} ${118 + i * 12}H${X(x)}`} stroke={['#1f49b6', '#00949c', '#c57d00'][i]} stroke-width="5" stroke-linecap="round" /></g>)}
      <g transform={`translate(${X(x)} 0)`}><path d="M0 14V66" stroke="#cb2840" stroke-width="4" /><rect x="-16" y="4" width="32" height="22" rx="5" fill="#cb2840" /><path d="M-8 15h16" stroke="#fff" stroke-width="3" stroke-linecap="round" /></g></svg>
    <Slider k="m" c="#cb2840" v={x} min={0} max={14} step={.5} set={mv} label={tt('Bekat', 'Остановка')} unit={tt('km', 'км')} />
    <div class="lg">{V.map((v, i) => <span key={v}><i style={`--c:${['#1f49b6', '#00949c', '#c57d00'][i]}`} />{nf(Math.abs(x - v), 1)} {tt('km', 'км')}</span>)}</div>
    <Plot x={[0, 14.8]} y={[0, 28]} ratio={.44} maxH={230} step={[2, 4]} lx={T_('bekat, km', 'остановка, км')} ly={T_('yig‘indi, km', 'сумма, км')} curves={[]} pts={[...seen.filter(q => q !== x).map(q => ({ x: q, y: S(q), c: '#9fb0da', r: 4 })), { x, y: S(x), c: COL.anor, r: 7 }]} label={tt('Masofalar yig‘indisi', 'Сумма расстояний')} /></div>
}
/** Forty metres of net by the canal: the area leaves a trace on the graph. */
export function Poliz() {
  const [x, setX] = useState(3), [seen, add] = useState<number[]>([3]), S = (q: number) => q * (40 - 2 * q), w = 40 - 2 * x, u = 9.6
  const mv = (q: number) => { setX(q); add(s => s.includes(q) ? s : [...s, q]) }
  return <div class="wid"><svg viewBox="0 0 440 252" role="img" aria-label={tt(`Poliz: tomonlari ${nf(x)} va ${nf(w)} metr`, `Бахча: стороны ${nf(x)} и ${nf(w)} метров`)}><rect width="440" height="34" fill="#12a0a6" /><path d="M0 12q18-8 36 0t36 0 36 0 36 0 36 0 36 0 36 0 36 0 36 0 36 0 36 0 36 0 36 0" fill="none" stroke="#fff" stroke-width="2.500" opacity=".7" /><rect y="34" width="440" height="218" fill="#f6e3b4" />
      <g transform={`translate(${220 - w * u / 2} 34)`}><rect width={w * u} height={x * u} fill="#8cc47a" />{Array.from({ length: Math.floor(w / 4) }, (_, i) => Array.from({ length: Math.floor(x / 3) }, (_, j) => <ellipse key={i + '.' + j} cx={(i + .5) * w * u / Math.floor(w / 4)} cy={(j + .5) * x * u / Math.floor(x / 3)} rx="9" ry="7.500" fill="#2f7d4a" />))}<path d={`M0 0V${x * u}H${w * u}V0`} fill="none" stroke="#7a4a1e" stroke-width="5" stroke-dasharray="8 4" /><text x={w * u / 2} y={x * u + 20} text-anchor="middle" class="w-t">{nf(w)} {tt('m', 'м')}</text><text x={w * u + 10} y={x * u / 2 + 6} class="w-t">{nf(x)} {tt('m', 'м')}</text></g></svg>
    <Slider k="k" v={x} min={1} max={19} step={1} set={mv} label="x" unit={tt('m', 'м')} />
    <Plot x={[0, 21.5]} y={[0, 235]} ratio={.44} maxH={230} step={[2, 50]} lx={T_('x, m', 'x, м')} ly={T_('yuza, m²', 'площадь, м²')} curves={[]} pts={[...seen.filter(q => q !== x).map(q => ({ x: q, y: S(q), c: '#9fb0da', r: 4 })), { x, y: S(x), c: COL.anor, r: 7 }]} label={tt('Yuza', 'Площадь')} /></div>
}
