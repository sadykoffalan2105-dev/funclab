import { useMemo, useState } from 'preact/hooks'
import { R, t, tt, T_ } from '../i18n'
import { nf, shuffle } from '../math/fn'
import { differ, REP, REPS, SETS, type RepId, type RG } from '../data/reps'
import { me } from '../state'
import { Fx } from '../ui/formula'
import { Icon, Say, Seg } from '../ui/kit'
import { COL, Plot } from '../ui/plot'
import { Tbl } from '../ui/quiz'
import type { ToolP } from './common'

const val = (y: number) => isFinite(y) ? +y.toFixed(2) : '–'
function View({ k, g, i, mini, at }: { k: RepId; g: RG; i: number; mini?: boolean; at?: number }) {
  const q = g.fs[i]
  if (k === 'w') return <p class="rp-w"><R x={q.w} /></p>
  if (k === 'f') return <p class={mini ? 'rp-f' : 'big-f'}><Fx f={q.tex} big={!mini} /></p>
  if (k === 't') return <Tbl x={[g.xs, g.xs.map(x => val(q.f(x)))]} hl={at === undefined ? undefined : g.xs.indexOf(at)} />
  const y = at === undefined ? NaN : q.f(at); return <Plot x={g.x} y={g.y} mini={mini} ratio={mini ? .8 : .7} maxH={mini ? 210 : 330} step={mini ? undefined : g.step} curves={[{ f: q.f, c: COL.main }]} pts={isFinite(y) ? [{ x: at!, y, c: COL.anor, label: mini ? undefined : `(${nf(at!)}; ${nf(y)})` }] : []} segs={isFinite(y) ? [{ a: [at!, 0], b: [at!, y], c: COL.anor, dash: '4 4' }] : []} label={t(REP.g)} />
}
interface Task { a: RepId; b: RepId; g: number; i: number; o: number[] }
const key = (a: RepId, b: RepId) => `${a}>${b}`

/** Twelve translations between words, table, formula and graph. The map shows which of them are weak. */
export default function TortTil(_: ToolP) {
  const st = me.use(), [gr, setGr] = useState(0), [fix, setFix] = useState<string | null>(null), [n, next] = useState(0), [s, pick] = useState<number | null>(null), [at, setAt] = useState<number | null>(null)
  const task = useMemo<Task>(() => {
    const sets = SETS.map((x, i) => ({ x, i })).filter(q => !gr || q.x.gr === gr), pairs = REPS.flatMap(a => REPS.filter(b => b !== a).map(b => [a, b] as [RepId, RepId])), reg = me.get().reg
    const w = (p: [RepId, RepId]) => { const r = reg[key(...p)] ?? [0, 0]; return (r[0] + 1) / (r[1] + 2) + (r[1] ? .1 : 0) + Math.random() * .22 }
    const [a, b] = fix ? fix.split('>') as [RepId, RepId] : pairs.map(p => ({ p, w: w(p) })).sort((x, y) => x.w - y.w)[0].p
    const g = sets[Math.floor(Math.random() * sets.length)].i; return { a, b, g, i: Math.floor(Math.random() * 4), o: shuffle([0, 1, 2, 3], Math.random) }
  }, [gr, fix, n])
  const { a, b, i, o } = task, g = SETS[task.g], right = s !== null && o[s] === i, A = at ?? g.xs[1], go = () => { pick(null); setAt(null); next(n + 1) }
  const choose = (j: number) => { if (s !== null) return; pick(j); const ok = o[j] === i, k = key(a, b); me.set(x => { const r = x.reg[k] ?? [0, 0]; return { ...x, reg: { ...x.reg, [k]: [r[0] + (ok ? 1 : 0), r[1] + 1] } } }); if (!ok) setAt(differ(g, i, o[j])) }
  const wrong = s !== null && !right ? o[s] : null, d = wrong === null ? 0 : differ(g, i, wrong), Y = g.fs[i].f(A)
  return <div class="tool"><div class="two-c tt"><div class="col"><div class="row sp"><p class="tt-p"><b>{t(REP[a])}</b><Icon n="right" /><b>{t(REP[b])}</b></p><Seg v={gr} set={v => { setGr(v); go() }} label={tt('Sinf', 'Класс')} items={[[0, tt('Hammasi', 'Все')], [7, '7'], [8, '8'], [9, '9']]} /></div>
      <div class="tt-q" key={n}><View k={a} g={g} i={i} /></div><p class="qq">{b === 'w' ? tt('Qaysi vaziyat mos keladi?', 'Какая ситуация подходит?') : b === 't' ? tt('Qaysi jadval mos keladi?', 'Какая таблица подходит?') : b === 'f' ? tt('Qaysi formula mos keladi?', 'Какая формула подходит?') : tt('Qaysi grafik mos keladi?', 'Какой график подходит?')}</p>
      <div class={'opts' + (b === 'g' ? ' pics' : b === 'f' ? ' two' : '')}>{o.map((k, j) => <button type="button" key={n + '.' + j} class={'opt' + (s !== null ? k === i ? ' ok' : s === j ? ' no' : '' : '')} disabled={s !== null} onClick={() => choose(j)}><span class="opt-l">{s !== null && k === i ? <Icon n="check" s={18} /> : s === j ? <Icon n="x" s={18} /> : 'ABCD'[j]}</span><span><View k={b} g={g} i={k} mini /></span></button>)}</div>
      {s !== null ? <Say small pose={right ? 'iks_joy' : 'iks_think'} tone={right ? 'ok' : 'no'}>{right ? tt('To‘g‘ri. Pastda shu funksiyaning to‘rtala ko‘rinishi turibdi.', 'Верно. Ниже все четыре вида этой функции.') : <R x={T_(`$x = ${nf(d)}$ ni tekshiring: kerakli funksiyada $y = ${nf(g.fs[i].f(d))}$, siz tanlaganida $y = ${nf(g.fs[wrong!].f(d))}$.`, `Проверьте $x = ${nf(d)}$: у нужной функции $y = ${nf(g.fs[i].f(d))}$, у выбранной $y = ${nf(g.fs[wrong!].f(d))}$.`)} />} <button class="btn sm mt8" onClick={go}>{tt('Keyingisi', 'Дальше')}<Icon n="right" /></button></Say> : null}</div>
    <aside><h3>{tt('Tarjima xaritasi', 'Карта переводов')}</h3><p class="note mt8">{tt('Katak bosilsa, faqat shu tarjima mashq qilinadi.', 'Нажмите на клетку, чтобы тренировать только этот перевод.')}</p>
      <table class="tmap mt16"><thead><tr><td />{REPS.map(r => <th key={r} scope="col">{t(REP[r])}</th>)}</tr></thead><tbody>{REPS.map(r => <tr key={r}><th scope="row">{t(REP[r])}</th>{REPS.map(c => { if (c === r) return <td key={c} class="no" />; const k = key(r, c), v = st.reg[k], p = v ? Math.round(100 * v[0] / v[1]) : null; return <td key={c}><button type="button" class={(p === null ? '' : p >= 80 ? 'v3' : p >= 50 ? 'v2' : 'v1') + (fix === k ? ' on' : '') + (s === null && !fix && a === r && b === c ? ' cur' : '')} aria-pressed={fix === k} aria-label={`${t(REP[r])} → ${t(REP[c])}: ${p === null ? tt('hali yo‘q', 'пока нет') : p + '%'}`} onClick={() => { setFix(fix === k ? null : k); go() }}>{p === null ? '·' : p + '%'}</button></td> })}</tr>)}</tbody></table>
      {fix ? <button class="btn sm line mt16" onClick={() => { setFix(null); go() }}>{tt('Hammasini mashq qilish', 'Тренировать все')}</button> : <p class="note mt8">{tt('Sayt o‘zi sust tarjimalarni ko‘proq beradi.', 'Сайт сам чаще даёт слабые переводы.')}</p>}</aside></div>
    {s !== null ? <section class="four4 mt24"><div class="row sp"><h3>{tt('Bitta funksiya, to‘rt til', 'Одна функция, четыре языка')}</h3><div class="chips" role="group" aria-label="x">{g.xs.map(x => <button type="button" key={x} class={'chip' + (x === A ? ' on' : '')} aria-pressed={x === A} onClick={() => setAt(x)}><Fx f={`x = ${nf(x)}`} /></button>)}</div></div>
      <div class="four-g mt16"><div><h4>{t(REP.w)}</h4><View k="w" g={g} i={i} mini /><p class="mt8"><R x={T_(`$x = ${nf(A)}$ bo‘lsa, $y = ${nf(Y)}$`, `При $x = ${nf(A)}$ получаем $y = ${nf(Y)}$`)} /></p></div><div><h4>{t(REP.t)}</h4><View k="t" g={g} i={i} mini at={A} /></div><div><h4>{t(REP.f)}</h4><View k="f" g={g} i={i} mini /><p class="mt8"><Fx f={`f(${nf(A)}) = ${nf(Y)}`} /></p></div><div><h4>{t(REP.g)}</h4><View k="g" g={g} i={i} mini at={A} /></div></div></section> : null}</div>
}
