import { useEffect, useRef, useState } from 'preact/hooks'
import { R, t, tt, T_, type T } from '../i18n'
import { CITIES, STEPS, STEP_N, type StepId } from '../data/cities'
import { errById } from '../data/errors'
import { OUTLINE, SPOTS } from '../data/outline'
import { byId, LINKS, linkKey } from '../data/thesaurus'
import { settled } from '../moves'
import { go, href } from '../router'
import { broken, doneCount, errState, integrity, isDone, linkState, me, resetMe } from '../state'
import { Fx } from '../ui/formula'
import { Icon, Modal } from '../ui/kit'
import { Plate } from '../ui/plate'
import { Thread } from '../ui/thread'
import { Diploma } from './yorliq'

const ROWS: [7 | 8 | 9, T][] = [[7, T_('Moslikdan to‘g‘ri chiziqqa', 'От соответствия к прямой')], [8, T_('Egri chiziqlar paydo bo‘ladi', 'Появляются кривые')], [9, T_('Parabola, kub va haqiqiy hayot', 'Парабола, куб и реальная жизнь')]]
const WHAT: Record<StepId, T> = {
  hikoya: T_('Shaharning jonli modeli va grafik birga harakatlanadi. Uchta topshiriq qonuniyatni o‘zingiz topishga yordam beradi.', 'Живая модель города движется вместе с графиком. Три задания помогают найти закономерность самому.'),
  tezaurus: T_('Shaharning tushunchalari zanjir bo‘lib ulanadi: ta’rif, formula, grafik.', 'Понятия города соединяются в цепочку: определение, формула, график.'),
  lab: T_('Simulyatorda grafikni nishonga olib borasiz va koeffitsiyentlar ma’nosini his qilasiz.', 'В симуляторе вы подводите график к мишени и чувствуете смысл коэффициентов.'),
  masala: T_('PISA uslubidagi vaziyat: ma’lumotni o‘qish, model tuzish, xulosa chiqarish.', 'Ситуация в стиле PISA: прочитать данные, составить модель, сделать вывод.'),
  darvoza: T_('To‘rtta mezon bo‘yicha to‘rtta savol. Xato bo‘lsa, qaysi bog‘lanish uzilgani ko‘rsatiladi.', 'Четыре вопроса по четырём критериям. Если есть ошибка, видно, какая связь порвалась.')
}
/** the road runs left to right, then back, then left to right again; pieces are painted after finished cities */
const X = [192, 574, 956], Y = [218, 698, 1178], P = CITIES.map((_, i) => { const r = Math.floor(i / 3), c = i % 3; return [X[r === 1 ? 2 - c : c], Y[r]] })
const seg = (i: number) => { const [a, b] = P[i], [c, d] = P[i + 1]; if (b === d) { const m = (a + c) / 2, h = i % 2 ? 62 : -62; return `M${a} ${b}Q${(a + m) / 2} ${b + h} ${m} ${b}T${c} ${d}` } const s = a > 574 ? 1 : -1; return `M${a} ${b}C${a + s * 236} ${b + 6} ${a + s * 236} ${d - 6} ${c} ${d}` }

/** the relief map: nine sights, the route in the air, Iks on a flying carpet; the card says the same in words */
function World({ n, cur, all, next }: { n: number[]; cur: number; all: number; next: StepId }) {
  const box = useRef<HTMLDivElement>(null), txt = useRef<HTMLDivElement>(null), card = useRef<HTMLDivElement>(null), api = useRef<import('../three/world').World3 | null>(null), [i, set] = useState(cur), [mode, setMode] = useState<'' | 'on' | 'flat' | 'dive'>(''), c = CITIES[i], full = all === 45
  const stops = () => CITIES.map((q, k) => ({ id: q.id, no: q.no, name: t(q.n), done: n[k] })), pick = useRef<(k: number) => void>(() => { /* later */ }); pick.current = k => { const j = (k + 9) % 9; set(j); api.current?.go(j) }
  useEffect(() => {
    let dead = false
    import('../three/world').then(async m => {
      await settled(); if (dead || !box.current) return; if (!(await import('../three/stage')).hasGL()) { setMode('flat'); return }
      const pads = (): [number, number, number, number] => [62, 40, innerWidth < 1100 && innerWidth > 859 ? 110 : 40, 40], w = await m.mountWorld(box.current, stops(), cur, k => pick.current(k), pads)
      if (dead) { w.dispose(); return } api.current = w; setMode('on')
    }).catch(() => { if (!dead) setMode('flat') })
    return () => { dead = true; api.current?.dispose(); api.current = null }
  }, [])
  useEffect(() => { api.current?.set(stops()) }, [t(CITIES[0].n), n.join()])
  const path = `shahar/${c.id}` + (i === cur && !full ? `/${next}` : ''), enter = (e: MouseEvent) => { if (!api.current || e.ctrlKey || e.metaKey || e.shiftKey || e.button || matchMedia('(prefers-reduced-motion: reduce)').matches) return; e.preventDefault(); setMode('dive'); window.scrollTo({ top: 0, behavior: 'smooth' }); api.current.dive(i).then(() => go(path)) }
  return <section class={'wm on-blue ' + mode}>
    <svg class="wm-o" viewBox="-4 -4 200 136" aria-hidden="true"><path class="wo-l" pathLength="1" d={OUTLINE} /><path class="wo-r" d={'M' + SPOTS.map(p => p.join(' ')).join('L')} />{SPOTS.map(([x, y], k) => <circle key={k} cx={x} cy={y} r="2.3" style={`animation-delay:${.5 + k * .13}s`} />)}</svg>
    <div class="wm-c" ref={box} role="img" aria-label={tt('O‘zbekistonning relyef xaritasi: to‘qqiz shahar va ular orasidagi yo‘l, uchar gilamda Iks', 'Рельефная карта Узбекистана: девять городов, маршрут между ними и Икс на ковре-самолёте')} />
    {mode === 'flat' ? <img class="wm-p" src="./img/world.webp" alt="" width="1500" height="900" /> : null}
    <div class="wrap wm-w">
      <div class="wm-t" ref={txt}><h1>{tt('Funksiyalar Ipak yo‘li', 'Шёлковый путь функций')}</h1><p class="lead">{tt('To‘qqiz shahar, har birida bitta funksiya va besh qadam. Shaharni xaritadan tanlang, Iks u yerga uchib boradi.', 'Девять городов, в каждом — одна функция и пять шагов. Выберите город на карте, и Икс прилетит туда на ковре.')}</p>
        <p class="wm-a"><span class="meter" aria-hidden="true"><i style={`width:${all / 45 * 100}%`} /></span>{tt(`${all} / 45 qadam`, `Пройдено шагов: ${all} из 45`)}</p>{full ? <a class="btn saf" href={href('yol/yorliq')}>{tt('Yorliqni olish', 'Получить грамоту')}<Icon n="right" /></a> : null}</div>
      <div class="wm-k" ref={card}><div class="wm-h"><button type="button" class="ibtn line" aria-label={tt('Oldingi shahar', 'Предыдущий город')} onClick={() => pick.current(i - 1)}><Icon n="left" /></button><span>{tt(`${c.no}-shahar, ${c.gr}-sinf`, `Город ${c.no}, ${c.gr} класс`)}</span><button type="button" class="ibtn line" aria-label={tt('Keyingi shahar', 'Следующий город')} onClick={() => pick.current(i + 1)}><Icon n="right" /></button></div>
        <div key={c.id} class="wm-b" aria-live="polite"><h2>{t(c.n)}</h2><p>{t(c.topic)}</p><p class="wm-f"><Fx f={c.f} /></p><ol class="wm-s" aria-label={tt(`${n[i]} / 5 qadam`, `${n[i]} из 5 шагов`)}>{STEPS.map((s, k) => <li key={s} class={k < n[i] ? 'on' : ''}>{t(STEP_N[s])}</li>)}</ol></div>
        <a class="btn saf big" href={href(path)} onClick={enter}>{i === cur && all && !full ? tt('Davom etish', 'Продолжить') : tt('Shaharga kirish', 'Войти в город')}<Icon n="right" /></a></div>
    </div>
    <p class="wm-n">{tt('Sxematik xarita: relyef shartli, binolar kattalashtirilgan. Kontur: Natural Earth.', 'Схематичная карта: рельеф условный, здания увеличены. Контур: Natural Earth.')}</p>
  </section>
}

export default function Page({ path }: { path: string[] }) { return path[0] === 'yorliq' ? <Diploma /> : <Route /> }
function Route() {
  const st = me.use(), n = CITIES.map(c => doneCount(c.id, st)), cur = Math.max(0, n.findIndex(x => x < 5)), all = n.reduce((a, b) => a + b, 0), I = integrity([...new Set(LINKS.map(linkKey))].map(k => linkState(k, st))), bad = broken(st).slice(0, 3), [ask, set] = useState(false), full = all === 45
  const nextOf = STEPS.find(s => !isDone(CITIES[cur].id, s, st)) ?? 'hikoya'
  return <><World n={n} cur={cur} all={all} next={nextOf} />
    <div class="wrap ymap"><svg class="ymap-r" viewBox="0 0 1148 1440" preserveAspectRatio="none" aria-hidden="true"><path class="r0" d={P.slice(0, -1).map((_, i) => seg(i)).join('')} />{P.slice(0, -1).map((_, i) => n[i] === 5 ? <path key={i} class="r1" d={seg(i)} /> : null)}<path class="r2" d={P.slice(0, -1).map((_, i) => seg(i)).join('')} /></svg>
      {ROWS.map(([g, name], r) => <section key={g} class={'yr' + (r === 1 ? ' back' : '')}><h2><span>{tt(`${g}-sinf`, `${g} класс`)}</span> {t(name)}</h2><div class="yr-g">{CITIES.slice(r * 3, r * 3 + 3).map((c, j) => { const i = r * 3 + j; return <a key={c.id} class={'yc' + (i === cur && !full ? ' cur' : '')} href={href('shahar/' + c.id)}><span class="yc-p"><Plate city={c} done={n[i]} />{i === cur && !full ? <img class="yc-i" src="./img/iks_hello.webp" alt={tt('Iks shu yerda', 'Икс здесь')} width="120" height="120" /> : null}</span><span class="yc-t"><b>{t(c.n)}</b><span>{t(c.topic)}</span><Fx f={c.f} /><small>{n[i] === 5 ? tt('naqsh to‘liq', 'узор готов') : tt(`${n[i]} / 5 qadam`, `${n[i]} из 5 шагов`)}</small></span></a> })}</div></section>)}</div>
    <section class="sec tint"><div class="wrap"><h2>{tt('Har bir shaharda besh qadam', 'Пять шагов в каждом городе')}</h2><ol class="five mt24">{STEPS.map((s, i) => <li key={s}><i>{i + 1}</i><h3>{t(STEP_N[s])}</h3><p>{t(WHAT[s])}</p></li>)}</ol></div></section>
    <section class="sec"><div class="wrap ystat"><div><h2>{tt('Tezaurusingiz holati', 'Состояние вашего тезауруса')}</h2>{I === null ? <p class="lead mt16">{tt('Hali birorta bog‘lanish tekshirilmagan. Birinchi shahardan boshlang: savollarga javob berganingiz sari bu yerda iplar paydo bo‘ladi.', 'Пока не проверена ни одна связь. Начните с первого города: по мере ответов здесь появятся нити.')}</p> : <><p class="big-n">{I}%</p><p class="lead">{tt('Tekshirilgan bog‘lanishlarning mustahkam ulushi.', 'Доля прочных связей среди проверенных.')}</p></>}
        <div class="row mt24"><a class="btn line" href={href('tezaurus')}>{tt('Tezaurus xaritasi', 'Карта тезауруса')}</a>{all || I !== null || st.att.length ? <button class="lnk" onClick={() => set(true)}><Icon n="user" />{tt('Boshqa o‘quvchi uchun boshidan', 'Начать заново для другого ученика')}</button> : null}</div></div>
      <div>{bad.length ? <><h3 class="mb16">{tt('Avval shu iplarni bog‘lang', 'Сначала свяжите эти нити')}</h3><ul class="torn-l">{bad.map(e => <li key={e.id}><Thread a={byId[e.link[0]].n} b={byId[e.link[1]].n} st={errState(e.id, st)} /><p><b><R x={errById[e.id].n} />.</b> <a href={href('xato/' + e.id)}>{tt('Tiklash', 'Связать')}</a></p></li>)}</ul></> : <div class="ystat-p"><Thread big a={tt('Formula', 'Формула')} b={tt('Grafik', 'График')} st={I === null ? 'none' : 'ok'} /><p class="muted mt16 ctr">{I === null ? tt('Bog‘lanish hali tekshirilmagan', 'Связь ещё не проверена') : tt('Uzilgan bog‘lanish yo‘q', 'Порванных связей нет')}</p></div>}</div></div></section>
    <Modal open={ask} close={() => set(false)} title={tt('Boshidan boshlaymizmi?', 'Начать с начала?')}><p>{tt('Shu qurilmadagi barcha qadamlar, ballar va test natijalari o‘chadi. Test topshirgan bo‘lsangiz, avval natija kodini ustozga bering.', 'На этом устройстве сотрутся все шаги, баллы и результаты тестов. Если вы проходили тест, сначала передайте код результата учителю.')}</p><div class="row mt24"><button class="btn anor" onClick={() => { resetMe(); set(false) }}>{tt('O‘chirish', 'Стереть')}</button><button class="btn line" onClick={() => set(false)}>{tt('Bekor qilish', 'Отмена')}</button></div></Modal></>
}
