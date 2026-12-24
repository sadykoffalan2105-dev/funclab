import { useEffect, useState } from 'preact/hooks'

/** Tiny observable store with optional localStorage persistence. */
export interface Store<S> { get(): S; set(p: Partial<S> | ((s: S) => S)): void; sub(f: () => void): () => void; use(): S }

export function createStore<S extends object>(init: S, key?: string): Store<S> {
  let s = init
  if (key) try { const raw = localStorage.getItem(key); if (raw) s = { ...init, ...JSON.parse(raw) } } catch { /* private mode */ }
  const subs = new Set<() => void>()
  const st: Store<S> = {
    get: () => s,
    set(p) {
      s = typeof p === 'function' ? p(s) : { ...s, ...p }
      if (key) try { localStorage.setItem(key, JSON.stringify(s)) } catch { /* full or blocked */ }
      subs.forEach(f => f())
    },
    sub(f) { subs.add(f); return () => { subs.delete(f) } },
    use() {
      const [, tick] = useState(0)
      useEffect(() => st.sub(() => tick(n => n + 1)), [])
      return s
    }
  }
  return st
}
