import type { ComponentChildren } from 'preact'
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks'
import { R, t } from '../../i18n'
import { aral, cityById } from '../../data/cities'
import { build, itemById, type CityId, type Opt, type Q } from '../../data/items'
import { SKY, topicCity, type Ask, type Topic } from '../../live/game'
import type { Fn } from '../../live/swarm'
import { Icon } from '../../ui/kit'
import { Plot } from '../../ui/plot'
import { LET, Tbl } from '../../ui/quiz'

/** Every answer has a colour, a letter and the little graph of a function, so it is recognised in three ways. */
const SIGN = ['M5 20L19 4', 'M4 5L12 19L20 5', 'M4 4.500C7 25 17 25 20 4.500', 'M4 20C11 -4 13 28 20 4']
export const Sign = ({ i, s = 30 }: { i: number; s?: number }) => <svg class="qsg" width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={SIGN[i]} /></svg>
export const Dron = ({ a, s = 96, cls = '' }: { a: number; s?: number; cls?: string }) => <i class={'drn ' + cls} style={`--a:${a};--s:${s}px;background-image:url(./img/dron.webp)`} aria-hidden="true" />

export const Fig = ({ q, h }: { q: Q; h: number }) => q.table ? <Tbl x={q.table} /> : q.plot ? <Plot {...q.plot} maxH={h} /> : null
export const OptBody = ({ o, h }: { o: Opt; h: number }) => o.plot ? <span class="t-pic"><Plot {...o.plot} maxH={h} /></span> : o.table ? <span class="t-pic"><Tbl x={o.table} /></span> : <span class="t-x"><R x={o.x ?? ''} /></span>
export function Tiles({ a, sel, done, count, all, set, h = 150, off }: { a: Ask; sel?: number | null; done?: boolean; count?: number[]; all?: number; set?: (i: number) => void; h?: number; off?: boolean }) {
  const q = build(a.id, a.v), pics = q.opts.some(o => o.plot || o.table)
  const long = !pics && q.opts.some(o => t(o.x ?? '').replace(/[$\\{}]|\\\w+/g, '').length > 20)
  return <div class={'tls' + (pics ? q.opts.some(o => o.table) ? ' pics tabs' : ' pics' : long ? ' long' : '') + (done ? ' done' : '')}>{q.opts.map((o, i) => { const c = `qt t${i}` + (done ? o.ok ? ' ok' : ' no' : '') + (sel === i ? ' sel' : ''), body = <><span class="t-s"><Sign i={i} /><b>{LET[i]}</b></span><OptBody o={o} h={h} />{done && count ? <span class="t-n"><Icon n={o.ok ? 'check' : 'user'} s={20} />{count[i]}<i style={`--w:${all ? count[i] / all : 0}`} /></span> : null}</>
    return set ? <button type="button" key={i} class={c} disabled={off} aria-pressed={sel === i} onClick={() => set(i)}>{body}</button> : <div key={i} class={c}>{body}</div> })}</div>
}
/** makes the text smaller step by step until everything fits into its place: a projector may have any size */
export function Fit({ children, cls = '', min = .5, on }: { children: ComponentChildren; cls?: string; min?: number; on?: unknown }) {
  const r = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => { const e = r.current; if (!e) return; let raf = 0; const go = () => { let k = 1; e.style.setProperty('--fit', '1'); for (let i = 0; i < 12 && k > min && (e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1); i++) { k *= .92; e.style.setProperty('--fit', k.toFixed(3)) } }; go(); const ro = new ResizeObserver(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(go) }); ro.observe(e); document.fonts?.ready.then(go); return () => { ro.disconnect(); cancelAnimationFrame(raf) } }, [on])
  return <div class={'fit ' + cls} ref={r}>{children}</div>
}
/** the time that is left, as a number that runs down by itself */
export function useLeft(left: () => number, on: boolean, step = 100) { const [n, set] = useState(left()); useEffect(() => { set(left()); if (!on) return; const i = setInterval(() => set(left()), step); return () => clearInterval(i) }, [on, left]); return n }
export const Ring = ({ v, n, cls = '' }: { v: number; n: ComponentChildren; cls?: string }) => <div class={'rng ' + cls}><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="43" /><circle class="on" cx="50" cy="50" r="43" pathLength={100} stroke-dasharray="100" stroke-dashoffset={100 * (1 - Math.max(0, Math.min(1, v)))} /></svg><b>{n}</b></div>

const wave: Fn = { f: x => (x ** 3 - 9 * x) / 6, x: [-4, 4], y: [-3, 3] }, lake: Fn = { f: x => aral(1960 + (x + 6) * 4.5), x: [-6, 6], y: [0, 72] }
/** the graph that the lights of the lobby draw: the function of the topic */
export function shape(tp: Topic): Fn { const c = tp in cityById ? tp as CityId : topicCity(tp); if (tp === 'all' || c === 'toshkent') return wave; if (c === 'moynoq') return lake; const s = SKY.find(s => s.city === c)!; if (tp === '8') return { f: x => 8 / x, x: [-8, 8], y: [-8, 8] }; if (tp === '9') return { f: x => x * x - 4, x: [-3.4, 3.4], y: [-4.6, 7] }; const lim: Partial<Record<CityId, Fn>> = { buxoro: { f: s.f, x: [-6, 6], y: [-2.4, 4.4] }, samarqand: { f: s.f, x: [-3.4, 3.4], y: [-4.6, 7] }, xiva: { f: s.f, x: [-1, 25], y: [-.4, 5.6] } }; return lim[c] ?? { f: s.f, x: [s.xs[0], s.xs[s.xs.length - 1]], y: s.y } }
export const cityName = (a: Ask) => cityById[a.k === 'q' ? itemCity(a.id) : SKY.find(s => s.id === a.id)!.city]

const itemCity = (id: string) => itemById[id].city
