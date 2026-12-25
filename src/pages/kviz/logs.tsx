import { useState } from 'preact/hooks'
import { t, tt } from '../../i18n'
import { errById } from '../../data/errors'
import { byId } from '../../data/thesaurus'
import { topicName } from '../../live/game'
import { logs } from '../../live/log'
import { href } from '../../router'
import { Thread } from '../../ui/thread'

/** played quizzes: numbers only, nicknames are never kept */
export function Logs({ max = 6 }: { max?: number }) {
  const L = logs.use().list, [all, set] = useState(false)
  return <><ul class="kv-ll">{(all ? L : L.slice(0, max)).map(x => { const n = x.qs.reduce((s, q) => s + q.n, 0), ok = x.qs.reduce((s, q) => s + q.ok, 0), p = n ? Math.round(100 * ok / n) : 0
    return <li key={x.id}><div><b>{t(topicName(x.topic))}</b><span>{x.day.split('-').reverse().join('.')}{x.round > 1 ? tt(`, ${x.round}-raund`, `, раунд ${x.round}`) : ''}</span></div><p><b>{p}%</b><span>{tt(`${x.n} o‘quvchi, ${x.qs.length} savol`, `учеников: ${x.n}, вопросов: ${x.qs.length}`)}</span></p><div class="kv-lt">{x.errs.slice(0, 2).map(([e, k]) => <a key={e} href={href('xato/' + e)}><Thread a={byId[errById[e].link[0]].n} b={byId[errById[e].link[1]].n} st="bad" /><i>{k}</i></a>)}{x.errs.length ? null : <span class="tag ok">{tt('iplar butun', 'нити целы')}</span>}</div></li> })}</ul>
    {L.length > max && !all ? <button type="button" class="btn sm line mt16" onClick={() => set(true)}>{tt('Hammasi', 'Показать все')}</button> : null}</>
}
