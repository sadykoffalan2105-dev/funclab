import { useRef, useState } from 'preact/hooks'
import { t, tt } from '../../i18n'
import { ERR } from '../../data/errors'
import { exper, words } from '../../data/exper'
import { CRIT, TESTS } from '../../data/items'
import { CRITS, score, STG } from '../../data/score'
import { demoOn, readBackup, real, useCab, type Cab } from '../../data/teach'
import { mean, sd } from '../../math/stats'
import { go } from '../../router'
import { today } from '../../state'
import { Icon, Modal, saveFile, toast } from '../../ui/kit'
import { Offline } from '../../ui/offline'
import { levelName } from '../../ui/result'
import { csv, xlsx, type Cell, type Sheet } from '../../ui/xlsx'
import { GRP } from '../ustoz'
import { CK } from './tajriba'

const plain = (s: string) => s.replace(/\$([^$]*)\$/g, '$1').replace(/\\[a-z]+/g, '')
/** every test is a row, every number a number: ready for Excel, SPSS, JASP and R */
export function rowsSheet(d: Cab & { demo: boolean }): Sheet {
  const R = [...d.res].sort((a, b) => a.cls.localeCompare(b.cls) || a.s - b.s || a.no - b.no), note = d.demo ? tt('DEMO: dastur o‘ylab topgan ma’lumotlar, tajriba natijasi emas', 'ДЕМО: данные придуманы программой, это не результаты эксперимента') : undefined
  return { name: tt('Natijalar', 'Результаты'), note, head: [tt('Sinf kodi', 'Код класса'), tt('Guruh', 'Группа'), tt('Sinf', 'Класс'), '№', tt('Bosqich', 'Этап'), tt('Variant', 'Вариант'), tt('Sana', 'Дата'), tt('To‘g‘ri', 'Верно'), '%', ...CRITS.map(c => t(CRIT[c].n) + ', %'), t(CK.cog) + ', %', t(CK.act) + ', %', t(CK.mot) + ', %', tt('Daraja', 'Уровень'), tt('Tezaurus, %', 'Тезаурус, %'), tt('Ochiq savol, 0–2', 'Открытый вопрос, 0–2'), tt('Daqiqa', 'Минуты'), ...ERR.map(e => e.id), ...Array.from({ length: 16 }, (_, i) => tt(`${i + 1}-savol`, `Вопрос ${i + 1}`))],
    rows: R.map(r => { const s = score(r), c = d.cls.find(x => x.id === r.cls); return [r.cls, t(GRP.find(g => g[0] === (c?.t ?? ''))![1]), r.g, r.no, t(STG[r.s].n), 'ABCDEF'[r.v], r.day, s.n, s.pct, ...CRITS.map(k => s.crit[k]), s.cog, s.act, s.mot, levelName(s.level), s.tez, r.os ?? null, r.min || null, ...ERR.map(e => s.seen[e.id] ? s.errs[e.id] ?? 0 : null), ...TESTS[r.g].map((_, i) => s.right[i] ? 1 : 0)] as Cell[] }) }
}
export function saveXlsx(d: Cab & { demo: boolean }) {
  const main = rowsSheet(d), S: Sheet[] = [main], x = exper(d, 0), note = main.note, r2 = (v: number | null | undefined) => v === null || v === undefined || !isFinite(v) ? null : Math.round(v * 10000) / 10000
  if (x) {
    const nm = [tt('Oldin', 'До'), tt('Keyin', 'После'), tt('Kechiktirilgan', 'Отсроченный')], e = tt('Tajriba guruhi', 'Экспериментальная'), c = tt('Nazorat guruhi', 'Контрольная')
    S.push({ name: tt('Styudent', 'Стьюдент'), note, head: [tt('Bosqich', 'Этап'), `n, ${e}`, `M, ${e}`, `SD, ${e}`, `n, ${c}`, `M, ${c}`, `SD, ${c}`, tt('Farq', 'Разность'), tt('95% quyi', '95% нижняя'), tt('95% yuqori', '95% верхняя'), 't', tt('kritik t', 't крит.'), 'df', 'p', tt('Koen d', 'd Коэна'), tt('Welch p', 'p Уэлча'), tt('Mann–Uitni p', 'p Манна–Уитни')], rows: x.st.map(s => [nm[s.s], s.e.length, r2(mean(s.e)), r2(sd(s.e)), s.c.length, r2(mean(s.c)), r2(sd(s.c)), r2(s.t?.diff), r2(s.t?.lo), r2(s.t?.hi), r2(s.t?.t), r2(s.t?.crit), s.t?.df, r2(s.t?.p), r2(s.t?.d), r2(s.w?.p), r2(s.u?.p)]) })
    S.push({ name: tt('Darajalar, xi-kvadrat', 'Уровни, хи-квадрат'), note, head: [tt('Bosqich', 'Этап'), ...[e, c].flatMap(g => (['low', 'mid', 'high'] as const).map(l => `${levelName(l)}, ${g}`)), 'χ²', tt('kritik χ²', 'χ² крит.'), 'df', 'p', tt('Kutilgan son < 5', 'Ожидаемое число < 5')], rows: x.st.map(s => [nm[s.s], ...s.lev.e, ...s.lev.c, r2(s.chi?.x), r2(s.chi?.crit), s.chi?.df, r2(s.chi?.p), s.chi?.low ? tt('ha', 'да') : tt('yo‘q', 'нет')]) })
    S.push({ name: tt('Mezonlar', 'Критерии'), note, head: [tt('Mezon', 'Критерий'), `${e}, ${nm[0]}`, `${e}, ${nm[1]}`, `${c}, ${nm[0]}`, `${c}, ${nm[1]}`, 't', 'df', 'p', tt('Koen d', 'd Коэна')], rows: x.crit.map(k => [t(CK[k.k]), ...k.m.map(r2), r2(k.t?.t), k.t?.df, r2(k.t?.p), r2(k.t?.d)]) })
    S.push({ name: tt('Barqaror xatolar', 'Устойчивые ошибки'), note, head: [tt('Kod', 'Код'), tt('Xato', 'Ошибка'), `n, ${e}`, `${e}, ${nm[0]}`, `${e}, ${nm[1]}`, `n, ${c}`, `${c}, ${nm[0]}`, `${c}, ${nm[1]}`, 'p', tt('p, Xolm', 'p, Холм'), tt('Mezon', 'Критерий')], rows: x.err.map(q => [q.e, plain(t(ERR.find(z => z.id === q.e)!.n)), q.tot[0], q.n[0], q.n[1], q.tot[1], q.n[2], q.n[3], r2(q.p), r2(q.adj), q.exact ? tt('Fisher', 'Фишер') : 'χ²']) })
    S.push({ name: tt('Xulosa', 'Вывод'), note, head: [tt('Bo‘lim', 'Раздел'), tt('Matn', 'Текст')], rows: words(x).map(w => [t(w.t), plain(t(w.b))]), w: [26, 140] })
  }
  S.push({ name: tt('Xato kodlari', 'Коды ошибок'), head: [tt('Kod', 'Код'), tt('Xato', 'Ошибка'), tt('Belgisi', 'Признак')], rows: ERR.map(q => [q.id, plain(t(q.n)), plain(t(q.sign))]), w: [8, 46, 90] })
  saveFile(`${d.demo ? 'DEMO-' : ''}funclab-${today()}.xlsx`, xlsx(S), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
}

export function Data() {
  const d = useCab(), file = useRef<HTMLInputElement>(null), [ask, setAsk] = useState(false), [inc, setInc] = useState<Cab | null>(null), n = d.res.length
  const read = async (f?: File) => { if (!f) return; const b = readBackup(await f.text()); if (!b) toast(tt('Bu fayl kabinet nusxasi emas', 'Это не копия кабинета')); else setInc(b) }
  const Row = ({ h, p, children }: { h: string; p: string; children: preact.ComponentChildren }) => <section class="dt-r"><div><h2>{h}</h2><p>{p}</p></div><div class="row">{children}</div></section>
  return <><p class="lead">{tt(`Sinflar: ${d.cls.length}, natijalar: ${n}. Hammasi shu brauzerda saqlanadi, serverga hech narsa yuborilmaydi.`, `Классов: ${d.cls.length}, результатов: ${n}. Всё хранится в этом браузере, на сервер ничего не отправляется.`)}</p>
    <Row h={tt('Jadvallar', 'Таблицы')} p={tt('Excel: natijalar, Styudent, χ², mezonlar, xatolar va xulosa. CSV: SPSS, JASP va R uchun.', 'Excel: результаты, Стьюдент, χ², критерии, ошибки и вывод. CSV: для SPSS, JASP и R.')}><button class="btn" disabled={!n} onClick={() => saveXlsx(d)}><Icon n="down" />Excel</button><button class="btn line" disabled={!n} onClick={() => saveFile(`${d.demo ? 'DEMO-' : ''}funclab-${today()}.csv`, csv(rowsSheet(d)), 'text/csv;charset=utf-8')}><Icon n="down" />CSV</button></Row>
    <Row h={tt('Zaxira nusxa', 'Резервная копия')} p={tt('Brauzer tozalansa, natijalar yo‘qoladi. Har bosqichdan keyin nusxani saqlang yoki boshqa kompyuterga ko‘chiring.', 'При очистке браузера результаты пропадут. Сохраняйте копию после каждого этапа или переносите её на другой компьютер.')}><button class="btn" disabled={!n && !d.cls.length} onClick={() => saveFile(`${d.demo ? 'DEMO-' : ''}funclab-kabinet-${today()}.json`, JSON.stringify({ app: 'FuncLab', kind: 'cabinet', demo: d.demo || undefined, day: today(), cls: d.cls, res: d.res }), 'application/json')}><Icon n="down" />{tt('Nusxani saqlash', 'Сохранить копию')}</button>{d.demo ? null : <><button class="btn line" onClick={() => file.current?.click()}><Icon n="up" />{tt('Nusxadan tiklash', 'Восстановить')}</button><input ref={file} type="file" accept=".json" hidden onChange={e => { read((e.target as HTMLInputElement).files?.[0]); (e.target as HTMLInputElement).value = '' }} /></>}</Row>
    <Row h={tt('Internetsiz dars', 'Урок без интернета')} p={tt('Matnlar, testlar va grafiklar birinchi ochilishdan keyin internetsiz ishlaydi. 3D sahnalar va rasmlarni oldindan yuklab oling. Bosh sahifadagi film bunga kirmaydi.', 'Тексты, тесты и графики работают без сети уже после первого открытия. 3D-сцены и картинки скачайте заранее. Фильм с главной страницы в них не входит.')}><Offline short /></Row>
    <Row h={tt('Demo rejim', 'Демо-режим')} p={tt('O‘ylab topilgan ikki sinf: kabinet imkoniyatlarini ko‘rsatish uchun. Sizning ma’lumotlaringiz bilan aralashmaydi.', 'Два придуманных класса, чтобы показать возможности кабинета. С вашими данными они не смешиваются.')}><button class="btn line" onClick={() => { demoOn.set({ on: !d.demo }); if (!d.demo) go('ustoz/tahlil/DEMO-1/0') }}>{d.demo ? tt('Demodan chiqish', 'Выйти из демо') : tt('Demoni yoqish', 'Включить демо')}</button></Row>
    {d.demo ? null : <Row h={tt('Hammasini o‘chirish', 'Удалить всё')} p={tt('Barcha sinf va natijalar shu qurilmadan o‘chadi.', 'Все классы и результаты исчезнут с этого устройства.')}><button class="btn line" disabled={!n && !d.cls.length} onClick={() => setAsk(true)}><Icon n="trash" />{tt('O‘chirish', 'Удалить')}</button></Row>}
    <Modal open={ask} close={() => setAsk(false)} title={tt('Hammasi o‘chirilsinmi?', 'Удалить все данные?')}><p>{tt(`${d.cls.length} sinf va ${n} natija o‘chadi. Zaxira nusxa bo‘lmasa, qaytarib bo‘lmaydi.`, `Исчезнут классы (${d.cls.length}) и результаты (${n}). Без резервной копии вернуть их нельзя.`)}</p><div class="row mt24"><button class="btn anor" onClick={() => { real.set({ cls: [], res: [] }); setAsk(false) }}>{tt('Hammasini o‘chirish', 'Удалить всё')}</button><button class="btn line" onClick={() => setAsk(false)}>{tt('Bekor qilish', 'Отмена')}</button></div></Modal>
    <Modal open={!!inc} close={() => setInc(null)} title={tt('Nusxadan tiklash', 'Восстановление из копии')}><p>{tt(`Nusxada ${inc?.cls.length} sinf va ${inc?.res.length} natija bor. Hozirgi ma’lumotlar (${n} natija) ular bilan almashtiriladi.`, `В копии классов: ${inc?.cls.length}, результатов: ${inc?.res.length}. Они заменят текущие данные (результатов: ${n}).`)}</p><div class="row mt24"><button class="btn" onClick={() => { real.set(inc!); setInc(null); toast(tt('Tiklandi', 'Восстановлено')) }}>{tt('Almashtirish', 'Заменить')}</button><button class="btn line" onClick={() => setInc(null)}>{tt('Bekor qilish', 'Отмена')}</button></div></Modal></>
}
