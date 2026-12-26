import { useEffect, useRef, useState } from 'preact/hooks'
import { errById } from '../data/errors'
import { byId } from '../data/thesaurus'
import { t, tt, T_, type T } from '../i18n'
import { href } from '../router'
import { Icon } from './kit'

/** where the four parts of the film begin and where it ends, in seconds; the film is made by blender/nx_idea.py. READ: the time to read the words of a part, ms */
const CUT = [0, 78, 130, 242, 296].map(f => f / 24), READ = [4600, 5000, 5000, 6500]
const STEP: { n: T; d: T }[] = [
  { n: T_('O‘quvchining javobi', 'Ответ ученика'), d: T_('Grafik rasmdek o‘qildi: chiziq tepaga chiqsa, poyezd ham tog‘ga chiqadi.', 'График прочитан как картинка: раз линия идёт вверх, то и поезд едет в гору.') },
  { n: T_('Uzilgan ip', 'Порванная нить'), d: T_('Xato ortida bitta bog‘lanish turadi: grafik va model. Dastur aynan shu ipni topadi.', 'За ошибкой стоит одна связь: график и модель. Программа находит именно эту нить.') },
  { n: T_('Simulyator', 'Симулятор'), d: T_('O‘quvchi poyezdni o‘zi haydaydi. Yer tekis, nuqtaning balandligi esa bosib o‘tilgan yo‘l.', 'Ученик сам ведёт поезд. Земля ровная, а высота точки — это пройденный путь.') },
  { n: T_('Ip bog‘landi', 'Нить связана'), d: T_('Qoida o‘z so‘zi bilan aytildi, ikki savol uni tekshirdi. Osmonda yana bir ip yondi.', 'Правило сказано своими словами, два вопроса его проверили. В небе загорелась ещё одна нить.') }
]
/** words over the last picture of every part: left and top in % */
const LAB: [number, number, T, string?][][] = [
  [],
  [[12, 68, byId.grafik.n], [86, 67.5, byId.model.n]],
  [[27, 19, T_('yo‘l', 'путь'), 'ax'], [65, 62, T_('vaqt', 'время'), 'ax'], [27.5, 50.5, T_('yuradi', 'едет')], [47, 42, T_('turadi', 'стоит')], [59, 31, T_('yana yuradi', 'снова едет')]],
  [[29, 36, byId.grafik.n], [71, 36, byId.model.n]]
]
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** The idea of the method as a film in four parts. A part stops at its end until its words have been read, then the next one begins.
 *  mode: auto goes on by itself, once shows the part that was chosen, stop stands still. Without motion (or without the film) there are four pictures. */
export function Idea() {
  const box = useRef<HTMLDivElement>(null), film = useRef<HTMLVideoElement>(null), mark = useRef(-1)
  const [s, set] = useState({ k: 0, n: 0, mode: (still() ? 'once' : 'auto') as 'auto' | 'once' | 'stop' }), [rest, setRest] = useState(false), [flat, setFlat] = useState(still), [seen, setSeen] = useState(false), [on, setOn] = useState(false), k = s.k
  const go = (k: number, mode: 'auto' | 'once') => { setRest(false); set(q => ({ k, n: q.n + 1, mode })) }
  useEffect(() => { const o = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: .3 }); o.observe(box.current!); return () => o.disconnect() }, [])
  useEffect(() => {
    if (flat) { setRest(true); return }
    if (!seen || s.mode === 'stop') return
    const v = film.current!, end = CUT[k + 1] - .04; let raf = 0, dead = false
    if (!v.src) v.src = './video/idea.mp4'
    if (mark.current !== s.n) { mark.current = s.n; if (Math.abs(v.currentTime - CUT[k]) > .12) v.currentTime = CUT[k] + .01 }
    if (v.currentTime >= end) { setRest(true); return }
    const look = () => { if (dead) return; if (v.currentTime >= end || v.ended) { v.pause(); setRest(true) } else raf = requestAnimationFrame(look) }
    v.play().then(look).catch(() => { if (!dead) setFlat(true) })
    return () => { dead = true; cancelAnimationFrame(raf); v.pause() }
  }, [s, seen, flat])
  useEffect(() => { if (!rest || !seen || s.mode !== 'auto') return; const q = setTimeout(() => go((k + 1) % 4, 'auto'), READ[k]); return () => clearTimeout(q) }, [rest, seen, s])
  const auto = s.mode === 'auto', full = ((CUT[k + 1] - CUT[k]) * (flat ? 0 : 1000) + READ[k]) / 1000
  return <><div class="idea-v" ref={box}><img key={k} src={`./img/idea_${k + 1}.webp`} alt="" width="960" height="768" />
    {flat ? null : <video ref={film} muted playsInline preload="none" aria-hidden="true" tabIndex={-1} class={on ? 'on' : ''} onPlaying={() => setOn(true)} />}
    <div class={'idea-l' + (rest ? ' on' : '')} aria-hidden="true">{k ? null : <p class="idea-q">{t(errById.E5.voice)}</p>}{LAB[k].map(([x, y, w, c], i) => <span key={k + '-' + i} class={c} style={`left:${x}%;top:${y}%`}>{t(w)}</span>)}</div>
    {still() ? null : <button type="button" class="film-b" aria-label={auto ? tt('To‘xtatish', 'Остановить') : tt('Davom ettirish', 'Продолжить')} onClick={() => auto ? set({ ...s, mode: 'stop' }) : rest ? go((k + 1) % 4, 'auto') : set({ ...s, mode: 'auto' })}><Icon n={auto ? 'pause' : 'play'} s={20} /></button>}</div>
    <div class="idea-t"><h2>{tt('G‘oya to‘rt kadrda', 'Идея в четырёх кадрах')}</h2>
      <ol>{STEP.map((q, i) => <li key={i}><button type="button" class={i === k ? 'on' : ''} aria-current={i === k ? 'step' : undefined} onClick={() => go(i, 'once')}><i aria-hidden="true">{i + 1}</i><b>{t(q.n)}</b><span>{t(q.d)}</span>{i === k && auto && seen ? <em key={s.n} style={`--s:${full}s`} /> : null}</button></li>)}</ol>
      <div class="row"><a class="btn wh" href={href('lab/harakat')}>{tt('Poyezdni haydash', 'Повести поезд')}<Icon n="right" /></a><a class="btn line" href={href('xatolar')}>{tt('Hamma 14 xato', 'Все 14 ошибок')}</a></div></div></>
}
