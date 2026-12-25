import type { T } from '../i18n'
import type { CityId } from './items'

/** Journeys between the cities. The road is the x axis: Iks rides along it, Igrek flies above him at the height f(x) and leaves the graph in the air.
 *  Before the point q the journey slows down and the class decides through which ring Igrek will fly. The answers are not recorded: this is a guess before the lesson, not a test. */
const L = (uz: string, ru: string): T => ({ uz, ru })
export type Ride = 'train' | 'car' | 'bus' | 'air' | 'cargo'
export interface Leg {
  to: CityId; from: CityId; ride: Ride; sky: 'day' | 'noon' | 'gold' | 'dusk' | 'night'
  f: (x: number) => number; fx: string; /** where the graph begins and ends */ x: [number, number]
  /** units of the scene for one unit of x and of y; the value that lies on the axis */ kx: number; ky: number; y0?: number
  ticks: number[]; known: number[]; q: number; /** a point after the question for the table */ more?: number; vx: string; vy: string; ux: T; uy: T; /** what the road and what the height mean */ nx: T; ny: T
  /** the figures of the thought are not a measurement of the real road */ story: T; ask: T
  opts: { v: number; l?: T; no?: T }[]; why: T; /** what the ring shows when the answers do not differ by height */ one?: boolean; /** the value that was measured at q; f is only a model there */ real?: number
}
/** what the table shows at x */
export const seenAt = (l: Leg, x: number) => x === l.q && l.real !== undefined ? l.real : l.f(x)

export const LEGS: Leg[] = [
  { to: 'andijon', from: 'toshkent', ride: 'train', sky: 'day', f: x => 3 * x, fx: 's = 3t', x: [0, 30], kx: 3.3, ky: .16, ticks: [5, 10, 15, 20, 25, 30], known: [10], q: 20, more: 30, nx: L('vaqt, min', 'время, мин'), ny: L('yo‘l, km', 'путь, км'), vx: 't', vy: 's', ux: L('min', 'мин'), uy: L('km', 'км'),
    story: L('Tezyurar poyezd har daqiqada 3 km yo‘l bosadi.', 'Скорый поезд проходит 3 км каждую минуту.'), ask: L('Poyezd 20 daqiqada necha kilometr yuradi?', 'Сколько километров поезд пройдёт за 20 минут?'),
    opts: [{ v: 40, no: L('Bu yerda yo‘lga 10 qo‘shilgan. Aslida har 10 daqiqa 30 km qo‘shadi.', 'Здесь к пути прибавили 10. А каждые 10 минут добавляют 30 км.') }, { v: 60 }, { v: 90, no: L('3 ga oldingi yo‘l emas, vaqt ko‘paytiriladi.', 'На 3 умножают время, а не прошлый путь.') }],
    why: L('$3 \\cdot 20 = 60$. Vaqt ikki marta uzaydi, yo‘l ham ikki marta uzaydi.', '$3 \\cdot 20 = 60$. Время вдвое больше, и путь вдвое больше.') },
  { to: 'navoiy', from: 'andijon', ride: 'car', sky: 'noon', f: x => 100 - .2 * x, fx: 'q = 100 - 0{,}2s', x: [0, 300], kx: .33, ky: .15, ticks: [50, 100, 150, 200, 250, 300], known: [0, 100], q: 200, more: 300, nx: L('yo‘l, km', 'путь, км'), ny: L('zaryad, %', 'заряд, %'), vx: 's', vy: 'q', ux: L('km', 'км'), uy: L('%', '%'),
    story: L('Elektromobil to‘liq zaryad bilan yo‘lga chiqdi: 100%. Har 10 km ga 2% ketadi.', 'Электромобиль выехал с полным зарядом: 100%. Каждые 10 км забирают 2%.'), ask: L('200 km dan keyin necha foiz zaryad qoladi?', 'Сколько процентов заряда останется через 200 км?'),
    opts: [{ v: 40, no: L('Yo‘l ikki marta uzun, lekin zaryad ikki marta kam emas: har 100 km bir xil 20% oladi.', 'Путь вдвое длиннее, но заряд не вдвое меньше: каждые 100 км забирают одни и те же 20%.') }, { v: 60 }, { v: 80, no: L('80% bu 100 km dan keyingi zaryad. Yana 100 km yurdik, demak yana 20% ketdi.', '80% было через 100 км. Проехали ещё 100 км, значит ушло ещё 20%.') }],
    why: L('$100 - 0{,}2 \\cdot 200 = 60$. To‘g‘ri chiziq pastga bir tekis tushadi.', '$100 - 0{,}2 \\cdot 200 = 60$. Прямая опускается равномерно.') },
  { to: 'beruniy', from: 'navoiy', ride: 'car', sky: 'gold', f: x => 480 / x, fx: 't = \\frac{480}{v}', x: [40, 166], kx: .78, ky: 1.2, ticks: [40, 60, 80, 100, 120, 140, 160], known: [40, 80], q: 120, more: 160, nx: L('tezlik, km/soat', 'скорость, км/ч'), ny: L('vaqt, soat', 'время, ч'), vx: 'v', vy: 't', ux: L('km/soat', 'км/ч'), uy: L('soat', 'ч'),
    story: L('Oldinda 480 km bor. Ustunlarda tezlik yozilgan, balandlik esa yo‘lga ketadigan vaqt.', 'Впереди 480 км. На столбах скорость, а высота — время в пути.'), ask: L('Tezlik 120 km/soat bo‘lsa, yo‘lga necha soat ketadi?', 'Сколько часов займёт путь при скорости 120 км/ч?'),
    opts: [{ v: 0, no: L('Vaqt nolga yetmaydi: 480 km ni baribir bosib o‘tish kerak.', 'До нуля время не дойдёт: 480 км всё равно надо проехать.') }, { v: 2, no: L('Vaqt bir tekis kamaymaydi: 40 dan 80 gacha 6 soatga kamaydi, keyin esa sekinroq kamayadi.', 'Время уменьшается неравномерно: от 40 до 80 км/ч оно сократилось на 6 часов, а дальше сокращается медленнее.') }, { v: 4 }],
    why: L('$480 : 120 = 4$. Tezlik 3 marta oshdi, vaqt 3 marta kamaydi.', '$480 : 120 = 4$. Скорость выросла в 3 раза, время уменьшилось в 3 раза.') },
  { to: 'buxoro', from: 'beruniy', ride: 'bus', sky: 'dusk', f: Math.abs, fx: 'y = |x|', x: [-5, 5], kx: 9.6, ky: 1.9, ticks: [-4, -3, -2, -1, 0, 1, 2, 3, 4], known: [-3, 0], q: 3, nx: L('bekatga nisbatan joy, km', 'место относительно остановки, км'), ny: L('bekatgacha masofa, km', 'расстояние до остановки, км'), vx: 'x', vy: 'y', ux: L('km', 'км'), uy: L('km', 'км'),
    story: L('Shattl bekat yonidan o‘tadi: bekatgacha $x$ manfiy, bekatdan keyin musbat. Balandlik bekatgacha masofa.', 'Шаттл проезжает остановку: до неё $x$ отрицательный, после неё положительный. Высота — расстояние до остановки.'), ask: L('Bekat 3 km orqada qoldi. Ungacha masofa qancha?', 'Остановка осталась в 3 км позади. Какое до неё расстояние?'),
    opts: [{ v: -3, no: L('Masofa manfiy bo‘lmaydi.', 'Расстояние не бывает отрицательным.') }, { v: 0, no: L('Nol bekatning o‘zida edi. Endi shattl undan uzoqlashyapti.', 'Ноль был на самой остановке. Теперь шаттл от неё удаляется.') }, { v: 3 }],
    why: L('$|3| = 3$ va $|{-3}| = 3$. Bekatning ikki tomonida masofalar bir xil, grafik burchak bo‘ladi.', '$|3| = 3$ и $|{-3}| = 3$. По обе стороны от остановки расстояния одинаковы, график — угол.') },
  { to: 'xiva', from: 'buxoro', ride: 'air', sky: 'night', f: Math.sqrt, fx: 't = \\sqrt{s}', x: [0, 1000], kx: .1, ky: .36, ticks: [100, 200, 300, 400, 500, 600, 700, 800, 900, 1000], known: [100, 400], q: 900, nx: L('yo‘l, m', 'путь, м'), ny: L('vaqt, s', 'время, с'), vx: 's', vy: 't', ux: L('m', 'м'), uy: L('s', 'с'),
    story: L('Aerotaksi tezlashyapti: 100 m ni 10 soniyada, 400 m ni 20 soniyada uchib o‘tdi.', 'Аэротакси разгоняется: 100 м за 10 с, 400 м за 20 с.'), ask: L('U 900 m ni necha soniyada uchib o‘tadi?', 'За сколько секунд оно пролетит 900 м?'),
    opts: [{ v: 20, no: L('20 s bu 400 m belgisi. 900 m gacha uchish uzoqroq davom etadi.', '20 с было на отметке 400 м. До 900 м лететь дольше.') }, { v: 30 }, { v: 45, no: L('Tezlik o‘zgarmaganda shunday bo‘lardi. Lekin aerotaksi tezlashyapti.', 'Так было бы при постоянной скорости. Но аэротакси разгоняется.') }],
    why: L('$\\sqrt{900} = 30$. Yo‘l 9 marta uzun, vaqt esa faqat 3 marta ko‘p.', '$\\sqrt{900} = 30$. Путь в 9 раз длиннее, а время только в 3 раза.') },
  { to: 'samarqand', from: 'xiva', ride: 'train', sky: 'gold', f: x => x * (120 - x) / 90, fx: 'h = \\frac{x(120 - x)}{90}', x: [0, 120], kx: 52 / 120, ky: 14.4 / 40, ticks: [15, 30, 45, 60, 75, 90, 105], known: [30, 60], q: 90, more: 120, nx: L('ko‘prik boshidan masofa, m', 'расстояние от начала моста, м'), ny: L('arka balandligi, m', 'высота арки, м'), vx: 'x', vy: 'h', ux: L('m', 'м'), uy: L('m', 'м'),
    story: L('Daryo ustidagi ko‘prik arkasi parabola shaklida. $x$ ko‘prik boshidan masofa, $h$ arkaning balandligi.', 'Арка моста через реку — парабола. $x$ — расстояние от начала моста, $h$ — высота арки.'), ask: L('30 m da balandlik 30 m, 60 m da 40 m. 90 m da-chi?', 'На 30 м от начала высота 30 м, на 60 м уже 40 м. А на 90 м?'),
    opts: [{ v: 20, no: L('Uchdan ikki tomonga 30 m yursak, balandlik bir xil chiqadi.', 'Отойдём от вершины на 30 м в обе стороны: высота одна и та же.') }, { v: 30 }, { v: 50, no: L('Uchdan keyin parabola pastga tushadi.', 'После вершины парабола идёт вниз.') }],
    why: L('$\\frac{90 \\cdot 30}{90} = 30$. Parabola simmetrik, uning o‘qi $x = 60$.', '$\\frac{90 \\cdot 30}{90} = 30$. Парабола симметрична, её ось $x = 60$.') },
  { to: 'yangitosh', from: 'samarqand', ride: 'cargo', sky: 'day', f: x => x ** 3, fx: 'V = a^3', x: [.4, 3.25], kx: 24, ky: .5, ticks: [1, 2, 3], known: [1, 2], q: 3, nx: L('kub qirrasi', 'ребро куба'), ny: L('konteynerlar soni', 'число контейнеров'), vx: 'a', vy: 'V', ux: L('', ''), uy: L('ta', 'шт.'),
    story: L('Yuk poyezdida konteynerlardan yig‘ilgan kublar bor: qirrasi 1, 2 va 3.', 'На грузовом поезде кубы из контейнеров: ребро 1, 2 и 3.'), ask: L('Qirrasi 3 bo‘lgan kubda nechta konteyner bor?', 'Сколько контейнеров в кубе с ребром 3?'),
    opts: [{ v: 9, no: L('$3 \\cdot 3 = 9$ faqat bitta qavat. Qavatlar esa uchta.', '$3 \\cdot 3 = 9$ — это один слой. А слоёв три.') }, { v: 15, no: L('Yana 7 ta qo‘shilgan. Lekin kub bir tekis o‘smaydi.', 'Прибавили ещё 7. Но куб растёт не поровну.') }, { v: 27 }],
    why: L('$3 \\cdot 3 \\cdot 3 = 27$. Qirra 3 marta uzun, konteynerlar 27 marta ko‘p.', '$3 \\cdot 3 \\cdot 3 = 27$. Ребро в 3 раза длиннее, а контейнеров в 27 раз больше.') },
  { to: 'moynoq', from: 'yangitosh', ride: 'bus', sky: 'dusk', f: x => 22 + 2 * (x - 10), fx: 'T = T(t)', x: [10, 14], kx: 24, ky: .82, y0: 14, ticks: [10, 11, 12, 13, 14], real: 27.5, known: [10, 14], q: 12, nx: L('kun vaqti, soat', 'время суток, ч'), ny: L('harorat, °C', 'температура, °C'), vx: 't', vy: 'T', ux: L(':00', ':00'), uy: L('°', '°'), one: true,
    story: L('Formula yo‘q, faqat o‘lchovlar bor. Igrek model bo‘yicha uchadi: bir nuqtadan ikkinchisiga to‘g‘ri chiziq bo‘ylab.', 'Формулы нет, есть только замеры. Игрек летит по модели: по прямой от одной точки до другой.'), ask: L('Soat 12:00 dagi harorat haqida nima deyish mumkin?', 'Что можно сказать о температуре в 12:00?'),
    opts: [{ v: 26, l: L('aniq 26°', 'ровно 26°'), no: L('Harorat to‘g‘ri chiziq bo‘yicha o‘zgarishi shart emas.', 'Температура не обязана меняться по прямой.') }, { v: 26, l: L('taxminan 26°, aniqrog‘ini o‘lchov aytadi', 'около 26°, точнее скажет замер') }, { v: 52, l: L('52°', '52°'), no: L('Haroratlar qo‘shilmaydi: biz 22° va 30° orasidamiz.', 'Температуры не складывают: мы между 22° и 30°.') }],
    why: L('Stansiya 27,5° ni ko‘rsatdi. Model yaqin qiymat berdi, aniq qiymatni o‘lchov berdi.', 'Станция показала 27,5°. Модель дала близкое значение, точное дал замер.') }
]
/** how to get there: the words of the buttons */
export const BY: Record<Ride, T> = { train: L('Poyezdda borish', 'Доехать на поезде'), car: L('Elektromobilda borish', 'Доехать на электромобиле'), bus: L('Shattlda borish', 'Доехать на шаттле'), air: L('Aerotaksida uchish', 'Долететь на аэротакси'), cargo: L('Elektromobilda borish', 'Доехать на электромобиле') }
export const legTo = (id: string) => LEGS.find(l => l.to === id)
