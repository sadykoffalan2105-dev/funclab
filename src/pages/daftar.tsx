import { t, tt } from '../i18n'
import { PROJECTS, projById, type Project } from '../data/projects'
import { Ornament, PRESETS } from '../lab/ornament'
import { href } from '../router'
import { FAM } from '../math/fn'
import { Own, Story } from '../ui/creative'
import { Fx } from '../ui/formula'
import { Empty, Head, Icon } from '../ui/kit'
import { Notebook, stepsOf, work } from '../ui/notebook'

const COVER: Record<string, string> = { top: '#cb2840', zaryad: '#1a3a9c', yurish: '#0c7d85', mayatnik: '#6a4bb0', ip: '#c57d00', choyproject: '#9c3f12', erkin: '#10205c' }
const Book = ({ p }: { p: Project }) => { const w = work.use().p[p.id], ok = stepsOf(w), k = ok.filter(Boolean).length; return <a class="book" style={`--c:${COVER[p.id]}`} href={href('daftar/' + p.id)}><span class="bk-c"><span class="bk-l"><b>{t(p.n)}</b><small>{tt(`${p.gr}-sinf`, `${p.gr} класс`)}</small></span><span class="bk-f"><Fx f={p.id === 'erkin' ? 'y = f(x)' : FAM[p.fam].gen} /></span></span><span class="bk-q">{t(p.q)}</span><span class="bk-s">{w ? <><span class="dots" aria-hidden="true">{ok.map((x, i) => <i key={i} class={x ? 'ok' : ''} />)}</span>{tt(`${k} / 5 bosqich`, `${k} из 5 этапов`)}</> : tt('Boshlash', 'Начать')}</span></a> }
const TASKS = () => [
  ['hikoya', tt('Grafik hikoyasi', 'История по графику'), tt('Siniq chiziqqa hikoya yozing: har bir bo‘lagida nimadir sodir bo‘lsin.', 'Напишите историю к ломаной: на каждом отрезке что-то должно произойти.')],
  ['masala', tt('O‘z masalam', 'Моя задача'), tt('Funksiya tanlang, unga hayotiy vaziyat toping va sinfdoshingiz uchun masala tuzing.', 'Выберите функцию, найдите для неё жизненную ситуацию и составьте задачу для одноклассника.')]
] as const
const Top = ({ n, sub }: { n: string; sub?: string }) => <header class="thead"><div class="wrap"><a class="crumb" href={href('daftar')}><Icon n="left" s={18} />{tt('Raqamli ish daftari', 'Цифровая рабочая тетрадь')}</a><h1>{n}</h1>{sub ? <p class="lead">{sub}</p> : null}</div></header>

export default function Page({ path }: { path: string[]; q: URLSearchParams }) {
  const id = path[0], T = TASKS(), task = T.find(x => x[0] === id)
  if (task) return <><Top n={task[1]} sub={task[2]} /><div class="wrap tool-w">{id === 'hikoya' ? <Story /> : <Own />}</div></>
  if (id && projById[id]) return <><Top n={t(projById[id].n)} /><div class="wrap nb-o"><Notebook id={id} key={id} /></div></>
  if (id) return <Empty title={tt('Bunday daftar yo‘q', 'Такой тетради нет')}><a class="btn" href={href('daftar')}>{tt('Barcha daftarlar', 'Все тетради')}</a></Empty>
  return <><Head tone="turq" title={tt('Raqamli ish daftari', 'Цифровая рабочая тетрадь')} sub={tt('O‘lchang, modelni toping, bashorat qiling va xulosa yozing. Yozuvlar shu qurilmada saqlanadi, tayyor hisobotni chop etasiz.', 'Измерьте, подберите модель, сделайте прогноз и запишите вывод. Записи хранятся на этом устройстве, готовый отчёт можно распечатать.')} />
    <div class="wrap sec-s"><h2>{tt('Loyiha ishlari', 'Проектные работы')}</h2><div class="books mt24">{PROJECTS.map(p => <Book key={p.id} p={p} />)}</div></div>
    <section class="sec tint"><div class="wrap"><h2>{tt('Ijodiy topshiriqlar', 'Творческие задания')}</h2><div class="crs mt24"><a class="crt" href={href('lab/naqsh')}><span class="crt-v o"><Ornament o={PRESETS[1].o} /></span><b>{tt('Naqsh ustaxonasi', 'Мастерская узора')}</b><span>{tt('Grafiklardan girih naqshi yarating va uning formulalarini yozing.', 'Соберите узор гирих из графиков и запишите его формулы.')}</span></a>
      <a class="crt" href={href('daftar/hikoya')}><span class="crt-v"><svg viewBox="0 0 300 170" aria-hidden="true"><path d="M24 12V150H288" class="uax" /><path d="M24 150L92 52" stroke="#1f49b6" /><path d="M92 52H158" stroke="#cb2840" /><path d="M158 52L200 116" stroke="#00949c" /><path d="M200 116H282" stroke="#c57d00" /></svg></span><b>{T[0][1]}</b><span>{T[0][2]}</span></a>
      <a class="crt" href={href('daftar/masala')}><span class="crt-v q"><i>?</i><Fx f="y = kx + b" big /></span><b>{T[1][1]}</b><span>{T[1][2]}</span></a></div></div></section></>
}
