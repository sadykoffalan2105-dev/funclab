import { ARAL } from './data/cities'

/** How pages follow each other. A city opens behind the graph of its own function, the steps of a city slide sideways, other pages simply rise.
 *  Without the View Transitions API, or when the reader asked for less motion, the next page just appears. */
type VT = { ready: Promise<void>; finished: Promise<void>; updateCallbackDone: Promise<void> }
const D = document as unknown as { startViewTransition?: (f: () => Promise<void>) => VT }, H = document.documentElement
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const STEPS = ['hikoya', 'tezaurus', 'lab', 'masala', 'darvoza']
/** the live scene of this page is still on its way; the code of other pages and the copy for lessons without internet wait for it, half a minute at most */
export const preparing = () => performance.now() < 30000 && !H.classList.contains('nogl') && !!document.querySelector('.wm.still, .my.still, .live:not(.on), .gt-v:not(.on), .tv.k-load')
export const later = (f: () => void) => { if (preparing()) setTimeout(() => later(f), 600); else f() }

/** graphs of the nine cities: x from -1 to 1, value from 0 to 1 */
const G: Record<string, (x: number) => number> = {
  toshkent: x => .5 + .5 * Math.sin(x * 3.6 + .7), andijon: x => (x + 1) / 2, navoiy: x => .85 - .3 * (x + 1), beruniy: x => Math.min(1, .15 / ((x + 1) / 2 + .13) - .1), buxoro: x => Math.abs(x),
  xiva: x => Math.sqrt((x + 1) / 2), samarqand: x => x * x, yangitosh: x => (x ** 3 + 1) / 2,
  moynoq: x => { const q = 1960 + 27 * (x + 1); let i = 1; while (i < ARAL.length - 1 && ARAL[i][0] < q) i++; const [a, b] = [ARAL[i - 1], ARAL[i]]; return (a[1] + (b[1] - a[1]) * (q - a[0]) / (b[0] - a[0])) / 68 }
}
const A = 30, N = 44

/** the lower part of a screen cut by the graph of a city; e: 1 nothing is seen yet, 0 everything is seen. The line lies on the cut when its layer is moved by top % */
export function edge(city: string, e: number) {
  const g = G[city], top = e * (100 + A + 2) - A - 1, P = Array.from({ length: N + 1 }, (_, i) => [i / N * 100, A * (1 - g(i / N * 2 - 1))])
  return { top, clip: `polygon(0% 200%, ${P.map(([x, y]) => `${x.toFixed(2)}% ${(top + y).toFixed(2)}%`).join(', ')}, 100% 200%)`, line: 'M' + P.map(p => p.map(v => v.toFixed(2)).join(' ')).join('L') }
}
/** the edge of the curtain is a graph; the same line in gold runs along it */
function curtain(city: string, ln?: HTMLElement) {
  const g = G[city], P = Array.from({ length: N + 1 }, (_, i) => [i / N * 100, A * (1 - g(i / N * 2 - 1))]), o = { duration: 820, easing: 'cubic-bezier(.5, .05, .2, 1)', fill: 'both' as const }
  const cut = (e: number) => `polygon(0% -90%, 100% -90%, ${[...P].reverse().map(([x, y]) => `${x.toFixed(2)}% ${(e + y).toFixed(2)}%`).join(', ')})`
  H.animate({ clipPath: [cut(-A - 1), cut(101)] }, { ...o, pseudoElement: '::view-transition-new(root)' }); H.animate({ translate: [`0 ${-A - 1}%`, '0 101%'] }, { ...o, pseudoElement: '::view-transition-new(curve)' }).finished.then(() => { if (ln) ln.style.top = '100%' }).catch(() => { /* a newer page has come */ })
}
function line(city: string) {
  const g = G[city], d = Array.from({ length: N + 1 }, (_, i) => `${(i / N * 100).toFixed(2)} ${(A * (1 - g(i / N * 2 - 1))).toFixed(2)}`).join('L'), e = document.createElement('div'); e.className = 'curve'; e.setAttribute('aria-hidden', 'true')
  e.innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M${d}" /><path d="M${d}" /></svg>`; document.body.append(e); return e
}

let busy: Promise<void> = Promise.resolve()
/** heavy scenes wait until the page stands still */
export const settled = () => busy
const tick = () => new Promise<void>(r => setTimeout(r, 0))

/** shows the next page; `show` changes the page */
export async function move(a: string[], b: string[], show: () => void) {
  if (!D.startViewTransition || document.hidden || calm()) { show(); return }
  const same = a[0] === 'shahar' && b[0] === 'shahar' && a[1] === b[1], kind = same ? STEPS.indexOf(b[2] ?? 'hikoya') >= STEPS.indexOf(a[2] ?? 'hikoya') ? 'next' : 'prev' : b[0] === 'shahar' && G[b[1]] ? 'graph' : 'page'
  /* the badge of a city flies from the list to the heading and back, the film of a task and the pupil with a mistake do the same */
  const task = b[0] === 'masalalar' && a[0] === 'masalalar' ? b[1] || a[1] : '', err = a[0] === 'xatolar' && b[0] === 'xato' ? b[1] : a[0] === 'xato' && b[0] === 'xatolar' ? a[1] : '', city = b[0] === 'shahar' ? b[1] : a[0] === 'shahar' ? a[1] : '', sel = task ? `[data-film="task_${task}"]` : err ? `[data-pupil="${err}"]` : city ? `[data-badge="${city}"]` : ''
  const used: HTMLElement[] = [], name = () => { if (same || !sel) return; for (const e of document.querySelectorAll<HTMLElement>(sel)) { const r = e.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight && r.width) { e.style.viewTransitionName = task ? 'film' : 'badge'; used.push(e); return } } }
  let ln: HTMLElement | undefined; H.dataset.vt = kind; name()
  const v = D.startViewTransition(async () => { used.forEach(e => { e.style.viewTransitionName = '' }); show(); await tick(); await tick(); name(); if (kind === 'graph') ln = line(b[1]) })
  const quiet = () => { /* a newer page has come */ }; v.updateCallbackDone.catch(quiet); v.ready.then(() => { if (kind === 'graph') curtain(b[1], ln) }).catch(quiet)
  const end = v.finished.catch(quiet).then(() => { used.forEach(e => { e.style.viewTransitionName = '' }); ln?.remove(); if (busy === end) delete H.dataset.vt }); busy = end
  await v.updateCallbackDone.catch(quiet)
}
