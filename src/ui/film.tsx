import { useEffect, useRef, useState } from 'preact/hooks'
import { tt } from '../i18n'
import { Icon } from './kit'

/** A short silent film made in Blender on top of its own still picture; `at` is the second of the film that the picture shows, the film goes on from there.
 *  In a card it runs while the card is in the middle of the screen or under the pointer. With a button (ctl) it runs while it can be seen and the reader may stop it. */
export function Film({ id, at = 0, w = 640, h = 512, ctl, c = 'room-p' }: { id: string; at?: number; w?: number; h?: number; ctl?: boolean; c?: string }) {
  const box = useRef<HTMLSpanElement>(null), v = useRef<HTMLVideoElement>(null), hand = useRef<() => void>(), [on, set] = useState(false), [run, setRun] = useState(false)
  useEffect(() => {
    const e = v.current!, card = box.current!.closest('a') ?? box.current!, calm = matchMedia('(prefers-reduced-motion: reduce)').matches || !!(navigator as { connection?: { saveData?: boolean } }).connection?.saveData
    if (calm && !ctl) return
    let mid = false, over = false, stop = calm
    const go = () => {
      if ((!mid && !over) || stop) { e.pause(); return }
      if (!e.src) { e.src = `./video/${id}.mp4`; e.addEventListener('loadedmetadata', () => { e.currentTime = Math.min(at, e.duration - .1) }, { once: true }) }
      e.play().catch(() => { /* the picture stays */ })
    }
    hand.current = () => { stop = !stop; go() }
    const io = new IntersectionObserver(([q]) => { mid = q.isIntersecting; go() }, ctl ? { threshold: .3 } : { rootMargin: '-46% 0px -46% 0px' }), a = () => { over = true; go() }, b = () => { over = false; go() }
    io.observe(card); if (!ctl) { card.addEventListener('pointerenter', a); card.addEventListener('pointerleave', b); card.addEventListener('focus', a); card.addEventListener('blur', b) }
    return () => { io.disconnect(); card.removeEventListener('pointerenter', a); card.removeEventListener('pointerleave', b); card.removeEventListener('focus', a); card.removeEventListener('blur', b); e.pause(); e.removeAttribute('src'); e.load() }
  }, [])
  return <span class={c} ref={box} data-film={id}><img src={`./img/${id}.webp`} alt="" width={w} height={h} loading={ctl ? undefined : 'lazy'} />
    <video ref={v} class={on ? 'on' : ''} muted loop playsInline preload="none" aria-hidden="true" tabIndex={-1} onSeeked={() => set(true)} onPlaying={() => setRun(true)} onPause={() => setRun(false)} />
    {ctl ? <button type="button" class="film-b noprint" aria-label={run ? tt('Harakatni to‘xtatish', 'Остановить движение') : tt('Harakatni boshlash', 'Запустить движение')} onClick={() => hand.current?.()}><Icon n={run ? 'pause' : 'play'} s={20} /></button> : null}</span>
}
