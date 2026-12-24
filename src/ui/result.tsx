import { t, tt } from '../i18n'
import { LEVELS } from '../config'
import { CRIT, type Crit } from '../data/items'
import { LEVEL_D } from '../data/method'
import { CRITS, type Level, type Score } from '../data/score'

export const levelName = (l: Level) => t(LEVEL_D.find(x => x.k === l)!.n)
/** four scales of one test; the ticks are the borders of the levels */
export function Scales({ v, tot }: { v: Record<Crit, number>; tot?: number }) {
  return <div class="scales" role="img" aria-label={CRITS.map(c => `${t(CRIT[c].n)} ${v[c]}%`).join(', ')}>{CRITS.map(c => <div key={c}><span>{t(CRIT[c].n)}</span><i><b style={`width:${v[c]}%`} /><u style={`left:${LEVELS.mid}%`} /><u style={`left:${LEVELS.high}%`} /></i><em>{v[c]}%</em></div>)}
    <div class="sc-ax" aria-hidden="true"><span>{tot !== undefined ? tt(`Umumiy ${tot}%`, `Всего ${tot}%`) : ''}</span><i><small style={`left:${LEVELS.mid / 2}%`}>{levelName('low')}</small><small style={`left:${(LEVELS.mid + LEVELS.high) / 2}%`}>{levelName('mid')}</small><small style={`left:${(LEVELS.high + 100) / 2}%`}>{levelName('high')}</small></i><em /></div></div>
}
export const scoreLine = (s: Score) => tt(`${s.n} ta to‘g‘ri javob, ${s.pct}%`, `Верных ответов: ${s.n}, это ${s.pct}%`)
