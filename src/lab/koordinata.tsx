import { useState } from 'preact/hooks'
import { tt } from '../i18n'
import { nf } from '../math/fn'
import { Fx } from '../ui/formula'
import { Icon, Say, Seg, Slider } from '../ui/kit'
import { Plot, type Scale } from '../ui/plot'
import { useDone, type ToolP } from './common'

type P = [number, number]
/** constellations of the sky that Ulugh Beg measured in Samarkand */
const SKY: { n: [string, string]; p: P[]; l: [number, number][] }[] = [
  { n: ['Kassiopeya', 'Кассиопея'], p: [[5, 2], [3, -2], [0, 1], [-3, -1], [-5, 3]], l: [[0, 1], [1, 2], [2, 3], [3, 4]] },
  { n: ['Yetti qaroqchi', 'Большой Ковш'], p: [[-6, 1], [-4, 3], [-2, 2], [0, 1], [1, -2], [5, -3], [5, 1]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]] },
  { n: ['Orion', 'Орион'], p: [[-3, 5], [3, 4], [-1, 0], [0, 1], [1, 2], [-2, -4], [3, -3]], l: [[0, 1], [0, 2], [2, 3], [3, 4], [4, 1], [2, 5], [4, 6], [5, 6]] }
]
const A = 'ABCDEFG', co = (p: P) => `(\\t{k}{${nf(p[0])}}; \\t{m}{${nf(p[1])}})`

/** Iks takes the horizontal step, Igrek takes the vertical one: every pair of numbers lights a star. */
export default function Koordinata({ q, done }: ToolP) {
  const [c, go] = useState(0), [n, setN] = useState(0), [x, setX] = useState(0), [y, setY] = useState(0), [say, set] = useState<string | null>(null); const S = SKY[c], g = S.p[n], full = n >= S.p.length; useDone(full, done)
  const open = (i: number) => { go(i); setN(0); setX(0); setY(0); set(null) }
  const light = () => {
    if (x === g[0] && y === g[1]) { setN(n + 1); set(null); setX(0); setY(0); return }
    set(x === g[1] && y === g[0] ? tt(`Siz (${nf(x)}; ${nf(y)}) ga bordingiz. Juftlikda birinchi son Iksniki: u gorizontal yuradi.`, `Вы пришли в (${nf(x)}; ${nf(y)}). Первое число в паре у Икса: он ходит по горизонтали.`) : x === -g[0] && x !== 0 ? tt('Gorizontal ishoraga qarang: manfiy son chapda.', 'Посмотрите на знак по горизонтали: отрицательное число слева.') : y === -g[1] && y !== 0 ? tt('Vertikal ishoraga qarang: manfiy son pastda.', 'Посмотрите на знак по вертикали: отрицательное число внизу.') : x !== g[0] ? tt('Avval Iksni to‘g‘ri joyga olib boring.', 'Сначала приведите Икса в нужное место.') : tt('Iks joyida. Endi Igrekning balandligini to‘g‘rilang.', 'Икс на месте. Теперь поправьте высоту Игрека.'))
  }
  const sky = (k: Scale) => { const St = (p: P, i: number) => <g key={i} transform={`translate(${k.X(p[0])} ${k.Y(p[1])})`} class="star"><path d="M0-15L4-4 15 0 4 4 0 15-4 4-15 0-4-4Z" /><text x="14" y="-11">{A[i]}</text></g>, X = k.X(x), Y = k.Y(y), O = k.Y(0)
    return <g>{full ? S.l.map(([a, b], i) => <line key={'l' + i} class="sl" x1={k.X(S.p[a][0])} y1={k.Y(S.p[a][1])} x2={k.X(S.p[b][0])} y2={k.Y(S.p[b][1])} pathLength={1} style={`animation-delay:${i * .12}s`} />) : <><path d={`M${k.X(0)} ${O}H${X}`} stroke="#ff7b8d" stroke-width="5" stroke-linecap="round" /><path d={`M${X} ${O}V${Y}`} stroke="#57dcd9" stroke-width="5" stroke-linecap="round" /><image href="./img/iks_walk.webp" x={X - 23} y={O - 40} width="46" height="46" /><image href="./img/igrek_fly.webp" x={X - 27} y={Y - (y === 0 ? 74 : 27)} width="54" height="54" />{y !== 0 ? <circle cx={X} cy={Y} r="5" fill="#fff" /> : null}</>}{S.p.slice(0, n).map(St)}</g> }
  return <div class="tool two-c wide-l"><div class={'sky' + (full ? ' on' : '')}><Plot x={[-7, 7]} y={[-5.4, 6]} step={[1, 1]} maxH={560} tap={(a, b) => { if (!full) { setX(Math.max(-6, Math.min(6, Math.round(a)))); setY(Math.max(-5, Math.min(5, Math.round(b)))) } }} label={tt('Koordinatalar tekisligi', 'Координатная плоскость')}>{sky}</Plot></div>
    <div class="col">{!q ? <Seg v={c} set={open} label={tt('Yulduz turkumlari', 'Созвездия')} items={SKY.map((s, i) => [i, tt(...s.n)])} /> : null}
      <div class="dots" role="img" aria-label={`${n} / ${S.p.length}`}>{S.p.map((_, i) => <i key={i} class={i < n ? 'ok' : i === n ? 'now' : ''} />)}</div>
      {!full ? <><p class="qq">{tt(`${A[n]} yulduzini yoqing:`, `Зажгите звезду ${A[n]}:`)}</p><p class="big-f"><Fx f={`${A[n]}${co(g)}`} big /></p>
        <Slider k="k" v={x} min={-6} max={6} step={1} set={v => { setX(v); set(null) }} label={tt('Iks', 'Икс')} /><Slider k="m" v={y} min={-5} max={5} step={1} set={v => { setY(v); set(null) }} label={tt('Igrek', 'Игрек')} />
        <button class="btn" onClick={light}><Icon n="star" />{tt('Yulduzni yoqish', 'Зажечь звезду')}</button>{say ? <Say small pose="iks_think" tone="no">{say}</Say> : <p class="note">{tt('Tekislikka bosib ham ko‘rsatish mumkin.', 'Можно и просто нажать на плоскость.')}</p>}</>
        : <Say pose="iks_joy" tone="ok"><b>{tt(...S.n)}.</b> {c === 0 ? tt('Beshta yulduz, beshta juft son. Mirzo Ulug‘bek ham Samarqandda yulduzlarning o‘rnini ikkita son bilan yozgan.', 'Пять звёзд и пять пар чисел. Мирзо Улугбек в Самарканде тоже записывал место звезды двумя числами.') : tt('Turkum tayyor: har bir yulduzga bitta juftlik yetdi.', 'Созвездие готово: на каждую звезду хватило одной пары чисел.')}{c < SKY.length - 1 && !q ? <><br /><button class="btn sm mt8" onClick={() => open(c + 1)}>{tt('Keyingi turkum', 'Следующее созвездие')}<Icon n="right" /></button></> : null}</Say>}</div></div>
}
