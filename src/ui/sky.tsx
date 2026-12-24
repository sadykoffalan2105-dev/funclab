import { useEffect, useRef, useState } from 'preact/hooks'
import { byId, LINKS, linkKey, type Group } from '../data/thesaurus'
import { lang, tt } from '../i18n'
import { settled } from '../moves'
import { linkState, type St } from '../state'
import type { Sky, SkyView } from '../three/sky'
import { Icon } from './kit'
import { shortName } from './tmap'

/** the card covers the right side of the window, on a phone the lower half */
export const covered = (box: HTMLElement): [number, number] => innerWidth > 900 ? [470, 0] : [0, Math.max(0, 68 + box.clientHeight - innerHeight * .5)]
export interface SkyP { sel?: string | null; pick: (id: string | null) => void; mine?: boolean; st: St; grade?: number; group?: Group | null; path?: string[] | null; flat: () => void }
/** The thesaurus in space. When the device cannot draw it, the flat map takes its place. */
export function ThesaurusSky({ sel, pick, mine, st, grade, group, path, flat }: SkyP) {
  const box = useRef<HTMLDivElement>(null), api = useRef<Sky | null>(null), [on, set] = useState(false), [z, zoom] = useState(1), pk = useRef(pick), l = lang(); pk.current = pick
  const view = (): SkyView => ({ name: shortName, link: k => mine ? linkState(k, st) : 'norm', on: id => (!grade || byId[id].gr === grade) && (!group || byId[id].g === group), lit: id => !mine || LINKS.some(q => (q.a === id || q.b === id) && linkState(linkKey(q), st) !== 'none') }), now = useRef(view); now.current = view
  useEffect(() => {
    let dead = false
    import('../three/stage').then(async s => { if (!s.hasGL()) throw 0; const m = await import('../three/sky'); await settled(); if (dead || !box.current) return; const b = box.current, h = await m.mountSky(b, now.current(), id => pk.current(id), () => covered(b)); if (dead) { h.dispose(); return } api.current = h; h.set(now.current()); set(true) }).catch(() => { if (!dead) flat() })
    return () => { dead = true; api.current?.dispose(); api.current = null }
  }, [])
  useEffect(() => { api.current?.set(view()) }, [l, mine, st, grade, group, on]); useEffect(() => { zoom(1); api.current?.zoom(1); api.current?.go(path?.length ? path : sel ? [sel] : null, !!path?.length) }, [sel, path?.join(), on]); useEffect(() => { api.current?.zoom(z) }, [z])
  return <div class={'osm on-blue' + (on ? ' on' : '') + (sel ? ' picked' : '')}><div class="osm-c" ref={box} role="group" aria-label={tt('Tezaurus osmoni: tushunchalar yulduz bo‘lib turibdi', 'Небо тезауруса: понятия горят звёздами')} />
    {on ? <div class="osm-z"><button type="button" aria-label={tt('Yaqinlashtirish', 'Приблизить')} onClick={() => zoom(Math.max(.45, z * .8))}><Icon n="plus" /></button><button type="button" aria-label={tt('Uzoqlashtirish', 'Отдалить')} onClick={() => zoom(Math.min(1.15, z * 1.25))}><Icon n="minus" /></button></div> : <div class="load" role="status" aria-label="…"><span /></div>}{on && !sel && !path ? <p class="osm-h">{tt('Osmonni suring va yulduzni bosing', 'Поверните небо и нажмите на звезду')}</p> : null}</div>
}
