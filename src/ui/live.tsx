import { useEffect, useRef, useState } from 'preact/hooks'
import type { CityId } from '../data/items'
import type { CityApi } from '../three/cities'
import { cityById } from '../data/cities'
import { t, tt } from '../i18n'
import { settled } from '../moves'
import { Icon } from './kit'

/** Live 3D model of a city: it is driven by the same numbers as the graph next to it. The picture stays when there is no WebGL.
 *  `win` grows by one when the last goal is reached: night falls and the firework draws the graph. */
export function LiveScene({ id, v, win = 0, big, full, cover }: { id: CityId; v: Record<string, number>; win?: number; big: boolean; full: (on: boolean) => void; /** the part of the width that a panel covers */ cover?: () => number }) {
  const box = useRef<HTMLDivElement>(null), api = useRef<CityApi | null>(null), last = useRef(v), [on, set] = useState(false), [night, dark] = useState(false), [show, fire] = useState(false), zoom = useRef(1); last.current = v
  useEffect(() => {
    let dead = false; set(false); dark(false); fire(false)
    Promise.all([import('../three/stage'), import('../three/cities')]).then(async ([s, m]) => { if (!s.hasGL() || dead) return; s.order('city_' + id, 'things', 'iks', 'igrek', 'folk'); await settled(); if (dead || !box.current) return; const h = await m.mountCity(box.current, id, { right: cover?.(), fly: true }); if (dead) { h.dispose(); return } api.current = h; h.set(last.current); set(true) }).catch(() => { /* the picture stays */ })
    return () => { dead = true; api.current?.dispose(); api.current = null }
  }, [id])
  useEffect(() => { api.current?.set(v) }, [v])
  useEffect(() => { if (!cover || !box.current) return; const f = () => api.current?.cover(cover()), o = new ResizeObserver(f); o.observe(box.current); return () => o.disconnect() }, [big])
  useEffect(() => { api.current?.night(night) }, [night, on])
  const party = () => { const a = api.current; if (!a || show) return; fire(true); a.salute().then(() => fire(false)) }
  useEffect(() => { if (win) party() }, [win])
  useEffect(() => {
    if (!big) { zoom.current = 1; api.current?.zoom(1); return } const k = (e: KeyboardEvent) => { if (e.key === 'Escape') full(false) }, z = (e: WheelEvent) => { e.preventDefault(); zoom.current = Math.max(.42, Math.min(1.1, zoom.current * (1 + e.deltaY * .0009))); api.current?.zoom(zoom.current) }, el = box.current!
    addEventListener('keydown', k); el.addEventListener('wheel', z, { passive: false }); document.documentElement.classList.add('fixed'); return () => { removeEventListener('keydown', k); el.removeEventListener('wheel', z); document.documentElement.classList.remove('fixed') }
  }, [big])
  const zm = (k: number) => { zoom.current = Math.max(.42, Math.min(1.1, zoom.current * k)); api.current?.zoom(zoom.current) }
  return <div class={'live' + (on ? ' on' : '') + (night || show ? ' night' : '')}><img src={`./img/city_${id}.webp`} alt={t(cityById[id].n)} width="1440" height="810" /><i class="live-s" aria-hidden="true" /><div class="live-c" ref={box} />
    {on ? <div class="live-b"><button type="button" aria-label={night ? tt('Kunduz', 'День') : tt('Tun', 'Ночь')} title={night ? tt('Kunduz', 'День') : tt('Tun', 'Ночь')} aria-pressed={night} onClick={() => dark(!night)}><Icon n={night ? 'sun' : 'moon'} /></button>
      <button type="button" aria-label={tt('Salyut', 'Салют')} title={tt('Salyut shahar funksiyasining grafigini chizadi', 'Салют рисует график функции города')} disabled={show} onClick={party}><Icon n="spark" /></button>
      <button type="button" aria-label={tt('Maslahat', 'Подсказка жителя')} title={tt('Shahar aholisidan maslahat', 'Подсказка жителя')} onClick={() => api.current?.talk()}><Icon n="chat" /></button>
      {big ? <><button type="button" aria-label={tt('Yaqinlashtirish', 'Приблизить')} onClick={() => zm(.8)}><Icon n="plus" /></button><button type="button" aria-label={tt('Uzoqlashtirish', 'Отдалить')} onClick={() => zm(1.25)}><Icon n="minus" /></button></> : <button type="button" aria-label={tt('Doska rejimi: butun ekran', 'Режим доски: на весь экран')} title={tt('Doska rejimi: butun ekran', 'Режим доски: на весь экран')} onClick={() => full(true)}><Icon n="full" /></button>}</div> : null}</div>
}
