import type { T } from '../i18n'
import type { PlotProps, ParC } from '../ui/plot'
import { nf, rng, shuffle } from '../math/fn'
import type { ErrId } from './errors'

/** Bank of tasks. Every wrong option is tied to one error of the error map.
 *  Number sets 0-2 belong to the control variants A, B, C; sets 3-5 are used only for training. */
export type Crit = 'c' | 'g' | 'm' | 'a'
export type CityId = 'toshkent' | 'andijon' | 'navoiy' | 'beruniy' | 'buxoro' | 'xiva' | 'samarqand' | 'yangitosh' | 'moynoq'
export type Tab = [(string | number)[], (string | number)[]]
export interface Opt { x?: T | string; table?: Tab; plot?: PlotProps; ok?: true; e?: ErrId }
export interface Q { q: T; plot?: PlotProps; table?: Tab; opts: Opt[]; hint: T; why: T }
export interface Item { id: string; city: CityId; crit: Crit; n: number; make: (v: number) => Q }

const L = (uz: string, ru: string): T => ({ uz, ru })
const E = (x: T | string, e: ErrId): Opt => ({ x, e }), OK = (x: T | string): Opt => ({ x, ok: true })
const items: Item[] = []
function add<S>(id: string, city: CityId, crit: Crit, sets: S[], make: (s: S) => Q) { items.push({ id, city, crit, n: sets.length, make: v => make(sets[v % sets.length]) }) }

/* ---- text of formulas ---- */
const n = (x: number) => nf(x).replace('−', '-')
export const ln = (k: number, b = 0, v = 'x') => `${k === 1 ? '' : k === -1 ? '-' : n(k)}${k ? v : ''}${b ? (k ? (b > 0 ? ' + ' : ' - ') + n(Math.abs(b)) : n(b)) : k ? '' : '0'}`
const sh = (m: number) => m === 0 ? 'x' : `x ${m > 0 ? '-' : '+'} ${n(Math.abs(m))}`
const pm = (c: number) => c === 0 ? '' : ` ${c > 0 ? '+' : '-'} ${n(Math.abs(c))}`

/* ---- small pictures ---- */
type F = (x: number) => number
const mini = (f: F, r = 5, o: Partial<PlotProps> = {}): PlotProps => ({ x: [-r, r], y: [-r, r], curves: [{ f }], mini: true, step: [1, 1], numX: x => Math.abs(x) === 1 || x % 2 === 0 && r < 7 ? nf(x) : '', numY: x => Math.abs(x) === 1 || x % 2 === 0 && r < 7 ? nf(x) : '', ...o })
const shape = (pc: ParC): PlotProps => ({ x: [-4, 4], y: [-4, 4], pc: [pc], mini: true, step: [1, 1], numX: () => '', numY: () => '' })
/** piecewise linear function through the points */
export const pl = (p: [number, number][]): F => x => { for (let i = 1; i < p.length; i++) if (x >= p[i - 1][0] - 1e-9 && x <= p[i][0] + 1e-9) { const [a, b] = [p[i - 1], p[i]]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]) } return NaN }
/** smooth curve through the points (monotone cubic) */
export const smooth = (p: [number, number][]): F => {
  const k = p.length, d = p.slice(1).map((q, i) => (q[1] - p[i][1]) / (q[0] - p[i][0])), m = p.map((_, i) => i === 0 ? d[0] : i === k - 1 ? d[k - 2] : d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2)
  return x => { for (let i = 0; i < k - 1; i++) if (x >= p[i][0] - 1e-9 && x <= p[i + 1][0] + 1e-9) { const h = p[i + 1][0] - p[i][0], t = (x - p[i][0]) / h; return p[i][1] * (1 + 2 * t) * (1 - t) ** 2 + h * m[i] * t * (1 - t) ** 2 + p[i + 1][1] * t * t * (3 - 2 * t) + h * m[i + 1] * t * t * (t - 1) } return NaN }
}

/* ======================= TOSHKENT: what a function is ======================= */
add<[Tab, Tab, Tab, Tab, number]>('T1', 'toshkent', 'c', [
  [[[1, 2, 2, 3], [4, 5, 7, 8]], [[1, 2, 3, 4], [3, 3, 3, 3]], [['−2', '−1', 1, 2], [4, 1, 1, 4]], [[1, 2, 3, 4], [5, 1, 7, 2]], 2],
  [[[3, 4, 4, 6], [1, 2, 5, 7]], [[2, 3, 4, 5], [6, 6, 6, 6]], [['−3', '−1', 1, 3], [9, 1, 1, 9]], [[2, 4, 6, 8], [3, 9, 1, 4]], 4],
  [[[0, 5, 5, 7], [2, 3, 6, 9]], [[1, 3, 5, 7], [2, 2, 2, 2]], [['−4', '−2', 2, 4], [8, 2, 2, 8]], [[1, 3, 5, 7], [8, 2, 6, 1]], 5],
  [[[1, 1, 2, 3], [2, 4, 6, 8]], [[1, 2, 3, 4], [5, 5, 5, 5]], [['−5', '−1', 1, 5], [25, 1, 1, 25]], [[1, 2, 3, 4], [9, 4, 6, 1]], 1],
  [[[2, 4, 6, 6], [1, 3, 5, 9]], [[0, 1, 2, 3], [7, 7, 7, 7]], [['−2', '−1', 1, 2], [8, 2, 2, 8]], [[5, 6, 7, 8], [2, 7, 3, 1]], 6],
  [[[3, 3, 5, 7], [6, 8, 1, 2]], [[4, 5, 6, 7], [1, 1, 1, 1]], [['−3', '−2', 2, 3], [9, 4, 4, 9]], [[1, 3, 4, 9], [6, 2, 8, 5]], 3]
], ([bad, cst, sym, any, d]) => ({
  q: L('Qaysi jadvalda $y$ o‘zgaruvchi $x$ ning funksiyasi **bo‘la olmaydi**?', 'В какой таблице $y$ **не может быть** функцией от $x$?'),
  opts: [{ table: bad, ok: true }, { table: cst, e: 'E2' }, { table: sym, e: 'E4' }, { table: any, e: 'E1' }],
  hint: L('Har bir jadvalda bir xil $x$ ikki marta uchraydimi? Uchrasa, $y$ lari ham bir xilmi?', 'Есть ли в таблице одинаковые $x$? Если есть, одинаковы ли их $y$?'),
  why: L(`$x = ${d}$ ikki marta uchraydi va unga ikki xil $y$ mos kelgan. Boshqa jadvallarda har bir $x$ ga bitta $y$ to‘g‘ri keladi.`, `$x = ${d}$ встречается дважды, и ему соответствуют два разных $y$. В остальных таблицах каждому $x$ отвечает один $y$.`)
}))

const circ = (r: number, cx = 0, cy = 0, ry = r): ParC => ({ x: t => cx + r * Math.cos(t), y: t => cy + ry * Math.sin(t), a: 0, b: Math.PI * 2 })
const side = (k: number, c: number): ParC => ({ x: t => k * t * t + c, y: t => t, a: -3.4, b: 3.4 })
const wavy = (k: number): ParC => ({ x: t => k * Math.sin(t * 1.5), y: t => t, a: -3.6, b: 3.6 })
const curve = (f: F, a = -3.6, b = 3.6): ParC => ({ x: t => t, y: f, a, b })
add<[ParC, ParC, ParC]>('T2', 'toshkent', 'g', [
  [curve(pl([[-3.6, -2], [-1, 2.4], [1, -1], [3.6, 3]])), circ(2.6), side(.6, -2)],
  [curve(t => 2 * Math.sin(t * 1.4) + .4), circ(3, 0, 0, 1.8), { x: t => 1.2 * Math.abs(t) - 2.2, y: t => t, a: -3.4, b: 3.4 }],
  [curve(smooth([[-3.6, 3], [-1.6, -1.8], [1, 1.6], [3.6, .6]])), wavy(2), circ(2.2, .6, -.4)],
  [curve(pl([[-3.6, 1], [-1.5, 1], [.5, -2.4], [3.6, 2.6]])), side(-.5, 2.6), circ(2, -.8, .8)],
  [curve(t => .35 * t * t * Math.sign(t) + .5), circ(1.8, 1, 0, 3), wavy(1.6)],
  [curve(smooth([[-3.6, -3], [-2, 2], [.4, 2], [2, -1], [3.6, 3]])), side(.45, -1), circ(2.8, 0, .3, 2)]
], ([good, b1, b2]) => ({
  q: L('Qaysi chiziq funksiya grafigi bo‘la oladi?', 'Какая линия может быть графиком функции?'),
  opts: [{ plot: shape(good), ok: true }, { plot: shape(b1), e: 'E3' }, { plot: shape(b2), e: 'E3' }, E(L('Hech qaysisi: formulasi berilmagan', 'Никакая: формула не дана'), 'E1')],
  hint: L('Xayolan vertikal chiziq o‘tkazing. U egri chiziqni necha nuqtada kesadi?', 'Мысленно проведите вертикальную прямую. Во скольких точках она пересечёт линию?'),
  why: L('Faqat shu chiziqni har qanday vertikal to‘g‘ri chiziq ko‘pi bilan bitta nuqtada kesadi, demak har bir $x$ ga bitta $y$ mos keladi. Formula berilishi shart emas.', 'Только эту линию любая вертикальная прямая пересекает не более чем в одной точке, значит, каждому $x$ отвечает один $y$. Формула для этого не нужна.')
}))

add<[number, number, number]>('T3', 'toshkent', 'c', [[3, -1, 2], [2, -1, 3], [4, -2, 2], [5, -3, 2], [2, -4, 6], [3, -2, 4]], ([k, b, a]) => {
  const inv = (a - b) / k
  return {
    q: L(`$f(x) = ${ln(k, b)}$ berilgan. $f(${a})$ ni toping.`, `Дано: $f(x) = ${ln(k, b)}$. Найдите $f(${a})$.`),
    opts: [OK(`$${n(k * a + b)}$`), E(`$${ln(k * a, b * a)}$`, 'E8'), E(`$${n(inv)}$`, 'E7'), E(`$${n(k * a - b)}$`, 'E14')],
    hint: L(`$x$ o‘rniga ${a} qo‘ying va hisoblang.`, `Подставьте ${a} вместо $x$ и вычислите.`),
    why: L(`$f(${a}) = ${k} \\cdot ${a} ${pm(b).trim()} = ${n(k * a + b)}$. Bu yerda $f$ ko‘paytiruvchi emas, qoidaning nomi.`, `$f(${a}) = ${k} \\cdot ${a} ${pm(b).trim()} = ${n(k * a + b)}$. Здесь $f$ не множитель, а имя правила.`)
  }
})

add<[number, number, [number, number][], number, number]>('T4', 'toshkent', 'g', [
  [2, 3, [[-4, -1], [-2, -3], [0, 1], [2, 3], [4, 2.5]], 1, -3], [3, 1, [[-4, 1], [-3, -1], [0, -1], [2, 3], [3, 1], [4, 0]], 2, -1], [2, -1, [[-4, 0], [-3, 2], [-2, 1], [0, 0], [2, -1], [4, 1]], -3, 1],
  [1, 3, [[-4, -1], [-1, -3], [0, 1], [1, 3], [2, 4], [4, 2]], 0, -3], [3, -2, [[-4, 1], [-3, 2], [-1, 0], [1, 3], [3, -2], [4, -1]], 1, 2], [2, 1, [[-4, 1], [-2, -1], [0, 2], [2, 1], [4, -2]], 0, -1]
], ([a, y, p, swap, neg]) => ({
  q: L(`Rasmda $y = f(x)$ grafigi. $f(${a})$ ni toping.`, `На рисунке изображён график $y = f(x)$. Найдите $f(${a})$.`),
  plot: { x: [-4.5, 4.5], y: [-4, 4.5], curves: [{ f: pl(p) }], step: [1, 1], maxH: 300 },
  opts: [OK(`$${n(y)}$`), E(`$${n(swap)}$`, 'E7'), E(`$${n(neg)}$`, 'E14'), E(L('Topib bo‘lmaydi: formula yo‘q', 'Найти нельзя: нет формулы'), 'E1')],
  hint: L(`Avval $Ox$ o‘qida ${a} ni toping, keyin grafikgacha ko‘tariling yoki tushing.`, `Сначала найдите ${a} на оси $Ox$, затем поднимитесь или опуститесь до графика.`),
  why: L(`$x = ${a}$ dan grafikka chiqamiz: nuqta $(${a}; ${n(y)})$, demak $f(${a}) = ${n(y)}$.`, `От $x = ${a}$ идём к графику: точка $(${a}; ${n(y)})$, значит, $f(${a}) = ${n(y)}$.`)
}))

add<number>('T5', 'toshkent', 'a', [3, -2, 5, 4, -1, 6], c => ({
  q: L(`Iks istalgan joyda tursa ham, Igrek ${nf(c)} ${c < 0 ? '(suv ostida)' : ''} balandlikda: $y = ${n(c)}$. Qaysi fikr to‘g‘ri?`, `Где бы ни стоял Икс, высота Игрека одна и та же: $y = ${n(c)}$. Какое утверждение верно?`),
  opts: [OK(L('Bu funksiya: har bir $x$ ga bitta qiymat mos keladi', 'Это функция: каждому $x$ соответствует одно значение')), E(L('Funksiya emas: $y$ o‘zgarmayapti', 'Не функция: $y$ не меняется'), 'E2'), E(L('Funksiya emas: formulada $x$ yo‘q', 'Не функция: в формуле нет $x$'), 'E1'), E(L('Funksiya emas: bitta $y$ ga ko‘p $x$ mos keladi', 'Не функция: одному $y$ отвечает много $x$'), 'E4')],
  hint: L('Ta’rifni so‘zma-so‘z tekshiring: har bir $x$ ga nechta $y$ mos keldi?', 'Проверьте определение дословно: сколько $y$ соответствует каждому $x$?'),
  why: L('Har bir $x$ ga aynan bitta $y$ mos keladi, ta’rif shuni talab qiladi. Bu o‘zgarmas funksiya, grafigi $Ox$ ga parallel.', 'Каждому $x$ соответствует ровно один $y$, этого и требует определение. Это постоянная функция, её график параллелен $Ox$.')
}))

const MUL_UZ: Record<number, string> = { 2: 'ikkiga', 3: 'uchga', 4: 'to‘rtga', 5: 'beshga', 6: 'oltiga', 7: 'yettiga' }
add<[number, number]>('T6', 'toshkent', 'm', [[2, 3], [3, 5], [4, 1], [5, 2], [6, 5], [7, 4]], ([k, b]) => ({
  q: L(`Qoida: «$x$ sonini ${MUL_UZ[k]} ko‘paytiring va natijadan ${b} ni ayiring». Formulasi qaysi?`, `Правило: «число $x$ умножьте на ${k} и из результата вычтите ${b}». Какая формула ему отвечает?`),
  opts: [OK(`$y = ${ln(k, -b)}$`), E(`$y = ${ln(-b, k)}$`, 'E9'), E(`$y = ${ln(k, b)}$`, 'E14'), E(`$x = ${k}y - ${b}$`, 'E7')],
  hint: L('Oddiy son bilan tekshiring: $x = 10$ bo‘lsa, qoida nechani beradi?', 'Проверьте на простом числе: что даёт правило при $x = 10$?'),
  why: L(`$x = 10$ da qoida $${k} \\cdot 10 - ${b} = ${k * 10 - b}$ ni beradi. Faqat $y = ${ln(k, -b)}$ shu javobni qaytaradi.`, `При $x = 10$ правило даёт $${k} \\cdot 10 - ${b} = ${k * 10 - b}$. Такой ответ возвращает только $y = ${ln(k, -b)}$.`)
}))

add<[number, number]>('T7', 'toshkent', 'g', [[3, -2], [-1, 4], [-4, 2], [2, -3], [-3, 1], [4, -1]], ([a, b]) => {
  const r = rng(Math.abs(a * 31 + b * 7) + 3), pts = shuffle([[a, b], [b, a], [-a, -b], [a, -b]], r), nm = ['K', 'L', 'M', 'N'], w = (x: number, y: number) => nm[pts.findIndex(q => q[0] === x && q[1] === y)]
  return {
    q: L(`$(${n(a)}; ${n(b)})$ nuqta rasmda qaysi harf bilan belgilangan?`, `Какой буквой на рисунке обозначена точка $(${n(a)}; ${n(b)})$?`),
    plot: { x: [-5, 5], y: [-5, 5], step: [1, 1], pts: pts.map((q, i) => ({ x: q[0], y: q[1], label: nm[i], c: '#2353f0' })), maxH: 320, ratio: .8 },
    opts: [OK(w(a, b)), E(w(b, a), 'E7'), E(w(-a, -b), 'E14'), E(w(a, -b), 'E14')],
    hint: L('Birinchi son $Ox$ bo‘yicha, ikkinchisi $Oy$ bo‘yicha.', 'Первое число откладывают по $Ox$, второе — по $Oy$.'),
    why: L(`Avval $Ox$ bo‘yicha ${nf(a)} ga boramiz, keyin $Oy$ bo‘yicha ${nf(b)} ga. Bu ${w(a, b)} nuqta.`, `Сначала идём по $Ox$ к ${nf(a)}, затем по $Oy$ к ${nf(b)}. Это точка ${w(a, b)}.`)
  }
})

add<[number, number]>('T8', 'toshkent', 'a', [[2, 4], [3, 9], [5, 25], [4, 16], [1, 1], [6, 36]], ([a, b]) => ({
  q: L(`$y = x^2$ da $x = ${a}$ va $x = -${a}$ bir xil $y = ${b}$ ni beradi. Bundan qanday xulosa chiqadi?`, `Для $y = x^2$ числа $x = ${a}$ и $x = -${a}$ дают одно и то же $y = ${b}$. Какой вывод верен?`),
  opts: [OK(L('Bu funksiya: har bir $x$ ga bitta $y$ mos keladi', 'Это функция: каждому $x$ соответствует один $y$')), E(L(`Funksiya emas: ${b} ga ikkita $x$ mos keldi`, `Не функция: числу ${b} отвечают два $x$`), 'E4'), E(L('Har qanday jadval va chiziq funksiya bo‘ladi, tekshirish shart emas', 'Любая таблица и любая линия задают функцию, проверять не нужно'), 'E3'), E(L('Bu funksiya, lekin faqat formulasi bo‘lgani uchun', 'Это функция, но только потому, что есть формула'), 'E1')],
  hint: L('Ta’rif qaysi tomondan yagonalikni talab qiladi: $x$ danmi yoki $y$ danmi?', 'Где определение требует единственности: для $x$ или для $y$?'),
  why: L('Ta’rif har bir $x$ ga bitta $y$ mos kelishini talab qiladi. Turli $x$ larda qiymat takrorlanishi mumkin.', 'Определение требует, чтобы каждому $x$ отвечал один $y$. Значения при разных $x$ могут повторяться.')
}))

add<[number, number]>('T9', 'toshkent', 'c', [[3, 7], [2, 9], [4, 1], [5, 8], [6, 2], [1, 6]], ([a, b]) => ({
  q: L(`$f(${a}) = ${b}$ yozuvi nimani bildiradi?`, `Что означает запись $f(${a}) = ${b}$?`),
  opts: [OK(L(`$x = ${a}$ bo‘lganda $y = ${b}$`, `при $x = ${a}$ значение $y = ${b}$`)), E(L(`$f$ ni ${a} ga ko‘paytirsak, ${b} chiqadi`, `если $f$ умножить на ${a}, получится ${b}`), 'E8'), E(L(`$x = ${b}$ bo‘lganda $y = ${a}$`, `при $x = ${b}$ значение $y = ${a}$`), 'E7'), E(L('Formula bo‘lmasa, hech nimani', 'Без формулы ничего не означает'), 'E1')],
  hint: L('Qavs ichida mashinaga berilgan son turadi.', 'В скобках стоит число, которое дали машине.'),
  why: L(`Qavs ichidagi ${a} — bu argument, tenglikdan keyingi ${b} — bu qiymat. Grafikda bu $(${a}; ${b})$ nuqta.`, `Число ${a} в скобках — это аргумент, ${b} после знака равенства — значение. На графике это точка $(${a}; ${b})$.`)
}))

/* ======================= MARG'ILON: y = kx ======================= */
add<[number, number[]]>('M1', 'andijon', 'm', [[3, [2, 3, 5]], [4, [2, 3, 6]], [5, [2, 4, 7]], [6, [2, 3, 4]], [3, [4, 5, 8]], [7, [2, 3, 5]]], ([k, xs]) => ({
  q: L('Jadval to‘g‘ri proporsionallikni beradi. Formulasi qaysi?', 'Таблица задаёт прямую пропорциональность. Какая у неё формула?'), table: [xs, xs.map(x => k * x)],
  opts: [OK(`$y = ${k}x$`), E(`$y = x + ${k}$`, 'E9'), E(`$y = \\frac{x}{${k}}$`, 'E7'), E(`$y = -${k}x$`, 'E14')],
  hint: L('Har bir ustunda $y : x$ ni hisoblang.', 'Вычислите $y : x$ в каждом столбце.'),
  why: L(`Har bir ustunda $y : x = ${k}$, demak $y = ${k}x$.`, `В каждом столбце $y : x = ${k}$, значит, $y = ${k}x$.`)
}))

add<[number[], number[], string[]]>('M2', 'andijon', 'a', [
  [[40, 25, 10], [3, 6, 10], ['RGB', 'Neon', 'Eko']], [[50, 20, 12], [2, 7, 9], ['Smart', 'RGB', 'Mini']], [[45, 24, 9], [3, 7, 10], ['Neon', 'Mini', 'Eko']],
  [[60, 30, 15], [2, 5, 9], ['Smart', 'Neon', 'Eko']], [[36, 21, 8], [3, 7, 10], ['RGB', 'Mini', 'Eko']], [[55, 26, 14], [2, 6, 10], ['Neon', 'RGB', 'Mini']]
], ([k, m, nm]) => ({
  q: L('Grafikda uch xil LED lentaning narxi uzunligiga qarab ko‘rsatilgan (ming so‘m). Qaysi lentaning 1 metri eng qimmat?', 'На графике показана стоимость трёх светодиодных лент в зависимости от длины (тыс. сумов). У какой ленты 1 метр самый дорогой?'),
  plot: { x: [0, 11.5], y: [0, 190], ratio: .62, lx: 'm', ly: L('ming so‘m', 'тыс. сумов'), curves: k.map((q, i) => ({ f: x => q * x, to: m[i], c: ['#2353f0', '#e4304f', '#00a3ab'][i] })), pts: k.map((q, i) => ({ x: m[i], y: q * m[i], c: ['#2353f0', '#e4304f', '#00a3ab'][i], label: nm[i], dx: i === 2 ? -4 : 9, dy: i === 2 ? -12 : -8 })), maxH: 300 },
  opts: [OK(nm[0]), E(L(`${nm[1]}: uning nuqtasi eng baland`, `${nm[1]}: её точка выше всех`), 'E6'), E(L(`${nm[2]}: uning chizig‘i eng uzun`, `${nm[2]}: её линия самая длинная`), 'E5'), E(L('Aniqlab bo‘lmaydi: formula yo‘q', 'Определить нельзя: нет формулы'), 'E1')],
  hint: L('1 metr narxini solishtiring: $x = 1$ da qaysi chiziq balandroq?', 'Сравните цену одного метра: какая линия выше при $x = 1$?'),
  why: L(`1 metr narxini chiziqning tikligi ko‘rsatadi. ${nm[0]} chizig‘i eng tik: metri ${k[0]} ming so‘m.`, `Цену метра показывает крутизна линии. У «${nm[0]}» линия самая крутая: ${k[0]} тыс. сумов за метр.`)
}))

add<number>('M3', 'andijon', 'g', [-2, -3, -4, -2, -3, -1.5], k => ({
  q: L(`Qaysi rasmda $y = ${n(k)}x$ grafigi?`, `На каком рисунке график $y = ${n(k)}x$?`),
  opts: [{ plot: mini(x => k * x), ok: true }, { plot: mini(x => -k * x), e: 'E14' }, { plot: mini(x => x + k), e: 'E9' }, { plot: mini(x => x / k), e: 'E7' }],
  hint: L('$x = 1$ qo‘ying: grafik qaysi nuqtadan o‘tishi kerak?', 'Подставьте $x = 1$: через какую точку должен пройти график?'),
  why: L(`Grafik $(0; 0)$ va $(1; ${n(k)})$ nuqtalardan o‘tadi. $k < 0$, demak chiziq pastga tushadi.`, `График проходит через $(0; 0)$ и $(1; ${n(k)})$. Так как $k < 0$, прямая опускается.`)
}))

add<[number, number]>('M4', 'andijon', 'a', [[4, 3], [5, 2], [3, 4], [6, 3], [2, 5], [7, 2]], ([k, t]) => ({
  q: L(`$y = ${k}x$. $x$ ni ${t} marta orttirdik. $y$ qanday o‘zgaradi?`, `$y = ${k}x$. Значение $x$ увеличили в ${t} ${t > 4 ? 'раз' : 'раза'}. Как изменится $y$?`),
  opts: [OK(L(`${t} marta ortadi`, `увеличится в ${t} ${t > 4 ? 'раз' : 'раза'}`)), E(L(`${t} ga ortadi`, `увеличится на ${t}`), 'E9'), E(L('O‘zgarmaydi: $k$ o‘sha-o‘sha', 'Не изменится: $k$ то же самое'), 'E6'), E(L('Aytib bo‘lmaydi: $x$ ning qiymati berilmagan', 'Сказать нельзя: значение $x$ не дано'), 'E1')],
  hint: L(`$x = 2$ va $x = ${2 * t}$ uchun $y$ ni hisoblab solishtiring.`, `Вычислите $y$ при $x = 2$ и $x = ${2 * t}$ и сравните.`),
  why: L(`$${k} \\cdot (${t}x) = ${t} \\cdot (${k}x)$. To‘g‘ri proporsionallikda ikkala miqdor bir xil marta ortadi.`, `$${k} \\cdot (${t}x) = ${t} \\cdot (${k}x)$. При прямой пропорциональности обе величины растут в одинаковое число раз.`)
}))

add<number>('M5', 'andijon', 'c', [4, 5, 3, 6, 2, 7], a => ({
  q: L('Qaysi formula **to‘g‘ri proporsionallikni** beradi?', 'Какая формула задаёт **прямую пропорциональность**?'),
  opts: [OK(`$y = \\frac{x}{${a}}$`), E(`$y = x + ${a}$`, 'E9'), E(`$y = \\frac{${a}}{x}$`, 'E11'), E(`$y = ${a}x + 1$`, 'E10')],
  hint: L('$y = kx$ ko‘rinishini qidiring. $k$ kasr ham bo‘lishi mumkin.', 'Ищите вид $y = kx$. Число $k$ может быть и дробным.'),
  why: L(`$y = \\frac{x}{${a}} = \\frac{1}{${a}} \\cdot x$, bunda $k = \\frac{1}{${a}}$. Grafigi koordinatalar boshidan o‘tadi.`, `$y = \\frac{x}{${a}} = \\frac{1}{${a}} \\cdot x$, здесь $k = \\frac{1}{${a}}$. График проходит через начало координат.`)
}))

/* ======================= RABOTI MALIK: y = kx + b ======================= */
add<[number, number]>('R1', 'navoiy', 'g', [[2, -3], [3, -2], [2, -4], [1, -3], [3, -4], [2, -1]], ([k, b]) => ({
  q: L(`Qaysi rasmda $y = ${ln(k, b)}$ grafigi?`, `На каком рисунке график $y = ${ln(k, b)}$?`),
  opts: [{ plot: mini(x => k * x + b), ok: true }, { plot: mini(x => b * x + k), e: 'E9' }, { plot: mini(x => k * x - b), e: 'E14' }, { plot: mini(x => -k * x + b), e: 'E14' }],
  hint: L('Avval $x = 0$ da $y$ ni toping, keyin $x = 1$ da.', 'Сначала найдите $y$ при $x = 0$, затем при $x = 1$.'),
  why: L(`Grafik $(0; ${n(b)})$ va $(1; ${n(k + b)})$ nuqtalardan o‘tadi: $b = ${n(b)}$ boshlanish, $k = ${k}$ qadam.`, `График проходит через $(0; ${n(b)})$ и $(1; ${n(k + b)})$: $b = ${n(b)}$ задаёт начало, $k = ${k}$ задаёт шаг.`)
}))

add<[number, number]>('R2', 'navoiy', 'm', [[20, 5], [30, 4], [15, 6], [25, 5], [12, 4], [40, 6]], ([b, k]) => ({
  q: L(`Tadqiqot roveri tunni bazadan ${b} km uzoqda o‘tkazdi. Ertalab u yana soatiga ${k} km tezlikda uzoqlasha boshladi. $t$ soatdan keyin bazagacha masofa $s$ qancha?`, `Исследовательский ровер ночевал в ${b} км от базы. Утром он продолжил удаляться со скоростью ${k} км/ч. Каким будет расстояние $s$ до базы через $t$ часов?`),
  opts: [OK(`$s = ${k}t + ${b}$`), E(`$s = ${b}t + ${k}$`, 'E9'), E(`$s = ${b} - ${k}t$`, 'E14'), E(`$s = ${b + k}t$`, 'E10')],
  hint: L('$t = 0$ da masofa qancha? Har soatda qancha qo‘shiladi?', 'Каково расстояние при $t = 0$? Сколько добавляется каждый час?'),
  why: L(`Boshida ${b} km, har soatda ${k} km qo‘shiladi: $s = ${k}t + ${b}$. $t = 0$ da $s = ${b}$, $t = 1$ da $s = ${b + k}$.`, `В начале ${b} км, каждый час добавляется ${k} км: $s = ${k}t + ${b}$. При $t = 0$ $s = ${b}$, при $t = 1$ $s = ${b + k}$.`)
}))

add<[number, number, number, number, number]>('R3', 'navoiy', 'g', [[3, 5, 12, 8, 20], [2, 5, 10, 8, 22], [4, 6, 16, 9, 25], [2, 4, 8, 7, 20], [3, 6, 15, 8, 23], [4, 7, 14, 9, 20]], ([a, b, h, e, top]) => ({
  q: L(`Grafikda rover bosib o‘tgan yo‘l $s$ (km) vaqt $t$ (soat) ga qarab ko‘rsatilgan. $t = ${a}$ dan $t = ${b}$ gacha nima bo‘ldi?`, `График показывает путь ровера $s$ (км) в зависимости от времени $t$ (ч). Что происходило с $t = ${a}$ до $t = ${b}$?`),
  plot: { x: [0, 10], y: [0, 28], ratio: .55, curves: [{ f: pl([[0, 0], [a, h], [b, h], [e, top]]) }], lx: 't', ly: 's', step: [1, 4], maxH: 290 },
  opts: [OK(L('Rover to‘xtab turdi', 'Ровер стоял на месте')), E(L('Rover tekis yo‘lda yurdi', 'Ровер ехал по ровной дороге'), 'E5'), E(L('Rover o‘zgarmas tezlikda yurdi', 'Ровер ехал с постоянной скоростью'), 'E6'), E(L(`Rover bir zumda ${b - a} km yurib qo‘ydi`, `Ровер мгновенно проехал ${b - a} км`), 'E7')],
  hint: L('Shu oraliqda qaysi miqdor o‘zgardi, qaysi biri o‘zgarmadi?', 'Какая величина на этом участке менялась, а какая нет?'),
  why: L(`Vaqt ${b - a} soat o‘tdi, yo‘l esa ${h} km bo‘lib qolaverdi. Demak, rover yurmagan.`, `Прошло ${b - a} ч, а путь остался равен ${h} км. Значит, ровер не двигался.`)
}))

add<[number, number, number, number]>('R4', 'navoiy', 'a', [[12, 2, 0, 5], [15, 1, 3, 4], [10, 3, 0, 6], [14, 2, 2, 5], [16, 1, 0, 5], [11, 2, 1, 6]], ([b1, k1, b2, k2]) => ({
  q: L('Ikki roverning yo‘li grafikda berilgan. $t = 1$ soatda qaysi rover **tezroq** yuryapti?', 'На графике показан путь двух роверов. Какой ровер в момент $t = 1$ ч едет **быстрее**?'),
  plot: { x: [0, 6.5], y: [0, 30], ratio: .58, lx: 't', ly: 's', step: [1, 5], maxH: 300, curves: [{ f: x => k1 * x + b1, c: '#cc8300', to: 6 }, { f: x => k2 * x + b2, to: 4.6 }], pts: [{ x: 6, y: k1 * 6 + b1, c: '#cc8300', label: 'I', dx: -4, dy: -12 }, { x: 4.6, y: k2 * 4.6 + b2, c: '#2353f0', label: 'II', dx: 9, dy: 0 }], segs: [{ a: [1, 0], b: [1, 30], dash: '5 5' }] },
  opts: [OK(L('II: uning chizig‘i tikroq', 'II: его линия круче')), E(L('I: uning nuqtasi balandroq', 'I: его точка выше'), 'E6'), E(L('I: uning chizig‘i uzunroq', 'I: его линия длиннее'), 'E5'), E(L('Aniqlab bo‘lmaydi: formula berilmagan', 'Определить нельзя: формулы не даны'), 'E1')],
  hint: L('Bir soatda har bir rover necha km yuradi?', 'Сколько километров проезжает каждый ровер за один час?'),
  why: L(`Tezlik — bu tiklik: I rover soatiga ${k1} km, II rover ${k2} km yuradi. Balandroq nuqta faqat «uzoqroqda» degani.`, `Скорость — это крутизна: ровер I проезжает ${k1} км за час, ровер II — ${k2} км. Более высокая точка означает только «дальше».`)
}))

add<[number, number]>('R5', 'navoiy', 'c', [[2000, 5000], [2500, 6000], [3000, 8000], [1800, 4000], [2200, 7000], [2800, 9000]], ([k, b]) => ({
  q: L(`Taksi narxi $y = ${k}x + ${b}$ (so‘m), $x$ bosib o‘tilgan yo‘l (km). ${nf(b)} soni nimani bildiradi?`, `Стоимость такси $y = ${k}x + ${b}$ (сумов), $x$ — это путь в километрах. Что означает число ${nf(b)}?`),
  opts: [OK(L('Mashina yurmasidan oldingi to‘lovni', 'Плату до начала движения')), E(L('1 km yo‘l narxini', 'Цену одного километра'), 'E9'), E(L('Yo‘l uzunligini', 'Длину пути'), 'E7'), E(L('Chegirmani: u narxdan ayiriladi', 'Скидку: она вычитается из цены'), 'E14')],
  hint: L('$x = 0$ qo‘ying.', 'Подставьте $x = 0$.'),
  why: L(`$x = 0$ da $y = ${b}$: mashina hali yurmagan, to‘lov esa bor. 1 km narxi ${k} so‘m.`, `При $x = 0$ $y = ${b}$: машина ещё не ехала, а плата уже есть. Цена километра — ${k} сумов.`)
}))

const spd = (d: number): F => x => 6 + d * Math.cos((x - 5) * Math.PI / 5) * -1
add<[number, T]>('R6', 'navoiy', 'a', [
  [3.4, L('Velosipedchi bir xil kuch bilan tepalikka chiqdi va narigi tomondan tushdi.', 'Велосипедист, прилагая одинаковое усилие, поднялся на холм и спустился с другой стороны.')], [3, L('Chanachi tepalikka piyoda sekinlashib chiqdi, keyin chanada tushdi.', 'Мальчик с санками поднимался на горку всё медленнее, затем съехал вниз.')], [3.8, L('Yuk mashinasi dovonga ko‘tarilib, keyin vodiyga tushdi.', 'Грузовик поднялся на перевал, затем спустился в долину.')],
  [3.2, L('Poyezd ko‘prikka ko‘tarilib, keyin pastga tushdi.', 'Поезд въехал на подъём моста и затем спустился.')], [3.6, L('Samokatchi do‘nglikdan oshib o‘tdi.', 'Самокатчик переехал через пригорок.')], [3, L('Aravakash qirga chiqib, narigi tomonga tushdi.', 'Повозка поднялась на холм и спустилась по другую сторону.')]
], ([d, s]) => {
  const g = (f: F): PlotProps => ({ x: [0, 10.5], y: [0, 12], curves: [{ f, to: 10 }], mini: true, step: [2, 3], numX: () => '', numY: () => '', lx: 't', ly: 'v', ratio: .8 })
  return {
    q: L(`${s.uz} **Tezlik** $v$ vaqt $t$ ga qarab qanday o‘zgargan?`, `${s.ru} Как менялась **скорость** $v$ со временем $t$?`),
    opts: [{ plot: g(x => 12 - spd(d)(x)), ok: true }, { plot: g(spd(d)), e: 'E5' }, { plot: g(x => 1 + .95 * x), e: 'E10' }, { plot: g(smooth([[0, .5], [3, 4.5], [5, 5.4], [7, 6.6], [10, 11]])), e: 'E6' }],
    hint: L('Tepaga chiqayotganda tezlik ortadimi yoki kamayadimi?', 'Скорость при подъёме растёт или падает?'),
    why: L('Ko‘tarilishda tezlik kamayadi, tushishda ortadi. Tepalikka o‘xshagan chiziq yo‘lning rasmi, tezlik grafigi emas.', 'На подъёме скорость падает, на спуске растёт. Линия, похожая на холм, рисует дорогу, а не скорость.')
  }
})

add<[number, number]>('R7', 'navoiy', 'm', [[20, 4], [24, 3], [18, 2], [30, 5], [21, 3], [16, 2]], ([b, k]) => ({
  q: L(`Balandligi ${b} sm sham har soatda ${k} sm yonib kamayadi. $t$ soatdan keyingi balandlik $h$ formulasi qaysi?`, `Свеча высотой ${b} см каждый час сгорает на ${k} см. Какая формула задаёт её высоту $h$ через $t$ часов?`),
  opts: [OK(`$h = ${b} - ${k}t$`), E(`$h = ${b} + ${k}t$`, 'E14'), E(`$h = ${k} - ${b}t$`, 'E9'), E(`$h = ${b - k}t$`, 'E10')],
  hint: L('Boshlang‘ich balandlik qancha? Bir soatdan keyin-chi?', 'Какова высота в начале? А через час?'),
  why: L(`$t = 0$ da ${b} sm, har soatda ${k} sm kamayadi: $h = ${b} - ${k}t$.`, `При $t = 0$ высота ${b} см, каждый час уменьшается на ${k} см: $h = ${b} - ${k}t$.`)
}))

add<[number, number]>('R8', 'navoiy', 'a', [[-1, 3], [-2, 2], [-1, 2], [-.5, 2], [-2, 4], [-1, 4]], ([k, b]) => ({
  q: L('Rasmda $y = kx + b$ grafigi. $k$ va $b$ ning ishoralari qanday?', 'На рисунке изображён график $y = kx + b$. Какие знаки у $k$ и $b$?'),
  plot: { x: [-5, 5], y: [-4, 5], curves: [{ f: x => k * x + b }], step: [1, 1], numX: () => '', numY: () => '', maxH: 280 },
  opts: [OK('$k < 0$, $b > 0$'), E('$k > 0$, $b < 0$', 'E9'), E('$k > 0$, $b > 0$', 'E14'), E('$k < 0$, $b < 0$', 'E14')],
  hint: L('Chiziq ko‘tarilyaptimi yoki tushyaptimi? $Oy$ ni qayerda kesadi?', 'Прямая поднимается или опускается? Где она пересекает $Oy$?'),
  why: L('Chiziq pastga tushadi: $k < 0$. $Oy$ ni noldan yuqorida kesadi: $b > 0$.', 'Прямая опускается: $k < 0$. Пересекает $Oy$ выше нуля: $b > 0$.')
}))

/* ======================= URGANCH: y = k / x ======================= */
add<number>('U1', 'beruniy', 'g', [6, 4, 8, 5, 3, 10], k => ({
  q: L(`Qaysi rasmda $y = \\frac{${k}}{x}$ grafigi?`, `На каком рисунке график $y = \\frac{${k}}{x}$?`),
  opts: [{ plot: mini(x => x === 0 ? NaN : k / x, 7), ok: true }, { plot: mini(x => -x + 4, 7), e: 'E11' }, { plot: mini(x => x < -1.2 ? NaN : k * 1.1 / (x + 1.6) - .9, 7), e: 'E11' }, { plot: mini(x => x === 0 ? NaN : -k / x, 7), e: 'E14' }],
  hint: L('$x = 0$ da nima bo‘ladi? $x = -1$ da-chi?', 'Что происходит при $x = 0$? А при $x = -1$?'),
  why: L(`Nolga bo‘lish mumkin emas, shuning uchun grafik $Oy$ ni kesmaydi va ikki tarmoqqa ajraladi. $${k} > 0$, demak ular I va III choraklarda.`, `На ноль делить нельзя, поэтому график не пересекает $Oy$ и распадается на две ветви. Так как $${k} > 0$, они в I и III четвертях.`)
}))

add<[number, number]>('U2', 'beruniy', 'm', [[6, 10], [4, 15], [8, 9], [5, 12], [3, 20], [9, 8]], ([m, d]) => ({
  q: L(`Devorni ${m} usta ${d} kunda tiklaydi. Ustalar bir xil tezlikda ishlaydi. $n$ usta necha kunda ($d$) tiklaydi?`, `${m} мастеров восстанавливают стену за ${d} дней. Все работают одинаково. За сколько дней $d$ справятся $n$ мастеров?`.replace('4 мастеров восстанавливают', '4 мастера восстанавливают').replace('3 мастеров восстанавливают', '3 мастера восстанавливают')),
  opts: [OK(`$d = \\frac{${m * d}}{n}$`), E(`$d = \\frac{${d}}{${m}}n$`, 'E10'), E(`$d = ${m + d} - n$`, 'E11'), E(`$d = \\frac{n}{${m * d}}$`, 'E7')],
  hint: L(`Butun ish necha «usta-kun»? $${m} \\cdot ${d}$.`, `Сколько всего «мастеро-дней» в работе? $${m} \\cdot ${d}$.`),
  why: L(`Ish hajmi $${m} \\cdot ${d} = ${m * d}$ usta-kun o‘zgarmaydi, demak $n \\cdot d = ${m * d}$.`, `Объём работы $${m} \\cdot ${d} = ${m * d}$ человеко-дней не меняется, значит, $n \\cdot d = ${m * d}$.`)
}))

add<number>('U3', 'beruniy', 'c', [6, 5, 9, 4, 12, 7], k => ({
  q: L(`$y = \\frac{${k}}{x}$ funksiyaning **aniqlanish sohasi** qaysi?`, `Какова **область определения** функции $y = \\frac{${k}}{x}$?`),
  opts: [OK(L('$x \\ne 0$ bo‘lgan barcha sonlar', 'все числа, кроме $x = 0$')), E(L('$y \\ne 0$ bo‘lgan barcha sonlar', 'все числа, кроме $y = 0$'), 'E13'), E(L('barcha sonlar', 'все числа'), 'E11'), E(L('faqat $x > 0$', 'только $x > 0$'), 'E11')],
  hint: L('Qaysi $x$ ni qo‘yib bo‘lmaydi?', 'Какое значение $x$ подставить нельзя?'),
  why: L(`Aniqlanish sohasi $x$ haqida. Faqat $x = 0$ mumkin emas; manfiy $x$ lar mumkin: $y(-1) = -${k}$.`, `Область определения говорит об $x$. Нельзя только $x = 0$; отрицательные $x$ можно: $y(-1) = -${k}$.`)
}))

add<[number, number]>('U4', 'beruniy', 'a', [[240, 2], [180, 3], [320, 4], [300, 2], [360, 3], [400, 4]], ([s, t]) => ({
  q: L(`Yo‘l ${s} km. Tezlikni ${t} marta oshirsak, yo‘lga ketadigan vaqt qanday o‘zgaradi?`, `Путь ${s} км. Как изменится время в пути, если скорость увеличить в ${t} раза?`),
  opts: [OK(L(`${t} marta kamayadi`, `уменьшится в ${t} раза`)), E(L(`${t} marta ortadi`, `увеличится в ${t} раза`), 'E10'), E(L(`${t} soatga kamayadi`, `уменьшится на ${t} часа`), 'E10'), E(L('O‘zgarmaydi: yo‘l o‘sha-o‘sha', 'Не изменится: путь тот же'), 'E6')],
  hint: L('$t = \\frac{s}{v}$. $v = 40$ va undan katta tezlik uchun hisoblab ko‘ring.', '$t = \\frac{s}{v}$. Посчитайте для $v = 40$ и для большей скорости.'),
  why: L(`$t = \\frac{${s}}{v}$: maxraj ${t} marta ortsa, kasr ${t} marta kamayadi.`, `$t = \\frac{${s}}{v}$: если знаменатель увеличить в ${t} раза, дробь уменьшится в ${t} раза.`)
}))

add<[number, number]>('U5', 'beruniy', 'g', [[12, 3], [18, 3], [20, 4], [10, 2], [24, 4], [30, 5]], ([k, a]) => ({
  q: L(`Qaysi nuqta $y = \\frac{${k}}{x}$ grafigida yotadi?`, `Какая точка лежит на графике $y = \\frac{${k}}{x}$?`),
  opts: [OK(`$(-${a}; -${k / a})$`), E(`$(-${a}; ${k / a})$`, 'E14'), E(`$(${a}; ${k * a})$`, 'E10'), E(`$(0; ${k})$`, 'E11')],
  hint: L(`Giperbolada $x \\cdot y = ${k}$. Har bir nuqta uchun tekshiring.`, `На гиперболе $x \\cdot y = ${k}$. Проверьте каждую точку.`),
  why: L(`$(-${a}) \\cdot (-${k / a}) = ${k}$. Qolgan nuqtalarda ko‘paytma ${k} ga teng emas.`, `$(-${a}) \\cdot (-${k / a}) = ${k}$. У остальных точек произведение не равно ${k}.`)
}))

add<[number, number[]]>('U6', 'beruniy', 'm', [[12, [1, 2, 3, 6]], [24, [2, 3, 4, 6]], [20, [1, 2, 4, 5]], [18, [1, 2, 3, 9]], [30, [1, 2, 5, 6]], [16, [1, 2, 4, 8]]], ([k, xs]) => {
  const a = (k / xs[1] - k / xs[0]) / (xs[1] - xs[0]), b = k / xs[0] - a * xs[0]
  return {
    q: L('Jadvalga mos formulani toping.', 'Подберите формулу к таблице.'), table: [xs, xs.map(x => k / x)],
    opts: [OK(`$y = \\frac{${k}}{x}$`), E(`$y = ${ln(a, b)}$`, 'E11'), E(`$y = ${k}x$`, 'E10'), E(`$y = -\\frac{${k}}{x}$`, 'E14')],
    hint: L('Har bir ustunda $x \\cdot y$ ni hisoblang.', 'Вычислите $x \\cdot y$ в каждом столбце.'),
    why: L(`Har bir ustunda $x \\cdot y = ${k}$. $y = ${ln(a, b)}$ faqat dastlabki ikki ustunga mos keladi.`, `В каждом столбце $x \\cdot y = ${k}$. Формула $y = ${ln(a, b)}$ подходит только к первым двум столбцам.`)
  }
})

/* ======================= BUXORO: y = |x| ======================= */
add<number>('B1', 'buxoro', 'c', [3, 5, 4, 2, 7, 6], a => ({
  q: L(`$y = \\abs{x}$. Qaysi $x$ larda $y = ${a}$ bo‘ladi?`, `$y = \\abs{x}$. При каких $x$ значение $y = ${a}$?`),
  opts: [OK(L(`$x = ${a}$ va $x = -${a}$ da`, `при $x = ${a}$ и $x = -${a}$`)), E(L(`faqat $x = ${a}$: bitta $y$ ga bitta $x$`, `только $x = ${a}$: одному $y$ один $x$`), 'E4'), E(L(`faqat $x = -${a}$`, `только $x = -${a}$`), 'E14'), E(L('$x \\ge 0$ bo‘lgan barcha sonlarda', 'при всех $x \\ge 0$'), 'E13')],
  hint: L(`Noldan ${a} birlik uzoqlikda nechta son bor?`, `Сколько чисел находится на расстоянии ${a} от нуля?`),
  why: L(`Noldan ${a} birlik masofada ikki son turadi: ${a} va −${a}. Bitta qiymat ikki $x$ da takrorlanishi mumkin.`, `На расстоянии ${a} от нуля стоят два числа: ${a} и −${a}. Одно значение может повторяться при двух $x$.`)
}))

add<[number, number]>('B2', 'buxoro', 'g', [[1, 0], [2, 0], [.5, 0], [1, 0], [2, 0], [1.5, 0]], ([a]) => {
  const c = a === 1 ? '' : n(a)
  return {
    q: L(`Qaysi rasmda $y = ${c}\\abs{x}$ grafigi?`, `На каком рисунке график $y = ${c}\\abs{x}$?`),
    opts: [{ plot: mini(x => a * Math.abs(x)), ok: true }, { plot: mini(x => a * x), e: 'E10' }, { plot: mini(x => -a * Math.abs(x)), e: 'E14' }, { plot: { ...shape({ x: t => Math.abs(t) / a, y: t => t, a: -5, b: 5 }), x: [-5, 5], y: [-5, 5] }, e: 'E3' }],
    hint: L('$x = -2$ da $y$ musbatmi yoki manfiymi?', 'При $x = -2$ значение $y$ положительное или отрицательное?'),
    why: L('Modul manfiy bo‘lmaydi, shuning uchun grafik $Ox$ dan pastga tushmaydi. $x$ va $-x$ da balandlik bir xil.', 'Модуль не бывает отрицательным, поэтому график не опускается ниже $Ox$. При $x$ и $-x$ высота одинакова.')
  }
})

add<number>('B3', 'buxoro', 'c', [-2, -3, -1, -4, -5, -6], c => ({
  q: L(`$y = \\abs{x} ${pm(c).trim()}$ funksiyaning **qiymatlar to‘plami** qaysi?`, `Каково **множество значений** функции $y = \\abs{x} ${pm(c).trim()}$?`),
  opts: [OK(`$y \\ge ${n(c)}$`), E(L('barcha sonlar', 'все числа'), 'E13'), E(`$y \\ge ${n(-c)}$`, 'E12'), E(`$x \\ge ${n(c)}$`, 'E13')],
  hint: L('Eng kichik qiymat qaysi $x$ da va u nechaga teng?', 'При каком $x$ значение наименьшее и чему оно равно?'),
  why: L(`$\\abs{x} \\ge 0$, eng kichik qiymat $x = 0$ da: $0 ${pm(c).trim()} = ${n(c)}$. Undan pastga tushmaydi.`, `$\\abs{x} \\ge 0$, наименьшее значение при $x = 0$: $0 ${pm(c).trim()} = ${n(c)}$. Ниже график не опускается.`)
}))

add<number>('B4', 'buxoro', 'm', [40, 25, 60, 30, 80, 50], a => ({
  q: L(`Yo‘ldagi har bir ustunda km ko‘rsatkichi $x$ yozilgan. Buxoro ${a}-kilometrda. $x$-kilometrdan Buxorogacha masofa $y$ qaysi formula bilan topiladi?`, `На каждом столбе вдоль дороги написан километр $x$. Бухара стоит на ${a}-м километре. По какой формуле находят расстояние $y$ от $x$-го километра до Бухары?`),
  opts: [OK(`$y = \\abs{x - ${a}}$`), E(`$y = \\abs{x + ${a}}$`, 'E12'), E(`$y = x - ${a}$`, 'E10'), E(`$y = -\\abs{x - ${a}}$`, 'E14')],
  hint: L(`$x = ${a}$, $x = ${a - 10}$ va $x = ${a + 10}$ da masofa qancha bo‘lishi kerak?`, `Каким должно быть расстояние при $x = ${a}$, $x = ${a - 10}$ и $x = ${a + 10}$?`),
  why: L(`Masofa manfiy bo‘lmaydi va $x = ${a}$ da nolga teng: $\\abs{x - ${a}}$. $x - ${a}$ esa shaharga yetmasdan oldin manfiy chiqadi.`, `Расстояние не бывает отрицательным и равно нулю при $x = ${a}$: $\\abs{x - ${a}}$. А $x - ${a}$ до города отрицательно.`)
}))

add<[number, number]>('B5', 'buxoro', 'a', [[1, 2], [3, 4], [2, 5], [4, 1], [5, 3], [1, 6]], ([m, c]) => ({
  q: L(`$\\abs{x - ${m}} = -${c}$ tenglamaning nechta yechimi bor?`, `Сколько решений у уравнения $\\abs{x - ${m}} = -${c}$?`),
  opts: [OK(L('Yechimi yo‘q', 'Решений нет')), E(L(`Ikkita: ${m + c} va ${nf(m - c)}`, `Два: ${m + c} и ${nf(m - c)}`), 'E14'), E(L(`Bitta: ${nf(m - c)}`, `Одно: ${nf(m - c)}`), 'E10'), E(L('Cheksiz ko‘p: $x$ istalgan son bo‘ladi', 'Бесконечно много: $x$ может быть любым'), 'E13')],
  hint: L(`$y = \\abs{x - ${m}}$ grafigi $y = -${c}$ to‘g‘ri chiziqqacha tushadimi?`, `Опускается ли график $y = \\abs{x - ${m}}$ до прямой $y = -${c}$?`),
  why: L(`Modul — bu masofa, u manfiy bo‘lmaydi. $y = \\abs{x - ${m}}$ ning qiymatlari $y \\ge 0$, $-${c}$ ular orasida yo‘q.`, `Модуль — это расстояние, оно не бывает отрицательным. Значения $y = \\abs{x - ${m}}$ удовлетворяют $y \\ge 0$, числа $-${c}$ среди них нет.`)
}))

/* ======================= XIVA: y = sqrt(x) ======================= */
add<number>('X1', 'xiva', 'c', [2, 3, 5, 4, 1, 6], m => ({
  q: L(`$y = \\sqrt{x - ${m}}$ funksiyaning **aniqlanish sohasi** qaysi?`, `Какова **область определения** функции $y = \\sqrt{x - ${m}}$?`),
  opts: [OK(`$x \\ge ${m}$`), E(`$x \\ge -${m}$`, 'E12'), E(`$y \\ge ${m}$`, 'E13'), E(`$x \\ge 0$`, 'E12')],
  hint: L('Ildiz ostidagi ifoda manfiy bo‘lishi mumkinmi?', 'Может ли выражение под корнем быть отрицательным?'),
  why: L(`Ildiz ostida $x - ${m} \\ge 0$ bo‘lishi kerak, ya’ni $x \\ge ${m}$. Masalan, $x = ${m - 1}$ da $\\sqrt{-1}$ yo‘q.`, `Под корнем должно быть $x - ${m} \\ge 0$, то есть $x \\ge ${m}$. Например, при $x = ${m - 1}$ получился бы $\\sqrt{-1}$.`)
}))

add<[number, number]>('X2', 'xiva', 'm', [[25, 4], [16, 4], [9, 9], [36, 4], [4, 9], [49, 4]], ([h, t]) => {
  const d = 3.57 * Math.sqrt(h), q = Math.sqrt(t)
  return {
    q: L(`$h$ metr balandlikdagi kuzatuv maydonchasidan ufqqacha masofa $d \\approx 3{,}57\\sqrt{h}$ km. ${h} m balandlikdan ${n(d)} km ko‘rinadi. Balandlik ${t} marta ortib ${h * t} m bo‘lsa-chi?`, `Со смотровой площадки на высоте $h$ метров горизонт виден на расстоянии $d \\approx 3{,}57\\sqrt{h}$ км. С высоты ${h} м видно на ${n(d)} км. А с высоты ${h * t} м, которая больше в ${t} ${t > 4 ? 'раз' : 'раза'}?`),
    opts: [OK(`$${n(d * q)}$ km`), E(`$${n(d * t)}$ km`, 'E10'), E(`$${n(d * t * t)}$ km`, 'E7'), E(`$${n(d + h * t - h)}$ km`, 'E9')].map(o => ({ ...o, x: { uz: o.x as string, ru: (o.x as string).replace('km', 'км') } })),
    hint: L(`$\\sqrt{${t}h} = \\sqrt{${t}} \\cdot \\sqrt{h}$.`, `$\\sqrt{${t}h} = \\sqrt{${t}} \\cdot \\sqrt{h}$.`),
    why: L(`$\\sqrt{${t}} = ${q}$, demak masofa ${q} marta ortadi: $${n(d)} \\cdot ${q} = ${n(d * q)}$ km.`, `$\\sqrt{${t}} = ${q}$, поэтому расстояние вырастет в ${q} раза: $${n(d)} \\cdot ${q} = ${n(d * q)}$ км.`)
  }
})

add<number>('X3', 'xiva', 'g', [1, 2, 1.5, 1, 2, 1.5], a => {
  const c = a === 1 ? '' : n(a)
  return {
    q: L(`Qaysi rasmda $y = ${c}\\sqrt{x}$ grafigi?`, `На каком рисунке график $y = ${c}\\sqrt{x}$?`),
    opts: [{ plot: mini(x => x < 0 ? NaN : a * Math.sqrt(x)), ok: true }, { plot: mini(x => x < 0 ? NaN : a * x), e: 'E10' }, { plot: { ...mini(() => NaN), curves: [], pc: [{ x: t => t * t / a / a, y: t => t, a: -3.6 * a ** .5, b: 3.6 * a ** .5 }] }, e: 'E3' }, { plot: mini(x => x > 0 ? NaN : a * Math.sqrt(-x)), e: 'E14' }],
    hint: L(`$x = 0$, $x = 1$ va $x = 4$ da $y$ ni toping.`, `Найдите $y$ при $x = 0$, $x = 1$ и $x = 4$.`),
    why: L(`Grafik $(0; 0)$, $(1; ${n(a)})$, $(4; ${n(2 * a)})$ nuqtalardan o‘tadi: tobora sekinroq ko‘tariladi. Ildiz belgisi faqat manfiymas qiymatni bildiradi.`, `График проходит через $(0; 0)$, $(1; ${n(a)})$, $(4; ${n(2 * a)})$: поднимается всё медленнее. Знак корня означает только неотрицательное значение.`)
  }
})

add<number>('X4', 'xiva', 'a', [1, 2, 3, 1, 2, 4], a => {
  const c = a === 1 ? '' : a
  return {
    q: L(`$y = ${c}\\sqrt{x}$ jadvali: $y$ har qadamda ${a} ga ortadi, buning uchun $x$ 1, keyin 3, keyin 5, keyin 7 ga ortishi kerak bo‘ldi. Bu nimani bildiradi?`, `Таблица $y = ${c}\\sqrt{x}$: $y$ каждый раз растёт на ${a}, но для этого $x$ пришлось увеличить на 1, затем на 3, на 5, на 7. О чём это говорит?`), table: [[0, 1, 4, 9, 16], [0, a, 2 * a, 3 * a, 4 * a]],
    opts: [OK(L('Funksiya o‘sadi, lekin tobora sekinroq', 'Функция растёт, но всё медленнее')), E(L('Funksiya bir tekis o‘sadi', 'Функция растёт равномерно'), 'E10'), E(L('Funksiya kamayadi: o‘sish sekinlashyapti', 'Функция убывает: рост замедляется'), 'E6'), E(L('Funksiya biror sondan osha olmaydi', 'Функция не может превысить некоторое число'), 'E11')],
    hint: L('Qiymatlar kattalashyaptimi? Teng $x$ qadamlariga qanday $y$ qadamlari to‘g‘ri keladi?', 'Значения увеличиваются? Какие шаги $y$ отвечают равным шагам $x$?'),
    why: L('Qiymatlar doim kattalashadi, demak funksiya o‘sadi. O‘sish tezligi kamayadi, chunki bir xil qadam uchun $x$ dan ko‘proq kerak.', 'Значения всё время увеличиваются, значит, функция возрастает. Уменьшается скорость роста: на такой же шаг нужно всё больше $x$.')
  }
})

/* ======================= SAMARQAND: quadratic function ======================= */
add<number>('S1', 'samarqand', 'g', [3, 2, 4, 1, -3, -2], m => {
  const p = (a: number, mm: number, nn: number) => mini(x => a * (x - mm) ** 2 + nn, 6)
  return {
    q: L(`Qaysi rasmda $y = (${sh(m)})^2$ grafigi?`, `На каком рисунке график $y = (${sh(m)})^2$?`),
    opts: [{ plot: p(1, m, 0), ok: true }, { plot: p(1, -m, 0), e: 'E12' }, { plot: p(1, 0, m), e: 'E7' }, { plot: p(-1, m, 0), e: 'E14' }],
    hint: L('Qaysi $x$ da qavs ichi nolga teng? Parabola uchi shu yerda.', 'При каком $x$ скобка равна нулю? Там и стоит вершина.'),
    why: L(`$x = ${n(m)}$ da $y = 0$, bu eng kichik qiymat. Demak, parabola uchi $(${n(m)}; 0)$ nuqtada.`, `При $x = ${n(m)}$ $y = 0$, это наименьшее значение. Значит, вершина в точке $(${n(m)}; 0)$.`)
  }
})

add<[number, number]>('S2', 'samarqand', 'c', [[-2, -1], [-3, -4], [-1, -5], [-4, -2], [-5, -3], [-2, -6]], ([m, k]) => ({
  q: L(`$y = (${sh(m)})^2 ${pm(k).trim()}$ parabola uchining koordinatalari qanday?`, `Каковы координаты вершины параболы $y = (${sh(m)})^2 ${pm(k).trim()}$?`),
  opts: [OK(`$(${n(m)}; ${n(k)})$`), E(`$(${n(-m)}; ${n(k)})$`, 'E12'), E(`$(${n(k)}; ${n(m)})$`, 'E7'), E(`$(${n(m)}; ${n(-k)})$`, 'E14')],
  hint: L('Qavs ichini nolga tenglang, so‘ng $y$ ni toping.', 'Приравняйте скобку к нулю, затем найдите $y$.'),
  why: L(`$${sh(m)} = 0$ dan $x = ${n(m)}$, shunda $y = ${n(k)}$.`, `Из $${sh(m)} = 0$ получаем $x = ${n(m)}$, тогда $y = ${n(k)}$.`)
}))

add<number>('S3', 'samarqand', 'm', [4, 6, 8, 10, 12, 14], b => ({
  q: L(`Favvora suvining yo‘li $y = -x^2 + ${b}x$ (dm). Suv eng ko‘pi bilan qanday balandlikka chiqadi?`, `Струя фонтана описывается формулой $y = -x^2 + ${b}x$ (дм). На какую наибольшую высоту поднимется вода?`),
  opts: [OK(`$${b * b / 4}$ dm`), E(`$${b / 2}$ dm`, 'E7'), E(`$-${3 * b * b / 4}$ dm`, 'E14'), E(`$${b * b}$ dm`, 'E10')].map(o => ({ ...o, x: { uz: o.x as string, ru: (o.x as string).replace('dm', 'дм') } })),
  hint: L('Uchning abssissasi $x_0 = -\\frac{b}{2a}$. Keyin $y_0 = f(x_0)$ ni toping.', 'Абсцисса вершины $x_0 = -\\frac{b}{2a}$. Затем найдите $y_0 = f(x_0)$.'),
  why: L(`$x_0 = ${b / 2}$, $y_0 = -${b * b / 4} + ${b * b / 2} = ${b * b / 4}$. $${b / 2}$ — bu uchgacha bo‘lgan gorizontal masofa, balandlik emas.`, `$x_0 = ${b / 2}$, $y_0 = -${b * b / 4} + ${b * b / 2} = ${b * b / 4}$. Число $${b / 2}$ — это расстояние по горизонтали, а не высота.`)
}))

add<number>('S4', 'samarqand', 'a', [3, 4, 5, 3, 6, 4], t => ({
  q: L(`Kvadrat mediaekranning tomoni ${t} marta uzaytirildi. Yuzi necha marta ortadi?`, `Сторону квадратного медиаэкрана увеличили в ${t} ${t > 4 ? 'раз' : 'раза'}. Во сколько раз увеличится площадь?`),
  opts: [OK(L(`${t * t} marta`, `в ${t * t} раз`.replace('4 раз', '4 раза'))), E(L(`${t} marta`, `в ${t} ${t > 4 ? 'раз' : 'раза'}`), 'E10'), E(L(`${2 * t} marta`, `в ${2 * t} раз`), 'E10'), E(L(`$\\sqrt{${t}}$ marta`, `в $\\sqrt{${t}}$ раз`), 'E7')],
  hint: L(`Tomoni 1 m va ${t} m bo‘lgan kvadratlarni chizib solishtiring.`, `Нарисуйте и сравните квадраты со стороной 1 м и ${t} м.`),
  why: L(`$S = x^2$: $(${t}x)^2 = ${t * t}x^2$. Kattasiga kichik kvadratdan ${t * t} tasi sig‘adi.`, `$S = x^2$: $(${t}x)^2 = ${t * t}x^2$. В большой квадрат помещается ${t * t} маленьких.`)
}))

add<[number, number]>('S5', 'samarqand', 'g', [[2, -1], [1, -4], [3, -1], [-1, -4], [2, -4], [-2, -1]], ([m, k]) => {
  const r = Math.sqrt(-k)
  return {
    q: L('Rasmda $y = f(x)$ grafigi. Funksiya qaysi oraliqda **o‘sadi**?', 'На рисунке изображён график $y = f(x)$. На каком промежутке функция **возрастает**?'),
    plot: { x: [-5, 6.5], y: [-5, 6], curves: [{ f: x => (x - m) ** 2 + k }], step: [1, 1], maxH: 320, ratio: .8 },
    opts: [OK(`$x \\ge ${n(m)}$`), E(`$y \\ge ${n(k)}$`, 'E13'), E(L(`$x < ${n(m - r)}$ va $x > ${n(m + r)}$`, `$x < ${n(m - r)}$ и $x > ${n(m + r)}$`), 'E6'), E(`$x \\le ${n(m)}$`, 'E14')],
    hint: L('Chapdan o‘ngga yuring: qayerdan boshlab ko‘tarilasiz?', 'Идите слева направо: с какого места начинается подъём?'),
    why: L(`Parabola uchidan, ya’ni $x = ${n(m)}$ dan boshlab grafik ko‘tariladi. $y > 0$ bo‘lishi boshqa savol: qiymat ishorasi o‘sishni bildirmaydi.`, `График поднимается начиная с вершины, то есть с $x = ${n(m)}$. Где $y > 0$, это другой вопрос: знак значения не говорит о возрастании.`)
  }
})

add<number>('S6', 'samarqand', 'c', [1, 3, 2, 4, 5, 6], c => ({
  q: L(`$y = x^2 + ${c}$ funksiyaning **qiymatlar to‘plami** qaysi?`, `Каково **множество значений** функции $y = x^2 + ${c}$?`),
  opts: [OK(`$y \\ge ${c}$`), E(L('barcha sonlar', 'все числа'), 'E13'), E(`$y \\ge -${c}$`, 'E12'), E(`$x \\ge ${c}$`, 'E13')],
  hint: L('$x^2$ ning eng kichik qiymati nechaga teng?', 'Чему равно наименьшее значение $x^2$?'),
  why: L(`$x^2 \\ge 0$, demak $x^2 + ${c} \\ge ${c}$. Barcha sonlar — bu $x$ haqidagi javob, ya’ni aniqlanish sohasi.`, `$x^2 \\ge 0$, поэтому $x^2 + ${c} \\ge ${c}$. «Все числа» — это ответ про $x$, то есть про область определения.`)
}))

add<number>('S7', 'samarqand', 'm', [40, 60, 80, 20, 100, 48], p => ({
  q: L(`To‘g‘ri to‘rtburchak maydoncha uzunligi ${p} m panjara bilan o‘raladi. Bir tomoni $x$ metr. Yuzi $S$ qanday ifodalanadi?`, `Прямоугольную площадку огораживают забором длиной ${p} м. Одна сторона $x$ метров. Как выражается площадь $S$?`),
  opts: [OK(`$S = x(${p / 2} - x)$`), E(L(`$S = ${(p / 4) ** 2}$: panjara uzunligi bir xil, yuzi ham bir xil`, `$S = ${(p / 4) ** 2}$: длина забора одна, и площадь одна`), 'E10'), E(`$S = x(${p / 2} + x)$`, 'E14'), E(`$S = ${p / 2}x$`, 'E10')],
  hint: L(`Ikki qo‘shni tomon yig‘indisi ${p / 2} m. Ikkinchi tomon nechaga teng?`, `Сумма двух соседних сторон ${p / 2} м. Чему равна вторая сторона?`),
  why: L(`Ikkinchi tomon $${p / 2} - x$, yuzi $S = x(${p / 2} - x)$. $x$ o‘zgarsa, yuza ham o‘zgaradi, eng kattasi $x = ${p / 4}$ da.`, `Вторая сторона $${p / 2} - x$, площадь $S = x(${p / 2} - x)$. При изменении $x$ площадь меняется, наибольшая при $x = ${p / 4}$.`)
}))

add<[number, number]>('S8', 'samarqand', 'm', [[1, 0], [2, 0], [3, 0], [4, 0], [5, 0], [6, 0]], ([c]) => ({
  q: L('Jadvalga mos formulani toping.', 'Подберите формулу к таблице.'), table: [[0, 1, 2, 3], [c, 1 + c, 4 + c, 9 + c]],
  opts: [OK(`$y = x^2 + ${c}$`), E(`$y = x + ${c}$`, 'E10'), E(`$y = (x + ${c})^2$`, 'E12'), E(`$y = 2x + ${c}$`, 'E10')],
  hint: L('Formulani faqat birinchi ustunda emas, hamma ustunda tekshiring.', 'Проверяйте формулу во всех столбцах, а не только в первом.'),
  why: L(`$0^2 + ${c}$, $1^2 + ${c}$, $2^2 + ${c}$, $3^2 + ${c}$: hammasi mos. $y$ teng qadamlar bilan o‘smayapti, demak chiziqli formula to‘g‘ri kelmaydi.`, `$0^2 + ${c}$, $1^2 + ${c}$, $2^2 + ${c}$, $3^2 + ${c}$: подходит везде. Значения растут неравномерно, поэтому линейная формула не годится.`)
}))

/* ======================= SHAHRISABZ: y = x^3 ======================= */
add<number>('H1', 'yangitosh', 'a', [2, 3, 2, 3, 2, 4], t => ({
  q: L(`Mozaika kubining qirrasi ${t} marta kattalashtirildi. Hajmi necha marta ortadi?`, `Ребро мозаичного куба увеличили в ${t} раза. Во сколько раз увеличится объём?`),
  opts: [OK(L(`${t ** 3} marta`, `в ${t ** 3} раз`.replace('64 раз', '64 раза'))), E(L(`${t} marta`, `в ${t} раза`), 'E10'), E(L(`${3 * t} marta`, `в ${3 * t} раз`), 'E10'), E(L(`${t} ga ortadi`, `увеличится на ${t}`), 'E9')],
  hint: L('Katta kubga nechta kichik kub sig‘ishini sanang.', 'Сосчитайте, сколько маленьких кубов помещается в большой.'),
  why: L(`$V = x^3$: $(${t}x)^3 = ${t ** 3}x^3$. Uch o‘lcham ham ${t} marta ortadi.`, `$V = x^3$: $(${t}x)^3 = ${t ** 3}x^3$. В ${t} раза растёт каждое из трёх измерений.`)
}))

add<number>('H2', 'yangitosh', 'g', [1, 2, .5, 1, 2, .5], a => {
  const c = a === 1 ? '' : n(a)
  return {
    q: L(`Qaysi rasmda $y = ${c}x^3$ grafigi?`, `На каком рисунке график $y = ${c}x^3$?`),
    opts: [{ plot: mini(x => a * x ** 3), ok: true }, { plot: mini(x => a * x), e: 'E10' }, { plot: mini(x => a * x * x), e: 'E14' }, { plot: mini(x => -a * x ** 3), e: 'E14' }],
    hint: L('$x = -1$ va $x = 1$ da $y$ ning ishorasini toping.', 'Найдите знак $y$ при $x = -1$ и $x = 1$.'),
    why: L('Manfiy sonning kubi manfiy, musbatniki musbat. Grafik hamma joyda ko‘tariladi va nol atrofida yotiqlashadi.', 'Куб отрицательного числа отрицателен, положительного — положителен. График везде поднимается и около нуля становится пологим.')
  }
})

add<number>('H3', 'yangitosh', 'c', [2, 3, 4, 5, 10, 1], a => ({
  q: L(`$y = x^3$. Qaysi $x$ da $y = -${a ** 3}$ bo‘ladi?`, `$y = x^3$. При каком $x$ значение $y = -${a ** 3}$?`),
  opts: [OK(`$x = -${a}$`), E(`$x = ${a}$`, 'E14'), E(L('Bunday $x$ yo‘q', 'Такого $x$ нет'), 'E13'), E(`$x = -${nf(a ** 3 / 3).replace('−', '')}$`, 'E10')],
  hint: L(`$(-${a}) \\cdot (-${a}) \\cdot (-${a})$ ni hisoblang.`, `Вычислите $(-${a}) \\cdot (-${a}) \\cdot (-${a})$.`),
  why: L(`$(-${a})^3 = -${a ** 3}$. Kub funksiya barcha qiymatlarni, manfiylarini ham qabul qiladi.`, `$(-${a})^3 = -${a ** 3}$. Кубическая функция принимает все значения, в том числе отрицательные.`)
}))

add<number>('H4', 'yangitosh', 'm', [2.5, 1.5, 3, 2, 1.2, 4], d => ({
  q: L(`1 sm³ mozaika koshinining massasi ${nf(d)} g. Qirrasi $x$ sm bo‘lgan yaxlit kubning massasi $m$ qaysi formula bilan topiladi?`, `Масса 1 см³ мозаичной керамики равна ${nf(d)} г. По какой формуле находят массу $m$ сплошного куба с ребром $x$ см?`),
  opts: [OK(`$m = ${n(d)}x^3$`), E(`$m = ${n(3 * d)}x$`, 'E10'), E(`$m = x^3 + ${n(d)}$`, 'E9'), E(`$x = ${n(d)}m^3$`, 'E7')],
  hint: L('Avval kub hajmini toping, keyin 1 sm³ massasiga ko‘paytiring.', 'Сначала найдите объём куба, затем умножьте на массу 1 см³.'),
  why: L(`Hajm $x^3$ sm³, har bir sm³ ${nf(d)} g: $m = ${n(d)}x^3$. $x = 2$ da $${n(d)} \\cdot 8 = ${n(8 * d)}$ g.`, `Объём $x^3$ см³, каждый см³ весит ${nf(d)} г: $m = ${n(d)}x^3$. При $x = 2$ $${n(d)} \\cdot 8 = ${n(8 * d)}$ г.`)
}))

/* ======================= MO'YNOQ: modelling ======================= */
add<[T, number, number]>('O1', 'moynoq', 'm', [
  [L('Piyolaga 90 °C li choy quyildi, xona harorati 20 °C. Choy avval tez, keyin sekinroq soviydi.', 'В пиалу налили чай 90 °C, в комнате 20 °C. Чай сначала остывает быстро, потом медленнее.'), 90, 20], [L('Pechdan olingan nonning harorati 95 °C, oshxonada 25 °C. Non avval tez, keyin sekinroq soviydi.', 'Хлеб из печи имеет температуру 95 °C, в кухне 25 °C. Сначала он остывает быстро, потом медленнее.'), 95, 25], [L('Qaynagan suv 100 °C, hovlida 15 °C. Suv avval tez, keyin sekinroq soviydi.', 'Кипяток 100 °C вынесли во двор, где 15 °C. Сначала вода остывает быстро, потом медленнее.'), 100, 15],
  [L('Sho‘rva 80 °C, xona 22 °C. U avval tez, keyin sekinroq soviydi.', 'Суп 80 °C, в комнате 22 °C. Сначала он остывает быстро, потом медленнее.'), 80, 22], [L('Dazmol 100 °C gacha qizigan, xona 20 °C. U avval tez, keyin sekinroq soviydi.', 'Утюг нагрет до 100 °C, в комнате 20 °C. Сначала он остывает быстро, потом медленнее.'), 100, 20], [L('Kofe 85 °C, ko‘chada 10 °C. U avval tez, keyin sekinroq soviydi.', 'Кофе 85 °C, на улице 10 °C. Сначала он остывает быстро, потом медленнее.'), 85, 10]
], ([s, a, b]) => {
  const g = (f: F): PlotProps => ({ x: [0, 62], y: [0, 110], curves: [{ f, to: 60 }], segs: [{ a: [0, b], b: [62, b], dash: '5 5' }], mini: true, step: [20, 20], numX: () => '', numY: v => v === 100 ? '100' : '', lx: 't', ly: 'T', ratio: .8 })
  return {
    q: L(`${s.uz} Qaysi grafik mos keladi? (Uzuq chiziq: atrof harorati.)`, `${s.ru} Какой график подходит? (Пунктир: температура вокруг.)`),
    opts: [{ plot: g(t => b + (a - b) * Math.exp(-t / 14)), ok: true }, { plot: g(t => a - (a - b) * t / 60), e: 'E10' }, { plot: g(t => Math.max(-20, a - (a + 8) * (1 - Math.exp(-t / 24)) * 1.06)), e: 'E11' }, { plot: g(t => b + (a - b) * (1 - (t / 60)) ** .4 * (t < 60 ? 1 : 0)), e: 'E5' }],
    hint: L('Boshida chiziq tikroqmi yoki yotiqroqmi? U uzuq chiziqdan pastga tusha oladimi?', 'Линия в начале круче или положе? Может ли она опуститься ниже пунктира?'),
    why: L('Tez sovish — bu tik chiziq, sekin sovish — yotiq chiziq. Harorat atrofnikiga yaqinlashadi, lekin undan pastga tushmaydi.', 'Быстрое остывание — это крутая линия, медленное — пологая. Температура приближается к окружающей, но не опускается ниже.')
  }
})

add<[number, number, number]>('O2', 'moynoq', 'a', [[67.5, 1.2, 2020], [67.5, 1.25, 2018], [67.5, 1.3, 2015], [67.5, 1.2, 2025], [67.5, 1.25, 2020], [67.5, 1.3, 2022]], ([s, k, y]) => {
  const t = y - 1960, v = s - k * t
  return {
    q: L(`Orol dengizi maydoni uchun $S = ${n(s)} - ${n(k)}t$ (ming km², $t$ 1960-yildan boshlab) modeli tuzildi. ${y}-yil uchun u ${nf(v, 1)} ni beradi. To‘g‘ri xulosa qaysi?`, `Для площади Аральского моря составили модель $S = ${n(s)} - ${n(k)}t$ (тыс. км², $t$ считают от 1960 года). Для ${y} года она даёт ${nf(v, 1)}. Какой вывод верен?`),
    opts: [OK(L('Model bu yil uchun yaroqsiz: maydon manfiy bo‘lmaydi', 'Для этого года модель не годится: площадь не бывает отрицательной')), E(L('Dengiz butunlay qurigan, chunki chiziqli model aniq', 'Море полностью высохло, ведь линейная модель точна'), 'E10'), E(L('Formula har doim to‘g‘ri, o‘lchov noto‘g‘ri', 'Формула всегда верна, ошиблись измерения'), 'E1'), E(L('Hammasi joyida: qiymatlar to‘plami — barcha sonlar', 'Всё в порядке: множество значений — все числа'), 'E13')],
    hint: L('Maydon qanday qiymatlarni qabul qila oladi?', 'Какие значения может принимать площадь?'),
    why: L('Har bir modelning qo‘llanish chegarasi bor. Bu to‘g‘ri chiziq 1960–2009-yillar o‘lchovlariga tayanadi, keyingi yillarda ishlamaydi.', 'У каждой модели есть границы применимости. Эта прямая опирается на измерения 1960–2009 годов, для более поздних лет она не работает.')
  }
})

add<number>('O3', 'moynoq', 'c', [0, 1, 2, 3, 4, 5], v => ({
  q: [L('Matematik model haqidagi qaysi fikr to‘g‘ri?', 'Какое утверждение о математической модели верно?'), L('Hayotiy jarayonning modeli haqida nima deyish mumkin?', 'Что можно сказать о модели жизненного процесса?'), L('Model tuzayotganda nimani yodda tutish kerak?', 'Что важно помнить, составляя модель?')][v % 3],
  opts: [OK(L('Model asosiy bog‘liqlikni beradi va qo‘llanish chegarasiga ega', 'Модель передаёт главную зависимость и имеет границы применимости')), E(L('Formulasi bo‘lmasa, bu model emas', 'Если нет формулы, это не модель'), 'E1'), E(L('Yaxshi model har doim to‘g‘ri chiziq bo‘ladi', 'Хорошая модель — всегда прямая линия'), 'E10'), E(L('Model grafigi voqeaning rasmiga o‘xshashi kerak', 'График модели должен быть похож на картину события'), 'E5')],
  hint: L('Jadval yoki grafik ham model bo‘la oladimi?', 'Могут ли таблица или график быть моделью?'),
  why: L('Model jadval, grafik, formula yoki so‘z bilan beriladi. U soddalashtiradi, shuning uchun qayerda ishlashini tekshirish kerak.', 'Модель задают таблицей, графиком, формулой или словами. Она упрощает, поэтому нужно проверять, где она работает.')
}))

const ARAL: [number, number][] = [[1960, 67.5], [1971, 60.2], [1976, 55.7], [1989, 39.7], [2009, 7.1], [2014, 7]]
add<number>('O4', 'moynoq', 'g', [0, 1, 2, 3, 4, 5], v => ({
  q: [L('Grafikda Orol dengizining maydoni (ming km²). Maydon qaysi davrda eng tez kamaygan?', 'На графике показана площадь Аральского моря (тыс. км²). В какой период она уменьшалась быстрее всего?'), L('Orol dengizi maydoni grafigi berilgan (ming km²). Dengiz qaysi yillarda eng tez qurigan?', 'Дан график площади Аральского моря (тыс. км²). В какие годы море высыхало быстрее всего?')][v % 2],
  plot: { x: [1957, 2018], y: [0, 76], ratio: .56, lx: '', ly: '', step: [10, 20], numX: x => String(x), curves: [{ f: pl(ARAL) }], pts: ARAL.map(([x, y]) => ({ x, y, c: '#2353f0' })), maxH: 300 },
  opts: [OK('1989–2009'), E(L('1960–1971: maydon eng katta bo‘lgan', '1960–1971: площадь была самой большой'), 'E6'), E(L('2009–2014: maydon eng kichik bo‘lgan', '2009–2014: площадь была самой маленькой'), 'E6'), E(L('Aniqlab bo‘lmaydi: formula yo‘q', 'Определить нельзя: нет формулы'), 'E1')],
  hint: L('Qaysi bo‘lakda chiziq eng tik tushadi?', 'На каком участке линия падает круче всего?'),
  why: L('1989–2009-yillarda maydon 20 yilda 32,6 ming km² ga kamaydi: yiliga 1,6 ming km². Bu eng tik bo‘lak.', 'В 1989–2009 годах площадь за 20 лет уменьшилась на 32,6 тыс. км²: по 1,6 тыс. км² в год. Это самый крутой участок.')
}))

/* ======================= tests ======================= */
export const ITEMS = items
export const itemById = Object.fromEntries(items.map(i => [i.id, i])) as Record<string, Item>
export type Grade = 7 | 8 | 9
/** control tests: 16 tasks, four for each criterion */
export const TESTS: Record<Grade, string[]> = {
  7: ['T1', 'T7', 'T6', 'R4', 'T3', 'T2', 'M1', 'T5', 'T9', 'R1', 'R2', 'T8', 'R5', 'R3', 'R7', 'R6'],
  8: ['U3', 'U1', 'U6', 'U4', 'B1', 'B2', 'U2', 'R4', 'B3', 'U5', 'B4', 'X4', 'X1', 'X3', 'X2', 'B5'],
  9: ['S2', 'S1', 'S8', 'S4', 'S6', 'H2', 'S3', 'X4', 'H3', 'S5', 'S7', 'R4', 'X1', 'O4', 'O1', 'O2']
}
/** gate of each city: one task per criterion */
export const GATE: Record<CityId, string[]> = {
  toshkent: ['T1', 'T4', 'T6', 'T8'], andijon: ['M5', 'M3', 'M1', 'M2'], navoiy: ['R5', 'R1', 'R2', 'R4'], beruniy: ['U3', 'U1', 'U2', 'U4'], buxoro: ['B1', 'B2', 'B4', 'B5'],
  xiva: ['X1', 'X3', 'X2', 'X4'], samarqand: ['S2', 'S5', 'S7', 'S4'], yangitosh: ['H3', 'H2', 'H4', 'H1'], moynoq: ['O3', 'O4', 'O1', 'O2']
}
/** open tasks "explain why": checked by the teacher, 0-2 points */
export const OPEN: Record<Grade, { q: T; key: T }[]> = {
  7: [
    { q: L('Aylana funksiya grafigi bo‘la oladimi? Javobingizni ta’rif yordamida tushuntiring.', 'Может ли окружность быть графиком функции? Объясните ответ с помощью определения.'), key: L('2 ball: yo‘q, bitta $x$ ga ikkita $y$ mos keladi. 1 ball: «yo‘q», lekin sababi to‘liq emas.', '2 балла: нет, одному $x$ отвечают два $y$. 1 балл: «нет», но причина неполная.') },
    { q: L('Vertikal to‘g‘ri chiziq $x = 2$ funksiya grafigi bo‘la oladimi? Ta’rif yordamida tushuntiring.', 'Может ли вертикальная прямая $x = 2$ быть графиком функции? Объясните с помощью определения.'), key: L('2 ball: yo‘q, $x = 2$ ga cheksiz ko‘p $y$ mos keladi. 1 ball: «yo‘q», sababi to‘liq emas.', '2 балла: нет, числу $x = 2$ отвечает бесконечно много $y$. 1 балл: «нет», но причина неполная.') },
    { q: L('Yon yotgan parabola $x = y^2$ funksiya grafigi bo‘la oladimi? Ta’rif yordamida tushuntiring.', 'Может ли лежащая на боку парабола $x = y^2$ быть графиком функции? Объясните с помощью определения.'), key: L('2 ball: yo‘q, masalan $x = 4$ ga 2 va −2 mos keladi. 1 ball: «yo‘q», sababi to‘liq emas.', '2 балла: нет, например, числу $x = 4$ отвечают 2 и −2. 1 балл: «нет», но причина неполная.') }
  ],
  8: [
    { q: L('Nega $y = \\frac{6}{x}$ grafigi $Oy$ o‘qini kesmaydi? Tushuntiring.', 'Почему график $y = \\frac{6}{x}$ не пересекает ось $Oy$? Объясните.'), key: L('2 ball: $Oy$ da $x = 0$, nolga bo‘lib bo‘lmaydi. 1 ball: sabab qisman aytilgan.', '2 балла: на $Oy$ $x = 0$, а на ноль делить нельзя. 1 балл: причина названа частично.') },
    { q: L('Nega $y = \\sqrt{x}$ grafigi $Oy$ dan chapda yo‘q? Tushuntiring.', 'Почему графика $y = \\sqrt{x}$ нет слева от $Oy$? Объясните.'), key: L('2 ball: chapda $x < 0$, manfiy sonning kvadrat ildizi yo‘q. 1 ball: sabab qisman aytilgan.', '2 балла: слева $x < 0$, корень из отрицательного числа не существует. 1 балл: причина названа частично.') },
    { q: L('Nega $y = \\abs{x}$ grafigi $Ox$ dan pastga tushmaydi? Tushuntiring.', 'Почему график $y = \\abs{x}$ не опускается ниже $Ox$? Объясните.'), key: L('2 ball: modul — bu masofa, u manfiy bo‘lmaydi. 1 ball: sabab qisman aytilgan.', '2 балла: модуль — это расстояние, оно не бывает отрицательным. 1 балл: причина названа частично.') }
  ],
  9: [
    { q: L('Nega $y = (x - 3)^2$ parabolasi chapga emas, o‘ngga suriladi? Tushuntiring.', 'Почему парабола $y = (x - 3)^2$ сдвинута вправо, а не влево? Объясните.'), key: L('2 ball: eng kichik qiymat qavs nol bo‘lganda, ya’ni $x = 3$ da. 1 ball: sabab qisman aytilgan.', '2 балла: наименьшее значение там, где скобка равна нулю, то есть при $x = 3$. 1 балл: причина названа частично.') },
    { q: L('Kvadrat tomoni 2 marta ortsa, nega yuzi 2 emas, 4 marta ortadi? Tushuntiring.', 'Почему при увеличении стороны квадрата в 2 раза площадь растёт не в 2, а в 4 раза? Объясните.'), key: L('2 ball: $(2x)^2 = 4x^2$ yoki 4 ta kvadrat rasmi. 1 ball: sabab qisman aytilgan.', '2 балла: $(2x)^2 = 4x^2$ или рисунок из 4 квадратов. 1 балл: причина названа частично.') },
    { q: L('Nega $y = x^2$ juft, $y = x^3$ esa toq funksiya? Tushuntiring.', 'Почему функция $y = x^2$ чётная, а $y = x^3$ — нечётная? Объясните.'), key: L('2 ball: $f(-x) = f(x)$ va $f(-x) = -f(x)$ tekshirilgan. 1 ball: faqat grafik simmetriyasi aytilgan.', '2 балла: проверены $f(-x) = f(x)$ и $f(-x) = -f(x)$. 1 балл: указана только симметрия графиков.') }
  ]
}

const LET = 'ABCD'
export const seedOf = (id: string, v: number) => [...id].reduce((s, c) => (s * 33 + c.charCodeAt(0)) >>> 0, 5381 + v * 7919)
/** task with a fixed order of options: the same for the screen, the printed sheet and the teacher's key */
export function build(id: string, v: number): Q { const q = itemById[id].make(v); return { ...q, opts: shuffle(q.opts, rng(seedOf(id, v))) } }
export const keyOf = (id: string, v: number) => LET[build(id, v).opts.findIndex(o => o.ok)]
export const byErr = (e: ErrId, city?: CityId) => items.filter(i => (!city || i.city === city) && i.make(0).opts.some(o => o.e === e))
export const CRIT: Record<Crit, { n: T; s: T }> = {
  c: { n: L('Tushunchalarni bilish', 'Знание понятий'), s: L('Tushuncha', 'Понятия') }, g: { n: L('Grafik o‘qish', 'Чтение графиков'), s: L('Grafik', 'График') },
  m: { n: L('Modellashtirish', 'Моделирование'), s: L('Model', 'Модель') }, a: { n: L('Tahlil qilish', 'Анализ'), s: L('Tahlil', 'Анализ') }
}
