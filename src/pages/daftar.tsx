import { t, tt, T_, type T } from '../i18n'
import { PROJECTS, projById, type Project } from '../data/projects'
import { href } from '../router'
import { FAM } from '../math/fn'
import { Own, Story } from '../ui/creative'
import { Fx } from '../ui/formula'
import { Film } from '../ui/film'
import { Empty, Icon } from '../ui/kit'
import { Notebook, stepsOf, work } from '../ui/notebook'
import { Band, SHOT } from '../ui/story'

const COVER: Record<string, string> = { top: '#e4304f', zaryad: '#2353f0', yurish: '#007f8a', mayatnik: '#6a4bb0', ip: '#cc8300', choyproject: '#9c3f12', erkin: '#0f1b46' }
const Book = ({ p }: { p: Project }) => { const w = work.use().p[p.id], ok = stepsOf(w), k = ok.filter(Boolean).length; return <a class="book" style={`--c:${COVER[p.id]}`} href={href('daftar/' + p.id)}><span class="bk-c"><span class="bk-l"><b>{t(p.n)}</b><small>{tt(`${p.gr}-sinf`, `${p.gr} класс`)}</small></span><span class="bk-f"><Fx f={p.id === 'erkin' ? 'y = f(x)' : FAM[p.fam].gen} /></span></span><span class="bk-q">{t(p.q)}</span><span class="bk-s">{w ? <><span class="dots" aria-hidden="true">{ok.map((x, i) => <i key={i} class={x ? 'ok' : ''} />)}</span>{tt(`${k} / 5 bosqich`, `${k} из 5 этапов`)}</> : tt('Boshlash', 'Начать')}</span></a> }
const TASKS = () => [
  ['hikoya', tt('Grafik hikoyasi', 'История по графику'), tt('Siniq chiziqqa hikoya yozing: har bir bo‘lagida nimadir sodir bo‘lsin.', 'Напишите историю к ломаной: на каждом отрезке что-то должно произойти.')],
  ['masala', tt('O‘z masalam', 'Моя задача'), tt('Funksiya tanlang, unga hayotiy vaziyat toping va sinfdoshingiz uchun masala tuzing.', 'Выберите функцию, найдите для неё жизненную ситуацию и составьте задачу для одноклассника.')]
] as const
/** creative tasks: the film shows what may come out */
const CREATE: { c: string; go: string; film: string; at: number; n: T; d: T }[] = [
  { c: 'g-d', go: 'lab/naqsh', film: 'lab_naqsh', at: 1.8, n: T_('Bino ekrani', 'Узор на фасаде'), d: T_('Grafiklardan naqsh tuzing, uni binoda yoqing va formulalarini yozing.', 'Соберите узор из графиков, зажгите его на здании и запишите формулы.') },
  { c: 'ar-hayot', go: 'daftar/hikoya', film: 'task_velosiped', at: SHOT.velosiped, n: T_('Grafik hikoyasi', 'История по графику'), d: T_('Siniq chiziqqa hikoya yozing: har bir bo‘lagida nimadir sodir bo‘lsin.', 'Напишите историю к ломаной: на каждом отрезке что-то должно произойти.') },
  { c: 'ar-iqtisod', go: 'daftar/masala', film: 'task_taksi', at: SHOT.taksi, n: T_('O‘z masalam', 'Моя задача'), d: T_('Funksiya tanlang, hayotiy vaziyat toping va sinfdoshingizga masala tuzing.', 'Выберите функцию, найдите жизненную ситуацию и составьте задачу для одноклассника.') }
]
const Top = ({ n, sub }: { n: string; sub?: string }) => <header class="thead"><div class="wrap"><a class="crumb" href={href('daftar')}><Icon n="left" s={18} />{tt('Raqamli ish daftari', 'Цифровая рабочая тетрадь')}</a><h1>{n}</h1>{sub ? <p class="lead">{sub}</p> : null}</div></header>

export default function Page({ path }: { path: string[]; q: URLSearchParams }) {
  const id = path[0], T = TASKS(), task = T.find(x => x[0] === id)
  if (task) return <><Top n={task[1]} sub={task[2]} /><div class="wrap tool-w">{id === 'hikoya' ? <Story /> : <Own />}</div></>
  if (id && projById[id]) return <><Top n={t(projById[id].n)} /><div class="wrap nb-o"><Notebook id={id} key={id} /></div></>
  if (id) return <Empty title={tt('Bunday daftar yo‘q', 'Такой тетради нет')}><a class="btn" href={href('daftar')}>{tt('Barcha daftarlar', 'Все тетради')}</a></Empty>
  return <><Band id="task_harorat" at={SHOT.harorat} c="ar-ekologiya" title={tt('Raqamli ish daftari', 'Цифровая рабочая тетрадь')} sub={tt('O‘lchang, modelni toping, bashorat qiling va xulosa yozing. Yozuvlar shu qurilmada saqlanadi, tayyor hisobotni chop etasiz.', 'Измерьте, подберите модель, сделайте прогноз и запишите вывод. Записи хранятся на этом устройстве, готовый отчёт можно распечатать.')} />
    <div class="wrap sec-s"><h2>{tt('Loyiha ishlari', 'Проектные работы')}</h2><div class="books mt24">{PROJECTS.map(p => <Book key={p.id} p={p} />)}</div></div>
    <section class="sec tint"><div class="wrap"><h2>{tt('Ijodiy topshiriqlar', 'Творческие задания')}</h2><div class="room-g three">{CREATE.map(x => <a key={x.go} class={'room ' + x.c} href={href(x.go)}><Film id={x.film} at={x.at} c="room-p pic" /><span class="room-t"><b>{t(x.n)}</b><span>{t(x.d)}</span><small>{tt('Boshlash', 'Начать')}<Icon n="right" /></small></span></a>)}</div></div></section></>
}
