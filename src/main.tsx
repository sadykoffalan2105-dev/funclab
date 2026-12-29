import './fonts/unbounded.css'
import '@fontsource-variable/onest/index.css'
import '@fontsource/stix-two-text/latin-400.css'
import '@fontsource/stix-two-text/latin-400-italic.css'
import '@fontsource/stix-two-text/latin-700.css'
import '@fontsource/stix-two-text/latin-700-italic.css'
import './styles/base.css'
import './styles/ui.css'
import './styles/pages.css'
import './styles/lab.css'
import './styles/learn.css'
import './styles/city.css'
import './styles/work.css'
import './styles/diag.css'
import './styles/met.css'
import './styles/cab.css'
import './styles/live.css'
import './styles/my.css'
import './styles/print.css'
import { render, type ComponentType } from 'preact'
import { useEffect, useState } from 'preact/hooks'
import { langStore, setLang, lang, t, T_, type T } from './i18n'
import { later, preparing } from './moves'
import { route, startRouter } from './router'
import { Shell } from './ui/shell'
import { Empty } from './ui/kit'
import Home from './pages/home'

type Page = ComponentType<{ path: string[]; q: URLSearchParams }>
const PAGES: Record<string, { load: () => Promise<{ default: Page }>; n: T }> = {
  yol: { load: () => import('./pages/yol'), n: T_('Yo‘l', 'Маршрут') },
  shahar: { load: () => import('./pages/shahar'), n: T_('Shahar', 'Город') },
  shahrim: { load: () => import('./pages/shahrim'), n: T_('Mening shahrim', 'Мой город') },
  tezaurus: { load: () => import('./pages/tezaurus'), n: T_('Tezaurus', 'Тезаурус') },
  lab: { load: () => import('./pages/lab'), n: T_('Laboratoriya', 'Лаборатория') },
  masalalar: { load: () => import('./pages/masalalar'), n: T_('Masalalar', 'Задачи') },
  daftar: { load: () => import('./pages/daftar'), n: T_('Raqamli daftar', 'Цифровая тетрадь') },
  diagnostika: { load: () => import('./pages/diagnostika'), n: T_('Diagnostika', 'Диагностика') },
  kviz: { load: () => import('./pages/kviz'), n: T_('Jonli viktorina', 'Живой квиз') },
  sayohat: { load: () => import('./pages/sayohat'), n: T_('Safar', 'Поездка') },
  xatolar: { load: () => import('./pages/xatolar'), n: T_('Xatolar xaritasi', 'Карта ошибок') },
  xato: { load: () => import('./pages/xatolar'), n: T_('Xatolar xaritasi', 'Карта ошибок') },
  ustoz: { load: () => import('./pages/ustoz'), n: T_('O‘qituvchi kabineti', 'Кабинет учителя') },
  metodika: { load: () => import('./pages/metodika'), n: T_('Metodika', 'Методика') }
}
const got = new Map<string, Page>()
function View() {
  const r = route.use(); langStore.use(); const k = r.path[0] ?? '', P = got.get(k); const [, tick] = useState(0); const [bad, setBad] = useState(false)
  // P as this very picture saw it: the code may have come between the picture and the effect, and the wheel must not turn for ever
  useEffect(() => { setBad(false); if (PAGES[k] && !P) PAGES[k].load().then(m => { got.set(k, m.default); tick(n => n + 1) }).catch(() => setBad(true)) }, [k])
  useEffect(() => { document.title = (PAGES[k] ? t(PAGES[k].n) + ' · ' : '') + 'FuncLab 7–9' })
  if (!k) return <Home path={r.path} q={r.q} />
  if (!PAGES[k]) return <Empty title={t(T_('Bunday sahifa yo‘q', 'Такой страницы нет'))}><a class="btn" href={`#/${lang()}/`}>{t(T_('Bosh sahifa', 'На главную'))}</a></Empty>
  if (bad) return <Empty title={t(T_('Sahifa yuklanmadi', 'Страница не загрузилась'))}><p>{t(T_('Internetni tekshiring va qayta urinib ko‘ring.', 'Проверьте интернет и попробуйте ещё раз.'))}</p><button class="btn" onClick={() => location.reload()}>{t(T_('Qayta yuklash', 'Загрузить ещё раз'))}</button></Empty>
  return P ? <P path={r.path.slice(1)} q={r.q} /> : <div class="load" role="status" aria-label="…"><span /></div>
}
setLang(lang()); startRouter(k => !PAGES[k] || got.has(k) ? undefined : PAGES[k].load().then(m => { got.set(k, m.default) }))
const app = document.getElementById('app')!; app.textContent = ''; render(<Shell><View /></Shell>, app)
/* the code of the other pages comes in quiet moments, so that the next click is instant */
let quiet = false
const calmly = (f: () => void) => 'requestIdleCallback' in window ? requestIdleCallback(f, { timeout: 4000 }) : setTimeout(f, 600)
if (!(navigator as { connection?: { saveData?: boolean } }).connection?.saveData) setTimeout(() => { const L = Object.keys(PAGES).filter(k => !got.has(k)), one = () => { if (preparing()) { later(one); return } const k = L.shift(); if (k) { quiet = true; PAGES[k].load().then(m => { got.set(k, m.default); calmly(one) }).catch(() => { /* later */ }).finally(() => { quiet = false }) } }; calmly(one) }, 2500)
// the site was updated while the page was open and the old files are gone: load it again, once a minute at most
addEventListener('vite:preloadError', () => { try { const k = 'fl.again', last = +(sessionStorage.getItem(k) ?? 0); if (!quiet && navigator.onLine && Date.now() - last > 60000) { sessionStorage.setItem(k, String(Date.now())); location.reload() } } catch { /* no storage: the page tells about the error itself */ } })
// the service worker; if the whole site was once downloaded for lessons without internet, the files of a new version are fetched in a quiet moment
if ('serviceWorker' in navigator && import.meta.env.PROD) addEventListener('load', () => later(() => { const more = () => setTimeout(() => { caches.match('./offline-on').then(m => { if (m && navigator.onLine) return import('./ui/offline').then(o => o.run()) }).catch(() => { /* next time */ }) }, 6000); navigator.serviceWorker.register('./sw.js').then(more).catch(() => { /* works without it */ }); navigator.serviceWorker.addEventListener('controllerchange', more) }))
