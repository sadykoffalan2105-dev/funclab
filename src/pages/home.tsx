import { useEffect, useRef, useState } from 'preact/hooks'
import { t, tt, R, T_, type T } from '../i18n'
import { href } from '../router'
import { settled } from '../moves'
import { FAM, nf } from '../math/fn'
import { CITIES } from '../data/cities'
import { C, GROUPS, LINKS, byId } from '../data/thesaurus'
import { errById, type ErrId } from '../data/errors'
import { COL, Plot } from '../ui/plot'
import { StreetFlat } from '../ui/flat'
import { Fx } from '../ui/formula'
import { Icon, seen } from '../ui/kit'
import { stop } from '../ui/tour'
import { Thread } from '../ui/thread'
import { Reel } from '../ui/reel'
import { Ways } from '../ui/ways'
import { Dawn } from '../ui/dawn'

interface HF { id: string; city: string; tex: string; f: (x: number) => number; sub: (x: string) => string; tb: number[] }
/** functions of the main scene: all of them stay above the ground on [-6; 6]; every function has its own city */
const FS: HF[] = [
  { id: 'abs', city: 'buxoro', tex: 'y = \\abs{x}', f: Math.abs, sub: x => `\\abs{${x}}`, tb: [-4, -2, 0, 2, 4] },
  { id: 'lin', city: 'navoiy', tex: 'y = \\frac{1}{2}x + 3', f: x => x / 2 + 3, sub: x => `\\frac{1}{2} \\cdot ${/^[-−]/.test(x) ? `(${x})` : x} + 3`, tb: [-4, -2, 0, 2, 4] },
  { id: 'quad', city: 'samarqand', tex: 'y = \\frac{1}{6}x^2', f: x => x * x / 6, sub: x => `\\frac{1}{6} \\cdot ${/^[-−]/.test(x) ? `(${x})` : x}^2`, tb: [-6, -3, 0, 3, 6] },
  { id: 'sqrt', city: 'xiva', tex: 'y = 2\\sqrt{x}', f: x => x < 0 ? NaN : 2 * Math.sqrt(x), sub: x => `2\\sqrt{${x}}`, tb: [-1, 0, 1, 4, 6] },
  { id: 'cube', city: 'yangitosh', tex: 'y = \\frac{1}{72}x^3 + 3', f: x => x ** 3 / 72 + 3, sub: x => `\\frac{1}{72} \\cdot ${/^[-−]/.test(x) ? `(${x})` : x}^3 + 3`, tb: [-6, -3, 0, 3, 6] }
]

const IDS = FS.map(f => f.id)

function Hero({ pos }: { pos: (x: number, y: number, i: number) => void }) {
  const box = useRef<HTMLDivElement>(null), top = useRef<HTMLDivElement>(null), low = useRef<HTMLDivElement>(null), api = useRef<{ setF(n: HF): void; tag(a: string, b: string): void; night(k: boolean): void; dispose(): void } | null>(null)
  const [fi, setF] = useState(0), [mode, setMode] = useState<'' | 'on' | 'flat'>(''), [dark, setDark] = useState(false), [wait, setWait] = useState(false), cur = useRef(0); cur.current = fi
  useEffect(() => {
    let dead = false, last = 0, lx = 9
    /* the street stands under the first screen: its scene is loaded when the reader comes near */
    const near = new Promise<void>(r => { const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { o.disconnect(); r() } }, { rootMargin: '500px 0px' }); o.observe(box.current!) })
    near.then(() => setTimeout(() => { if (!dead) setWait(true) }, 450))      /* until the scene is ready the same street stands here as a picture, Iks can already be moved */
    near.then(() => dead ? new Promise<never>(() => { /* gone */ }) : import('../three/hero')).then(async m => {
      if (dead || !box.current) return; if (!(await import('../three/stage')).hasGL()) { setMode('flat'); return }
      const free = () => { const q = box.current!.getBoundingClientRect(); return { t: top.current!.getBoundingClientRect().bottom - q.top, b: low.current!.getBoundingClientRect().top - q.top - 2 } }
      await settled(); if (dead || !box.current) return; const h = await m.mountHero(box.current, (x, y) => { const q = Math.round(x * 10) / 10; if (q === lx) return; const n = performance.now(); if (n - last < 70) return; last = n; lx = q; const v = FS[cur.current].f(q); api.current?.tag(`x = ${nf(q, 1)}`, isFinite(y) ? `y = ${nf(v, 1)}` : ''); pos(q, v, cur.current) }, free)
      if (dead) { h.dispose(); return } api.current = h; h.setF(FS[cur.current]); setMode('on')
    }).catch(() => { if (!dead) setMode('flat') })
    return () => { dead = true; api.current?.dispose(); api.current = null }
  }, [])
  useEffect(() => { if (mode !== 'on' || !wait) return; const t = setTimeout(() => setWait(false), 900); return () => clearTimeout(t) }, [mode, wait])
  const choose = (i: number) => { setF(i); api.current?.setF(FS[i]) }, pic = mode === 'flat' || wait
  const city = CITIES.find(c => c.id === FS[fi].city)!
  return <section class={'hero on-blue ' + (mode || (wait ? 'flat' : '')) + (dark ? ' night' : '')}>
    <div class="hero-c" ref={box} role="img" aria-label={tt('Tuyacha Iks o‘q bo‘ylab yuradi, laylak Igrek uning ustida uchadi. Orqasidagi har bir bino funksiyaning shu joydagi qiymatiga teng balandlikda', 'Верблюжонок Икс идёт по оси, аист Игрек летит над ним. Каждая башня за ними высотой в значение функции в этой точке')} />
    <div class="wrap hero-t" ref={top}><h2><span>{tt('Iks yuradi,', 'Икс идёт,')}</span> <span>{tt('Igrek uchadi,', 'Игрек летит,')}</span> <span>{tt('grafik yasaladi', 'строится график')}</span></h2>
      <div class="hero-r"><p class="lead"><R x={T_('Bu ko‘chada uy raqami $x$, uning balandligi esa $f(x)$. Boshqa funksiyani tanlang, butun ko‘cha qaytadan quriladi.', 'На этой улице номер дома — это $x$, а его высота — $f(x)$. Выберите другую функцию, и вся улица перестроится.')} /></p></div></div>
    {pic ? <StreetFlat ids={IDS} fi={fi} f={FS[fi].f} pos={pos} one={mode !== 'flat'} /> : null}{mode === 'flat' ? null : <button type="button" class="wm-d" aria-pressed={dark} onClick={() => { setDark(!dark); api.current?.night(!dark) }}><Icon n={dark ? 'sun' : 'moon'} />{dark ? tt('Kunduz', 'День') : tt('Tun', 'Ночь')}</button>}
    <div class="wrap hero-f"><div class="hero-d" ref={low}><p>{tt('Funksiyani tanlang, Iksni sudrang', 'Выберите функцию, потяните Икса')}</p><div class="chips" role="group" aria-label={tt('Funksiya', 'Функция')}>{FS.map((f, i) => <button type="button" key={f.id} class={'chip' + (i === fi ? ' on' : '')} ref={i === fi ? seen : undefined} aria-pressed={i === fi} onClick={() => choose(i)}><Fx f={f.tex} /></button>)}</div>
      <a class="hero-l" key={city.id} href={href(`shahar/${city.id}`)}>{t(city.n)}<Icon n="right" /></a></div></div>
  </section>
}

/** the same moment in four languages: words, table, formula, graph */
function Four({ x, y, i }: { x: number; y: number; i: number }) {
  const f = FS[i], ok = isFinite(y), X = nf(x, 1), Y = nf(y, 1), near = f.tb.reduce((a, b) => Math.abs(b - x) < Math.abs(a - x) ? b : a)
  return <section class="fl4 blue"><div class="wrap"><h2>{tt('Bir lahza, to‘rt til', 'Один момент на четырёх языках')}</h2><div class="fl4-g">
    <div class="f4 f4-w"><h3>{tt('So‘z', 'Слова')}</h3><p>{ok ? <>{tt('Iks turgan joy', 'Икс стоит в точке')} <b class="cx tn">{X}</b> {tt('Igrek uchgan balandlik', 'Игрек летит на высоте')} <b class="cy tn">{Y}</b></> : <span class="f4-no">{tt('Manfiy sonning kvadrat ildizi yo‘q: bu joyda uy qurilmaydi.', 'Корня из отрицательного числа нет: в этой точке дом не построить.')}</span>}</p></div>
    <div class="f4 f4-t"><h3>{tt('Jadval', 'Таблица')}</h3><table><tbody>{f.tb.map(q => <tr key={q} class={q === near ? 'hl' : ''}><th>{nf(q)}</th><td>{isFinite(f.f(q)) ? nf(f.f(q), 1) : '–'}</td></tr>)}</tbody></table></div>
    <div class="f4 f4-f"><h3>{tt('Formula', 'Формула')}</h3><p class="f4-a"><Fx f={f.tex} /></p><p class="f4-b">{ok ? <Fx f={`f(${X}) = ${f.sub(X)} ${Math.abs(y * 10 - Math.round(y * 10)) < 1e-6 ? '=' : '\\approx'} ${Y}`} /> : <><Fx f={`f(${X})`} />: {tt('qiymat yo‘q', 'значения нет')}</>}</p></div>
    <div class="f4 f4-g"><h3>{tt('Grafik', 'График')}</h3><div><Plot x={[-6.4, 6.4]} y={[-.9, 6.6]} mini maxH={210} step={[2, 2]} curves={[{ f: f.f, c: COL.main, w: 3.4 }]} segs={ok ? [{ a: [x, 0], b: [x, y], c: COL.saf, dash: '4 4' }] : []} pts={ok ? [{ x, y, c: COL.anor }] : []} label={tt('Grafik va Iks hozir turgan nuqta', 'График и точка, где сейчас Икс')} /></div></div>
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
const MiniBars = () => <div class="minibars" aria-hidden="true">{([[tt('Tushuncha', 'Понятия'), 84, '#2353f0'], [tt('Grafik', 'График'), 46, '#e4304f'], [tt('Model', 'Модель'), 70, '#00a3ab'], [tt('Tahlil', 'Анализ'), 58, '#cc8300']] as [string, number, string][]).map(([n, v, c]) => <div key={n}><span>{n}</span><i><b style={`width:${v}%;background:${c}`} /></i></div>)}<small>{tt('Namuna', 'Пример')}</small></div>

/** what the class sees on the board and on the phones */
const MiniQuiz = () => <div class="mq" aria-hidden="true"><div class="mq-b"><p><Fx f="y = 3x - 2" /><span>f(4) = ?</span></p><i class="q0"><b>▲</b>10</i><i class="q1"><b>◆</b>14</i><i class="q2"><b>●</b>12</i><i class="q3"><b>■</b>5</i></div><div class="mq-p"><i class="q0">▲</i><i class="q1">◆</i><i class="q2">●</i><i class="q3">■</i></div>{[tt('Tezkor Lola', 'Быстрая Лола'), tt('Kub Bek', 'Куб Бек'), tt('Parabola 9', 'Парабола 9')].map((n, i) => <span key={i} class={'mq-n n' + i}>{n}</span>)}</div>

function Modules() {
  const M: [string, string, string, preact.JSX.Element, string][] = [
    ['kviz', tt('Butun sinf uchun jonli viktorina', 'Живой квиз для всего класса'), tt('Ekranda QR-kod, telefonda taxallus va to‘rt rangli javob. Har savoldan keyin sinfda qaysi bog‘lanish uzilgani ko‘rinadi.', 'На экране QR-код, на телефоне ник и четыре цветных ответа. После каждого вопроса видно, какая связь порвалась в классе.'), <MiniQuiz />, 'm-q'],
    ['tezaurus', tt('Interaktiv tezaurus', 'Интерактивный тезаурус'), tt(`${C.length} tushuncha va ular orasidagi ${LINKS.length} bog‘lanish. Ta’rif, formula va grafikning bir xil qismi birga yonadi.`, `${C.length} понятий и ${LINKS.length} связей между ними. Одинаковые части определения, формулы и графика загораются вместе.`), <MiniMap />, 'm-t'],
    ['lab', tt('Dinamik vizualizator', 'Динамический визуализатор'), tt('O‘n to‘rtta simulyator: slayderni suring, grafik, jadval va formula bir vaqtda o‘zgaradi.', 'Четырнадцать симуляторов: двигаете ползунок, и график, таблица и формула меняются одновременно.'), <MiniPar />, 'm-v'],
    ['masalalar', tt('Hayotiy masalalar', 'Жизненные задачи'), tt('Orol dengizi, taksi narxi, telefon zaryadi: PISA uslubidagi topshiriqlar va raqamli daftarlar.', 'Аральское море, цена такси, заряд телефона: задания в стиле PISA и цифровые тетради.'), <img src="./img/city_moynoq_s.webp" alt="" loading="lazy" width="720" height="405" />, 'm-p'],
    ['diagnostika', tt('Diagnostika', 'Диагностика'), tt('To‘rt mezon bo‘yicha test. Natija ballni ham, uzilgan bog‘lanishlarni ham ko‘rsatadi.', 'Тест по четырём критериям. Результат показывает и балл, и разорванные связи.'), <MiniBars />, 'm-d']
  ]
  return <section class="sec"><div class="wrap"><div class="mods">{M.map(([p, n, d, v, c]) => <article key={p} class={'mod ' + c}><div class="mod-v">{v}</div><div class="mod-t"><h2><a href={href(p)}>{n}</a></h2><p>{d}</p></div></article>)}</div></div></section>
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

/** the guided tour: for a lesson, a seminar and the defence */
function TourBand() {
  return <section class="tourb on-blue"><img src="./img/night_samarqand.webp" alt="" loading="lazy" width="1440" height="810" /><div class="wrap"><h2>{tt('Platforma to‘rt daqiqada', 'Платформа за четыре минуты')}</h2><p class="lead">{tt('O‘n ikkita bekat, har birida qisqa izoh: dars, seminar va himoya uchun.', 'Двенадцать остановок с короткими подписями: для урока, семинара и защиты.')}</p><button type="button" class="btn lime big" onClick={() => stop(0)}><Icon n="play" />{tt('Ko‘rsatishni boshlash', 'Начать показ')}</button></div></section>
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
  return <><Dawn /><Hero pos={(x, y, i) => set({ x, y, i })} /><Four {...p} /><Modules /><Reel /><Ways /><Torn /><TourBand /><ForTeacher /></>
}
