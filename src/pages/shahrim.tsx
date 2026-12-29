import { useEffect, useMemo, useRef, useState } from 'preact/hooks'
import { lang, R, t, tt } from '../i18n'
import { CITIES, STEPS, STEP_N } from '../data/cities'
import { AREAS, PEOPLE } from '../data/story'
import { byId } from '../data/thesaurus'
import { settled } from '../moves'
import { href, route } from '../router'
import { me, type St } from '../state'
import { cityState } from '../ui/built'
import { Fx } from '../ui/formula'
import { Icon } from '../ui/kit'
import type { MyCity, MyView } from '../three/mycity'

const nf = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, '\u00a0')
const view = (st: St): MyView => { const { built, bad, next } = cityState(st); return { built, bad, next, names: AREAS.map(a => t(a.n)), forms: AREAS.map(a => a.s) } }

/** The pupil's own city: the picture, the card of a district, a question about the plan */
export default function Page() {
  const st = me.use(), S = cityState(st), { built, all, next } = S, box = useRef<HTMLDivElement>(null), api = useRef<MyCity | null>(null), [ask] = useState(() => { const q = route.get().q, n = q.has('n') ? +q.get('n')! : -1, d = q.has('d') ? +q.get('d')! : n >= 0 ? Math.floor(n / 5) : -1; return { n: n >= 0 && n < 45 && built[n] ? n : -1, d: d >= 0 && d < 9 ? d : -1 } }), [at, pick] = useState(ask.d), [mode, setMode] = useState<'' | 'on' | 'flat'>(''), [pic, setPic] = useState(true), [plan, setPlan] = useState(false), [eve, setEve] = useState(true), [act, setAct] = useState(-9), full = all === 45, on = act > -9, busy = useRef(false)
  const go = useRef<(k: number) => void>(() => { /* later */ }); go.current = k => { setPlan(false); pick(k); api.current?.go(k) }
  useEffect(() => {
    let dead = false
    Promise.all([import('../three/mycity'), import('../three/stage')]).then(async ([m, s]) => {
      if (!s.hasGL()) { if (!dead) setMode('flat'); return } s.order('mycity', 'things', 'iks', 'igrek'); await settled(); if (dead || !box.current) return
      const v0 = view(me.get()), w = await m.mountMyCity(box.current, ask.n < 0 ? v0 : { ...v0, built: v0.built.map((b, i) => b && i !== ask.n), next: ask.n }, { intro: ask.d < 0, at: ask.d, pick: k => go.current(k), avoid: () => [...document.querySelectorAll('.my-t, .my-k, .my-b')].map(e => e.getBoundingClientRect()) }); if (dead) { w.dispose(); return } api.current = w; if (import.meta.env.DEV) Object.assign(window, { myApi: w }); setMode('on'); if (ask.n >= 0) setTimeout(() => { if (!dead) w.set(view(me.get())) }, 1100)
    }).catch(e => { if (import.meta.env.DEV) console.error(e); if (!dead) setMode('flat') })
    return () => { dead = true; api.current?.dispose(); api.current = null }
  }, [])
  const first = useRef(true); useEffect(() => { if (first.current) { first.current = false; return } if (!busy.current) api.current?.set(view(st)) }, [st, lang()])
  /* the night show; before the city is ready it shows what the city will become */
  const party = () => { const w = api.current; if (!w) return; busy.current = true; pick(-1); setPlan(false); w.set({ ...view(me.get()), built: Array(45).fill(true), bad: Array(9).fill(false), next: -1 }, false); setAct(-1); w.feast(setAct, !full); scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }) }
  const hush = () => { busy.current = false; setAct(-9); api.current?.hush(); api.current?.set(view(me.get()), false) }
  useEffect(() => { if (!on) return; const k = (e: KeyboardEvent) => { if (e.key === 'Escape') hush() }; addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, [on])
  useEffect(() => { if (mode === 'on' && route.get().q.has('b')) party() }, [mode])
  useEffect(() => { if (mode !== 'on') return; const k = setTimeout(() => setPic(false), 900); return () => clearTimeout(k) }, [mode])
  useEffect(() => { api.current?.plan(plan) }, [plan, mode]); useEffect(() => { api.current?.night(eve) }, [eve, mode])
  const nk = Math.floor(next / 5), ns = next % 5, nA = AREAS[nk], stage = (k: number) => STEPS.filter((_, i) => built[k * 5 + i]).length
  return <>
    <section class={'my on-blue ' + (mode || 'still') + (eve ? ' eve' : '') + (on ? ' show' : '')}>
      <div class="my-c" ref={box} role="img" aria-label={tt(`Mening shahrim: 45 qismdan ${all} tasi qurilgan`, `Мой город: построено ${all} из 45 частей`)} />
      {!pic ? null : full ? <img class="my-f" src="./img/mycity.webp" srcset="./img/mycity_s.webp 900w, ./img/mycity.webp 1600w" sizes="100vw" alt="" width="1600" height="900" /> : <img class="my-f" src={`./img/mycity_${Math.floor(all / 9)}.webp`} alt="" width="1280" height="720" />}
      {mode === 'on' ? <div class="my-b"><button type="button" class="pill" aria-pressed={plan} onClick={() => { pick(-1); api.current?.go(-1); setPlan(!plan) }}><Icon n="grid" />{tt('Reja', 'План')}</button><button type="button" class="pill" onClick={() => setEve(!eve)}><Icon n={eve ? 'sun' : 'moon'} />{eve ? tt('Kunduz', 'День') : tt('Kech', 'Вечер')}</button>{all ? <button type="button" class="pill" onClick={() => { pick(-1); setPlan(false); api.current?.replay() }}><Icon n="play" s={17} />{tt('Qurilish filmi', 'Как строили')}</button> : null}</div> : null}
      <div class="wrap my-w">
        <div class="my-t"><h1>{tt('Mening shahrim', 'Мой город')}</h1>
          <p class="lead">{full ? tt('Shahar tayyor. To‘qqizta sir, to‘qqizta funksiya, va ularning hammasi birga ishlayapti.', 'Город готов. Девять секретов, девять функций, и все они работают вместе.') : all ? <R x={AREAS[nk].need} /> : <R x={tt('Hozircha bu yerda cho‘l va ikkita to‘g‘ri chiziq bor: $x$ o‘qi va $y$ o‘qi. Qolganini siz qurasiz: to‘qqiz shaharning har biri bittadan sirini ochadi.', 'Пока здесь степь и две прямые: ось $x$ и ось $y$. Всё остальное построите вы: каждый из девяти городов откроет один секрет.')} />}</p>
        </div>
        <div class="my-m"><p class="my-n"><b>{all}<small> / 45</small></b><span>{tt('qism', 'частей')}</span></p><p class="my-n"><b>{nf(all * PEOPLE)}</b><span>{tt('aholi', 'жителей')}</span></p>
          <span class="meter" aria-hidden="true"><i style={`width:${all / 45 * 100}%`} /></span></div>
        <div class="my-k">{at >= 0 ? <Area key={at} k={at} st={st} S={S} go={k => go.current(k)} /> : full ? <div class="my-a"><h2>{tt('Shahar tayyor', 'Город готов')}</h2><p>{tt('Bayram kechasi: dronlar, favvora va chiroqlar birga ishlaydi.', 'Праздничная ночь: дроны, фонтан и огни работают вместе.')}</p><button type="button" class="btn saf big" disabled={mode !== 'on'} onClick={party}>{tt('Bayramni boshlash', 'Начать праздник')}<Icon n="play" s={18} /></button><a class="btn line" href={href('yol/yorliq')}>{tt('Shahar kaliti: yorliq', 'Ключ от города: грамота')}</a></div>
          : <div class="my-a"><p class="my-h">{tt('Keyingi qism', 'Следующая часть')}</p><h2>{t(nA.parts[ns])}</h2><p>{tt(`«${nA.n.uz}» mavzesi, ${CITIES[nk].n.uz} shahrining ${ns + 1}-qadami: ${STEP_N[STEPS[ns]].uz.toLowerCase()}.`, `Район «${nA.n.ru}», шаг ${ns + 1} в городе ${CITIES[nk].n.ru}: ${STEP_N[STEPS[ns]].ru.toLowerCase()}.`)}</p><a class="btn saf big" href={href(`shahar/${nA.id}/${STEPS[ns]}`)}>{tt('Qurish', 'Построить')}<Icon n="right" /></a><button type="button" class="btn line" onClick={() => go.current(nk)}>{tt('Mavzeni ko‘rish', 'Посмотреть район')}</button>{mode === 'on' ? <button type="button" class="my-v" onClick={party}><Icon n="eye" s={19} />{tt('Tayyor shaharni ko‘rish', 'Увидеть готовый город')}</button> : null}</div>}</div>
      </div>
      {on ? <div class="my-x"><div class="my-xt" key={act} aria-live="polite">{act < 0 ? <h2>{full ? tt('To‘qqiz sir bir kechada', 'Девять секретов за одну ночь') : tt('Shahringiz shunday bo‘ladi', 'Таким станет ваш город')}</h2>
        : act < 9 ? <><h2>{t(AREAS[act].n)}<Fx f={AREAS[act].f} /></h2><p>{t(AREAS[act].done)}</p></>
        : <><h2>{full ? tt('Shahar bog‘lanishlarga tayanadi', 'Город держится на связях') : tt('Birinchi bekatdan boshlang', 'Дело за вами')}</h2><p>{full ? tt('Qirq besh qism, to‘qqizta funksiya, bitta shahar. Boshingizdagi bilim ham xuddi shunday tuzilgan.', 'Сорок пять частей, девять функций, один город. Знания в вашей голове устроены так же.') : tt(`Hozircha 45 qismdan ${all} tasi qurilgan. Yo‘lning har bir qadami yana bittasini qo‘shadi.`, `Пока построено ${all} из 45 частей. Каждый шаг маршрута добавляет ещё одну.`)}</p>
          <div class="row">{full ? <a class="btn saf" href={href('yol/yorliq')}>{tt('Shahar kaliti: yorliq', 'Ключ от города: грамота')}<Icon n="right" /></a> : <a class="btn saf" href={href(`shahar/${nA.id}/${STEPS[ns]}`)}>{all ? tt('Qurishni davom ettirish', 'Строить дальше') : tt('Qurishni boshlash', 'Начать строить')}<Icon n="right" /></a>}<button type="button" class="btn line" onClick={party}>{tt('Yana bir marta', 'Ещё раз')}</button></div></>}</div>
        <span class="my-xl" aria-hidden="true">{AREAS.map((a, i) => <i key={a.id} class={i <= act ? 'on' : ''} />)}</span></div> : null}
      {on ? <button type="button" class="pill my-xq" onClick={hush}><Icon n="x" s={18} />{tt('Yopish', 'Закрыть')}</button> : null}
    </section>
    <section class="wrap my-l" aria-labelledby="my-l"><h2 id="my-l">{tt('To‘qqiz mavze', 'Девять районов')}</h2><p class="lead">{tt('Har bir mavze o‘z funksiyasining grafigi bo‘ylab turibdi. «Reja» tugmasi shaharni tepadan ko‘rsatadi.', 'Каждый район стоит вдоль графика своей функции. Кнопка «План» покажет город сверху.')}</p>
      <ol>{AREAS.map((a, k) => { const n = stage(k), d = S.bad[k]; return <li key={a.id} class={(n === 5 ? 'done' : n ? 'some' : '') + (d ? ' dark' : '')}><button type="button" aria-pressed={at === k} onClick={() => { go.current(k); scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }) }}><i>{k + 1}</i><b>{t(a.n)}</b><Fx f={a.f} /><span class="my-p" aria-hidden="true">{STEPS.map((_, i) => <em key={i} class={built[k * 5 + i] ? 'on' : ''} />)}</span><small>{d ? tt('chiroq o‘chgan', 'погас свет') : n === 5 ? tt('ishlayapti', 'работает') : n ? tt(`${n} / 5 qism`, `${n} из 5 частей`) : tt('hali qurilmagan', 'ещё не построен')}</small></button></li> })}</ol></section>
  </>
}

/** the card of a district: its parts, the rule of the plan, a broken link, a question */
function Area({ k, st, S, go }: { k: number; st: St; S: ReturnType<typeof cityState>; go: (k: number) => void }) {
  const a = AREAS[k], c = CITIES[k], done = STEPS.map((_, i) => S.built[k * 5 + i]), n = done.filter(Boolean).length, nx = done.indexOf(false), e = S.dark[k][0], key = 'reja/' + a.id, ok = !!st.best[key], [x, set] = useState(-1), Q = a.quest, h = useRef<HTMLHeadingElement>(null); useEffect(() => { h.current?.focus({ preventScroll: true }) }, [])
  const order = useMemo(() => Q.opts.map((_, i) => i), [Q])
  return <div class="my-a"><div class="wm-h"><button type="button" class="ibtn line" aria-label={tt('Oldingi mavze', 'Предыдущий район')} onClick={() => go((k + 8) % 9)}><Icon n="left" /></button><span>{tt(`${k + 1}-mavze, siri: ${c.n.uz}`, `Район ${k + 1}, секрет города ${c.n.ru}`)}</span><button type="button" class="ibtn line" aria-label={tt('Keyingi mavze', 'Следующий район')} onClick={() => go((k + 1) % 9)}><Icon n="right" /></button></div>
    <h2 tabIndex={-1} ref={h}>{t(a.n)}</h2>
    {S.bad[k] && e ? <div class="my-e"><p>{tt(`Chiroq o‘chdi: «${byId[e.link[0]].n.uz.split(' (')[0]} — ${byId[e.link[1]].n.uz.split(' (')[0]}» bog‘lanishi uzildi.`, `Погас свет: порвалась связь «${byId[e.link[0]].n.ru.split(' (')[0]} — ${byId[e.link[1]].n.ru.split(' (')[0]}».`)}</p><a class="btn sm saf" href={href('xato/' + e.id)}>{tt('Bog‘lanishni tiklash', 'Починить связь')}<Icon n="right" s={18} /></a></div> : null}
    <ol class="my-s">{a.parts.map((p, i) => <li key={i} class={done[i] ? 'on' : i === nx ? 'next' : ''}>{t(p)}</li>)}</ol>
    {n === 5 ? <p class="my-d"><R x={a.plan} /></p> : <p class="my-d"><R x={n ? a.plan : a.need} /></p>}
    {nx >= 0 ? <a class="btn saf big" href={href(`shahar/${a.id}/${STEPS[nx]}`)}>{n ? tt('Qurishni davom ettirish', 'Строить дальше') : tt('Sirni bilib olish', 'Узнать секрет')}<Icon n="right" /></a>
      : <fieldset class="my-q"><legend><R x={Q.q} /></legend>{order.map(i => <label key={i} class={x === i || ok && i === Q.ok ? i === Q.ok ? 'ok' : 'no' : ''}><input type="radio" name={'my' + k} checked={x === i || x < 0 && ok && i === Q.ok} onChange={() => { set(i); if (i === Q.ok && !ok) me.set(s => ({ ...s, best: { ...s.best, [key]: 1 } })) }} /><span><R x={Q.opts[i]} /></span></label>)}<p role="status">{x === Q.ok || ok && x < 0 ? <R x={Q.why} /> : x >= 0 ? tt('Rejaga qarab, yana hisoblab ko‘ring.', 'Посмотрите на план и посчитайте ещё раз.') : null}</p></fieldset>}
  </div>
}
