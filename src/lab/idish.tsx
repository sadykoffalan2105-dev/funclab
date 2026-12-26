import { useEffect, useMemo, useRef, useState } from 'preact/hooks'
import { tt, T_ } from '../i18n'
import { nf } from '../math/fn'
import { Icon, Say, Seg } from '../ui/kit'
import { COL, Plot } from '../ui/plot'
import type { WaterApi } from '../three/water'
import { use3, useDone, type ToolP } from './common'

/** vessels are given by the radius at height h (both from 0 to 1) */
const V: { id: string; r: (h: number) => number; n: [string, string]; say: [string, string] }[] = [
  { id: 'sil', r: () => .5, n: ['Silindr', 'Цилиндр'], say: ['Kengligi bir xil: har bir stakan suv sathni bir xil ko‘taradi. Grafik: to‘g‘ri chiziq.', 'Ширина одинакова: каждый стакан воды поднимает уровень на одну и ту же высоту. График — прямая.'] },
  { id: 'kol', r: h => .86 - .66 * h, n: ['Konussimon kolba', 'Коническая колба'], say: ['Yuqoriga torayadi: suv tobora tezroq ko‘tariladi va grafik tiklashib boradi.', 'Кверху сужается: вода поднимается всё быстрее, и график становится круче.'] },
  { id: 'vor', r: h => .2 + .66 * h, n: ['Piyola', 'Пиала'], say: ['Yuqoriga kengayadi: suv tobora sekin ko‘tariladi va grafik yotiqlashib boradi.', 'Кверху расширяется: вода поднимается всё медленнее, и график становится положе.'] },
  { id: 'iki', r: h => h < .48 ? .78 : h < .54 ? .78 - (h - .48) / .06 * .5 : .28, n: ['Bo‘yinli idish', 'Бутыль с горлышком'], say: ['Avval keng qismi sekin to‘ladi, bo‘yniga yetganda suv birdan tez ko‘tariladi. Grafikda ikkita to‘g‘ri qism bor.', 'Сначала медленно заполняется широкая часть, а в горлышке вода поднимается быстро. На графике два прямых участка.'] },
  { id: 'koz', r: h => .3 + .52 * Math.sin(Math.PI * Math.min(1, h * 1.02)) ** 1.3, n: ['Ko‘za', 'Кувшин'], say: ['Tubi tor, o‘rtasi keng, og‘zi yana tor: tez, sekin, yana tez.', 'Дно узкое, середина широкая, горло снова узкое: быстро, медленно, снова быстро.'] }
]
/** height as a function of the amount of water: ten cups fill any of the vessels */
function level(r: (h: number) => number) { const N = 400, c = [0]; for (let i = 0; i < N; i++) c.push(c[i] + r((i + .5) / N) ** 2); const all = c[N]; return (v: number) => { const q = Math.max(0, Math.min(1, v / 10)) * all; let a = 0, b = N; while (b - a > 1) { const m = (a + b) >> 1; if (c[m] <= q) a = m; else b = m } return 10 * (a + (q - c[a]) / (c[b] - c[a] || 1)) / N } }
const H = V.map(v => level(v.r))
const ROUNDS: [number, number[]][] = [[0, [0, 1, 2]], [1, [2, 1, 0]], [2, [1, 0, 2]], [3, [4, 1, 3]], [4, [3, 4, 0]]]

function Vessel({ i, v }: { i: number; v: number }) {
  const r = V[i].r, X = (h: number, s: number) => 110 + s * r(h) * 92, Y = (h: number) => 238 - h * 210, N = 60, side = (s: number, to: number) => Array.from({ length: N + 1 }, (_, k) => { const h = to * k / N; return `${X(h, s).toFixed(1)} ${Y(h).toFixed(1)}` }), lv = H[i](v) / 10, L = side(-1, 1), Rr = side(1, 1)
  return <svg class="vessel" viewBox="0 0 220 262" role="img" aria-label={`${tt(...V[i].n)}: ${nf(v, 1)}`}>
    {lv > .002 ? <path class="vs-w" d={`M${side(-1, lv).join('L')}L${side(1, lv).reverse().join('L')}Z`} /> : null}{lv > .002 ? <ellipse class="vs-t" cx="110" cy={Y(lv)} rx={r(lv) * 92 - 2} ry="6" /> : null}
    {Array.from({ length: Math.floor(v + 1e-6) }, (_, k) => { const h = H[i](k + 1) / 10; return <line key={k} class="vs-m" x1={X(h, 1) - 26} x2={X(h, 1) - 4} y1={Y(h)} y2={Y(h)} /> })}
    <path class="vs-g" d={`M${L.slice().reverse().join('L')}L${Rr.join('L')}`} /><path class="vs-g" d={`M${X(1, -1) - 6} ${Y(1)}h12M${X(1, 1) - 6} ${Y(1)}h12`} /></svg>
}

/** Equal cups, unequal steps: the learner predicts the graph first, then pours the water and checks. */
export default function Idish({ done }: ToolP) {
  const [n, go] = useState(0), [s, pick] = useState<number | null>(null), [v, setV] = useState(0), [ok, setOk] = useState<boolean[]>([]), raf = useRef(0); const [vi, opts] = ROUNDS[n], right = s !== null && opts[s] === vi, f = H[vi]; useDone(ok.length >= ROUNDS.length, done)
  const [box, api, on] = use3<WaterApi>(async b => (await import('../three/water')).mountWater(b))
  useEffect(() => { api.current?.vessel(V[vi].r, H[vi]) }, [vi, on]); useEffect(() => { api.current?.set(v, tt(`${nf(f(v), 1)} sm`, `${nf(f(v), 1)} см`)) }, [v, vi, on])
  useEffect(() => () => cancelAnimationFrame(raf.current), [])
  const pour = (to: number, from = v) => { cancelAnimationFrame(raf.current); let last = performance.now(), c = from; const speed = !api.current ? 2.6 : to - from > 1.2 ? 2.3 : .85, st = (t: number) => { c = Math.min(to, c + Math.min(100, t - last) / 1000 * speed); last = t; setV(c); if (c < to) raf.current = requestAnimationFrame(st) }; raf.current = requestAnimationFrame(st) }
  const choose = (i: number) => { pick(i); if (ok[n] === undefined) setOk([...ok, opts[i] === vi]); pour(10, 0) }
  const next = (j: number) => { cancelAnimationFrame(raf.current); go(j); pick(null); setV(0) }, minis = useMemo(() => opts.map(o => H[o]), [n]), full = v > 9.99
  return <div class="tool two-c"><div class="vs"><div class={'sc3' + (on ? ' on' : '')}><Vessel i={vi} v={v} /><div class="sc3-c" ref={box} /></div><div class="row ctr-r"><button class="btn sm saf" disabled={v >= 9.99} onClick={() => pour(Math.min(10, Math.floor(v + 1.0001)))}>{tt('Bir stakan quyish', 'Налить стакан')}</button><button class="btn sm line" disabled={v === 0} onClick={() => { cancelAnimationFrame(raf.current); setV(0) }}>{tt('Bo‘shatish', 'Вылить')}</button></div><p class="ctr mt8">{tt(`Quyildi: ${nf(v, 1)} stakan, balandlik ${nf(f(v), 1)} sm`, `Налито стаканов: ${nf(v, 1)}, высота ${nf(f(v), 1)} см`)}</p></div>
    <div class="col"><div class="row sp"><h3>{tt(...V[vi].n)}</h3><Seg v={n} set={next} label={tt('Idishlar', 'Сосуды')} items={ROUNDS.map((_, j) => [j, ok[j] === undefined ? j + 1 : <span key={j} class={ok[j] ? 'okc' : 'noc'}>{ok[j] ? '✓' : '×'}</span>])} /></div>
      {s === null ? <><p class="qq">{tt('Suv sathi balandligi qanday o‘zgaradi? Avval taxmin qiling, keyin quyib tekshiramiz.', 'Как будет меняться уровень воды? Сначала предположите, потом нальём и проверим.')}</p><div class="opts pics">{minis.map((g, i) => <button type="button" class="opt" key={i} onClick={() => choose(i)}><span class="opt-l">{'ABC'[i]}</span><span><Plot x={[0, 10.5]} y={[0, 10.8]} mini step={[5, 5]} ratio={.86} curves={[{ f: g, to: 10 }]} label={tt(`${'ABC'[i]} grafik`, `график ${'ABC'[i]}`)} /></span></button>)}</div></>
        : <><Plot x={[0, 10.6]} y={[0, 11]} ratio={.62} maxH={360} step={[1, 1]} lx={T_('stakan', 'стаканы')} ly={T_('balandlik, sm', 'высота, см')} curves={[{ f, to: v, c: COL.main, w: 4 }, ...(!right ? [{ f: H[opts[s]], to: 10, c: COL.anor, dash: '7 7', w: 2.4 }] : [])]} pts={Array.from({ length: Math.floor(v + 1e-6) + 1 }, (_, k) => ({ x: k, y: f(k), c: COL.main, r: 4.5 }))} label={tt('Balandlikning suv miqdoriga bog‘liqligi', 'Зависимость высоты от количества воды')} />
          {!right ? <div class="lg"><span><i style={`--c:${COL.main}`} />{tt('haqiqatda', 'на деле')}</span><span><i class="da" style={`--c:${COL.anor}`} />{tt('sizning taxminingiz', 'ваше предположение')}</span></div> : null}
          {full ? <Say small pose={right ? 'iks_joy' : 'iks_think'} tone={right ? 'ok' : 'no'}>{tt(...V[vi].say)}{n < ROUNDS.length - 1 ? <><br /><button class="btn sm mt8" onClick={() => next(n + 1)}>{tt('Keyingi idish', 'Следующий сосуд')}<Icon n="right" /></button></> : null}</Say> : null}</>}</div></div>
}
