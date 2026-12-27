import type { T } from '../i18n'
import type { CityId } from './items'

const L = (uz: string, ru: string): T => ({ uz, ru })
/** what stands behind the drawn city in life: only numbers with a source, and nothing that will be out of date in a year (no «is being built», no «will open») */
export const FACT: Record<CityId, { d: T; src: string; url: string }> = {
  toshkent: { d: L('Toshkentdagi Nest One minorasining balandligi 266,5 m, unda 51 qavat bor.', 'Высота башни Nest One в Ташкенте 266,5 м, в ней 51 этаж.'), src: 'CTBUH', url: 'https://www.skyscrapercenter.com/building/nest-one/40870' },
  andijon: { d: L('Yangi Andijon uchun 4000 gektar yer ajratilgan.', 'Под Новый Андижан отведено 4000 гектаров.'), src: 'UzA', url: 'https://uza.uz/en/posts/president-reviews-the-progress-of-development-works-in-new-andijan_709765' },
  navoiy: { d: L('Navoiy viloyatidagi Masdar quyosh stansiyasining quvvati 100 MVt.', 'Мощность солнечной станции Masdar в Навоийской области 100 МВт.'), src: 'Masdar', url: 'https://masdar.ae/Global-Office-Locations/Uzbekistan' },
  beruniy: { d: L('Beruniy tumanidagi stansiyada 26 ta shamol turbinasi bor, har biri 8 MVt.', 'На станции в Берунийском районе 26 ветряков, каждый на 8 МВт.'), src: 'UzA', url: 'https://uza.uz/en/posts/construction-of-nukus-2-wind-power-plant-completed-in-karakalpakstan_960163' },
  buxoro: { d: L('Buxoroning yangi aeroporti soatiga 1200 yo‘lovchiga mo‘ljallangan.', 'Новый аэропорт Бухары рассчитан на 1200 пассажиров в час.'), src: 'president.uz', url: 'https://president.uz/en/lists/view/7596' },
  xiva: { d: L('Toshkentdan Xivagacha temir yo‘l 1022 km: tezyurar poyezd uni taxminan 7,5 soatda bosib o‘tadi.', 'От Ташкента до Хивы по железной дороге 1022 км: скоростной поезд проходит их примерно за 7,5 часа.'), src: 'Kun.uz', url: 'https://kun.uz/en/news/2026/05/05/jaloliddin-manguberdi-high-speed-train-kicks-off-service-between-tashkent-and-khiva' },
  samarqand: { d: L('Silk Road Samarkand majmuasida 8 ta mehmonxona va uzunligi 2 km ga yaqin eshkak eshish kanali bor.', 'В комплексе Silk Road Samarkand 8 отелей и гребной канал длиной около 2 км.'), src: 'president.uz', url: 'https://president.uz/en/lists/view/5455' },
  yangitosh: { d: L('Yangi Toshkentning birinchi navbati 600 ming aholiga mo‘ljallangan.', 'Первая очередь Нового Ташкента рассчитана на 600 тысяч жителей.'), src: 'Daryo', url: 'https://daryo.uz/en/2026/11/30/new-tashkent-expects-first-residents-in-spring-2027-as-15-000-apartments-near-completion/' },
  moynoq: { d: L('Mo‘ynoq yaqinida 80 gektar quruq dengiz tubiga 80 ming saksovul ko‘chati ekilgan: gektariga 1000 tadan.', 'У Муйнака на 80 гектарах бывшего дна посадили 80 тысяч саженцев саксаула: по 1000 на гектар.'), src: 'UNDP', url: 'https://www.undp.org/uzbekistan/green-aral-sea' }
}
