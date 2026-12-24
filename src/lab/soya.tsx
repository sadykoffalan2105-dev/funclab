import { useState } from 'preact/hooks'
import { R, tt, T_ } from '../i18n'
import { nf } from '../math/fn'
import { Fx } from '../ui/formula'
import { Icon, Say } from '../ui/kit'
import { COL, Plot } from '../ui/plot'
import { Mission, useDone, type ToolP } from './common'

interface G { f: (x: number) => number; D: [number, number]; E: [number, number] }
const GS: G[] = [
  { f: x => x < 0 ? x + 3 : 3 - .8 * x, D: [-4, 5], E: [-1, 3] }, { f: x => Math.sqrt(Math.max(0, 9 - (x - 1) ** 2)) - 1, D: [-2, 4], E: [-1, 2] }, { f: x => (x - 1) ** 2 - 3, D: [-1, 4], E: [-3, 6] },
  { f: x => 2 * Math.sqrt(Math.max(0, x + 3)) - 2, D: [-3, 1], E: [-2, 2] }, { f: x => Math.abs(x + 1) - 2, D: [-5, 3], E: [-2, 2] }, { f: () => 2, D: [-3, 4], E: [2, 2] }
]
const Num = ({ v, set, n }: { v: number; set: (v: number) => void; n: string }) => <span class="numb"><button type="button" aria-label={n + ' −'} onClick={() => set(Math.max(-7, v - 1))}><Icon n="minus" s={16} /></button><b>{nf(v)}</b><button type="button" aria-label={n + ' +'} onClick={() => set(Math.min(7, v + 1))}><Icon n="plus" s={16} /></button></span>

/** Light from above drops the shadow of the graph on Ox (domain), light from the side drops it on Oy (range). */
export default function Soya({ done }: ToolP) {
  const [i, go] = useState(0), [top, setT] = useState(false), [side, setS] = useState(false), [d, setD] = useState<[number, number]>([0, 0]), [e, setE] = useState<[number, number]>([0, 0]), [say, set] = useState<[boolean, string] | null>(null), [won, win] = useState<number[]>([]); const g = GS[i], ok = say?.[0] ?? false; useDone(won.length >= 4, done)
  const eq = (a: [number, number], b: [number, number]) => a[0] === b[0] && a[1] === b[1]
  const check = () => {
    if (eq(d, g.D) && eq(e, g.E)) { set([true, i === 5 ? tt('Balandlik bitta: $E(f) = \\{2\\}$. O‘zgarmas funksiyada qiymatlar to‘plami bitta sondan iborat.', 'Высота одна: $E(f) = \\{2\\}$. У постоянной функции множество значений состоит из одного числа.') : tt('$D(f)$ — gorizontal o‘qdagi soya, $E(f)$ — vertikal o‘qdagi soya.', '$D(f)$ — это тень на горизонтальной оси, $E(f)$ — на вертикальной.')]); if (!won.includes(i)) win([...won, i]); return }
    set([false, eq(d, g.E) || eq(e, g.D) ? tt('Soyalar almashib qoldi. $D(f)$ uchun $Ox$ ga, ya’ni tepadan tushgan yorug‘likka qarang.', 'Тени перепутаны. Для $D(f)$ смотрите на $Ox$, то есть на свет сверху.') : eq(d, g.D) ? tt('$D(f)$ to‘g‘ri. $E(f)$ uchun grafikning eng past va eng baland nuqtalariga qarang.', '$D(f)$ верно. Для $E(f)$ найдите самую низкую и самую высокую точки графика.') : eq(e, g.E) ? tt('$E(f)$ to‘g‘ri. $D(f)$ uchun eng chap va eng o‘ng nuqtalarga qarang.', '$E(f)$ верно. Для $D(f)$ найдите самую левую и самую правую точки.') : tt('Yorug‘likni yoqing va soyaning uchlari qaysi sonlarda turganini o‘qing.', 'Включите свет и прочитайте, на каких числах стоят концы тени.')])
  }
  const next = () => { go((i + 1) % GS.length); setT(false); setS(false); setD([0, 0]); setE([0, 0]); set(null) }
  const beams = (s: { X: (x: number) => number; Y: (y: number) => number; W: number; H: number }) => { const o: preact.JSX.Element[] = [], N = 15; for (let k = 0; k <= N; k++) { const x = g.D[0] + (g.D[1] - g.D[0]) * k / N, y = g.f(x), X = s.X(x), Y = s.Y(y), up = y >= 0; if (top) o.push(<path key={'t' + k} class="beam" pathLength={1} style={`animation-delay:${k * 25}ms`} d={`M${X} ${up ? 4 : s.H - 4}V${Y}`} />, <path key={'u' + k} class="beam lo" pathLength={1} style={`animation-delay:${k * 25 + 200}ms;stroke:${COL.turq}`} d={`M${X} ${Y}V${s.Y(0)}`} />)
      if (side) o.push(<path key={'s' + k} class="beam" pathLength={1} style={`animation-delay:${k * 25}ms`} d={`M${x >= 0 ? s.W - 4 : 4} ${Y}H${X}`} />, <path key={'r' + k} class="beam lo" pathLength={1} style={`animation-delay:${k * 25 + 200}ms;stroke:${COL.saf}`} d={`M${X} ${Y}H${s.X(0)}`} />) } return <g class="beams">{o}</g> }
  return <div class="tool two-c wide-l"><div><Plot x={[-7, 7]} y={[-5, 7]} step={[1, 1]} maxH={560} curves={[{ f: g.f, from: g.D[0], to: g.D[1], w: 4 }]} pts={[g.D[0], g.D[1]].map(x => ({ x, y: g.f(x), c: COL.main, r: 6 }))} marks={[...(top ? [{ ax: 'x' as const, iv: [{ a: g.D[0], b: g.D[1] }], c: COL.turq, bare: true }] : []), ...(side ? [{ ax: 'y' as const, iv: [g.E[0] === g.E[1] ? { a: g.E[0] - .09, b: g.E[0] + .09 } : { a: g.E[0], b: g.E[1] }], c: COL.saf, bare: true }] : [])]} label={tt('Grafik va uning soyalari', 'График и его тени')}>{beams}</Plot>
      <div class="row mt16"><button type="button" class={'btn sm ' + (top ? 'turq' : 'line')} aria-pressed={top} onClick={() => setT(!top)}>{tt('Yorug‘lik tepadan', 'Свет сверху')}</button><button type="button" class={'btn sm ' + (side ? 'saf' : 'line')} aria-pressed={side} onClick={() => setS(!side)}>{tt('Yorug‘lik yondan', 'Свет сбоку')}</button></div></div>
    <div class="col"><Mission items={[[tt('Ikkala chiroqni ham yoqing', 'Включите оба света'), (top && side) || won.length > 0], [tt(`To‘rtta grafikning soyalarini o‘qing: ${won.length} / 4`, `Прочитайте тени четырёх графиков: ${Math.min(4, won.length)} из 4`), won.length >= 4]]} />
      <div class="iv-r"><Fx f="D(f) = [" /><Num v={d[0]} set={v => { setD([v, d[1]]); set(null) }} n="D" /><span>;</span><Num v={d[1]} set={v => { setD([d[0], v]); set(null) }} n="D" /><Fx f="]" /></div><div class="iv-r"><Fx f="E(f) = [" /><Num v={e[0]} set={v => { setE([v, e[1]]); set(null) }} n="E" /><span>;</span><Num v={e[1]} set={v => { setE([e[0], v]); set(null) }} n="E" /><Fx f="]" /></div>
      <div class="row">{!ok ? <button class="btn" onClick={check}>{tt('Tekshirish', 'Проверить')}</button> : <button class="btn" onClick={next}>{tt('Keyingi grafik', 'Следующий график')}<Icon n="right" /></button>}</div>
      {say ? <Say small pose={say[0] ? 'iks_joy' : 'iks_think'} tone={say[0] ? 'ok' : 'no'}><R x={say[1]} /></Say> : <p class="note"><R x={T_('Tepadan tushgan yorug‘lik grafikning soyasini $Ox$ ga, yondan tushgani $Oy$ ga tushiradi.', 'Свет сверху отбрасывает тень графика на $Ox$, свет сбоку — на $Oy$.')} /></p>}</div></div>
}
