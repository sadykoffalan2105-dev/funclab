import { createStore } from './store'
import { lang, setLang, type Lang } from './i18n'
import { move } from './moves'

interface Route { path: string[]; q: URLSearchParams }
/** addresses of the first version: printed QR codes and saved links keep working */
const WAS: Record<string, string> = { 'shahar/margilon': 'andijon', 'shahar/raboti': 'navoiy', 'shahar/urganch': 'beruniy', 'shahar/shahrisabz': 'yangitosh', 'masalalar/atlas': 'samokat', 'masalalar/karvon': 'robot', 'masalalar/poliz': 'skeyt', 'lab/gilam': 'relyef', 'lab/dutor': 'favvora' }
const parse = (): Route => {
  const h = decodeURI(location.hash.replace(/^#\/?/, '')); const [p, q = ''] = h.split('?')
  const parts = p.split('/').filter(Boolean)
  if (parts[0] === 'uzl') history.replaceState(history.state, '', '#/uz/' + h.slice(h.indexOf('uzl') + 4))          // links with the former second alphabet
  if (['uz', 'uzl', 'ru'].includes(parts[0])) { const l: Lang = parts[0] === 'ru' ? 'ru' : 'uz'; if (l !== lang()) setLang(l); parts.shift() }
  const now = WAS[parts.slice(0, 2).join('/')]; if (now) parts[1] = now
  return { path: parts, q: new URLSearchParams(q) }
}
export const route = createStore<Route>({ path: [], q: new URLSearchParams() })
/** `ready` loads the code of a page: the old page stays until the next one can be shown */
export function startRouter(ready: (page: string) => Promise<unknown> | undefined) {
  let run = 0, cur = 0, last = 0; const at: number[] = []; history.scrollRestoration = 'manual'
  const mark = (n: number) => history.replaceState({ fl: cur = n }, ''); route.set(parse()); mark(last = (history.state as { fl?: number } | null)?.fl ?? 0)
  addEventListener('hashchange', async () => {
    const id = ++run, back = (history.state as { fl?: number } | null)?.fl; at[cur] = scrollY; if (back === undefined) mark(++last); else cur = back
    const r = parse(), top = back === undefined ? 0 : at[back] ?? 0, w = ready(r.path[0] ?? ''); if (w) await Promise.race([w.catch(() => { /* the page itself will tell */ }), new Promise(ok => setTimeout(ok, 700))]); if (id !== run) return
    await move(route.get().path, r.path, () => { route.set(r); scrollTo(0, 0) }); if (top && id === run) scrollTo(0, top)
  })
}
export const href = (p = '') => `#/${lang()}/${p}`
export const go = (p: string) => { location.hash = `/${lang()}/${p}` }
/** changes the address without a new step in the history */
export const swap = (p: string) => { history.replaceState(history.state, '', href(p)); route.set(parse()) }
export function switchLang(l: Lang) {
  const r = route.get(); setLang(l)
  const q = r.q.toString(); history.replaceState(history.state, '', `#/${l}/${r.path.join('/')}${q ? '?' + q : ''}`)
}
