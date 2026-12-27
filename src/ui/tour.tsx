import { useEffect } from 'preact/hooks'
import { t, tt, T_, type T } from '../i18n'
import { settled } from '../moves'
import { go, href } from '../router'
import { createStore } from '../store'
import { Icon } from './kit'

/** The platform in twelve stops, for a lesson, a seminar or the defence. A stop may switch the demo class on, scroll to its main thing, move the sliders of a live model and open the gate of a city. */
interface Stop { p: string; wide?: string; n: T; d: T; demo?: boolean; to?: string; act?: [slider: number, values: number[]][]; gate?: boolean; /** the right answer of a journey, chosen after a pause */ ride?: number }
export const STOPS: Stop[] = [
  { p: '', n: T_('Syujet', 'Сюжет'), d: T_('Cho‘lda ikkita to‘g‘ri chiziq bor: koordinata o‘qlari. O‘quvchi ularda to‘qqizta funksiyadan shahar quradi, yo‘lning har bir qadami bitta qism qo‘shadi.', 'В степи есть две прямые: оси координат. Ученик строит на них город из девяти функций, и каждый шаг маршрута добавляет одну часть.') },
  { p: 'yol', n: T_('Yo‘l', 'Маршрут'), d: T_('7–9-sinflarda o‘tiladigan funksiyalar to‘qqiz shaharga joylashgan. Har bir shaharda besh qadam bor: kashfdan tekshiruvgacha.', 'Функции 7–9 классов разложены на девять городов. В каждом пять шагов: от открытия до проверки.') },
  { p: 'sayohat/samarqand', ride: 1, n: T_('Shaharlar orasida', 'Между городами'), d: T_('Yo‘l abssissa o‘qi, Igrekning balandligi esa funksiya qiymati. Ko‘prik arkasi parabola chizadi, savol esa oldindan taxmin qilishni so‘raydi.', 'Дорога\u00a0— ось абсцисс, высота Игрека\u00a0— значение функции. Арка моста рисует параболу, а вопрос просит предсказать её точку.') },
  { p: 'shahar/samarqand/hikoya', n: T_('Jonli model', 'Живая модель'), d: T_('Bitta slayder favvorani, formulani va grafikni birga o‘zgartiradi. O‘quvchi har bir koeffitsiyent nimani bildirishini ko‘radi.', 'Один ползунок меняет фонтан, формулу и график сразу. Ученик видит, что означает каждый коэффициент.'), to: '.live.on', act: [[2, [-2, 2, -1]], [0, [2, 5, 4]]] },
  { p: 'tezaurus?t=osmon', wide: '&s=parabola', to: '.osm.on', n: T_('Tezaurus', 'Тезаурус'), d: T_('Yulduzlar — tushunchalar, iplar — ular orasidagi bog‘lanishlar. Testlardan keyin o‘quvchi shu yerda o‘z osmonini ko‘radi.', 'Звёзды\u00a0— понятия, нити\u00a0— связи между ними. После тестов ученик видит здесь своё собственное небо.') },
  { p: 'xato/E9', n: T_('Xato — uzilgan ip', 'Ошибка\u00a0— порванная нить'), d: T_('Har bir noto‘g‘ri javob bitta bog‘lanishga olib boradi. Uni to‘rt qadamda tiklaymiz: ziddiyat, simulyator, qoida, qayta tekshiruv.', 'Каждый неверный ответ ведёт к одной связи. Её восстанавливают в четыре шага: противоречие, симулятор, правило, повторная проверка.') },
  { p: 'lab/harakat', n: T_('Laboratoriya', 'Лаборатория'), d: T_('O‘n to‘rtta simulyator. Bu yerda o‘quvchi poyezdni o‘zi haydaydi, grafik uning harakatidan chiziladi.', 'Четырнадцать симуляторов. Здесь ученик сам ведёт поезд, и график строится по его движению.') },
  { p: 'shahar/samarqand/darvoza', to: '.gt-v', gate: true, n: T_('To‘rt chiroq, to‘rt mezon', 'Четыре лампы, четыре критерия'), d: T_('Har bir shahar yo‘li darvozada tugaydi. To‘g‘ri javob chiroqni va grafikning bir bo‘lagini yoqadi, uchta chiroq keyingi shaharni ochadi.', 'Путь по городу заканчивается у ворот. Верный ответ зажигает лампу и часть графика, три лампы открывают следующий город.') },
  { p: 'diagnostika', n: T_('Diagnostika', 'Диагностика'), d: T_('Test to‘rt mezonni baholaydi va o‘n to‘rtta tipik xatoni izlaydi. Nazorat variantlari uchta: A, B va C.', 'Тест оценивает четыре критерия и ищет четырнадцать типичных ошибок. Контрольных вариантов три: A, B и C.') },
  { p: 'ustoz/tahlil/DEMO-1/0', demo: true, to: '.emx', n: T_('Sinf bir qarashda', 'Весь класс на одной карте'), d: T_('Qator — xato, ustun — o‘quvchi. Keyingi dars guruhlarini dastur o‘zi tuzadi. Bu sinf namoyish uchun o‘ylab topilgan.', 'Строка\u00a0— ошибка, столбец\u00a0— ученик. Группы на следующий урок программа составляет сама. Этот класс придуман для показа.') },
  { p: 'ustoz/tajriba', demo: true, n: T_('Tajriba', 'Эксперимент'), d: T_('Styudent mezoni, Pirson χ² mezoni, xulosa matni va Excel jadvallari. Sonlar namoyish uchun: dissertatsiyaga faqat o‘z ma’lumotlaringiz kiradi.', 'Критерий Стьюдента, χ² Пирсона, текст вывода и таблицы Excel. Числа здесь для показа: в диссертацию идут только собственные данные.') },
  { p: 'metodika/yangilik', n: T_('Yangilik', 'Новизна'), d: T_('Metodikaning to‘qqiz g‘oyasi va uning grafik chizuvchi hamda oddiy testdan farqi.', 'Девять идей методики и её отличие от построителя графиков и обычного теста.') }
]
export const tour = createStore<{ i: number }>({ i: -1 })
/** what the gate shows during the tour; the pupil's own lamps stay as they are */
export const play = createStore<{ marks: (boolean | null)[] | null; open: boolean }>({ marks: null, open: false })
let was: boolean | null = null, run = 0
/** the demo class is on only at the stops that need it; afterwards everything is as it was */
async function demo(on: boolean) { if (!on && was === null) return; const { demoOn } = await import('../data/teach'); if (on) { was ??= demoOn.get().on; demoOn.set({ on: true }) } else { demoOn.set({ on: was! }); was = null } }
const wait = (ms: number) => new Promise(r => setTimeout(r, ms)), calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
async function find(sel: string, id: number) { for (let k = 0; k < 160 && id === run; k++) { const e = document.querySelector<HTMLElement>(sel); if (e) return e; await wait(150) } return null }
/** moves a slider as a hand would do it; a real hand takes over at once */
function glide(e: HTMLInputElement, to: number, id: number) {
  const a = +e.value, t0 = performance.now(), D = 900 + Math.abs(to - a) / (+e.max - +e.min) * 1300, put = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!; let own = true; e.addEventListener('pointerdown', () => { own = false }, { once: true })
  return new Promise<boolean>(ok => { const f = () => { if (!own || id !== run || !e.isConnected) return ok(false); const k = Math.min(1, (performance.now() - t0) / D); put.call(e, String(a + (to - a) * (.5 - Math.cos(Math.PI * k) / 2))); e.dispatchEvent(new Event('input', { bubbles: true })); if (k < 1) requestAnimationFrame(f); else ok(true) }; requestAnimationFrame(f) })
}
export async function stop(i: number) {
  const id = ++run, s = STOPS[i]; if (play.get().marks) play.set({ marks: null, open: false }); if (!s) { tour.set({ i: -1 }); await demo(false); return }
  tour.set({ i }); await demo(!!s.demo); if (id !== run) return; const p = s.p + (s.wide && innerWidth > 900 ? s.wide : ''); if (location.hash === href(p)) scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' }); else go(p); await wait(350); await settled()
  if (s.to) { const e = await find(s.to, id); if (!e || id !== run) return; await wait(200); const r = e.getBoundingClientRect(), y = scrollY + r.top - Math.max(84, (innerHeight - 150 - r.height) / 2); scrollTo({ top: y, behavior: calm() ? 'auto' : 'smooth' }); await wait(900) }
  if (s.ride !== undefined) { const e = await find('.tv.k-ask .tv-o button', id); if (!e || id !== run) return; await wait(4200); if (id === run) document.querySelectorAll<HTMLElement>('.tv.k-ask .tv-o button')[s.ride]?.click() }
  if (s.gate) { const m: (boolean | null)[] = [null, null, null, null]; play.set({ marks: [...m] }); for (let k = 0; k < 40 && id === run && !document.querySelector('.gt-v.on'); k++) await wait(150); await wait(700); for (let k = 0; k < 4 && id === run; k++) { m[k] = true; play.set({ marks: [...m] }); await wait(k < 3 ? 1900 : 2500) } if (id === run) play.set({ open: true }) }
  if (s.act && !calm()) for (const [n, V] of s.act) for (const v of V) { const e = document.querySelectorAll<HTMLInputElement>('.disc-s input')[n]; if (!e || !await glide(e, v, id)) return }
}
export function Tour() {
  const { i } = tour.use(), s = STOPS[i], n = STOPS.length
  useEffect(() => {
    if (!s) return; document.documentElement.classList.add('touring')
    const k = (e: KeyboardEvent) => { const f = document.activeElement, busy = !!f?.closest('input, textarea, select, [role=tablist], video'), fw = e.key === 'PageDown' || (e.key === 'ArrowRight' && !busy), bw = e.key === 'PageUp' || (e.key === 'ArrowLeft' && !busy); if (e.altKey || e.ctrlKey || e.metaKey || !(fw || bw)) return; e.preventDefault(); if (fw && i < n - 1) stop(i + 1); if (bw && i > 0) stop(i - 1) }
    addEventListener('keydown', k); return () => { removeEventListener('keydown', k); document.documentElement.classList.remove('touring') }
  }, [i])
  if (!s) return null
  return <aside class="tour noprint" aria-label={tt('Platforma bilan tanishuv', 'Показ платформы')}><i class="tour-l" style={`--k:${(i + 1) / n}`} /><img src="./img/iks_hello.webp" alt="" width="84" height="84" />
    <div class="tour-t" aria-live="polite" key={i}><b>{t(s.n)}</b><p>{t(s.d)}</p></div>
    <div class="tour-b"><span>{i + 1} / {n}</span><button type="button" class="ibtn line" disabled={!i} aria-label={tt('Oldingisi', 'Назад')} onClick={() => stop(i - 1)}><Icon n="left" /></button><button type="button" class="btn sm saf" onClick={() => stop(i + 1 < n ? i + 1 : -1)}>{i + 1 < n ? <>{tt('Keyingisi', 'Дальше')}<Icon n="right" s={18} /></> : tt('Tugatish', 'Закончить')}</button></div>
    <button type="button" class="ibtn tour-x" aria-label={tt('Ko‘rsatuvni yopish', 'Закрыть показ')} title={tt('Yopish', 'Закрыть')} onClick={() => stop(-1)}><Icon n="x" /></button></aside>
}
