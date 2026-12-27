import type { ComponentChildren } from 'preact'
import { useEffect, useMemo, useRef, useState } from 'preact/hooks'
import { R, t, tt, T_, type T } from '../i18n'
import { AREAS } from '../data/story'
import { ARAL, CITIES, cityById, STEPS, STEP_N, type City, type StepId } from '../data/cities'
import { errById, type ErrId } from '../data/errors'
import { FACT } from '../data/facts'
import { GATE, type CityId } from '../data/items'
import { unitById } from '../data/pisa'
import { byId } from '../data/thesaurus'
import { nf } from '../math/fn'
import { go, href, route, swap } from '../router'
import { doneCount, doneStep, isDone, me } from '../state'
import Mashina from '../lab/mashina'
import Aral from '../lab/aral'
import { RELIEFS } from '../lab/reliefs'
import { Target } from '../lab/target'
import { ConceptCard } from '../ui/concept'
import { ConceptQuiz } from '../ui/cquiz'
import { Fx } from '../ui/formula'
import { GateView, type Mark } from '../ui/gate'
import { Empty, Icon, Say, Slider, rise } from '../ui/kit'
import { LiveScene } from '../ui/live'
import { Badge } from '../ui/badge'
import { Order, Pic } from '../ui/built'
import { COL, Plot } from '../ui/plot'
import { Drill } from '../ui/quiz'
import { Thread } from '../ui/thread'
import { play } from '../ui/tour'
import { Story } from '../ui/story'
import { UnitView } from '../ui/unit'

/** after the targets: the whole family of the city as one relief */
function Family({ fam }: { fam: string }) {
  const c = RELIEFS.find(x => x.id === (fam === 'quadv' ? 'quad' : fam)); if (!c) return null
  return <a class="fam-l" href={href('lab/relyef?g=' + c.id)}><img src="./img/lab_relyef.webp" alt="" width="640" height="512" loading="lazy" /><span class="fam-t"><b>{tt('Funksiyalar relyefi', 'Рельеф функций')}</b><span><R x={T_(`Barcha $${c.gen}$ grafiklari birga: bitta chiziq — bitta funksiya.`, `Все графики $${c.gen}$ сразу: одна линия — одна функция.`)} /></span></span><Icon n="right" /></a>
}
const nextStep = (s: StepId) => STEPS[STEPS.indexOf(s) + 1] as StepId | undefined
const DO: Record<StepId, T> = {
  hikoya: T_('Modelni jonlantiring va qoidani toping', 'Оживите модель и найдите закон'), tezaurus: T_('Tushunchalar zanjirini ko‘rib chiqing va to‘rtta savolga javob bering.', 'Пройдите цепочку понятий и ответьте на четыре вопроса.'),
  lab: T_('Grafikni o‘zingiz boshqaring.', 'Поуправляйте графиком сами.'), masala: T_('Hayotiy vaziyatni matematika tilida yeching.', 'Решите жизненную ситуацию языком математики.'), darvoza: T_('To‘rtta savol: tushuncha, grafik, model, tahlil. To‘g‘ri javob chiroqni yoqadi va grafikning bir bo‘lagini oltinga bo‘yaydi. Uchta chiroq darvozani ochadi.', 'Четыре вопроса: понятие, график, модель, анализ. Верный ответ зажигает лампу и золотит часть графика. Три лампы откроют ворота.')
}

/* ---------- 1. discovery: the model, the graph and the sentence move together ---------- */
function Kashf({ c, head, steps }: { c: City; head: ComponentChildren; steps: ComponentChildren }) {
  const L = c.live, st = me.use(), N = L.goals.length, [v, set] = useState<Record<string, number>>(() => Object.fromEntries(L.ps.map(p => [p.k, p.def]))), n = L.goals.findIndex((_, i) => !st.goal[`${c.id}/${i}`]), cur = n < 0 ? N : n, y = L.y(v), ar = c.id === 'moynoq', sam = c.id === 'samarqand'
  const [win, cheer] = useState(0), [big, open] = useState(() => route.get().q.has('b')), [told, tell] = useState<number | null>(null), [talk, speak] = useState(() => cur || big ? 9 : 0), g = L.goals[cur], shut = useRef<HTMLButtonElement>(null), sec = useRef<HTMLElement>(null), pan = useRef<HTMLElement>(null), ci = CITIES.indexOf(c), tale = [AREAS[ci].need, ...c.story], story = tale[talk]
  const full = (on: boolean) => { open(on); if (!on && route.get().q.has('b')) swap(`shahar/${c.id}/hikoya`) }
  /* the panel covers the right side: the city moves to the middle of what is left */
  const cover = () => { const a = sec.current?.getBoundingClientRect(), b = pan.current?.getBoundingClientRect(); return a && b && b.left > a.left + a.width * .3 ? (a.right - b.left) / a.width : 0 }
  useEffect(() => { if (big) shut.current?.focus({ preventScroll: true }) }, [big])
  // a goal counts when the slider has stopped on the right place, not when it flies by; the next one waits until the explanation is read
  useEffect(() => { if (told !== null || !g || !g.ok(v)) return; const tm = setTimeout(() => { me.set(x => ({ ...x, goal: { ...x.goal, [`${c.id}/${cur}`]: 1 } })); speak(9); tell(cur); if (cur === N - 1) { doneStep(c.id, 'hikoya'); cheer(w => w + 1) } }, 550); return () => clearTimeout(tm) }, [v, cur, told])
  const again = () => { me.set(x => { const goal = { ...x.goal }; for (let i = 0; i < N; i++) delete goal[`${c.id}/${i}`]; return { ...x, goal } }); tell(null); speak(0); set(Object.fromEntries(L.ps.map(p => [p.k, p.def]))) }
  const f = (x: number) => L.y({ ...v, x }), dry = sam && y < 0, dots = L.dots ? Array.from({ length: L.dots[1] - L.dots[0] + 1 }, (_, i) => L.dots![0] + i).filter(x => x !== v.x).map(x => ({ x, y: f(x), c: COL.main, r: 4.5 })) : [], thin = L.thin ? { w: 1.6, op: .4 } : {}
  const done = told === null && !g, mood = told !== null ? 'ok' : story ? 'tells' : g ? 'go' : 'end'
  return <><section class={'cine' + (big ? ' board' : '')} ref={sec}><LiveScene id={c.id} v={v} win={win} big={big} full={full} cover={cover} />{head}
    {big ? <button type="button" ref={shut} class="ibtn line bd-x" aria-label={tt('Yopish', 'Закрыть')} title={tt('Yopish', 'Закрыть')} onClick={() => full(false)}><Icon n="x" /></button> : null}
    <div class="ci-l"><div class={'ci-m ' + mood} key={mood + cur + talk}>{done ? <Pic k={ci} n={Math.max(1, doneCount(c.id, st))} grow={win > 0} /> : <img src={`./img/${told !== null ? 'iks_joy' : story ? 'iks_hello' : 'iks_think'}.webp`} alt="" width="96" height="96" />}<div>
        <p class="cm-k"><b>{told !== null ? tt('To‘g‘ri!', 'Верно!') : story ? tt('Iks aytadi', 'Рассказывает Икс') : g ? tt(`${cur + 1}-topshiriq`, `Задание ${cur + 1}`) : tt('Qoida topildi', 'Закон найден')}</b><span class="cm-d" role="img" aria-label={tt(`${cur} / ${N} bajarildi`, `выполнено ${cur} из ${N}`)}>{L.goals.map((_, i) => <i key={i} class={i < cur ? 'ok' : i === cur && !story ? 'now' : ''} />)}</span></p>
        <p class="cm-t" aria-live="polite"><R x={told !== null ? L.goals[told].say : story ?? (g ? g.q : T_(`Uchala topshiriq bajarildi. Shahringizda qurildi: ${AREAS[ci].parts[0].uz.toLowerCase()}. Endi tushunchalarni zanjirga teramiz.`, `Все три задания выполнены. В вашем городе построено: ${AREAS[ci].parts[0].ru.toLowerCase()}. Теперь соберём понятия в цепочку.`))} /></p>
        {told !== null ? <button class="btn sm saf" onClick={() => tell(null)}>{g ? tt('Keyingi topshiriq', 'Следующее задание') : tt('Davom etish', 'Дальше')}<Icon n="right" s={18} /></button>
          : story ? <div class="cm-b"><button class="btn sm" onClick={() => speak(talk + 1)}>{talk + 1 < tale.length ? tt('Keyin-chi?', 'А дальше?') : tt('Topshiriqqa', 'К заданию')}<Icon n="right" s={18} /></button>{talk + 1 < tale.length ? <button class="lnk" onClick={() => speak(9)}>{tt('O‘tkazib yuborish', 'Пропустить')}</button> : null}</div>
          : done ? <div class="cm-b"><button class="btn sm saf" onClick={() => { if (big) full(false); go(`shahar/${c.id}/tezaurus`) }}>{t(STEP_N.tezaurus)}<Icon n="right" s={18} /></button><button class="lnk" onClick={again}><Icon n="redo" s={17} />{tt('Boshidan', 'Сначала')}</button></div>
          : <button class="lnk" onClick={() => speak(0)}><Icon n="chat" s={17} />{tt('Hikoyani eshitish', 'Послушать рассказ')}</button>}</div></div>{big ? null : steps}</div>
    <aside class="ci-p disc" ref={pan as never} aria-label={tt('Model boshqaruvi', 'Управление моделью')}><div class="disc-f"><Fx f={L.fx(v)} big /><p aria-live="polite">{t(L.out(v))}</p></div>
        <Plot x={L.vx} y={L.vy} step={L.step} ratio={.62} maxH={big ? 420 : 300} lx={L.ax[0]} ly={L.ax[1]} numX={ar ? q => String(q) : undefined} label={t(c.topic)}
          curves={sam ? [{ f, c: '#9fb0da', dash: '6 7', w: 2 }, { f, from: v.m - 2, to: v.m + 2 }] : [{ f, from: ar ? 1960 : undefined, to: ar ? 2014 : undefined, ...thin }]}
          segs={dry ? [] : [{ a: [v.x, L.vy[0] > 0 ? L.vy[0] : 0], b: [v.x, y], c: COL.anor, dash: '5 5', w: 2 }, { a: [ar ? L.vx[0] : 0, y], b: [v.x, y], c: COL.anor, dash: '5 5', w: 2 }]}
          pts={[...dots, ...(ar ? ARAL.map(([a, b]) => ({ x: a, y: b, c: COL.turq, r: 5 })) : []), ...(dry ? [] : [{ x: v.x, y, c: COL.anor, r: 7, label: ar ? nf(y, 1) : `(${nf(v.x)}; ${nf(y, 1)})` }])]} />
        <div class="disc-s">{L.ps.map(p => <Slider key={p.k} k={p.k} v={v[p.k]} min={p.min} max={p.max} step={p.step} no0={p.no0} set={q => set(o => ({ ...o, [p.k]: q }))} unit={p.unit ? t(p.unit) : undefined} label={<>{p.fx ? <Fx f={p.fx} /> : null}<span>{t(p.n)}</span></>} />)}</div></aside></section>
    <section class="wrap found"><h2>{tt('Shu yerda topiladigan qoidalar', 'Что здесь открывают')}</h2><ol class="goals">{L.goals.map((g, i) => { const ok = i < cur; return <li key={i} class={ok ? 'ok' : i === cur ? 'now' : ''}><span class="ms-n">{ok ? <Icon n="check" s={17} /> : i + 1}</span><div><p><R x={g.q} /></p>{ok ? <p class="g-say"><R x={g.say} /></p> : null}</div></li> })}</ol>
      <p class="fact"><Icon n="info" /><span><b>{tt('Haqiqatda.', 'В жизни.')}</b> {t(FACT[c.id].d)} <a href={FACT[c.id].url} target="_blank" rel="noopener">{FACT[c.id].src}</a></span></p></section></>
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
function Darvoza({ c, nx }: { c: City; nx?: City }) {
  const st = me.use(), best = st.gate[c.id] ?? 0, [v, start] = useState<number | null>(null), [now, mark] = useState<boolean[]>([]), [res, end] = useState<{ n: number; errs: ErrId[] } | null>(null), set = useMemo(() => GATE[c.id].map(q => [q, v ?? 3] as [string, number]), [c.id, v]), open = best >= 3, run = v !== null, box = useRef<HTMLDivElement>(null)
  const tour = play.use(), show = run || res ? null : tour.marks, bits = st.lamp[c.id], marks: Mark[] = show ?? [0, 1, 2, 3].map(i => run || res ? now[i] ?? null : (bits === undefined ? i < best : bits >> i & 1) ? true : null)
  const begin = () => { end(null); mark([]); start(3 + (me.get().tries[c.id] ?? 0) % 3); requestAnimationFrame(() => box.current?.scrollIntoView({ block: innerWidth > 860 ? 'nearest' : 'start', behavior: 'smooth' })) }
  const fin = (n: number, errs: ErrId[]) => { end({ n, errs }); start(null); me.set(x => ({ ...x, tries: { ...x.tries, [c.id]: (x.tries[c.id] ?? 0) + 1 }, ...(n >= (x.gate[c.id] ?? 0) ? { gate: { ...x.gate, [c.id]: n }, lamp: { ...x.lamp, [c.id]: now.reduce((s, ok, i) => s + (ok ? 1 << i : 0), 0) } } : {}) })); if (n >= 3) doneStep(c.id, 'darvoza'); requestAnimationFrame(() => rise(box.current)) }
  const torn = res ? [...new Set(res.errs)] : [], left = open ? STEPS.filter(s => !isDone(c.id, s, st)) : []
  return <div class={'gate-g' + (run ? ' run' : '')} ref={box}><GateView c={c} nx={nx} marks={marks} open={show ? tour.open : open && !run} run={run} />{run ? <Drill set={set} onEnd={fin} onStep={mark} /> : <div class="col g24"><div><h2>{res ? res.n >= 3 ? tt('Darvoza ochildi', 'Ворота открылись') : tt('Darvoza hali yopiq', 'Ворота пока закрыты') : open ? tt('Darvoza ochiq', 'Ворота открыты') : tt('Shahar darvozasi', 'Ворота города')}</h2>
      <p class="lead mt16">{res ? <><b>{tt(`${res.n} / 4 to‘g‘ri.`, `Верно: ${res.n} из 4.`)}</b> {res.n === 4 ? tt('Barcha bog‘lanishlar joyida.', 'Все связи на месте.') : tt('Quyidagi iplar uzildi, shahringizda chiroq o‘chdi. Ularni bog‘lab, keyin yana urinib ko‘ring.', 'Эти нити порвались, и в вашем городе погас свет. Свяжите их, а потом попробуйте ещё раз.')}</> : t(DO.darvoza)}</p></div>
    {torn.length ? <ul class="torn-l">{torn.map(e => <li key={e}><Thread a={byId[errById[e].link[0]].n} b={byId[errById[e].link[1]].n} st="bad" /><p><b><R x={errById[e].n} />.</b> <a href={href('xato/' + e)}>{tt('Bog‘lanishni tiklash', 'Связать нить')}</a></p></li>)}</ul> : null}
    {left.length ? <p class="gt-r"><span>{tt(`Shahar nishoni: ${5 - left.length} / 5. Qolgan qadamlar:`, `Значок города: ${5 - left.length} из 5. Остались шаги:`)}</span>{left.map(s => <a key={s} class="btn sm line" href={href(`shahar/${c.id}/${s}`)}>{t(STEP_N[s])}</a>)}</p> : null}
    <div class="row">{res || open ? <button class={'btn' + (open && nx ? ' line' : '')} onClick={begin}><Icon n="redo" />{tt('Boshqa sonlar bilan yana', 'Ещё раз с другими числами')}</button> : <button class="btn big" onClick={begin}>{tt('Boshlash', 'Начать')}<Icon n="right" /></button>}{open && nx ? <a class="btn saf" href={href('sayohat/' + nx.id)}>{tt(`Yo‘lga: ${nx.n.uz}`, `В путь: ${nx.n.ru}`)}<Icon n="right" /></a> : null}</div></div>}</div>
}

export default function Page({ path }: { path: string[] }) {
  const c = cityById[path[0] as CityId], st = me.use(), k = c ? CITIES.indexOf(c) : 0; useEffect(() => { if (c && !st.seen['c/' + c.id]) me.set(x => ({ ...x, seen: { ...x.seen, ['c/' + c.id]: 1 } })) }, [c])
  if (!c) return <Empty title={tt('Bunday shahar yo‘lda yo‘q', 'Такого города на маршруте нет')}><a class="btn" href={href('yol')}>{tt('Yo‘l xaritasi', 'Карта маршрута')}</a></Empty>
  const step = (STEPS as readonly string[]).includes(path[1]) ? path[1] as StepId : 'hikoya', done = isDone(c.id, step, st), nx = nextStep(step), nc = CITIES[k + 1], n = doneCount(c.id, st)
  const steps = <nav class="cst" aria-label={tt('Qadamlar', 'Шаги')}>{STEPS.map((s, i) => <a key={s} href={href(`shahar/${c.id}/${s}`)} class={(s === step ? 'on' : '') + (isDone(c.id, s, st) ? ' ok' : '')} aria-current={s === step ? 'step' : undefined}><i>{isDone(c.id, s, st) ? <Icon n="check" s={16} /> : i + 1}</i><span>{t(STEP_N[s])}</span></a>)}</nav>
  const head = <header class="ci-top"><div><p class="ci-w"><a class="crumb" href={href('yol')}><Icon n="left" s={18} />{tt('Yo‘l xaritasi', 'Карта маршрута')}</a>{k ? <a class="crumb" href={href('sayohat/' + c.id)}><Icon n="play" s={16} />{tt('Safar', 'Поездка')}</a> : null}</p><h1>{t(c.n)}</h1><p class="ch-s"><span>{t(c.topic)}</span><Fx f={c.f} /></p></div>{step === 'hikoya' ? null : <Badge city={c} done={n} />}</header>
  return <div class="city" style={`--c:${c.col}`} key={c.id}>{step === 'hikoya' ? <Kashf c={c} head={head} steps={steps} key={c.id} /> : <div class="cban"><img src={`./img/city_${c.id}.webp`} alt="" width="1440" height="810" />{head}{steps}</div>}
    <section class={'wrap city-b' + (step === 'hikoya' ? ' first' : '')} key={step}>{step === 'darvoza' || step === 'hikoya' ? null : step === 'masala' ? <div class="mb24"><Story u={unitById[c.unit]} /></div> : <div class="cb-h"><h2>{t(STEP_N[step])}</h2><p class="muted mt8">{t(DO[step])}</p></div>}
      {step === 'hikoya' ? null : step === 'tezaurus' ? <Tez c={c} /> : step === 'masala' ? <UnitView id={c.unit} onDone={() => doneStep(c.id, 'masala')} /> : step === 'darvoza' ? <Darvoza c={c} nx={nc} />
        : c.targets ? <Target fam={c.targets.fam} list={c.targets.list} onDone={() => doneStep(c.id, 'lab')} /> : c.id === 'moynoq' ? <Aral done={() => doneStep(c.id, 'lab')} /> : <Mashina done={() => doneStep(c.id, 'lab')} />}
      {step === 'lab' && c.targets ? <Family fam={c.targets.fam} /> : null}
      <Order c={c} step={step} key={step}>{nx ? <button class={'btn' + (done ? ' saf' : ' line')} onClick={() => go(`shahar/${c.id}/${nx}`)}>{t(STEP_N[nx])}<Icon n="right" /></button> : nc && done ? <a class="btn saf" href={href('sayohat/' + nc.id)}>{tt(`Yo‘lga: ${nc.n.uz}`, `В путь: ${nc.n.ru}`)}<Icon n="right" /></a> : null}</Order></section>
    <nav class="wrap city-n" aria-label={tt('Qo‘shni shaharlar', 'Соседние города')}>{k > 0 ? <a class="lnk" href={href('shahar/' + CITIES[k - 1].id)}><Icon n="left" />{t(CITIES[k - 1].n)}</a> : <span />}<a class="lnk" href={href('kviz?t=' + c.id)}><Icon n="star" />{tt('Shu mavzuda viktorina', 'Квиз по этой теме')}</a>{nc ? <a class="lnk" href={href('sayohat/' + nc.id)}>{t(nc.n)}<Icon n="right" /></a> : <a class="lnk" href={href('diagnostika')}>{tt('Diagnostika', 'Диагностика')}<Icon n="right" /></a>}</nav></div>
}
