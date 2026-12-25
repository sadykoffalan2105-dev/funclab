import { useEffect, useRef, useState } from 'preact/hooks'
import { cityById } from '../data/cities'
import { LEGS } from '../data/trips'
import { R, t, T_, tt } from '../i18n'
import { href } from '../router'
import { Fx } from './formula'
import { Icon } from './kit'

/** The journeys as a film: five rides taken from the real scenes, every part belongs to one city and one function. It plays only while it is on the screen. */
const PART: [string, number, number][] = [['andijon', 0, 3.33], ['buxoro', 3.33, 6.67], ['xiva', 6.67, 10], ['samarqand', 10, 15.87], ['yangitosh', 15.87, 19.36]]
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

export function Ways() {
  const box = useRef<HTMLElement>(null), vid = useRef<HTMLVideoElement>(null), bars = useRef<HTMLDivElement>(null), [src, load] = useState(''), [i, set] = useState(0), [run, play] = useState(false), stop = useRef(calm()), big = useRef(true), want = useRef(-1)
  useEffect(() => {
    big.current = innerWidth > innerHeight * .9 && innerWidth > 700; let raf = 0, on = false
    const o = new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on) load(big.current ? './video/yol.mp4' : './video/yol_m.mp4'); const v = vid.current!; if (!on) v.pause(); else if (!stop.current) v.play().catch(() => { /* the visitor will press the button */ }) }, { threshold: .2, rootMargin: '0px' }); o.observe(box.current!)
    const f = () => { raf = requestAnimationFrame(f); const v = vid.current; if (!on || !v || !v.duration || want.current >= 0) return; const s = v.currentTime, k = Math.max(0, PART.findIndex(p => s < p[2])); set(k); bars.current?.querySelectorAll<HTMLElement>('button > i').forEach((b, j) => b.style.setProperty('--k', String(j < k ? 1 : j > k ? 0 : Math.min(1, (s - PART[k][1]) / (PART[k][2] - PART[k][1]))))) }
    f(); return () => { o.disconnect(); cancelAnimationFrame(raf) }
  }, [])
  useEffect(() => { if (src && !stop.current) vid.current?.play().catch(() => { /* waits for the button */ }) }, [src])
  const flip = () => { const v = vid.current!; if (v.paused) { stop.current = false; if (!src) load(big.current ? './video/yol.mp4' : './video/yol_m.mp4'); v.play().catch(() => { /* no film: the picture stays */ }) } else { stop.current = true; v.pause() } }
  const to = (k: number) => { const v = vid.current!; if (v.readyState) v.currentTime = PART[k][1] + .02; else want.current = k; stop.current = false; set(k); if (!src) load(big.current ? './video/yol.mp4' : './video/yol_m.mp4'); v.play().catch(() => { /* the picture stays */ }) }
  const leg = LEGS.find(l => l.to === PART[i][0])!
  return <section class="ways on-blue" ref={box}><video ref={vid} class="ways-v" src={src || undefined} poster={innerWidth > 700 ? './img/film.webp' : './img/film_m.webp'} muted loop playsInline preload="auto" aria-hidden="true" tabIndex={-1} onLoadedMetadata={() => { if (want.current >= 0) { vid.current!.currentTime = PART[want.current][1] + .02; want.current = -1 } }} onPlay={() => play(true)} onPause={() => play(false)} />
    <button type="button" class="ways-p" onClick={flip}><Icon n={run ? 'pause' : 'play'} s={20} /><span>{run ? tt('Pauza', 'Пауза') : tt('Ko‘rish', 'Смотреть')}</span></button>
    <div class="wrap ways-t"><h2>{tt('Yo‘l — bu x o‘qi', 'Дорога — это ось x')}</h2><p class="lead"><R x={T_('Iks shahardan shaharga boradi, Igrek uning ustida $f(x)$ balandlikda uchadi va ortida grafik qoldiradi. Oldinda uchta halqa bor: u qaysi biridan o‘tadi?', 'Икс едет из города в город, Игрек летит над ним на высоте $f(x)$ и оставляет за собой график. Впереди три кольца: через какое он пролетит?')} /></p>
      <a class="btn saf big" href={href('sayohat/' + leg.to)}>{tt('Safarga chiqish', 'Отправиться в поездку')}<Icon n="right" /></a></div>
    <div class="wrap ways-n" ref={bars} role="group" aria-label={tt('Safarlar', 'Поездки')}>{PART.map(([id], k) => { const l = LEGS.find(x => x.to === id)!; return <button type="button" key={id} class={k === i ? 'on' : ''} aria-current={k === i ? 'true' : undefined} onClick={() => to(k)}><i /><b>{t(cityById[l.to].n)}</b><Fx f={l.fx} /></button> })}</div></section>
}
