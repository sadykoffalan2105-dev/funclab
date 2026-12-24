import type { ComponentChildren } from 'preact'
import { useEffect, useRef, useState } from 'preact/hooks'
import { Icon } from '../ui/kit'

export interface ToolP { q?: string; done?: () => void; par?: URLSearchParams }
/** calls done once, when the mission is finished */
export function useDone(ok: boolean, done?: () => void) { const f = useRef(false); useEffect(() => { if (ok && !f.current) { f.current = true; done?.() } if (!ok) f.current = false }, [ok]) }
/** A 3D scene in a box: it comes when the page stands still. Without WebGL, or while it loads, the flat drawing stays. Returns the box, the scene and "it can be seen". */
export function use3<A extends { dispose(): void }>(mount: (box: HTMLElement) => Promise<A>) {
  const box = useRef<HTMLDivElement>(null), api = useRef<A | null>(null), [on, set] = useState(false)
  useEffect(() => {
    let dead = false; Promise.all([import('../three/stage'), import('../moves')]).then(async ([s, m]) => { if (!s.hasGL() || dead) return; await m.settled(); if (dead || !box.current) return; const h = await mount(box.current); if (dead) { h.dispose(); return } api.current = h; set(true) }).catch(() => { /* the drawing stays */ })
    return () => { dead = true; api.current?.dispose(); api.current = null }
  }, [])
  return [box, api, on] as const
}
export const Mission = ({ items }: { items: [ComponentChildren, boolean][] }) => <ol class="mission">{items.map(([x, ok], i) => <li key={i} class={ok ? 'ok' : items.findIndex(q => !q[1]) === i ? 'now' : ''}><span class="ms-n">{ok ? <Icon n="check" s={16} /> : i + 1}</span><span>{x}</span></li>)}</ol>
/** a small question inside a simulator */
export function Ask({ q, opts, sel, set }: { q: ComponentChildren; opts: [ComponentChildren, boolean][]; sel: number | null; set: (i: number) => void }) {
  const right = sel !== null && opts[sel][1]
  return <div class="ask"><p class="qq">{q}</p><div class="opts mt8 two">{opts.map(([x, ok], i) => <button type="button" key={i} class={'opt' + (sel === i ? ok ? ' ok' : ' no' : '')} disabled={right} onClick={() => set(i)}><span class="opt-l">{sel === i ? <Icon n={ok ? 'check' : 'x'} s={18} /> : 'ABCD'[i]}</span><span>{x}</span></button>)}</div></div>
}
