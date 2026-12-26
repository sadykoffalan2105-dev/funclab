import { byId } from '../data/thesaurus'
import { t, tt } from '../i18n'
import { GROUPS, groupOf, toolById, TOOLS, type Tool } from '../lab'
import { LabHero } from '../lab/hero'
import { href } from '../router'
import { Film } from '../ui/film'
import { Empty, Icon } from '../ui/kit'

/** the moment of the film that the picture shows, in seconds: the film goes on from there */
const AT: Record<string, number> = { mashina: 3.2, vertikal: 1, koordinata: 2, 'tort-til': .7, harakat: 3.4, idish: 2.4, osish: 2, asimptota: 1.2, konstruktor: 1.2, relyef: .7, nishon: 2, soya: 2, favvora: 2.6, naqsh: 1.8 }
const Room = ({ x, wide }: { x: Tool; wide?: boolean }) => <a class="room" href={href('lab/' + x.id)}><Film id={'lab_' + x.id} at={AT[x.id]} {...wide ? { w: 1200, h: 464 } : {}} /><span class="room-t"><b>{t(x.n)}</b><span>{t(x.d)}</span><small>{tt(`${x.gr}-sinf`, `${x.gr} класс`)}<Icon n="right" /></small></span></a>

export default function Page({ path, q }: { path: string[]; q: URLSearchParams }) {
  const x = path[0] ? toolById[path[0]] : null
  if (path[0] && !x) return <Empty title={tt('Bunday simulyator yo‘q', 'Такого симулятора нет')}><a class="btn" href={href('lab')}>{tt('Barcha simulyatorlar', 'Все симуляторы')}</a></Empty>
  if (!x) return <><LabHero />{GROUPS.map(g => <section key={g.k} class={'rooms g-' + g.k}><div class="wrap"><header><h2>{t(g.n)}</h2><p class="lead">{t(g.d)}</p></header><div class="room-g">{g.ids.map(id => <Room key={id} x={toolById[id]} wide={g.k === 'd'} />)}</div></div></section>)}
    <section class="wrap room-n"><p>{tt('Dastlabki uch guruh funksional tafakkurning uch tomoniga mos keladi: moslik, o‘zgarish, funksiya yaxlit holda.', 'Первые три группы соответствуют трём сторонам функционального мышления: соответствие, изменение, функция как целое.')} <a href={href('metodika/manbalar')}>{tt('H.-J. Vollrath, 1989', 'Х.-Й. Фольрат, 1989')}</a></p></section></>
  const i = TOOLS.indexOf(x), nx = TOOLS[(i + 1) % TOOLS.length], C = x.C, g = groupOf(x.id)
  return <><header class="thead"><div class="wrap"><a class="crumb" href={href('lab')}><Icon n="left" s={18} />{tt('Barcha simulyatorlar', 'Все симуляторы')}</a><span class={'thead-g g-' + g.k}>{t(g.n)}</span><h1>{t(x.n)}</h1><p class="lead">{t(x.d)}</p></div></header>
    <div class="wrap tool-w"><C key={x.id} par={q} q={undefined} />
      <section class="tnote mt40"><div><h3>{tt('Sinfda', 'На уроке')}</h3><p>{t(x.aim)}</p><p class="tn-q">{t(x.ask)}</p></div><div><h3>{tt('Qaysi bog‘lanishni mustahkamlaydi', 'Какую связь укрепляет')}</h3><div class="chips mt8">{x.link.map(l => <a key={l} class="chip" href={href('tezaurus/' + l)}>{t(byId[l].n)}</a>)}</div></div><a class="lnk" href={href('lab/' + nx.id)}>{t(nx.n)}<Icon n="right" /></a></section></div></>
}
