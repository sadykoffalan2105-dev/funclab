import { useEffect, useMemo, useRef, useState } from 'preact/hooks'
import { R, tt } from '../i18n'
import { nf } from '../math/fn'
import { settled } from '../moves'
import type { MachineApi } from '../three/machine'
import { Fx } from '../ui/formula'
import { Icon, Say } from '../ui/kit'
import { Tbl } from '../ui/quiz'
import { Ask, Mission, useDone, type ToolP } from './common'

interface Rule { f: (x: number) => number; tex: string; w: [string, (x: number) => number][] }
/** rules to guess, w: wrong formulas that agree with the machine at one of the first numbers */
const RULES: Rule[] = [
  { f: x => 2 * x + 1, tex: '2x + 1', w: [['x + 2', x => x + 2], ['3x', x => 3 * x], ['2x - 1', x => 2 * x - 1]] }, { f: x => x + 3, tex: 'x + 3', w: [['3x', x => 3 * x], ['4x', x => 4 * x], ['x - 3', x => x - 3]] }, { f: x => x * x, tex: 'x^2', w: [['2x', x => 2 * x], ['x + 2', x => x + 2], ['x^3', x => x ** 3]] },
  { f: x => 3 * x - 2, tex: '3x - 2', w: [['x', x => x], ['2x - 1', x => 2 * x - 1], ['3x + 2', x => 3 * x + 2]] }, { f: x => 5 - x, tex: '5 - x', w: [['x + 3', x => x + 3], ['4x', x => 4 * x], ['x - 5', x => x - 5]] }, { f: Math.abs, tex: '\\abs{x}', w: [['x', x => x], ['-x', x => -x], ['x^2', x => x * x]] },
  { f: x => x * x - 1, tex: 'x^2 - 1', w: [['x - 1', x => x - 1], ['2x - 1', x => 2 * x - 1], ['x^2 + 1', x => x * x + 1]] }, { f: x => -2 * x, tex: '-2x', w: [['x - 2', x => x - 2], ['2x', x => 2 * x], ['-x^2', x => -x * x]] },
  { f: x => 6 / x, tex: '\\frac{6}{x}', w: [['6x', x => 6 * x], ['5 - x', x => 5 - x], ['x + 5', x => x + 5]] }, { f: x => Math.sqrt(x), tex: '\\sqrt{x}', w: [['x', x => x], ['x^2', x => x * x], ['\\frac{x}{2}', x => x / 2]] }
]
const DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
const FIX: Record<string, { f: (x: number) => number; keys: number[] }> = { jadval: { f: x => DAYS[x - 1] ?? NaN, keys: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13] }, const: { f: () => 4, keys: [-3, -2, -1, 0, 1, 2, 5, 10] }, kvadrat: { f: x => x * x, keys: [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5] }, yozuv: { f: x => 3 * x + 2, keys: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] } }

/** The machine: balls with numbers fall into the funnel and roll out changed. A picture with moving numbers stands in where there is no WebGL. `n` grows with every new machine. */
export function Machine({ f, keys, log, push, lock, n = 0 }: { f: (x: number) => number; keys: number[]; log: [number, number][]; push: (x: number, y: number) => void; lock?: boolean; n?: number }) {
  const [run, set] = useState<{ x: number; y: number; id: number } | null>(null), [on, ready] = useState(false), box = useRef<HTMLDivElement>(null), api = useRef<MachineApi | null>(null), tm = useRef(new Set<number>()), no = tt('yo‘q', 'нет'), stop = () => { tm.current.forEach(t => clearTimeout(t)); tm.current.clear() }
  useEffect(() => {
    let dead = false; import('../three/stage').then(async s => { if (!s.hasGL() || dead) return; const m = await import('../three/machine'); await settled(); if (dead || !box.current) return; const h = await m.mountMachine(box.current); if (dead) { h.dispose(); return } api.current = h; set(null); ready(true) }).catch(() => { /* the picture stays */ })
    return () => { dead = true; stop(); api.current?.dispose(); api.current = null }
  }, [])
  useEffect(() => { if (n) { stop(); set(null); api.current?.clear() } }, [n])
  const give = (x: number) => { const y = f(x), ok = isFinite(y); let ms = matchMedia('(prefers-reduced-motion: reduce)').matches ? 60 : 1150; if (api.current) ms = api.current.give(nf(x), ok ? nf(y) : null, no); else set({ x, y, id: Date.now() }); const t = window.setTimeout(() => { tm.current.delete(t); push(x, y) }, ms); tm.current.add(t) }
  return <div class="mach"><div class={'mach-b' + (on ? ' on' : '')}><div class={'mach-i' + (run ? ' go' : '')} key={run?.id ?? 0}><img src="./img/machine.webp" alt={tt('Funksiya mashinasi: voronka, f harfi, nov va javoblar tarnovi', 'Машина функций: воронка, буква f, жёлоб и лоток для ответов')} width="1160" height="1000" />{run ? <><span class="mb in">{nf(run.x)}</span><span class={'mb out' + (isFinite(run.y) ? '' : ' none')}>{isFinite(run.y) ? nf(run.y) : no}</span></> : null}</div><div class="mach-c" ref={box} /></div>
    <div class="mach-k" role="group" aria-label={tt('Mashinaga beriladigan sonlar', 'Числа для машины')}>{keys.map(k => <button type="button" key={k} class={'key' + (log.some(l => l[0] === k) ? ' used' : '')} disabled={lock} onClick={() => give(k)}>{nf(k)}</button>)}</div></div>
}
const val = (y: number) => !isFinite(y) ? '–' : (Math.abs(y * 100 - Math.round(y * 100)) > 1e-9 ? '≈' : '') + nf(y)
const Log = ({ log }: { log: [number, number][] }) => log.length ? <Tbl x={[log.map(l => l[0]), log.map(l => val(l[1]))]} hl={log.length - 1} /> : <p class="muted">{tt('Jadval hozircha bo‘sh: mashinaga son bering.', 'Таблица пока пустая: дайте машине число.')}</p>

export default function Mashina({ q, done }: ToolP) { return q && FIX[q] ? <Fixed key={q} q={q} done={done} /> : <Guess done={done} /> }

function Fixed({ q, done }: { q: string; done?: () => void }) {
  const [log, set] = useState<[number, number][]>([]), [s, pick] = useState<number | null>(null), [miss, back] = useState(false), M = FIX[q], dif = new Set(log.map(l => l[0])), push = (x: number, y: number) => { if (!isFinite(y)) { back(true); return } back(false); set(l => [...l.filter(k => k[0] !== x), [x, y] as [number, number]].slice(-12)) }
  const has = (...x: number[]) => x.every(v => dif.has(v)); let steps: [preact.ComponentChildren, boolean][] = [], ready = false, ask: preact.JSX.Element | null = null, right = false
  if (q === 'jadval') { ready = dif.size >= 4; ask = <Ask q={tt('Mashina oy raqamini oladi va undagi kunlar sonini aytadi. Formula yo‘q. Bu funksiyami?', 'Машина берёт номер месяца и называет число дней в нём. Формулы нет. Это функция?')} sel={s} set={pick} opts={[[tt('Yo‘q, formula bo‘lmasa, funksiya ham bo‘lmaydi', 'Нет, без формулы нет и функции'), false], [tt('Ha, har bir oy raqamiga bitta javob mos', 'Да, каждому номеру месяца отвечает один ответ'), true]]} />; right = s === 1; steps = [[tt('Kamida to‘rtta har xil son bering', 'Дайте не меньше четырёх разных чисел'), ready], [tt('Mashina nima qilishini ayting', 'Скажите, что делает машина'), right]] }
  if (q === 'const') { ready = dif.size >= 4; ask = <Ask q={tt('Biror $x$ javobsiz qoldimi yoki ikkita javob oldimi?', 'Остался ли хоть один $x$ без ответа или с двумя ответами?').split('$').map((p, i) => i % 2 ? <Fx key={i} f={p} /> : p)} sel={s} set={pick} opts={[[tt('Yo‘q, har biriga aynan bitta javob: bu funksiya', 'Нет, у каждого ровно один ответ: это функция'), true], [tt('Ha, chunki javob o‘zgarmayapti', 'Да, потому что ответ не меняется'), false]]} />; right = s === 0; steps = [[tt('To‘rt xil son bering', 'Дайте четыре разных числа'), ready], [tt('Xulosa chiqaring', 'Сделайте вывод'), right]] }
  if (q === 'kvadrat') { const pair = log.some(a => log.some(b => a[0] !== b[0] && a[1] === b[1] && Math.abs(a[0]) !== 3)); ready = has(3, -3) && pair; ask = <Ask q={tt('Ikki xil songa bir xil javob chiqdi. Bu funksiyami?', 'На два разных числа вышел один и тот же ответ. Это функция?')} sel={s} set={pick} opts={[[tt('Yo‘q, javoblar takrorlandi', 'Нет, ответы повторились'), false], [tt('Ha, har bir songa baribir bitta javob', 'Да, у каждого числа всё равно один ответ'), true]]} />; right = s === 1; steps = [[tt('Mashinaga 3 ni bering', 'Дайте машине 3'), has(3)], [tt('Endi −3 ni bering', 'Теперь дайте −3'), has(-3)], [tt('Javobi bir xil yana bir juft toping', 'Найдите ещё одну пару с одинаковым ответом'), pair], [tt('Xulosa chiqaring', 'Сделайте вывод'), right]] }
  if (q === 'yozuv') { ready = has(1, 2, 5) && has(4); right = ready; steps = [[<R key="1" x="$f(1)$" />, has(1)], [<R key="2" x="$f(2)$" />, has(2)], [<R key="5" x="$f(5)$" />, has(5)], [<R key="x" x="$f(x) = 14$, $x = ?$" />, has(4)]] }
  useDone(right, done)
  return <div class="tool two-c"><Machine f={M.f} keys={M.keys} log={log} push={push} /><div class="col"><Mission items={steps} /><Log log={log} />{miss ? <Say small pose="iks_think">{tt('13-oy yo‘q, shuning uchun mashina sonni qaytarib tashladi. Demak, 13 bu funksiyaning aniqlanish sohasiga kirmaydi.', 'Тринадцатого месяца нет, и машина выбросила число обратно. Значит, 13 не входит в область определения этой функции.')}</Say> : null}{ready && ask ? ask : null}
    {right ? <Say small pose="iks_joy" tone="ok">{q === 'yozuv' ? <R x={{ uz: '$f(4) = 14$. $f$ — mashinaning nomi, qavs ichida esa unga berilgan son turadi.', ru: '$f(4) = 14$. $f$ — это имя машины, а в скобках — число, которое ей дали.' }} /> : tt('Funksiya uchun bitta shart bor: har bir songa aynan bitta javob.', 'У функции одно условие: каждому числу — ровно один ответ.')}</Say> : null}</div></div>
}

function Guess({ done }: { done?: () => void }) {
  const order = useMemo(() => { const o = RULES.map((_, i) => i).sort(() => Math.random() - .5); const easy = o.filter(i => i < 3); return [easy[0], ...o.filter(i => i !== easy[0])] }, [])
  const [n, go] = useState(0), [log, set] = useState<[number, number][]>([]), [s, pick] = useState<number | null>(null), [won, win] = useState(0); const rule = RULES[order[n % order.length]]
  const opts = useMemo(() => { const o: [string, (x: number) => number, boolean][] = [[rule.tex, rule.f, true], ...rule.w.map(w => [w[0], w[1], false] as [string, (x: number) => number, boolean])]; return o.map(x => ({ x, r: Math.random() })).sort((a, b) => a.r - b.r).map(x => x.x) }, [rule])
  const push = (x: number, y: number) => set(l => [...l.filter(k => k[0] !== x), [x, y] as [number, number]].slice(-9)), dif = new Set(log.map(l => l[0])).size, ok = s !== null && opts[s][2]; useDone(won >= 3, done)
  const off = (l: [number, number]) => Math.abs(opts[s!][1](l[0]) - l[1]), bad = s !== null && !ok ? log.find(l => isFinite(l[1]) && off(l) > 1e-9) ?? log.find(l => !isFinite(l[1]) && isFinite(opts[s][1](l[0]))) : null
  const choose = (i: number) => { pick(i); if (opts[i][2]) win(won + 1) }
  return <div class="tool two-c"><Machine n={n} f={rule.f} keys={[-3, -2, -1, 0, 1, 2, 3, 4, 5, 10]} log={log} push={push} lock={ok} /><div class="col"><div class="row sp"><h3>{tt(`${n + 1}-mashina`, `Машина ${n + 1}`)}</h3><span class="tag saf">{tt(`Topildi: ${won}`, `Угадано: ${won}`)}</span></div><Log log={log} />
    {dif < 2 ? <Say small><p>{tt('Mashina ichida qoida yashiringan. Kamida ikkita son bering, keyin qoidani toping.', 'Внутри машины спрятано правило. Дайте ей хотя бы два числа и угадайте его.')}</p></Say> : <div class="ask"><p class="qq">{tt('Mashina qaysi qoida bo‘yicha ishlaydi?', 'По какому правилу работает машина?')}</p><div class="opts mt8 two">{opts.map((o, i) => <button type="button" key={i} class={'opt' + (s === i ? o[2] ? ' ok' : ' no' : '')} disabled={ok} onClick={() => choose(i)}><span class="opt-l">{'ABCD'[i]}</span><span><Fx f={'y = ' + o[0]} /></span></button>)}</div></div>}
    {s !== null && !ok ? <Say small pose="iks_think" tone="no">{bad ? isFinite(bad[1]) ? <R x={{ uz: `$x = ${nf(bad[0])}$ da bu formula ${nf(opts[s][1](bad[0]))} beradi, mashina esa ${val(bad[1])} berdi.`, ru: `При $x = ${nf(bad[0])}$ эта формула даёт ${nf(opts[s][1](bad[0]))}, а машина ответила ${val(bad[1])}.` }} /> : <R x={{ uz: `$x = ${nf(bad[0])}$ da bu formula ${nf(opts[s][1](bad[0]))} beradi, mashina esa sonni qaytarib tashladi: u aniqlanish sohasiga kirmaydi.`, ru: `При $x = ${nf(bad[0])}$ эта формула даёт ${nf(opts[s][1](bad[0]))}, а машина выбросила число обратно: оно не входит в область определения.` }} /> : tt('Hozircha jadvalga mos keladi. Yana bir nechta son berib tekshiring.', 'Пока с таблицей сходится. Дайте ещё несколько чисел и проверьте.')}</Say> : null}
    {ok ? <Say small pose="iks_joy" tone="ok"><Fx f={'y = ' + rule.tex} /> <button class="btn sm" onClick={() => { go(n + 1); set([]); pick(null) }}>{tt('Yana bitta mashina', 'Ещё одна машина')}<Icon n="right" /></button></Say> : null}</div></div>
}
