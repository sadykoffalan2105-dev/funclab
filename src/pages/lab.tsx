import type { JSX } from 'preact'
import { t, tt } from '../i18n'
import { href } from '../router'
import { toolById, TOOLS } from '../lab/index'
import { Ornament, PRESETS } from '../lab/ornament'
import { byId } from '../data/thesaurus'
import { Empty, Head, Icon } from '../ui/kit'

const G = (d: string, c = '#cb2840', w = 5) => <path d={d} fill="none" stroke={c} stroke-width={w} stroke-linecap="round" stroke-linejoin="round" />
const Ax = () => <path d="M10 118H230M120 8V144" stroke="#8fa0cc" stroke-width="2" />
const par = (x0: number, y0: number, a: number, w = 60) => `M${x0 - w} ${y0 - a * w * w / 100}Q${x0} ${y0 + a * w * w / 100} ${x0 + w} ${y0 - a * w * w / 100}`
/** covers of the simulators: small drawings of what one does there */
const COVER: Record<string, JSX.Element> = {
  konstruktor: <><Ax />{G(par(120, 118, 3.4, 52), '#9fb0da', 3.5)}{G(par(156, 92, 3.4, 48))}<path d="M120 118l36 -26" stroke="#c57d00" stroke-width="3" stroke-dasharray="5 5" /><circle cx="156" cy="92" r="8" fill="#c57d00" /></>,
  'tort-til': <><g fill="#fff"><rect x="14" y="14" width="98" height="54" rx="12" /><rect x="128" y="14" width="98" height="54" rx="12" /><rect x="14" y="84" width="98" height="54" rx="12" /><rect x="128" y="84" width="98" height="54" rx="12" /></g><path d="M28 34h68M28 48h44" stroke="#10205c" stroke-width="5" stroke-linecap="round" /><path d="M142 41h70M165 24v34M189 24v34" stroke="#0c7d85" stroke-width="4" stroke-linecap="round" /><text x="63" y="119" text-anchor="middle" font-family="STIX Two Text" font-style="italic" font-size="26" fill="#10205c">y = 2x</text>{G('M144 128L206 94')}</>,
  nishon: <><Ax /><path d="M34 140L206 14" stroke="#cb2840" stroke-width="5" stroke-dasharray="11 10" stroke-linecap="round" />{G('M20 96L222 58', '#1f49b6')}<circle cx="156" cy="50" r="13" fill="none" stroke="#c57d00" stroke-width="4" /><circle cx="156" cy="50" r="4" fill="#c57d00" /></>,
  mashina: <image href="./img/machine.webp" x="7" y="-44" width="236" height="203.5" />,
  vertikal: <><Ax />{G('M176 22C40 34 40 62 120 76S196 118 70 132', '#1f49b6')}<path d="M96 8V146" stroke="#cb2840" stroke-width="4" /><circle cx="96" cy="37" r="7" fill="#cb2840" /><circle cx="96" cy="70" r="7" fill="#cb2840" /><circle cx="96" cy="130" r="7" fill="#cb2840" /></>,
  harakat: <><rect x="0" y="108" width="240" height="42" fill="#f3d191" /><path d="M20 90H224M20 90V8" stroke="#8fa0cc" stroke-width="2" />{G('M20 82L86 28H142L206 76', '#1f49b6')}<path d="M142 28V108" stroke="#c57d00" stroke-width="3" stroke-dasharray="5 6" /><image href="./img/iks_walk.webp" x="112" y="78" width="62" height="62" /></>,
  idish: <><path d="M96 18V54C96 66 62 78 62 104V128Q62 138 72 138H168Q178 138 178 128V104C178 78 144 66 144 54V18" fill="#fff" stroke="#10205c" stroke-width="4.500" stroke-linejoin="round" /><path d="M66 96C64 100 64 104 64 106V127Q64 136 73 136H167Q176 136 176 127V106C176 104 176 100 174 96Z" fill="#12a0a6" /><path d="M182 120h14M182 108h14M182 96h14M150 60h14M150 36h14" stroke="#cb2840" stroke-width="3" stroke-linecap="round" /></>,
  koordinata: <><rect width="240" height="150" fill="#0436a7" /><path d="M0 75H240M120 0V150" stroke="#ffffff40" stroke-width="2" />{G('M208 48L170 112L120 60L66 98L28 28', '#ffffff70', 3)}{[[208, 48], [170, 112], [120, 60], [66, 98], [28, 28]].map(([x, y]) => <path key={x} transform={`translate(${x} ${y})`} d="M0-12L3.300-3.300 12 0 3.300 3.300 0 12-3.300 3.300-12 0-3.300-3.300Z" fill="#f2ac2a" />)}</>,
  osish: <><rect x="28" y="88" width="42" height="42" rx="5" fill="#1a3a9c" />{[[104, 88], [148, 88], [104, 44], [148, 44]].map(([x, y], i) => <rect key={i} x={x} y={y} width="41" height="41" rx="5" fill={i ? '#f2ac2a' : '#1a3a9c'} />)}<path d="M78 72c4-14 10-20 20-24m-9-2 9 2-4 8" fill="none" stroke="#10205c" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round" /></>,
  asimptota: <><Ax />{G('M127 10C130 92 146 108 230 112', '#1f49b6')}{G('M113 144C112 126 104 122 60 120H10', '#1f49b6')}<circle cx="133" cy="62" r="27" fill="#ffffffb0" stroke="#10205c" stroke-width="5" /><path d="M152 82l24 24" stroke="#10205c" stroke-width="9" stroke-linecap="round" /><path d="M121 62h11" stroke="#f2ac2a" stroke-width="5" /></>,
  soya: <><g stroke="#f2ac2a" stroke-width="2.500" opacity=".75">{[56, 74, 92, 110, 128, 146, 164, 182].map((x, i) => <path key={x} d={`M${x} 6V${[104, 62, 42, 38, 44, 58, 78, 100][i]}`} />)}</g><path d="M18 126H226" stroke="#8fa0cc" stroke-width="2" />{G('M54 108C70 14 130 24 184 104', '#1f49b6')}<path d="M54 126H184" stroke="#0c7d85" stroke-width="9" stroke-linecap="round" /></>,
  dutor: <><path d="M22 46Q52 4 82 46T142 46T202 46" fill="none" stroke="#f2ac2a" stroke-width="5" stroke-linecap="round" /><circle cx="202" cy="46" r="8" fill="#f2ac2a" /><image href="./img/dutar.webp" x="-2" y="56" width="262" height="87" /></>,
  naqsh: <g transform="translate(120 76) scale(.78)"><Ornament o={PRESETS[2].o} /></g>
}
const Cover = ({ id }: { id: string }) => id === 'naqsh' ? <span class="cov-o"><Ornament o={PRESETS[0].o} /></span> : <svg viewBox="0 0 240 150" aria-hidden="true" preserveAspectRatio={id === 'koordinata' ? 'xMidYMid slice' : 'xMidYMid meet'}>{COVER[id]}</svg>

export default function Page({ path, q }: { path: string[]; q: URLSearchParams }) {
  const x = path[0] ? toolById[path[0]] : null
  if (path[0] && !x) return <Empty title={tt('Bunday simulyator yo‘q', 'Такого симулятора нет')}><a class="btn" href={href('lab')}>{tt('Barcha simulyatorlar', 'Все симуляторы')}</a></Empty>
  if (!x) return <><Head tone="blue" title={tt('Dinamik vizualizator', 'Динамический визуализатор')} sub={tt('O‘n uchta simulyator. Har birida biror narsani suring va grafik, formula, jadval qanday javob berishini kuzating.', 'Тринадцать симуляторов. В каждом можно что-то сдвинуть и увидеть, как отвечают график, формула и таблица.')} />
    <div class="wrap sec"><div class="tools">{TOOLS.map(v => <a key={v.id} class={'tcard t-' + v.id} href={href('lab/' + v.id)}><span class="tcov"><Cover id={v.id} /></span><span class="tcard-t"><b>{t(v.n)}</b><span>{t(v.d)}</span><small>{tt(`${v.gr}-sinf`, `${v.gr} класс`)}</small></span></a>)}</div></div></>
  const i = TOOLS.indexOf(x), nx = TOOLS[(i + 1) % TOOLS.length], C = x.C
  return <><header class="thead"><div class="wrap"><a class="crumb" href={href('lab')}><Icon n="left" s={18} />{tt('Barcha simulyatorlar', 'Все симуляторы')}</a><h1>{t(x.n)}</h1><p class="lead">{t(x.d)}</p></div></header>
    <div class="wrap tool-w"><C key={x.id} par={q} q={undefined} />
      <section class="tnote mt40"><div><h3>{tt('Sinfda', 'На уроке')}</h3><p>{t(x.aim)}</p><p class="tn-q">{t(x.ask)}</p></div><div><h3>{tt('Qaysi bog‘lanishni mustahkamlaydi', 'Какую связь укрепляет')}</h3><div class="chips mt8">{x.link.map(l => <a key={l} class="chip" href={href('tezaurus/' + l)}>{t(byId[l].n)}</a>)}</div></div><a class="lnk" href={href('lab/' + nx.id)}>{t(nx.n)}<Icon n="right" /></a></section></div></>
}
