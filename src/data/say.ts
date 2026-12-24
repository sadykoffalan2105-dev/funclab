import { T_, type T } from '../i18n'
import type { CityId } from './items'

/** what the people of a city say when they are tapped: short hints about its function */
export const SAY: Record<CityId, T[]> = {
  toshkent: [T_('Har bir x ga faqat bitta y!', 'Каждому x — ровно один y!'), T_('Bozorda ham shunday: har bir mahsulotning o‘z narxi bor.', 'На базаре так же: у каждого товара своя цена.'), T_('Ikki xil x ga bitta y to‘g‘ri kelishi mumkin. Bu xato emas!', 'Двум разным x может отвечать один y. Это не ошибка!')],
  margilon: [T_('Atlas ikki baravar ko‘p, narxi ham ikki baravar katta.', 'Атласа вдвое больше, и цена вдвое больше.'), T_('0 metr atlas 0 so‘m turadi: grafik koordinatalar boshidan o‘tadi.', '0 метров стоят 0 сумов: график идёт через начало координат.'), T_('k bu bir metr atlasning narxi.', 'k — это цена одного метра атласа.')],
  raboti: [T_('b — qayerdan yo‘lga chiqdik, k — qanday tezlikda yuramiz.', 'b — откуда вышли, k — с какой скоростью идём.'), T_('Har soatda bir xil yo‘l bosamiz, shuning uchun grafik to‘g‘ri chiziq.', 'Каждый час проходим одинаково, поэтому график — прямая.'), T_('k = 0 bo‘lsa, karvon dam olyapti!', 'Если k = 0, караван отдыхает!')],
  urganch: [T_('G‘ildirak qancha katta bo‘lsa, shuncha sekin aylanadi.', 'Чем больше колесо, тем медленнее оно крутится.'), T_('x va y ning ko‘paytmasi o‘zgarmaydi: xy = k.', 'Произведение x и y не меняется: xy = k.'), T_('x nol bo‘la olmaydi: nolga bo‘lib bo‘lmaydi.', 'x не бывает нулём: на ноль делить нельзя.')],
  buxoro: [T_('Modul bu masofa, masofa esa manfiy bo‘lmaydi.', 'Модуль — это расстояние, а оно не бывает отрицательным.'), T_('−3 ham, 3 ham noldan bir xil uzoqlikda!', 'И −3, и 3 одинаково далеки от нуля!'), T_('Grafik uchida y nolga teng.', 'В вершине графика y равен нулю.')],
  xiva: [T_('Minora 4 baravar baland, ufq esa 2 baravar uzoq.', 'Минарет в 4 раза выше, а горизонт в 2 раза дальше.'), T_('Manfiy sondan ildiz chiqmaydi: grafik noldan boshlanadi.', 'Из отрицательного числа корень не извлечь: график начинается с нуля.'), T_('√x doim o‘sadi, lekin borgan sari sekinroq.', '√x всегда растёт, но всё медленнее.')],
  samarqand: [T_('Favvora suvi parabola chizadi!', 'Струя фонтана рисует параболу!'), T_('Eng baland nuqta parabolaning uchi.', 'Самая высокая точка — вершина параболы.'), T_('a manfiy bo‘lsa, shoxlar pastga qaraydi.', 'Если a отрицательное, ветви смотрят вниз.')],
  shahrisabz: [T_('Qirra 2 baravar uzun, hajm esa 8 baravar katta!', 'Ребро в 2 раза длиннее, а объём в 8 раз больше!'), T_('(−2)³ = −8: kub manfiy ham bo‘ladi.', '(−2)³ = −8: куб бывает и отрицательным.'), T_('Grafik koordinatalar boshiga nisbatan simmetrik.', 'График симметричен относительно начала координат.')],
  moynoq: [T_('Bir paytlar bu yerda dengiz bor edi.', 'Когда-то здесь было море.'), T_('Grafik pasayyapti: dengiz kichraymoqda.', 'График идёт вниз: море уменьшается.'), T_('Model haqiqatni soddalashtirib ko‘rsatadi.', 'Модель — упрощённый портрет действительности.')]
}
export const ANIMAL: Record<string, T> = { mushuk: T_('Miyov!', 'Мяу!'), ordak: T_('G‘aq-g‘aq!', 'Кря-кря!'), eshak: T_('Hang-hang!', 'Иа-иа!') }
