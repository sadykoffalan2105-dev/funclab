import { t, tt, T_, type T } from '../../i18n'
import { logs } from '../../live/log'
import { href } from '../../router'
import { Icon } from '../../ui/kit'
import { Logs } from '../kviz/logs'

const WHEN: [string, T, T][] = [
  ['5', T_('Dars boshida', 'В начале урока'), T_('Besh savol: sinf nimani eslaydi? Uzilgan iplar darsning maqsadini aytib beradi.', 'Пять вопросов: что класс помнит? Порванные нити подскажут цель урока.')],
  ['8', T_('Laboratoriyadan keyin', 'После лаборатории'), T_('Sakkiz savol va dronlar shousi: har kim bitta nuqtani topadi, grafikni sinf birga quradi.', 'Восемь вопросов и шоу дронов: каждый находит одну точку, а график класс строит вместе.')],
  ['12', T_('Darvozadan oldin', 'Перед воротами'), T_('O‘n ikki savol, keyin ikkinchi raund: u faqat uzilgan bog‘lanishlardan tuziladi.', 'Двенадцать вопросов, затем второй раунд: он собран только из порванных связей.')]
]

/** the live quiz in the cabinet: when to play it and what came out */
export function Quizzes() {
  const n = logs.use().list.length
  return <><section class="cq"><div><h2>{tt('Jonli viktorina', 'Живой квиз')}</h2><p>{tt('O‘quvchilar telefon bilan QR kod orqali kiradi va taxallus tanlaydi. Savollarga butun sinf bir vaqtda javob beradi, doskada esa ularning dronlari grafik quradi.', 'Ученики входят с телефона по QR-коду и выбирают ник. На вопросы отвечает сразу весь класс, а на доске их дроны строят график.')}</p><div class="row"><a class="btn lime big" href={href('kviz')}>{tt('Viktorinani ochish', 'Открыть квиз')}<Icon n="right" /></a></div></div><i class="drn" style="--a:0;--s:120px;background-image:url(./img/dron.webp)" aria-hidden="true" /><i class="drn" style="--a:3;--s:170px;background-image:url(./img/dron.webp)" aria-hidden="true" /></section>
    <h2 class="mt40">{tt('Qachon o‘tkazish foydali', 'Когда его проводить')}</h2><ul class="cq-w">{WHEN.map(([k, a, b]) => <li key={k}><i>{k}</i><b>{t(a)}</b><p>{t(b)}</p></li>)}</ul>
    <p class="note mt24">{tt('Viktorina ballari — bu o‘yin. Ular nazorat testlariga va tajriba hisoblariga qo‘shilmaydi. Bu yerda taxalluslar ham saqlanmaydi, faqat sonlar.', 'Очки квиза — это игра. В контрольные срезы и расчёты эксперимента они не входят. Ники здесь тоже не хранятся, только числа.')}</p>
    {n ? <><h2 class="mt40">{tt('O‘tkazilgan viktorinalar', 'Проведённые квизы')}</h2><Logs /></> : null}</>
}
