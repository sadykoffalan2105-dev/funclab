import { useEffect, useRef, useState } from 'preact/hooks'
import { CITIES, cityById, STEPS, STEP_N } from '../data/cities'
import { byId } from '../data/thesaurus'
import { t, tt } from '../i18n'
import { settled } from '../moves'
import { go, href, route } from '../router'
import { doneCount, isDone, me, won, type Win } from '../state'
import { Fx } from './formula'
import { Icon } from './kit'
import { AREAS, PEOPLE } from '../data/story'
import { Pic } from './built'
import { tiles } from './tiles'

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** The feast after the fifth step: Iks dances and Igrek claps on a stage of light, behind them shines the graph of the city. */
function Feast({ w, close }: { w: Win; close: () => void }) {
  const d = useRef<HTMLDialogElement>(null), h = useRef<HTMLHeadingElement>(null), box = useRef<HTMLDivElement>(null), [on, set] = useState(false), c = cityById[w.c], k = CITIES.indexOf(c), nx = CITIES.slice(k + 1).concat(CITIES).find(q => doneCount(q.id) < 5), full = CITIES.filter(q => doneCount(q.id) === 5).length, all = full === CITIES.length
  useEffect(() => {
    let dead = false, off = () => { /* nothing yet */ }; d.current!.showModal(); h.current?.focus(); const boom = (n: number, x = .3) => { if (!dead && d.current) tiles(innerWidth * x, innerHeight * .62, n, d.current, 1.15) }; const T = [setTimeout(() => boom(80), 250), setTimeout(() => boom(60, .72), 900), ...(all ? [setTimeout(() => boom(90, .5), 1900), setTimeout(() => boom(90, .25), 3100)] : [])]
    import('../three/stage').then(async s => { if (!s.hasGL() || dead) return; const m = await import('../three/party'); await settled(); if (dead || !box.current) return; const h = await m.mountParty(box.current, w.c); if (dead) { h(); return } off = h; set(true) }).catch(() => { /* the pictures stay */ })
    return () => { dead = true; T.forEach(clearTimeout); off() }
  }, [])
  const to = (p: string) => { close(); go(p) }
  return <dialog ref={d} class={'modal wide feast' + (on ? ' on' : '')} onClose={close} onClick={e => { if (e.target === d.current) close() }} aria-labelledby="fe-h"><div class="fe">
    <div class="fe-v"><img class="fe-a" src="./img/iks_dance.webp" alt="" width="300" height="300" /><img class="fe-b" src="./img/igrek_clap.webp" alt="" width="260" height="260" /><div class="fe-c" ref={box} aria-hidden="true" /></div>
    <div class="fe-t"><button type="button" class="ibtn" aria-label={tt('Yopish', 'Закрыть')} onClick={close}><Icon n="x" /></button>
      <h2 id="fe-h" tabIndex={-1} ref={h}>{all ? tt('Butun yo‘l bosib o‘tildi', 'Весь путь пройден') : tt(`Qurildi: ${AREAS[k].n.uz.toLowerCase()}`, `Построено: ${AREAS[k].n.ru.toLowerCase()}`)}</h2><p class="fe-f"><Fx f={c.f} /></p>
      <div class="fe-m"><Pic k={k} n={5} grow /><p>{all ? tt('To‘qqiz funksiya, qirq besh qism, bitta shahar. Endi unda hammasi birga ishlaydi.', 'Девять функций, сорок пять частей, один город. Теперь в нём всё работает вместе.') : t(AREAS[k].done)}</p></div>{all ? null : <p>{tt('Bu shaharda siz bog‘lagan tushunchalar:', 'Понятия, которые вы связали:')}</p>}
      {all ? null : <ul class="fe-l">{c.cards.slice(0, 7).map((q, i) => <li key={q} style={`animation-delay:${.5 + i * .09}s`}><a href={href('tezaurus/' + q)} onClick={close}>{t(byId[q].n).split(' (')[0]}</a></li>)}</ul>}
      <ol class="fe-r" aria-label={tt(`${full} / 9 shahar`, `Пройдено городов: ${full} из 9`)}>{CITIES.map(q => <li key={q.id} class={doneCount(q.id) === 5 ? 'on' : ''} title={t(q.n)}>{q.no}</li>)}</ol>
      <div class="row">{all ? <button class="btn saf" onClick={() => to('shahrim?b=1')}>{tt('Bayramga', 'На праздник')}<Icon n="right" /></button> : nx ? <button class="btn saf" onClick={() => to('shahar/' + nx.id)}>{tt(`Yo‘lga: ${nx.n.uz}`, `В путь: ${nx.n.ru}`)}<Icon n="right" /></button> : null}{all ? <button class="btn line" onClick={() => to('yol/yorliq')}>{tt('Yorliqni olish', 'Получить грамоту')}</button> : <button class="btn line" onClick={() => to('shahrim?d=' + k)}>{tt('Mening shahrim', 'Мой город')}</button>}</div></div>
  </div></dialog>
}

/** Every finished step lights one more part of the badge: a card comes up, tiles fly. The first step says it in its own card. */
export function Prizes() {
  const w = won.use().last, r = route.use(), [x, set] = useState<Win | null>(null), [f, feast] = useState<Win | null>(null), card = useRef<HTMLDivElement>(null), wait = useRef(0)
  useEffect(() => { if (!w) return; if (w.n >= 5) { set(null); wait.current = window.setTimeout(() => feast(w), calm() ? 0 : w.s === 'darvoza' && document.querySelector('.gt-v.on') ? 6800 : 1900)      /* first the doors open */; return () => clearTimeout(wait.current) } if (w.s === 'darvoza' || w.s === 'hikoya') { set(null); return } /* the doors open there, and the steps that are left stand next to them */ set(w); const a = setTimeout(() => set(null), 11000); return () => clearTimeout(a) }, [w])
  // whoever goes on to another page is not held up by a card or by the feast
  useEffect(() => { clearTimeout(wait.current); set(null); feast(null) }, [r])
  useEffect(() => { if (!x || !card.current) return; const b = card.current.getBoundingClientRect(); const a = setTimeout(() => tiles(b.left + 70, Math.min(innerHeight - 90, b.top + 60), 46), 180); return () => clearTimeout(a) }, [x])
  if (f) return <Feast key={f.c} w={f} close={() => feast(null)} />
  if (!x) return null; const k = CITIES.findIndex(c => c.id === x.c), i = STEPS.indexOf(x.s), nx = STEPS.find(s => !isDone(x.c, s)), all = CITIES.reduce((s, c) => s + doneCount(c.id, me.get()), 0)
  return <div class="prz" role="status" ref={card} key={x.c + x.s}><a class="prz-s" href={href('shahrim?n=' + (k * 5 + i))} aria-label={tt('Mening shahrimda ko‘rish', 'Посмотреть в моём городе')}><Pic k={k} n={x.n} grow /></a><div class="prz-t"><p>{tt(`Mening shahrim: ${all} / 45, aholi ${all * PEOPLE}`, `Мой город: ${all} из 45, жителей ${all * PEOPLE}`)}</p><b>{tt('Qurildi: ', 'Построено: ')}{t(AREAS[k].parts[i])}</b><div class="row">{nx ? <a class="btn sm saf" href={href(`shahar/${x.c}/${nx}`)}>{t(STEP_N[nx])}<Icon n="right" s={18} /></a> : null}<a class="lnk" href={href('shahrim?n=' + (k * 5 + i))}>{tt('Shaharda ko‘rish', 'Посмотреть в городе')}</a></div></div>
    <button type="button" class="ibtn prz-x" aria-label={tt('Yopish', 'Закрыть')} onClick={() => set(null)}><Icon n="x" s={18} /></button></div>
}
