import type { ComponentChildren } from 'preact'
import { useState } from 'preact/hooks'
import { CITIES, STEPS, type City, type StepId } from '../data/cities'
import type { ErrId } from '../data/errors'
import { AREAS, HOME_OF } from '../data/story'
import { t, tt } from '../i18n'
import { href } from '../router'
import { broken, doneCount, isDone, me, type St } from '../state'
import { Icon } from './kit'

/** The pupil's own city outside its page: what is built, the pictures of a district at every phase, the order that a step carries out. */
export function cityState(st: St) {
  const built = CITIES.flatMap(c => STEPS.map(s => isDone(c.id, s, st))), all = built.filter(Boolean).length, next = built.indexOf(false), dark = AREAS.map(a => broken(st).filter(e => HOME_OF[e.id] === a.id)), bad = dark.map((l, k) => l.length > 0 && built.slice(k * 5, k * 5 + 5).some(Boolean))
  return { built, all, next, dark, bad }
}
/** a district with n of its five parts; `grow`: the newest part is printed from the ground up; `off`: its lights are out */
export function Pic({ k, n, grow, off, lazy }: { k: number; n: number; grow?: boolean; off?: boolean; lazy?: boolean }) {
  const I = (q: number) => <img src={`./img/my_${k}_${q}.webp`} alt="" width="640" height="400" loading={lazy ? 'lazy' : 'eager'} />
  return <span class={'bp' + (grow && n ? ' grow' : '') + (off ? ' off' : '')}>{I(grow && n ? n - 1 : n)}{grow && n ? <span class="bp-n">{I(n)}</span> : null}</span>
}
/** what this step builds in the pupil's city: a hologram before it, the printed part after it */
export function Order({ c, step, children }: { c: City; step: StepId; children?: ComponentChildren }) {
  const st = me.use(), k = CITIES.indexOf(c), a = AREAS[k], i = STEPS.indexOf(step), ok = isDone(c.id, step, st), n = doneCount(c.id, st), [was] = useState(ok), ix = k * 5 + i
  return <section class={'ord' + (ok ? ' ok' : '')} aria-label={tt('Mening shahrim', 'Мой город')}><a class="ord-p" href={href(ok ? 'shahrim?n=' + ix : 'shahrim?d=' + k)} aria-label={tt('Mening shahrimda ko‘rish', 'Посмотреть в моём городе')}><Pic key={n} k={k} n={n} grow={ok && !was} lazy /></a>
    <div class="ord-t"><p class="ord-k">{tt(`Mening shahrim, «${a.n.uz}» mavzesi`, `Мой город, район «${a.n.ru}»`)}</p><h2>{ok ? tt('Qurildi: ', 'Построено: ') : tt('Bu qadam quradi: ', 'Этот шаг построит: ')}<span>{t(a.parts[i])}</span></h2>
      <ol>{a.parts.map((p, j) => <li key={j} class={isDone(c.id, STEPS[j], st) ? 'on' : j === i ? 'now' : ''}>{t(p)}</li>)}</ol>{n === 5 ? <p>{t(a.done)}</p> : null}
      <div class="row">{children}{n ? <a class="lnk" href={href(ok ? 'shahrim?n=' + ix : 'shahrim?d=' + k)}><Icon n="eye" s={19} />{tt('Shaharda ko‘rish', 'Посмотреть в городе')}</a> : null}</div></div></section>
}
/** a torn link puts out the lights of its district; when it is tied, they come back */
export function Lights({ e, fixed }: { e: ErrId; fixed: boolean }) {
  const st = me.use(), a = AREAS.findIndex(x => x.id === HOME_OF[e]), n = doneCount(AREAS[a].id, st), left = cityState(st).dark[a].length; if (!n) return null
  return <a class={'lts' + (fixed && !left ? ' on' : '')} href={href('shahrim?d=' + a)}><Pic k={a} n={n} off={!fixed || left > 0} /><span>{fixed ? left ? tt(`«${AREAS[a].n.uz}» mavzesida yana bitta ip uzilgan, chiroq hali yonmadi.`, `В районе «${AREAS[a].n.ru}» порвана ещё одна нить, света пока нет.`) : tt(`«${AREAS[a].n.uz}» mavzesida chiroq yana yondi.`, `В районе «${AREAS[a].n.ru}» снова горит свет.`) : tt(`Ip uzilgan ekan, shahringizdagi «${AREAS[a].n.uz}» mavzesida chiroq yo‘q.`, `Пока нить порвана, в вашем городе район «${AREAS[a].n.ru}» стоит без света.`)}</span></a>
}
