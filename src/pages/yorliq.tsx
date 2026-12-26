import { useState } from 'preact/hooks'
import { CITIES, STEPS, STEP_N } from '../data/cities'
import { t, tt } from '../i18n'
import { LINKS, linkKey } from '../data/thesaurus'
import { href } from '../router'
import { doneCount, integrity, isDone, linkState, me } from '../state'
import { Fx } from '../ui/formula'
import { Head } from '../ui/head'
import { Icon } from '../ui/kit'
import { Badge } from '../ui/badge'

/** the picture of the route ends along a graph, like the curtain in front of a city */
const EDGE = Array.from({ length: 67 }, (_, i) => { const x = i * 4.5; return `${x} ${(103 - 6 * Math.sin(x / 47)).toFixed(2)}` }).join('L')
const Route = () => <svg class="dip-f" viewBox="0 0 297 210" aria-hidden="true"><defs><clipPath id="dip-e"><path d={`M0 0L${EDGE}L297 0Z`} /></clipPath><radialGradient id="dip-g" cx=".55" cy=".2" r=".8"><stop stop-color="#2f62ff" /><stop offset="1" stop-color="#0f2fb4" /></radialGradient></defs>
  <g clip-path="url(#dip-e)"><rect width="297" height="112" fill="url(#dip-g)" /><path d={Array.from({ length: 25 }, (_, i) => `M${4.5 + i * 12} 0V112`).join('') + Array.from({ length: 9 }, (_, i) => `M0 ${7 + i * 12}H297`).join('')} stroke="#fff" stroke-opacity=".13" stroke-width=".35" /><image href="./img/route.webp" x="0" y="-3.4" width="297" height="118.8" /></g>
  <path d={`M${EDGE}`} fill="none" stroke="#ffc02e" stroke-width="1.7" /></svg>
const X = (i: number) => 28.5 + i * 30

/** The diploma after all 45 steps. The name lives only on this sheet: it is not saved and not sent. */
export function Diploma() {
  const st = me.use(), n = CITIES.map(c => doneCount(c.id, st)), all = n.reduce((a, b) => a + b, 0), left = 45 - all, [name, set] = useState(''), d = new Date(), day = `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`
  if (left) { const i = n.findIndex(x => x < 5), c = CITIES[i], s = STEPS.find(q => !isDone(c.id, q, st))!
    return <><Head title={tt('Yorliq', 'Грамота')} sub={tt(`Yorliqgacha ${left} qadam qoldi: to‘qqiz shaharning nishoni to‘liq yonganda shu yerda ochiladi.`, `До грамоты осталось шагов: ${left}. Она откроется здесь, когда загорятся значки всех девяти городов.`)}><div class="mt24"><a class="btn saf" href={href(`shahar/${c.id}/${s}`)}>{t(c.n)}: {t(STEP_N[s]).toLowerCase()}<Icon n="right" /></a></div></Head>
      <div class="wrap sec-s"><div class="dleft">{CITIES.map((q, k) => <a key={q.id} href={href('shahar/' + q.id)}><Badge city={q} done={n[k]} /><b>{t(q.n)}</b><small>{n[k] === 5 ? tt('nishon yondi', 'значок горит') : tt(`${n[k]} / 5 qadam`, `${n[k]} из 5 шагов`)}</small></a>)}</div></div></> }
  const I = integrity([...new Set(LINKS.map(linkKey))].map(k => linkState(k, st)))
  return <><style>{'@page{size:A4 landscape;margin:0}'}</style><Head c="noprint" back={['yol', tt('Yo‘l xaritasi', 'Карта пути')]} title={tt('Yorliq tayyor', 'Грамота готова')} />
    <div class="wrap sec-s dip-w"><div class="dip-i noprint"><label class="fld"><span>{tt('Ism va familiya (faqat shu varaqda turadi, saqlanmaydi)', 'Имя и фамилия (останутся только на этом листе, сайт их не хранит)')}</span><input class="inp" maxLength={46} value={name} autocomplete="off" onInput={e => set((e.target as HTMLInputElement).value)} /></label><button class="btn saf" onClick={() => print()}><Icon n="print" />{tt('Chop etish yoki PDF', 'Напечатать или сохранить в PDF')}</button></div>
      <div class="dip-c"><div class="dip"><Route />
        <div class="dp dp-t"><h2>{tt('Yorliq', 'Грамота')}</h2><p>{tt('Funksiyalarning yangi Ipak yo‘li to‘liq bosib o‘tildi: 9 shahar, 45 qadam', 'Новый Шёлковый путь функций пройден: 9 городов, 45 шагов')}</p></div><p class="dp dp-n">{name || '\u00a0'}</p>
        <i class="dp dp-l" />{CITIES.map((c, i) => <div key={c.id} class="dp dp-c" style={`left:calc(${X(i)} * var(--u))`}><Badge city={c} done={5} /><b>{t(c.n)}</b><div class="dp-x"><Fx f={c.f} /></div></div>)}
        <div class="dp dp-b"><div><small>{I === null ? tt('Shahar nishonlari', 'Значки городов') : tt('Tezaurus butunligi', 'Целостность тезауруса')}</small><strong>{I === null ? '9 / 9' : I + '%'}</strong></div><div><small>{tt('Sana', 'Дата')}</small><strong>{day}</strong></div><div><small>{tt('Ustozning imzosi', 'Подпись учителя')}</small></div></div>
        <p class="dp dp-s">{tt('FuncLab 7–9 o‘quv saytining yorlig‘i, rasmiy hujjat emas', 'Грамота учебного сайта FuncLab 7–9, не официальный документ')}</p>
        <img src="./img/igrek_fly.webp" alt="" width="300" height="300" style="width:12%;left:60%;top:-1%" /><img src="./img/iks_joy.webp" alt="" width="300" height="300" style="width:11.500%;right:2.500%;bottom:4%" /></div></div></div></>
}
