import { useEffect, useRef, useState } from 'preact/hooks'
import { t, tt, R, T_, type T } from '../i18n'
import { href } from '../router'
import { settled } from '../moves'
import { FAM, nf } from '../math/fn'
import { CITIES, STEPS } from '../data/cities'
import { C, GROUPS, LINKS, byId } from '../data/thesaurus'
import { errById, type ErrId } from '../data/errors'
import { me, doneCount } from '../state'
import { COL, Plot } from '../ui/plot'
import { Fx } from '../ui/formula'
import { Icon, seen } from '../ui/kit'
import { stop } from '../ui/tour'
import { Thread } from '../ui/thread'
import { Plate } from '../ui/plate'

interface HF { id: string; city: string; tex: string; f: (x: number) => number; sub: (x: string) => string; tb: number[] }
/** functions of the main scene: all of them stay above the ground on [-6; 6]; every function has its own city */
const FS: HF[] = [
  { id: 'abs', city: 'buxoro', tex: 'y = \\abs{x}', f: Math.abs, sub: x => `\\abs{${x}}`, tb: [-4, -2, 0, 2, 4] },
  { id: 'lin', city: 'raboti', tex: 'y = \\frac{1}{2}x + 3', f: x => x / 2 + 3, sub: x => `\\frac{1}{2} \\cdot ${/^[-−]/.test(x) ? `(${x})` : x} + 3`, tb: [-4, -2, 0, 2, 4] },
  { id: 'quad', city: 'samarqand', tex: 'y = \\frac{1}{6}x^2', f: x => x * x / 6, sub: x => `\\frac{1}{6} \\cdot ${/^[-−]/.test(x) ? `(${x})` : x}^2`, tb: [-6, -3, 0, 3, 6] },
  { id: 'sqrt', city: 'xiva', tex: 'y = 2\\sqrt{x}', f: x => x < 0 ? NaN : 2 * Math.sqrt(x), sub: x => `2\\sqrt{${x}}`, tb: [-1, 0, 1, 4, 6] },
  { id: 'cube', city: 'shahrisabz', tex: 'y = \\frac{1}{72}x^3 + 3', f: x => x ** 3 / 72 + 3, sub: x => `\\frac{1}{72} \\cdot ${/^[-−]/.test(x) ? `(${x})` : x}^3 + 3`, tb: [-6, -3, 0, 3, 6] }
]

function Hero({ pos }: { pos: (x: number, y: number, i: number) => void }) {
  const box = useRef<HTMLDivElement>(null), top = useRef<HTMLDivElement>(null), low = useRef<HTMLDivElement>(null), api = useRef<{ setF(n: HF): void; tag(a: string, b: string): void; dispose(): void } | null>(null)
  const [fi, setF] = useState(0), [mode, setMode] = useState<'' | 'on' | 'flat'>(''), cur = useRef(0); cur.current = fi
  useEffect(() => {
    let dead = false, last = 0, lx = 9
    import('../three/hero').then(async m => {
      if (dead || !box.current) return; if (!(await import('../three/stage')).hasGL()) { setMode('flat'); return }
      const free = () => { const q = box.current!.getBoundingClientRect(); return { t: top.current!.getBoundingClientRect().bottom - q.top, b: low.current!.getBoundingClientRect().top - q.top - 2 } }
      await settled(); if (dead || !box.current) return; const h = await m.mountHero(box.current, (x, y) => { const q = Math.round(x * 10) / 10; if (q === lx) return; const n = performance.now(); if (n - last < 70) return; last = n; lx = q; const v = FS[cur.current].f(q); api.current?.tag(`x = ${nf(q, 1)}`, isFinite(y) ? `y = ${nf(v, 1)}` : ''); pos(q, v, cur.current) }, free)
      if (dead) { h.dispose(); return } api.current = h; h.setF(FS[cur.current]); setMode('on')
    }).catch(() => { if (!dead) setMode('flat') })
    return () => { dead = true; api.current?.dispose(); api.current = null }
  }, [])
  const choose = (i: number) => { setF(i); api.current?.setF(FS[i]) }
  const st = me.use(), next = CITIES.find(c => doneCount(c.id, st) < STEPS.length) ?? CITIES[0], went = CITIES.some(c => doneCount(c.id, st) > 0), city = CITIES.find(c => c.id === FS[fi].city)!
  return <section class={'hero on-blue ' + mode}>
    <div class="hero-c" ref={box} role="img" aria-label={tt('Tuyacha Iks o‘q bo‘ylab yuradi, laylak Igrek uning ustida uchadi, orqasidan ipak grafik chiziladi', 'Верблюжонок Икс идёт по оси, аист Игрек летит над ним, за ними разворачивается шёлковый график')} />
    <div class="wrap hero-t" ref={top}><h1><span>{tt('Iks yuradi,', 'Икс идёт,')}</span> <span>{tt('Igrek uchadi,', 'Игрек летит,')}</span> <span>{tt('grafik chiziladi', 'рисуется график')}</span></h1>
      <div class="hero-r"><p class="lead">{tt('7–9-sinf funksiyalari to‘qqiz shahar bo‘ylab: har bir joyga bitta balandlik, har bir xatoga aniq yo‘l.', 'Функции 7–9 классов на пути через девять городов: каждому месту — одна высота, каждой ошибке — точный маршрут.')}</p>
        <div class="row"><a class="btn saf big" href={href(went ? `shahar/${next.id}` : 'yol')}>{went ? tt('Yo‘lni davom ettirish', 'Продолжить путь') : tt('Yo‘lga chiqish', 'Отправиться в путь')}</a><a class="btn line big" href={href('ustoz')}>{tt('Ustoz uchun', 'Учителю')}</a></div></div></div>
    {mode === 'flat' ? <img class="hero-p" src="./img/hero.webp" alt="" /> : null}
    <div class="wrap hero-f" ref={low}><p>{tt('Funksiyani tanlang, Iksni sudrang', 'Выберите функцию, потяните Икса')}</p><div class="chips" role="group" aria-label={tt('Funksiya', 'Функция')}>{FS.map((f, i) => <button type="button" key={f.id} class={'chip' + (i === fi ? ' on' : '')} ref={i === fi ? seen : undefined} aria-pressed={i === fi} onClick={() => choose(i)}><Fx f={f.tex} /></button>)}</div>
      <a class="hero-l" key={city.id} href={href(`shahar/${city.id}`)}>{t(city.n)}<Icon n="right" /></a></div>
  </section>
}

/** the same moment in four languages: words, table, formula, graph */
function Four({ x, y, i }: { x: number; y: number; i: number }) {
  const f = FS[i], ok = isFinite(y), X = nf(x, 1), Y = nf(y, 1), near = f.tb.reduce((a, b) => Math.abs(b - x) < Math.abs(a - x) ? b : a)
  return <section class="four"><div class="wrap"><h2>{tt('Bir lahza, to‘rt til', 'Один момент на четырёх языках')}</h2><div class="four-g">
    <div><h3>{tt('So‘z', 'Слова')}</h3><p class="four-w">{ok ? <><b class="cx">{tt('Iks', 'Икс')}</b> {tt('turgan joy', 'стоит в точке')} <b class="cx tn">{X}</b>.<br /><b class="cy">{tt('Igrek', 'Игрек')}</b> {tt('uchgan balandlik', 'летит на высоте')} <b class="cy tn">{Y}</b>.</> : <>{tt('Manfiy sonning kvadrat ildizi yo‘q: bu joyda Igrek uchmaydi.', 'Корня из отрицательного числа нет: здесь Игрек не летает.')}</>}</p></div>
    <div><h3>{tt('Jadval', 'Таблица')}</h3><div class="scrx"><table class="tbl"><tbody><tr><th><Fx f="x" /></th>{f.tb.map(q => <td key={q} class={q === near ? 'hl' : ''}>{nf(q)}</td>)}</tr><tr><th><Fx f="y" /></th>{f.tb.map(q => <td key={q} class={q === near ? 'hl' : ''}>{isFinite(f.f(q)) ? nf(f.f(q), 1) : '–'}</td>)}</tr></tbody></table></div></div>
    <div><h3>{tt('Formula', 'Формула')}</h3><p class="four-f"><Fx f={f.tex} /></p><p class="four-s">{ok ? <Fx f={`f(${X}) = ${f.sub(X)} ${Math.abs(y * 10 - Math.round(y * 10)) < 1e-6 ? '=' : '\\approx'} ${Y}`} /> : <Fx f={`f(${X}) = \\emptyset`} />}</p></div>
    <div><h3>{tt('Grafik', 'График')}</h3><Plot x={[-6.4, 6.4]} y={[-.9, 6.6]} mini maxH={170} step={[2, 2]} curves={[{ f: f.f, c: COL.anor }]} segs={ok ? [{ a: [x, 0], b: [x, y], c: COL.saf, dash: '4 4' }] : []} pts={ok ? [{ x, y, c: COL.main }] : []} label={tt('Grafik va Iks hozir turgan nuqta', 'График и точка, где сейчас Икс')} /></div>
  </div></div></section>
}

/* ---- four modules ---- */
const STAR = ['funksiya', 'argument', 'qiymat', 'grafik', 'formula', 'jadval', 'moslik', 'D', 'E', 'nol', 'lin']
function MiniMap() {
  const P: Record<string, [number, number]> = { funksiya: [160, 86], argument: [52, 40], qiymat: [262, 34], grafik: [276, 122], formula: [206, 164], jadval: [106, 158], moslik: [40, 112], D: [126, 24], E: [196, 24], nol: [318, 78], lin: [26, 166] }
  const L = LINKS.filter(l => STAR.includes(l.a) && STAR.includes(l.b))
  return <svg class="minimap" viewBox="0 0 340 190" aria-hidden="true">{L.map((l, i) => <path key={i} d={`M${P[l.a]}Q${(P[l.a][0] + P[l.b][0]) / 2 + 8} ${(P[l.a][1] + P[l.b][1]) / 2 - 8} ${P[l.b]}`} style={`animation-delay:${i * .12}s`} />)}{STAR.map(id => { const c = byId[id]; return c ? <circle key={id} cx={P[id][0]} cy={P[id][1]} r={id === 'funksiya' ? 17 : 9} fill={GROUPS[c.g].c} /> : null })}</svg>
}
function MiniPar() {
  const [a, set] = useState(1)
  return <div class="minipar"><Plot x={[-4, 4]} y={[-3, 3.6]} mini maxH={188} step={[1, 1]} numX={() => ''} numY={() => ''} curves={[{ f: x => x * x, c: COL.ghost, dash: '5 5', w: 1.8 }, { f: x => a * x * x, c: COL.anor }]} label="y = ax²" /><label><Fx f={FAM.quad.tex({ a: a || .0001, b: 0, c: 0 })} /><input type="range" min={-2} max={2} step={.1} value={a} style={`--at:${(a + 2) * 25}%;--pc:var(--pk)`} aria-label="a" onInput={e => set(+(e.target as HTMLInputElement).value)} /></label></div>
}
const MiniBars = () => <div class="minibars" aria-hidden="true">{([[tt('Tushuncha', 'Понятия'), 84, '#1f49b6'], [tt('Grafik', 'График'), 46, '#cb2840'], [tt('Model', 'Модель'), 70, '#00949c'], [tt('Tahlil', 'Анализ'), 58, '#c57d00']] as [string, number, string][]).map(([n, v, c]) => <div key={n}><span>{n}</span><i><b style={`width:${v}%;background:${c}`} /></i></div>)}<small>{tt('Namuna', 'Пример')}</small></div>

function Modules() {
  const M: [string, string, string, preact.JSX.Element, string][] = [
    ['tezaurus', tt('Interaktiv tezaurus', 'Интерактивный тезаурус'), tt(`${C.length} tushuncha va ular orasidagi ${LINKS.length} bog‘lanish. Ta’rif, formula va grafikning bir xil qismi birga yonadi.`, `${C.length} понятий и ${LINKS.length} связей между ними. Одинаковые части определения, формулы и графика загораются вместе.`), <MiniMap />, 'm-t'],
    ['lab', tt('Dinamik vizualizator', 'Динамический визуализатор'), tt('O‘n to‘rtta simulyator: slayderni suring, grafik, jadval va formula bir vaqtda o‘zgaradi.', 'Четырнадцать симуляторов: двигаете ползунок, и график, таблица и формула меняются одновременно.'), <MiniPar />, 'm-v'],
    ['masalalar', tt('Hayotiy masalalar', 'Жизненные задачи'), tt('Orol dengizi, taksi narxi, telefon zaryadi: PISA uslubidagi topshiriqlar va raqamli daftarlar.', 'Аральское море, цена такси, заряд телефона: задания в стиле PISA и цифровые тетради.'), <img src="./img/city_moynoq.webp" alt="" loading="lazy" width="300" height="300" />, 'm-p'],
    ['diagnostika', tt('Diagnostika', 'Диагностика'), tt('To‘rt mezon bo‘yicha test. Natija ballni ham, uzilgan bog‘lanishlarni ham ko‘rsatadi.', 'Тест по четырём критериям. Результат показывает и балл, и разорванные связи.'), <MiniBars />, 'm-d']
  ]
  return <section class="sec"><div class="wrap"><div class="mods">{M.map(([p, n, d, v, c]) => <article key={p} class={'mod ' + c}><div class="mod-v">{v}</div><div class="mod-t"><h2><a href={href(p)}>{n}</a></h2><p>{d}</p></div></article>)}</div></div></section>
}

/** cards are 254 px wide, every second one stands 86 px lower: the line goes through the centres of the plates */
const ROAD = (() => { const X = (i: number) => 36 + 127 + 254 * i, Y = (i: number) => 133 + (i % 2 ? 86 : 0); let d = `M-90 ${Y(1)}C37 ${Y(1)} 37 ${Y(0)} ${X(0)} ${Y(0)}`; for (let i = 1; i < 9; i++) d += `C${X(i) - 127} ${Y(i - 1)} ${X(i) - 127} ${Y(i)} ${X(i)} ${Y(i)}`; return d })()
function Road() {
  const st = me.use()
  return <section class="sec tint road"><div class="wrap"><h2>{tt('Funksiyalar Ipak yo‘li', 'Шёлковый путь функций')}</h2><p class="lead mt16">{tt('Har bir shahar bitta funksiyaga bag‘ishlangan. Besh qadamni bosib o‘tsangiz, lagan naqshi to‘liq ranglanadi.', 'Каждый город посвящён одной функции. Пройдите пять шагов, и узор на блюде раскрасится полностью.')}</p></div>
    <div class="road-s" tabIndex={0} aria-label={tt('To‘qqiz shahar', 'Девять городов')}><svg class="road-l" viewBox="0 0 2360 340" aria-hidden="true"><path d={ROAD} /></svg>
      {CITIES.map((c, i) => <a key={c.id} class={'road-c' + (i % 2 ? ' lo' : '')} href={href(`shahar/${c.id}`)}><Plate city={c} done={doneCount(c.id, st)} /><b>{t(c.n)}</b><Fx f={c.f} /><small>{tt(`${c.gr}-sinf`, `${c.gr} класс`)}</small></a>)}</div></section>
}

/* ---- an error is a torn link: the visitor can try it ---- */
const OPT: { x: T; e?: ErrId }[] = [{ x: T_('U tekis yo‘lda yurgan', 'Она шла по ровной дороге'), e: 'E5' }, { x: T_('U to‘xtab turgan', 'Она стояла на месте') }, { x: T_('U bir xil tezlikda yurgan', 'Она шла с одинаковой скоростью'), e: 'E6' }]
function Torn() {
  const [s, set] = useState<number | null>(null); const e = s === null ? null : OPT[s].e ? errById[OPT[s].e!] : undefined; const link = e ? e.link : errById.E5.link
  return <section class="sec"><div class="wrap torn"><div><h2>{tt('Xato: uzilgan bog‘lanish', 'Ошибка: разорванная связь')}</h2><p class="lead mt16">{tt('Oddiy test «noto‘g‘ri» deydi. FuncLab qaysi ikki tushuncha orasidagi ip uzilganini topadi va uni ulashga yo‘l ko‘rsatadi. Sinab ko‘ring.', 'Обычный тест скажет «неверно». FuncLab находит, между какими двумя понятиями порвалась нить, и показывает, как её связать. Попробуйте.')}</p>
      <div class="mt24 torn-p"><Plot x={[0, 11]} y={[0, 5.4]} ratio={.44} maxH={230} step={[2, 1]} lx={T_('daqiqa', 'мин')} ly={T_('uydan masofa, km', 'расстояние от дома, км')} curves={[{ f: x => x <= 4 ? x * .75 : x <= 8 ? 3 : 3 + (x - 8) * .75, to: 10 }]} marks={[{ ax: 'x', iv: [{ a: 4, b: 8 }], c: COL.saf }]} /></div></div>
    <div class="torn-q"><h3>{tt('4- va 8-daqiqalar orasida Nodira nima qilgan?', 'Что делала Нодира между 4-й и 8-й минутами?')}</h3><div class="opts col g8 mt16">{OPT.map((o, i) => <button type="button" key={i} class={'opt' + (s === i ? o.e ? ' no' : ' ok' : '')} onClick={() => set(i)}><span class="opt-l">{'ABC'[i]}</span><span>{t(o.x)}</span></button>)}</div>
      <div class="torn-r" aria-live="polite">{s === null ? <Thread a={byId[link[0]].n} b={byId[link[1]].n} st="none" /> : <><Thread key={s} a={byId[link[0]].n} b={byId[link[1]].n} st={e ? 'bad' : 'ok'} />{e ? <><p><b><R x={e.n} />.</b> <R x={e.rule} /></p><a class="lnk" href={href(`xato/${e.id}`)}>{tt('Bog‘lanishni tiklash', 'Связать нить')}<Icon n="right" /></a></> : <p>{tt('Bog‘lanish mustahkam: vaqt o‘tyapti, masofa esa o‘zgarmayapti.', 'Связь прочная: время идёт, а расстояние не меняется.')}</p>}</>}</div></div></div></section>
}

function Film() {
  const [on, set] = useState(false); const v = useRef<HTMLVideoElement>(null)
  useEffect(() => { if (on) v.current?.play().catch(() => { /* the visitor will press play */ }) }, [on])
  return <section class="sec blue film"><div class="wrap"><div class="row sp"><h2>{tt('Butun yo‘l 20 soniyada', 'Весь путь за 20 секунд')}</h2><p class="lead">{tt('To‘qqizta shahar, bitta uzluksiz grafik. Barcha modellar Blenderda yaratilgan.', 'Девять городов и один непрерывный график. Все модели созданы в Blender.')}</p></div>
    <div class="film-b">{on ? <video ref={v} src="./video/yol.mp4" poster="./img/film.webp" controls playsInline loop muted /> : <button type="button" onClick={() => set(true)} aria-label={tt('Filmni ko‘rish', 'Смотреть фильм')}><img src="./img/film.webp" alt="" loading="lazy" width="1600" height="900" /><span class="film-p"><Icon n="play" s={42} /></span></button>}</div>
    <div class="row g20 mt24"><button type="button" class="btn saf" onClick={() => stop(0)}>{tt('Platforma uch daqiqada', 'Платформа за три минуты')}<Icon n="right" /></button><p>{tt('O‘n bitta bekat, har birida qisqa izoh: dars, seminar va himoya uchun.', 'Одиннадцать остановок с короткими подписями: для урока, семинара и защиты.')}</p></div></div></section>
}

function ForTeacher() {
  const cells = ['001200102', '010000211', '000100000', '120001020', '000020010', '201000100']
  return <section class="sec"><div class="wrap torn"><div><h2>{tt('Ustoz butun sinfni bitta xaritada ko‘radi', 'Учитель видит весь класс на одной карте')}</h2><p class="lead mt16">{tt('Kim qaysi bog‘lanishni uzgan, qaysi mavzuni qayta tushuntirish kerak, kimga qanday topshiriq berish kerak. Tajriba va nazorat guruhlari statistikasi ham shu yerda hisoblanadi.', 'У кого какая связь порвалась, какую тему объяснить ещё раз, кому какое задание дать. Здесь же считается статистика экспериментальной и контрольной групп.')}</p>
      <ul class="ticks mt24"><li>{tt('Telefonsiz sinf uchun chop etiladigan variantlar', 'Печатные варианты для класса без телефонов')}</li><li>{tt('Har bir guruhga avtomatik tanlangan topshiriqlar', 'Автоматический подбор заданий для каждой группы')}</li><li>{tt('χ², Styudent mezoni va Excel fayli', 'χ², критерий Стьюдента и файл Excel')}</li></ul>
      <div class="row mt24"><a class="btn" href={href('ustoz')}>{tt('Kabinetni ochish', 'Открыть кабинет')}</a><a class="btn line" href={href('metodika')}>{tt('Metodika', 'Методика')}</a></div></div>
    <div class="demo-h" aria-hidden="true"><div class="dh-g"><span />{['E1', 'E3', 'E4', 'E5', 'E6', 'E7', 'E9', 'E10', 'E14'].map(x => <b key={x}>{x}</b>)}{cells.map((r, i) => [<b key={'r' + i}>{i + 1}</b>, ...[...r].map((c, j) => <i key={i + '-' + j} class={'h' + c} />)])}</div><small>{tt('Namuna ma’lumot, haqiqiy natija emas', 'Пример данных, это не реальный результат')}</small></div></div></section>
}

export default function Home(_: { path: string[]; q: URLSearchParams }) {
  const [p, set] = useState({ x: -5, y: 5, i: 0 })
  return <><Hero pos={(x, y, i) => set({ x, y, i })} /><Four {...p} /><Modules /><Road /><Torn /><Film /><ForTeacher /></>
}
