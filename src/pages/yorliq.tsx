import { useState } from 'preact/hooks'
import { CITIES, STEPS, STEP_N } from '../data/cities'
import { t, tt } from '../i18n'
import { LINKS, linkKey } from '../data/thesaurus'
import { Ornament, PRESETS } from '../lab/ornament'
import { href } from '../router'
import { doneCount, integrity, isDone, linkState, me } from '../state'
import { Fx } from '../ui/formula'
import { Head, Icon } from '../ui/kit'
import { Badge } from '../ui/badge'

const W = 297, H = 210, E = 12
/** the frame is made of parabolas: big and small ones by turns, the same number on opposite sides */
function Frame() {
  const side = (n: number, len: number, key: string, tr: string) => { const w = len / n; return <g key={key} transform={tr}>{Array.from({ length: n }, (_, i) => { const x = i * w, m = x + w / 2; return <g key={i}><path d={`M${x} ${E}Q${m} ${-E * .72} ${x + w} ${E}Z`} fill={i % 2 ? '#14b8c4' : '#f4f8ff'} /><path d={`M${x + w * .24} ${E}Q${m} ${E * .04} ${x + w * .76} ${E}Z`} fill={i % 2 ? '#ffc02e' : '#2353f0'} /><circle cx={x} cy="3.100" r="1" fill="#ffc02e" /></g> })}</g> }
  return <svg class="dip-f" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">{side(27, W, 't', '')}{side(27, W, 'b', `rotate(180 ${W / 2} ${H / 2})`)}{side(19, H, 'r', `translate(${W} 0) rotate(90)`)}{side(19, H, 'l', `translate(0 ${H}) rotate(-90)`)}
    <rect x={E} y={E} width={W - 2 * E} height={H - 2 * E} fill="#fff" /><rect x={E + 2.4} y={E + 2.4} width={W - 2 * E - 4.8} height={H - 2 * E - 4.8} fill="none" stroke="#ffc02e" stroke-width=".7" />
    {[[E + 4, E + 4], [W - E - 4, E + 4], [E + 4, H - E - 4], [W - E - 4, H - E - 4]].map(([x, y], i) => <g key={i} transform={`translate(${x} ${y}) scale(.158) translate(-104 -104)`}><Ornament o={{ ...PRESETS[i === 0 || i === 3 ? 0 : 1].o, bg: 1 }} size={208} /></g>)}</svg>
}
/** five cities go to the right, four come back below them, like the road on the map */
const at = (i: number) => i < 5 ? [55.5 + i * 46.5, 70] : [225 - (i - 5) * 46.5, 117]
const ROAD = 'M55.500 85H241.500C268 85 268 132 225 132H85.500'

/** The diploma after all 45 steps. The name lives only on this sheet: it is not saved and not sent. */
export function Diploma() {
  const st = me.use(), n = CITIES.map(c => doneCount(c.id, st)), all = n.reduce((a, b) => a + b, 0), left = 45 - all, [name, set] = useState(''), d = new Date(), day = `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`
  if (left) { const i = n.findIndex(x => x < 5), c = CITIES[i], s = STEPS.find(q => !isDone(c.id, q, st))!
    return <><Head title={tt('Yorliq', 'Грамота')} sub={tt(`Yorliqgacha ${left} qadam qoldi: to‘qqiz shaharning nishoni to‘liq yonganda shu yerda ochiladi.`, `До грамоты осталось шагов: ${left}. Она откроется здесь, когда загорятся значки всех девяти городов.`)}><div class="mt24"><a class="btn saf" href={href(`shahar/${c.id}/${s}`)}>{t(c.n)}: {t(STEP_N[s]).toLowerCase()}<Icon n="right" /></a></div></Head>
      <div class="wrap sec-s"><div class="dleft">{CITIES.map((q, k) => <a key={q.id} href={href('shahar/' + q.id)}><Badge city={q} done={n[k]} /><b>{t(q.n)}</b><small>{n[k] === 5 ? tt('nishon yondi', 'значок горит') : tt(`${n[k]} / 5 qadam`, `${n[k]} из 5 шагов`)}</small></a>)}</div></div></> }
  const I = integrity([...new Set(LINKS.map(linkKey))].map(k => linkState(k, st)))
  return <><style>{'@page{size:A4 landscape;margin:0}'}</style><header class="thead noprint"><div class="wrap"><a class="crumb" href={href('yol')}><Icon n="left" s={18} />{tt('Yo‘l xaritasi', 'Карта пути')}</a><h1>{tt('Yorliq tayyor', 'Грамота готова')}</h1></div></header>
    <div class="wrap sec-s dip-w"><div class="dip-i noprint"><label class="fld"><span>{tt('Ism va familiya (faqat shu varaqda turadi, saqlanmaydi)', 'Имя и фамилия (останутся только на этом листе, сайт их не хранит)')}</span><input class="inp" maxLength={46} value={name} autocomplete="off" onInput={e => set((e.target as HTMLInputElement).value)} /></label><button class="btn saf" onClick={() => print()}><Icon n="print" />{tt('Chop etish yoki PDF', 'Напечатать или сохранить в PDF')}</button></div>
      <div class="dip-c"><div class="dip"><Frame />
        <div class="dp dp-t"><h2>{tt('Yorliq', 'Грамота')}</h2><p>{tt('Funksiyalarning yangi Ipak yo‘li to‘liq bosib o‘tildi: 9 shahar, 45 qadam', 'Новый Шёлковый путь функций пройден: 9 городов, 45 шагов')}</p><p class="dp-n">{name || '\u00a0'}</p></div>
        <svg class="dip-f" viewBox={`0 0 ${W} ${H}`} aria-hidden="true"><path d={ROAD} fill="none" stroke="#ffc02e" stroke-width="1.300" stroke-dasharray="2.600 2.600" stroke-linecap="round" /></svg>
        {CITIES.map((c, i) => { const [x, y] = at(i); return <div key={c.id} class="dp dp-c" style={`left:calc(${x} * var(--u));top:calc(${y} * var(--u))`}><Badge city={c} done={5} /><b>{t(c.n)}</b><div class="dp-x"><Fx f={c.f} /></div></div> })}
        <div class="dp dp-b"><div><small>{I === null ? tt('Shahar nishonlari', 'Значки городов') : tt('Tezaurus butunligi', 'Целостность тезауруса')}</small><strong>{I === null ? '9 / 9' : I + '%'}</strong></div><div><small>{tt('Sana', 'Дата')}</small><strong>{day}</strong></div><div><small>{tt('Ustozning imzosi', 'Подпись учителя')}</small></div></div>
        <p class="dp dp-s">{tt('FuncLab 7–9 o‘quv saytining yorlig‘i, rasmiy hujjat emas', 'Грамота учебного сайта FuncLab 7–9, не официальный документ')}</p>
        <img src="./img/igrek_fly.webp" alt="" width="300" height="300" style="width:14%;right:6.500%;top:9.500%" /><img src="./img/iks_joy.webp" alt="" width="300" height="300" style="width:12.500%;left:4.600%;bottom:7.500%" /></div></div></div></>
}
