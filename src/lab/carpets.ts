import { T_, type T } from '../i18n'
import { FAM } from '../math/fn'

/** Families of functions as carpets: one thread is one function, x changes along the thread, the coefficient from thread to thread.
 *  p: the coefficient runs from -p to p; th: distance between the threads that are drawn; mark: the point of a thread that explains the answer. */
export interface Carpet { id: string; gr: 7 | 8 | 9; k: 'k' | 'b' | 'a'; gen: string; tex: (p: number) => string; f: (p: number, x: number) => number; p: number; step: number; th: number; no0?: boolean; dom: [number, number][]; A: [number, number]; ans: number; chk: string; q: T; opts: [T, boolean, T][]; mark?: (p: number) => [number, number] }
const ALL: [number, number][] = [[-4, 4]], SAME = T_('Barcha iplarda nima umumiy?', 'Что общего у всех нитей?'), O = (): [number, number] => [0, 0]
export const CARPETS: Carpet[] = [
  { id: 'prop', gr: 7, k: 'k', gen: FAM.prop.gen, tex: k => FAM.prop.tex({ k }), f: (k, x) => k * x, p: 3, step: .5, th: .5, dom: ALL, A: [2, 3], ans: 1.5, chk: '\\t{k}{1,5} \\cdot 2 = 3', q: SAME, mark: O, opts: [
    [T_('Hammasi $(0; 0)$ dan o‘tadi', 'Все проходят через $(0; 0)$'), true, T_('$x = 0$ da har qanday ip $k \\cdot 0 = 0$ beradi. Shuning uchun gilam bitta to‘g‘ri chiziq atrofida buralgan.', 'При $x = 0$ любая нить даёт $k \\cdot 0 = 0$. Поэтому ковёр закручен вокруг одной прямой.')],
    [T_('Hammasining qiyaligi bir xil', 'У всех одинаковый наклон'), false, T_('Har bir ipning qiyaligi boshqacha: uni $k$ belgilaydi.', 'Наклон у каждой нити свой: его и задаёт $k$.')],
    [T_('Hammasi o‘ngga qarab ko‘tariladi', 'Все поднимаются вправо'), false, T_('O‘ngga faqat $k > 0$ bo‘lgan iplar ko‘tariladi. $k < 0$ da ular pasayadi.', 'Вправо поднимаются только нити с $k > 0$. При $k < 0$ они опускаются.')]] },
  { id: 'lin', gr: 7, k: 'b', gen: 'y = x\\t{b}{ + b}', tex: b => FAM.lin.tex({ k: 1, b }), f: (b, x) => x + b, p: 3, step: .5, th: .5, dom: ALL, A: [1, 3], ans: 2, chk: '1\\t{b}{ + 2} = 3', q: SAME, opts: [
    [T_('Hammasi $(0; 0)$ dan o‘tadi', 'Все проходят через $(0; 0)$'), false, T_('$(0; 0)$ dan faqat oltin ip o‘tadi: unda $b = 0$.', 'Через $(0; 0)$ идёт только золотая нить: у неё $b = 0$.')],
    [T_('Qiyaligi bir xil: iplar parallel', 'Наклон одинаковый: нити параллельны'), true, T_('Hammasida $k = 1$. $b$ faqat balandlikni o‘zgartiradi, shuning uchun gilam tekis.', 'У всех $k = 1$. Число $b$ меняет только высоту, поэтому ковёр плоский.')],
    [T_('$x = 0$ da balandligi bir xil', 'Одинаковая высота при $x = 0$'), false, T_('$x = 0$ da balandlik $b$ ga teng, har bir ipda u boshqacha.', 'При $x = 0$ высота равна $b$, у каждой нити она своя.')]] },
  { id: 'inv', gr: 8, k: 'k', gen: FAM.inv.gen, tex: k => FAM.inv.tex({ k }), f: (k, x) => k / x, p: 4, step: .5, th: 1, no0: true, dom: [[-4, 0], [0, 4]], A: [-2, 1.5], ans: -3, chk: '\\frac{\\t{k}{-3}}{-2} = 1,5', q: T_('Nega gilam $x = 0$ bo‘ylab kesilgan?', 'Почему ковёр разрезан вдоль $x = 0$?'), opts: [
    [T_('U yerda $y = 0$', 'Там $y = 0$'), false, T_('$x$ nolga yaqinlashgan sari ip $Ox$ o‘qidan uzoqlashadi. $y = 0$ ga u hech qayerda yetmaydi.', 'Чем ближе $x$ к нулю, тем дальше нить от оси $Ox$. До $y = 0$ она не доходит нигде.')],
    [T_('U yerda $k$ juda kichik', 'Там слишком маленькое $k$'), false, T_('$k$ ipdan ipga o‘zgaradi. Kesik har bir ipda bor, demak, sabab $x$ da.', '$k$ меняется от нити к нити. Разрез есть на каждой нити, значит, дело в $x$.')],
    [T_('Nolga bo‘lib bo‘lmaydi', 'На ноль делить нельзя'), true, T_('Kesik barcha iplardan o‘tadi: $x = 0$ hech qaysi $k$ da aniqlanish sohasiga kirmaydi.', 'Разрез идёт через все нити: $x = 0$ не входит в область определения ни при каком $k$.')]] },
  { id: 'sqrt', gr: 8, k: 'a', gen: 'y = \\t{a}{a}\\sqrt{x}', tex: a => FAM.sqrt.tex({ a }), f: (a, x) => a * Math.sqrt(Math.max(0, x)), p: 2, step: .5, th: .5, dom: [[0, 4]], A: [4, 3], ans: 1.5, chk: '\\t{a}{1,5} \\cdot \\sqrt{4} = 3', q: T_('Nega $x = 0$ dan chapda gilam yo‘q?', 'Почему слева от $x = 0$ ковра нет?'), mark: O, opts: [
    [T_('Manfiy sondan kvadrat ildiz chiqarib bo‘lmaydi', 'Из отрицательного числа квадратный корень не извлекается'), true, T_('Barcha iplarda $D(f) = [0; +\\infty)$. $a$ koeffitsiyent unga ta’sir qilmaydi.', 'У всех нитей $D(f) = [0; +\\infty)$. Коэффициент $a$ на неё не влияет.')],
    [T_('U yerda $a < 0$', 'Там $a < 0$'), false, T_('$a < 0$ bo‘lgan iplar gilamda bor: ular pastga ketadi, lekin ular ham $x = 0$ dan boshlanadi.', 'Нити с $a < 0$ на ковре есть: они идут вниз, но тоже начинаются в $x = 0$.')],
    [T_('$y$ manfiy bo‘lmaydi', '$y$ не бывает отрицательным'), false, T_('$a < 0$ da qiymatlar aynan manfiy. Ildiz ostidagi son manfiy bo‘lmasligi kerak.', 'При $a < 0$ значения как раз отрицательные. Неотрицательным должно быть число под корнем.')]] },
  { id: 'quad', gr: 9, k: 'a', gen: 'y = \\t{a}{a}x^2', tex: a => FAM.quad.tex({ a, b: 0, c: 0 }), f: (a, x) => a * x * x, p: 2, step: .25, th: .5, dom: ALL, A: [2, 3], ans: .75, chk: '\\t{a}{0,75} \\cdot 2^2 = 3', q: T_('$a = 0$ da ip qanday bo‘ladi?', 'Какой становится нить при $a = 0$?'), mark: O, opts: [
    [T_('Yo‘qoladi', 'Исчезает'), false, T_('Ip joyida: har qanday $x$ da $0 \\cdot x^2 = 0$ chiqadi.', 'Нить на месте: при любом $x$ получается $0 \\cdot x^2 = 0$.')],
    [T_('To‘g‘ri chiziq: $y = 0$', 'Прямой: $y = 0$'), true, T_('Oltin ip to‘g‘ri. Uning bir tomonida tarmoqlar yuqoriga, ikkinchi tomonida pastga qaragan. Shuning uchun kvadratik funksiyada $a \\ne 0$.', 'Золотая нить прямая. По одну сторону от неё ветви идут вверх, по другую — вниз. Поэтому в квадратичной функции $a \\ne 0$.')],
    [T_('Yuqoriga suriladi', 'Сдвигается вверх'), false, T_('$a$ surmaydi: barcha iplarning uchi $(0; 0)$ da.', '$a$ не сдвигает: вершины всех нитей лежат в $(0; 0)$.')]] },
  { id: 'vert', gr: 9, k: 'b', gen: 'y = x^2\\t{b}{ + b}x', tex: b => FAM.quad.tex({ a: 1, b, c: 0 }), f: (b, x) => x * x + b * x, p: 4, step: .5, th: 1, dom: ALL, A: [1, 3], ans: 2, chk: '1^2\\t{b}{ + 2} \\cdot 1 = 3', q: T_('$b$ noldan ortsa, parabolaning uchi qayerga boradi?', 'Куда идёт вершина параболы, когда $b$ растёт от нуля?'), mark: b => [-b / 2, -b * b / 4], opts: [
    [T_('O‘ngga va pastga', 'Вправо и вниз'), false, T_('Uchi o‘ngga $b < 0$ bo‘lganda ketadi. Slayder bilan tekshiring.', 'Вправо вершина уходит при $b < 0$. Проверьте ползунком.')],
    [T_('Faqat pastga', 'Только вниз'), false, T_('Balandligi ham, joyi ham o‘zgaradi: $x_0 = -\\frac{b}{2}$.', 'Высота меняется, но и место тоже: $x_0 = -\\frac{b}{2}$.')],
    [T_('Chapga va pastga', 'Влево и вниз'), true, T_('$x_0 = -\\frac{b}{2}$: minus uchni chapga olib boradi. Uchlar $y = -x^2$ parabola ustida yotadi.', '$x_0 = -\\frac{b}{2}$: минус ведёт вершину влево. Все вершины лежат на параболе $y = -x^2$.')]] }
]
/** places of the points along a part of the axis; near zero they stand closer, because the hyperbola and the root are steep there */
export function places(c: Carpet, n: number): number[][] {
  return c.dom.map(([a, b]) => { const near = c.id === 'inv' || c.id === 'sqrt', lo = c.id === 'inv' ? .02 : 0; return Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return !near ? a + (b - a) * t : b === 0 ? -(lo + (4 - lo) * (1 - t) ** 2) : lo + (4 - lo) * t * t }) })
}
