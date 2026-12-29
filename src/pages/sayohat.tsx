import { useEffect, useRef, useState } from 'preact/hooks'
import { cityById } from '../data/cities'
import { legTo, LEGS, seenAt, type Leg } from '../data/trips'
import { lang, R, t, T_, tt } from '../i18n'
import { sound } from '../live/sound'
import { settled } from '../moves'
import { go, href } from '../router'
import { doneCount, me } from '../state'
import type { Phase, TripApi } from '../three/trip'
import { AREAS } from '../data/story'
import { Pic } from '../ui/built'
import { Fx } from '../ui/formula'
import { Empty, Icon } from '../ui/kit'
import '../styles/trip.css'

/** The journey between two cities on the whole screen: a ticket, the ride along the graph, one question on the way, the arrival. */
const num = (v: number) => String(Math.round(v * 10) / 10).replace('.', ',').replace('-', '−'), UN: Record<string, [string, string]> = { km: ['km', 'км'], soat: ['soat', 'ч'], s: ['s', 'с'], m: ['m', 'м'], ta: ['ta', 'шт.'], '%': ['%', '%'], '°': ['°', '°'] }
const val = (l: Leg, v: number) => { const u = UN[l.uy.uz]; return num(v) + (/[%°]/.test(l.uy.uz) ? l.uy.uz : '\u00a0' + tt(u[0], u[1])) }, xv = (l: Leg, v: number) => num(v) + (l.ux.uz.startsWith(':') ? ':00' : '')
const RIDE = { train: T_('poyezd', 'поезд'), car: T_('elektromobil', 'электромобиль'), bus: T_('uchuvchisiz shattl', 'беспилотный шаттл'), air: T_('aerotaksi', 'аэротакси'), cargo: T_('elektromobil, yonida yuk poyezdi', 'электромобиль рядом с грузовым поездом') }

/** without WebGL: the same road as a drawing */
function Flat({ l, ph, pick, on }: { l: Leg; ph: Phase; pick: number; on: (i: number) => void }) {
  const up = innerWidth < innerHeight, W = up ? 420 : 960, H = 460, [a, b] = l.x, side = up ? 34 : 60, ys = [...Array.from({ length: 61 }, (_, i) => l.f(a + (b - a) * i / 60)), ...(l.one ? [] : l.opts.map(o => o.v))], y0 = Math.min(l.y0 ?? 0, ...ys), y1 = Math.max(...ys), X = (x: number) => side + (x - a) / (b - a) * (W - side * 2), Y = (y: number) => H - 60 - (y - y0) / (y1 - y0) * (H - 130), end = ph === 'go' || ph === 'ask' ? l.q - (b - a) * .05 : b
  const P = Array.from({ length: 90 }, (_, i) => { const x = a + (end - a) * i / 89; return `${X(x).toFixed(1)} ${Y(l.f(x)).toFixed(1)}` }).join('L'), right = l.opts.findIndex(o => !o.no), pts = [...l.known, ...(ph === 'fly' || ph === 'end' ? [l.q] : [])], /* the number stands at the free side of the line */ lean = (x: number) => { const e = (b - a) / 200, d = l.f(Math.min(b, x + e)) - l.f(Math.max(a, x - e)); return Math.abs(d) < 1e-6 ? 0 : d < 0 ? 1 : -1 }
  return <svg class="tv-flat" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t(l.ny) + ' / ' + t(l.nx)}><path class="ax" d={`M${side / 2} ${Y(l.y0 ?? 0)}H${W - side / 2}`} />{(up && l.ticks.length > 5 ? l.ticks.filter(x => l.known.includes(x) || x === l.q || x === l.more) : l.ticks).map(x => <g key={x}><path class="tc" d={`M${X(x)} ${Y(l.y0 ?? 0) - 7}v14`} /><text x={X(x)} y={Y(l.y0 ?? 0) + 30}>{xv(l, x)}</text></g>)}<path class="ln" d={'M' + P} />{pts.map(x => <g key={x}><path class="st" d={`M${X(x)} ${Y(l.y0 ?? 0)}V${Y(l.f(x))}`} /><circle cx={X(x)} cy={Y(seenAt(l, x))} r="7" /><text x={X(x) + lean(x) * 26} y={Y(seenAt(l, x)) - (lean(x) ? 14 : 24)}>{val(l, seenAt(l, x))}</text></g>)}{ph === 'ask' && !l.one ? l.opts.map((o, i) => <g key={i} class="rg" onClick={() => on(i)}><circle cx={X(l.q)} cy={Y(o.v)} r="19" /><text x={X(l.q)} y={Y(o.v) + 6}>{'ABC'[i]}</text></g>) : ph === 'fly' && pick >= 0 && pick !== right && !l.one ? <path class="gh" d={`M${X(l.q - (b - a) * .05)} ${Y(l.f(l.q - (b - a) * .05))}L${X(l.q)} ${Y(l.opts[pick].v)}`} /> : null}</svg>
}

/** the ride on the usual coordinate plane */
function Small({ l, cols }: { l: Leg; cols: number[] }) {
  const W = 340, H = 136, [a, b] = l.x, o = l.one ? a : Math.min(0, a), V = Array.from({ length: 81 }, (_, i) => l.f(a + (b - a) * i / 80)), y0 = Math.min(l.y0 ?? 0, ...V), y1 = Math.max(...V, ...cols.map(x => seenAt(l, x))), X = (x: number) => 30 + (x - o) / (b - o) * (W - 60), Y = (y: number) => H - 24 - (y - y0) / (y1 - y0) * (H - 52)
  return <svg class="tv-m" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t(l.ny) + ' / ' + t(l.nx)}><path class="ax" d={`M6 ${H - 24}H${W - 6}M${W - 14} ${H - 29}l8 5l-8 5${l.one ? '' : `M${X(0)} ${H - 18}V6M${X(0) - 5} 14l5 -8l5 8`}`} /><path class={l.one ? 'ln md' : 'ln'} d={'M' + V.map((y, i) => `${X(a + (b - a) * i / 80).toFixed(1)} ${Y(y).toFixed(1)}`).join('L')} />{cols.map(x => <g key={x} class={x === l.q ? 'q' : ''}><path class="st" d={`M${X(x)} ${H - 24}V${Y(seenAt(l, x))}`} /><circle cx={X(x)} cy={Y(seenAt(l, x))} r="4.5" /><text x={X(x)} y={H - 8}>{xv(l, x)}</text><text class="v" x={X(x) + (!l.one && Math.abs(x) < 1e-9 ? 13 : 0)} y={Y(seenAt(l, x)) - 9}>{num(seenAt(l, x))}</text></g>)}</svg>
}

export default function Sayohat({ path }: { path: string[]; q: URLSearchParams }) { const l = legTo(path[0]); return l ? <Trip l={l} key={l.to} /> : <Empty title={tt('Bunday safar yo‘q', 'Такой поездки нет')}><a class="btn" href={href('yol')}>{tt('Yo‘l xaritasi', 'К карте маршрута')}</a></Empty> }

function Trip({ l }: { l: Leg }) {
  const box = useRef<HTMLDivElement>(null), pan = useRef<HTMLDivElement>(null), api = useRef<TripApi | null>(null), [ph, set] = useState<Phase | 'load'>('load'), [flat, toFlat] = useState(false), [pick, choose] = useState(-1), [seen, see] = useState<number[]>([]), [snd, mute] = useState(sound.on()), now = useRef(ph); now.current = ph
  const A = cityById[l.from], B = cityById[l.to], right = l.opts.findIndex(o => !o.no), no = LEGS.indexOf(l) + 1, kb = AREAS.findIndex(a => a.id === l.to), cols = [...l.known, l.q, ...(l.more === undefined ? [] : [l.more])].sort((a, b) => a - b), leave = () => go('shahar/' + l.to)
  const arrive = () => { me.set(s => ({ ...s, seen: { ...s.seen, ['trip/' + l.to]: 1 } })); sound.graph(l.f, l.x, [Math.min(l.y0 ?? 0, l.f(l.x[0]), l.f(l.x[1])), Math.max(l.f(l.x[0]), l.f(l.x[1]), l.f((l.x[0] + l.x[1]) / 2))]) }
  const answer = (i: number) => { if (now.current !== 'ask') return; choose(i); (i === right ? sound.good : sound.bad)(); if (api.current) api.current.answer(i); else { set('fly'); see(cols); setTimeout(() => { set('end'); arrive() }, 5200) } }, ans = useRef(answer); ans.current = answer
  useEffect(() => {
    let dead = false; const t0 = performance.now(), wait = (ms: number) => new Promise<void>(r => setTimeout(r, Math.max(0, t0 + ms - performance.now()))), plain = () => { if (!dead) { toFlat(true); wait(2600).then(() => { if (!dead) { set('ask'); see(l.known) } }) } }
    document.body.classList.add('noscroll'); Promise.all([import('../three/stage'), import('../three/trip')]).then(async ([s, m]) => {
      if (!s.hasGL() || /[?&]flat/.test(location.search)) { plain(); return } s.order('trip', 'city_' + l.to, 'iks', 'igrek'); m.units(lang() === 'ru'); await settled(); if (dead || !box.current) return
      let first = true; const h = await m.mountTrip(box.current, l, { phase(p) { if (dead || first) return; set(p); if (p === 'end') arrive() }, pass(x) { see(v => v.includes(x) ? v : [...v, x]); if (x !== l.q) sound.got(l.known.indexOf(x) * 2 + 2) }, pick: i => ans.current(i) }); if (dead) { h.dispose(); return }
      api.current = h; if (import.meta.env.DEV) (globalThis as { __trip?: TripApi }).__trip = h; await wait(2400); if (dead) return; first = false; box.current.classList.add('on'); h.again(); size()
    }).catch(plain)
    return () => { dead = true; document.body.classList.remove('noscroll'); api.current?.dispose(); api.current = null }
  }, [])
  /* on a wide screen the last card stands at the left, everywhere else the panel lies below */
  const size = () => { const p = pan.current, side = now.current === 'end' && innerWidth > innerHeight; if (p) api.current?.low(side ? 0 : (innerHeight - p.offsetTop) / innerHeight - .02, side ? (p.offsetLeft + p.offsetWidth) / innerWidth : 0) }
  useEffect(() => { size(); const o = new ResizeObserver(size); if (pan.current) o.observe(pan.current); addEventListener('resize', size); return () => { o.disconnect(); removeEventListener('resize', size) } }, [ph === 'load'])
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { leave(); return } const i = '123'.indexOf(e.key); if (i >= 0 && i < l.opts.length) ans.current(i) }; addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, [])
  const again = () => { choose(-1); see([]); if (api.current) api.current.again(); else { set('ask'); see(l.known) } }, ok = pick === right, tab = <table class="tv-t"><tbody><tr><th><i>{l.vx}</i></th>{cols.map(x => <td key={x} class={seen.includes(x) ? 'on' : ''}>{xv(l, x)}</td>)}</tr><tr><th><i>{l.vy}</i></th>{cols.map(x => <td key={x} class={(seen.includes(x) ? 'on' : '') + (x === l.q ? ' q' : '')}>{seen.includes(x) ? num(seenAt(l, x)) : x === l.q ? '?' : ''}</td>)}</tr></tbody></table>

  return <div class={`tv on-blue k-${ph} s-${l.sky}${flat ? ' flat' : ''}`} role="region" aria-label={tt(`Safar: ${A.n.uz} – ${B.n.uz}`, `Поездка: ${A.n.ru} – ${B.n.ru}`)}>
    <div class="tv-c" ref={box} />{flat ? <Flat l={l} ph={ph === 'load' ? 'go' : ph} pick={pick} on={answer} /> : null}<div class="tv-v" aria-hidden="true" />
    <header class="tv-h"><a class="tv-b" href={href('yol')} aria-label={tt('Yo‘l xaritasi', 'К карте маршрута')}><Icon n="left" /></a><p><span>{t(A.n)}</span><i aria-hidden="true"><b /></i><span>{t(B.n)}</span></p><button type="button" class="tv-b" aria-pressed={!snd} aria-label={snd ? tt('Ovozni o‘chirish', 'Выключить звук') : tt('Ovozni yoqish', 'Включить звук')} onClick={() => { sound.set(!snd); mute(!snd) }}><Icon n={snd ? 'sound' : 'mute'} /></button>{ph === 'end' ? null : <button type="button" class="tv-b w" onClick={leave}>{tt('O‘tkazib yuborish', 'Пропустить')}</button>}</header>
    {ph === 'load' ? <div class="tvk" role="status"><div class="tvk-a"><p>{tt(`${no}-safar`, `Поездка ${no}`)}</p><h1><span>{t(A.n)}</span><Icon n="right" s={26} /><span>{t(B.n)}</span></h1><p>{t(RIDE[l.ride])}</p></div><div class="tvk-b"><div class="tvk-f"><Fx f={l.fx} /></div><dl><div><dt>{tt('Yo‘l', 'Дорога')}</dt><dd><i>{l.vx}</i> {t(l.nx)}</dd></div><div><dt>{tt('Balandlik', 'Высота')}</dt><dd><i>{l.vy}</i> {t(l.ny)}</dd></div></dl></div><i class="tvk-l" aria-hidden="true" /></div>
      : <section class="tv-p" ref={pan} aria-live="polite">{ph === 'end' ? <div class="tv-e"><p class="tv-k">{tt('Yetib keldik', 'Мы приехали')}</p><h1>{t(B.n)}</h1><Small l={l} cols={cols} /><p><R x={l.why} /></p><p class="tv-g"><Pic k={kb} n={doneCount(l.to)} /><span>{tt(`Bu yerdan shahrimizga olib ketamiz: ${AREAS[kb].n.uz.toLowerCase()}.`, `Отсюда в наш город: ${AREAS[kb].n.ru.toLowerCase()}.`)}</span></p><div class="tv-a"><button type="button" class="btn lime" onClick={leave}>{tt('Shaharga kirish', 'Войти в город')}<Icon n="right" /></button><button type="button" class="btn line night" onClick={again}><Icon n="redo" />{tt('Yana bir marta', 'Ещё раз')}</button></div></div>
        : <><div class="tv-d"><div class="tv-f"><Fx f={l.fx} /></div>{tab}</div><div class="tv-q" key={ph}>{ph === 'go' ? <p class="tv-s"><R x={l.story} /></p> : ph === 'ask' ? <><h2><R x={l.ask} /></h2><div class={'tv-o' + (l.one ? ' col' : '')}>{l.opts.map((o, i) => <button type="button" key={i} onClick={() => answer(i)}><b>{'ABC'[i]}</b><span>{o.l ? t(o.l) : val(l, o.v)}</span></button>)}</div></> : <div class={'tv-w ' + (ok ? 'ok' : 'no')}><h2><Icon n={ok ? 'check' : 'x'} s={26} />{ok ? tt('To‘g‘ri', 'Верно') : tt('Bu halqa emas', 'Не это кольцо')}</h2><p>{ok ? null : <><R x={l.opts[pick]?.no ?? ''} />{' '}</>}<R x={l.why} /></p></div>}</div></>}</section>}
  </div>
}
