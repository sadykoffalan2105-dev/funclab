import { createStore } from './store'
import { lang, setLang, type Lang } from './i18n'

interface Route { path: string[]; q: URLSearchParams }
const parse = (): Route => {
  const h = decodeURI(location.hash.replace(/^#\/?/, '')); const [p, q = ''] = h.split('?')
  const parts = p.split('/').filter(Boolean)
  if (['uz', 'uzl', 'ru'].includes(parts[0])) { if (parts[0] !== lang()) setLang(parts[0] as Lang); parts.shift() }
  return { path: parts, q: new URLSearchParams(q) }
}
export const route = createStore<Route>({ path: [], q: new URLSearchParams() })
export function startRouter() {
  const on = () => { route.set(parse()); window.scrollTo(0, 0) }
  route.set(parse()); addEventListener('hashchange', on)
}
export const href = (p = '') => `#/${lang()}/${p}`
export const go = (p: string) => { location.hash = `/${lang()}/${p}` }
/** changes the address without a new step in the history */
export const swap = (p: string) => { history.replaceState(null, '', href(p)); route.set(parse()) }
export function switchLang(l: Lang) {
  const r = route.get(); setLang(l)
  const q = r.q.toString(); history.replaceState(null, '', `#/${l}/${r.path.join('/')}${q ? '?' + q : ''}`)
}
