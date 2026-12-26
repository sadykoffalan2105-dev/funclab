import { useState } from 'preact/hooks'
import { t, tt, type T } from '../i18n'
import { cityById, plu } from '../data/cities'
import { AREA, CTX, PROC, unitById, UNITS, type Area, type Proc, type Unit } from '../data/pisa'
import { go, href } from '../router'
import { me } from '../state'
import { Film } from '../ui/film'
import { Empty, Icon, Seg } from '../ui/kit'
import { SHOT, Story } from '../ui/story'
import { unitPts, UnitView } from '../ui/unit'

const AREAS = Object.keys(AREA) as Area[], PROCS = Object.keys(PROC) as Proc[], ALL = UNITS.reduce((s, u) => s + u.qs.length, 0), nProc = (p: Proc, L = UNITS) => L.reduce((s, u) => s + u.qs.filter(q => q.proc === p).length, 0)
const SAY: Record<Proc, T> = {
  form: { uz: 'Hikoyani funksiya tiliga o‘girish', ru: 'Перевести рассказ на язык функций' }, use: { uz: 'Formula, jadval yoki grafik yordamida hisoblash', ru: 'Посчитать по формуле, таблице или графику' },
  int: { uz: 'Son hayotda nimani bildirishini aytish', ru: 'Сказать, что число значит в жизни' }, rea: { uz: 'Xulosani asoslash va tekshirish', ru: 'Обосновать вывод и проверить его' }
}
const grade = (u: Unit) => tt(`${u.gr}-sinf`, `${u.gr} класс`)

function One({ u }: { u: Unit }) {
  const i = UNITS.indexOf(u), p = UNITS[i - 1], n = UNITS[i + 1]
  return <><Story u={u} h="h1" full><a class="crumb" href={href('masalalar')}><Icon n="left" s={18} />{tt('Barcha masalalar', 'Все задачи')}</a></Story>
    <div class="wrap tool-w mt24"><UnitView key={u.id} id={u.id} /><nav class="row sp mt40 noprint">{p ? <a class="lnk" href={href('masalalar/' + p.id)}><Icon n="left" />{t(p.n)}</a> : <span />}<a class="lnk" href={href(`shahar/${u.city}/masala`)}>{tt('Shahar: ', 'Город: ')}{t(cityById[u.city].n)}</a><button class="lnk" onClick={() => print()}><Icon n="print" />{tt('Chop etish', 'Печать')}</button>{n ? <a class="lnk" href={href('masalalar/' + n.id)}>{t(n.n)}<Icon n="right" /></a> : <span />}</nav></div></>
}

/** the first screen: one situation after another, the first is the one the pupil has not opened yet */
function Front() {
  const st = me.get(), [i, set] = useState(() => Math.max(0, UNITS.findIndex(u => !unitPts(u, st.unit[u.id]).n))), u = UNITS[i], N = UNITS.length, flip = (d: number) => () => set((i + d + N) % N)
  return <section class={'story full front ar-' + u.area}><Film key={u.id} id={'task_' + u.id} at={SHOT[u.id]} ctl c="story-p" /><div class="wrap"><div class="story-t"><h1>{tt('PISA va amaliy masalalar', 'PISA и практические задачи')}</h1>
    <p class="lead">{tt(`${N} ta hayotiy vaziyat, ${ALL} ta savol. Ma’lumotni o‘qing, model tuzing, hisoblang va xulosa chiqaring.`, `${N} ${plu(N, 'ситуация', 'ситуации', 'ситуаций')} из жизни, ${ALL} ${plu(ALL, 'вопрос', 'вопроса', 'вопросов')}. Прочитайте данные, составьте модель, посчитайте и сделайте вывод.`)}</p>
    <div class="front-n" key={u.id}><small>{i + 1} / {N}</small><b>{t(u.n)}</b><span>{t(u.hook)}</span></div>
    <div class="row g10"><a class="btn wh" href={href('masalalar/' + u.id)}>{tt('Yechish', 'Решать')}<Icon n="right" /></a><button type="button" class="front-b" aria-label={tt('Oldingi vaziyat', 'Предыдущая ситуация')} onClick={flip(-1)}><Icon n="left" /></button><button type="button" class="front-b" aria-label={tt('Keyingi vaziyat', 'Следующая ситуация')} onClick={flip(1)}><Icon n="right" /></button></div></div></div></section>
}

export default function Page({ path }: { path: string[]; q: URLSearchParams }) {
  const [g, setG] = useState<0 | 7 | 8 | 9>(0), [a, setA] = useState<Area | null>(null), st = me.use(), u = path[0] ? unitById[path[0]] : null
  if (path[0] && !u) return <Empty title={tt('Bunday masala yo‘q', 'Такой задачи нет')}><a class="btn" href={href('masalalar')}>{tt('Barcha masalalar', 'Все задачи')}</a></Empty>
  if (u) return <One u={u} key={u.id} />
  const L = UNITS.filter(x => (!g || x.gr === g) && (!a || x.area === a))
  return <><Front />
    <div class="wrap sec-s"><div class="row sp mb24"><Seg v={g} set={setG} items={[[0, tt('Hammasi', 'Все')], [7, tt('7-sinf', '7 класс')], [8, tt('8-sinf', '8 класс')], [9, tt('9-sinf', '9 класс')]]} label={tt('Sinf', 'Класс')} /><div class="chips">{AREAS.map(x => <button type="button" key={x} class={'chip' + (a === x ? ' on' : '')} aria-pressed={a === x} onClick={() => setA(a === x ? null : x)}><i class={'ar-d ar-' + x} />{t(AREA[x])}</button>)}</div></div>
      {L.length ? <div class="room-g">{L.map(x => { const p = unitPts(x, st.unit[x.id]); return <a key={x.id} class={'room ar-' + x.area + (L.length === UNITS.length && x === UNITS[UNITS.length - 1] ? ' big' : '')} href={href('masalalar/' + x.id)}><Film id={'task_' + x.id} at={SHOT[x.id]} /><span class="room-t"><b>{t(x.n)}</b><span>{t(x.hook)}</span>{p.n ? <i class="room-b" style={`--w:${p.got / p.all * 100}%`} /> : null}<small>{grade(x)}{p.n ? tt(`, ${p.got} / ${p.all} ball`, `, ${p.got} из ${p.all} баллов`) : ''}<Icon n="right" /></small></span></a> })}</div> : <Empty title={tt('Bu tanlovga mos masala yo‘q', 'Под этот выбор задач нет')}><button class="btn line" onClick={() => { setG(0); setA(null) }}>{tt('Hammasini ko‘rsatish', 'Показать все')}</button></Empty>}</div>
    <section class="sec aqua"><div class="wrap nb-pr"><div><h2>{tt('Raqamli ish daftari', 'Цифровая рабочая тетрадь')}</h2><p class="lead mt16">{tt('Tayyor sonlar yetarli emasmi? O‘zingiz o‘lchang: to‘p sakrashi, telefon zaryadi, mayatnik. Daftar modelni topishga yordam beradi, hisobotni esa chop etasiz.', 'Готовых чисел мало? Измерьте сами: отскок мяча, заряд телефона, маятник. Тетрадь поможет подобрать модель, а отчёт можно распечатать.')}</p></div><button class="btn turq big" onClick={() => go('daftar')}>{tt('Daftarni ochish', 'Открыть тетрадь')}<Icon n="right" /></button></div></section>
    <section class="sec"><div class="wrap"><h2>{tt('Masalalar nimani tekshiradi', 'Что проверяют задачи')}</h2><p class="lead mt16">{tt('Har bir savol matematik savodxonlikning to‘rt jarayonidan biriga tegishli. Masalalar mualliflik, OECD e’lon qilgan topshiriqlar emas.', 'Каждый вопрос относится к одному из четырёх процессов математической грамотности. Задачи авторские, это не задания ОЭСР.')}</p>
      <ul class="prb mt24">{PROCS.map((p, i) => <li key={p} class={'pr' + i} style={`--n:${nProc(p)}`}><b>{nProc(p)}</b><strong>{t(PROC[p])}</strong><span>{t(SAY[p])}</span></li>)}</ul>
      <details class="fold mt24"><summary>{tt('Jadval: har bir vaziyatda nechta savol bor', 'Таблица: сколько вопросов в каждой ситуации')}</summary><div class="scrx mt16"><table class="data spec"><thead><tr><th>{tt('Vaziyat', 'Ситуация')}</th><th>{tt('Sinf', 'Класс')}</th><th>{tt('Kontekst', 'Контекст')}</th>{PROCS.map(p => <th key={p} class="n">{t(PROC[p])}</th>)}</tr></thead>
        <tbody>{UNITS.map(x => <tr key={x.id}><td><a href={href('masalalar/' + x.id)}>{t(x.n)}</a></td><td>{x.gr}</td><td>{t(CTX[x.ctx])}</td>{PROCS.map(p => { const n = nProc(p, [x]); return <td key={p} class="n">{n || ''}</td> })}</tr>)}<tr class="tot"><td colSpan={3}>{tt('Jami', 'Всего')}</td>{PROCS.map(p => <td key={p} class="n">{nProc(p)}</td>)}</tr></tbody></table></div></details></div></section></>
}
