import type { ComponentChildren } from 'preact'
import { AREA, CTX, type Unit } from '../data/pisa'
import { t, tt } from '../i18n'
import { Film } from './film'

/** the second of every film that its picture shows */
export const SHOT: Record<string, number> = { velosiped: 2.4, harorat: 2, samokat: 2.4, taksi: 2.6, robot: 2.5, batareya: 1.5, tomchi: 1.2, afrosiyob: 3.3, bekat: .9, ufq: 1.9, skeyt: 1.3, quyosh: 1.5, kub: 1.7, choy: 1.5, orol: 3.1 }

/** The head of a page: words on the left, a film on the right */
export const Band = ({ id, at, c, title, sub, children }: { id: string; at: number; c: string; title: string; sub: string; children?: ComponentChildren }) => <section class={'story full low ' + c}><Film id={id} at={at} ctl c="story-p" /><div class="wrap"><div class="story-t"><h1>{title}</h1><p class="lead">{sub}</p>{children}</div></div></section>

/** The situation of a task as a film: the thing and the point of its graph move together. The questions stand below. */
export function Story({ u, h: H = 'h2', full, children }: { u: Unit; h?: 'h1' | 'h2'; full?: boolean; children?: ComponentChildren }) {
  return <section class={'story ar-' + u.area + (full ? ' full' : '')}><Film id={'task_' + u.id} at={SHOT[u.id]} ctl c="story-p" /><div class="wrap"><div class="story-t">{children}<H>{t(u.n)}</H><p class="lead">{t(u.hook)}</p><p class="story-g"><span>{tt(`${u.gr}-sinf`, `${u.gr} класс`)}</span><span>{t(AREA[u.area])}</span><span>{tt('Kontekst: ', 'Контекст: ')}{t(CTX[u.ctx]).toLowerCase()}</span></p></div></div></section>
}
