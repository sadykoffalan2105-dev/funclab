import type { T } from '../i18n'
import { ARAL, aral } from './cities'
import type { CityId } from './items'

/** The doors of a city are a coordinate plane: the seam between them is the axis Oy, the belt is the axis Ox, both axes run from -4 to 4.
 *  `dom` holds the pieces of the graph that fit on the doors, `pts` the golden nails, `say` tells what can be read from this very gate. */
const L = (uz: string, ru: string): T => ({ uz, ru })
export type XY = [number, number]
export interface Plane { fx: string; f: (x: number) => number; dom: XY[]; pts: XY[]; how?: T; say: T; ax?: [string, string]; one?: string }

const E = 3.9, q3 = Math.cbrt(E), w = Math.sqrt(3 + E), YR = 27 / 3.8, KM = 18
const at = (...xs: number[]) => (f: (x: number) => number) => xs.map(x => [x, f(x)] as XY)
const plane = (fx: string, f: (x: number) => number, dom: XY[], p: (f: (x: number) => number) => XY[], say: T, more: Partial<Plane> = {}): Plane => ({ fx, f, dom, pts: p(f), say, ...more })
export const HOW = L('Darvoza tabaqalari — koordinata tekisligi: ular orasidagi chok — $Oy$ o‘qi, belbog‘ — $Ox$ o‘qi.', 'Створки ворот — координатная плоскость: шов между ними — ось $Oy$, пояс — ось $Ox$.')

export const PLANE: Record<CityId, Plane> = {
  toshkent: plane('y = f(x)', x => (x ** 3 - 12 * x) / 8 + 1, [[-E, E]], at(-2, 0, 2),
    L('Chok grafikni faqat bir marta kesadi. Boshqa har qanday vertikal ham shunday: har bir $x$ ga bitta $y$ mos keladi.', 'Шов пересекает график только один раз. Так будет и с любой другой вертикалью: каждому $x$ отвечает один $y$.')),
  margilon: plane('y = 2x', x => 2 * x, [[-E / 2, E / 2]], at(-1, 0, 1),
    L('Grafik chok bilan belbog‘ uchrashgan nuqtadan o‘tadi: $x = 0$ bo‘lsa, $y$ ham $0$ ga teng.', 'График проходит там, где шов встречается с поясом: если $x = 0$, то и $y = 0$.')),
  raboti: plane('y = 0{,}5x + 1', x => .5 * x + 1, [[-E, E]], at(-2, 0, 2),
    L('Grafik chokni $b = 1$ balandlikda kesadi, bu — boshlang‘ich qiymat. Belbog‘dagi mix — funksiyaning noli: $x = -2$.', 'График пересекает шов на высоте $b = 1$: это начальное значение. Гвоздь на поясе — нуль функции: $x = -2$.')),
  urganch: plane('y = \\frac{3}{x}', x => 3 / x, [[-E, -3 / E], [3 / E, E]], at(-3, -1, 1, 3),
    L('Giperbola chokka ham, belbog‘ga ham tegmaydi: $x \\ne 0$ va $y \\ne 0$. Tabaqalar ochilganda grafik uzilmaydi.', 'Гипербола не касается ни шва, ни пояса: $x \\ne 0$ и $y \\ne 0$. Створки расходятся, а график не рвётся.')),
  buxoro: plane('y = \\abs{x}', Math.abs, [[-E, E]], at(-3, -1, 0, 1, 3),
    L('Tabaqalar bir-birining ko‘zgudagi aksi: $\\abs{-x} = \\abs{x}$. Simmetriya o‘qi chok bo‘ylab o‘tadi.', 'Створки отражают друг друга: $\\abs{-x} = \\abs{x}$. Ось симметрии проходит по шву.')),
  xiva: plane('y = \\sqrt{x}', Math.sqrt, [[0, 4]], at(0, 1, 4),
    L('Grafik faqat o‘ng tabaqada: manfiy sondan kvadrat ildiz chiqmaydi, shuning uchun $x \\ge 0$.', 'График лежит только на правой створке: из отрицательного числа квадратный корень не извлекается, поэтому $x \\ge 0$.')),
  samarqand: plane('y = -x^2 + 2x + 2', x => -x * x + 2 * x + 2, [[1 - w, 1 + w]], at(-1, 0, 1, 2, 3),
    L('Chokda $c = 2$ ko‘rinadi. Simmetriya o‘qi chokdan o‘ngda, demak, $b \\ne 0$. Tarmoqlar pastga qaragan: $a < 0$.', 'На шве видно $c = 2$. Ось симметрии стоит правее шва, значит, $b \\ne 0$. Ветви смотрят вниз: $a < 0$.')),
  shahrisabz: plane('y = x^3', x => x ** 3, [[-q3, q3]], at(-1, 0, 1),
    L('Darvoza tekisligini markaz atrofida yarim aylantiring: grafik o‘ziga tushadi, chunki $(-x)^3 = -x^3$.', 'Поверните плоскость ворот на пол-оборота вокруг центра: график совпадёт с собой, потому что $(-x)^3 = -x^3$.')),
  moynoq: plane('S = S(t)', x => aral(1987 + x * YR) / KM, [[-3.8, 3.8]], () => ARAL.map(([t, s]) => [(t - 1987) / YR, s / KM] as XY),
    L('Oltin mixlar — o‘lchovlar, ular orasidagi chiziq esa — model. Chok 1987-yilda turibdi.', 'Золотые гвозди — измерения, а линия между ними — уже модель. Шов стоит на 1987 годе.'),
    { ax: ['t', 'S'], one: '', how: L('Darvoza tabaqalari — koordinata tekisligi: belbog‘ bo‘ylab vaqt o‘tadi, chok bo‘ylab dengiz maydoni o‘lchanadi.', 'Створки ворот — координатная плоскость: вдоль пояса идёт время, вдоль шва отмеряется площадь моря.') })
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
