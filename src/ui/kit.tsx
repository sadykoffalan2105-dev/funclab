import type { ComponentChildren, VNode } from 'preact'
import { useEffect, useRef, useState } from 'preact/hooks'
import { clean, t, type T } from '../i18n'
import { nf } from '../math/fn'
import { Fx } from './formula'

const I: Record<string, string> = {
  timer: 'M12 8v5l3 2M9 2h6M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16z',
  mute: 'M4 9.500v5h3.500l4.500 4v-13l-4.500 4zM16 9.500l5 5M21 9.500l-5 5', lock: 'M6 11h12v9H6zM8.500 11V7.500a3.500 3.500 0 0 1 7 0V11', open: 'M6 11h12v9H6zM8.500 11V7.500a3.500 3.500 0 0 1 6.800-1.200',
  info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5.500M12 7.400v.200', moon: 'M20 14.500A8.500 8.500 0 1 1 9.500 4a7 7 0 0 0 10.500 10.500z', sun: 'M12 16.500a4.500 4.500 0 1 0 0-9 4.500 4.500 0 0 0 0 9zM12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M18.700 5.300l-1.400 1.400M6.700 17.300l-1.400 1.400', spark: 'M12 9V3M12 21v-6M9 12H3M21 12h-6M9.900 9.900L5.600 5.600M18.400 18.400l-4.300-4.300M14.100 9.900l4.300-4.300M5.600 18.400l4.300-4.300', chat: 'M4 5h16v11H11l-5 4v-4H4zM8.500 10.500h.1M12 10.500h.1M15.500 10.500h.1', full: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
  right: 'M5 12h14M13 6l6 6-6 6', left: 'M19 12H5M11 6l-6 6 6 6', check: 'M4.5 12.5l5 5L19.5 7', x: 'M6 6l12 12M18 6L6 18', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', play: 'M7 4.5v15l12-7.5z', pause: 'M8 5v14M16 5v14',
  sound: 'M4 9.500v5h3.500l4.500 4v-13l-4.500 4zM15.500 9.200a4 4 0 0 1 0 5.600M18.200 6.700a7.600 7.600 0 0 1 0 10.600', menu: 'M4 7h16M4 12h16M4 17h16', print: 'M7 9V4h10v5M7 18H4v-8h16v8h-3M7 14h10v6H7z', down: 'M12 4v11M7 11l5 5 5-5M5 20h14', copy: 'M9 9h11v11H9zM5 15H4V4h11v1', share: 'M4 12v8h16v-8M12 16V4M7 8l5-5 5 5', redo: 'M20 11a8 8 0 1 0-2.3 6M20 5v6h-6',
  search: 'M10.500 17.500a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM15.600 15.600L21 21',
  eye: 'M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', link: 'M10 14a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.700-5.700l-1.500 1.500M14 10a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.700 5.700l1.500-1.500', star: 'M12 3l2.700 5.700 6.300.8-4.600 4.300 1.200 6.200L12 17l-5.600 3 1.200-6.200L3 9.500l6.300-.8z',
  trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13', up: 'M12 19V5M6 11l6-6 6 6', help: 'M9 9.500a3 3 0 1 1 4 2.800c-.8.4-1 .9-1 1.700M12 17.500v.1M12 21.500a9.500 9.500 0 1 0 0-19 9.500 9.500 0 0 0 0 19z', user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 20c.8-3.600 4-5.500 8-5.500s7.200 1.900 8 5.500', book: 'M4 5.500C6 4.500 9 4.500 12 6v14c-3-1.500-6-1.500-8-.5zM20 5.500c-2-1-5-1-8 .5v14c3-1.500 6-1.500 8-.5z', shuffle: 'M4 7h3c5 0 5 10 10 10h3M17 14l3 3-3 3M4 17h3c2 0 3.200-1.600 4.200-3.500M14 8.500C15 7.500 16 7 17 7h3M17 4l3 3-3 3', edit: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4', send: 'M21 3L3 10.500l7 2.500 2.500 7z'
}
/** the chosen chip of a row that is scrolled sideways moves into view */
export const seen = (el: HTMLElement | null) => { const p = el?.parentElement; if (!el || !p || p.scrollWidth <= p.clientWidth + 2) return; const a = el.getBoundingClientRect(), b = p.getBoundingClientRect(); p.scrollTo({ left: p.scrollLeft + a.left - b.left - (p.clientWidth - a.width) / 2, behavior: 'smooth' }) }
/** the next question begins at its top: a block whose head has gone under the header comes back (its scroll-margin counts) */
export const rise = (e: HTMLElement | null) => { if (!e) return; const n = (x: string) => parseFloat(x) || 0, lim = n(getComputedStyle(e).scrollMarginTop) + n(getComputedStyle(document.documentElement).scrollPaddingTop); if (e.getBoundingClientRect().top < lim - 2) e.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }) }
export const Icon = ({ n, s = 20 }: { n: keyof typeof I | string; s?: number }) => <svg class="ic" width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={I[n]} /></svg>

export function Seg<K extends string | number>({ v, set, items, label, wide }: { v: K; set: (k: K) => void; items: [K, ComponentChildren][]; label?: string; wide?: boolean }) {
  return <div class={'seg' + (wide ? ' wide' : '')} role="group" aria-label={label}>{items.map(([k, b]) => <button key={k} type="button" class={k === v ? 'on' : ''} aria-pressed={k === v} onClick={() => set(k)}>{b}</button>)}</div>
}

export function Slider({ k, v, min, max, step, set, label, unit, no0, c, d }: { k: string; v: number; min: number; max: number; step: number; set: (v: number) => void; label?: ComponentChildren; unit?: string; no0?: boolean; c?: string; d?: number }) {
  const fix = (x: number, dir = 0) => { let y = Math.round(x / step) * step; if (no0 && Math.abs(y) < 1e-9) y = (dir || (v > 0 ? -1 : 1)) * step; return Math.max(min, Math.min(max, +y.toFixed(6))) }
  const pc = (v - min) / (max - min) * 100
  return <div class={'slider p-' + k} style={c ? `--pc:${c}` : undefined}>
    <span class="sl-l">{label ?? <Fx f={k} />}</span>
    <button type="button" class="sl-b" aria-label="−" onClick={() => set(fix(v - step, -1))}><Icon n="minus" s={16} /></button>
    <input type="range" min={min} max={max} step={step} value={v} style={`--at:${pc}%`} aria-label={k} onInput={e => set(fix(+(e.target as HTMLInputElement).value, Math.sign(+(e.target as HTMLInputElement).value - v)))} />
    <button type="button" class="sl-b" aria-label="+" onClick={() => set(fix(v + step, 1))}><Icon n="plus" s={16} /></button>
    <output>{nf(v, d)}{unit ? <small> {unit}</small> : null}</output>
  </div>
}

export type Pose = 'iks_hello' | 'iks_think' | 'iks_joy' | 'iks_walk' | 'iks_dance' | 'igrek_fly' | 'igrek_glide' | 'igrek_clap'
/** Iks asks and gives hints about x, Igrek answers for y */
export function Say({ pose = 'iks_hello', children, small, tone }: { pose?: Pose; children: ComponentChildren; small?: boolean; tone?: 'ok' | 'no' }) {
  return <div class={'say' + (small ? ' small' : '') + (tone ? ' ' + tone : '')}><img src={`./img/${pose}.webp`} alt="" width="120" height="120" loading="lazy" /><div class="bub">{children}</div></div>
}

export function Modal({ open, close, title, children, wide }: { open: boolean; close: () => void; title: ComponentChildren; children: ComponentChildren; wide?: boolean }) {
  const r = useRef<HTMLDialogElement>(null)
  useEffect(() => { const d = r.current; if (!d) return; if (open && !d.open) d.showModal(); if (!open && d.open) d.close() }, [open])
  return <dialog ref={r} class={'modal' + (wide ? ' wide' : '')} onClose={close} onClick={e => { if (e.target === r.current) close() }}>{open ? <div class="mbox"><header><h3>{title}</h3><button type="button" class="ibtn" aria-label={t({ uz: 'Yopish', ru: 'Закрыть' })} onClick={close}><Icon n="x" /></button></header>{children}</div> : null}</dialog>
}

let toastFn: ((s: string) => void) | null = null
export const toast = (s: string) => toastFn?.(s)
export function Toasts() {
  const [m, set] = useState<string | null>(null); const tm = useRef<number>(0)
  useEffect(() => { toastFn = s => { set(s); clearTimeout(tm.current); tm.current = window.setTimeout(() => set(null), 3200) }; return () => { toastFn = null } }, [])
  return <div class={'toast' + (m ? ' on' : '')} role="status">{m}</div>
}
export async function copyText(s0: string) {
  const s = clean(s0)
  try { await navigator.clipboard.writeText(s) } catch { const a = document.createElement('textarea'); a.value = s; document.body.append(a); a.select(); document.execCommand('copy'); a.remove() }
  toast(t({ uz: 'Nusxa olindi', ru: 'Скопировано' }))
}
export function saveFile(name: string, data: BlobPart, type: string) { const u = URL.createObjectURL(new Blob([typeof data === 'string' ? clean(data) : data], { type })); const a = document.createElement('a'); a.href = u; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000) }

export const Head = ({ title, sub, children, tone = 'turq', img }: { title: ComponentChildren; sub?: ComponentChildren; children?: ComponentChildren; tone?: string; img?: string }) => <header class={'phead f-' + tone}><div class="wrap"><div class="ph-t"><h1>{title}</h1>{sub ? <p class="lead">{sub}</p> : null}{children}</div>{img ? <img class="ph-i" src={img} alt="" /> : null}</div></header>
export const Empty = ({ pose = 'iks_think', title, children }: { pose?: Pose; title: string; children?: ComponentChildren }) => <div class="empty"><img src={`./img/${pose}.webp`} alt="" width="170" height="170" /><h3>{title}</h3>{children}</div>
export const Tag = ({ x, c }: { x: T | string; c?: string }): VNode => <span class={'tag' + (c ? ' ' + c : '')}>{t(x)}</span>
export const Meter = ({ v, c, label }: { v: number; c?: string; label?: string }) => <span class="meter" role="img" aria-label={(label ?? '') + ' ' + Math.round(v) + '%'}><i style={`width:${Math.max(0, Math.min(100, v))}%${c ? ';background:' + c : ''}`} /></span>
