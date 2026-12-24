import { T_, type T } from '../i18n'
import { cityById } from './cities'
import { errById, type ErrId } from './errors'
import { itemById, TESTS, type CityId, type Crit } from './items'
import { LESSONS } from './method'
import { UNITS } from './pisa'
import { PROJECTS } from './projects'
import { levelOf, score, torn, CRITS, type Res } from './score'

/** Individual route: first the torn links on which others rest, then the weakest scale, then a task of the pupil's level. */
export interface Tip { go: string; n: T; why: T; k: 'xato' | 'shahar' | 'masala' | 'daftar' }
const STEP = { tezaurus: T_('tezaurus', 'тезаурус'), lab: T_('laboratoriya', 'лаборатория'), masala: T_('masala', 'задача') }
export const WEAK: Record<Crit, T> = { c: T_('Tushunchalar zaif: tezaurus kartalarini takrorlang.', 'Слабее всего понятия: повторите карточки тезауруса.'), g: T_('Grafik o‘qish zaif: laboratoriyada mashq qiling.', 'Слабее всего чтение графиков: потренируйтесь в лаборатории.'), m: T_('Model tuzish zaif: hayotiy masala yeching.', 'Слабее всего моделирование: решите жизненную задачу.'), a: T_('Tahlil zaif: mulohaza talab qiladigan masalani yeching.', 'Слабее всего анализ: решите задачу на рассуждение.') }
/** the city whose tasks brought most mistakes */
export function weakCity(r: Res): CityId | null { const n: Partial<Record<CityId, number>> = {}, s = score(r); TESTS[r.g].forEach((id, i) => { if (!s.right[i]) { const c = itemById[id].city; n[c] = (n[c] ?? 0) + 1 } }); return (Object.entries(n).sort((a, b) => b[1] - a[1])[0]?.[0] as CityId) ?? null }
export const weakCrit = (r: Res): Crit => { const s = score(r); return [...CRITS].sort((a, b) => s.crit[a] - s.crit[b])[0] }
export function advise(r: Res): Tip[] {
  const s = score(r), out: Tip[] = [], city = weakCity(r), w = weakCrit(r), st = w === 'c' ? 'tezaurus' : w === 'g' ? 'lab' : 'masala'
  for (const e of torn(s).slice(0, 3) as ErrId[]) out.push({ k: 'xato', go: 'xato/' + e, n: errById[e].n, why: s.errs[e]! >= 2 ? T_('Bu xato ikki va undan ko‘p topshiriqda chiqdi.', 'Эта ошибка встретилась в двух и более заданиях.') : T_('Bitta topshiriqda chiqdi: tekshirib ko‘ring.', 'Встретилась в одном задании: проверьте себя.') })
  if (city && s.crit[w] < 80) out.push({ k: 'shahar', go: `shahar/${city}/${st}`, n: { uz: `${cityById[city].n.uz}: ${STEP[st].uz}`, ru: `${cityById[city].n.ru}: ${STEP[st].ru}` }, why: WEAK[w] })
  const L = levelOf(s.pct), u = UNITS.filter(x => x.gr === r.g), pick = L === 'high' ? u[u.length - 1] : u.find(x => x.city === city) ?? u[0]
  if (L !== 'low') out.push({ k: 'masala', go: 'masalalar/' + pick.id, n: pick.n, why: L === 'high' ? T_('Darajangiz yuqori: murakkabroq vaziyat.', 'Ваш уровень высокий: ситуация посложнее.') : T_('Darajangizga mos hayotiy masala.', 'Жизненная задача вашего уровня.') })
  if (L === 'high') { const p = PROJECTS.find(x => x.gr === r.g)!; out.push({ k: 'daftar', go: 'daftar/' + p.id, n: p.n, why: T_('O‘z o‘lchovlaringizdan model tuzing.', 'Постройте модель по своим измерениям.') }) }
  return out
}
/** work for a level group on the lesson, by the city of the topic */
export const groupTask = (c: CityId, L: 'low' | 'mid' | 'high'): T | null => { const l = LESSONS.find(x => x.city === c); return l ? L === 'low' ? l.easy : L === 'high' ? l.hard : l.home : null }
