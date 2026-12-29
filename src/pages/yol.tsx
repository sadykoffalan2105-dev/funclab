import { useEffect, useRef, useState } from 'preact/hooks'
import { R, t, tt, T_, type T } from '../i18n'
import { CITIES, STEPS, STEP_N, type StepId } from '../data/cities'
import { errById } from '../data/errors'
import { byId, LINKS, linkKey } from '../data/thesaurus'
import { BY, legTo } from '../data/trips'
import { settled } from '../moves'
import { go, href } from '../router'
import { broken, doneCount, errState, integrity, isDone, linkState, me, resetMe } from '../state'
import { MapFlat } from '../ui/flat'
import { Fx } from '../ui/formula'
import { Journey } from '../ui/journey'
import { Icon, Modal } from '../ui/kit'
import { Thread } from '../ui/thread'
import { Diploma } from './yorliq'

const WHAT: Record<StepId, T> = {
  hikoya: T_('Shaharning jonli modeli va grafik birga harakatlanadi. Uchta topshiriq qonuniyatni o‘zingiz topishga yordam beradi.', 'Живая модель города движется вместе с графиком. Три задания помогают найти закономерность самому.'),
  tezaurus: T_('Shaharning tushunchalari zanjir bo‘lib ulanadi: ta’rif, formula, grafik.', 'Понятия города соединяются в цепочку: определение, формула, график.'),
  lab: T_('Simulyatorda grafikni nishonga olib borasiz va koeffitsiyentlar ma’nosini his qilasiz.', 'В симуляторе вы подводите график к мишени и чувствуете смысл коэффициентов.'),
  masala: T_('PISA uslubidagi vaziyat: ma’lumotni o‘qish, model tuzish, xulosa chiqarish.', 'Ситуация в стиле PISA: прочитать данные, составить модель, сделать вывод.'),
  darvoza: T_('To‘rtta mezon bo‘yicha to‘rtta savol. Xato bo‘lsa, qaysi bog‘lanish uzilgani ko‘rsatiladi.', 'Четыре вопроса по четырём критериям. Если есть ошибка, видно, какая связь порвалась.')
}
const OWN = T_('Mening shahrim', 'Мой город')
/** the relief map: nine cities, the route in the air, Iks in an air taxi, the plan of the pupil's own city; the card says the same in words */
function World({ n, cur, all, next }: { n: number[]; cur: number; all: number; next: StepId }) {
  const box = useRef<HTMLDivElement>(null), txt = useRef<HTMLDivElement>(null), card = useRef<HTMLDivElement>(null), api = useRef<import('../three/world').World3 | null>(null), [i, set] = useState(cur), [mode, setMode] = useState<'' | 'on' | 'flat' | 'dive'>(''), [night, dark] = useState(false), [pic, setPic] = useState(true), at = useRef(cur), c = CITIES[i], full = all === 45
  const stops = () => CITIES.map((q, k) => ({ id: q.id, no: q.no, name: t(q.n), done: n[k] })), pick = useRef<(k: number) => void>(() => { /* later */ }); pick.current = k => { const j = (k + 9) % 9; at.current = j; set(j); api.current?.go(j) }
  useEffect(() => {
    let dead = false
    Promise.all([import('../three/world'), import('../three/stage')]).then(async ([m, s]) => {
      if (!s.hasGL()) { if (!dead) setMode('flat'); return } m.soon(box.current?.clientWidth ?? innerWidth); await settled(); if (dead || !box.current) return
      const pads = (): [number, number, number, number] => [62, 40, innerWidth < 1100 && innerWidth > 859 ? 110 : 40, 40], w = await m.mountWorld(box.current, stops(), t(OWN), cur, k => pick.current(k), () => go('shahrim'), pads)
      if (dead) { w.dispose(); return } api.current = w; if (at.current !== cur) w.go(at.current); setMode('on')
    }).catch(() => { if (!dead) setMode('flat') })
    return () => { dead = true; api.current?.dispose(); api.current = null }
  }, [])
  useEffect(() => { api.current?.set(stops(), t(OWN)) }, [t(CITIES[0].n), n.join()])
  useEffect(() => { api.current?.night(night) }, [night, mode])
  /* until the live map is ready the same map stands here as a picture: a city can already be chosen on it */
  useEffect(() => { if (mode !== 'on') return; const k = setTimeout(() => setPic(false), 800); return () => clearTimeout(k) }, [mode])
  const path = `shahar/${c.id}` + (i === cur && !full ? `/${next}` : ''), enter = (e: MouseEvent) => { if (!api.current || e.ctrlKey || e.metaKey || e.shiftKey || e.button || matchMedia('(prefers-reduced-motion: reduce)').matches) return; e.preventDefault(); setMode('dive'); window.scrollTo({ top: 0, behavior: 'smooth' }); api.current.dive(i).then(() => go(path)) }
  return <section class={'wm on-blue ' + mode + (mode === '' ? 'still' : '') + (night ? ' night' : '')}>{mode === 'on' ? <button type="button" class="wm-d" aria-pressed={night} onClick={() => dark(!night)}><Icon n={night ? 'sun' : 'moon'} />{night ? tt('Kunduz', 'День') : tt('Tun', 'Ночь')}</button> : null}
    <div class="wm-c" ref={box} role="img" aria-label={tt('O‘zbekistonning relyef xaritasi: to‘qqiz shahar, ular orasidagi yo‘l va aerotaksida Iks', 'Рельефная карта Узбекистана: девять городов, маршрут между ними и Икс в аэротакси')} />
    {pic ? <MapFlat stops={stops()} cur={i} pick={k => pick.current(k)} own={t(OWN)} /> : null}
    <div class="wrap wm-w">
      <div class="wm-t" ref={txt}><h1>{tt('Funksiyalarning yangi Ipak yo‘li', 'Новый Шёлковый путь функций')}</h1><p class="lead">{tt('Zamonaviy O‘zbekistonning to‘qqiz shahri, har birida bitta funksiya va besh qadam. Shaharni xaritadan tanlang, Iks u yerga aerotaksida uchib boradi.', 'Девять городов современного Узбекистана, в каждом — одна функция и пять шагов. Выберите город на карте, и Икс прилетит туда на аэротакси.')}</p>
        <p class="wm-a"><span class="meter" aria-hidden="true"><i style={`width:${all / 45 * 100}%`} /></span>{tt(`${all} / 45 qadam`, `Пройдено шагов: ${all} из 45`)}</p>{full ? <a class="btn saf" href={href('yol/yorliq')}>{tt('Yorliqni olish', 'Получить грамоту')}<Icon n="right" /></a> : null}</div>
      <div class="wm-k" ref={card}><div class="wm-h"><button type="button" class="ibtn line" aria-label={tt('Oldingi shahar', 'Предыдущий город')} onClick={() => pick.current(i - 1)}><Icon n="left" /></button><span>{tt(`${c.no}-shahar, ${c.gr}-sinf`, `Город ${c.no}, ${c.gr} класс`)}</span><button type="button" class="ibtn line" aria-label={tt('Keyingi shahar', 'Следующий город')} onClick={() => pick.current(i + 1)}><Icon n="right" /></button></div>
        <div key={c.id} class="wm-b" aria-live="polite"><h2>{t(c.n)}</h2><p>{t(c.topic)}</p><p class="wm-f"><Fx f={c.f} /></p><ol class="wm-s" aria-label={tt(`${n[i]} / 5 qadam`, `${n[i]} из 5 шагов`)}>{STEPS.map((s, k) => <li key={s} class={k < n[i] ? 'on' : ''}>{t(STEP_N[s])}</li>)}</ol></div>
        <a class="btn saf big" href={href(path)} onClick={enter}>{i === cur && all && !full ? tt('Davom etish', 'Продолжить') : tt('Shaharga kirish', 'Войти в город')}<Icon n="right" /></a>{legTo(c.id) ? <a class="btn line wm-j" href={href('sayohat/' + c.id)}><Icon n="play" s={17} />{t(BY[legTo(c.id)!.ride])}</a> : null}</div>
    </div>
    <p class="wm-n">{tt('Sxematik xarita: relyef shartli, binolar kattalashtirilgan. Kontur: Natural Earth.', 'Схематичная карта: рельеф условный, здания увеличены. Контур: Natural Earth.')}</p>
  </section>
}

export default function Page({ path }: { path: string[] }) { return path[0] === 'yorliq' ? <Diploma /> : <Route /> }
function Route() {
  const st = me.use(), n = CITIES.map(c => doneCount(c.id, st)), cur = Math.max(0, n.findIndex(x => x < 5)), all = n.reduce((a, b) => a + b, 0), I = integrity([...new Set(LINKS.map(linkKey))].map(k => linkState(k, st))), bad = broken(st).slice(0, 3), [ask, set] = useState(false)
  const nextOf = STEPS.find(s => !isDone(CITIES[cur].id, s, st)) ?? 'hikoya'
  return <><World n={n} cur={cur} all={all} next={nextOf} />
    <Journey />
    <section class="sec tint"><div class="wrap"><h2>{tt('Har bir shaharda besh qadam', 'Пять шагов в каждом городе')}</h2><ol class="five mt24">{STEPS.map((s, i) => <li key={s}><i>{i + 1}</i><h3>{t(STEP_N[s])}</h3><p>{t(WHAT[s])}</p></li>)}</ol></div></section>
    <section class="sec"><div class="wrap ystat"><div><h2>{tt('Tezaurusingiz holati', 'Состояние вашего тезауруса')}</h2>{I === null ? <p class="lead mt16">{tt('Hali birorta bog‘lanish tekshirilmagan. Birinchi shahardan boshlang: savollarga javob berganingiz sari bu yerda iplar paydo bo‘ladi.', 'Пока не проверена ни одна связь. Начните с первого города: по мере ответов здесь появятся нити.')}</p> : <><p class="big-n">{I}%</p><p class="lead">{tt('Tekshirilgan bog‘lanishlarning mustahkam ulushi.', 'Доля прочных связей среди проверенных.')}</p></>}
        <div class="row mt24"><a class="btn line" href={href('tezaurus')}>{tt('Tezaurus xaritasi', 'Карта тезауруса')}</a>{all || I !== null || st.att.length ? <button class="lnk" onClick={() => set(true)}><Icon n="user" />{tt('Boshqa o‘quvchi uchun boshidan', 'Начать заново для другого ученика')}</button> : null}</div></div>
      <div>{bad.length ? <><h3 class="mb16">{tt('Avval shu iplarni bog‘lang', 'Сначала свяжите эти нити')}</h3><ul class="torn-l">{bad.map(e => <li key={e.id}><Thread a={byId[e.link[0]].n} b={byId[e.link[1]].n} st={errState(e.id, st)} /><p><b><R x={errById[e.id].n} />.</b> <a href={href('xato/' + e.id)}>{tt('Tiklash', 'Связать')}</a></p></li>)}</ul></> : <div class="ystat-p"><Thread big a={tt('Formula', 'Формула')} b={tt('Grafik', 'График')} st={I === null ? 'none' : 'ok'} /><p class="muted mt16 ctr">{I === null ? tt('Bog‘lanish hali tekshirilmagan', 'Связь ещё не проверена') : tt('Uzilgan bog‘lanish yo‘q', 'Порванных связей нет')}</p></div>}</div></div></section>
    <Modal open={ask} close={() => set(false)} title={tt('Boshidan boshlaymizmi?', 'Начать с начала?')}><p>{tt('Shu qurilmadagi barcha qadamlar, ballar va test natijalari o‘chadi. Test topshirgan bo‘lsangiz, avval natija kodini ustozga bering.', 'На этом устройстве сотрутся все шаги, баллы и результаты тестов. Если вы проходили тест, сначала передайте код результата учителю.')}</p><div class="row mt24"><button class="btn anor" onClick={() => { resetMe(); set(false) }}>{tt('O‘chirish', 'Стереть')}</button><button class="btn line" onClick={() => set(false)}>{tt('Bekor qilish', 'Отмена')}</button></div></Modal></>
}
