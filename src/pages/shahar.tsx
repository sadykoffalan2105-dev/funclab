import { useEffect, useMemo, useRef, useState } from 'preact/hooks'
import { R, t, tt, T_, type T } from '../i18n'
import { ARAL, CITIES, cityById, STEPS, STEP_N, type City, type StepId } from '../data/cities'
import { errById, type ErrId } from '../data/errors'
import { GATE, type CityId } from '../data/items'
import { unitById } from '../data/pisa'
import { byId } from '../data/thesaurus'
import { nf } from '../math/fn'
import { go, href, route, swap } from '../router'
import { doneCount, doneStep, isDone, me } from '../state'
import Mashina from '../lab/mashina'
import Aral from '../lab/aral'
import { CARPETS } from '../lab/carpets'
import { Target } from '../lab/target'
import { ConceptCard } from '../ui/concept'
import { ConceptQuiz } from '../ui/cquiz'
import { Fx } from '../ui/formula'
import { Empty, Icon, Say, Slider } from '../ui/kit'
import { LiveScene } from '../ui/live'
import { Plate } from '../ui/plate'
import { COL, Plot } from '../ui/plot'
import { Drill } from '../ui/quiz'
import { Thread } from '../ui/thread'
import { UnitView } from '../ui/unit'

/** after the targets: the whole family of the city as one carpet */
function Rug({ fam }: { fam: string }) {
  const c = CARPETS.find(x => x.id === (fam === 'quadv' ? 'quad' : fam)); if (!c) return null
  return <a class="rug-l" href={href('lab/gilam?g=' + c.id)}><img src="./img/sim_gilam.webp" alt="" width="667" height="600" loading="lazy" /><span class="rug-t"><b>{tt('Funksiyalar gilami', 'Ковёр функций')}</b><span><R x={T_(`Barcha $${c.gen}$ grafiklari birga: bitta ip — bitta funksiya.`, `Все графики $${c.gen}$ сразу: одна нить — одна функция.`)} /></span></span><Icon n="right" /></a>
}
const nextStep = (s: StepId) => STEPS[STEPS.indexOf(s) + 1] as StepId | undefined
const DO: Record<StepId, T> = {
  hikoya: T_('Modelni jonlantiring va qoidani toping', 'Оживите модель и найдите закон'), tezaurus: T_('Tushunchalar zanjirini ko‘rib chiqing va to‘rtta savolga javob bering.', 'Пройдите цепочку понятий и ответьте на четыре вопроса.'),
  lab: T_('Grafikni o‘zingiz boshqaring.', 'Поуправляйте графиком сами.'), masala: T_('Hayotiy vaziyatni matematika tilida yeching.', 'Решите жизненную ситуацию языком математики.'), darvoza: T_('To‘rtta savol: tushuncha, grafik, model, tahlil. Uchtasi to‘g‘ri bo‘lsa, darvoza ochiladi.', 'Четыре вопроса: понятие, график, модель, анализ. Три верных ответа откроют ворота.')
}

/* ---------- 1. discovery: the model, the graph and the sentence move together ---------- */
function Kashf({ c }: { c: City }) {
  const L = c.live, st = me.use(), [v, set] = useState<Record<string, number>>(() => Object.fromEntries(L.ps.map(p => [p.k, p.def]))), n = L.goals.findIndex((_, i) => !st.goal[`${c.id}/${i}`]), cur = n < 0 ? L.goals.length : n, y = L.y(v), ar = c.id === 'moynoq', sam = c.id === 'samarqand', [win, cheer] = useState(0), [big, open] = useState(() => route.get().q.has('b')), g = L.goals[cur], shut = useRef<HTMLButtonElement>(null)
  const full = (on: boolean) => { open(on); if (!on && route.get().q.has('b')) swap(`shahar/${c.id}/hikoya`) }
  useEffect(() => { if (big) shut.current?.focus({ preventScroll: true }) }, [big])
  // a goal counts when the slider has stopped on the right place, not when it flies by
  useEffect(() => { const g = L.goals[cur]; if (!g || !g.ok(v)) return; const tm = setTimeout(() => { me.set(x => ({ ...x, goal: { ...x.goal, [`${c.id}/${cur}`]: 1 } })); if (cur === L.goals.length - 1) { doneStep(c.id, 'hikoya'); cheer(w => w + 1) } }, 550); return () => clearTimeout(tm) }, [v, cur])
  const f = (x: number) => L.y({ ...v, x }), dry = sam && y < 0
  return <><div class="tale"><img src="./img/iks_hello.webp" alt="" width="96" height="96" />{c.story.map((s, i) => <p key={i}><R x={s} /></p>)}</div>
    <div class={'disc' + (big ? ' board' : '')}><LiveScene id={c.id} v={v} win={win} big={big} full={full} />{big ? <button type="button" ref={shut} class="ibtn line bd-x" aria-label={tt('Yopish', 'Закрыть')} title={tt('Yopish', 'Закрыть')} onClick={() => full(false)}><Icon n="x" /></button> : null}
      <div class="disc-r">{big ? <div class="bd-g" aria-live="polite">{g ? <p class="bd-q"><span class="ms-n">{cur + 1}</span><b><R x={g.q} /></b></p> : null}{cur > 0 ? <p class="bd-s" key={cur}><Icon n="check" /><span><R x={L.goals[cur - 1].say} /></span></p> : null}</div> : null}<div class="disc-f"><Fx f={L.fx(v)} big /><p aria-live="polite">{t(L.out(v))}</p></div>
        <Plot x={L.vx} y={L.vy} step={L.step} ratio={.56} maxH={big ? 420 : 320} lx={L.ax[0]} ly={L.ax[1]} numX={ar ? q => String(q) : undefined} label={t(c.topic)}
          curves={sam ? [{ f, c: '#9fb0da', dash: '6 7', w: 2 }, { f, from: v.m - 2, to: v.m + 2 }] : [{ f, from: ar ? 1960 : undefined, to: ar ? 2014 : undefined }]}
          segs={dry ? [] : [{ a: [v.x, L.vy[0] > 0 ? L.vy[0] : 0], b: [v.x, y], c: COL.anor, dash: '5 5', w: 2 }, { a: [ar ? L.vx[0] : 0, y], b: [v.x, y], c: COL.anor, dash: '5 5', w: 2 }]}
          pts={[...(ar ? ARAL.map(([a, b]) => ({ x: a, y: b, c: COL.turq, r: 5 })) : []), ...(dry ? [] : [{ x: v.x, y, c: COL.anor, r: 7, label: ar ? nf(y, 1) : `(${nf(v.x)}; ${nf(y, 1)})` }])]} />
        <div class="disc-s">{L.ps.map(p => <Slider key={p.k} k={p.k} v={v[p.k]} min={p.min} max={p.max} step={p.step} no0={p.no0} set={q => set(o => ({ ...o, [p.k]: q }))} unit={p.unit ? t(p.unit) : undefined} label={<>{p.fx ? <Fx f={p.fx} /> : null}<span>{t(p.n)}</span></>} />)}</div></div></div>
    <ol class="goals">{L.goals.map((g, i) => { const ok = i < cur; return <li key={i} class={ok ? 'ok' : i === cur ? 'now' : ''}><span class="ms-n">{ok ? <Icon n="check" s={17} /> : i + 1}</span><div><p><R x={g.q} /></p>{ok ? <p class="g-say"><R x={g.say} /></p> : null}</div></li> })}</ol></>
}

/* ---------- 2. thesaurus of the city ---------- */
function Tez({ c }: { c: City }) {
  const [i, set] = useState(0), [quiz, on] = useState(false), [res, end] = useState<number | null>(null), [seed, re] = useState(() => 11 + (me.get().tries[c.id + '/t'] ?? 0) * 7), id = c.cards[i]
  const fin = (r: number) => { end(r); me.set(x => ({ ...x, tries: { ...x.tries, [c.id + '/t']: (x.tries[c.id + '/t'] ?? 0) + 1 } })); if (r >= 3) doneStep(c.id, 'tezaurus') }
  if (quiz) return res === null ? <div class="narrow"><button class="crumb" onClick={() => on(false)}><Icon n="left" s={18} />{tt('Tushunchalarga qaytish', 'К понятиям')}</button><ConceptQuiz ids={c.cards} n={4} seed={seed} onEnd={fin} /></div>
    : <div class="narrow"><Say pose={res >= 3 ? 'iks_joy' : 'iks_think'} tone={res >= 3 ? 'ok' : undefined}><p><b>{tt(`${res} / 4 to‘g‘ri.`, `Верно: ${res} из 4.`)}</b> {res >= 3 ? tt('Tushunchalar zanjiri mustahkam.', 'Цепочка понятий держится прочно.') : tt('Zanjirning bir joyi bo‘sh. Kartochkalarni yana bir ko‘ring va savollarga qayting.', 'В цепочке есть слабое место. Просмотрите карточки ещё раз и вернитесь к вопросам.')}</p><div class="row mt16"><button class={'btn sm' + (res >= 3 ? ' line' : '')} onClick={() => { re(seed + 7); end(null) }}>{tt('Boshqa savollar', 'Другие вопросы')}</button><button class="btn sm line" onClick={() => { end(null); on(false); re(seed + 7) }}>{tt('Kartochkalarga qaytish', 'К карточкам')}</button></div></Say></div>
  return <><div class="chainb" role="tablist" aria-label={tt('Tushunchalar zanjiri', 'Цепочка понятий')}>{c.cards.map((k, j) => <button type="button" role="tab" key={k} aria-selected={i === j} class={i === j ? 'on' : j < i ? 'was' : ''} onClick={() => set(j)}><span>{t(byId[k].n).split(' (')[0]}</span></button>)}</div>
    <ConceptCard c={byId[id]} />
    <div class="row sp mt24"><button class="btn line" disabled={i === 0} onClick={() => set(i - 1)}><Icon n="left" />{tt('Oldingisi', 'Предыдущее')}</button>{i < c.cards.length - 1 ? <div class="row"><button class="lnk" onClick={() => on(true)}>{tt('Darrov savollarga', 'Сразу к вопросам')}</button><button class="btn" onClick={() => set(i + 1)}>{t(byId[c.cards[i + 1]].n).split(' (')[0]}<Icon n="right" /></button></div> : <button class="btn" onClick={() => on(true)}>{tt('To‘rtta savolga javob berish', 'Ответить на четыре вопроса')}<Icon n="right" /></button>}</div></>
}

/* ---------- 5. gate ---------- */
const HOLE = 'M118 330V150C118 96 168 66 200 34C232 66 282 96 282 150V330Z'
function Portal({ open, next }: { open: boolean; next?: CityId }) {
  return <div class={'portal' + (open ? ' open' : '')} role="img" aria-label={open ? tt('Darvoza ochiq', 'Ворота открыты') : tt('Darvoza yopiq', 'Ворота закрыты')}><div class="po-in">{next ? <img src={`./img/city_${next}.webp`} alt="" /> : <img src="./img/iks_joy.webp" alt="" />}</div>
    {['l', 'r'].map(s => <span key={s} class={'leaf ' + s}><svg viewBox="0 0 84 300" preserveAspectRatio="none"><rect width="84" height="300" fill="#8a5426" /><rect x="7" y="7" width="70" height="286" rx="4" fill="none" stroke="#5f3714" stroke-width="3" />{[62, 150, 238].map(y => <g key={y} transform={`translate(42 ${y})`} fill="none" stroke="#e0a860" stroke-width="2.200"><path d="M0-30L21-21 30 0 21 21 0 30-21 21-30 0-21-21Z" /><path d="M0-30L8.800-8.800 30 0 8.800 8.800 0 30-8.800 8.800-30 0-8.800-8.800Z" /></g>)}<circle cx={s === 'l' ? 74 : 10} cy="196" r="5.500" fill="#f2ac2a" /></svg></span>)}
    <svg class="po-f" viewBox="0 0 400 330" aria-hidden="true"><defs><pattern id="po-t" width="26.667" height="26.667" patternUnits="userSpaceOnUse" patternTransform="translate(40 6)"><rect width="26.667" height="26.667" fill="#1a3a9c" /><path d="M13.300 2.800l3 7.500 7.500 3-7.500 3-3 7.500-3-7.500-7.500-3 7.500-3z" fill="#57dcd9" /><path d="M0 0l4 4M26.667 0l-4 4M0 26.667l4-4M26.667 26.667l-4-4" stroke="#f2ac2a" stroke-width="2.200" /></pattern><pattern id="po-s" width="34" height="34" patternUnits="userSpaceOnUse" patternTransform="translate(200 34)"><rect width="34" height="34" fill="#0c7d85" /><path d="M17 4c3 5 8 8 13 13-5 5-10 8-13 13-3-5-8-8-13-13 5-5 10-8 13-13z" fill="none" stroke="#fff" stroke-width="1.800" /><circle cx="17" cy="17" r="3.600" fill="#f2ac2a" /><circle cx="0" cy="0" r="3" fill="#fff" /><circle cx="34" cy="0" r="3" fill="#fff" /><circle cx="0" cy="34" r="3" fill="#fff" /><circle cx="34" cy="34" r="3" fill="#fff" /></pattern></defs>
      <path d="M40 330V6H360V330H282V150C282 96 232 66 200 34C168 66 118 96 118 150V330Z" fill="#e6cd9d" /><path d="M78 44H322V150H282C282 96 232 66 200 34C168 66 118 96 118 150H78Z" fill="url(#po-s)" /><path d="M78 44H322V150H78Z" fill="none" stroke="#fff" stroke-width="3" /><path d="M78 164h28v72H78zM294 164h28v72h-28zM78 250h28v72H78zM294 250h28v72h-28z" fill="none" stroke="#1a3a9c" stroke-width="3" /><path d="M92 178l10 22-10 22-10-22zM308 178l10 22-10 22-10-22zM92 264l10 22-10 22-10-22zM308 264l10 22-10 22-10-22z" fill="#12a0a6" /><path d="M40 330V6H360V330H333.333V32.667H66.667V330Z" fill="url(#po-t)" /><path d={HOLE} fill="none" stroke="#0c7d85" stroke-width="9" /><path d={HOLE} fill="none" stroke="#fff" stroke-width="2" />
      <path d="M8 330V84Q8 78 14 78H40V330ZM392 330V84Q392 78 386 78H360V330Z" fill="#cfae77" /><path d="M8 84C8 58 40 58 40 84ZM360 84C360 58 392 58 392 84Z" fill="#12a0a6" /></svg></div>
}
function Darvoza({ c, nx }: { c: City; nx?: City }) {
  const st = me.use(), best = st.gate[c.id] ?? 0, [v, start] = useState<number | null>(null), [res, end] = useState<{ n: number; errs: ErrId[] } | null>(null), set = useMemo(() => GATE[c.id].map(q => [q, v ?? 3] as [string, number]), [c.id, v]), open = best >= 3
  const begin = () => { end(null); start(3 + (me.get().tries[c.id] ?? 0) % 3) }
  const fin = (n: number, errs: ErrId[]) => { end({ n, errs }); start(null); me.set(x => ({ ...x, tries: { ...x.tries, [c.id]: (x.tries[c.id] ?? 0) + 1 }, gate: { ...x.gate, [c.id]: Math.max(x.gate[c.id] ?? 0, n) } })); if (n >= 3) doneStep(c.id, 'darvoza'); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  if (v !== null) return <div class="narrow"><Drill set={set} onEnd={fin} /></div>
  const torn = res ? [...new Set(res.errs)] : []
  return <div class="gate-g"><Portal open={open} next={nx?.id} /><div class="col g24"><div><h2>{res ? res.n >= 3 ? tt('Darvoza ochildi', 'Ворота открылись') : tt('Darvoza hali yopiq', 'Ворота пока закрыты') : open ? tt('Darvoza ochiq', 'Ворота открыты') : tt('Shahar darvozasi', 'Ворота города')}</h2>
      <p class="lead mt16">{res ? <><b>{tt(`${res.n} / 4 to‘g‘ri.`, `Верно: ${res.n} из 4.`)}</b> {res.n === 4 ? tt('Barcha bog‘lanishlar joyida.', 'Все связи на месте.') : tt('Quyidagi iplar uzilgan: ularni bog‘lab, keyin yana urinib ko‘ring.', 'Эти нити порвались: свяжите их, а потом попробуйте ещё раз.')}</> : t(DO.darvoza)}</p></div>
    {torn.length ? <ul class="torn-l">{torn.map(e => <li key={e}><Thread a={byId[errById[e].link[0]].n} b={byId[errById[e].link[1]].n} st="bad" /><p><b>{t(errById[e].n)}.</b> <a href={href('xato/' + e)}>{tt('Bog‘lanishni tiklash', 'Связать нить')}</a></p></li>)}</ul> : null}
    <div class="row">{res || open ? <button class={'btn' + (open && nx ? ' line' : '')} onClick={begin}><Icon n="redo" />{tt('Boshqa sonlar bilan yana', 'Ещё раз с другими числами')}</button> : <button class="btn big" onClick={begin}>{tt('Boshlash', 'Начать')}<Icon n="right" /></button>}{open && nx ? <a class="btn saf" href={href('shahar/' + nx.id)}>{tt(`${nx.n.uz} tomon`, `Дальше: ${nx.n.ru}`)}<Icon n="right" /></a> : null}</div></div></div>
}

export default function Page({ path }: { path: string[] }) {
  const c = cityById[path[0] as CityId], st = me.use(), k = c ? CITIES.indexOf(c) : 0; useEffect(() => { if (c && !st.seen['c/' + c.id]) me.set(x => ({ ...x, seen: { ...x.seen, ['c/' + c.id]: 1 } })) }, [c])
  if (!c) return <Empty title={tt('Bunday shahar yo‘lda yo‘q', 'Такого города на маршруте нет')}><a class="btn" href={href('yol')}>{tt('Yo‘l xaritasi', 'Карта маршрута')}</a></Empty>
  const step = (STEPS as readonly string[]).includes(path[1]) ? path[1] as StepId : 'hikoya', si = STEPS.indexOf(step), done = isDone(c.id, step, st), nx = nextStep(step), nc = CITIES[k + 1], n = doneCount(c.id, st)
  return <div class="city" style={`--c:${c.col}`} key={c.id}><header class="chead"><div class="wrap"><div class="ch-t"><a class="crumb" href={href('yol')}><Icon n="left" s={18} />{tt('Yo‘l xaritasi', 'Карта маршрута')}</a><h1>{t(c.n)}</h1><p class="ch-s"><span>{t(c.topic)}</span><Fx f={c.f} /></p></div><Plate city={c} done={n} /></div>
      <nav class="wrap steps" aria-label={tt('Qadamlar', 'Шаги')}>{STEPS.map((s, i) => <a key={s} href={href(`shahar/${c.id}/${s}`)} class={(s === step ? 'on' : '') + (isDone(c.id, s, st) ? ' ok' : '')} aria-current={s === step ? 'step' : undefined}><i>{isDone(c.id, s, st) ? <Icon n="check" s={18} /> : i + 1}</i><span>{t(STEP_N[s])}</span></a>)}</nav></header>
    <section class="wrap city-b" key={step}>{step === 'darvoza' ? null : <div class="cb-h">{step === 'hikoya' ? <h2>{t(DO.hikoya)}</h2> : <><h2>{step === 'masala' ? t(unitById[c.unit].n) : t(STEP_N[step])}</h2><p class="muted mt8">{t(DO[step])}</p></>}</div>}
      {step === 'hikoya' ? <Kashf c={c} /> : step === 'tezaurus' ? <Tez c={c} /> : step === 'masala' ? <UnitView id={c.unit} onDone={() => doneStep(c.id, 'masala')} /> : step === 'darvoza' ? <Darvoza c={c} nx={nc} />
        : c.targets ? <Target fam={c.targets.fam} list={c.targets.list} onDone={() => doneStep(c.id, 'lab')} /> : c.id === 'moynoq' ? <Aral done={() => doneStep(c.id, 'lab')} /> : <Mashina done={() => doneStep(c.id, 'lab')} />}
      {step === 'lab' && c.targets ? <Rug fam={c.targets.fam} /> : null}
      {nx ? <div class={'nextb' + (done ? ' ok' : '')}>{done ? <p><Icon n="check" s={22} /><b>{tt(`${si + 1}-qadam bajarildi.`, `Шаг ${si + 1} пройден.`)}</b> {tt('Lagan chetidagi naqshning bir bo‘lagi bo‘yaldi.', 'Одна часть узора на блюде раскрасилась.')}</p> : <p class="muted">{tt('Qadamlarni istalgan tartibda ochish mumkin.', 'Шаги можно открывать в любом порядке.')}</p>}<button class={'btn' + (done ? ' saf' : ' line')} onClick={() => go(`shahar/${c.id}/${nx}`)}>{t(STEP_N[nx])}<Icon n="right" /></button></div> : null}</section>
    <nav class="wrap city-n" aria-label={tt('Qo‘shni shaharlar', 'Соседние города')}>{k > 0 ? <a class="lnk" href={href('shahar/' + CITIES[k - 1].id)}><Icon n="left" />{t(CITIES[k - 1].n)}</a> : <span />}{nc ? <a class="lnk" href={href('shahar/' + nc.id)}>{t(nc.n)}<Icon n="right" /></a> : <a class="lnk" href={href('diagnostika')}>{tt('Diagnostika', 'Диагностика')}<Icon n="right" /></a>}</nav></div>
}
