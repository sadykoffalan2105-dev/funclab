import type { ComponentChildren } from 'preact'
import { useEffect, useRef } from 'preact/hooks'
import { Icon } from '../ui/kit'

export interface ToolP { q?: string; done?: () => void; par?: URLSearchParams }
/** calls done once, when the mission is finished */
export function useDone(ok: boolean, done?: () => void) { const f = useRef(false); useEffect(() => { if (ok && !f.current) { f.current = true; done?.() } if (!ok) f.current = false }, [ok]) }
export const Mission = ({ items }: { items: [ComponentChildren, boolean][] }) => <ol class="mission">{items.map(([x, ok], i) => <li key={i} class={ok ? 'ok' : items.findIndex(q => !q[1]) === i ? 'now' : ''}><span class="ms-n">{ok ? <Icon n="check" s={16} /> : i + 1}</span><span>{x}</span></li>)}</ol>
/** a small question inside a simulator */
export function Ask({ q, opts, sel, set }: { q: ComponentChildren; opts: [ComponentChildren, boolean][]; sel: number | null; set: (i: number) => void }) {
  const right = sel !== null && opts[sel][1]
  return <div class="ask"><p class="qq">{q}</p><div class="opts mt8 two">{opts.map(([x, ok], i) => <button type="button" key={i} class={'opt' + (sel === i ? ok ? ' ok' : ' no' : '')} disabled={right} onClick={() => set(i)}><span class="opt-l">{sel === i ? <Icon n={ok ? 'check' : 'x'} s={18} /> : 'ABCD'[i]}</span><span>{x}</span></button>)}</div></div>
}
