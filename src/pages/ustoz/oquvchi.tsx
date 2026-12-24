import { R as Rich, t, tt } from '../../i18n'
import { advise } from '../../data/advise'
import { errById, type ErrId } from '../../data/errors'
import { byId } from '../../data/thesaurus'
import { openOf, score, STG, torn, type Stg } from '../../data/score'
import { sheet, useCab } from '../../data/teach'
import { href } from '../../router'
import { Empty, Icon } from '../../ui/kit'
import { QR, siteUrl } from '../../ui/qr'
import { levelName, Scales } from '../../ui/result'
import { Thread } from '../../ui/thread'

const nm = (id: string) => { const n = byId[id].n; return { uz: n.uz.split(' (')[0].split(':')[0], ru: n.ru.split(' (')[0].split(':')[0] } }
/** report about one pupil: how every thread changed from test to test, and the next three steps */
export function Pupil({ cls, no }: { cls: string; no: number }) {
  const d = useCab(), T = ([0, 1, 2, 3] as Stg[]).map(s => sheet(d.res, cls, s).find(r => r.no === no)).filter(r => !!r), all = [...new Set(d.res.filter(r => r.cls === cls).map(r => r.no))].sort((a, b) => a - b), i = all.indexOf(no)
  const nav = <div class="flt noprint"><a class="crumb" href={href(`ustoz/tahlil/${cls}`)}><Icon n="left" s={18} />{tt(`${cls} sinfi tahlili`, `Анализ класса ${cls}`)}</a><span class="row">{i > 0 ? <a class="btn sm line" href={href(`ustoz/oquvchi/${cls}/${all[i - 1]}`)}><Icon n="left" s={18} />№ {all[i - 1]}</a> : null}{i >= 0 && i < all.length - 1 ? <a class="btn sm line" href={href(`ustoz/oquvchi/${cls}/${all[i + 1]}`)}>№ {all[i + 1]}<Icon n="right" s={18} /></a> : null}<button class="btn sm line" onClick={() => print()}><Icon n="print" s={18} />{tt('Chop etish', 'Печать')}</button></span></div>
  if (!T.length) return <>{nav}<Empty title={tt('Bu o‘quvchining natijasi yo‘q', 'У этого ученика нет результатов')} /></>
  const S = T.map(score), last = T[T.length - 1], tips = advise(last), errs = [...new Set(S.flatMap(torn))] as ErrId[], use = tips.slice(0, 4)
  return <>{nav}<h2 class="pup-h">{cls}, № {no}{d.demo ? <span class="demo-t">{tt('DEMO', 'ДЕМО')}</span> : null}</h2><p class="lead">{tt(`Oxirgi test: ${t(STG[last.s].n).toLowerCase()}, ${levelName(S[S.length - 1].level).toLowerCase()} daraja, tezaurus butunligi ${S[S.length - 1].tez}%.`, `Последний тест: ${t(STG[last.s].n).toLowerCase()}, ${levelName(S[S.length - 1].level).toLowerCase()} уровень, целостность тезауруса ${S[S.length - 1].tez}%.`)}</p>
    <div class={'pup-s n' + T.length}>{T.map((r, k) => <section key={r.s + r.day}><h3>{t(STG[r.s].n)} <small>{r.day.split('-').reverse().join('.')}</small></h3><Scales v={S[k].crit} tot={S[k].pct} /></section>)}</div>
    {errs.length ? <section class="cab-s"><h2>{tt('Iplar holati', 'Состояние нитей')}</h2><div class="scrx mt16"><table class="data pup-e"><thead><tr><th>{tt('Bog‘lanish', 'Связь')}</th><th>{tt('Xato', 'Ошибка')}</th>{T.map(r => <th key={r.s + r.day} class="n">{t(STG[r.s].n)}</th>)}</tr></thead><tbody>{errs.map(e => { const k = S[S.length - 1].errs[e] ?? 0; return <tr key={e}><td class="th"><Thread a={nm(errById[e].link[0])} b={nm(errById[e].link[1])} st={k >= 2 ? 'bad' : k === 1 ? 'weak' : 'ok'} /></td><td><a href={href('xato/' + e)}><Rich x={errById[e].n} /></a></td>{S.map((s, j) => <td key={j} class="n">{s.errs[e] ?? 0}<small> / {s.seen[e] ?? 0}</small></td>)}</tr> })}</tbody></table></div><p class="note mt8">{tt('Kasr: xatoga mos javoblar soni va shu xatoni ko‘rsata oladigan topshiriqlar soni.', 'Дробь: сколько ответов совпало с ошибкой и сколько заданий могли её показать.')}</p></section> : null}
    <section class="cab-s"><h2>{tt('Shaxsiy yo‘l', 'Личный маршрут')}</h2>{use.length ? <ol class="rt">{use.map((x, k) => <li key={k}><QR text={siteUrl('uz/' + x.go)} size={104} label={t(x.n)} /><div><a href={href(x.go)}><b><Rich x={x.n} /></b></a><p>{t(x.why)}</p></div></li>)}</ol> : <p class="mt8">{tt('Barcha bog‘lanishlar joyida.', 'Все связи на месте.')}</p>}</section>
    {T.some(r => r.open) ? <section class="cab-s"><h2>{tt('Ochiq javoblar', 'Открытые ответы')}</h2>{T.filter(r => r.open).map(r => <div class="opn-1" key={r.s + r.day}><p class="note"><Rich x={openOf(r.g, r.v).q} /></p><blockquote>{r.open}</blockquote>{r.os !== undefined && r.os !== null ? <p>{tt(`Ball: ${r.os} / 2`, `Балл: ${r.os} из 2`)}</p> : null}</div>)}</section> : null}</>
}
