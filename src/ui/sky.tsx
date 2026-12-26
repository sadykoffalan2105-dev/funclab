import { useEffect, useRef, useState } from 'preact/hooks'
import { byId, LINKS, linkKey, type Group } from '../data/thesaurus'
import { lang, tt } from '../i18n'
import { settled } from '../moves'
import { linkState, type St } from '../state'
import type { Room, Sky, SkyView } from '../three/sky'
import { Icon } from './kit'
import { shortName } from './tmap'

/** over: a heading and switches lie on the sky, they are marked with data-over */
export interface SkyP { over?: boolean; sel?: string | null; pick: (id: string | null) => void; mine?: boolean; st: St; grade?: number; group?: Group | null; path?: string[] | null; flat: () => void }
/** The thesaurus in space. When the device cannot draw it, the flat map takes its place. */
export function ThesaurusSky({ sel, pick, mine, st, grade, group, path, flat, over }: SkyP) {
  const box = useRef<HTMLDivElement>(null), api = useRef<Sky | null>(null), [on, set] = useState(false), [z, zoom] = useState(1), pk = useRef(pick), pt = useRef(path), l = lang(); pk.current = pick; pt.current = path
  const view = (): SkyView => ({ name: shortName, link: k => mine ? linkState(k, st) : 'norm', on: id => (!grade || byId[id].gr === grade) && (!group || byId[id].g === group), lit: id => !mine || LINKS.some(q => (q.a === id || q.b === id) && linkState(linkKey(q), st) !== 'none') }), now = useRef(view); now.current = view
  /* the card covers the right side of the window, on a phone the lower half */
  const room = (star: boolean): Room => {
    const b = box.current!; if (innerWidth <= 900) return { top: 0, right: 0, bottom: star ? Math.max(0, 68 + b.clientHeight - innerHeight * .5) : pt.current && b.clientWidth < 700 ? 56 : 0, over: [] }
    const r = b.getBoundingClientRect(), L = over ? [...b.closest('.tzh')!.querySelectorAll<HTMLElement>('[data-over]')].filter(e => !star || !e.matches('.tzh-t')) : []
    return { top: over ? star ? 60 : 34 : 0, right: star ? 470 : 0, bottom: over ? star ? Math.min(196, r.height * .24) : 14 : 0, over: L.map(e => { const q = e.getBoundingClientRect(); return [q.left - r.left - 6, q.top - r.top - 2, q.right - r.left + 6, q.bottom - r.top + 4] }) }
  }
  useEffect(() => {
    let dead = false
    import('../three/stage').then(async s => { if (!s.hasGL()) throw 0; const m = await import('../three/sky'); await settled(); if (dead || !box.current) return; const b = box.current, h = await m.mountSky(b, now.current(), id => pk.current(id), room); if (dead) { h.dispose(); return } api.current = h; h.set(now.current()); set(true) }).catch(() => { if (!dead) flat() })
    return () => { dead = true; api.current?.dispose(); api.current = null }
  }, [])
  useEffect(() => { api.current?.set(view()) }, [l, mine, st, grade, group, on]); useEffect(() => { zoom(1); api.current?.zoom(1); api.current?.go(path?.length ? path : sel ? [sel] : null, !!path?.length) }, [sel, path?.join(), on]); useEffect(() => { api.current?.zoom(z) }, [z])
  return <div class={'osm on-blue' + (on ? ' on' : '') + (sel ? ' picked' : '')}><div class="osm-c" ref={box} role="group" aria-label={tt('Tezaurus osmoni: tushunchalar yulduz bo‘lib turibdi', 'Небо тезауруса: понятия горят звёздами')} />
    {on ? <div class="osm-z"><button type="button" aria-label={tt('Yaqinlashtirish', 'Приблизить')} onClick={() => zoom(Math.max(.45, z * .8))}><Icon n="plus" /></button><button type="button" aria-label={tt('Uzoqlashtirish', 'Отдалить')} onClick={() => zoom(Math.min(1.15, z * 1.25))}><Icon n="minus" /></button></div> : <div class="load" role="status" aria-label="…"><span /></div>}</div>
}
