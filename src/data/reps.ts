import type { T } from '../i18n'

/** Sets of four look-alike functions. Each function is written in words, as a table, a formula and a graph, the other three serve as wrong answers. */
export type RepId = 'w' | 't' | 'f' | 'g'
export interface RF { tex: string; f: (x: number) => number; w: T }
export interface RG { id: string; gr: 7 | 8 | 9; x: [number, number]; y: [number, number]; xs: number[]; step: [number, number]; fs: RF[] }
const L = (uz: string, ru: string): T => ({ uz, ru })
export const REP: Record<RepId, T> = { w: L('So‘z', 'Слова'), t: L('Jadval', 'Таблица'), f: L('Formula', 'Формула'), g: L('Grafik', 'График') }
export const REPS: RepId[] = ['w', 't', 'f', 'g']

export const SETS: RG[] = [
  { id: 'taksi', gr: 7, x: [0, 6.5], y: [0, 34], step: [1, 5], xs: [0, 1, 2, 3, 4], fs: [
    { tex: 'y = 2x + 5', f: x => 2 * x + 5, w: L('Taksi: chaqiruv 5 ming so‘m, har bir kilometr yana 2 ming so‘m', 'Такси: посадка 5 тыс. сумов, каждый километр ещё 2 тыс. сумов') }, { tex: 'y = 5x + 2', f: x => 5 * x + 2, w: L('Taksi: chaqiruv 2 ming so‘m, har bir kilometr yana 5 ming so‘m', 'Такси: посадка 2 тыс. сумов, каждый километр ещё 5 тыс. сумов') },
    { tex: 'y = 5x', f: x => 5 * x, w: L('Taksi: chaqiruv bepul, har bir kilometr 5 ming so‘m', 'Такси: посадка бесплатная, каждый километр 5 тыс. сумов') }, { tex: 'y = 5', f: () => 5, w: L('Taksi: masofa qancha bo‘lsa ham, 5 ming so‘m', 'Такси: 5 тыс. сумов за любое расстояние') }] },
  { id: 'idish', gr: 7, x: [0, 6.5], y: [0, 26], step: [1, 4], xs: [0, 1, 2, 3, 4], fs: [
    { tex: 'y = 12 - 2x', f: x => 12 - 2 * x, w: L('Idishda 12 litr suv bor, har daqiqada 2 litri oqib chiqadi', 'В баке 12 литров воды, каждую минуту вытекает 2 литра') }, { tex: 'y = 12 + 2x', f: x => 12 + 2 * x, w: L('Idishda 12 litr suv bor, har daqiqada yana 2 litr quyiladi', 'В баке 12 литров воды, каждую минуту наливают ещё 2 литра') },
    { tex: 'y = 2x', f: x => 2 * x, w: L('Bo‘sh idishga har daqiqada 2 litr suv quyiladi', 'В пустой бак каждую минуту наливают 2 литра воды') }, { tex: 'y = 12', f: () => 12, w: L('Idishda 12 litr suv bor, jo‘mrak yopiq', 'В баке 12 литров воды, кран закрыт') }] },
  { id: 'karvon', gr: 7, x: [0, 5.5], y: [0, 42], step: [1, 5], xs: [0, 1, 2, 3, 4], fs: [
    { tex: 'y = 20 - 4x', f: x => 20 - 4 * x, w: L('Karvon 20-kilometrdan uyga qaytmoqda, soatiga 4 km yuradi', 'Караван возвращается домой с 20-го километра, 4 км в час') }, { tex: 'y = 20 + 4x', f: x => 20 + 4 * x, w: L('Karvon 20-kilometrdan uzoqlashmoqda, soatiga 4 km yuradi', 'Караван уходит дальше с 20-го километра, 4 км в час') },
    { tex: 'y = 4x', f: x => 4 * x, w: L('Karvon uydan chiqdi, soatiga 4 km yuradi', 'Караван вышел из дома, 4 км в час') }, { tex: 'y = 20', f: () => 20, w: L('Karvon 20-kilometrda dam olmoqda', 'Караван отдыхает на 20-м километре') }] },
  { id: 'non', gr: 8, x: [0, 13], y: [0, 26], step: [1, 2], xs: [1, 2, 3, 4, 6, 12], fs: [
    { tex: 'y = \\frac{12}{x}', f: x => x === 0 ? NaN : 12 / x, w: L('12 ta non $x$ kishiga teng bo‘linadi. Har biriga nechta?', '12 лепёшек делят поровну на $x$ человек. Сколько каждому?') }, { tex: 'y = 12 - x', f: x => 12 - x, w: L('12 ta nondan $x$ tasi yeyildi. Nechta qoldi?', 'Из 12 лепёшек съели $x$. Сколько осталось?') },
    { tex: 'y = 12 + x', f: x => 12 + x, w: L('12 ta non bor edi, yana $x$ ta yopildi. Nechta bo‘ldi?', 'Было 12 лепёшек, испекли ещё $x$. Сколько стало?') }, { tex: 'y = 12x', f: x => 12 * x, w: L('Har bir savatda 12 ta non bor. $x$ ta savatda nechta?', 'В каждой корзине 12 лепёшек. Сколько их в $x$ корзинах?') }] },
  { id: 'kvadrat', gr: 8, x: [0, 10.5], y: [0, 18], step: [1, 2], xs: [1, 4, 9, 16], fs: [
    { tex: 'y = \\sqrt{x}', f: x => x < 0 ? NaN : Math.sqrt(x), w: L('Kvadratning yuzi $x$. Tomoni nechaga teng?', 'Площадь квадрата $x$. Чему равна сторона?') }, { tex: 'y = x^2', f: x => x * x, w: L('Kvadratning tomoni $x$. Yuzi nechaga teng?', 'Сторона квадрата $x$. Чему равна площадь?') },
    { tex: 'y = 4x', f: x => 4 * x, w: L('Kvadratning tomoni $x$. Perimetri nechaga teng?', 'Сторона квадрата $x$. Чему равен периметр?') }, { tex: 'y = \\frac{x}{4}', f: x => x / 4, w: L('Kvadratning perimetri $x$. Tomoni nechaga teng?', 'Периметр квадрата $x$. Чему равна сторона?') }] },
  { id: 'masofa', gr: 8, x: [-6.6, 6.6], y: [-6, 8], step: [1, 1], xs: [-4, -2, 0, 2, 4], fs: [
    { tex: 'y = \\abs{x}', f: Math.abs, w: L('$x$ nuqtadan nolgacha bo‘lgan masofa', 'Расстояние от точки $x$ до нуля') }, { tex: 'y = \\abs{x - 3}', f: x => Math.abs(x - 3), w: L('$x$ nuqtadan 3 gacha bo‘lgan masofa', 'Расстояние от точки $x$ до 3') },
    { tex: 'y = \\abs{x + 3}', f: x => Math.abs(x + 3), w: L('$x$ nuqtadan −3 gacha bo‘lgan masofa', 'Расстояние от точки $x$ до −3') }, { tex: 'y = x - 3', f: x => x - 3, w: L('$x$ dan 3 ta kam son', 'Число, которое на 3 меньше $x$') }] },
  { id: 'sonlar', gr: 9, x: [-3.6, 3.6], y: [-5, 9], step: [1, 1], xs: [-2, -1, 0, 1, 2, 3], fs: [
    { tex: 'y = x^2', f: x => x * x, w: L('Sonni o‘ziga ko‘paytiradi', 'Умножает число само на себя') }, { tex: 'y = 2x', f: x => 2 * x, w: L('Sonni ikkilantiradi', 'Удваивает число') }, { tex: 'y = x + 2', f: x => x + 2, w: L('Songa 2 ni qo‘shadi', 'Прибавляет к числу 2') }, { tex: 'y = x^3', f: x => x ** 3, w: L('Sonni uch marta ko‘paytuvchi qilib oladi', 'Берёт число множителем три раза') }] },
  { id: 'uch', gr: 9, x: [-5.6, 5.6], y: [-6, 8], step: [1, 1], xs: [-2, -1, 0, 1, 2, 3], fs: [
    { tex: 'y = (x - 2)^2 + 1', f: x => (x - 2) ** 2 + 1, w: L('Eng kichik qiymati 1, unga $x = 2$ da erishadi', 'Наименьшее значение 1, достигается при $x = 2$') }, { tex: 'y = (x + 2)^2 + 1', f: x => (x + 2) ** 2 + 1, w: L('Eng kichik qiymati 1, unga $x = -2$ da erishadi', 'Наименьшее значение 1, достигается при $x = -2$') },
    { tex: 'y = -(x - 2)^2 + 1', f: x => -((x - 2) ** 2) + 1, w: L('Eng katta qiymati 1, unga $x = 2$ da erishadi', 'Наибольшее значение 1, достигается при $x = 2$') }, { tex: 'y = (x - 1)^2 + 2', f: x => (x - 1) ** 2 + 2, w: L('Eng kichik qiymati 2, unga $x = 1$ da erishadi', 'Наименьшее значение 2, достигается при $x = 1$') }] },
  { id: 'kub', gr: 9, x: [-2.8, 2.8], y: [-9, 9], step: [1, 3], xs: [-2, -1, 0, 1, 2], fs: [
    { tex: 'y = x^3', f: x => x ** 3, w: L('Sonning kubi', 'Куб числа') }, { tex: 'y = -x^3', f: x => -(x ** 3), w: L('Sonning kubi, faqat ishorasi teskari', 'Куб числа с противоположным знаком') }, { tex: 'y = x^3 + 1', f: x => x ** 3 + 1, w: L('Sonning kubidan bitta ko‘p', 'На единицу больше куба числа') }, { tex: 'y = 3x', f: x => 3 * x, w: L('Sonning uch baravari', 'Утроенное число') }] }
]
/** first argument of the table where two functions of a set differ */
export const differ = (g: RG, a: number, b: number) => g.xs.find(x => Math.abs(g.fs[a].f(x) - g.fs[b].f(x)) > 1e-9) ?? g.xs[0]
