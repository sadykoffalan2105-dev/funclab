import { T_, type T } from '../i18n'
import { alpha, chi2, fisher, holm, itemRest, mannWhitney, mean, paired, sd, tTest, welch, type ChiRes, type TRes } from '../math/stats'
import { ERR, type ErrId } from './errors'
import { itemById, TESTS, type Crit, type Grade } from './items'
import { score, type Res } from './score'
import type { Cab } from './teach'

/** Comparison of the experimental and the control group. Only pupils who wrote both tests are compared. */
export interface Pupil { cls: string; no: number; g: Grade; a: Res; b: Res; c?: Res }
export type Three = [number, number, number]            // low, middle, high
export interface Stage { s: 0 | 1 | 2; e: number[]; c: number[]; lev: { e: Three; c: Three }; chi: ChiRes | null; fish: number | null; t: TRes | null; w: { t: number; df: number; p: number } | null; u: { U: number; z: number; p: number } | null }
export type CritK = 'mot' | 'cog' | 'act'
export interface ErrCmp { e: ErrId; n: [number, number, number, number]; tot: [number, number]; p: number; adj: number; exact: boolean }
export interface Exper { g: Grade | 0; e: Pupil[]; c: Pupil[]; lost: { e: number; c: number }; st: Stage[]; pe: TRes | null; pc: TRes | null; gain: TRes | null; k0: number; k1: number; crit: { k: CritK; m: [number, number, number, number]; n: [number, number]; t: TRes | null }[]; err: ErrCmp[]; rel: { g: Grade; s: 0 | 1; a: number | null; n: number }[] }

const LV = { low: 0, mid: 1, high: 2 } as const
const three = (R: Res[]): Three => { const o: Three = [0, 0, 0]; R.forEach(r => o[LV[score(r).level]]++); return o }
export function pupils(d: Cab, t: 'e' | 'c', g: Grade | 0): { P: Pupil[]; lost: number } {
  const ids = new Map(d.cls.filter(c => c.t === t && (!g || c.g === g)).map(c => [c.id, c])), m = new Map<string, Partial<Record<0 | 1 | 2, Res>>>()
  for (const r of d.res) { const c = ids.get(r.cls); if (!c || r.s === 3 || r.g !== c.g) continue; const k = r.cls + '|' + r.no, o = m.get(k) ?? {}; o[r.s] = r; m.set(k, o) }
  const P: Pupil[] = []; let lost = 0; for (const o of m.values()) if (o[0] && o[1]) P.push({ cls: o[0].cls, no: o[0].no, g: o[0].g, a: o[0], b: o[1], c: o[2] }); else lost++
  return { P: P.sort((a, b) => a.cls.localeCompare(b.cls) || a.no - b.no), lost }
}
const pct = (r: Res) => 100 * score(r).n / score(r).right.length
export function exper(d: Cab, g: Grade | 0): Exper | null {
  const E = pupils(d, 'e', g), C = pupils(d, 'c', g), e = E.P, c = C.P; if (e.length < 2 || c.length < 2) return null
  const stage = (s: 0 | 1 | 2): Stage | null => {
    const get = (p: Pupil) => s === 0 ? p.a : s === 1 ? p.b : p.c, re = e.map(get).filter(Boolean) as Res[], rc = c.map(get).filter(Boolean) as Res[]; if (re.length < 2 || rc.length < 2) return null
    const x = re.map(pct), y = rc.map(pct), le = three(re), lc = three(rc), chi = chi2([le, lc]), two = [0, 1, 2].filter(i => le[i] + lc[i] > 0)
    return { s, e: x, c: y, lev: { e: le, c: lc }, chi, fish: chi?.low && two.length === 2 ? fisher(le[two[0]], le[two[1]], lc[two[0]], lc[two[1]]) : null, t: tTest(x, y), w: welch(x, y), u: mannWhitney(x, y) }
  }
  const st = [stage(0)!, stage(1)!, stage(2)].filter(Boolean) as Stage[], pr = (P: Pupil[]) => paired(P.map(p => pct(p.a)), P.map(p => pct(p.b))), gn = (P: Pupil[]) => P.map(p => pct(p.b) - pct(p.a))
  const crit = (['mot', 'cog', 'act'] as CritK[]).map(k => { const v = (r: Res) => score(r)[k], ok = (P: Pupil[]) => P.filter(p => v(p.a) !== null && v(p.b) !== null), ee = ok(e), cc = ok(c), z = (P: Pupil[], f: 'a' | 'b') => P.map(p => v(p[f]) as number); return { k, m: [mean(z(ee, 'a')), mean(z(ee, 'b')), mean(z(cc, 'a')), mean(z(cc, 'b'))] as [number, number, number, number], n: [ee.length, cc.length] as [number, number], t: tTest(z(ee, 'b'), z(cc, 'b')) } })
  /* a stable error: the same torn link in two or more tasks of one test */
  const bad = (r: Res, id: ErrId) => (score(r).errs[id] ?? 0) >= 2, seen = (r: Res, id: ErrId) => (score(r).seen[id] ?? 0) >= 2
  const rows = ERR.map(({ id }) => { const ee = e.filter(p => seen(p.a, id) && seen(p.b, id)), cc = c.filter(p => seen(p.a, id) && seen(p.b, id)), q = (P: Pupil[], f: 'a' | 'b') => P.filter(p => bad(p[f], id)).length; return { e: id, n: [q(ee, 'a'), q(ee, 'b'), q(cc, 'a'), q(cc, 'b')] as [number, number, number, number], tot: [ee.length, cc.length] as [number, number] } }).filter(x => x.tot[0] > 1 && x.tot[1] > 1 && x.n.some(v => v > 0))
  const ps = rows.map(x => { const [, a, , b] = x.n, [n, m] = x.tot, ch = chi2([[a, n - a], [b, m - b]]); return ch && !ch.low ? { p: ch.p, exact: false } : { p: fisher(a, n - a, b, m - b), exact: true } }), adj = holm(ps.map(x => x.p))
  const rel = ([7, 8, 9] as Grade[]).flatMap(gr => ([0, 1] as const).map(s => { const R = [...e, ...c].filter(p => p.g === gr).map(p => s ? p.b : p.a); return { g: gr, s, n: R.length, a: R.length >= 10 ? alpha(R.map(r => score(r).right.map(Number))) : null } })).filter(x => x.n)
  return { g, e, c, lost: { e: E.lost, c: C.lost }, st, pe: pr(e), pc: pr(c), gain: tTest(gn(e), gn(c)), k0: mean(st[0].e) / mean(st[0].c), k1: mean(st[1].e) / mean(st[1].c), crit, err: rows.map((x, i) => ({ ...x, ...ps[i], adj: adj[i] })).sort((a, b) => (b.n[0] + b.n[2]) - (a.n[0] + a.n[2])), rel }
}

/* ---------- quality of the tasks ---------- */
export interface Psy { id: string; i: number; crit: Crit; p: number; r: number | null; bad: 'easy' | 'hard' | 'weak' | null }
export function psycho(R: Res[]): { rows: Psy[]; a: number | null; n: number } | null {
  if (R.length < 10) return null; const g = R[0].g, S = R.filter(r => r.g === g), X = S.map(r => score(r).right.map(Number))
  return { n: S.length, a: alpha(X), rows: TESTS[g].map((id, i) => { const p = mean(X.map(x => x[i])), r = itemRest(X, i); return { id, i, crit: itemById[id].crit, p, r, bad: p > .9 ? 'easy' : p < .15 ? 'hard' : r !== null && r < .15 ? 'weak' : null } }) }
}

/* ---------- words ---------- */
const fix = (v: number, d: number) => v.toFixed(d).replace(/^-(?=0[.0]*$)/, '').replace('-', '−').replace('.', ',')
export const f1 = (v: number) => fix(v, 1), f2 = (v: number) => fix(v, 2), pv = (p: number) => p < .001 ? 'p < 0,001' : `p = ${fix(p, 3)}`
export const size = (d: number): T => { const a = Math.abs(d); return a < .2 ? T_('deyarli yo‘q', 'почти отсутствует') : a < .5 ? T_('kichik', 'малый') : a < .8 ? T_('o‘rtacha', 'средний') : T_('katta', 'большой') }
const cat = (...x: T[]): T => ({ uz: x.map(y => y.uz).join(' '), ru: x.map(y => y.ru).join(' ') })
/** Cautious wording: "not proved" is never turned into "equal", and nothing is said about causes. */
export function words(x: Exper): { t: T; b: T }[] {
  const [s0, s1, s2] = [x.st[0], x.st[1], x.st.find(s => s.s === 2)], out: { t: T; b: T }[] = []
  const two = (s: Stage): T => T_(`tajriba guruhida ${f1(mean(s.e))}% (n = ${s.e.length}, SD = ${f1(sd(s.e))}), nazorat guruhida ${f1(mean(s.c))}% (n = ${s.c.length}, SD = ${f1(sd(s.c))})`, `в экспериментальной группе — ${f1(mean(s.e))}% (n = ${s.e.length}, SD = ${f1(sd(s.e))}), в контрольной — ${f1(mean(s.c))}% (n = ${s.c.length}, SD = ${f1(sd(s.c))})`)
  const tt = (t: TRes): T => T_(`t = ${f2(t.t)} (kritik qiymat ${f2(t.crit)}, df = ${t.df}, ${pv(t.p)})`, `t = ${f2(t.t)} (критическое значение ${f2(t.crit)}, df = ${t.df}, ${pv(t.p)})`), ch = (s: Stage): T => s.chi ? T_(`χ² = ${f2(s.chi.x)} (kritik qiymat ${f2(s.chi.crit)}, df = ${s.chi.df}, ${pv(s.chi.p)})`, `χ² = ${f2(s.chi.x)} (критическое значение ${f2(s.chi.crit)}, df = ${s.chi.df}, ${pv(s.chi.p)})`) : T_('', '')
  const low = (s: Stage): T => s.chi?.low ? T_('Ayrim katakda kutilgan son 5 dan kam, shuning uchun χ² ni ehtiyotkorlik bilan talqin qiling.', 'В некоторых клетках ожидаемое число меньше 5, поэтому χ² трактуйте осторожно.') : T_('', '')
  const eq0 = (s0.t?.p ?? 1) > .05 && (s0.chi?.p ?? 1) > .05
  out.push({ t: T_('Tajribadan oldin', 'До эксперимента'), b: cat(T_('O‘rtacha natija', 'Средний результат'), two(s0), T_('.', '.'), s0.t ? T_(`Styudent mezoni: ${tt(s0.t).uz}.`, `Критерий Стьюдента: ${tt(s0.t).ru}.`) : T_('', ''), s0.chi ? T_(`Darajalar bo‘yicha: ${ch(s0).uz}.`, `По уровням: ${ch(s0).ru}.`) : T_('', ''), eq0 ? T_('Boshlang‘ich darajada statistik ahamiyatli farq topilmadi.', 'Статистически значимого различия начального уровня не обнаружено.') : T_('Guruhlar boshidanoq farq qiladi: xulosada o‘sishni solishtiring.', 'Группы различались с самого начала: в выводе сравнивайте прирост.'), low(s0)) })
  if (s1.t) { const t = s1.t, up = t.diff > 0, sig = t.p < .05
    out.push({ t: T_('Tajribadan keyin', 'После эксперимента'), b: cat(T_('O‘rtacha natija', 'Средний результат'), two(s1), T_('.', '.'), T_(`Farq ${f1(t.diff)} foiz punkti, 95% ishonch oralig‘i ${f1(t.lo)} dan ${f1(t.hi)} gacha. Styudent mezoni: ${tt(t).uz}.`, `Разность ${f1(t.diff)} процентного пункта, 95% доверительный интервал от ${f1(t.lo)} до ${f1(t.hi)}. Критерий Стьюдента: ${tt(t).ru}.`),
      sig ? up ? T_(`Tajriba guruhining natijasi statistik ahamiyatli yuqori, ta’sir hajmi ${size(t.d).uz} (Koen d = ${f2(t.d)}).`, `Результат экспериментальной группы статистически значимо выше, размер эффекта ${size(t.d).ru} (d Коэна = ${f2(t.d)}).`) : T_('Tajriba guruhining natijasi statistik ahamiyatli past: sababini tahlil qiling.', 'Результат экспериментальной группы статистически значимо ниже: разберите причину.') : T_('Farq isbotlanmadi: bu ma’lumotlar guruhlar farq qiladi deyishga yetarli emas.', 'Различие не доказано: этих данных недостаточно, чтобы утверждать, что группы различаются.'),
      s1.chi ? T_(`Darajalar taqsimoti: ${ch(s1).uz}.`, `Распределение по уровням: ${ch(s1).ru}.`) : T_('', ''), low(s1)) }) }
  if (x.pe && x.pc) out.push({ t: T_('O‘sish', 'Прирост'), b: cat(T_(`Tajriba guruhi ${f1(x.pe.diff)}, nazorat guruhi ${f1(x.pc.diff)} foiz punktiga o‘sdi.`, `Экспериментальная группа прибавила ${f1(x.pe.diff)}, контрольная — ${f1(x.pc.diff)} процентного пункта.`), x.gain ? T_(`O‘sishlar farqi ${f1(x.gain.diff)}: ${tt(x.gain).uz}.`, `Разность приростов ${f1(x.gain.diff)}: ${tt(x.gain).ru}.`) : T_('', ''), T_(`O‘rtachalar nisbati oldin ${f2(x.k0)}, keyin ${f2(x.k1)}.`, `Отношение средних: до ${f2(x.k0)}, после ${f2(x.k1)}.`)) })
  const sg = x.err.filter(e => e.adj < .05), nm = (e: ErrId) => ERR.find(q => q.id === e)!.n
  out.push({ t: T_('Xatolar', 'Ошибки'), b: sg.length ? T_(`Xolm tuzatishidan keyin ham farq ahamiyatli bo‘lgan barqaror xatolar: ${sg.map(e => `«${nm(e.e).uz}» (${e.n[1]}/${e.tot[0]} va ${e.n[3]}/${e.tot[1]})`).join(', ')}.`, `Устойчивые ошибки, по которым различие значимо и после поправки Холма: ${sg.map(e => `«${nm(e.e).ru}» (${e.n[1]}/${e.tot[0]} и ${e.n[3]}/${e.tot[1]})`).join(', ')}.`) : T_('Alohida xatolar bo‘yicha Xolm tuzatishidan keyin ahamiyatli farq yo‘q. Ulushlarni jadvalda ko‘rsating, lekin isbotlangan deb yozmang.', 'По отдельным ошибкам после поправки Холма значимых различий нет. Доли можно привести в таблице, но не как доказанный факт.') })
  if (s2?.t) out.push({ t: T_('Kechiktirilgan nazorat', 'Отсроченный контроль'), b: cat(T_('O‘rtacha natija', 'Средний результат'), two(s2), T_('.', '.'), T_(`Styudent mezoni: ${tt(s2.t).uz}.`, `Критерий Стьюдента: ${tt(s2.t).ru}.`), s2.t.p < .05 && s2.t.diff > 0 ? T_('Farq saqlanib qoldi.', 'Различие сохранилось.') : T_('Farq bu bosqichda isbotlanmadi.', 'На этом этапе различие не доказано.')) })
  const tidy = (s: string) => s.replace(/\s+/g, ' ').replace(/ \./g, '.').trim().replace(/(\bt|df|\bp|\bn|SD|χ²|\bd|Коэна) ([=<]) /g, '$1\u00a0$2\u00a0')
  return out.map(o => ({ t: o.t, b: { uz: tidy(o.b.uz), ru: tidy(o.b.ru) } }))
}
/** what an opponent will ask first */
export function checks(x: Exper, demo: boolean): { ok: boolean; n: T; d: T }[] {
  const a = x.rel.filter(r => r.a !== null).map(r => r.a!), min = a.length ? Math.min(...a) : null, tot = x.e.length + x.lost.e + x.c.length + x.lost.c, lost = x.lost.e + x.lost.c
  return [
    { ok: !demo, n: T_('Ma’lumotlar manbai', 'Источник данных'), d: demo ? T_('Bu demo: raqamlarni dissertatsiyaga yozib bo‘lmaydi.', 'Это демо: эти числа нельзя переносить в диссертацию.') : T_('Natijalar o‘quvchilar kodidan yoki qog‘oz varaqdan olingan.', 'Результаты получены из кодов учеников или с бумажных бланков.') },
    { ok: (x.st[0].t?.p ?? 1) > .05, n: T_('Boshlang‘ich daraja', 'Начальный уровень'), d: x.st[0].t ? T_(`Tajribadan oldingi farq: ${pv(x.st[0].t.p)}.`, `Различие до эксперимента: ${pv(x.st[0].t.p)}.`) : T_('Hisoblab bo‘lmadi.', 'Вычислить не удалось.') },
    { ok: x.e.length >= 25 && x.c.length >= 25, n: T_('Tanlanma hajmi', 'Размер выборки'), d: T_(`Ikkala testni yozganlar: tajriba guruhida ${x.e.length}, nazorat guruhida ${x.c.length}. Har guruhda kamida 25 kishi bo‘lgani ma’qul.`, `Оба теста написали: в экспериментальной группе ${x.e.length}, в контрольной ${x.c.length}. Желательно не меньше 25 в каждой.`) },
    { ok: lost <= .15 * tot, n: T_('Yo‘qotishlar', 'Потери участников'), d: T_(`Bitta testni o‘tkazib yuborganlar: ${lost}, jami ${tot} kishidan. Ular taqqoslashga kirmaydi.`, `Пропустили один из тестов: ${lost} из ${tot}. В сравнение они не входят.`) },
    { ok: min !== null && min >= .7, n: T_('Test ishonchliligi', 'Надёжность теста'), d: min === null ? T_('Kronbax alfasi uchun kamida 10 ta natija kerak.', 'Для альфы Кронбаха нужно не меньше 10 результатов.') : T_(`Kronbax alfasi kamida ${f2(min)}, tavsiya etilgan chegara 0,70.`, `Альфа Кронбаха не ниже ${f2(min)}, рекомендуемая граница 0,70.`) },
    { ok: !x.st.some(s => s.chi?.low), n: T_('χ² shartlari', 'Условия χ²'), d: x.st.some(s => s.chi?.low) ? T_('Ba’zi katakda kutilgan son 5 dan kam: qo‘shni darajalarni birlashtiring yoki t mezoniga tayaning.', 'В некоторых клетках ожидаемое число меньше 5: объедините соседние уровни или опирайтесь на t-критерий.') : T_('Barcha kutilgan sonlar 5 dan kam emas.', 'Все ожидаемые числа не меньше 5.') }
  ]
}
