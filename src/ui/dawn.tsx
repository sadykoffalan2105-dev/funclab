import { useEffect, useRef, useState } from 'preact/hooks'
import { STEPS } from '../data/cities'
import { AREAS } from '../data/story'
import { R, t, T_, tt } from '../i18n'
import { href } from '../router'
import { me } from '../state'
import { cityState } from './built'
import { Icon } from './kit'

/** The first screen: two lines in the steppe, and a city of nine functions grows on them. The film is recorded from the scene of the page «My city»; part i begins at the second i · STEP. */
const STEP = .165, LEN = 14
/** a slow line or the wish to save data: the film starts only by the button */
const thin = () => { const c = (navigator as { connection?: { saveData?: boolean; effectiveType?: string } }).connection; return !!c && (!!c.saveData || /2g|3g/.test(c.effectiveType ?? '')) }
export function Dawn() {
  const box = useRef<HTMLElement>(null), vid = useRef<HTMLVideoElement>(null), [src, load] = useState(''), [run, play] = useState(false), stop = useRef(false), bars = useRef<HTMLOListElement>(null), wide = useRef(innerWidth > 700)
  const st = me.use(), { all, next, built } = cityState(st), k = Math.floor(next / 5)
  useEffect(() => {
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || thin(); stop.current = calm; let raf = 0, on = false
    const file = () => load(wide.current ? './video/shahar.mp4' : './video/shahar_m.mp4'), go = () => { const v = vid.current; if (!v) return; if (on && !stop.current) v.play().catch(() => { /* the picture stays */ }); else v.pause() }
    const o = new IntersectionObserver(([e]) => { on = e.isIntersecting; go() }, { threshold: .15 }); o.observe(box.current!); const late = calm ? 0 : window.setTimeout(file, document.readyState === 'complete' ? 60 : 500)
    const tick = () => { const v = vid.current, l = bars.current; if (v && l && !v.paused) { const s = v.currentTime % LEN; for (let i = 0; i < 9; i++) (l.children[i] as HTMLElement).style.setProperty('--k', String(Math.max(0, Math.min(1, (s - i * 5 * STEP) / (5 * STEP + 1.4))))) } raf = requestAnimationFrame(tick) }; raf = requestAnimationFrame(tick)
    return () => { o.disconnect(); clearTimeout(late); cancelAnimationFrame(raf) }
  }, [])
  useEffect(() => { if (src && !stop.current) vid.current?.play().catch(() => { /* the picture stays */ }) }, [src])
  const flip = () => { const v = vid.current!; if (v.paused) { stop.current = false; if (!src) load(wide.current ? './video/shahar.mp4' : './video/shahar_m.mp4'); else v.play().catch(() => { /* no film */ }) } else { stop.current = true; v.pause() } }
  return <section class="dawn on-blue" ref={box}><video ref={vid} class="dawn-v" src={src || undefined} poster={wide.current ? './img/shahar.webp' : './img/shahar_m.webp'} muted loop playsInline preload="auto" aria-hidden="true" tabIndex={-1} onPlay={() => play(true)} onPause={() => play(false)} />
    <button type="button" class="dawn-p ibtn" aria-label={run ? tt('Harakatni to‘xtatish', 'Остановить движение') : tt('Harakatni boshlash', 'Запустить движение')} onClick={flip}><Icon n={run ? 'pause' : 'play'} s={20} /></button>
    <div class="wrap dawn-t"><h1>{tt('Funksiyalardan shahar quring', 'Постройте город из функций')}</h1>
      <p class="lead"><R x={T_('Cho‘lda faqat ikkita to‘g‘ri chiziq bor: $x$ o‘qi va $y$ o‘qi. To‘qqizta zamonaviy shahar bittadan sirini ochadi, har bir sir shahringizda nimanidir ishga tushiradi: liftni, tramvayni, favvorani.', 'В степи есть только две прямые: ось $x$ и ось $y$. Девять современных городов открывают по одному секрету, и каждый секрет что-то запускает в вашем городе: лифт, трамвай, фонтан.')} /></p>
      <div class="row">{all === 45 ? <a class="btn saf big" href={href('shahrim')}>{tt('Shahrimga', 'В мой город')}<Icon n="right" /></a> : <a class="btn saf big" href={href(all ? `shahar/${AREAS[k].id}/${STEPS[next % 5]}` : 'yol')}>{all ? tt('Qurishni davom ettirish', 'Строить дальше') : tt('Qurishni boshlash', 'Начать строить')}<Icon n="right" /></a>}<a class="btn line big" href={href('ustoz')}>{tt('Ustoz uchun', 'Учителю')}</a></div>
      {all ? <p class="dawn-s">{tt(`Qurildi: ${all} / 45 qism`, `Построено ${all} из 45 частей`)}{all < 45 ? <>. {tt('Keyingisi: ', 'Следующая: ')}<b>{t(AREAS[k].parts[next % 5])}</b></> : null}</p> : null}</div>
    <ol class="wrap dawn-n" ref={bars}>{AREAS.map((a, i) => <li key={a.id}><a href={href('shahrim?d=' + i)}><i aria-hidden="true" /><b>{t(a.n)}</b><span>{built.slice(i * 5, i * 5 + 5).every(Boolean) ? tt('ishlayapti', 'работает') : a.s}</span></a></li>)}</ol></section>
}
