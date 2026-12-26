import { useEffect, useRef, useState } from 'preact/hooks'
import { t, tt, T_, type T } from '../i18n'
import { cleanCls, findCodes } from '../data/code'
import { score, STG, type Res, type Stg } from '../data/score'
import { addRes, demoOn, dropCls, putCls, putRes, sheet, useCab, type Added, type Cls, type Grp } from '../data/teach'
import type { Grade } from '../data/items'
import { go, href, swap } from '../router'
import { Tips } from '../ui/charts'
import { copyText, Icon, Meter, Modal, Seg } from '../ui/kit'
import { QR, siteUrl } from '../ui/qr'
import { Input } from './ustoz/kiritish'
import { Analysis } from './ustoz/tahlil'
import { Experiment } from './ustoz/tajriba'
import { Print } from './ustoz/chop'
import { Data } from './ustoz/malumot'
import { Pupil } from './ustoz/oquvchi'
import { Quizzes } from './ustoz/viktorina'

const TABS: [string, T][] = [['', T_('Sinflar', 'Классы')], ['kiritish', T_('Natija kiritish', 'Ввод результатов')], ['tahlil', T_('Sinf tahlili', 'Анализ класса')], ['viktorina', T_('Jonli viktorina', 'Живой квиз')], ['tajriba', T_('Tajriba', 'Эксперимент')], ['chop', T_('Chop etish', 'Печать')], ['malumot', T_('Ma’lumotlar', 'Данные')]]
export const GRP: [Grp, T][] = [['e', T_('Tajriba guruhi', 'Экспериментальная')], ['c', T_('Nazorat guruhi', 'Контрольная')], ['', T_('Tajribada emas', 'Не в эксперименте')]]
export const who = (r: Pick<Res, 'cls' | 'no'>) => `${r.cls}, № ${r.no}`

/** what happened with the results that came by a link or were pasted */
export function Report({ a, bad }: { a: Added; bad?: number }) {
  const [conf, set] = useState(a.conf); useEffect(() => set(a.conf), [a])
  return <div class="rep" role="status"><p><b>{a.add.length ? tt(`Qo‘shildi: ${a.add.length}.`, `Добавлено: ${a.add.length}.`) : tt('Yangi natija yo‘q.', 'Новых результатов нет.')}</b> {a.add.length === 1 ? `${who(a.add[0])}, ${t(STG[a.add[0].s].n).toLowerCase()}, ${score(a.add[0]).n} / 16. ` : ''}{a.dup ? tt(`Avval bor edi: ${a.dup}. `, `Уже были: ${a.dup}. `) : ''}{bad ? tt(`Buzilgan kod: ${bad}, o‘quvchidan qayta so‘rang.`, `Повреждённых кодов: ${bad}, запросите их ещё раз.`) : ''}</p>
    {conf.map(r => <p class="rep-c" key={who(r) + r.s}><span>{tt(`${who(r)}: bu test uchun boshqa natija saqlangan. Birinchisi qoldirildi.`, `${who(r)}: за этот тест уже есть другой результат. Оставлен первый.`)}</span><button class="btn sm line" onClick={() => { putRes(r); set(conf.filter(x => x !== r)) }}>{tt('Yangisiga almashtirish', 'Заменить новым')}</button></p>)}</div>
}

function AddClass({ first }: { first?: boolean }) {
  const [id, setId] = useState(''), [g, setG] = useState<Grade>(7), [t0, setT] = useState<Grp>(''), [n, setN] = useState('25'), k = +n
  return <form class="cadd" onSubmit={e => { e.preventDefault(); if (!id || !(k >= 1 && k <= 60)) return; putCls({ id, g, t: t0, n: k }); setId('') }}><h2>{first ? tt('Birinchi sinfni qo‘shing', 'Добавьте первый класс') : tt('Sinf qo‘shish', 'Добавить класс')}</h2><div class="cadd-f">
    <label class="fld"><span>{tt('Sinf kodi', 'Код класса')}</span><input class="inp" value={id} maxLength={10} placeholder="7A" autoComplete="off" onInput={e => setId(cleanCls((e.target as HTMLInputElement).value))} /></label>
    <div class="fld"><span>{tt('Sinf', 'Класс')}</span><Seg v={g} set={setG} items={[[7, '7'], [8, '8'], [9, '9']]} label={tt('Sinf', 'Класс')} /></div>
    <label class="fld"><span>{tt('O‘quvchilar soni', 'Сколько учеников')}</span><input class="inp" inputMode="numeric" maxLength={2} value={n} onInput={e => setN((e.target as HTMLInputElement).value.replace(/\D/g, ''))} /></label>
    <label class="fld"><span>{tt('Guruh', 'Группа')}</span><select class="inp" value={t0} onChange={e => setT((e.target as HTMLSelectElement).value as Grp)}>{GRP.map(([k, x]) => <option key={k} value={k}>{t(x)}</option>)}</select></label>
    <button class="btn" type="submit" disabled={!id}>{tt('Qo‘shish', 'Добавить')}</button></div></form>
}

/** link and QR of a control test for the whole class: shown on the board */
function Link({ c, close }: { c: Cls; close: () => void }) {
  const [s, set] = useState<Stg>(0), url = siteUrl(`uz/diagnostika?g=${c.g}&c=${c.id}&s=${s}`)
  return <Modal open close={close} wide title={tt(`${c.id} sinfi uchun havola`, `Ссылка для класса ${c.id}`)}><Seg v={s} set={setS => set(setS)} items={([0, 1, 2, 3] as Stg[]).map(k => [k, t(STG[k].n)])} label={tt('Bosqich', 'Этап')} /><div class="lnk-m"><QR text={url} size={340} label={tt('Test havolasi', 'Ссылка на тест')} /><div><ol class="stp"><li>{tt('Kodni doskada ko‘rsating yoki havolani guruhga yuboring.', 'Покажите код на доске или отправьте ссылку в группу класса.')}</li><li>{tt('O‘quvchi jurnaldagi raqamini yozadi, variantni dastur tanlaydi: qo‘shnilarda variant har xil.', 'Ученик вводит номер по журналу, вариант выбирает программа: у соседей варианты разные.')}</li><li>{tt('Oxirida u natija kodini ko‘rsatadi yoki yuboradi.', 'В конце он показывает или отправляет код результата.')}</li></ol><p class="url">{url}</p><button class="btn" onClick={() => copyText(url)}><Icon n="copy" />{tt('Havoladan nusxa olish', 'Скопировать ссылку')}</button></div></div></Modal>
}

/** where else a teacher may go from here */
const MORE: { c: string; img: string; go: string; n: T; d: T; k: T }[] = [
  { c: 'g-a', img: 'kviz', go: 'kviz', n: T_('QR kodli jonli viktorina', 'Живой квиз по QR-коду'), d: T_('Sinf telefondan taxallus bilan kiradi, dronlar javoblardan grafik yasaydi.', 'Класс входит с телефонов по нику, а дроны строят график из ответов.'), k: T_('Boshlash', 'Начать') },
  { c: 'g-b', img: 'idea_2', go: 'ustoz/tahlil', n: T_('Sinfning uzilgan iplari', 'Порванные нити класса'), d: T_('Qaysi bog‘lanish uzilgan, kimda va darsda nima qilish kerak.', 'Какая связь порвана, у кого и что с этим делать на уроке.'), k: T_('Tahlilni ochish', 'Открыть анализ') },
  { c: 'g-c', img: 'city_samarqand_s', go: 'metodika/dars', n: T_('To‘qqizta dars ishlanmasi', 'Девять планов уроков'), d: T_('45 daqiqa qadamma-qadam: doskada ochish yoki chop etish mumkin.', '45 минут по шагам: можно открыть на доске или распечатать.'), k: T_('Darsni tanlash', 'Выбрать урок') }
]
const More = () => <section class="cab-s noprint"><h2>{tt('Dars uchun', 'К уроку')}</h2><div class="room-g three">{MORE.map(x => <a key={x.go} class={'room ' + x.c} href={href(x.go)}><span class="room-p pic"><img src={`./img/${x.img}.webp`} alt="" width="640" height="400" loading="lazy" /></span><span class="room-t"><b>{t(x.n)}</b><span>{t(x.d)}</span><small>{t(x.k)}<Icon n="right" /></small></span></a>)}</div></section>

function Classes() {
  const d = useCab(), [link, setLink] = useState<Cls | null>(null), [del, setDel] = useState<Cls | null>(null), [open, setOpen] = useState<string>('')
  return <>{!d.cls.length ? <div class="g2 start"><div><h2>{tt('To‘rt qadam', 'Четыре шага')}</h2><ol class="stp mt16"><li>{tt('Sinfni qo‘shing: kod va o‘quvchilar soni yetarli, ismlar kerak emas.', 'Добавьте класс: достаточно кода и числа учеников, имена не нужны.')}</li><li>{tt('O‘quvchilarga havola yoki QR kod bering, internet bo‘lmasa testni chop eting.', 'Дайте ученикам ссылку или QR-код, а без интернета распечатайте тест.')}</li><li>{tt('Natija kodlarini kamera bilan o‘qing yoki matn qilib joylang.', 'Считайте коды результатов камерой или вставьте их текстом.')}</li><li>{tt('Qaysi ip kimda uzilganini va kim bilan nima ishlashni ko‘ring.', 'Смотрите, у кого какая нить порвана и что с кем делать на уроке.')}</li></ol></div><div class="dmo"><h2>{tt('Avval ko‘rib chiqmoqchimisiz?', 'Хотите сначала посмотреть?')}</h2><p>{tt('Dastur o‘ylab topgan ikki sinf ochiladi: tahlil, guruhlar, tajriba hisoblari. Sizning ma’lumotlaringizga tegmaydi.', 'Откроются два класса, придуманных программой: анализ, группы, расчёты эксперимента. Ваших данных это не коснётся.')}</p><button class="btn saf" onClick={() => { demoOn.set({ on: true }); go('ustoz/tahlil/DEMO-1/0') }}>{tt('Demo sinfni ochish', 'Открыть демо-класс')}</button></div></div> : <ul class="cls">{d.cls.map(c => { const cnt = (s: Stg) => sheet(d.res, c.id, s); return <li key={c.id}><div class="cls-h"><b>{c.id}</b><span>{tt(`${c.g}-sinf`, `${c.g} класс`)}</span>
      {d.demo ? <><span>{t(GRP.find(x => x[0] === c.t)![1])}</span><span>{tt(`${c.n} o‘quvchi`, `учеников: ${c.n}`)}</span></> : <><select class="inp sm" aria-label={tt('Guruh', 'Группа')} value={c.t} onChange={e => putCls({ ...c, t: (e.target as HTMLSelectElement).value as Grp })}>{GRP.map(([k, x]) => <option key={k} value={k}>{t(x)}</option>)}</select><label class="cls-n">{tt('o‘quvchilar', 'учеников')}<input class="inp sm" inputMode="numeric" maxLength={2} value={c.n} onChange={e => { const v = +(e.target as HTMLInputElement).value; if (v >= 1 && v <= 60) putCls({ ...c, n: v }); else (e.target as HTMLInputElement).value = String(c.n) }} /></label></>}
      <div class="cls-b"><button class="btn sm" onClick={() => setLink(c)}>{tt('Havola va QR', 'Ссылка и QR')}</button><a class="btn sm line" href={href(`ustoz/tahlil/${c.id}`)}>{tt('Tahlil', 'Анализ')}</a>{d.demo ? null : <button class="ibtn" aria-label={tt(`${c.id} ni o‘chirish`, `Удалить ${c.id}`)} onClick={() => setDel(c)}><Icon n="trash" /></button>}</div></div>
      <div class="cls-s">{([0, 1, 2] as Stg[]).map(s => { const R = cnt(s), k = c.id + s; return <button key={s} type="button" aria-expanded={open === k} onClick={() => setOpen(open === k ? '' : k)}><span>{t(STG[s].n)}</span><b>{R.length}<small> / {c.n}</small></b><Meter v={100 * R.length / c.n} /></button> })}</div>
      {([0, 1, 2] as Stg[]).filter(s => open === c.id + s).map(s => { const R = new Set(cnt(s).map(r => r.no)), miss = Array.from({ length: c.n }, (_, i) => i + 1).filter(n => !R.has(n)); return <div class="cls-w" key={s}><p>{miss.length ? tt(`Hali topshirmaganlar: ${miss.length}`, `Ещё не сдали: ${miss.length}`) : tt('Hamma topshirgan.', 'Сдали все.')}</p><div class="nums">{Array.from({ length: c.n }, (_, i) => i + 1).map(n => R.has(n) ? <a key={n} class="on" href={href(`ustoz/oquvchi/${c.id}/${n}`)} aria-label={tt(`№ ${n}: topshirgan`, `№ ${n}: сдал`)}>{n}</a> : <i key={n}>{n}</i>)}</div></div> })}</li> })}</ul>}
    {d.demo ? null : <AddClass first={!d.cls.length} />}<More />{link ? <Link c={link} close={() => setLink(null)} /> : null}
    <Modal open={!!del} close={() => setDel(null)} title={tt(`${del?.id} o‘chirilsinmi?`, `Удалить ${del?.id}?`)}><p>{tt(`Sinf va uning ${d.res.filter(r => r.cls === del?.id).length} ta natijasi shu qurilmadan o‘chadi. Qaytarib bo‘lmaydi.`, `Класс и его результаты (${d.res.filter(r => r.cls === del?.id).length}) исчезнут с этого устройства. Вернуть их нельзя.`)}</p><div class="row mt24"><button class="btn anor" onClick={() => { dropCls(del!.id); setDel(null) }}>{tt('O‘chirish', 'Удалить')}</button><button class="btn line" onClick={() => setDel(null)}>{tt('Qoldirish', 'Оставить')}</button></div></Modal></>
}

export default function Page({ path, q }: { path: string[]; q: URLSearchParams }) {
  const d = useCab(), tab = path[0] ?? '', [got, setGot] = useState<{ a: Added; bad: number } | null>(null), code = q.get('r'), nav = useRef<HTMLElement>(null)
  useEffect(() => { const n = nav.current, a = n?.querySelector<HTMLElement>('[aria-current]'); if (n && a) n.scrollLeft = a.offsetLeft - n.offsetLeft - (n.clientWidth - a.clientWidth) / 2 }, [tab])
  /* a pupil's code read by the phone camera opens the cabinet with ?r=…: the result is added at once */
  useEffect(() => { if (!code) return; demoOn.set({ on: false }); const f = findCodes(code + (q.get('o') ? '&o=' + q.get('o') : '')), ok = f.map(x => x.res).filter((x): x is Res => typeof x !== 'string'); setGot({ a: addRes(ok.map(r => ({ ...r, src: 'code' as const }))), bad: ok.length ? 0 : 1 }); swap('ustoz') }, [code])
  useEffect(() => { if (tab) setGot(null) }, [tab])
  return <div class="cab"><header class="met-h on-blue noprint"><div class="wrap"><h1>{tt('O‘qituvchi kabineti', 'Кабинет учителя')}</h1><nav ref={nav} class="met-n" aria-label={tt('Kabinet bo‘limlari', 'Разделы кабинета')}>{TABS.map(([k, n]) => <a key={k} href={href('ustoz' + (k ? '/' + k : ''))} aria-current={k === tab || (k === 'tahlil' && tab === 'oquvchi') ? 'page' : undefined}>{t(n)}</a>)}</nav></div></header>
    {d.demo ? <div class="demo-b"><div class="wrap"><p><b>{tt('Demo rejim.', 'Демо-режим.')}</b> {tt('Bu ikki sinfni dastur o‘ylab topgan. Bu tajriba natijasi emas.', 'Эти два класса придумала программа. Это не результаты эксперимента.')}</p><button class="btn sm line" onClick={() => demoOn.set({ on: false })}>{tt('Demodan chiqish', 'Выйти из демо')}</button></div></div> : null}
    <div class="wrap cab-w">{got ? <Report a={got.a} bad={got.bad} /> : null}
      {tab === 'kiritish' ? <Input /> : tab === 'tahlil' ? <Analysis path={path.slice(1)} /> : tab === 'viktorina' ? <Quizzes /> : tab === 'tajriba' ? <Experiment /> : tab === 'chop' ? <Print q={q} /> : tab === 'malumot' ? <Data /> : tab === 'oquvchi' ? <Pupil cls={path[1]} no={+path[2]} /> : <Classes />}</div><Tips /></div>
}
