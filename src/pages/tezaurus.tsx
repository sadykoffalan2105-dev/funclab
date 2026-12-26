import { useEffect, useMemo, useRef, useState } from 'preact/hooks'
import { lang, R, t, toNew, tt, T_ } from '../i18n'
import { CITIES } from '../data/cities'
import { ERR } from '../data/errors'
import { byId, C, chain, GROUPS, KIND, LINKS, linkKey, type Concept, type Group } from '../data/thesaurus'
import { go, href } from '../router'
import { errState, integrity, linkState, me } from '../state'
import { TOOLS } from '../lab/index'
import { cardPlot, ConceptCard, linkText, nearOf } from '../ui/concept'
import { ConceptQuiz } from '../ui/cquiz'
import { Fx } from '../ui/formula'
import { Empty, Icon, Say, Seg } from '../ui/kit'
import { Plot } from '../ui/plot'
import { plainT } from '../ui/quiz'
import { StTag, Thread } from '../ui/thread'
import { ThesaurusSky } from '../ui/sky'
import { shortName, TMap } from '../ui/tmap'

type Tab = 'osmon' | 'xarita' | 'zanjir' | 'lugat' | 'mashq'
const TABS: Tab[] = ['osmon', 'xarita', 'zanjir', 'lugat', 'mashq'], KEYS = [...new Set(LINKS.map(linkKey))]
const GRADES = (): [0 | 7 | 8 | 9, string][] => [[0, tt('Hammasi', 'Все')], [7, tt('7-sinf', '7 класс')], [8, tt('8-sinf', '8 класс')], [9, tt('9-sinf', '9 класс')]]
const other = (c: Concept) => lang() === 'ru' ? toNew(c.n.uz).replace(/[⟦⟧]/g, '') : c.n.ru.replace(/[⟦⟧]/g, '')

const hit = (c: Concept, k: string) => [c.n.uz, toNew(c.n.uz), c.n.ru].some(s => s.toLowerCase().replace(/[⟦⟧]/g, '').includes(k))
/** the beginning of a word is enough: the sky flies to the star */
function Find({ pick }: { pick: (id: string) => void }) {
  const [q, set] = useState(''), [i, at] = useState(0), k = q.trim().toLowerCase(), L = k ? C.filter(c => hit(c, k)).slice(0, 6) : [], take = (c?: Concept) => { if (c) { pick(c.id); set(''); at(0) } }
  const key = (e: KeyboardEvent) => { const d = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0; if (d && L.length) { e.preventDefault(); at((i + d + L.length) % L.length) } else if (e.key === 'Enter') take(L[i] ?? L[0]); else if (e.key === 'Escape' && q) { e.stopPropagation(); set('') } }
  return <div class="fnd"><Icon n="search" s={20} /><input class="inp" type="text" role="combobox" aria-expanded={!!k} aria-controls="fnd-l" aria-activedescendant={L[i] ? 'fnd-' + L[i].id : undefined} autocomplete="off" spellcheck={false} value={q} placeholder={tt('Tushunchani topish', 'Найти понятие')} aria-label={tt('Tushunchani topish', 'Найти понятие')} onInput={e => { set((e.target as HTMLInputElement).value); at(0) }} onKeyDown={key} onBlur={() => set('')} />
    {k ? <ul class="fnd-l" id="fnd-l" role="listbox">{L.length ? L.map((c, j) => <li key={c.id} id={'fnd-' + c.id} role="option" aria-selected={j === i} class={j === i ? 'on' : ''} onPointerDown={e => { e.preventDefault(); take(c) }}><i class="dot" style={`background:${GROUPS[c.g].c}`} />{t(c.n)}</li>) : <li class="no">{tt('Bunday tushuncha topilmadi', 'Такого понятия не нашлось')}</li>}</ul> : null}</div>
}

/** card over the map: what it is, how it looks, what it is tied to */
function Peek({ id, pick, tone }: { id: string; pick: (id: string | null) => void; tone: (g: Group) => string }) {
  const c = byId[id], st = me.use(), box = useRef<HTMLElement>(null)
  useEffect(() => { box.current?.scrollTo(0, 0) }, [id]); useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape') pick(null) }; addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, [])
  return <aside class="peek" ref={box} aria-label={t(c.n)}><div class="row sp ts"><div><h2>{t(c.n)}</h2><p class="cc-o" lang={lang() === 'ru' ? 'uz' : 'ru'}>{other(c)}</p></div><button class="ibtn" aria-label={tt('Yopish', 'Закрыть')} onClick={() => pick(null)}><Icon n="x" /></button></div>
    <p class="mt8"><R x={plainT(c.d)} /></p>{c.f ? <p class="peek-f"><Fx f={c.f} big /></p> : null}{c.plot ? <div class="mt16"><Plot {...cardPlot(c.plot, null, true)} label={t(c.n)} /></div> : null}
    <h3 class="mt16">{tt('Bog‘lanishlar', 'Связи')}</h3><ul class="peek-l">{nearOf(id).map(n => { const s = linkState(linkKey(n.l), st); return <li key={n.id + n.l.k}><button type="button" onClick={() => pick(n.id)}><i class="dot" style={`background:${tone(byId[n.id].g)}`} /><span>{linkText(n.l)}</span>{s === 'none' ? null : <StTag s={s} />}</button></li> })}</ul>
    <a class="btn mt16" href={href('tezaurus/' + id)}>{tt('To‘liq kartochka', 'Полная карточка')}<Icon n="right" /></a></aside>
}
function Card({ c }: { c: Concept }) {
  const st = me.use(), L = C.filter(x => x.g === c.g), i = L.indexOf(c), cs = CITIES.filter(x => x.cards.includes(c.id)), ts = TOOLS.filter(x => x.link.includes(c.id)), es = ERR.filter(e => e.link.includes(c.id))
  return <div class="wrap sec-s"><a class="crumb" href={href('tezaurus')}><Icon n="left" s={18} />{tt('Tezaurus xaritasi', 'Карта тезауруса')}</a><ConceptCard c={c} page open={id => go('tezaurus/' + id)} />
    <div class="where">{cs.length ? <div><h3>{tt('Qaysi shaharda uchraydi', 'В каких городах встречается')}</h3><div class="chips mt8">{cs.map(x => <a key={x.id} class="chip" href={href(`shahar/${x.id}/tezaurus`)}>{t(x.n)}</a>)}</div></div> : null}{ts.length ? <div><h3>{tt('Qaysi simulyatorda ko‘rinadi', 'В каких симуляторах видно')}</h3><div class="chips mt8">{ts.map(x => <a key={x.id} class="chip" href={href('lab/' + x.id)}>{t(x.n)}</a>)}</div></div> : null}
      {es.length ? <div><h3>{tt('Qaysi xatolar shu yerda tug‘iladi', 'Какие ошибки здесь возникают')}</h3><div class="chips mt8">{es.map(x => { const s = errState(x.id, st); return <a key={x.id} class={'chip lk-' + s} href={href('xato/' + x.id)}><span><R x={x.n} /></span></a> })}</div></div> : null}</div>
    <nav class="row sp mt40">{i > 0 ? <a class="lnk" href={href('tezaurus/' + L[i - 1].id)}><Icon n="left" />{shortName(L[i - 1].id)}</a> : <span />}{L[i + 1] ? <a class="lnk" href={href('tezaurus/' + L[i + 1].id)}>{shortName(L[i + 1].id)}<Icon n="right" /></a> : null}</nav></div>
}
const EX: [string, string][] = [['parabola', 'argument'], ['asimptota', 'argument'], ['k', 'osish'], ['simm', 'juft'], ['bashorat', 'jadval']]

function Dict() {
  const [q, set] = useState(''), [g, setG] = useState<0 | 7 | 8 | 9>(0), k = q.trim().toLowerCase(), fit = (c: Concept) => !k || hit(c, k), L = C.filter(c => (!g || c.gr === g) && fit(c))
  return <><div class="row sp dict-t"><input class="inp" type="search" style="max-width:360px" value={q} placeholder={tt('Tushunchani qidirish', 'Найти понятие')} aria-label={tt('Qidirish', 'Поиск')} onInput={e => set((e.target as HTMLInputElement).value)} /><div class="row"><Seg v={g} set={setG} items={GRADES()} label={tt('Sinf', 'Класс')} /><button class="btn line sm" onClick={() => print()}><Icon n="print" />{tt('Chop etish', 'Печать')}</button></div></div>
    {L.length ? (Object.keys(GROUPS) as Group[]).map(gr => { const X = L.filter(c => c.g === gr); return X.length ? <section key={gr} class="dict"><h2><i class="dot" style={`background:${GROUPS[gr].c}`} />{t(GROUPS[gr].n)}</h2>{X.map(c => <a key={c.id} class="dict-r" href={href('tezaurus/' + c.id)}><span><b>{t(c.n)}</b><small lang={lang() === 'ru' ? 'uz' : 'ru'}>{other(c)}</small></span><span><R x={plainT(c.d)} /></span><span class="dict-f">{c.f ? <Fx f={c.f} /> : null}</span></a>)}</section> : null }) : <Empty title={tt('Bunday tushuncha topilmadi', 'Такого понятия не нашлось')}><p>{tt('Yozilishini tekshiring yoki boshqa sinfni tanlang.', 'Проверьте написание или выберите другой класс.')}</p></Empty>}</>
}
function Train() {
  const [g, setG] = useState<0 | 7 | 8 | 9>(0), [seed, re] = useState(1), [res, end] = useState<[number, number] | null>(null), ids = useMemo(() => C.filter(c => !g || c.gr === g).map(c => c.id), [g])
  return <div class="narrow"><div class="row sp mb24"><Seg v={g} set={x => { setG(x); end(null); re(seed + 1) }} items={GRADES()} label={tt('Sinf', 'Класс')} /></div>{res ? <Say pose={res[0] >= res[1] * .75 ? 'iks_joy' : 'iks_think'} tone={res[0] >= res[1] * .75 ? 'ok' : undefined}><p><b>{tt(`${res[0]} / ${res[1]} to‘g‘ri.`, `Верно: ${res[0]} из ${res[1]}.`)}</b> {tt('Javoblaringiz «Mening tezaurusim» xaritasida ip bo‘lib ko‘rinadi.', 'Ваши ответы видны как нити на карте «Мой тезаурус».')}</p><button class="btn sm mt16" onClick={() => { end(null); re(seed + 1) }}>{tt('Yana sakkizta savol', 'Ещё восемь вопросов')}</button></Say> : <ConceptQuiz ids={ids} n={8} seed={seed * 31 + g} onEnd={(a, b) => end([a, b])} />}</div>
}

export default function Page({ path, q }: { path: string[]; q: URLSearchParams }) {
  const c = path[0] ? byId[path[0]] : null, st = me.use(), [tab, setTab] = useState<Tab>(TABS.includes(q.get('t') as Tab) ? q.get('t') as Tab : 'osmon'), [sel, pick] = useState<string | null>(byId[q.get('s') ?? ''] ? q.get('s') : null), [mine, setMine] = useState(q.get('m') === '1'), [grade, setGrade] = useState<0 | 7 | 8 | 9>(0), [grp, setGrp] = useState<Group | null>(null), [ab, setAb] = useState<[string, string]>(EX[0]), [noGL, setNo] = useState(false)
  useEffect(() => { const k = q.get('t') as Tab; if (TABS.includes(k)) setTab(k); if (q.get('m') === '1') setMine(true); const s = q.get('s') ?? ''; if (byId[s]) pick(s) }, [q])
  // on a phone the card is a sheet over the lower half: the picture moves under the header, and the sheet closes when the picture is scrolled away
  useEffect(() => { if (!sel || innerWidth > 900) return; const b = document.querySelector<HTMLElement>('.osm,.tm-b'); if (!b) return; scrollTo({ top: b.getBoundingClientRect().top + scrollY - 68, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); const t0 = performance.now(), f = () => { const r = b.getBoundingClientRect(); if (performance.now() - t0 > 900 && (r.bottom < 150 || r.top > innerHeight * .45)) pick(null) }; addEventListener('scroll', f, { passive: true }); return () => removeEventListener('scroll', f) }, [sel])
  const ss = KEYS.map(k => linkState(k, st)), I = integrity(ss), sky = tab === 'osmon', tone = (g: Group) => sky ? GROUPS[g].s : GROUPS[g].c, cnt = (s: string) => ss.filter(x => x === s).length, way = useMemo(() => chain(ab[0], ab[1]), [ab.join()])
  if (path[0] && !c) return <Empty title={tt('Bunday tushuncha yo‘q', 'Такого понятия нет')}><a class="btn" href={href('tezaurus')}>{tt('Tezaurus xaritasi', 'Карта тезауруса')}</a></Empty>
  if (c) return <Card c={c} key={c.id} />
  const names = C.map(x => [x.id, t(x.n)] as const).sort((a, b) => a[1].localeCompare(b[1])), Sel = ({ i }: { i: 0 | 1 }) => <select class="inp" value={ab[i]} aria-label={i ? tt('Qayerga', 'Куда') : tt('Qayerdan', 'Откуда')} onChange={e => { const v = (e.target as HTMLSelectElement).value; setAb(i ? [ab[0], v] : [v, ab[1]]) }}>{names.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select>
  const SAY: Record<Tab, string> = {
    osmon: tt(`${C.length} ta tushuncha va ular orasidagi ${LINKS.length} ta bog‘lanish. Osmonni aylantiring va yulduzni bosing.`, `${C.length} понятий и ${LINKS.length} связей между ними. Поверните небо и нажмите на звезду.`),
    xarita: tt('O‘sha tushunchalar tekis xaritada. Tushunchani bosing: ta’rifi, formulasi, grafigi va qo‘shnilari ochiladi.', 'Те же понятия на плоской карте. Нажмите на понятие: откроются определение, формула, график и соседи.'),
    zanjir: tt('Istalgan ikki tushuncha orasida mantiqiy yo‘l bor. Ularni tanlang va zanjirni o‘qing.', 'Между любыми двумя понятиями есть логический путь. Выберите их и прочитайте цепочку.'),
    lugat: tt(`${C.length} ta tushuncha o‘zbek va rus tillarida. So‘zning bir qismini yozish kifoya.`, `${C.length} понятий на русском и узбекском. Достаточно написать часть слова.`),
    mashq: tt('Sakkizta savol. Har bir javob bitta bog‘lanishni tekshiradi va uni osmoningizda yoqadi.', 'Восемь вопросов. Каждый ответ проверяет одну связь и зажигает её на вашем небе.')
  }
  const flt = <><Seg v={mine ? 1 : 0} set={k => { setMine(!!k); pick(null) }} items={[[0, tt('Normativ', 'Нормативный')], [1, tt('Mening tezaurusim', 'Мой тезаурус')]]} label={tt('Qaysi tezaurus', 'Какой тезаурус')} /><Seg v={grade} set={setGrade} items={GRADES()} label={tt('Sinf', 'Класс')} /></>
  const groups = (Object.keys(GROUPS) as Group[]).map(g => <button type="button" key={g} class={'chip' + (grp === g ? ' on' : '')} aria-pressed={grp === g} onClick={() => { setGrp(grp === g ? null : g); pick(null) }}><i class="dot" style={`background:${tone(g)}`} />{t(GROUPS[g].n)}</button>)
  const sum = I === null ? <p class="lead"><b>{sky ? tt('Osmoningiz hozircha qorong‘i.', 'Ваше небо пока тёмное.') : tt('Xarita hozircha bo‘sh.', 'Карта пока пустая.')}</b> {tt('Shaharlardagi savollarga javob bering yoki «Mashq»ni oching: har bir javob bitta ipni tekshiradi.', 'Отвечайте на вопросы в городах или откройте «Тренировку»: каждый ответ проверяет одну нить.')}</p> : <p class="lead"><b>{tt(`Butunlik ${I}%.`, `Целостность ${I}%.`)}</b> {tt(`${KEYS.length} ta bog‘lanishdan ${KEYS.length - cnt('none')} tasi tekshirilgan.`, `Проверено связей: ${KEYS.length - cnt('none')} из ${KEYS.length}.`)}</p>
  const sts = <div class="mine-n">{(['ok', 'weak', 'bad', 'none'] as const).map(s => <span key={s}><StTag s={s} /><b>{cnt(s)}</b></span>)}</div>
  return <><section class={'tzh' + (sky ? ' dome' : '') + (sel ? ' picked' : '')}>{sky ? <ThesaurusSky over sel={sel} pick={pick} mine={mine} st={st} grade={grade} group={grp} flat={() => setTab('xarita')} /> : null}
      <div class="tzh-in on-blue"><header class="tzh-t" data-over><h1>{tt('Interaktiv tezaurus', 'Интерактивный тезаурус')}</h1>{sky && mine ? <>{sum}{sts}</> : <p class="lead">{SAY[tab]}</p>}</header>
        <div class="tzh-n" data-over><Seg v={tab} set={k => { setTab(k); pick(null) }} items={[['osmon', tt('Osmon', 'Небо')], ['xarita', tt('Xarita', 'Карта')], ['zanjir', tt('Zanjir', 'Цепочка')], ['lugat', tt('Lug‘at', 'Словарь')], ['mashq', tt('Mashq', 'Тренировка')]]} label={tt('Ko‘rinish', 'Вид')} /></div>
        {sky ? <><div class="tzh-f" data-over><Find pick={pick} />{flt}</div><div class="tzh-g" data-over role="group" aria-label={tt('Guruhlar', 'Группы')}>{groups}</div></> : null}</div>
      {sky && sel ? <Peek id={sel} pick={pick} tone={tone} /> : null}</section>
    {sky ? null : <div class="tz">{tab === 'xarita' ? <><div class="wrap tz-t"><Find pick={pick} /><div class="row">{flt}</div></div>
      <div class="tm-w">{mine ? <div class="wrap mine-s">{sum}{sts}</div> : null}<TMap sel={sel} pick={pick} mine={mine} st={st} grade={grade} group={grp} panel={!!sel} />{sel ? <Peek id={sel} pick={pick} tone={tone} /> : null}</div>
      <div class="wrap chips tm-g" role="group" aria-label={tt('Guruhlar', 'Группы')}>{groups}</div></>
    : tab === 'zanjir' ? <><div class="wrap ch-f"><div class="ch-s2"><Sel i={0} /><button class="ibtn line" aria-label={tt('Almashtirish', 'Поменять местами')} onClick={() => setAb([ab[1], ab[0]])}><Icon n="shuffle" /></button><Sel i={1} /></div><div class="chips">{EX.map(e => <button type="button" key={e.join()} class={'chip' + (e.join() === ab.join() ? ' on' : '')} onClick={() => setAb(e)}>{shortName(e[0])} – {shortName(e[1])}</button>)}</div>
        {way && way.length > 1 ? <ol class="way">{way.map((x, i) => <li key={x.id}>{i && x.link ? <><i>{t(KIND[x.link.k].n)}</i><p>{linkText(x.link)}</p></> : null}<a class="knot" style={`background:${GROUPS[byId[x.id].g].c}`} href={href('tezaurus/' + x.id)}>{shortName(x.id)}</a></li>)}</ol> : <p class="muted">{ab[0] === ab[1] ? tt('Ikki xil tushuncha tanlang.', 'Выберите два разных понятия.') : tt('Bu juftlik uchun yo‘l topilmadi.', 'Для этой пары путь не найден.')}</p>}</div>
        <div class="tm-w">{noGL ? <TMap sel={null} pick={id => { if (id) go('tezaurus/' + id) }} st={st} path={way?.map(x => x.id) ?? null} /> : <ThesaurusSky pick={id => { if (id) go('tezaurus/' + id) }} st={st} path={way && way.length > 1 ? way.map(x => x.id) : null} flat={() => setNo(true)} />}</div></>
      : <div class="wrap sec-s">{tab === 'lugat' ? <Dict /> : <Train />}</div>}</div>}
    {tab === 'xarita' || tab === 'osmon' ? <section class="sec tint"><div class="wrap ystat"><div><h2>{tt('Ikki xil tezaurus', 'Два тезауруса')}</h2><p class="lead mt16">{tt('Normativ tezaurus mavzu qanday tuzilganini ko‘rsatadi. Shaxsiy tezaurus esa o‘quvchining boshida nima bilan nima bog‘langanini ko‘rsatadi. Xato — bu shaxsiy tezaurusdagi uzilgan yoki noto‘g‘ri bog‘langan ip.', 'Нормативный тезаурус показывает, как устроена тема. Личный показывает, что с чем связано в голове ученика. Ошибка — это порванная или неверно привязанная нить в личном тезаурусе.')}</p><a class="lnk mt16" href={href('xatolar')}>{tt('Xatolar xaritasi', 'Карта ошибок')}<Icon n="right" /></a></div><div class="col g24"><Thread a={T_('Qiyalik', 'Наклон')} b={T_('Tezlik', 'Скорость')} st="ok" /><Thread a={T_('Modul', 'Модуль')} b={T_('Masofa', 'Расстояние')} st="weak" /><Thread a={T_('Grafik', 'График')} b={T_('Yo‘l rasmi', 'Рисунок пути')} st="bad" /></div></div></section> : null}</>
}
