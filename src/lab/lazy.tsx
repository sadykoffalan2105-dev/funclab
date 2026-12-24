import type { ComponentType } from 'preact'
import { useEffect, useState } from 'preact/hooks'

/** loads a part of the site only when it is opened */
export function lazyTool<P extends object>(load: () => Promise<{ default: ComponentType<P> }>): ComponentType<P> {
  let C: ComponentType<P> | null = null
  return function Lazy(p: P) { const [, tick] = useState(0); useEffect(() => { if (!C) load().then(m => { C = m.default; tick(1) }) }, []); return C ? <C {...p} /> : <div class="load" role="status" aria-label="…"><span /></div> }
}
