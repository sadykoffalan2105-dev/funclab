import type { T } from '../i18n'
import { ARAL, aral } from './cities'
import type { CityId } from './items'
import { girih, inBox, trim, type Seg, type Tiling } from '../ui/girih'

/** The doors of a city are a coordinate plane: the seam between them is the axis Oy, the line of light across them is the axis Ox, both axes run from -4 to 4.
 *  `dom` holds the pieces of the graph that fit on the doors, `pts` the points of light on it, `say` tells what can be read from this very gate. */
const L = (uz: string, ru: string): T => ({ uz, ru })
export type XY = [number, number]
export interface Plane { fx: string; f: (x: number) => number; dom: XY[]; pts: XY[]; how?: T; say: T; ax?: [string, string]; one?: string }

const E = 3.9, q3 = Math.cbrt(E), w = Math.sqrt(3 + E), YR = 27 / 3.8, KM = 18
const at = (...xs: number[]) => (f: (x: number) => number) => xs.map(x => [x, f(x)] as XY)
const plane = (fx: string, f: (x: number) => number, dom: XY[], p: (f: (x: number) => number) => XY[], say: T, more: Partial<Plane> = {}): Plane => ({ fx, f, dom, pts: p(f), say, ...more })
export const HOW = L('Darvoza tabaqalari — koordinata tekisligi: ular orasidagi chok — $Oy$ o‘qi, ko‘ndalang yorug‘ chiziq — $Ox$ o‘qi. Tepadagi ustunlar shu funksiyaning qiymatlarini ko‘rsatadi.', 'Створки ворот — координатная плоскость: шов между ними — ось $Oy$, светлая линия поперёк — ось $Ox$. Столбики наверху показывают значения той же функции.')

export const PLANE: Record<CityId, Plane> = {
  toshkent: plane('y = f(x)', x => (x ** 3 - 12 * x) / 8 + 1, [[-E, E]], at(-2, 0, 2),
    L('Chok grafikni faqat bir marta kesadi. Boshqa har qanday vertikal ham shunday: har bir $x$ ga bitta $y$ mos keladi.', 'Шов пересекает график только один раз. Так будет и с любой другой вертикалью: каждому $x$ отвечает один $y$.')),
  andijon: plane('y = 2x', x => 2 * x, [[-E / 2, E / 2]], at(-1, 0, 1),
    L('Grafik chok bilan $Ox$ o‘qi uchrashgan nuqtadan o‘tadi: $x = 0$ bo‘lsa, $y$ ham $0$ ga teng.', 'График проходит там, где шов встречается с осью $Ox$: если $x = 0$, то и $y = 0$.')),
  navoiy: plane('y = 0{,}5x + 1', x => .5 * x + 1, [[-E, E]], at(-2, 0, 2),
    L('Grafik chokni $b = 1$ balandlikda kesadi, bu — boshlang‘ich qiymat. $Ox$ o‘qidagi nuqta — funksiyaning noli: $x = -2$.', 'График пересекает шов на высоте $b = 1$: это начальное значение. Точка на оси $Ox$ — нуль функции: $x = -2$.')),
  beruniy: plane('y = \\frac{3}{x}', x => 3 / x, [[-E, -3 / E], [3 / E, E]], at(-3, -1, 1, 3),
    L('Giperbola chokka ham, $Ox$ o‘qiga ham tegmaydi: $x \\ne 0$ va $y \\ne 0$. Tabaqalar ochilganda grafik uzilmaydi.', 'Гипербола не касается ни шва, ни оси $Ox$: $x \\ne 0$ и $y \\ne 0$. Створки расходятся, а график не рвётся.')),
  buxoro: plane('y = \\abs{x}', Math.abs, [[-E, E]], at(-3, -1, 0, 1, 3),
    L('Tabaqalar bir-birining ko‘zgudagi aksi: $\\abs{-x} = \\abs{x}$. Simmetriya o‘qi chok bo‘ylab o‘tadi.', 'Створки отражают друг друга: $\\abs{-x} = \\abs{x}$. Ось симметрии проходит по шву.')),
  xiva: plane('y = \\sqrt{x}', Math.sqrt, [[0, 4]], at(0, 1, 4),
    L('Grafik faqat o‘ng tabaqada: manfiy sondan kvadrat ildiz chiqmaydi, shuning uchun $x \\ge 0$.', 'График лежит только на правой створке: из отрицательного числа квадратный корень не извлекается, поэтому $x \\ge 0$.')),
  samarqand: plane('y = -x^2 + 2x + 2', x => -x * x + 2 * x + 2, [[1 - w, 1 + w]], at(-1, 0, 1, 2, 3),
    L('Chokda $c = 2$ ko‘rinadi. Simmetriya o‘qi chokdan o‘ngda, demak, $b \\ne 0$. Tarmoqlar pastga qaragan: $a < 0$.', 'На шве видно $c = 2$. Ось симметрии стоит правее шва, значит, $b \\ne 0$. Ветви смотрят вниз: $a < 0$.')),
  yangitosh: plane('y = x^3', x => x ** 3, [[-q3, q3]], at(-1, 0, 1),
    L('Darvoza tekisligini markaz atrofida yarim aylantiring: grafik o‘ziga tushadi, chunki $(-x)^3 = -x^3$.', 'Поверните плоскость ворот на пол-оборота вокруг центра: график совпадёт с собой, потому что $(-x)^3 = -x^3$.')),
  moynoq: plane('S = S(t)', x => aral(1987 + x * YR) / KM, [[-3.8, 3.8]], () => ARAL.map(([t, s]) => [(t - 1987) / YR, s / KM] as XY),
    L('Oltin nuqtalar — o‘lchovlar, ular orasidagi chiziq esa — model. Chok 1987-yilda turibdi.', 'Золотые точки — измерения, а линия между ними — уже модель. Шов стоит на 1987 годе.'),
    { ax: ['t', 'S'], one: '', how: L('Darvoza tabaqalari — koordinata tekisligi: ko‘ndalang chiziq bo‘ylab vaqt o‘tadi, chok bo‘ylab dengiz maydoni o‘lchanadi. Tepadagi ustunlar shu qiymatlarni ko‘rsatadi.', 'Створки ворот — координатная плоскость: поперёк ворот идёт время, вдоль шва отмеряется площадь моря. Столбики наверху показывают те же значения.') })
}

/** The portal in metres, the same sizes as in blender/nx_gate.py: the doors are 3.3 wide, four arches of light stand around them. The 3D scene and the flat drawing are built from these numbers. */
export const SPRING = 3.42, half = (i: number) => 1.65 + .17 * i, rise = (i: number) => 1.06 + .2 * i, bow = (t: number, r: number) => { const q = Math.max(0, 1 - Math.abs(t)); return r * (Math.sqrt(q) * .72 + q * .28) }
/** is a point under the arch number i that is wider by d */
export const under = (i: number, d: number) => (x: number, y: number) => { const a = half(i) + d; return Math.abs(x) < a && y < SPRING + bow(x / a, rise(i) + d * 1.18) }
/** two colours of the light and the kind of the girih */
export const LOOK: Record<CityId, [string, string, Tiling]> = {
  toshkent: ['#1fc4ff', '#c5f04a', 'oct'], andijon: ['#ff6a52', '#ffd05a', 'hex'], navoiy: ['#ffb02e', '#fff0a6', 'sq'], beruniy: ['#22d3c5', '#9ff0ff', 'hex'], buxoro: ['#7c8bff', '#8ff0ff', 'sq'],
  xiva: ['#ff8a4a', '#ffe08a', 'oct'], samarqand: ['#2f8bff', '#5ff0e0', 'oct'], yangitosh: ['#b8ee3a', '#2fe0c8', 'hex'], moynoq: ['#3fd98a', '#ffe08a', 'sq']
}
const cut = (v: number) => Math.max(-4, Math.min(4, v))
/** the crown of the gate: bars at equal steps of x, their height shows the value; `q` is the part of the graph the bar belongs to */
export function crown(id: CityId, n = 41) {
  const { f, dom } = PLANE[id], Q = quarters(id), a0 = dom[0][0], b0 = dom[dom.length - 1][1]
  return Array.from({ length: n }, (_, i) => -E + 2 * E * i / (n - 1)).filter(x => dom.some(([a, b]) => x >= a - .02 && x <= b + .02)).map(x => ({ x, h: (cut(f(Math.max(a0, Math.min(b0, x)))) + 4) / 8, q: Math.max(0, Q.findIndex(([a, b]) => x >= a - .1 && x <= b + 1e-3)) }))
}
/** the girih of the portal: two narrow screens at the sides, the lattice above the doors, the field around the arch. At the sides the angle of the stars follows the function: where the value is bigger, the stars are sharper. */
export function pattern(id: CityId): { side: Seg[]; top: Seg[]; field: Seg[] } {
  const { f, dom } = PLANE[id], kind = LOOK[id][2], [lo, hi, mid, step] = { oct: [46, 71, 62, .46], hex: [34, 74, 60, .4], sq: [34, 63, 58, .36] }[kind], box = { x0: -.166, x1: .166, y0: .64, y1: 5.36 }, door = under(0, -.01), out = under(4, .07)
  const near = (x: number) => { let b = dom[0][0], d = 99; for (const [p, q] of dom) { const c = Math.max(p, Math.min(q, x)); if (Math.abs(c - x) < d) { d = Math.abs(c - x); b = c } } return cut(f(b)) }
  return { side: trim(girih(kind, .332, box, (_, y) => lo + (hi - lo) * (near(-4 + 8 * (y - .64) / 4.72) + 4) / 8), inBox(box)), top: trim(girih(kind, .36, { x0: -1.64, x1: 1.64, y0: 3.5, y1: 4.5 }, mid), (x, y) => y > 3.49 && door(x, y)), field: trim(girih(kind, step, { x0: -2.32, x1: 2.32, y0: 3.46, y1: 5.38 }, mid), (x, y) => Math.abs(x) < 2.3 && y > 3.46 && y < 5.38 && !out(x, y)) }
}

/** points of the graph between a and b at equal distances along the line */
export function trace(f: (x: number) => number, a: number, b: number, n: number): XY[] {
  const N = 600, P = Array.from({ length: N + 1 }, (_, i) => { const x = a + (b - a) * i / N; return [x, f(x)] as XY }), S = [0]; for (let i = 1; i <= N; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]))
  let j = 0; return Array.from({ length: n }, (_, i) => { const s = S[N] * i / (n - 1); while (j < N - 1 && S[j + 1] < s) j++; const k = (s - S[j]) / (S[j + 1] - S[j] || 1); return [P[j][0] + (P[j + 1][0] - P[j][0]) * k, P[j][1] + (P[j + 1][1] - P[j][1]) * k] as XY })
}
/** the graph in four parts, one for every lamp; no part crosses the seam, so each of them belongs to one door */
export function quarters(id: CityId): XY[] {
  const { f, dom } = PLANE[id], long = ([a, b]: XY) => { const p = trace(f, a, b, 200); return p.reduce((s, q, i) => i ? s + Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0, 0) }
  const side = dom.flatMap(([a, b]) => a < 0 && b > 0 ? [[a, 0], [0, b]] as XY[] : [[a, b]] as XY[]), len = side.map(long), all = len.reduce((s, l) => s + l, 0), n = side.length === 1 ? [4] : (() => { const k = Math.max(1, Math.min(3, Math.round(4 * len[0] / all))); return [k, 4 - k] })()
  return side.flatMap(([a, b], i) => { const p = trace(f, a, b, n[i] * 60 + 1); return Array.from({ length: n[i] }, (_, k) => [p[k * 60][0], p[(k + 1) * 60][0]] as XY) })
}
