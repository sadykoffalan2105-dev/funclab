import type { T } from '../i18n'
import type { CityId } from './items'

const L = (uz: string, ru: string): T => ({ uz, ru })
/** what stands behind the drawn city in life: only numbers with a source */
export const FACT: Record<CityId, { d: T; src: string; url: string }> = {
  toshkent: { d: L('Nest One mamlakatdagi eng baland bino: 266,5 m, 51 qavat.', 'Nest One\u00a0— самое высокое здание страны: 266,5 м, 51 этаж.'), src: 'CTBUH', url: 'https://www.skyscrapercenter.com/building/nest-one/40870' },
  andijon: { d: L('Yangi Andijonni 2021-yildan beri 4000 gektar yerda qurishmoqda.', 'Новый Андижан строят с 2021 года на 4000 гектаров.'), src: 'UzA', url: 'https://uza.uz/en/posts/president-reviews-the-progress-of-development-works-in-new-andijan_709765' },
  navoiy: { d: L('Navoiy viloyatida 100 MVt quvvatli quyosh stansiyasi 2021-yildan beri ishlaydi.', 'В Навоийской области с 2021 года работает солнечная станция на 100 МВт.'), src: 'Masdar', url: 'https://masdar.ae/Global-Office-Locations/Uzbekistan' },
  beruniy: { d: L('Beruniy tumanidagi stansiyada 26 ta shamol turbinasi bor, har biri 8 MVt.', 'На станции в Берунийском районе 26 ветряков, каждый на 8 МВт.'), src: 'UzA', url: 'https://uza.uz/en/posts/construction-of-nukus-2-wind-power-plant-completed-in-karakalpakstan_960163' },
  buxoro: { d: L('Buxoroda yangi aeroport qurilmoqda, uning narxi 300 mln dollar.', 'В Бухаре строят новый аэропорт стоимостью 300 млн долларов.'), src: 'Daryo', url: 'https://daryo.uz/en/2026/11/04/uzbekistan-to-commission-300mn-bukhara-airport-by-independence-day/' },
  xiva: { d: L('2026-yil maydan Toshkentdan Xivaga tezyurar poyezd qatnaydi: 1022 km yo‘l, taxminan 7,5 soat.', 'С мая 2026 года из Ташкента в Хиву ходит скоростной поезд: 1022 км примерно за 7,5 часа.'), src: 'Kun.uz', url: 'https://kun.uz/en/news/2026/05/05/jaloliddin-manguberdi-high-speed-train-kicks-off-service-between-tashkent-and-khiva' },
  samarqand: { d: L('Silk Road Samarkand 2022-yilda ochilgan: 8 ta mehmonxona va uzunligi 2 km ga yaqin eshkak eshish kanali.', 'Silk Road Samarkand открыт в 2022 году: 8 отелей и гребной канал длиной около 2 км.'), src: 'president.uz', url: 'https://president.uz/en/lists/view/5455' },
  yangitosh: { d: L('Yangi Toshkentning birinchi navbati 600 ming aholiga mo‘ljallangan, birinchi oilalar 2027-yil bahorida kutilmoqda.', 'Первая очередь Нового Ташкента рассчитана на 600 тысяч жителей, первых ждут весной 2027 года.'), src: 'Daryo', url: 'https://daryo.uz/en/2026/11/30/new-tashkent-expects-first-residents-in-spring-2027-as-15-000-apartments-near-completion/' },
  moynoq: { d: L('2025-yilda Mo‘ynoq yaqinida dengiz tubiga 80 ming saksovul ko‘chati ekildi.', 'В 2025 году у Муйнака на дне моря высадили 80 тысяч саженцев саксаула.'), src: 'UNDP', url: 'https://www.undp.org/uzbekistan/green-aral-sea' }
}
