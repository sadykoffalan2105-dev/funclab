import type { T } from '../i18n'
import type { ErrId } from './errors'
import type { CityId } from './items'

/** The plot of the platform: in an empty steppe two lines are drawn, the axes. The pupil builds everything else. Every city of the route gives away one secret, a function, and the secret becomes a district of the pupil's own city: five steps are its five parts.
 *  The city stands on links, like knowledge: when a link of the thesaurus breaks, the lights of its district go out, and they come back when the link is repaired. */
const L = (uz: string, ru: string): T => ({ uz, ru })
/** a question about the plan of the city: the plan is nine graphs on one coordinate plane */
export interface Quest { q: T; opts: T[]; ok: number; why: T }
export interface Area { id: CityId; n: T; /** why the city needs it: this is said on the way to the next city */ need: T; /** what every step adds */ parts: T[]; /** what works when all five parts are ready */ done: T; /** the rule of the plan in words and as a formula */ plan: T; f: string; /** the same in one plain line for the plan */ s: string; quest: Quest }
const same = (s: string) => L(s, s)

export const AREAS: Area[] = [
  { id: 'toshkent', n: L('Minora', 'Башня'), f: 'A(-2;\\,3)', s: 'A(−2; 3)',
    need: L('Shahar baland minoradan boshlanadi: undan butun qurilish ko‘rinadi. Uning lifti sirini Toshkentda bilishadi: har bir tugmaning o‘z qavati bor.', 'Город начинается с высокой башни: с неё видно всю стройку. Секрет её лифта знают в Ташкенте: у каждой кнопки свой этаж.'),
    parts: [L('Poydevor', 'Фундамент'), L('Karkas va lift shaxtasi', 'Каркас и шахта лифта'), L('Shisha fasad', 'Стеклянный фасад'), L('Maydon', 'Площадь'), L('Lift yurdi', 'Лифт поехал')],
    done: L('Lift ishlayapti: bitta tugma — bitta qavat.', 'Лифт работает: одна кнопка — один этаж.'),
    plan: L('Minora $A(-2; 3)$ nuqtada turibdi, undan ikkala o‘qqa chiziq tushirilgan.', 'Башня стоит в точке $A(-2; 3)$, от неё проведены линии к обеим осям.'),
    quest: { q: L('$A(-2; 3)$ minora tramvay chizig‘i $y = \\frac{x}{2}$ ustida yotadimi?', 'Лежит ли башня $A(-2; 3)$ на линии трамвая $y = \\frac{x}{2}$?'), opts: [L('Ha', 'Да'), L('Yo‘q: $x = -2$ da chiziqda $y = -1$', 'Нет: при $x = -2$ на линии $y = -1$'), L('Yo‘q: $x = -2$ da chiziqda $y = 1$', 'Нет: при $x = -2$ на линии $y = 1$')], ok: 1, why: L('$-2 : 2 = -1$, minorada esa $y = 3$. Nuqta grafikda yotishi uchun koordinatalari formulaga to‘g‘ri kelishi kerak.', '$-2 : 2 = -1$, а у башни $y = 3$. Точка лежит на графике, только если её координаты подходят к формуле.') } },
  { id: 'andijon', n: L('Tramvay', 'Трамвай'), f: 'y = \\frac{x}{2}', s: 'y = x/2',
    need: L('Minora bor, lekin unga qanday yetib boriladi? Bir tekis yuradigan tramvay kerak. Bir tekis sur’at nima ekanini Yangi Andijondagi konveyerda yaxshi bilishadi.', 'Башня есть, но как до неё доехать? Нужен трамвай, который идёт ровно. Что такое ровный темп, лучше всех знают у конвейера в Новом Андижане.'),
    parts: [L('Relslar', 'Рельсы'), L('Ustunlar va simlar', 'Столбы и провода'), L('Depo', 'Депо'), L('Bekatlar', 'Остановки'), L('Tramvay yurdi', 'Трамвай поехал')],
    done: L('Tramvay bir tekis yuradi: vaqt ikki marta ko‘p bo‘lsa, yo‘l ham ikki marta ko‘p.', 'Трамвай идёт ровно: вдвое больше времени — вдвое больше пути.'),
    plan: L('Relslar $y = \\frac{x}{2}$ to‘g‘ri chizig‘i bo‘ylab yotibdi, u $O(0; 0)$ markazdan o‘tadi.', 'Рельсы лежат вдоль прямой $y = \\frac{x}{2}$, она проходит через центр $O(0; 0)$.'),
    quest: { q: L('O‘ngdagi bekat uchun $x = 6$. Uning $y$ i nechaga teng?', 'У правой остановки $x = 6$. Чему равен её $y$?'), opts: [same('$2$'), same('$3$'), same('$12$')], ok: 1, why: L('$y = 6 : 2 = 3$. Chapdagi bekatda ikkala son ham manfiy: $(-6; -3)$.', '$y = 6 : 2 = 3$. У левой остановки оба числа отрицательные: $(-6; -3)$.') } },
  { id: 'navoiy', n: L('Quyosh stansiyasi', 'Солнечная станция'), f: 'y = -\\frac{x}{4} + b', s: 'y = −x/4 + b',
    need: L('Lift va tramvayga tok kerak. Batareyali quyosh stansiyasini quramiz: energiya qanday jamg‘arilishini Navoiyda bilishadi.', 'Лифту и трамваю нужен ток. Построим солнечную станцию с батареей: как копить энергию, знают в Навои.'),
    parts: [L('Tayanchlar', 'Опоры'), L('Kabellar', 'Кабели'), L('Panellar', 'Панели'), L('Batareya', 'Батарея'), L('Shaharda chiroq yondi', 'Свет в городе')],
    done: L('Batareya energiya beryapti: ko‘chalarda chiroqlar, uylarda derazalar yondi.', 'Батарея отдаёт энергию: на улицах горят фонари, в домах — окна.'),
    plan: L('Panellarning uch qatori — uchta to‘g‘ri chiziq $y = -\\frac{x}{4} + b$. Burchak koeffitsiyenti bir xil, shuning uchun ular parallel.', 'Три ряда панелей — три прямые $y = -\\frac{x}{4} + b$. Угловой коэффициент один и тот же, поэтому они параллельны.'),
    quest: { q: L('Uch qator panel formulalari nimasi bilan farq qiladi?', 'Чем отличаются формулы трёх рядов панелей?'), opts: [L('Faqat $k$ bilan', 'Только числом $k$'), L('Faqat $b$ bilan', 'Только числом $b$'), L('$k$ bilan ham, $b$ bilan ham', 'И числом $k$, и числом $b$')], ok: 1, why: L('Hammasida $k = -\\frac{1}{4}$, $b$ esa $-2{,}2$, $-3{,}4$ va $-4{,}6$. $b$ o‘zgarsa, chiziq $y$ o‘qi bo‘ylab siljiydi.', 'У всех $k = -\\frac{1}{4}$, а $b$ равно $-2{,}2$, $-3{,}4$ и $-4{,}6$. Другое $b$ сдвигает прямую вдоль оси $y$.') } },
  { id: 'beruniy', n: L('Shamol parki', 'Ветропарк'), f: 'y = -\\frac{14}{x}', s: 'y = −14/x',
    need: L('Kechasi quyosh yo‘q, energiya esa kerak. Beruniydagidek shamol turbinalarini o‘rnatamiz: parrak qancha uzun bo‘lsa, shuncha sekin aylanadi.', 'Ночью солнца нет, а энергия нужна. Поставим ветряки, как в Беруни: чем длиннее лопасть, тем медленнее она вращается.'),
    parts: [L('Poydevorlar', 'Фундаменты'), L('Ustunlar', 'Мачты'), L('Parraklar', 'Лопасти'), L('Issiqxonalar', 'Теплицы'), L('Turbinalar aylandi', 'Ветряки закрутились')],
    done: L('Turbinalar kechasi ham ishlaydi, tok minoragacha yetib bordi.', 'Ветряки работают и ночью, ток дошёл до самой башни.'),
    plan: L('Beshta turbina $y = -\\frac{14}{x}$ giperbolasining bir shoxida turibdi. U ko‘chalarga tobora yaqinlashadi, lekin ularni kesib o‘tmaydi.', 'Пять ветряков стоят на одной ветви гиперболы $y = -\\frac{14}{x}$. Она подходит к проспектам всё ближе, но не пересекает их.'),
    quest: { q: L('Turbinalardan biri uchun $x = -7$. Uning $y$ i nechaga teng?', 'У одного из ветряков $x = -7$. Чему равен его $y$?'), opts: [same('$-2$'), same('$2$'), same('$7$')], ok: 1, why: L('$y = -14 : (-7) = 2$. Har bir turbinada koordinatalar ko‘paytmasi bir xil: $x \\cdot y = -14$.', '$y = -14 : (-7) = 2$. Произведение координат у всех ветряков одно и то же: $x \\cdot y = -14$.') } },
  { id: 'buxoro', n: L('Dronlar maydoni', 'Площадь дронов'), f: 'y = \\abs{x} - 7', s: 'y = |x| − 7',
    need: L('Energiya bayramga ham yetadi. Dronlarga Buxoroda dars beramiz: har biri o‘z joyidan markazgacha bo‘lgan masofaga teng balandlikka ko‘tariladi.', 'Энергии хватает и на праздник. Дронов обучим в Бухаре: каждый поднимается на столько, сколько от его места до центра.'),
    parts: [L('Doira maydon', 'Круглая площадь'), L('Qo‘nish chiroqlari', 'Посадочные огни'), L('Angar', 'Ангар'), L('Tribunalar', 'Трибуны'), L('Dronlar uchdi', 'Дроны взлетели')],
    done: L('Dronlar maydon ustida modul grafigini chizmoqda.', 'Дроны рисуют над площадью график модуля.'),
    plan: L('Tribunalar $y = |x| - 7$ burchagi bo‘lib turibdi: uchi $(0; -7)$ nuqtada, $y$ ko‘chasi esa simmetriya o‘qi.', 'Трибуны стоят углом $y = |x| - 7$: вершина в точке $(0; -7)$, а проспект $y$ — ось симметрии.'),
    quest: { q: L('Tribunalarning chap cheti $(-2{,}6; -4{,}4)$ nuqtada. O‘ng cheti qayerda?', 'Левый край трибун в точке $(-2{,}6; -4{,}4)$. Где правый край?'), opts: [same('$(2{,}6; -4{,}4)$'), same('$(2{,}6; 4{,}4)$'), same('$(-4{,}4; -2{,}6)$')], ok: 0, why: L('$-2{,}6$ va $2{,}6$ ning moduli bir xil, shuning uchun grafik $y$ o‘qiga nisbatan simmetrik.', 'У чисел $-2{,}6$ и $2{,}6$ модуль одинаковый, поэтому график симметричен относительно оси $y$.') } },
  { id: 'xiva', n: L('Kuzatuv kapsulasi', 'Смотровая капсула'), f: 'y = \\sqrt{x - 1} + 5', s: 'y = √(x − 1) + 5',
    need: L('Endi qurilishga balanddan qarab, ufqni ham ko‘rgimiz keladi. Balanddan qancha uzoq ko‘rinishini Xivada bilishadi.', 'Теперь хочется подняться над стройкой и увидеть горизонт. Как далеко видно с высоты, знают в Хиве.'),
    parts: [L('Asos', 'Основание'), L('Ustun', 'Мачта'), L('Kapsula', 'Капсула'), L('Amfiteatr va bog‘', 'Амфитеатр и сад'), L('Kapsula ko‘tarildi', 'Капсула поднялась')],
    done: L('Kapsula avval tez, keyin tobora sekin ko‘tariladi: ildiz ham shunday o‘sadi.', 'Капсула поднимается сначала быстро, потом всё медленнее: так растёт и корень.'),
    plan: L('Bog‘ xiyoboni $y = \\sqrt{x - 1} + 5$ bo‘ylab ketgan. $x = 1$ dan chapda u yo‘q: ildiz ostida manfiy son bo‘lib qolardi.', 'Аллея сада идёт вдоль $y = \\sqrt{x - 1} + 5$. Левее $x = 1$ её нет: под корнем оказалось бы отрицательное число.'),
    quest: { q: L('$x = 5$ bo‘lganda xiyobon qaysi $y$ dan o‘tadi?', 'Через какой $y$ проходит аллея при $x = 5$?'), opts: [same('$6$'), same('$7$'), same('$9$')], ok: 1, why: same('$\\sqrt{5 - 1} + 5 = 2 + 5 = 7$.') } },
  { id: 'samarqand', n: L('Kanal va favvora', 'Канал и фонтан'), f: 'y = \\frac{x^2}{20} - 3{,}2', s: 'y = x²/20 − 3,2',
    need: L('Issiq cho‘lda shaharga suv kerak. Kanal va favvorani boshqarishni Samarqandda o‘rganamiz.', 'В жаркой степи городу нужна вода. Управлять каналом и фонтаном научимся в Самарканде.'),
    parts: [L('O‘zan', 'Русло'), L('Quvurlar', 'Трубы'), L('Suv va ko‘priklar', 'Вода и мосты'), L('Sohil', 'Набережная'), L('Favvora otildi', 'Фонтан заработал')],
    done: L('Suv butun shaharga yetib bordi, favvora oqimlari parabola chizmoqda.', 'Вода дошла до всего города, а струи фонтана рисуют параболу.'),
    plan: L('Kanal $y = \\frac{x^2}{20} - 3{,}2$ parabolasi bo‘ylab qazilgan, favvora uning uchida: $(0; -3{,}2)$.', 'Канал вырыт по параболе $y = \\frac{x^2}{20} - 3{,}2$, фонтан бьёт в её вершине $(0; -3{,}2)$.'),
    quest: { q: L('Kanal $x$ ko‘chasini ikki joyda kesib o‘tadi. Ko‘priklar qayerda kerak?', 'Канал пересекает проспект $x$ в двух местах. Где нужны мосты?'), opts: [L('$x = -8$ va $x = 8$ da', 'При $x = -8$ и $x = 8$'), L('$x = 0$ da', 'При $x = 0$'), L('$x = -3{,}2$ va $x = 3{,}2$ da', 'При $x = -3{,}2$ и $x = 3{,}2$')], ok: 0, why: L('$\\frac{x^2}{20} = 3{,}2$, demak $x^2 = 64$. Bular funksiyaning nollari: $-8$ va $8$.', '$\\frac{x^2}{20} = 3{,}2$, значит $x^2 = 64$. Это нули функции: $-8$ и $8$.') } },
  { id: 'yangitosh', n: L('Modulli uylar', 'Дома из модулей'), f: 'y = \\frac{(x - 8)^3}{8} + 2{,}3', s: 'y = (x − 8)³/8 + 2,3',
    need: L('Energiya, suv va tramvay bor. Endi aholini kutib olamiz: bitta uyga nechta modul ketishini Yangi Toshkentda bilib olamiz.', 'Есть энергия, вода и трамвай. Пора встречать жителей: сколько модулей уйдёт на дом, узнаем в Новом Ташкенте.'),
    parts: [L('Plitalar', 'Плиты'), L('Karkas va kran', 'Каркас и кран'), L('Modullar', 'Модули'), L('Hovli', 'Двор'), L('Derazalar yondi', 'Окна зажглись')],
    done: L('Uylarda odamlar yashayapti, kechqurun derazalar yonadi.', 'В домах живут люди, вечером загораются окна.'),
    plan: L('Uylar $y = \\frac{(x - 8)^3}{8} + 2{,}3$ bo‘ylab turibdi: o‘rtadagi uy yonida ko‘cha deyarli tekis, chetlarida esa keskin buriladi.', 'Дома стоят вдоль $y = \\frac{(x - 8)^3}{8} + 2{,}3$: у среднего дома улица почти ровная, у крайних круто поворачивает.'),
    quest: { q: L('Shu ko‘cha chiqishi uchun $y = \\frac{x^3}{8}$ grafigi qayerga siljitilgan?', 'Куда сдвинули график $y = \\frac{x^3}{8}$, чтобы получилась эта улица?'), opts: [L('8 birlik o‘ngga va $2{,}3$ yuqoriga', 'На 8 вправо и на $2{,}3$ вверх'), L('8 birlik chapga va $2{,}3$ yuqoriga', 'На 8 влево и на $2{,}3$ вверх'), L('8 birlik o‘ngga va $2{,}3$ pastga', 'На 8 вправо и на $2{,}3$ вниз')], ok: 0, why: L('Qavsda $x - 8$ turibdi: grafik 8 birlik o‘ngga ketdi. Qo‘shilgan $2{,}3$ uni yuqoriga ko‘tardi.', 'В скобке стоит $x - 8$: график ушёл вправо на 8. Прибавили $2{,}3$: он поднялся вверх.') } },
  { id: 'moynoq', n: L('Yashil belbog‘', 'Зелёный пояс'), f: 'S(t) = 0{,}6 \\cdot 1{,}35^t', s: 'S = 0,6 · 1,35ᵗ',
    need: L('Oxirgi tashvish qoldi: shamol shaharga qum uchirib keladi. O‘rmon uni qanday to‘xtatishini Mo‘ynoqda bilib olamiz.', 'Осталась последняя забота: ветер несёт в город песок. Как лес его останавливает, узнаем в Муйнаке.'),
    parts: [L('Chuqurchalar', 'Лунки'), L('Tomchilatib sug‘orish', 'Капельный полив'), L('Ko‘chatlar', 'Саженцы'), L('Daraxtlar', 'Деревья'), L('O‘rmon va qushlar', 'Лес и птицы')],
    done: L('O‘rmon qumni ushlab turibdi, tepasida qushlar uchmoqda.', 'Лес держит песок, над ним кружат птицы.'),
    plan: L('O‘rmon yo‘laklari — ustunli diagramma: keyingi yo‘lak oldingisidan $1{,}35$ marta uzun.', 'Полосы леса — столбчатая диаграмма: каждая следующая в $1{,}35$ раза длиннее прежней.'),
    quest: { q: L('Yo‘laklar uchlarini to‘g‘ri chiziq bilan tutashtirib bo‘ladimi?', 'Можно ли соединить концы полос одной прямой?'), opts: [L('Ha, yo‘laklar bir xil songa uzayadi', 'Да, полосы растут на одно и то же число'), L('Yo‘q, yo‘laklar bir xil marta uzayadi', 'Нет, полосы растут в одно и то же число раз'), L('Yo‘q, yo‘laklar uzaymaydi', 'Нет, полосы не растут')], ok: 1, why: L('Har safar avvalgidan ko‘proq qo‘shiladi, shuning uchun uchlari egri chiziqda yotadi. Bu model: haqiqiy o‘rmonda uni o‘lchov bilan tekshiriladi.', 'Каждый раз прибавляется больше, чем раньше, поэтому концы лежат на кривой. Это модель: в настоящем лесу её проверяют замерами.') } }
]
export const areaOf = (id: string) => AREAS.find(a => a.id === id)!
/** the district in which a link lives */
export const HOME_OF: Record<ErrId, CityId> = { E1: 'toshkent', E2: 'navoiy', E3: 'toshkent', E4: 'toshkent', E5: 'moynoq', E6: 'navoiy', E7: 'toshkent', E8: 'toshkent', E9: 'navoiy', E10: 'beruniy', E11: 'beruniy', E12: 'samarqand', E13: 'xiva', E14: 'andijon' }
/** people who live in the city: 200 for every part */
export const PEOPLE = 200
