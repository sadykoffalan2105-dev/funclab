import { useMemo, useState } from 'preact/hooks'
import { R as Rich, t, tt } from '../../i18n'
import { groupTask } from '../../data/advise'
import { cityById } from '../../data/cities'
import { errById } from '../../data/errors'
import { CRIT, TESTS } from '../../data/items'
import { CRITS, openOf, score, STG, torn, type Res, type Stg } from '../../data/score'
import { errRows, groups, itemRows, levels, meanCrit, putRes, sheet, useCab, weakTopic, type Group } from '../../data/teach'
import { mean } from '../../math/stats'
import { go, href } from '../../router'
import { ErrMatrix, Fig, LevelBars, MatrixLegend } from '../../ui/charts'
import { copyText, Empty, Icon, Meter, Seg } from '../../ui/kit'
import { siteUrl } from '../../ui/qr'
import { levelName, Scales } from '../../ui/result'

const plain = (s: string) => s.replace(/\$([^$]*)\$/g, '$1').replace(/\\[a-z]+/g, '')
const Nums = ({ no, cls, small }: { no: number[]; cls: string; small?: boolean }) => <div class={'nums' + (small ? ' sm' : '')}>{no.map(n => <a key={n} href={href(`ustoz/oquvchi/${cls}/${n}`)}>{n}</a>)}</div>

function Groups({ R, cls }: { R: Res[]; cls: string }) {
  const city = weakTopic(R), task = (g: Group) => g.e ? errById[g.e].mission : city && g.L ? groupTask(city, g.L) : null, to = (g: Group) => g.e ? 'xato/' + g.e : city ? `shahar/${city}/${g.L === 'low' ? 'lab' : 'masala'}` : 'masalalar', name = (g: Group) => g.e ? t(errById[g.e].n) : tt(`Barqaror xato yo‘q, ${levelName(g.L!).toLowerCase()} daraja`, `Без устойчивых ошибок, ${levelName(g.L!).toLowerCase()} уровень`)
  return <ul class="grps">{groups(R).map(g => <li key={g.e ?? g.L} class={g.e ? 'e' : ''}><h3><Rich x={name(g)} /></h3><Nums no={g.no} cls={cls} />{task(g) ? <p><Rich x={task(g)!} /></p> : null}<div class="row"><a class="btn sm line" href={href(to(g))}>{g.e ? tt('Tuzatish zanjiri', 'Цепочка исправления') : tt('Topshiriq', 'Задание')}</a><button class="btn sm line" onClick={() => copyText(`№ ${g.no.join(', ')}. ${plain(name(g))}.${task(g) ? ' ' + plain(t(task(g)!)) : ''} ${siteUrl('uz/' + to(g))}`)}><Icon n="copy" s={18} />{tt('Guruhga yuborish uchun', 'Скопировать для группы')}</button></div></li>)}</ul>
}

/** open answers are read by the teacher: the criterion stands beside them */
function Open({ R, ro }: { R: Res[]; ro: boolean }) {
  const V = [...new Set(R.map(r => r.v % 3))].sort(), pts = (r: Res) => <div class="pts" role="group" aria-label={tt(`№ ${r.no}, ball`, `№ ${r.no}, баллы`)}>{[0, 1, 2].map(k => <button key={k} type="button" disabled={ro} class={r.os === k ? 'on' : ''} aria-pressed={r.os === k} onClick={() => putRes({ ...r, os: r.os === k ? null : k })}>{k}</button>)}</div>
  return <div class="opn">{V.map(v => { const q = openOf(R[0].g, v), S = R.filter(r => r.v % 3 === v); return <section key={v}><h3><Rich x={q.q} /></h3><p class="crk"><Rich x={q.key} /></p>{S.some(r => r.open) ? <ul>{S.filter(r => r.open).map(r => <li key={r.no}><b>№ {r.no}</b><p>{r.open}</p>{pts(r)}</li>)}</ul> : null}{S.some(r => !r.open) ? <><p class="note mt8">{ro ? tt('Demo: javob matni yo‘q, faqat ball.', 'Демо: текста ответов нет, только баллы.') : tt('Matn kelmagan yoki qog‘ozda yozilgan:', 'Текста нет или он написан на бумаге:')}</p><ul class="opn-g">{S.filter(r => !r.open).map(r => <li key={r.no}><b>№ {r.no}</b>{pts(r)}</li>)}</ul></> : null}</section> })}</div>
}

function Pupils({ R, cls }: { R: Res[]; cls: string }) {
  const [by, set] = useState<'no' | 'pct' | 'tez'>('no'), S = [...R].sort((a, b) => by === 'no' ? a.no - b.no : score(a)[by] - score(b)[by] || a.no - b.no), H = ({ k, n }: { k: 'no' | 'pct' | 'tez'; n: string }) => <button type="button" class="srt" aria-pressed={by === k} onClick={() => set(k)}>{n}{by === k ? <Icon n="down" s={14} /> : null}</button>
  return <div class="scrx"><table class="data pup"><thead><tr><th><H k="no" n="№" /></th><th class="n"><H k="pct" n={tt('Ball', 'Балл')} /></th><th>{tt('Daraja', 'Уровень')}</th>{CRITS.map(c => <th class="n" key={c}>{t(CRIT[c].s)}</th>)}<th class="n"><H k="tez" n={tt('Tezaurus', 'Тезаурус')} /></th><th class="n">{tt('Motivatsiya', 'Мотивация')}</th><th class="n">{tt('Ochiq', 'Открытый')}</th><th>{tt('Birinchi uzilgan ip', 'Первая порванная нить')}</th></tr></thead><tbody>{S.map(r => { const s = score(r), e = torn(s).find(x => s.errs[x]! >= 2); return <tr key={r.no}><td><a href={href(`ustoz/oquvchi/${cls}/${r.no}`)}>{r.no}</a></td><td class="n"><b>{s.pct}%</b></td><td>{levelName(s.level)}</td>{CRITS.map(c => <td class="n" key={c}>{s.crit[c]}%</td>)}<td class="n">{s.tez}%</td><td class="n">{s.mot === null ? '' : s.mot + '%'}</td><td class="n">{r.os ?? ''}</td><td>{e ? <Rich x={errById[e].n} /> : ''}</td></tr> })}</tbody></table></div>
}

export function Analysis({ path }: { path: string[] }) {
  const d = useCab(), c = d.cls.find(x => x.id === path[0]) ?? d.cls.find(x => d.res.some(r => r.cls === x.id)) ?? d.cls[0], has = (k: Stg) => !!c && d.res.some(r => r.cls === c.id && r.s === k), s = (path[1] !== undefined ? +path[1] : ([0, 1, 2, 3] as Stg[]).filter(has).pop() ?? 0) as Stg
  const R = useMemo(() => c ? sheet(d.res, c.id, s) : [], [d.res, c?.id, s])
  if (!c) return <Empty title={tt('Hali sinf yo‘q', 'Классов пока нет')}><a class="btn" href={href('ustoz')}>{tt('Sinf qo‘shish', 'Добавить класс')}</a></Empty>
  const flt = <div class="flt noprint"><Seg v={c.id} set={id => go(`ustoz/tahlil/${id}/${s}`)} items={d.cls.map(x => [x.id, x.id])} label={tt('Sinf', 'Класс')} /><Seg v={s} set={k => go(`ustoz/tahlil/${c.id}/${k}`)} items={([0, 1, 2, 3] as Stg[]).map(k => [k, t(STG[k].n)])} label={tt('Bosqich', 'Этап')} /><button class="btn sm line" onClick={() => print()} disabled={!R.length}><Icon n="print" s={18} />{tt('Chop etish', 'Печать')}</button></div>
  if (!R.length) return <>{flt}<Empty title={tt('Bu test bo‘yicha natija yo‘q', 'За этот тест результатов нет')}><a class="btn" href={href('ustoz/kiritish')}>{tt('Natija kiritish', 'Ввести результаты')}</a></Empty></>
  const S = R.map(score), rows = errRows(R), L = levels(R), old = s ? sheet(d.res, c.id, 0).filter(r => R.some(x => x.no === r.no)) : [], was = old.length > 2 ? Math.round(mean(old.map(r => score(r).pct))) : null, mot = S.map(x => x.mot).filter((x): x is number => x !== null), stable = rows.filter(x => x.two.length), top = stable[0], items = itemRows(R)
  return <>{flt}<h2 class="pr">{c.id}, {t(STG[s].n)}</h2>
    <div class="kpi"><div><b>{R.length}<small> / {c.n}</small></b><span>{tt('o‘quvchi yozdi', 'учеников написали')}</span></div><div><b>{Math.round(mean(S.map(x => x.pct)))}%</b><span>{tt('o‘rtacha natija', 'средний результат')}{was !== null ? tt(`, boshida ${was}%`, `, вначале ${was}%`) : ''}</span></div><div><b>{Math.round(mean(S.map(x => x.tez)))}%</b><span>{tt('tezaurus butunligi', 'целостность тезауруса')}</span></div>{mot.length ? <div><b>{Math.round(mean(mot))}%</b><span>{tt('motivatsiya', 'мотивация')}</span></div> : null}</div>
    <Fig demo={d.demo} n={top ? <Rich x={{ uz: `Ko‘pchilikda bir xil ip uzilgan: «${errById[top.e].n.uz}», ${top.two.length} o‘quvchi`, ru: `Чаще всего порвана одна и та же нить: «${errById[top.e].n.ru}», учеников: ${top.two.length}` }} /> : tt('Barqaror xato topilmadi', 'Устойчивых ошибок нет')} sub={tt('Qatorlar — xatolar, ustunlar — o‘quvchilar raqami. Raqam yoki xato ustiga bosing.', 'Строки — это ошибки, столбцы — номера учеников. Нажмите на номер или на ошибку.')} legend={<MatrixLegend />}><ErrMatrix R={R} rows={rows} link={no => href(`ustoz/oquvchi/${c.id}/${no}`)} /></Fig>
    <section class="cab-s"><h2>{tt('Keyingi dars uchun guruhlar', 'Группы на следующий урок')}</h2><p class="mt8">{tt('Guruhlar baho bo‘yicha emas, birinchi uzilgan ip bo‘yicha tuzilgan: har biriga o‘z topshirig‘i.', 'Группы составлены не по отметкам, а по первой порванной нити: у каждой своё задание.')}</p><Groups R={R} cls={c.id} /></section>
    <div class="g2 cab-s"><section><h2>{tt('Mezonlar', 'Критерии')}</h2><div class="mt16"><Scales v={meanCrit(R)} /></div></section><section><h2>{tt('Darajalar', 'Уровни')}</h2><div class="mt16"><LevelBars rows={[{ n: c.id, v: [L.low.length, L.mid.length, L.high.length] }]} /></div><div class="lv-n">{(['high', 'mid', 'low'] as const).map(l => <div key={l}><span>{levelName(l)}</span><Nums no={L[l]} cls={c.id} small /></div>)}</div></section></div>
    <section class="cab-s"><h2>{tt('Topshiriqlar', 'Задания')}</h2><div class="scrx mt16"><table class="data itm"><thead><tr><th>№</th><th>{tt('Mavzu', 'Тема')}</th><th>{tt('Mezon', 'Критерий')}</th><th>{tt('To‘g‘ri javoblar', 'Верные ответы')}</th><th>{tt('Eng ko‘p uchragan xato', 'Самая частая ошибка')}</th></tr></thead><tbody>{items.map(x => <tr key={x.id}><td>{x.i + 1}</td><td>{t(cityById[x.city].n)}</td><td>{t(CRIT[x.crit].s)}</td><td><span class="itm-p"><Meter v={100 * x.p} c="#1f49b6" label={`№ ${x.i + 1}`} /><b>{Math.round(100 * x.p)}%</b></span></td><td>{x.top ? <><a href={href('xato/' + x.top)}><Rich x={errById[x.top].n} /></a> <small>{x.topN}</small></> : ''}</td></tr>)}</tbody></table></div></section>
    <section class="cab-s"><h2>{tt('Ochiq savol', 'Открытый вопрос')}</h2><p class="mt8">{tt('Bu javoblarni faqat ustoz baholay oladi: 0, 1 yoki 2 ball.', 'Эти ответы может оценить только учитель: 0, 1 или 2 балла.')}</p><Open R={R} ro={d.demo} /></section>
    <section class="cab-s"><h2>{tt('O‘quvchilar', 'Ученики')}</h2><Pupils R={R} cls={c.id} /><p class="note mt8">{tt(`Test: ${TESTS[c.g].length} ta savol, har bir mezondan 4 tadan.`, `Тест: ${TESTS[c.g].length} вопросов, по 4 на каждый критерий.`)}</p></section></>
}
