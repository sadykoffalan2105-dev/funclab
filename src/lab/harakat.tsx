import { useEffect, useRef, useState } from 'preact/hooks'
import { R, tt, T_ } from '../i18n'
import { nf } from '../math/fn'
import { Icon, Say, Seg, Slider } from '../ui/kit'
import { COL, Plot } from '../ui/plot'
import type { RoadApi } from '../three/road'
import { Ask, Mission, use3, useDone, type ToolP } from './common'

type Smp = [number, number]
const T = 10
/** phases of a recorded walk: u up, f flat, d down; pieces shorter than .75 are dropped */
export function phases(s: Smp[]): string {
  const at = (t: number) => { let i = s.findIndex(q => q[0] >= t); if (i < 0) i = s.length - 1; if (i === 0) return s[0][1]; const [a, b] = [s[i - 1], s[i]]; return b[0] === a[0] ? b[1] : a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0]) }
  const runs: [string, number][] = [], end = s[s.length - 1]?.[0] ?? 0
  for (let t = .4; t <= end - .4; t += .25) { const v = (at(t + .4) - at(t - .4)) / .8, k = v > .45 ? 'u' : v < -.45 ? 'd' : 'f', l = runs[runs.length - 1]; if (l?.[0] === k) l[1]++; else runs.push([k, 1]) }
  return runs.filter(r => r[1] >= 3).map(r => r[0]).join('').replace(/(.)\1+/g, '$1')
}
const poly = (p: Smp[]) => (t: number) => { for (let i = 1; i < p.length; i++) if (t <= p[i][0]) { const [a, b] = [p[i - 1], p[i]]; return a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0]) } return p[p.length - 1][1] }

/** The road is horizontal, the graph is not: the caravan moves along the road and its distance is drawn against time. `marks`: where the caravans were at every full minute */
function Road({ v, set, lanes, marks, seen }: { v: number; set?: (v: number) => void; lanes?: [number, string][]; marks: number[][]; seen: (on: boolean) => void }) {
  const L = lanes ?? [[v, '']] as [number, string][], [box, api, on] = use3<RoadApi>(async b => (await import('../three/road')).mountRoad(b, lanes ? [COL.saf, COL.main] : [COL.main]))
  useEffect(() => { seen(on) }, [on]); useEffect(() => { L.forEach(([p], i) => api.current?.go(i, p, tt(`${nf(p, 1)} km`, `${nf(p, 1)} км`))) }, [L[0][0], L[1]?.[0], on]); useEffect(() => { marks.forEach((m, i) => api.current?.stones(i, m)) }, [marks.map(m => m.length).join(), on])
  const last = useRef(v), dir = useRef(1); if (v > last.current + .02) dir.current = 1; if (v < last.current - .02) dir.current = -1; last.current = v
  return <div class={'rx' + (lanes ? ' two' : '') + (on ? ' on' : '')}>{L.map(([p, n], i) => <img key={i} src="./img/iks_walk.webp" alt="" width="96" height="96" style={`left:calc(var(--m) + (100% - 2 * var(--m)) * ${p / 10}); ${lanes ? `bottom:${i ? 30 : 66}px` : ''}; transform:translateX(-50%) scaleX(${lanes ? 1 : dir.current})`} title={n} />)}
    <div class="sc3-c" ref={box} /><div class="rx-t">{Array.from({ length: 11 }, (_, i) => <span key={i} style={`left:calc(var(--m) + (100% - 2 * var(--m)) * ${i / 10})`}>{i}</span>)}</div>
    {set ? <input type="range" min={0} max={10} step={.1} value={v} aria-label={tt('Karvonning uydan masofasi, km', 'Расстояние каравана от дома, км')} onInput={e => set(+(e.target as HTMLInputElement).value)} /> : null}</div>
}
/** the road and the graph have to stand on the screen together */
const tall = () => Math.max(250, Math.min(420, innerHeight - 410))
const minutes = (t: number, f: (t: number) => number) => Array.from({ length: Math.floor(t + 1e-6) + 1 }, (_, k) => f(k))
/** time runs by itself for ten seconds, the learner moves the caravan */
function useWalk(start: number) {
  const [pos, setP] = useState(start), [s, setS] = useState<Smp[]>([]), [run, go] = useState(false), p = useRef(start), raf = useRef(0)
  const move = (v: number) => { p.current = v; setP(v) }
  const play = () => { cancelAnimationFrame(raf.current); let t = 0, last = performance.now(), smp: Smp[] = [[0, p.current]]; setS(smp); go(true)
    const step = (n: number) => { t = Math.min(T, t + Math.min(.1, (n - last) / 1000)); last = n; if (t - smp[smp.length - 1][0] >= .06 || t >= T) { smp = [...smp, [t, p.current]]; setS(smp) } if (t < T) raf.current = requestAnimationFrame(step); else go(false) }
    raf.current = requestAnimationFrame(step) }
  useEffect(() => () => cancelAnimationFrame(raf.current), [])
  return { pos, move, s, run, play, clear: () => { cancelAnimationFrame(raf.current); go(false); setS([]) }, t: s.length ? s[s.length - 1][0] : 0 }
}
const axes = { x: [0, 10.6] as [number, number], y: [0, 10.8] as [number, number], step: [1, 1] as [number, number], lx: T_('vaqt, daq', 'время, мин'), ly: T_('uydan masofa, km', 'расстояние от дома, км') }

export default function Harakat({ q, done }: ToolP) { return q === 'yol' ? <Path done={done} /> : q === 'tezlik' ? <Two done={done} /> : <Free done={done} /> }

function Path({ done }: { done?: () => void }) {
  const w = useWalk(1), ph = phases(w.s), fin = !w.run && w.s.length > 20, ok = fin && ph.includes('ufd'); const [s, pick] = useState<number | null>(null); const [was, set] = useState(false); useEffect(() => { if (ok) set(true) }, [ok]); useDone(was && s === 1, done)
  return <div class="tool"><Mission items={[[tt('«Boshlash»ni bosing va karvonni yo‘l bo‘ylab suring: vaqt o‘zi yuradi', 'Нажмите «Старт» и ведите караван по дороге: время идёт само'), w.s.length > 20 || was], [tt('Grafikda ko‘tarilish, gorizontal qism va tushish chiqsin', 'Получите на графике подъём, горизонтальный участок и спуск'), was], [tt('Gorizontal qism nimani bildirishini ayting', 'Скажите, что означает горизонтальный участок'), s === 1]]} />
    <div class="two-c wide-l"><Walk w={w} /><div class="col">
      {fin && !ok && !was ? <Say small pose="iks_think">{!ph.includes('u') ? tt('Ko‘tarilish chiqmadi. Karvonni uydan uzoqlashtiring.', 'Подъёма нет. Уводите караван от дома.') : !ph.includes('f') ? tt('Gorizontal qism yo‘q. Karvon bir oz to‘xtab tursin.', 'Горизонтального участка нет. Пусть караван немного постоит.') : !ph.includes('d') ? tt('Tushish yo‘q. Karvonni uyga qaytaring.', 'Спуска нет. Верните караван к дому.') : tt('Qismlar bor, lekin tartibi boshqa: avval ko‘tarilish, keyin to‘xtash, so‘ng qaytish.', 'Все части есть, но порядок другой: сначала подъём, затем остановка, потом возвращение.')}</Say> : null}
      {was ? <Ask q={tt('Yo‘l tekis edi. Unda grafikdagi gorizontal qism nimani bildiradi?', 'Дорога была ровной. Что тогда означает горизонтальный участок графика?')} sel={s} set={pick} opts={[[tt('Karvon tekis joydan yurgan', 'Караван шёл по ровному месту'), false], [tt('Karvon to‘xtab turgan: vaqt o‘tgan, masofa o‘zgarmagan', 'Караван стоял: время шло, расстояние не менялось'), true]]} /> : null}
      {s === 1 ? <Say small pose="iks_joy" tone="ok">{tt('Grafik yo‘lning rasmi emas. U har bir paytda masofa qancha bo‘lganini ko‘rsatadi.', 'График не рисунок дороги. Он показывает, каким было расстояние в каждый момент.')}</Say> : null}</div></div></div>
}
function Walk({ w, goal }: { w: ReturnType<typeof useWalk>; goal?: Smp[] }) {
  const [on, seen] = useState(false), f = w.s.length > 1 ? poly(w.s) : null, M = f ? minutes(w.t, f) : w.s.length ? [w.s[0][1]] : []
  return <div><Road v={w.pos} set={w.move} marks={[M]} seen={seen} />
    <div class="row mt16 hk-r"><button class="btn" onClick={w.play} disabled={w.run}><Icon n={w.s.length ? 'redo' : 'play'} />{w.run ? tt(`${nf(T - w.t, 0)} daqiqa qoldi`, `Осталось ${nf(T - w.t, 0)} мин`) : w.s.length ? tt('Yana bir marta', 'Ещё раз') : tt('Boshlash', 'Старт')}</button><span class="muted sm">{!on ? tt('10 soniya ichida 10 daqiqalik yo‘l', 'Путь на 10 минут за 10 секунд') : f && !w.run ? tt('Toshlar ustma-ust: karvon to‘xtab turgan, grafik gorizontal. Toshlar orasi uzoq: karvon tez yurgan, grafik tik.', 'Камни стопкой: караван стоял, график горизонтален. Камни далеко друг от друга: караван шёл быстро, график крутой.') : tt('Gilamning uzunligi uydan masofani ko‘rsatadi. Har daqiqada yo‘l chetiga tosh qo‘yiladi. 10 daqiqa 10 soniyada o‘tadi.', 'Длина ковра показывает расстояние от дома. Каждую минуту на обочину ложится камень. 10 минут проходят за 10 секунд.')}</span></div>
    <div class="mt16"><Plot {...axes} ratio={.58} maxH={tall()} curves={[]} poly={[...(goal ? [{ p: goal, c: COL.anor, dash: '9 8', w: 3 }] : []), ...(f ? [{ p: w.s, c: COL.main, w: 4 }] : [])]} pts={[...M.map((y, k) => ({ x: k, y, c: COL.main, r: 4 })), { x: w.t, y: w.pos, c: COL.main, r: 7 }]} label={tt('Masofaning vaqtga bog‘liqlik grafigi', 'График зависимости расстояния от времени')} /></div></div>
}

function Two({ done }: { done?: () => void }) {
  const [b, setB] = useState(6), [k, setK] = useState(.25), [t, setT] = useState(0), [run, go] = useState(false), [s, pick] = useState<number | null>(null), [ran, setRan] = useState(false), [on, seen] = useState(false); const f1 = (x: number) => 4 + .5 * x, f2 = (x: number) => Math.min(10, k * x + b), good = b < 4 && k > .5
  useEffect(() => { if (!run) return; let raf = 0, last = performance.now(), v = 0; const st = (n: number) => { v = Math.min(6, v + (n - last) / 1000 * 1.6); last = n; setT(v); if (v < 6) raf = requestAnimationFrame(st); else { go(false); setRan(true) } }; raf = requestAnimationFrame(st); return () => cancelAnimationFrame(raf) }, [run])
  const ch = (fn: () => void) => { fn(); setRan(false); setT(0); go(false) }; useDone(good && ran && s === 1, done)
  return <div class="tool"><Mission items={[[tt('Ikkinchi karvon birinchisidan pastroqdan, ya’ni uyga yaqinroqdan boshlasin', 'Пусть второй караван начнёт ниже первого, то есть ближе к дому'), b < 4], [tt('U birinchisidan tezroq yursin', 'Пусть он идёт быстрее первого'), good], [tt('Ikkala karvonni yo‘lga chiqaring', 'Отправьте оба каравана'), good && ran], [tt('Qaysi biri tezroq ekanini grafikdan ayting', 'Определите по графику, кто быстрее'), s === 1]]} />
    <div class="two-c wide-l"><div><Road v={0} lanes={[[f1(t), tt('1-karvon', 'караван 1')], [f2(t), tt('2-karvon', 'караван 2')]]} marks={run || ran ? [minutes(t, f1), minutes(t, f2)] : [[], []]} seen={seen} /><div class="mt16"><Plot {...axes} x={[0, 6.5]} ratio={.58} maxH={tall()} curves={[{ f: f1, c: COL.saf, to: 6 }, { f: f2, c: COL.main, to: 6 }]} pts={[{ x: t, y: f1(t), c: COL.saf, r: 7 }, { x: t, y: f2(t), c: COL.main, r: 7 }]} label={tt('Ikki karvon grafigi', 'Графики двух караванов')} /></div><div class="lg mt8"><span><i style={`--c:${COL.saf}`} />{tt('1-karvon', 'караван 1')}</span><span><i style={`--c:${COL.main}`} />{tt('2-karvon', 'караван 2')}</span>{on ? <span class="muted">{tt('har daqiqada bittadan tosh', 'каждую минуту по камню')}</span> : null}</div></div>
      <div class="col"><h3>{tt('2-karvonni sozlang', 'Настройте караван 2')}</h3><Slider k="b" v={b} min={0} max={8} step={1} set={v => ch(() => setB(v))} label={tt('Boshi', 'Начало')} unit={tt('km', 'км')} /><Slider k="k" v={k} min={0} max={1.5} step={.25} set={v => ch(() => setK(v))} label={tt('Tezligi', 'Скорость')} unit={tt('km/daq', 'км/мин')} /><p class="muted sm">{tt('1-karvon 4-kilometrdan chiqadi va daqiqada 0,5 km yuradi.', 'Караван 1 выходит с 4-го километра и проходит 0,5 км в минуту.')}</p>
        <button class="btn" disabled={run} onClick={() => { setT(0); go(true) }}><Icon n="play" />{tt('Yo‘lga chiqarish', 'Отправить')}</button>
        {good && ran ? <Ask q={tt('1-daqiqada 1-karvonning chizig‘i yuqoriroq. Shu paytda qaysi karvon tezroq?', 'На 1-й минуте линия каравана 1 выше. Кто в этот момент быстрее?')} sel={s} set={pick} opts={[[tt('1-karvon: uning chizig‘i yuqorida', 'Караван 1: его линия выше'), false], [tt('2-karvon: uning chizig‘i tikroq', 'Караван 2: его линия круче'), true]]} /> : null}
        {s === 1 ? <Say small pose="iks_joy" tone="ok">{tt('Balandlik karvon qayerda ekanini, tiklik esa qanday tez yurishini bildiradi.', 'Высота говорит, где караван, а крутизна говорит, как быстро он идёт.')}</Say> : null}</div></div></div>
}

const GOALS: { p: Smp[]; ok: boolean; n: [string, string] }[] = [
  { p: [[0, 1], [4, 7], [7, 7], [10, 2]], ok: true, n: ['Uzoqlashdi, to‘xtadi, qaytdi', 'Ушёл, постоял, вернулся'] }, { p: [[0, 9], [3, 3], [6, 3], [10, 7]], ok: true, n: ['Uyga shoshildi, dam oldi, sekin ketdi', 'Спешил домой, отдохнул, медленно ушёл'] },
  { p: [[0, 5], [2, 5], [5, 9], [10, 0]], ok: true, n: ['Kutdi, uzoqlashdi, uyga qaytdi', 'Ждал, ушёл дальше, вернулся домой'] }, { p: [[0, 1], [6, 5], [4, 8], [10, 9]], ok: false, n: ['Sirli yo‘l', 'Загадочный путь'] }
]
/** closeness of a walk to the target, percent */
function score(s: Smp[], g: Smp[]) { const f = poly(s), h = poly(g); let e = 0, n = 0; for (let t = 0; t <= 10; t += .1) { e += Math.abs(f(t) - h(t)); n++ } return Math.max(0, Math.round(100 - e / n * 34)) }
function Free({ done }: { done?: () => void }) {
  const [i, go] = useState(0), g = GOALS[i], w = useWalk(g.p[0][1]), [best, setB] = useState<number[]>([]), [s, pick] = useState<number | null>(null); const fin = !w.run && w.s.length > 20, sc = fin && g.ok ? score(w.s, g.p) : null
  useEffect(() => { if (sc !== null) setB(b => { const c = b.slice(); c[i] = Math.max(c[i] ?? 0, sc); return c }) }, [sc]); const next = (j: number) => { w.clear(); go(j); w.move(GOALS[j].p[0][1]); pick(null) }; useDone(best.filter(b => b >= 80).length >= 3 && s === 1, done)
  return <div class="tool two-c wide-l"><div><Walk w={w} goal={g.p} /><div class="lg mt8"><span><i class="da" style={`--c:${COL.anor}`} />{tt('berilgan grafik', 'заданный график')}</span><span><i style={`--c:${COL.main}`} />{tt('sizning yo‘lingiz', 'ваш путь')}</span></div></div>
    <div class="col"><Seg v={i} set={next} label={tt('Grafiklar', 'Графики')} items={GOALS.map((x, j) => [j, (best[j] ?? 0) >= 80 ? `${best[j]}%` : j + 1])} /><h3>{tt(...g.n)}</h3>
      {g.ok ? <><p>{tt('Qizil grafikni karvon bilan takrorlang. Avval yo‘lni so‘z bilan ayting: qayerda uzoqlashadi, qayerda to‘xtaydi, qayerda tezroq?', 'Повторите красный график караваном. Сначала расскажите путь словами: где он удаляется, где стоит, где идёт быстрее?')}</p>
        {sc !== null ? <Say small pose={sc >= 80 ? 'iks_joy' : 'iks_think'} tone={sc >= 80 ? 'ok' : undefined}><b>{sc}%.</b> {sc >= 80 ? tt('Karvon grafik bo‘yicha yurdi.', 'Караван прошёл по графику.') : tt('Chiziqning tikligiga qarang: tik joyda tezroq, yotiq joyda sekinroq suring.', 'Смотрите на крутизну: где линия круче, ведите быстрее, где положе — медленнее.')}{sc >= 80 ? <><br /><button class="btn sm mt8" onClick={() => next(i + 1)}>{tt('Keyingi grafik', 'Следующий график')}<Icon n="right" /></button></> : null}</Say> : null}</>
        : <><Ask q={tt('Karvon bu chiziq bo‘yicha yura oladimi?', 'Сможет ли караван пройти по этой линии?')} sel={s} set={pick} opts={[[tt('Ha, tezroq yurish kerak', 'Да, нужно идти быстрее'), false], [tt('Yo‘q: 5-daqiqada u bir vaqtda uch joyda bo‘lishi kerak', 'Нет: на 5-й минуте ему пришлось бы быть в трёх местах сразу'), true]]} />{s === 1 ? <Say small pose="iks_joy" tone="ok"><R x={T_('Bitta vaqtga bitta joy. Bu $x$ ga bitta $y$ mos kelishining o‘zi: chiziq funksiya grafigi emas.', 'Одному моменту — одно место. Это и есть правило «одному $x$ — один $y$»: линия не является графиком функции.')} /></Say> : null}</>}</div></div>
}
