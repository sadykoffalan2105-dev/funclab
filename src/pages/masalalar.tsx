import { useState } from 'preact/hooks'
import { t, tt } from '../i18n'
import { cityById, plu } from '../data/cities'
import { AREA, CTX, PROC, unitById, UNITS, type Area, type Proc, type Unit } from '../data/pisa'
import { pl } from '../data/items'
import { go, href } from '../router'
import { me } from '../state'
import { Empty, Head, Icon, Seg } from '../ui/kit'
import { COL, type Curve } from '../ui/plot'
import { unitPts, UnitView } from '../ui/unit'

/** the graph of the situation is its picture; units without a ready plot get theirs here */
const PIC: Record<string, { x: [number, number]; y: [number, number]; curves: Curve[]; pts?: { x: number; y: number; c?: string }[] }> = {
  samokat: { x: [0, 34], y: [0, 28], curves: [{ f: x => .8 * x }, { f: x => .6 * x + 5, c: COL.anor }], pts: [{ x: 25, y: 20, c: '#ffc02e' }] },
  robot: { x: [0, 5], y: [0, 1400], curves: [{ f: x => 1200 - 300 * x, to: 4 }], pts: [0, 1, 2, 3, 4].map(x => ({ x, y: 1200 - 300 * x })) },
  afrosiyob: { x: [0, 330], y: [0, 6], curves: [{ f: x => 344 / x, from: 60 }], pts: [{ x: 161, y: 344 / 161 }] },
  bekat: { x: [0, 14], y: [0, 26], curves: [{ f: x => Math.abs(x - 2) + Math.abs(x - 5) + Math.abs(x - 12), c: COL.main }], pts: [{ x: 5, y: 10 }] },
  skeyt: { x: [0, 20.4], y: [0, 235], curves: [{ f: x => x * (40 - 2 * x), to: 20 }], pts: [{ x: 10, y: 200 }] },
  orol: { x: [1956, 2018], y: [0, 74], curves: [{ f: pl([[1960, 67.5], [1971, 60.2], [1976, 55.7], [1989, 39.7], [2009, 7.1], [2014, 7]]) }], pts: ([[1960, 67.5], [1971, 60.2], [1976, 55.7], [1989, 39.7], [2009, 7.1], [2014, 7]] as const).map(([x, y]) => ({ x, y })) }
}
function Thumb({ u }: { u: Unit }) {
  const p = PIC[u.id] ?? u.plot!, W = 300, H = 158, m = 18, X = (x: number) => m + (x - p.x[0]) / (p.x[1] - p.x[0]) * (W - 2 * m), Y = (y: number) => H - m - (y - p.y[0]) / (p.y[1] - p.y[0]) * (H - 2 * m), ay = Y(Math.max(0, p.y[0])), ax = X(Math.max(0, p.x[0]))
  const path = (c: Curve) => { let s = '', on = false; const a = c.from ?? p.x[0], b = c.to ?? p.x[1]; for (let i = 0; i <= 140; i++) { const x = a + (b - a) * i / 140, y = c.f(x); if (!isFinite(y) || y > p.y[1] + 1e-6 || y < p.y[0] - 1e-6) { on = false; continue } s += (on ? 'L' : 'M') + X(x).toFixed(1) + ' ' + Y(y).toFixed(1); on = true } return s }
  return <svg class={'uth a-' + u.area} viewBox={`0 0 ${W} ${H}`} aria-hidden="true"><path d={`M${ax} ${m - 6}V${H - m + 6}M${m - 6} ${ay}H${W - m + 6}`} class="uax" />{p.curves?.map((c, i) => <path key={i} d={path(c)} fill="none" stroke={c.c ?? COL.main} stroke-width="5" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray={c.dash ? '10 9' : undefined} />)}{p.pts?.map((q, i) => <circle key={i} cx={X(q.x)} cy={Y(q.y)} r="6.500" fill={q.c ?? COL.anor} stroke="#fff" stroke-width="2.500" />)}</svg>
}
const AREAS = Object.keys(AREA) as Area[], PROCS = Object.keys(PROC) as Proc[], ALL = UNITS.reduce((s, u) => s + u.qs.length, 0), nProc = (p: Proc, L = UNITS) => L.reduce((s, u) => s + u.qs.filter(q => q.proc === p).length, 0)

function One({ u }: { u: Unit }) {
  const i = UNITS.indexOf(u), p = UNITS[i - 1], n = UNITS[i + 1]
  return <><header class="thead"><div class="wrap"><div class="row sp"><a class="crumb" href={href('masalalar')}><Icon n="left" s={18} />{tt('Barcha masalalar', 'Все задачи')}</a><button class="btn line sm noprint" onClick={() => print()}><Icon n="print" />{tt('Chop etish', 'Печать')}</button></div><h1>{t(u.n)}</h1><div class="row g6 mt16"><span class="tag">{tt(`${u.gr}-sinf`, `${u.gr} класс`)}</span><span class="tag">{t(AREA[u.area])}</span><span class="tag">{tt('Kontekst: ', 'Контекст: ')}{t(CTX[u.ctx]).toLowerCase()}</span></div></div></header>
    <div class="wrap tool-w"><UnitView key={u.id} id={u.id} /><nav class="row sp mt40 noprint">{p ? <a class="lnk" href={href('masalalar/' + p.id)}><Icon n="left" />{t(p.n)}</a> : <span />}<a class="lnk" href={href(`shahar/${u.city}/masala`)}>{tt('Shahar: ', 'Город: ')}{t(cityById[u.city].n)}</a>{n ? <a class="lnk" href={href('masalalar/' + n.id)}>{t(n.n)}<Icon n="right" /></a> : <span />}</nav></div></>
}
export default function Page({ path }: { path: string[]; q: URLSearchParams }) {
  const [g, setG] = useState<0 | 7 | 8 | 9>(0), [a, setA] = useState<Area | null>(null), st = me.use(), u = path[0] ? unitById[path[0]] : null
  if (path[0] && !u) return <Empty title={tt('Bunday masala yo‘q', 'Такой задачи нет')}><a class="btn" href={href('masalalar')}>{tt('Barcha masalalar', 'Все задачи')}</a></Empty>
  if (u) return <One u={u} key={u.id} />
  const L = UNITS.filter(x => (!g || x.gr === g) && (!a || x.area === a))
  return <><Head tone="sand" title={tt('PISA va amaliy masalalar', 'PISA и практические задачи')} sub={tt(`${UNITS.length} ta vaziyat, ${ALL} ta savol. Har birida ma’lumotni o‘qiysiz, model tuzasiz, hisoblaysiz va xulosa chiqarasiz.`, `${UNITS.length} ${plu(UNITS.length, 'ситуация', 'ситуации', 'ситуаций')}, ${ALL} ${plu(ALL, 'вопрос', 'вопроса', 'вопросов')}. В каждой нужно прочитать данные, составить модель, посчитать и сделать вывод.`)} />
    <div class="wrap sec-s"><div class="row sp mb24"><Seg v={g} set={setG} items={[[0, tt('Hammasi', 'Все')], [7, tt('7-sinf', '7 класс')], [8, tt('8-sinf', '8 класс')], [9, tt('9-sinf', '9 класс')]]} label={tt('Sinf', 'Класс')} /><div class="chips">{AREAS.map(x => <button type="button" key={x} class={'chip' + (a === x ? ' on' : '')} aria-pressed={a === x} onClick={() => setA(a === x ? null : x)}>{t(AREA[x])}</button>)}</div></div>
      {L.length ? <div class="ucards">{L.map(x => { const p = unitPts(x, st.unit[x.id]); return <a key={x.id} class="ucard" href={href('masalalar/' + x.id)}><Thumb u={x} /><span class="uc-t"><b>{t(x.n)}</b><small>{tt(`${x.gr}-sinf`, `${x.gr} класс`)}, {t(AREA[x.area]).toLowerCase()}</small></span>{p.n ? <span class="uc-p"><i style={`width:${p.got / p.all * 100}%`} /><em>{tt(`${p.got} / ${p.all} ball`, `${p.got} из ${p.all} баллов`)}</em></span> : <span class="uc-p no"><em>{tt(`${x.qs.length} ta savol`, `${x.qs.length} ${plu(x.qs.length, 'вопрос', 'вопроса', 'вопросов')}`)}</em></span>}</a> })}</div> : <Empty title={tt('Bu tanlovga mos masala yo‘q', 'Под этот выбор задач нет')}><button class="btn line" onClick={() => { setG(0); setA(null) }}>{tt('Hammasini ko‘rsatish', 'Показать все')}</button></Empty>}</div>
    <section class="sec aqua"><div class="wrap nb-pr"><div><h2>{tt('Raqamli ish daftari', 'Цифровая рабочая тетрадь')}</h2><p class="lead mt16">{tt('Tayyor sonlar yetarli emasmi? O‘zingiz o‘lchang: to‘p sakrashi, telefon zaryadi, mayatnik. Daftar modelni topishga yordam beradi, hisobotni esa chop etasiz.', 'Готовых чисел мало? Измерьте сами: отскок мяча, заряд телефона, маятник. Тетрадь поможет подобрать модель, а отчёт можно распечатать.')}</p></div><button class="btn turq big" onClick={() => go('daftar')}>{tt('Daftarni ochish', 'Открыть тетрадь')}<Icon n="right" /></button></div></section>
    <section class="sec"><div class="wrap"><h2>{tt('Masalalar nimani tekshiradi', 'Что проверяют задачи')}</h2><p class="lead mt16">{tt('Har bir savol matematik savodxonlikning to‘rt jarayonidan biriga tegishli. Masalalar mualliflik, OECD e’lon qilgan topshiriqlar emas.', 'Каждый вопрос относится к одному из четырёх процессов математической грамотности. Задачи авторские, это не задания ОЭСР.')}</p>
      <div class="scrx mt24"><table class="data spec"><thead><tr><th>{tt('Vaziyat', 'Ситуация')}</th><th>{tt('Sinf', 'Класс')}</th><th>{tt('Kontekst', 'Контекст')}</th>{PROCS.map(p => <th key={p} class="n">{t(PROC[p])}</th>)}</tr></thead>
        <tbody>{UNITS.map(x => <tr key={x.id}><td><a href={href('masalalar/' + x.id)}>{t(x.n)}</a></td><td>{x.gr}</td><td>{t(CTX[x.ctx])}</td>{PROCS.map(p => { const n = nProc(p, [x]); return <td key={p} class="n">{n || ''}</td> })}</tr>)}<tr class="tot"><td colSpan={3}>{tt('Jami', 'Всего')}</td>{PROCS.map(p => <td key={p} class="n">{nProc(p)}</td>)}</tr></tbody></table></div></div></section></>
}
