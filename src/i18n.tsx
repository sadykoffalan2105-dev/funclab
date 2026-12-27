import { Fragment, type ComponentChildren, type VNode } from 'preact'
import { createStore } from './store'
import { Fx } from './ui/formula'

/** Every text exists twice: Uzbek (written in the files with o‘, g‘, sh, ch and shown in the new alphabet) and Russian. */
export interface T { uz: string; ru: string }
export type Lang = 'uz' | 'ru'

const guess = (): Lang => {
  try { const s = localStorage.getItem('fl.lang'); if (s) return s === 'ru' ? 'ru' : 'uz' } catch { /* */ }
  return typeof navigator !== 'undefined' && /^ru/i.test(navigator.language) ? 'ru' : 'uz'
}
export const langStore = createStore<{ l: Lang }>({ l: guess() })
export const setLang = (l: Lang) => {
  try { localStorage.setItem('fl.lang', l) } catch { /* */ }
  if (typeof document !== 'undefined') document.documentElement.lang = l
  langStore.set({ l })
}
export const lang = () => langStore.get().l

const MAP: Record<string, string> = { "o‘": 'ö', "O‘": 'Ö', "g‘": 'ğ', "G‘": 'Ğ', sh: 'ş', Sh: 'Ş', SH: 'Ş', ch: 'ç', Ch: 'Ç', CH: 'Ç' }
const cache = new Map<string, string>()
/** The spelling of the files -> new alphabet. Formulas $...$ and names in ⟦...⟧ stay as they are. */
export function toNew(s: string): string {
  let r = cache.get(s)
  if (r === undefined) {
    r = s.split(/(\$[^$]*\$|⟦[^⟧]*⟧)/).map((p, i) => i % 2 ? p : p.replace(/[oOgG]‘|sh|Sh|SH|ch|Ch|CH/g, m => MAP[m])).join('')
    cache.set(s, r)
  }
  return r
}
const strip = (s: string) => s.replace(/[⟦⟧]/g, '').replace(/(\p{L})\/(?=\p{L})/gu, '$1\u2060/\u2060').replace(/ (?=\$[A-Za-z]\$)/g, '\u00a0').replace(/(\d)-(?=\p{L})/gu, '$1\u2060-\u2060').replace(/(\d)–(?=\d)/g, '$1\u2060–\u2060')
/** text for files and the clipboard: without invisible joiners */
export const clean = (s: string) => s.replace(/\u2060/g, '')

export function t(x: T | string): string {
  if (typeof x === 'string') return strip(x)
  const l = lang()
  return strip(l === 'ru' ? x.ru : toNew(x.uz))
}
/** short form for literals: tt('uzbek', 'русский') */
export const tt = (uz: string, ru: string) => t({ uz, ru })
export const T_ = (uz: string, ru: string): T => ({ uz, ru })

/** Text with light markup: $formula$, **bold**, [[key|marked fragment]], line breaks. */
export function R({ x, mark }: { x: T | string; mark?: (key: string, body: ComponentChildren) => VNode }) {
  return <>{rich(t(x), mark)}</>
}
export function rich(s: string, mark?: (key: string, body: ComponentChildren) => VNode): ComponentChildren {
  const out: ComponentChildren[] = []
  s.split(/(\$[^$]+\$|\*\*[^*]+\*\*|\[\[[^\]]+\]\]|\n)/).forEach((p, i) => {
    if (!p) return
    if (p[0] === '$' && p.length > 2) out.push(<Fx key={i} f={p.slice(1, -1)} />)
    else if (p.startsWith('**')) out.push(<b key={i}>{rich(p.slice(2, -2), mark)}</b>)
    else if (p.startsWith('[[')) {
      const [k, ...r] = p.slice(2, -2).split('|'); const body = rich(r.join('|'), mark)
      out.push(<Fragment key={i}>{mark ? mark(k, body) : <span class={'mk mk-' + k}>{body}</span>}</Fragment>)
    } else if (p === '\n') out.push(<br key={i} />)
    else out.push(p)
  })
  return out
}
