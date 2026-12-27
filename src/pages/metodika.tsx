import { useEffect, useMemo, useRef, useState } from 'preact/hooks'
import type { ComponentChildren } from 'preact'
import { AUTHOR, LEVELS, SITE } from '../config'
import { R, t, tt, T_, type T } from '../i18n'
import { CITIES, cityById } from '../data/cities'
import { ERR, errById, type ErrId } from '../data/errors'
import { FACT } from '../data/facts'
import type { CityId } from '../data/items'
import { COND, CRITERIA, EXPER, FLOW, HISTORY, LESSONS, LEVEL_D, MODEL, NOVEL, SRC, srcById, STAGES, TRACE, type Src } from '../data/method'
import { STG, variantOf, type Stg } from '../data/score'
import { byId } from '../data/thesaurus'
import { href } from '../router'
import { copyText, Icon, Slider } from '../ui/kit'
import { Fx } from '../ui/formula'
import { Film } from '../ui/film'
import { Idea } from '../ui/idea'
import { Offline } from '../ui/offline'
import { Thread } from '../ui/thread'
import { stop } from '../ui/tour'
import { nf } from '../math/fn'

const TABS: [string, T][] = [['', T_('Model', 'Модель')], ['dars', T_('Darslar', 'Уроки')], ['yangilik', T_('Yangilik', 'Новизна')], ['tajriba', T_('Tajriba-sinov', 'Эксперимент')], ['tarix', T_('Tarix', 'История')], ['manbalar', T_('Manbalar', 'Источники')]]
const short = (id: string): T => { const n = byId[id].n; return { uz: n.uz.split(' (')[0].split(':')[0], ru: n.ru.split(' (')[0].split(':')[0] } }
/** names of the sections a method page points to: a link says where it leads */
const GO: Record<string, T> = { '': T_('Bosh sahifa', 'Главная страница'), tezaurus: T_('Tushunchalar xaritasi', 'Карта понятий'), xatolar: T_('Xatolar xaritasi', 'Карта ошибок'), yol: T_('Yo‘l', 'Маршрут'), shahrim: T_('Mening shahrim', 'Мой город'), diagnostika: T_('Diagnostika', 'Диагностика'), ustoz: T_('O‘qituvchi kabineti', 'Кабинет учителя'), 'ustoz/tajriba': T_('Guruhlarni taqqoslash', 'Сравнение групп'), 'ustoz/chop': T_('Chop etiladigan testlar', 'Тесты для печати'), 'ustoz/kiritish': T_('Natijalarni kiritish', 'Ввод результатов'), 'metodika/dars': T_('Dars ishlanmalari', 'Планы уроков'), 'metodika/manbalar': T_('Manbalar', 'Источники'), 'lab/naqsh': T_('Bino ekrani', 'Узор на фасаде'), lab: T_('Laboratoriya', 'Лаборатория'), kviz: T_('Jonli viktorina', 'Живой квиз'), 'sayohat/xiva': T_('Xivaga sayohat', 'Поездка в Хиву'), 'lab/relyef': T_('Funksiyalar relyefi', 'Рельеф функций') }
const Go = ({ to }: { to: string }) => <a class="lnk" href={href(to)}>{t(GO[to] ?? T_('Ochish', 'Открыть'))}<Icon n="right" /></a>
const H = ({ h, p, children, id }: { h: string; p?: ComponentChildren; children: ComponentChildren; id?: string }) => <section class="mt-s" id={id}><h2>{h}</h2>{p ? <p class="lead mt8">{p}</p> : null}{children}</section>

/* ------------------------------ two thesauri ------------------------------ */
const ND: Record<string, [number, number]> = { funksiya: [50, 8], moslik: [18, 24], formula: [83, 24], grafik: [49, 35], argument: [14, 55], osish: [61, 58], k: [85, 47], qiymat: [35, 74], b: [89, 73] }
const NN: Record<string, T> = { grafik: T_('Grafik', 'График'), osish: T_('O‘sish', 'Рост'), k: T_('k', 'k'), b: T_('b', 'b'), qiymat: T_('Qiymat', 'Значение') }
const ED: [string, string][] = [['funksiya', 'moslik'], ['funksiya', 'formula'], ['funksiya', 'grafik'], ['moslik', 'argument'], ['argument', 'qiymat'], ['formula', 'k'], ['k', 'b'], ['k', 'osish'], ['grafik', 'osish'], ['grafik', 'qiymat']]
const CUT: ErrId[] = ['E9', 'E1', 'E7', 'E14']
/** a strand between two knots; with "to" below 1 it is torn: the end curls away and frays */
function wave([ax, ay]: [number, number], [bx, by]: [number, number], ph: number, to = 1, curl = 0) {
  const L = Math.hypot(bx - ax, by - ay), nx = -(by - ay) / L, ny = (bx - ax) / L, P: [number, number][] = []
  for (let i = 0; i <= 22; i++) { const u = i / 22, s = to * u, o = Math.sin(s * L * .42 + ph) * .9 * Math.sin(Math.PI * s) + curl * u * u; P.push([ax + (bx - ax) * s + nx * o, ay + (by - ay) * s + ny * o + (curl ? 1.6 * u * u : 0)]) }
  let d = P.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(2)} ${y.toFixed(2)}`).join('')
  if (curl) { const [x, y] = P[22], a = Math.atan2(y - P[19][1], x - P[19][0]); for (const w of [-.6, .1, .7]) d += `M${x.toFixed(2)} ${y.toFixed(2)}l${(2.6 * Math.cos(a + w)).toFixed(2)} ${(2.6 * Math.sin(a + w)).toFixed(2)}` }
  return d
}
function Net({ cut, cap }: { cut: ErrId[]; cap: string }) {
  const bad = new Set(cut.map(e => [...errById[e].link].sort().join('~')))
  return <figure class="net"><figcaption>{cap}</figcaption><div class="net-b"><svg viewBox="0 0 100 80" aria-hidden="true">{ED.map(([a, b]) => { const A = ND[a], B = ND[b], k = [a, b].sort().join('~'); return bad.has(k) ? <g key={k} class="cut">{[0, Math.PI].map(p => <path key={p} class={p ? 'lo' : undefined} d={wave(A, B, p, .4, 4) + wave(B, A, p, .4, 4)} />)}</g> : <g key={k}><path d={wave(A, B, 0)} /><path class="lo" d={wave(A, B, Math.PI)} /></g> })}</svg>
    {Object.entries(ND).map(([id, [x, y]]) => <span key={id} class={'net-k' + (id === 'k' || id === 'b' ? ' m' : '')} style={`left:${x}%;top:${y / .8}%`}>{t(NN[id] ?? short(id))}</span>)}</div></figure>
}
function Twin() {
  const [on, set] = useState<ErrId[]>(['E9']), n = ED.length - on.length
  return <div class="twin"><div class="twin-g"><Net cut={[]} cap={tt('Normativ tezaurus: darslikdagidek', 'Нормативный тезаурус: как в учебнике')} /><Net cut={on} cap={tt('Shaxsiy tezaurus: o‘quvchining boshida', 'Личный тезаурус: в голове ученика')} /></div>
    <div class="twin-c"><p>{tt('O‘quvchining xatosi', 'Ошибка ученика')}</p><div class="chips" role="group">{CUT.map(e => <button type="button" key={e} class={'chip' + (on.includes(e) ? ' on' : '')} aria-pressed={on.includes(e)} onClick={() => set(on.includes(e) ? on.filter(x => x !== e) : [...on, e])}><R x={errById[e].n} /></button>)}</div><p class="twin-n" role="status">{on.length ? tt(`Butun iplar: ${n} / ${ED.length}. Metodika uzilgan ipni topadi va aynan uni bog‘laydi.`, `Целых нитей: ${n} из ${ED.length}. Методика находит порванную нить и связывает именно её.`) : tt('Hamma ip butun: shaxsiy tezaurus normativ bilan mos keldi.', 'Все нити целы: личный тезаурус совпал с нормативным.')}</p></div></div>
}

/* ------------------------------ the model as a closed ring ------------------------------ */
function Ring({ at, pick }: { at: number; pick: (i: number) => void }) {
  const n = MODEL.length, R1 = 95, R0 = 47, P = (r: number, a: number) => `${(100 + r * Math.cos(a)).toFixed(2)} ${(100 + r * Math.sin(a)).toFixed(2)}`, A = (i: number) => -Math.PI / 2 + (i - .5) / n * 2 * Math.PI
  return <svg class="ring" viewBox="0 0 200 200" role="group" aria-label={tt('Metodika modeli', 'Модель методики')}>
    {MODEL.map((b, i) => { const a = A(i) + .05, z = A(i + 1) - .05, m = (a + z) / 2, w = t(b.n).split(' '); return <a key={b.id} href={'#' + location.hash.slice(1)} class={i === at ? 'on' : ''} aria-current={i === at ? 'true' : undefined} onClick={e => { e.preventDefault(); pick(i) }}><path d={`M${P(R0, a)}A${R0} ${R0} 0 0 1 ${P(R0, z)}L${P(R1, z)}A${R1} ${R1} 0 0 0 ${P(R1, a)}Z`} /><text x={100 + 71 * Math.cos(m)} y={100 + 71 * Math.sin(m) + (w.length > 1 ? -2 : 2.6)}>{w.map((q, j) => <tspan key={j} x={100 + 71 * Math.cos(m)} dy={j ? 8.6 : 0}>{q}</tspan>)}</text></a> })}
    <text class="ct" x="100" y="99"><tspan x="100">{tt('Funksional', 'Функциональное')}</tspan><tspan x="100" dy="10">{tt('tafakkur', 'мышление')}</tspan></text><path class="rg-w" d="M100 58A42 42 0 1 1 99.9 58" /><circle class="rg-p" r="3.4" />
  </svg>
}
function Model() {
  const [at, set] = useState(0), box = useRef<HTMLOListElement>(null)
  useEffect(() => { const o = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) set(+(e.target as HTMLElement).dataset.i!) }), { rootMargin: '-38% 0px -58% 0px' }); box.current?.querySelectorAll('[data-i]').forEach(x => o.observe(x)); return () => o.disconnect() }, [])
  const pick = (i: number) => { set(i); box.current?.querySelector(`[data-i="${i}"]`)?.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }) }
  return <div class="mdl"><div class="mdl-r"><Ring at={at} pick={pick} /></div><ol class="mdl-l" ref={box}>{MODEL.map((b, i) => <li key={b.id} data-i={i} class={i === at ? 'on' : ''}><h3>{t(b.n)} <small>{t(b.s)}</small></h3><ul>{b.p.map((x, j) => <li key={j}><R x={x} /></li>)}</ul>{b.go ? <Go to={b.go} /> : null}</li>)}</ol></div>
}
/** a hundred pupils, v of them are lit */
const Hundred = ({ v }: { v: number }) => <svg class="hund" viewBox="0 0 200 104" aria-hidden="true">{Array.from({ length: 100 }, (_, i) => { const x = i % 20 * 10 + 5, y = Math.floor(i / 20) * 21 + 4; return <g key={i} class={i < v ? 'on' : undefined} style={`--i:${i}`}><circle cx={x} cy={y} r="3" /><path d={`M${x - 3.6} ${y + 14}v-5.4a3.6 3.6 0 0 1 7.2 0v5.4z`} /></g> })}</svg>
/** three sides of functional thinking (Vollrath 1989), each one is a part of the laboratory */
const SIDE: { c: string; lab: string; at: number; k: T; n: T; d: T }[] = [
  { c: 'g-a', lab: 'mashina', at: 3.2, k: T_('Moslik', 'Соответствие'), n: T_('Har bir x ning o‘z y i bor', 'У каждого x свой y'), d: T_('Mashinaga son kirdi, bitta javob chiqdi. Funksiya shu qoidadan boshlanadi.', 'В машину вошло число, вышел один ответ. С этого правила начинается функция.') },
  { c: 'g-b', lab: 'harakat', at: 3.4, k: T_('O‘zgarish', 'Изменение'), n: T_('x ortadi. y-chi?', 'x растёт. А что делает y?'), d: T_('Poyezd yuradi, to‘xtaydi, yana yuradi. Grafik ikki miqdor birga qanday o‘zgarishini ko‘rsatadi.', 'Поезд едет, стоит, снова едет. График показывает, как две величины меняются вместе.') },
  { c: 'g-c', lab: 'relyef', at: .7, k: T_('Yaxlit funksiya', 'Функция как целое'), n: T_('Butun grafik', 'График целиком'), d: T_('Grafikni butun narsadek surish, cho‘zish va shaklidan tanish mumkin.', 'График можно двигать и растягивать как один предмет и узнавать его по форме.') }
]
const Sides = () => <div class="room-g three">{SIDE.map(s => <a key={s.lab} class={'room ' + s.c} href={href('lab/' + s.lab)}><Film id={'lab_' + s.lab} at={s.at} /><span class="room-t"><b>{t(s.n)}</b><span>{t(s.d)}</span><small>{t(s.k)}<Icon n="right" /></small></span></a>)}</div>
function Overview() {
  const lv = { low: `< ${LEVELS.mid}%`, mid: `${LEVELS.mid}–${LEVELS.high - 1}%`, high: `≥ ${LEVELS.high}%` }, au = ([['name', T_('Muallif', 'Автор')], ['supervisor', T_('Ilmiy rahbar', 'Научный руководитель')], ['institution', T_('Muassasa', 'Организация')], ['specialty', T_('Ixtisoslik', 'Специальность')]] as const).filter(([k]) => t(AUTHOR[k]))
  return <><H h={tt('Bu nima uchun kerak', 'Зачем это нужно')} p={tt('PISA ning ikkinchi darajasida o‘quvchi oddiy vaziyatni matematika tilida qanday yozishni o‘zi ko‘ra oladi. Bu funksional tafakkurning boshlanishi.', 'На втором уровне PISA ученик сам видит, как описать простую ситуацию на языке математики. С этого начинается функциональное мышление.')}><figure class="why"><figcaption>{tt('Matematikadan ikkinchi va undan yuqori darajaga erishgan 15 yoshlilar ulushi, PISA 2022', 'Доля 15-летних, достигших второго уровня и выше по математике, PISA 2022')}</figcaption><div class="why-g">{([[T_('O‘zbekiston', 'Узбекистан'), 19], [T_('OECD bo‘yicha o‘rtacha', 'В среднем по ОЭСР'), 69]] as const).map(([n, v]) => <div key={v}><p><b>{v}</b><span>{tt('100 o‘quvchidan', 'из 100 учеников')}<small>{t(n)}</small></span></p><Hundred v={v} /></div>)}</div><p class="note"><a href={srcById.pisa22.url} target="_blank" rel="noopener">{tt('Manba: OECD, PISA 2022', 'Источник: ОЭСР, PISA 2022')}</a></p></figure></H>
    <H h={tt('Funksional tafakkurning uch tomoni', 'Три стороны функционального мышления')} p={<>{tt('Bu uch tomonni ', 'Эти три стороны выделил ')}<a href={srcById.vollrath89.url} target="_blank" rel="noopener">{tt('H.-J. Follrat (1989)', 'Х.-Й. Фольрат (1989)')}</a>{tt(' ajratgan. Laboratoriya bo‘limlari ham shu tartibda tuzilgan.', '. По ним же построены разделы лаборатории.')}</>}><Sides /></H>
    <H h={tt('Ikki tezaurus', 'Два тезауруса')} p={tt('Tezaurus bilimni tushunchalar va ular orasidagi bog‘lanishlar to‘ri sifatida ko‘rsatadi. Xato ortida shu to‘rdagi uzilgan ip turadi. Xatoni tanlang va qaysi bog‘lanish uzilishini ko‘ring.', 'Тезаурус представляет знание как сеть понятий и связей. За ошибкой стоит порванная нить этой сети. Выберите ошибку и посмотрите, какая связь рвётся.')}><Twin /></H>
    <H h={tt('Metodika modeli', 'Модель методики')} p={tt('Olti qism bir halqada: natija yana diagnostikaga qaytadi.', 'Шесть частей замкнуты в круг: результат снова возвращается в диагностику.')}><Model /></H>
    <H h={tt('To‘rtta shart', 'Четыре условия')}><ul class="cnd">{COND.map((c, i) => <li key={i}><R x={c} /></li>)}</ul></H>
    <H h={tt('Uch bosqich', 'Три этапа')} p={tt('Tushuncha sezishdan boshlanadi, ta’rifda yig‘iladi va hayotiy masalada sinaladi.', 'Понятие начинается с ощущения связи, собирается в определении и проверяется жизненной задачей.')}><ol class="stgs">{STAGES.map((s, i) => <li key={i}><div class="stgs-c">{s.cities.map(c => <a key={c} href={href('shahar/' + c)} title={t(cityById[c].n)}><img src={`./img/city_${c}_s.webp`} alt="" width="720" height="405" loading="lazy" /><span>{t(cityById[c].n)}</span></a>)}</div><p class="tag">{t(s.gr)}</p><h3>{t(s.n)}</h3><p>{t(s.goal)}</p><ul>{s.act.map((a, j) => <li key={j}>{t(a)}</li>)}</ul></li>)}</ol></H>
    <H h={tt('Mezon va darajalar', 'Критерии и уровни')}><div class="scrx mt16"><table class="data crt-t stk"><thead><tr><th>{tt('Mezon', 'Критерий')}</th><th>{tt('Nimada ko‘rinadi', 'В чём проявляется')}</th><th>{tt('Nima bilan o‘lchanadi', 'Чем измеряется')}</th></tr></thead><tbody>{CRITERIA.map((c, i) => <tr key={i}><th scope="row">{t(c.n)}</th><td data-l={tt('Nimada ko‘rinadi', 'В чём проявляется')}>{c.ind.map((x, j) => <p key={j}>{t(x)}</p>)}</td><td data-l={tt('Nima bilan o‘lchanadi', 'Чем измеряется')}>{t(c.tool)}</td></tr>)}</tbody></table></div>
      <div class="lvls">{LEVEL_D.map(l => <div key={l.k} class={l.k}><b>{lv[l.k]}</b><h3>{t(l.n)}</h3><p>{t(l.d)}</p></div>)}</div></H>
    {au.length ? <H h={tt('Mualliflik', 'Авторство')}><dl class="aut">{au.map(([k, n]) => <div key={k}><dt>{t(n)}</dt><dd>{t(AUTHOR[k])}</dd></div>)}{AUTHOR.contact ? <div><dt>{tt('Aloqa', 'Связь')}</dt><dd>{AUTHOR.contact}</dd></div> : null}</dl></H> : null}</>
}

/* ------------------------------ lessons ------------------------------ */
function Dars({ id }: { id: CityId }) {
  const l = LESSONS.find(x => x.city === id)!, c = cityById[id], all = FLOW.reduce((a, f) => a + f.m, 0), pick = useRef<HTMLElement>(null); let at = 0
  useEffect(() => { const n = pick.current, a = n?.querySelector<HTMLElement>('[aria-current]'); if (n && a) n.scrollLeft = a.offsetLeft - n.offsetLeft - (n.clientWidth - a.clientWidth) / 2 }, [])
  return <><nav ref={pick} class="dr-n noprint" aria-label={tt('Mavzular', 'Темы')}>{CITIES.map(x => <a key={x.id} href={href('metodika/dars/' + x.id)} aria-current={x.id === id ? 'page' : undefined}><img src={`./img/city_${x.id}_s.webp`} alt="" width="720" height="405" loading="lazy" /><b>{t(x.n)}</b><small><Fx f={x.f} /></small></a>)}</nav>
    <article class="dr"><header class="dr-h"><img class="noprint" src={`./img/city_${id}.webp`} alt="" width="1440" height="810" /><div class="dr-t"><p class="row g6"><span class="tag">{tt(`${c.gr}-sinf`, `${c.gr} класс`)}</span><span class="tag">{t(c.topic)}</span></p><h2><R x={l.key} /></h2><p class="lead">{t(c.aim).includes('$') ? <R x={c.aim} /> : t(c.aim)}</p><p class="big-f"><Fx f={c.f} big /></p></div></header>
      <div class="row noprint"><button class="btn sm" onClick={() => print()}><Icon n="print" s={18} />{tt('Dars ishlanmasini chop etish', 'Распечатать план урока')}</button><a class="btn sm line" href={href(`shahar/${id}/hikoya?b=1`)}><Icon n="full" s={18} />{tt('Doskada ochish', 'Открыть на доске')}</a><Offline /></div>
      <section class="mt24"><h3>{tt(`${all} daqiqalik dars`, `Урок на ${all} минут`)}</h3><div class="tmb" aria-hidden="true">{FLOW.map((f, i) => { const a = at; at += f.m; return <span key={i} style={`flex:${f.m}`}><b>{f.m}</b><small>{a}</small></span> })}</div>
        <div class="tmb-t">{FLOW.map((f, i) => <div key={i}><p><a href={href(`shahar/${id}/${f.go}`)}>{t(f.step)}</a><span>{tt(`${f.m} daqiqa`, `${f.m} мин`)}</span></p><p><em>{tt('O‘qituvchi', 'Учитель')}</em>{t(f.t)}</p><p><em>{tt('O‘quvchilar', 'Ученики')}</em>{t(f.s)}</p></div>)}</div></section>
      <section class="dr-q"><h3>{tt('Muhokama uchun savol', 'Вопрос для обсуждения')}</h3><p><R x={l.talk} /></p></section>
      <section class="mt24"><h3>{tt('Qanday xatolarni kutish kerak', 'Каких ошибок ждать')}</h3><ul class="dr-e">{l.err.map(e => { const x = errById[e]; return <li key={e}><blockquote><R x={x.voice} /></blockquote><Thread a={short(x.link[0])} b={short(x.link[1])} st="bad" /><p><b><R x={x.n} />.</b> <R x={x.rule} /></p><a class="lnk noprint" href={href('xato/' + e)}>{tt('Tuzatish zanjiri', 'Цепочка исправления')}<Icon n="right" /></a></li> })}</ul></section>
      <section class="mt24"><h3>{tt('Uch darajadagi topshiriq', 'Задания трёх уровней')}</h3><div class="dr-3">{([['low', T_('Quyi', 'Низкий'), l.easy], ['mid', T_('O‘rta', 'Средний'), l.home], ['high', T_('Yuqori', 'Высокий'), l.hard]] as const).map(([k, n, x]) => <div key={k} class={k}><b>{t(n)}</b><p><R x={x} /></p></div>)}</div><p class="note mt8">{tt('O‘rta darajadagi topshiriq hammaga uy vazifasi sifatida ham mos.', 'Задание среднего уровня подходит и как домашнее для всех.')}</p></section></article></>
}

/* ------------------------------ novelty ------------------------------ */
const VS: [T, T, T, T][] = [
  [T_('O‘quvchi nima ko‘radi', 'Что видит ученик'), T_('Chiziqni', 'Линию'), T_('Ballni', 'Балл'), T_('Uzilgan ipni va uni bog‘lash yo‘lini', 'Порванную нить и способ её связать')],
  [T_('O‘qituvchi nima biladi', 'Что узнаёт учитель'), T_('Hech narsa', 'Ничего'), T_('Nechta javob noto‘g‘ri', 'Сколько ответов неверно'), T_('Qaysi tushunchalar orasidagi bog‘lanish kimda uzilgan', 'Какая связь между понятиями порвана и у кого')],
  [T_('Xatodan keyin nima bo‘ladi', 'Что происходит после ошибки'), T_('Xato sezilmaydi', 'Ошибка незаметна'), T_('To‘g‘ri javob ko‘rsatiladi', 'Показан верный ответ'), T_('Ziddiyat, simulyator, qoida va qayta tekshiruv', 'Противоречие, симулятор, правило и повторная проверка')],
  [T_('Koeffitsiyent nimani bildiradi', 'Что означает коэффициент'), T_('Slayderdagi sonni', 'Число на ползунке'), T_('Formuladagi harfni', 'Букву в формуле'), T_('Hayotdagi miqdorni: narx, tezlik, boshlanish', 'Величину из жизни: цену, скорость, начало')]
]
/** the picture of an idea: a film with the second of its still picture, two heroes, or the picture of a city */
const NovP = ({ p }: { p: string }) => { const [k, at] = p.split('@'); return <div class="nov-p" style={k === 'duo' ? '--n:linear-gradient(#cfe4ff,#eef4ff)' : undefined} aria-hidden="true">{k === 'duo' ? <div class="duo"><img src="./img/iks_hello.webp" alt="" width="600" height="600" loading="lazy" /><img src="./img/igrek_glide.webp" alt="" width="600" height="600" loading="lazy" /></div> : at ? <Film id={k} at={+at} /> : <img src={`./img/${k}.webp`} alt="" width="960" height="768" loading="lazy" />}</div> }
const Yangilik = () => <><H h={tt('Nima yangi', 'Что нового')} p={tt('Metodika tayanadigan to‘qqiz g‘oya.', 'Девять идей, на которых держится методика.')}><ul class="nov">{NOVEL.map((x, i) => <li key={i}><NovP p={x.pic} /><h3>{t(x.n)}</h3><p><R x={x.d} /></p><div class="row g20"><Go to={x.go} />{x.go2 ? <Go to={x.go2} /> : null}</div></li>)}</ul></H>
  <H h={tt('Odatdagi vositalardan farqi', 'Чем отличается от привычных средств')}><div class="scrx mt16"><table class="data cmp-t stk"><thead><tr><th /><th>{tt('Grafik chizuvchi dastur', 'Построитель графиков')}</th><th>{tt('Odatdagi test', 'Обычный тест')}</th><th>FuncLab 7–9</th></tr></thead><tbody>{VS.map((r, i) => <tr key={i}><th scope="row">{t(r[0])}</th><td data-l={tt('Grafik chizuvchi dastur', 'Построитель графиков')}>{t(r[1])}</td><td data-l={tt('Odatdagi test', 'Обычный тест')}>{t(r[2])}</td><td data-l="FuncLab 7–9">{t(r[3])}</td></tr>)}</tbody></table></div></H>
  <H h={tt('Dissertatsiya va sayt', 'Диссертация и сайт')} p={tt('Dissertatsiyaning har bir metodik natijasi saytda ishlaydigan bo‘limga ega.', 'У каждого методического результата диссертации есть работающий раздел сайта.')}><div class="scrx mt16"><table class="data trc stk"><thead><tr><th>{tt('Dissertatsiyada', 'В диссертации')}</th><th>{tt('Saytda', 'На сайте')}</th><th>{tt('Nima tekshiriladi', 'Что можно проверить')}</th></tr></thead><tbody>{TRACE.map((x, i) => <tr key={i}><th scope="row">{t(x.a)}</th><td data-l={tt('Saytda', 'На сайте')}><a href={href(x.go)}>{t(x.b)}</a></td><td data-l={tt('Nima tekshiriladi', 'Что можно проверить')}>{t(x.ev)}</td></tr>)}</tbody></table></div>
    <div class="row g20 mt24"><button type="button" class="btn saf" onClick={() => stop(0)}>{tt('Himoyada ko‘rsatish', 'Показать на защите')}<Icon n="right" /></button><p>{tt('To‘rt daqiqalik ko‘rsatuv: o‘n ikkita bekat, sahifalar klaviatura yoki pult bilan almashadi.', 'Показ на четыре минуты: двенадцать остановок, листать можно с клавиатуры или пультом.')}</p></div></H></>

/* ------------------------------ experiment ------------------------------ */
/** pupils per group for a two-sided t test, alpha .05, power .8 (normal approximation with Guenther's correction) */
export const need = (d: number) => Math.ceil(2 * ((1.959964 + .841621) / d) ** 2 + 1.959964 ** 2 / 4)
const PROT: [T, T, string?][] = [
  [T_('Pilot', 'Пилот'), T_('Testni tajribada qatnashmaydigan sinfda o‘tkazing. Kabinet ishonchlilikni (Kronbax alfasi) va zaif topshiriqlarni ko‘rsatadi.', 'Проведите тест в классе, который не участвует в эксперименте. Кабинет покажет надёжность (альфа Кронбаха) и слабые задания.'), 'ustoz/chop'],
  [T_('Guruhlar', 'Группы'), T_('Bir xil parallel sinflarni oling, imkon bo‘lsa o‘qituvchi ham bitta bo‘lsin. Maktab va ota-onalar roziligini oling.', 'Возьмите классы одной параллели, по возможности с одним учителем. Получите согласие школы и родителей.'), 'ustoz'],
  [T_('Boshlang‘ich test', 'Начальный тест'), T_('Ikkala guruhda bir haftada. Daraja teng bo‘lmasa, o‘sishlar solishtiriladi.', 'В обеих группах в одну неделю. Если уровни не равны, сравнивают приросты.'), 'ustoz/kiritish'],
  [T_('O‘qitish', 'Обучение'), T_('Tajriba guruhi yo‘l bo‘yicha, nazorat guruhi darslik bo‘yicha o‘qiydi. Soatlar soni bir xil.', 'Экспериментальная группа идёт по маршруту, контрольная — по учебнику. Число часов одинаковое.'), 'metodika/dars'],
  [T_('Yakuniy va kechiktirilgan test', 'Итоговый и отсроченный тест'), T_('Variantlar suriladi, shuning uchun hech kim bir xil testni ikki marta yozmaydi.', 'Варианты сдвигаются, поэтому никто не пишет один и тот же тест дважды.'), 'ustoz/kiritish'],
  [T_('Hisob', 'Расчёт'), T_('Kabinet t, χ², ta’sir kuchi va xulosa matnini tayyorlaydi, jadvallar Excelga chiqadi.', 'Кабинет считает t, χ², размер эффекта и готовит текст вывода, таблицы выгружаются в Excel.'), 'ustoz/tajriba']
]
function Tajriba() {
  const [d, set] = useState(.5), n = need(d)
  return <><H h={tt('To‘rt bosqich', 'Четыре этапа')}><ol class="exs">{EXPER.map((x, i) => <li key={i}><h3>{t(x.n)}</h3><p>{t(x.d)}</p><p class="note">{t(x.v)}</p></li>)}</ol></H>
    <H h={tt('Gipotezalar', 'Гипотезы')}><dl class="hyp"><div><dt>H₀</dt><dd>{tt('O‘qitishdan keyin ikki guruhning o‘rtacha natijasi farq qilmaydi.', 'После обучения средние результаты двух групп не различаются.')}</dd></div><div><dt>H₁</dt><dd>{tt('Tajriba guruhining o‘rtacha natijasi nazorat guruhinikidan farq qiladi.', 'Средний результат экспериментальной группы отличается от контрольной.')}</dd></div></dl><p class="mt16">{tt('Agar |t| kritik qiymatdan katta bo‘lsa (p < 0,05), H₀ rad etiladi. Darajalar taqsimoti Pirsonning χ² mezoni bilan alohida tekshiriladi.', 'Если |t| больше критического значения (p < 0,05), H₀ отклоняют. Распределение по уровням отдельно проверяют критерием χ² Пирсона.')}</p></H>
    <H h={tt('Nechta o‘quvchi kerak?', 'Сколько нужно учеников?')} p={tt('Kutilayotgan farq qancha kichik bo‘lsa, uni sezish uchun shuncha ko‘p o‘quvchi kerak.', 'Чем меньше ожидаемая разница, тем больше учеников нужно, чтобы её заметить.')}><div class="smp"><Slider k="k" v={d} min={.3} max={1.2} step={.1} set={set} label={tt('Koen d', 'd Коэна')} d={1} /><p class="smp-n"><b>{n}</b><span>{tt('har bir guruhda', 'в каждой группе')}</span></p><p>{d < .45 ? tt('Kichik ta’sir', 'Малый эффект') : d < .75 ? tt('O‘rtacha ta’sir', 'Средний эффект') : tt('Katta ta’sir', 'Большой эффект')}{tt(`: o‘rtachalar farqi standart og‘ishning ${nf(d)} qismi. Quvvat 80%, ahamiyat 0,05.`, `: средние различаются на ${nf(d)} стандартного отклонения. Мощность 80%, значимость 0,05.`)}</p></div><p class="note mt16">{tt('Sinflar butunligicha olinadi, shuning uchun har bir guruhga bittadan ko‘p sinf kerak bo‘ladi.', 'Классы берут целиком, поэтому в каждую группу нужно больше одного класса.')}</p></H>
    <H h={tt('Kim qaysi variantni yozadi', 'Кто какой вариант пишет')} p={tt('Variantlar davra bo‘ylab almashadi: qiyinlikdagi tasodifiy farq bosqichlar orasida tekislanadi.', 'Варианты меняются по кругу: случайная разница в трудности выравнивается между этапами.')}><div class="scrx mt16"><table class="data vrt"><thead><tr><th>{tt('Jurnaldagi raqam', 'Номер в журнале')}</th>{([0, 1, 2] as Stg[]).map(s => <th key={s}>{t(STG[s].n)}</th>)}</tr></thead><tbody>{[1, 2, 3].map(no => <tr key={no}><th scope="row">{[0, 1, 2].map(k => no + 3 * k).join(', ')}…</th>{([0, 1, 2] as Stg[]).map(s => <td key={s}><b class={'v' + variantOf(no, s)}>{'ABC'[variantOf(no, s)]}</b></td>)}</tr>)}</tbody></table></div></H>
    <H h={tt('O‘tkazish tartibi', 'Порядок проведения')}><ol class="prt">{PROT.map(([a, b, go], i) => <li key={i}><h3>{t(a)}</h3><p>{t(b)}</p>{go ? <Go to={go} /> : null}</li>)}</ol></H>
    <section class="mt-s dr-q"><h3>{tt('Raqamlar haqida', 'О числах')}</h3><p>{tt('Dissertatsiyaga faqat haqiqiy o‘tkazilgan tajriba raqamlari kiritiladi. Kabinetdagi demo sinflar imkoniyatni ko‘rsatish uchun o‘ylab topilgan va har bir jadvalda belgilangan.', 'В диссертацию входят только числа реально проведённого эксперимента. Демо-классы в кабинете придуманы, чтобы показать возможности, и помечены в каждой таблице.')}</p></section></>
}

/* ------------------------------ history ------------------------------ */
const LANE = ['soz', 'jadval', 'grafik', 'formula'] as const
function Tarix() {
  const [at, set] = useState<number | null>(null), n = HISTORY.length, X = (i: number) => 130 + i * (1012 - 130) / (n - 1), Y = (k: string) => 34 + LANE.indexOf(k as typeof LANE[number]) * 52
  const d = HISTORY.map((h, i) => { const x = X(i), y = Y(h.k); if (!i) return `M${x} ${y}`; const px = X(i - 1), py = Y(HISTORY[i - 1].k), m = (px + x) / 2; return `C${m} ${py} ${m} ${y} ${x} ${y}` }).join('')
  return <H h={tt('Funksiya tushunchasi qanday o‘zgargan', 'Как менялось понятие функции')} p={tt('Ming yil davomida u to‘rtta ko‘rinishning hammasidan o‘tgan. Avval jadval, formula esa ancha keyin paydo bo‘lgan. Bir paytlar funksiyani faqat formula deb bilishgan, ammo bu yetarli bo‘lmagan.', 'За тысячу лет оно прошло через все четыре вида. Сначала были таблицы, формула появилась гораздо позже. Одно время функцию сводили к формуле, но этого оказалось мало.')}>
    <div class="scrx mt24"><svg class="hst" viewBox="0 0 1060 270" role="img" aria-label={tt('Funksiya tushunchasi tarixi: jadval, grafik, formula, so‘z', 'История понятия функции: таблица, график, формула, слова')}>{LANE.map(k => <g key={k}><line x1="100" x2="1056" y1={Y(k)} y2={Y(k)} /><text x="0" y={Y(k) + 5}>{({ soz: tt('So‘z', 'Слова'), jadval: tt('Jadval', 'Таблица'), grafik: tt('Grafik', 'График'), formula: tt('Formula', 'Формула') })[k]}</text></g>)}<path d={d} />{HISTORY.map((h, i) => <g key={i} class={at === i ? 'on' : ''}><circle cx={X(i)} cy={Y(h.k)} r={at === i ? 11 : 8} /><text class="yr" x={X(i)} y={222}>{t(h.y).match(/[IVX]+|\d{4}/)?.[0]}</text><text class="nm" x={X(i)} y={242}>{t(h.n).split(' ').slice(-1)}</text></g>)}</svg></div>
    <ol class="hsl">{HISTORY.map((h, i) => <li key={i} onPointerEnter={() => set(i)} onPointerLeave={() => set(null)}><p class="tag">{t(h.y)}</p><h3>{t(h.n)}</h3><p><R x={h.d} /></p></li>)}</ol>
    <p class="note mt24">{tt('Manbalar: ', 'Источники: ')}<a href={srcById.youschkevitch76.url} target="_blank" rel="noopener">Youschkevitch A. P. (1976)</a>, <a href={srcById.bea07.url} target="_blank" rel="noopener">Yano M., van Dalen B. (2007)</a></p></H>
}

/* ------------------------------ sources ------------------------------ */
const KN: [Src['k'], T][] = [['fan', T_('Tadqiqotlar', 'Исследования')], ['tarix', T_('Tarix', 'История')], ['data', T_('Ma’lumotlar', 'Данные')], ['huquq', T_('Darslik va qonun', 'Учебники и закон')]]
function Manbalar() {
  const now = useMemo(() => new Date().toLocaleDateString('ru-RU'), []), nm = tt('FuncLab 7–9: Funksional tafakkur va tezaurusli tahlil', 'FuncLab 7–9: Функциональное мышление и тезаурусный анализ'), cite = `${t(AUTHOR.name) ? t(AUTHOR.name) + '. ' : ''}${nm} [${tt('Elektron resurs', 'Электронный ресурс')}]. URL: ${SITE} (${tt('murojaat sanasi', 'дата обращения')}: ${now}).`
  return <>{KN.map(([k, n]) => <H key={k} h={t(n)}><ul class="src">{SRC.filter(s => s.k === k).map(s => <li key={s.id}><p>{s.url ? <a href={s.url} target="_blank" rel="noopener">{s.a}</a> : s.a}</p><div class="note"><p><R x={s.use} /></p>{ERR.filter(e => e.src.includes(s.id)).map(e => <a key={e.id} href={href('xato/' + e.id)}><R x={e.n} /></a>)}</div></li>)}</ul></H>)}
    <H h={tt('Shaharlar va sahnalar', 'Города и сцены')} p={tt('Shaharlar, yo‘llar va laboratoriya sahnalari Blenderda yasalgan badiiy modellar: ular haqiqiy joylarni eslatadi, lekin aniq reja emas. Hikoyalardagi poyezd, dron, zavod va favvora sonlari masala uchun tanlangan. Haqiqiy dalillar faqat manbasi bilan beriladi:', 'Города, переезды и сцены лаборатории — художественные модели, сделанные в Blender: они напоминают настоящие места, но не служат точным планом. Числа про поезд, дронов, завод и фонтан в историях подобраны для задач. Настоящие факты приведены только с источником:')}><ul class="src">{CITIES.map(c => <li key={c.id}><p><b>{t(c.n)}.</b> {t(FACT[c.id].d)}</p><div class="note"><a href={FACT[c.id].url} target="_blank" rel="noopener">{FACT[c.id].src}</a></div></li>)}</ul></H>
    <H h={tt('Saytga havola', 'Как сослаться на сайт')}><p class="url mt16">{cite}</p><button class="btn sm mt16" onClick={() => copyText(cite)}><Icon n="copy" s={18} />{tt('Nusxa olish', 'Скопировать')}</button></H></>
}

export default function Page({ path }: { path: string[]; q: URLSearchParams }) {
  const tab = path[0] ?? '', nav = useRef<HTMLElement>(null), id = (cityById[path[1] as CityId] ? path[1] : 'toshkent') as CityId
  useEffect(() => { const n = nav.current, a = n?.querySelector<HTMLElement>('[aria-current]'); if (n && a) n.scrollLeft = a.offsetLeft - n.offsetLeft - (n.clientWidth - a.clientWidth) / 2 }, [tab])
  return <div class="met"><header class={'met-h on-blue noprint' + (tab ? '' : ' full')}><div class="wrap"><h1>{tt('Metodika', 'Методика')}</h1>{tab ? null : <p class="lead">{tt('Alohida grafiklarni emas, so‘z, jadval, formula va grafik orasidagi bog‘lanishlarni o‘rgatamiz.', 'Учим не отдельным графикам, а связям между словами, таблицей, формулой и графиком.')}</p>}<nav ref={nav} class="met-n" aria-label={tt('Metodika bo‘limlari', 'Разделы методики')}>{TABS.map(([k, n]) => <a key={k} href={href('metodika' + (k ? '/' + k : ''))} aria-current={k === tab ? 'page' : undefined}>{t(n)}</a>)}</nav>{tab ? null : <Idea />}</div></header>
    <div class="wrap met-w">{tab === 'dars' ? <Dars id={id} key={id} /> : tab === 'yangilik' ? <Yangilik /> : tab === 'tajriba' ? <Tajriba /> : tab === 'tarix' ? <Tarix /> : tab === 'manbalar' ? <Manbalar /> : <Overview />}</div></div>
}
