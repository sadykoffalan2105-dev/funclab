import { useMemo, useState } from 'preact/hooks'
import { tt } from '../i18n'
import { Icon, Say, Seg } from '../ui/kit'
import { COL, Plot, type ParC } from '../ui/plot'
import { Mission, useDone, type ToolP } from './common'

const PI = Math.PI
/** curves given by a parameter, so that any line can be drawn, not only a graph of a function */
const SH: { c: ParC[]; fn: boolean }[] = [
  { fn: true, c: [{ x: t => t, y: t => t * t / 2 - 2.5, a: -4, b: 4 }] }, { fn: false, c: [{ x: t => 3 * Math.cos(t), y: t => 3 * Math.sin(t), a: 0, b: 2 * PI }] }, { fn: true, c: [{ x: t => t, y: t => 1.8 * Math.sin(1.3 * t), a: -4.5, b: 4.5 }] },
  { fn: false, c: [{ x: t => t * t / 2 - 3, y: t => t, a: -4, b: 4 }] }, { fn: false, c: [{ x: t => 2.4 * Math.sin(1.4 * t), y: t => t, a: -4.2, b: 4.2 }] }, { fn: true, c: [{ x: t => t, y: t => t < 0 ? -t - 1.5 : t * .5 - 1.5, a: -4.5, b: 4.5 }] },
  { fn: true, c: [{ x: t => t, y: () => 2, a: -4.6, b: 4.6 }] }, { fn: false, c: [{ x: t => t - 1.2 * Math.sin(1.9 * t), y: t => .8 * t, a: -4, b: 4 }] }
]
function cross(c: ParC, x: number) { const o: number[] = [], N = 600; let p = c.x(c.a) - x; for (let i = 1; i <= N; i++) { const t = c.a + (c.b - c.a) * i / N, q = c.x(t) - x; if (p === 0 || p * q < 0) { const u = t - (c.b - c.a) / N * (q / (q - p || 1)); o.push(c.y(u)) } p = q } return o.filter((v, i) => o.findIndex(w => Math.abs(w - v) < .03) === i) }

/** Vertical line test: a line slides along the picture and counts common points. */
export default function Vertikal({ done }: ToolP) {
  const [i, go] = useState(0), [x, setX] = useState(-3.6), [ans, set] = useState<(boolean | null)[]>(SH.map(() => null)), [bad, setBad] = useState(false), [trace, add] = useState<number[]>([]); const s = SH[i], ys = useMemo(() => s.c.flatMap(c => cross(c, x)), [i, x]), n = ys.length, right = ans.filter(a => a === true).length; useDone(right >= SH.length, done)
  const max = Math.max(0, ...trace, n), move = (v: number) => { setX(v); add([...trace.slice(-40), s.c.flatMap(c => cross(c, v)).length]); setBad(false) }
  const say = (v: boolean) => { if (v === s.fn) { set(ans.map((a, j) => j === i ? true : a)); setBad(false) } else setBad(true) }
  const nx = ans.findIndex((a, j) => j !== i && !a)
  return <div class="tool two-c wide-l vt"><div><Plot x={[-5, 5]} y={[-4.4, 4.4]} maxH={460} step={[1, 1]} pc={s.c} segs={[{ a: [x, -5], b: [x, 5], c: COL.anor, w: 3 }]} pts={ys.map(y => ({ x, y, c: COL.anor, r: 7 }))} label={tt('Egri chiziq va vertikal to‘g‘ri chiziq', 'Линия и вертикальная прямая')} tap={v => move(Math.max(-4.8, Math.min(4.8, v)))} />
      <input class="mt8" type="range" min={-4.8} max={4.8} step={.05} value={x} style={`--at:${(x + 4.8) / 9.6 * 100}%;--pc:${COL.anor}`} aria-label={tt('Vertikal chiziqni surish', 'Двигать вертикальную прямую')} onInput={e => move(+(e.target as HTMLInputElement).value)} /></div>
    <div class="col"><Mission items={[[tt('Chiziqni chapdan o‘ngga suring', 'Проведите прямую слева направо'), trace.length > 8 || ans[i] === true], [tt('Bu funksiya grafigimi?', 'Это график функции?'), ans[i] === true]]} />
      <div class="count"><b>{n}</b><span>{tt('umumiy nuqta', n === 1 ? 'общая точка' : n > 1 && n < 5 ? 'общие точки' : 'общих точек')}</span>{max > n ? <small>{tt(`eng ko‘pi: ${max}`, `наибольшее: ${max}`)}</small> : null}</div>
      {ans[i] !== true ? <div class="row"><button class="btn" onClick={() => say(true)}>{tt('Ha, funksiya grafigi', 'Да, график функции')}</button><button class="btn line" onClick={() => say(false)}>{tt('Yo‘q', 'Нет')}</button></div> : null}
      {bad ? <Say small pose="iks_think" tone="no">{s.fn ? tt('Vertikal chiziq hech qayerda ikki nuqtani uchratmadi. Yana bir bor suring.', 'Вертикальная прямая нигде не встретила двух точек. Проведите ещё раз.') : tt('Chiziqni shunday joyga suringki, u ikki yoki undan ko‘p nuqtani uchratsin. Bitta x ga nechta y chiqdi?', 'Найдите место, где прямая встречает две точки или больше. Сколько y вышло на один x?')}</Say> : null}
      {ans[i] === true ? <Say small pose="iks_joy" tone="ok">{s.fn ? tt('To‘g‘ri: har bir x ga ko‘pi bilan bitta y.', 'Верно: каждому x — не более одного y.') : tt('To‘g‘ri: bitta x ga bir nechta y chiqdi, bu funksiya emas.', 'Верно: одному x отвечают несколько y, это не функция.')}{nx >= 0 ? <><br /><button class="btn sm mt8" onClick={() => { go(nx); setX(-3.6); add([]) }}>{tt('Keyingi chiziq', 'Следующая линия')}<Icon n="right" /></button></> : null}</Say> : null}
      <Seg v={i} set={j => { go(j); add([]); setX(-3.6); setBad(false) }} label={tt('Chiziqlar', 'Линии')} items={SH.map((_, j) => [j, ans[j] ? <span key={j} class="okc">✓</span> : j + 1])} /></div></div>
}
