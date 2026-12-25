import type { T } from '../i18n'
import { CITIES, cityById } from '../data/cities'
import { build, byErr, ITEMS, itemById, type CityId, type Crit } from '../data/items'
import type { ErrId } from '../data/errors'
import { pick, rng, shuffle } from '../math/fn'

/** Rules of the live quiz without any network and pictures: which questions come, who is right, how many points. The board keeps the only true copy of the game. */
export type Topic = CityId | '7' | '8' | '9' | 'all'
/** q: a question with four answers; s: a drone show, every pupil is one point of the graph */
export interface Ask { k: 'q' | 's'; id: string; v: number }
export interface Ans { o: number; ms: number; ok: boolean; e?: ErrId }
export interface Pl { id: string; tag: string; no: number; n: string; a: number; seen: number; run: number; sc: number[]; ans: (Ans | null)[]; bot?: 1 }
export type Phase = 'lobby' | 'ready' | 'ask' | 'show' | 'race' | 'end'
export interface Game { code: string; topic: Topic; ph: Phase; asks: Ask[]; i: number; dur: number; end: number; pl: Pl[]; out: string[]; no: number; lock: boolean; fast: boolean; gen: boolean; tempo: number; demo: boolean; round: number; day: string }

const L = (uz: string, ru: string): T => ({ uz, ru })
type Bad = (x: number) => [number, ErrId][]
/** A drone show: every pupil gets an own x and finds y. Right drones stand on the graph, wrong ones beside it. `bad`: what comes out of a typical mistake */
export interface Sky { id: string; city: CityId; tex: string; f: (x: number) => number; xs: number[]; y: [number, number]; bad: Bad; say: T }
const span = (a: number, b: number, s = 1) => Array.from({ length: Math.round((b - a) / s) + 1 }, (_, i) => a + i * s)
const lin = (k: number, b: number): Bad => x => [[k * x - b, 'E14'], [-k * x + b, 'E14'], [b * x + k, 'E9'], [k * x, 'E9'], [k + x + b, 'E10']]
export const SKY: Sky[] = [
  { id: 't1', city: 'toshkent', tex: 'y = 2x - 1', f: x => 2 * x - 1, xs: span(-3, 4), y: [-8, 8], bad: lin(2, -1), say: L('Har kim o‘z $x$ iga bitta $y$ topdi. Nuqtalar birga funksiya grafigini chizdi.', 'Каждый нашёл для своего $x$ один $y$. Вместе точки нарисовали график функции.') },
  { id: 't2', city: 'toshkent', tex: 'y = 5 - x', f: x => 5 - x, xs: span(-2, 7), y: [-8, 8], bad: x => [[5 + x, 'E14'], [x - 5, 'E14'], [-5 * x, 'E9']], say: L('Bitta qoida hamma $x$ uchun ishladi. Funksiya — shu qoida.', 'Одно правило сработало для всех $x$. Такое правило и есть функция.') },
  { id: 'p1', city: 'andijon', tex: 'y = 1{,}5x', f: x => 1.5 * x, xs: span(-6, 6, 2), y: [-10, 10], bad: x => [[-1.5 * x, 'E14'], [x + 1.5, 'E10'], [15 * x, 'E10']], say: L('Hamma nuqta koordinatalar boshidan o‘tuvchi bitta to‘g‘ri chiziqda: $y : x$ doim 1,5 ga teng.', 'Все точки на одной прямой через начало координат: $y : x$ всегда равно 1,5.') },
  { id: 'p2', city: 'andijon', tex: 'y = -2x', f: x => -2 * x, xs: span(-4, 4), y: [-10, 10], bad: x => [[2 * x, 'E14'], [x - 2, 'E10']], say: L('$k = -2$ manfiy: $x$ o‘ngga ketgan sari dronlar pastlaydi.', '$k = -2$ отрицательный: чем правее $x$, тем ниже дроны.') },
  { id: 'l1', city: 'navoiy', tex: 'y = -x + 3', f: x => 3 - x, xs: span(-4, 7), y: [-8, 8], bad: x => [[x + 3, 'E14'], [-x - 3, 'E14'], [3 * x - 1, 'E9'], [-x, 'E9']], say: L('$x = 0$ da dron 3 balandlikda: bu $b$. Har qadamda bittaga pastlaydi: bu $k = -1$.', 'При $x = 0$ дрон на высоте 3: это $b$. На каждом шаге на единицу ниже: это $k = -1$.') },
  { id: 'l2', city: 'navoiy', tex: 'y = 0{,}5x + 2', f: x => .5 * x + 2, xs: span(-8, 8, 2), y: [-8, 8], bad: x => [[-.5 * x + 2, 'E14'], [2 * x + .5, 'E9'], [.5 * x, 'E9'], [.5 * x - 2, 'E14']], say: L('$b = 2$ boshlanish, $k = 0{,}5$ qadam: ikki qadamda bir pog‘ona yuqori.', '$b = 2$ задаёт начало, $k = 0{,}5$ — шаг: за два шага на единицу выше.') },
  { id: 'i1', city: 'beruniy', tex: 'y = \\frac{8}{x}', f: x => 8 / x, xs: [-8, -4, -2, -1, 1, 2, 4, 8], y: [-10, 10], bad: x => [[-8 / x, 'E14'], [8 * x, 'E10'], [8 - x, 'E10'], [x / 8, 'E7']], say: L('Dronlar ikki tarmoqqa bo‘lindi. $x = 0$ hech kimga tushmadi: nolga bo‘lib bo‘lmaydi.', 'Дроны разделились на две ветви. $x = 0$ никому не достался: на ноль делить нельзя.') },
  { id: 'i2', city: 'beruniy', tex: 'y = \\frac{6}{x}', f: x => 6 / x, xs: [-6, -3, -2, -1, 1, 2, 3, 6], y: [-10, 10], bad: x => [[-6 / x, 'E14'], [6 * x, 'E10'], [6 - x, 'E10'], [x / 6, 'E7']], say: L('Har bir dron uchun $x \\cdot y = 6$. Shu ko‘paytma giperbolani ushlab turadi.', 'У каждого дрона $x \\cdot y = 6$. Это произведение и держит гиперболу.') },
  { id: 'a1', city: 'buxoro', tex: 'y = \\abs{x} - 2', f: x => Math.abs(x) - 2, xs: span(-6, 6), y: [-8, 8], bad: x => [[x - 2, 'E14'], [Math.abs(x) + 2, 'E14'], [Math.abs(x - 2), 'E12']], say: L('$x$ va $-x$ bir xil balandlikda: chap va o‘ng tomon ko‘zgudagidek.', '$x$ и $-x$ на одной высоте: левая и правая стороны как в зеркале.') },
  { id: 'a2', city: 'buxoro', tex: 'y = \\abs{x - 1}', f: x => Math.abs(x - 1), xs: span(-5, 7), y: [-8, 8], bad: x => [[x - 1, 'E14'], [Math.abs(x + 1), 'E12'], [Math.abs(x) - 1, 'E12']], say: L('Eng pastki dron $x = 1$ da: aynan shu yerda modul ichi nolga teng.', 'Самый нижний дрон стоит при $x = 1$: именно там под модулем ноль.') },
  { id: 'x1', city: 'xiva', tex: 'y = \\sqrt{x}', f: Math.sqrt, xs: [0, 1, 4, 9, 16, 25], y: [-2, 13], bad: x => [[x / 2, 'E10'], [x * x, 'E10'], [-Math.sqrt(x), 'E13']], say: L('$x$ tobora tez o‘sdi, $y$ esa har safar bittaga: ildiz sekinlashib o‘sadi.', '$x$ рос всё быстрее, а $y$ каждый раз на единицу: корень растёт всё медленнее.') },
  { id: 's1', city: 'samarqand', tex: 'y = x^2 - 4', f: x => x * x - 4, xs: span(-3, 3), y: [-13, 13], bad: x => [[-x * x - 4, 'E14'], [2 * x - 4, 'E10'], [(x - 4) ** 2, 'E12'], [x * x + 4, 'E14']], say: L('Eng pastki dron $x = 0$ da, uning ikki tomoni bir xil: bu parabola uchi va simmetriya o‘qi.', 'Самый нижний дрон при $x = 0$, а по бокам всё одинаково: это вершина и ось симметрии параболы.') },
  { id: 's2', city: 'samarqand', tex: 'y = -x^2 + 6', f: x => 6 - x * x, xs: span(-3, 3), y: [-13, 13], bad: x => [[x * x + 6, 'E14'], [6 - 2 * x, 'E10'], [x * x - 6, 'E14']], say: L('$x^2$ oldidagi minus tarmoqlarni pastga qaratdi, 6 esa uchini yuqoriga ko‘tardi.', 'Минус перед $x^2$ направил ветви вниз, а 6 подняло вершину вверх.') },
  { id: 'k1', city: 'yangitosh', tex: 'y = x^3', f: x => x ** 3, xs: span(-2, 2), y: [-9, 9], bad: x => [[Math.abs(x) ** 3 * (x < 0 ? 1 : -1), 'E14'], [3 * x, 'E10'], [x * x, 'E10']], say: L('$-2$ va $2$ qarama-qarshi balandlikda: grafik koordinatalar boshiga nisbatan simmetrik.', 'У $-2$ и $2$ противоположные высоты: график симметричен относительно начала координат.') }
]
export const skyById = Object.fromEntries(SKY.map(s => [s.id, s])) as Record<string, Sky>
/** which x the pupil with this seat number gets */
export const xOf = (s: Sky, v: number, no: number) => s.xs[((no - 1) * (s.xs.length % 3 ? 3 : s.xs.length % 5 ? 5 : 1) + v) % s.xs.length]

const inTopic = (tp: Topic) => (c: CityId) => tp === 'all' || c === tp || String(cityById[c].gr) === tp
export const topicName = (tp: Topic): T => tp === 'all' ? L('7–9-sinf, hamma funksiyalar', '7–9 классы, все функции') : tp === '7' || tp === '8' || tp === '9' ? L(`${tp}-sinf funksiyalari`, `Функции ${tp} класса`) : cityById[tp].topic
export const topicCity = (tp: Topic): CityId => tp in cityById ? tp as CityId : CITIES.find(c => inTopic(tp)(c.id))!.id
/** criteria take turns, no question comes twice, every fourth one is a drone show */
export function plan(tp: Topic, n: number, seed: number, show = true, not: string[] = []): Ask[] {
  const r = rng(seed), ok = inTopic(tp), pool = shuffle(ITEMS.filter(i => ok(i.city)), r), had = new Map<string, number[]>(not.map(id => [id, [0]])), of = (id: string) => had.get(id) ?? [], sky = show ? shuffle(SKY.filter(s => ok(s.city)), r) : [], out: Ask[] = [], turn: Crit[] = ['c', 'g', 'm', 'a']; let k = 0
  /* a task comes again only when all the others have been, and then with other numbers */
  const next = (): Ask | null => { for (let was = 0; was < 4; was++) for (let j = 0; j < 4; j++) { const q = pool.find(i => i.crit === turn[(k + j) % 4] && of(i.id).length === was), vs = q ? [3, 4, 5].filter(v => !of(q.id).includes(v)) : []; if (!q || !vs.length) continue; const v = vs[Math.floor(r() * vs.length)]; k += j + 1; had.set(q.id, [...of(q.id), v]); return { k: 'q', id: q.id, v } } return null }
  while (out.length < n) { const s = out.length % 4 === 2 ? sky.shift() : undefined, a = s ? { k: 's' as const, id: s.id, v: Math.floor(r() * 5) } : next(); if (!a) break; out.push(a) }
  return out
}
/** the second round: only questions that can show whether the torn links hold again */
export function repair(errs: ErrId[], n: number, seed: number, not: Ask[]): Ask[] {
  const r = rng(seed), was = new Set(not.map(a => a.id + a.v)), used = new Set<string>(), out: Ask[] = []
  for (let k = 0; out.length < n && k < n * 6; k++) { const e = errs[k % errs.length], p = shuffle(byErr(e).filter(i => !used.has(i.id)), r); if (!p.length) continue; const i = p[0], v = [3, 4, 5].find(v => !was.has(i.id + v)); if (v === undefined) { used.add(i.id); continue } used.add(i.id); out.push({ k: 'q', id: i.id, v }) }
  return out
}
const BASE: Record<Crit, number> = { c: 30, g: 35, m: 50, a: 45 }
export const secs = (a: Ask, tempo: number) => Math.round((a.k === 's' ? 40 : BASE[itemById[a.id].crit]) * tempo / 5) * 5

export function judge(a: Ask, no: number, o: number): { ok: boolean; e?: ErrId } {
  if (a.k === 'q') { const q = build(a.id, a.v).opts[o]; return q ? { ok: !!q.ok, e: q.e } : { ok: false } }
  const s = skyById[a.id], x = xOf(s, a.v, no), near = (p: number, q: number) => Math.abs(p - q) < 1e-6; if (near(s.f(x), o)) return { ok: true }
  return { ok: false, e: s.bad(x).find(([y]) => near(y, o) && !near(y, s.f(x)))?.[1] }
}
/** errors the question can show: a right answer confirms these links */
export const checks = (a: Ask): ErrId[] => a.k === 'q' ? [...new Set(build(a.id, a.v).opts.flatMap(o => o.e ? [o.e] : []))] : [...new Set(skyById[a.id].xs.flatMap(x => skyById[a.id].bad(x).map(b => b[1])))]
/** speed gives at most a half of the points; in a drone show everybody has another x, so the speed does not count there */
export const points = (ok: boolean, ms: number, dur: number, fast: boolean, run: number) => ok ? Math.round((1000 - (fast ? 500 * Math.min(1, ms / dur) : 0)) / 10) * 10 + Math.min(3, Math.max(0, run - 1)) * 100 : 0

export const total = (p: Pl) => p.sc[p.sc.length - 1] ?? 0
/** best first; equal points share a place */
export function places(pl: Pl[]): { p: Pl; at: number }[] { const s = pl.slice().sort((a, b) => total(b) - total(a) || a.no - b.no); let at = 0; return s.map((p, i) => { if (!i || total(p) < total(s[i - 1])) at = i + 1; return { p, at } }) }
/** closes a question: whoever gave no answer gets nothing and loses the row */
export function close(g: Game): Pl[] {
  const a = g.asks[g.i]; return g.pl.map(p => { const x = p.ans[g.i] ?? null, run = x?.ok ? p.run + 1 : 0, sc = p.sc.slice(); while (sc.length < g.i) sc.push(sc[sc.length - 1] ?? 0); sc[g.i] = (sc[g.i - 1] ?? 0) + (x ? points(x.ok, x.ms, g.dur, g.fast && a.k === 'q', run) : 0); return { ...p, run, sc } })
}
export interface Row { a: Ask; n: number; ok: number; cnt: number[]; top: ErrId | null; topN: number }
/** what the class did with one question */
export function row(g: Game, i: number): Row {
  const a = g.asks[i], cnt = [0, 0, 0, 0], m = new Map<ErrId, number>(); let n = 0, ok = 0
  for (const p of g.pl) { const x = p.ans[i]; if (!x) continue; n++; if (x.ok) ok++; else if (x.e) m.set(x.e, (m.get(x.e) ?? 0) + 1); if (a.k === 'q' && x.o in cnt) cnt[x.o]++ }
  const t = [...m].sort((p, q) => q[1] - p[1])[0]; return { a, n, ok, cnt, top: t?.[0] ?? null, topN: t?.[1] ?? 0 }
}
/** links torn in this class: how many pupils and who; the most frequent first */
export function torn(g: Game): { e: ErrId; who: Pl[] }[] {
  const m = new Map<ErrId, Pl[]>(); for (const p of g.pl) for (const e of new Set(p.ans.flatMap(x => x && !x.ok && x.e ? [x.e] : []))) m.set(e, [...(m.get(e) ?? []), p])
  return [...m].map(([e, who]) => ({ e, who })).sort((a, b) => b.who.length - a.who.length || +a.e.slice(1) - +b.e.slice(1))
}
export const COLS = ['#c5f04a', '#ffc02e', '#ff7a62', '#4fd3dd', '#8fb2ff', '#ffffff', '#ff9ad5', '#ffa94d']
/** a short print of a text: two devices find out whether they have the same question */
export const print = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(36) }
export const mark = (a: Ask) => print(a.k === 'q' ? JSON.stringify(build(a.id, a.v).q) + build(a.id, a.v).opts.map(o => JSON.stringify(o.x ?? '') + (o.ok ? 1 : 0)).join() : skyById[a.id]?.tex ?? '')

/** ready-made names: funny, short and never rude */
const NM = [['Быстрый', 'Быстрая', 'Tezkor'], ['Смелый', 'Смелая', 'Dovyurak'], ['Умный', 'Умная', 'Aqlli'], ['Весёлый', 'Весёлая', 'Quvnoq'], ['Яркий', 'Яркая', 'Yorqin'], ['Меткий', 'Меткая', 'Mergan'], ['Ловкий', 'Ловкая', 'Epchil'], ['Звёздный', 'Звёздная', 'Yulduzli'], ['Космический', 'Космическая', 'Kosmik'], ['Хитрый', 'Хитрая', 'Ayyor'], ['Сильный', 'Сильная', 'Kuchli'], ['Тихий', 'Тихая', 'Sokin']]
const NN: [string, 0 | 1, string][] = [['Икс', 0, 'Iks'], ['Игрек', 0, 'Igrek'], ['Модуль', 0, 'Modul'], ['Корень', 0, 'Ildiz'], ['Куб', 0, 'Kub'], ['Дрон', 0, 'Dron'], ['Вектор', 0, 'Vektor'], ['График', 0, 'Grafik'], ['Аист', 0, 'Laylak'], ['Парабола', 1, 'Parabola'], ['Гипербола', 1, 'Giperbola'], ['Прямая', 1, 'Chiziq'], ['Формула', 1, 'Formula'], ['Вершина', 1, 'Cho‘qqi'], ['Ракета', 1, 'Raketa'], ['Точка', 1, 'Nuqta'], ['Таблица', 1, 'Jadval'], ['Комета', 1, 'Kometa']]
export const nick = (r = Math.random): T => { const a = pick(NM, r), n = pick(NN, r); return L(`${a[2]} ${n[2]}`, `${a[n[1]]} ${n[0]}`) }
export const cleanNick = (s: string) => s.replace(/[^\p{L}\p{N} .\-_'’‘]/gu, '').replace(/\s+/g, ' ').trimStart().slice(0, 16)
