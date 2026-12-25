import { useRef } from 'preact/hooks'
import { CITIES } from '../data/cities'
import { t, tt } from '../i18n'
import { href } from '../router'
import { doneCount, me } from '../state'
import { Sign } from './badge'
import { Fx } from './formula'
import { Icon } from './kit'

/** The nine cities as a strip of pictures: it is pulled sideways, every card carries the graph of its city. */
export function Reel() {
  const st = me.use(), box = useRef<HTMLDivElement>(null), go = (k: number) => { const b = box.current!; b.scrollBy({ left: k * Math.max(320, b.clientWidth * .62), behavior: 'smooth' }) }
  return <section class="sec reel"><div class="wrap reel-h"><div><h2>{tt('Funksiyalarning yangi Ipak yo‘li', 'Новый Шёлковый путь функций')}</h2><p class="lead mt16">{tt('To‘qqiz zamonaviy shahar, har biri bitta funksiyaga bag‘ishlangan. Lift, avtozavod, quyosh stansiyasi, dronlar: hammasi grafik bo‘yicha ishlaydi.', 'Девять современных городов, каждый посвящён одной функции. Лифт, автозавод, солнечная станция, дроны: всё работает по графику.')}</p></div>
    <div class="reel-b"><button type="button" class="ibtn line" aria-label={tt('Oldingi', 'Назад')} onClick={() => go(-1)}><Icon n="left" /></button><button type="button" class="ibtn line" aria-label={tt('Keyingi', 'Вперёд')} onClick={() => go(1)}><Icon n="right" /></button></div></div>
    <div class="reel-s" ref={box} tabIndex={0} aria-label={tt('To‘qqiz shahar', 'Девять городов')}>{CITIES.map(c => { const n = doneCount(c.id, st); return <a key={c.id} class="reel-c" style={`--c:${c.col}`} href={href(`shahar/${c.id}`)}><img src={`./img/city_${c.id}_s.webp`} alt="" loading="lazy" width="720" height="405" />
      <svg viewBox="0 0 100 100" aria-hidden="true"><Sign id={c.id} /></svg><span class="reel-n">{c.no}</span><span class="reel-t"><b>{t(c.n)}</b><span>{t(c.topic)}</span><Fx f={c.f} />{n ? <i class="reel-p" style={`--p:${n * 20}%`}><em>{tt(`${n} / 5 qadam`, `${n} из 5 шагов`)}</em></i> : null}</span></a> })}</div></section>
}
