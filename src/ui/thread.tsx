import type { ComponentChildren } from 'preact'
import { t, tt, type T } from '../i18n'
import type { LinkSt } from '../state'

/** very long words may be broken, a letter stays with its word */
const soft = (s: string) => s.replace(/(пропорцио|proporsio)(на|na)/gi, '$1\u00ad$2').replace(/ ([a-zа-я])$/i, '\u00a0$1')
/** A link between two concepts drawn as a thread: whole, worn or torn. */
export function Thread({ a, b, st, big, onA, onB }: { a: T | string; b: T | string; st: LinkSt; big?: boolean; onA?: () => void; onB?: () => void }) {
  const Pill = ({ x, on }: { x: T | string; on?: () => void }) => on ? <button type="button" class="knot" onClick={on}>{soft(t(x))}</button> : <span class="knot">{soft(t(x))}</span>
  return <div class={'thread ' + st + (big ? ' big' : '')} role="img" aria-label={`${t(a)} – ${t(b)}: ${stName(st)}`}>
    <Pill x={a} on={onA} />
    <svg viewBox="0 0 200 60" preserveAspectRatio="none" aria-hidden="true">
      <g class="half l"><path d="M0 30C22 18 40 42 62 30S88 24 100 30" /><path class="tw" d="M0 30C22 42 40 18 62 30S88 36 100 30" /><g class="fray"><path d="M100 30l9 -7M100 30l11 -1M100 30l9 6" /></g></g>
      <g class="half r"><path d="M200 30C178 18 160 42 138 30S112 24 100 30" /><path class="tw" d="M200 30C178 42 160 18 138 30S112 36 100 30" /><g class="fray"><path d="M100 30l-9 -6M100 30l-11 1M100 30l-9 7" /></g></g>
    </svg>
    <Pill x={b} on={onB} />
  </div>
}
export const stName = (s: LinkSt) => s === 'ok' ? tt('mustahkam', 'прочная') : s === 'weak' ? tt('bo‘shashgan', 'ослабла') : s === 'bad' ? tt('uzilgan', 'разорвана') : tt('tekshirilmagan', 'не проверена')
export const StTag = ({ s, children }: { s: LinkSt; children?: ComponentChildren }) => <span class={'st st-' + s}><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">{s === 'ok' ? <path d="M3.500 9.500l3.500 3.500 7.500-8" /> : s === 'bad' ? <path d="M2 9h4M12 9h4M8 5l-1 8M11 5l-1 8" /> : s === 'weak' ? <path d="M2 9h3M7.500 9h3M13 9h3" /> : <circle cx="9" cy="9" r="5.500" />}</svg>{children ?? stName(s)}</span>
