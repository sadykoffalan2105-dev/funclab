import { useEffect, useMemo, useRef, useState } from 'preact/hooks'
import { CITIES, STEPS, STEP_N, type City } from '../data/cities'
import type { CityId } from '../data/items'
import { BY, legTo } from '../data/trips'
import { t, tt, T_, type T } from '../i18n'
import { edge, later } from '../moves'
import { href } from '../router'
import { doneCount, isDone, me } from '../state'
import { Badge } from './badge'
import { Fx } from './formula'
import { Icon } from './kit'

const HOOK: Record<CityId, T> = {
  toshkent: T_('Lift tugmasini bosing va u qaysi qavatda to‘xtashini kuzating.', 'Жмите кнопку лифта и смотрите, на каком этаже он остановится.'),
  andijon: T_('Avtozavodni ishga tushiring: smenada nechta mashina yig‘iladi?', 'Запустите автозавод: сколько машин соберут за смену?'),
  navoiy: T_('Batareyani quyoshdan zaryadlang va tunda sarflang.', 'Зарядите батарею от солнца и потратьте заряд ночью.'),
  beruniy: T_('Shamol turbinalarini aylantiring: parrak qancha uzun bo‘lsa, u shuncha sekin aylanadi.', 'Раскрутите ветряки: чем длиннее лопасть, тем медленнее она вращается.'),
  buxoro: T_('O‘n bitta dronni osmonga ko‘taring va ularning V harfini suring.', 'Поднимите в небо одиннадцать дронов и сдвиньте их букву V.'),
  xiva: T_('Minoraga chiqing va ufq qancha uzoqdan ko‘rinishini biling.', 'Поднимитесь на башню и узнайте, как далеко виден горизонт.'),
  samarqand: T_('Kanaldagi favvorani boshqaring: uning oqimi parabola chizadi.', 'Управляйте фонтаном на канале: его струя рисует параболу.'),
  yangitosh: T_('Uyni modullardan yig‘ing: qirra ikki marta uzun, modullar esa sakkiz marta ko‘p.', 'Стройте дом из модулей: ребро вдвое длиннее, а модулей в восемь раз больше.'),
  moynoq: T_('Yillarni varaqlang va dengiz qanday chekinganini ko‘ring.', 'Листайте годы и смотрите, как отступало море.')
}
/** the graph of a city in a field of 100 x 62, with its axes */
function shape(c: City) {
  const L = c.live, v = Object.fromEntries(L.ps.map(p => [p.k, p.def])), [a, b] = L.vx, [lo, hi] = L.vy, X = (x: number) => 4 + (x - a) / (b - a) * 92, Y = (y: number) => 58 - (y - lo) / (hi - lo) * 54, zx = X(Math.max(a, Math.min(b, 0))), zy = Y(Math.max(lo, Math.min(hi, 0))); let d = '', pen = false
  for (let i = 0; i <= 120; i++) { const x = a + (b - a) * i / 120, y = L.y({ ...v, x }); if (!isFinite(y) || y > hi || y < lo) { pen = false; continue } d += `${pen ? 'L' : 'M'}${X(x).toFixed(1)} ${Y(y).toFixed(1)}`; pen = true }
  return { d, ax: `M2 ${zy.toFixed(1)}H98M${zx.toFixed(1)} 60V2` }
}
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const HOLD = .34          /* a part of every stretch when a city just stands on the screen */

/** Nine cities one after another: the page is scrolled and the next city rises under the graph of its own function. */
export function Journey() {
  const st = me.use(), box = useRef<HTMLElement>(null), [k, set] = useState(0), [far, see] = useState(-1), quiet = useMemo(calm, []), G = useMemo(() => CITIES.map(shape), []), n = CITIES.map(c => doneCount(c.id, st)), last = CITIES.length - 1
  useEffect(() => {
    if (quiet) return; const el = box.current!, S = [...el.querySelectorAll<HTMLElement>('.jr-c')], ln = el.querySelector<HTMLElement>('.jr-e')!, path = ln.querySelectorAll('path'); let raf = 0, on = -1, was = -1
    const draw = () => {
      raf = 0; const r = el.getBoundingClientRect(), room = r.height - (el.firstElementChild as HTMLElement).clientHeight, u = Math.max(0, Math.min(1, -(r.top - 68) / room)) * last, i = Math.min(last, Math.floor(u)), f = i === last ? 0 : Math.max(0, (u - i - HOLD) / (1 - HOLD)), q = f * f * (3 - 2 * f)
      if (r.top > innerHeight * 1.2 || r.bottom < -innerHeight * .2) return
      const nx = S[i + 1]; S.forEach((s, j) => { const see = j === i || j === i + 1 && f > 0; s.style.visibility = see ? 'visible' : 'hidden' })
      S[i].style.clipPath = 'none'; S[i].style.setProperty('--in', '1'); S[i].style.setProperty('--out', q.toFixed(3))
      if (nx && f > 0) { const g = edge(CITIES[i + 1].id, 1 - q); nx.style.clipPath = g.clip; nx.style.setProperty('--in', q.toFixed(3)); nx.style.setProperty('--out', '0'); if (on !== i + 1) { on = i + 1; path.forEach(p => p.setAttribute('d', g.line)) } ln.style.transform = `translateY(${g.top}%)`; ln.style.opacity = '1' } else ln.style.opacity = '0'
      const c = q > .5 ? i + 1 : i; if (c !== was) { was = c; set(c) }
    }
    const ask = () => { raf ||= requestAnimationFrame(draw) }; draw(); addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); return () => { cancelAnimationFrame(raf); removeEventListener('scroll', ask); removeEventListener('resize', ask) }
  }, [])
  /* the pictures come when the reader is near, two cities ahead */
  useEffect(() => { if (far >= 0) see(q => Math.max(q, k + 2)) }, [k])
  useEffect(() => { const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { o.disconnect(); see(2) } }, { rootMargin: '60% 0px' }), go = () => { if (box.current) o.observe(box.current) }; later(go); return () => o.disconnect() }, [])
  const to = (i: number) => { see(last); const el = box.current!, top = el.getBoundingClientRect().top + scrollY - 68, room = el.clientHeight - (el.firstElementChild as HTMLElement).clientHeight; scrollTo({ top: top + room * (i + (i ? .04 : 0)) / last, behavior: 'smooth' }) }
  return <section class={'jr' + (quiet ? ' calm' : '')} ref={box} aria-label={tt('To‘qqiz shahar', 'Девять городов')}><div class="jr-s">
    {CITIES.map((c, i) => { const s = STEPS.find(q => !isDone(c.id, q, st)); return <article key={c.id} class="jr-c" style={`--c:${c.col};--in:${i && !quiet ? 0 : 1}`} aria-hidden={!quiet && i !== k || undefined}>
      {quiet || i <= far ? <picture><source media="(max-width: 720px)" srcset={`./img/city_${c.id}_s.webp`} /><img src={`./img/city_${c.id}.webp`} alt="" width="1440" height="810" loading="lazy" /></picture> : null}
      <div class="jr-t"><p class="jr-k"><i>{c.no}</i><span>{tt(`${c.gr}-sinf`, `${c.gr} класс`)}</span></p><h2>{t(c.n)}</h2><p class="jr-p">{t(c.topic)}</p><p class="jr-h">{t(HOOK[c.id])}</p>
        <div class="row"><a class="btn saf big" tabIndex={quiet || i === k ? 0 : -1} href={href(`shahar/${c.id}` + (n[i] && s ? '/' + s : ''))}>{n[i] === 5 ? tt('Yana kirish', 'Зайти ещё раз') : n[i] && s ? t(STEP_N[s]) : tt('Shaharga kirish', 'Войти в город')}<Icon n="right" /></a>{legTo(c.id) ? <a class="btn line night" tabIndex={quiet || i === k ? 0 : -1} href={href('sayohat/' + c.id)}><Icon n="play" s={17} />{t(BY[legTo(c.id)!.ride])}</a> : null}<span class="jr-b"><Badge city={c} done={n[i]} /></span></div></div>
      <figure class="jr-g"><svg viewBox="0 0 100 62" aria-hidden="true"><path class="ga" d={G[i].ax} /><path class="gl" d={G[i].d} pathLength="1" /></svg><figcaption><Fx f={c.f} /></figcaption></figure></article> })}
    <div class="jr-e" aria-hidden="true"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><path /><path /></svg></div>
    <nav class="jr-n" aria-label={tt('Shaharni tanlash', 'Выбор города')} style={`--k:${k / last}`}>{CITIES.map((c, i) => <button type="button" key={c.id} class={(i === k ? 'on' : '') + (n[i] === 5 ? ' full' : '')} aria-current={i === k ? 'true' : undefined} aria-label={t(c.n)} onClick={() => to(i)}><i>{c.no}</i><span>{t(c.n)}</span></button>)}</nav></div></section>
}
