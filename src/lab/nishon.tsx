import { useMemo, useState } from 'preact/hooks'
import { t, tt } from '../i18n'
import { FAMS, type FamId } from '../math/fn'
import { Fx } from '../ui/formula'
import { Icon, Say, seen, Seg } from '../ui/kit'
import { me } from '../state'
import { randomTargets, Target } from './target'
import type { ToolP } from './common'

/** Free game with the dashed graph: five random targets, the record is the smallest number of moves. */
export default function Nishon({ done, par }: ToolP) {
  const f0 = (par?.get('f') ?? 'lin') as FamId, [fam, setF] = useState<FamId>(FAMS.some(f => f.id === f0) ? f0 : 'lin'), [lvl, setL] = useState(1), [seed, again] = useState(0), [mv, add] = useState<number[]>([]), [end, fin] = useState(false); const list = useMemo(() => randomTargets(fam, lvl), [fam, lvl, seed]), key = `nishon.${fam}.${lvl}`, best = me.use().best[key], sum = mv.reduce((a, b) => a + (b || 0), 0)
  const reset = (fn: () => void) => { fn(); add([]); fin(false) }
  const finish = () => { fin(true); const s = mv.reduce((a, b) => a + (b || 0), 0); me.set(x => ({ ...x, best: { ...x.best, [key]: Math.min(x.best[key] ?? 1e9, s) } })); done?.() }
  return <div class="tool"><div class="chips fams">{FAMS.map(x => <button type="button" key={x.id} class={'chip' + (x.id === fam ? ' on' : '')} ref={x.id === fam ? seen : undefined} aria-pressed={x.id === fam} title={t(x.name)} onClick={() => reset(() => setF(x.id))}><Fx f={x.gen.replace(/\\t\{\w\}\{([^}]*)\}/g, '$1')} /></button>)}</div>
    <div class="row sp"><Seg v={lvl} set={v => reset(() => setL(v))} label={tt('Daraja', 'Уровень')} items={[[1, tt('Bitta parametr', 'Один параметр')], [2, tt('Ikkita', 'Два')], [3, tt('Hammasi', 'Все')]]} />{best ? <span class="tag saf">{tt(`Rekord: ${best} harakat`, `Рекорд, ходов: ${best}`)}</span> : null}</div>
    <Target key={fam + lvl + seed} fam={fam} list={list} onStep={(i, m) => add(a => { const c = a.slice(); c[i] = m; return c })} onDone={finish} />
    {end ? <Say pose="iks_joy" tone="ok"><b>{tt(`Beshta nishon, ${sum} harakat.`, `Пять мишеней, ходов: ${sum}.`)}</b> {tt('Avval grafikdan o‘qib, keyin surilsa, harakat kamroq ketadi.', 'Если сначала прочитать график, а потом двигать, ходов уйдёт меньше.')} <button class="btn sm" onClick={() => reset(() => again(seed + 1))}><Icon n="redo" s={18} />{tt('Yangi nishonlar', 'Новые мишени')}</button></Say> : null}</div>
}
