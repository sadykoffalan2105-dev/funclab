import { useEffect, useState } from 'preact/hooks'
import { R, tt } from '../i18n'
import { basic, FAM, rnd, type FamId, type Par } from '../math/fn'
import { Fx } from '../ui/formula'
import { Icon, Meter, Say, Slider } from '../ui/kit'
import { COL, Plot } from '../ui/plot'
import { useDone } from './common'

const same = (a: Par, b: Par) => Object.keys(b).every(k => Math.abs((a[k] ?? 0) - b[k]) < 1e-6)
/** how close two graphs are inside the window, 0..100 */
export function near(fam: FamId, a: Par, b: Par, R0 = 6) { let s = 0, n = 0; for (let x = -R0; x <= R0; x += .25) { const p = FAM[fam].f(x, a), q = FAM[fam].f(x, b); if (!isFinite(p) && !isFinite(q)) continue; n++; s += !isFinite(p) || !isFinite(q) ? 1 : Math.min(1, Math.abs(p - q) / 7) } return n ? Math.round(100 * (1 - s / n)) : 0 }

/** Match the dashed graph: the learner changes parameters and sees at once what each of them does. */
export function Target({ fam, list, onDone, onStep }: { fam: FamId; list: Par[]; onDone?: () => void; onStep?: (i: number, moves: number) => void }) {
  const F = FAM[fam], start = (): Par => ({ ...basic[fam] }), [i, go] = useState(0), [p, set] = useState<Par>(start), [mv, add] = useState(0), [say, setSay] = useState<string | null>(null); const goal = list[Math.min(i, list.length - 1)], ok = same(p, goal), all = i >= list.length - 1 && ok
  useEffect(() => { go(0); set(start()); add(0) }, [fam, JSON.stringify(list)]); useEffect(() => { if (ok) onStep?.(i, mv) }, [ok]); useDone(all, onDone)
  const ch = (k: string, v: number) => { if (v === p[k]) return; set({ ...p, [k]: v }); add(mv + 1); setSay(null) }
  const hint = () => { const k = Object.keys(goal).find(q => Math.abs((p[q] ?? 0) - goal[q]) > 1e-6); if (k) setSay(HINT[k](fam, goal)) }
  return <div class="tool two-c wide-l"><div><Plot x={[-7, 7]} y={[-6, 7]} maxH={540} step={[1, 1]} numX={v => v % 2 ? '' : String(v).replace('-', '−')} numY={v => v % 2 ? '' : String(v).replace('-', '−')} curves={[{ f: x => F.f(x, p), c: ok ? COL.turq : COL.main, w: ok ? 5 : 3.4 }, { f: x => F.f(x, goal), c: COL.anor, dash: '9 8', w: 3 }]} label={tt('Nishon va sizning grafigingiz', 'Мишень и ваш график')} /><div class="lg mt8"><span><i style={`--c:${COL.main}`} />{tt('sizniki', 'ваш')}</span><span><i class="da" style={`--c:${COL.anor}`} />{tt('nishon', 'мишень')}</span></div></div>
    <div class="col"><div class="row sp"><h3>{tt(`${i + 1}-nishon, jami ${list.length}`, `Мишень ${i + 1} из ${list.length}`)}</h3><span class="muted sm">{tt(`${mv} harakat`, `ходов: ${mv}`)}</span></div><p class="big-f"><Fx f={F.tex(p)} big /></p>
      <div class="col g8">{F.params.map(q => <Slider key={q.k} k={q.k} v={p[q.k] ?? 0} min={q.min} max={q.max} step={q.step} no0={q.no0} set={v => ch(q.k, v)} />)}</div>
      <div><div class="row sp sm"><span>{tt('Yaqinlik', 'Близость')}</span><b>{near(fam, p, goal)}%</b></div><Meter v={near(fam, p, goal)} c={ok ? '#117f4a' : COL.main} label={tt('Yaqinlik', 'Близость')} /></div>
      {say ? <Say small><R x={say} /></Say> : null}
      {ok ? <Say small pose="iks_joy" tone="ok"><p>{tt('Nishonga tegdi:', 'Точно в цель:')} <Fx f={F.tex(goal)} /></p>{!all ? <button class="btn sm mt8" onClick={() => { go(i + 1); set(start()); add(0); setSay(null) }}>{tt('Keyingi nishon', 'Следующая мишень')}<Icon n="right" /></button> : null}</Say> : <button class="btn line sm" style="align-self:flex-start" onClick={hint}>{tt('Maslahat', 'Подсказка')}</button>}</div></div>
}
const sg = (v: number) => v > 0
const HINT: Record<string, (f: FamId, g: Par) => string> = {
  k: (f, g) => f === 'inv' ? tt(`Nuqtani o‘qing: $x = 1$ da nishon balandligi $k$ ga teng.`, `Прочитайте точку: при $x = 1$ высота мишени равна $k$.`) : tt(`Nishonda bir katak o‘ngga yuring. Chiziq necha katak ${sg(g.k) ? 'ko‘tarildi' : 'tushdi'}? Bu $k$.`, `Пройдите по мишени одну клетку вправо. На сколько клеток линия ${sg(g.k) ? 'поднялась' : 'опустилась'}? Это $k$.`),
  b: () => tt('Nishon $Oy$ o‘qini qayerda kesadi? Bu $b$.', 'Где мишень пересекает ось $Oy$? Это $b$.'),
  a: (f, g) => tt(`Tarmoqlar qayoqqa qaragan? $a$ ${sg(g.a) ? 'musbat' : 'manfiy'}. Uchidan bir katak o‘ngga yuring: balandlik ${f === 'sqrt' || f === 'abs' || f === 'quadv' || f === 'cube' ? 'aynan $a$ ga o‘zgaradi' : 'o‘zgarishiga qarang'}.`, `Куда смотрят ветви? $a$ ${sg(g.a) ? 'положительно' : 'отрицательно'}. Отойдите от вершины на одну клетку вправо: высота ${f === 'sqrt' || f === 'abs' || f === 'quadv' || f === 'cube' ? 'изменится ровно на $a$' : 'покажет изменение'}.`),
  m: (f) => tt(`Nishon ${f === 'sqrt' ? 'boshlanadigan nuqtaning' : f === 'cube' ? 'simmetriya markazining' : 'uchining'} $x$ koordinatasi $m$ ga teng.`, `Координата $x$ ${f === 'sqrt' ? 'начальной точки' : f === 'cube' ? 'центра симметрии' : 'вершины'} мишени равна $m$.`),
  n: (f) => tt(`Nishon ${f === 'sqrt' ? 'boshlanadigan nuqtaning' : f === 'cube' ? 'simmetriya markazining' : 'uchining'} $y$ koordinatasi $n$ ga teng.`, `Координата $y$ ${f === 'sqrt' ? 'начальной точки' : f === 'cube' ? 'центра симметрии' : 'вершины'} мишени равна $n$.`),
  c: () => tt('$c$ parabola $Oy$ ni kesadigan joyni bildiradi.', '$c$ показывает, где парабола пересекает $Oy$.')
}
/** random targets for the free game */
export function randomTargets(fam: FamId, lvl: number, n = 5): Par[] {
  const out: Par[] = []; let guard = 0
  while (out.length < n && guard++ < 200) { const p: Par = { ...basic[fam] }; const ks = FAM[fam].params, use = lvl === 1 ? [ks[out.length % ks.length]] : lvl === 2 ? ks.slice(0, Math.max(2, ks.length - 1)) : ks
    for (const q of use) { const m = lvl === 1 ? .6 : .8, steps = Math.round((q.max - q.min) * m / q.step); let v = rnd(q.min * m + Math.floor(Math.random() * (steps + 1)) * q.step); v = Math.round(v / q.step) * q.step; if (q.no0 && Math.abs(v) < 1e-9) v = q.step; p[q.k] = v }
    const F = FAM[fam]; let vis = 0; for (let x = -6; x <= 6; x += .5) { const y = F.f(x, p); if (isFinite(y) && Math.abs(y) < 6) vis++ } if (vis > 5 && !same(basic[fam], p) && !out.some(o => same(o, p))) out.push(p) }
  return out
}
