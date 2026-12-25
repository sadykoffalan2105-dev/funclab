import type { ComponentChildren } from 'preact'
import { useEffect, useRef, useState } from 'preact/hooks'
import { R, t, tt } from '../../i18n'
import { errById, type ErrId } from '../../data/errors'
import { build } from '../../data/items'
import { byId } from '../../data/thesaurus'
import { cleanNick, COLS, nick, skyById, topicName, xOf, type Ask } from '../../live/game'
import { nice } from '../../live/net'
import { phone, type Phone, type View } from '../../live/phone'
import { sound } from '../../live/sound'
import { href } from '../../router'
import { Fx } from '../../ui/formula'
import { Icon } from '../../ui/kit'
import { Thread } from '../../ui/thread'
import { Dron, Fig, Ring, Tiles, useLeft } from './parts'

const buzz = (n: number | number[]) => { try { navigator.vibrate?.(n) } catch { /* no motor */ } }
const Mid = ({ children, cls = '' }: { children: ComponentChildren; cls?: string }) => <div class={'ph-m ' + cls}>{children}</div>
const place = (n: number) => tt(`${n}-o‘rin`, `${n}-е место`)

/* ---------- entrance ---------- */
function Enter({ v, p }: { v: View; p: Phone }) {
  const [n, set] = useState(v.n || (v.gen ? t(nick()) : '')), [a, ava] = useState(v.ava), ok = n.trim().length > 1; useEffect(() => { if (v.gen && !n) set(t(nick())) }, [v.gen])
  return <form class="ph-m ent" onSubmit={e => { e.preventDefault(); if (ok) { sound.ready(); buzz(20); p.enter(n.trim(), a) } }}><Dron a={a} s={150} cls="fly" key={a} /><h1>{tt('Taxallusingiz qanday?', 'Как вас назвать?')}</h1>
    <div class="ph-nm">{v.gen ? <output>{n}</output> : <input class="inp" value={n} maxLength={16} autoComplete="off" autoCapitalize="words" spellcheck={false} placeholder={tt('Taxallus', 'Ник')} aria-label={tt('Taxallus', 'Ник')} onInput={e => { const i = e.target as HTMLInputElement, w = cleanNick(i.value); if (w !== i.value) i.value = w; set(w) }} />}<button type="button" class="ph-dice" aria-label={tt('Taxallus o‘ylab topish', 'Придумать ник')} onClick={() => { set(t(nick())); buzz(8) }}><Icon n="shuffle" s={24} /></button></div>
    <fieldset class="ph-cl"><legend>{tt('Dron rangi', 'Цвет дрона')}</legend>{COLS.map((c, i) => <button type="button" key={c} style={`--c:${c}`} aria-pressed={i === a} aria-label={tt(`${i + 1}-rang`, `Цвет ${i + 1}`)} onClick={() => { ava(i); buzz(8) }} />)}</fieldset>
    <button type="submit" class="btn lime big" disabled={!ok}>{tt('Uchdik!', 'Взлетаем!')}<Icon n="right" /></button><p class="ph-note">{tt('Familiyangizni yozmang: taxallusni butun sinf ko‘radi. Taxallus va javoblar shifrlangan holda ochiq xabarlar serveri orqali o‘tadi va u yerda saqlanmaydi.', 'Не пишите фамилию: ник увидит весь класс. Ник и ответы идут в зашифрованном виде через открытый сервер сообщений, в базе они не сохраняются.')}</p></form>
}

/* ---------- a question on the phone ---------- */
const State = ({ v }: { v: View }) => <p class={'ph-st' + (v.sent ? ' ok' : '')} role="status">{v.pick === null ? tt('Javobni tanlang', 'Выберите ответ') : v.sent ? <><Icon n="check" s={20} />{tt('Doska javobni oldi. Vaqt bor ekan, o‘zgartirsa bo‘ladi.', 'Доска получила ответ. Пока есть время, его можно изменить.')}</> : tt('Yuborilmoqda…', 'Отправляем…')}</p>
function Pick({ v, p, a }: { v: View; p: Phone; a: Ask }) {
  const q = build(a.id, a.v), pic = !!(q.plot || q.table); return <><div class={'ph-q' + (pic ? ' pic' : '')}><p><R x={q.q} /></p>{pic ? <div class="ph-fig"><Fig q={q} h={250} /></div> : null}</div><Tiles a={a} sel={v.pick} set={i => { p.answer(i); buzz(15) }} h={150} /><State v={v} /></>
}
/** the remote control of one's own drone: x is given, the height y is chosen */
function Fly({ v, p, a }: { v: View; p: Phone; a: Ask }) {
  const s = skyById[a.id], x = xOf(s, a.v, v.no), [lo, hi] = s.y, [y, set] = useState(v.pick ?? 0), box = useRef<HTMLDivElement>(null), at = (q: number) => 100 * (q - lo) / (hi - lo), big = hi - lo > 18 ? 4 : 2, move = (q: number) => { const w = Math.max(lo, Math.min(hi, q)); if (w !== y) { set(w); buzz(5) } }
  const drag = (e: PointerEvent) => { const b = box.current!.getBoundingClientRect(); move(Math.round(lo + (hi - lo) * (1 - (e.clientY - b.top - 26) / (b.height - 52)))) }
  return <><div class="ph-q sky"><p>{tt('Sizning ', 'Ваш ')}<b class="ph-x"><Fx f={`x = ${x}`} /></b></p><p class="ph-f"><Fx f={s.tex} /></p></div>
    <div class="ph-fly"><div class="ph-ax" ref={box} onPointerDown={e => { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); drag(e) }} onPointerMove={e => { if ((e.currentTarget as HTMLElement).hasPointerCapture(e.pointerId)) drag(e) }}><div class="ph-tk">{Array.from({ length: hi - lo + 1 }, (_, i) => lo + i).map(q => <i key={q} class={q === 0 ? 'zero' : q % big ? '' : 'big'} style={`bottom:${at(q)}%`}>{q % big ? null : <span>{String(q).replace('-', '−')}</span>}</i>)}<div class="ph-dr" style={`bottom:${at(y)}%`}><Dron a={v.ava} s={92} /></div></div></div>
      <div class="ph-ct"><button type="button" aria-label={tt('Yuqoriga', 'Выше')} disabled={y >= hi} onClick={() => move(y + 1)}><Icon n="up" s={30} /></button><output><Fx f={`y = ${y}`} /></output><button type="button" class="dn" aria-label={tt('Pastga', 'Ниже')} disabled={y <= lo} onClick={() => move(y - 1)}><Icon n="up" s={30} /></button></div></div>
    <button type="button" class={'btn big ' + (v.pick === y ? 'line night' : 'lime')} disabled={v.pick === y} onClick={() => { p.answer(y); buzz(20) }}>{v.pick === y ? v.sent ? tt('Dron joyida', 'Дрон на месте') : tt('Uchmoqda…', 'Летит…') : v.pick === null ? tt('Dronni yuborish', 'Отправить дрон') : tt('Boshqa joyga yuborish', 'Отправить на новое место')}</button></>
}
const Err = ({ e, go }: { e: ErrId; go?: boolean }) => <div class="ph-er"><Thread a={byId[errById[e].link[0]].n} b={byId[errById[e].link[1]].n} st="bad" /><p><R x={errById[e].rule} />{go ? <> <a href={href('xato/' + e)}>{tt('Ipni bog‘lash', 'Связать нить')}</a></> : null}</p></div>

/* ---------- after the question ---------- */
function Shown({ v, a }: { v: View; a: Ask }) {
  const r = v.res, L = v.log[v.i]; useEffect(() => { if (!r) return; if (r.ok) { sound.good(); buzz([30, 40, 30]) } else { sound.bad(); buzz(120) } }, [!!r]); if (!r) return <Mid><p>{tt('Natija kelmoqda…', 'Получаем результат…')}</p></Mid>
  const q = a.k === 'q' ? build(a.id, a.v) : null, s = a.k === 's' ? skyById[a.id] : null, x = s ? xOf(s, a.v, v.no) : 0
  return <Mid cls={'shown ' + (r.ok ? 'ok' : 'no')}><div class="ph-big"><Icon n={r.ok ? 'check' : r.none ? 'timer' : L?.e ? 'link' : 'x'} s={54} /></div><h1>{r.ok ? tt('To‘g‘ri!', 'Верно!') : r.none ? tt('Vaqt tugadi', 'Время вышло') : L?.e ? tt('Bu yerda ip uzildi', 'Здесь нить порвалась') : tt('Bu safar emas', 'Пока мимо')}</h1>{r.ok ? <p class="ph-pl">+{r.plus}</p> : null}{r.sum ? <p class="ph-pos">{place(r.at)}<span>{tt(`${r.sum} ball`, `${r.sum} очков`)}</span></p> : null}
    <div class="ph-why">{s ? <p>{tt('To‘g‘ri joy: ', 'Верное место: ')}<Fx f={`(${x}; ${s.f(x)})`} />. <R x={s.say} /></p> : q ? <p><R x={q.why} /></p> : null}{L?.e ? <Err e={L.e} /> : null}</div></Mid>
}
function Fin({ v }: { v: View }) {
  const L = v.log.filter(Boolean), ok = L.filter(x => x.ok).length, E = [...new Set(L.flatMap(x => x.e ? [x.e] : []))], r = v.res; useEffect(() => { if (r?.sum && r.at <= 3) { sound.fan(); buzz([40, 60, 40, 60, 90]) } }, [])
  return <Mid cls="fin"><Dron a={v.ava} s={150} cls="fly" />{r?.sum ? <><h1>{r.at === 1 ? tt('Birinchi o‘rin!', 'Первое место!') : place(r.at)}</h1><p class="ph-pos"><span>{tt(`${r.sum} ball, ${v.all} o‘yinchi`, `${r.sum} очков, игроков: ${v.all}`)}</span></p></> : <h1>{tt('Viktorina tugadi', 'Квиз закончен')}</h1>}<p class="ph-dots" role="img" aria-label={`${ok} / ${L.length}`}>{L.map((x, i) => <i key={i} class={x.ok ? 'ok' : x.o === null ? '' : 'no'} />)}<b>{tt(`${ok} / ${L.length} to‘g‘ri`, `верно ${ok} из ${L.length}`)}</b></p>
    {E.length ? <div class="ph-fix"><h2>{tt('Bog‘lab qo‘yadigan iplar', 'Какие нити связать')}</h2>{E.slice(0, 4).map(e => <Err key={e} e={e} go />)}</div> : L.length ? <p class="ph-ok">{ok === L.length ? tt('Barcha iplar mustahkam!', 'Все нити крепкие!') : tt('Odatiy xatolar topilmadi, iplar butun.', 'Типичных ошибок нет, нити целы.')}</p> : null}<p class="ph-note">{tt('Natija shu telefondagi tezaurusingizga yozildi. Ustoz ikkinchi raundni boshlasa, u shu yerda ochiladi.', 'Результат записан в ваш тезаурус на этом телефоне. Если учитель начнёт второй раунд, он откроется здесь же.')}</p><a class="btn lime" href={href('xatolar')}>{tt('Mening tezaurusim', 'Мой тезаурус')}</a></Mid>
}

function Play({ p, code, again }: { p: Phone; code: string; again: () => void }) {
  const v = p.v.use(), a = v.a, left = useLeft(() => Math.max(0, v.end - Date.now()), v.ph === 'ask' || v.ph === 'ready', 150), s = Math.ceil(left / 1000), dice = Math.max(1, Math.min(3, Math.ceil(left / 1200)))
  useEffect(() => { if (v.st === 'in') buzz(30) }, [v.st === 'in']); useEffect(() => { if (v.ph === 'ask') { buzz(25); scrollTo(0, 0) } }, [v.ph, v.i])
  const body = v.st === 'link' ? <Mid><div class="ph-spin" /><h1>{tt('Doskani qidiramiz…', 'Ищем доску…')}</h1><p>{tt('Kod: ', 'Код: ')}<b>{nice(code)}</b></p></Mid>
    : v.st === 'lost' ? <Mid><Icon n="help" s={60} /><h1>{tt('Doska javob bermayapti', 'Доска не отвечает')}</h1><p>{v.up ? tt('Kodni doskadagi bilan solishtiring. Viktorina tugagan bo‘lishi ham mumkin.', 'Сверьте код с доской. Возможно, квиз уже закончился.') : tt('Internetni tekshiring: ba’zi maktab tarmoqlari bunday aloqani to‘sib qo‘yadi. Mobil internet yordam beradi.', 'Проверьте интернет: некоторые школьные сети закрывают такую связь. Помогает мобильный интернет.')}</p><p>{tt('Kod: ', 'Код: ')}<b>{nice(code)}</b></p><button type="button" class="btn lime" onClick={p.wake}>{tt('Yana urinish', 'Попробовать ещё раз')}</button><a class="lnk" href={href('kviz')}>{tt('Boshqa kod', 'Другой код')}</a></Mid>
    : v.st === 'shut' ? <Mid><Icon n="lock" s={60} /><h1>{tt('Kirish yopilgan', 'Вход закрыт')}</h1><p>{tt('Ustozdan kirishni ochishni so‘rang.', 'Попросите учителя открыть вход.')}</p></Mid>
    : v.st === 'out' ? <Mid><Icon n="user" s={60} /><h1>{tt('Ustoz bu taxallusni o‘chirdi', 'Учитель убрал этот ник')}</h1><p>{tt('Boshqa taxallus bilan qayta kiring.', 'Войдите снова с другим ником.')}</p><button type="button" class="btn lime" onClick={again}>{tt('Qayta kirish', 'Войти снова')}</button></Mid>
    : v.st === 'name' ? <Enter v={v} p={p} key={String(v.gen)} /> : v.st === 'wait' ? <Mid><Dron a={v.ava} s={150} cls="fly" /><h1>{tt('Uchmoqdamiz…', 'Взлетаем…')}</h1></Mid>
    : v.ph === 'lobby' ? <Mid cls="lob"><Dron a={v.ava} s={210} cls="fly" /><h1>{v.n}</h1><p>{v.round > 1 ? tt('Ikkinchi raund: uzilgan iplarni birga bog‘laymiz.', 'Второй раунд: вместе чиним порванные нити.') : tt('Siz osmondasiz! Doskaga qarang: droningiz o‘sha yerda.', 'Вы в небе! Посмотрите на доску: ваш дрон уже там.')}</p><p class="ph-w"><i /><i /><i />{tt('Ustoz boshlashini kutamiz', 'Ждём, когда учитель начнёт')}</p></Mid>
    : v.ph === 'ready' ? <Mid cls="cnt"><b class="ph-cnt" key={dice}>{dice}</b><p>{tt(`${v.i + 1}-savol`, `Вопрос ${v.i + 1}`)}</p></Mid>
    : !v.same && a ? <Mid><Icon n="redo" s={60} /><h1>{tt('Sayt yangilangan', 'Сайт обновился')}</h1><p>{tt('Telefoningizda eski nusxa. Sahifani yangilang, taxallusingiz saqlanadi.', 'На телефоне старая копия. Обновите страницу, ник сохранится.')}</p><button type="button" class="btn lime" onClick={() => location.reload()}>{tt('Yangilash', 'Обновить')}</button></Mid>
    : v.ph === 'ask' && a ? <div class={'ph-ask ' + a.k + (a.k === 'q' && t(build(a.id, a.v).q).length < 90 && !build(a.id, a.v).plot && !build(a.id, a.v).table ? ' brief' : '')} key={v.i}>{a.k === 'q' ? <Pick v={v} p={p} a={a} /> : <Fly v={v} p={p} a={a} />}</div> : v.ph === 'show' && a ? <Shown v={v} a={a} key={'s' + v.i} />
    : v.ph === 'race' && v.res ? <Mid cls="rc"><Dron a={v.ava} s={170} cls="fly" /><h1>{place(v.res.at)}</h1><p class="ph-pos"><span>{tt(`${v.res.sum} ball`, `${v.res.sum} очков`)}</span></p><p>{tt('Doskaga qarang: dron balandligi — sizning ballaringiz.', 'Посмотрите на доску: высота дрона — ваши очки.')}</p></Mid> : v.ph === 'end' ? <Fin v={v} /> : <Mid><div class="ph-spin" /></Mid>
  return <><header class="ph-top"><b>{v.st === 'in' ? v.n : tt('Jonli viktorina', 'Живой квиз')}</b>{v.st === 'in' && v.ph === 'ask' ? <><span>{v.i + 1} / {v.of}</span><Ring v={v.dur ? left / v.dur : 0} n={s} cls={s <= 5 ? 'hot' : ''} /></> : <span>{v.st === 'in' && v.res ? v.res.sum : t(topicName(v.topic))}</span>}<i class={'ph-net' + (v.up ? ' ok' : '')} title={v.up ? tt('aloqa bor', 'связь есть') : tt('ulanmoqda', 'соединяемся')} /></header>{body}</>
}
export function Pult({ code }: { code: string }) {
  const [p, set] = useState<Phone | null>(null), [n, re] = useState(0)
  useEffect(() => { let dead = false, q: Phone | null = null, lock: { release(): Promise<void> } | null = null; phone(code).then(x => { q = x; if (dead) x.stop(); else set(x) }); document.body.classList.add('noscroll'); const wl = () => (navigator as unknown as { wakeLock?: { request(k: string): Promise<{ release(): Promise<void> }> } }).wakeLock?.request('screen').then(l => { lock = l }).catch(() => { /* the screen may fall asleep */ }), v = () => { if (!document.hidden) wl() }; wl(); document.addEventListener('visibilitychange', v); return () => { dead = true; q?.stop(); document.body.classList.remove('noscroll'); document.removeEventListener('visibilitychange', v); lock?.release().catch(() => { /* already free */ }) } }, [code, n])
  return <div class="ph on-blue">{p ? <Play p={p} code={code} again={() => { try { sessionStorage.removeItem('fl.phone.' + code) } catch { /* */ } set(null); re(n + 1) }} /> : <Mid><div class="ph-spin" /></Mid>}</div>
}
