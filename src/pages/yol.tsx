import { useState } from 'preact/hooks'
import { R, t, tt, T_, type T } from '../i18n'
import { CITIES, STEPS, STEP_N, type StepId } from '../data/cities'
import { errById } from '../data/errors'
import { byId, LINKS, linkKey } from '../data/thesaurus'
import { href } from '../router'
import { broken, doneCount, errState, integrity, isDone, linkState, me, resetMe } from '../state'
import { Fx } from '../ui/formula'
import { Head, Icon, Modal } from '../ui/kit'
import { Plate } from '../ui/plate'
import { Thread } from '../ui/thread'

const ROWS: [7 | 8 | 9, T][] = [[7, T_('Moslikdan to‘g‘ri chiziqqa', 'От соответствия к прямой')], [8, T_('Egri chiziqlar paydo bo‘ladi', 'Появляются кривые')], [9, T_('Parabola, kub va haqiqiy hayot', 'Парабола, куб и реальная жизнь')]]
const WHAT: Record<StepId, T> = {
  hikoya: T_('Shaharning jonli modeli va grafik birga harakatlanadi. Uchta topshiriq qonuniyatni o‘zingiz topishga yordam beradi.', 'Живая модель города движется вместе с графиком. Три задания помогают найти закономерность самому.'),
  tezaurus: T_('Shaharning tushunchalari zanjir bo‘lib ulanadi: ta’rif, formula, grafik.', 'Понятия города соединяются в цепочку: определение, формула, график.'),
  lab: T_('Simulyatorda grafikni nishonga olib borasiz va koeffitsiyentlar ma’nosini his qilasiz.', 'В симуляторе вы подводите график к мишени и чувствуете смысл коэффициентов.'),
  masala: T_('PISA uslubidagi vaziyat: ma’lumotni o‘qish, model tuzish, xulosa chiqarish.', 'Ситуация в стиле PISA: прочитать данные, составить модель, сделать вывод.'),
  darvoza: T_('To‘rtta mezon bo‘yicha to‘rtta savol. Xato bo‘lsa, qaysi bog‘lanish uzilgani ko‘rsatiladi.', 'Четыре вопроса по четырём критериям. Если есть ошибка, видно, какая связь порвалась.')
}
/** the road runs left to right, then back, then left to right again; pieces are painted after finished cities */
const X = [192, 574, 956], Y = [218, 698, 1178], P = CITIES.map((_, i) => { const r = Math.floor(i / 3), c = i % 3; return [X[r === 1 ? 2 - c : c], Y[r]] })
const seg = (i: number) => { const [a, b] = P[i], [c, d] = P[i + 1]; if (b === d) { const m = (a + c) / 2, h = i % 2 ? 62 : -62; return `M${a} ${b}Q${(a + m) / 2} ${b + h} ${m} ${b}T${c} ${d}` } const s = a > 574 ? 1 : -1; return `M${a} ${b}C${a + s * 236} ${b + 6} ${a + s * 236} ${d - 6} ${c} ${d}` }

export default function Page() {
  const st = me.use(), n = CITIES.map(c => doneCount(c.id, st)), cur = Math.max(0, n.findIndex(x => x < 5)), all = n.reduce((a, b) => a + b, 0), I = integrity([...new Set(LINKS.map(linkKey))].map(k => linkState(k, st))), bad = broken(st).slice(0, 3), [ask, set] = useState(false), full = all === 45
  const nextOf = STEPS.find(s => !isDone(CITIES[cur].id, s, st)) ?? 'hikoya'
  return <><Head tone="turq" title={tt('Funksiyalar Ipak yo‘li', 'Шёлковый путь функций')} sub={tt('To‘qqiz shahar, har birida bitta funksiya va besh qadam. Lagan chetidagi naqsh bosib o‘tgan qadamlaringizni ko‘rsatadi.', 'Девять городов, в каждом — одна функция и пять шагов. Узор по краю блюда показывает пройденные шаги.')} img="./img/iks_walk.webp"><div class="row mt24"><a class="btn" href={href(`shahar/${CITIES[cur].id}/${nextOf}`)}>{full ? tt('Toshkentga qaytish', 'Вернуться в Ташкент') : all ? tt(`Davom etish: ${CITIES[cur].n.uz}`, `Продолжить: ${CITIES[cur].n.ru}`) : tt('Yo‘lga chiqish', 'Отправиться в путь')}<Icon n="right" /></a><span class="muted">{tt(`${all} / 45 qadam`, `Пройдено шагов: ${all} из 45`)}</span></div></Head>
    <div class="wrap ymap"><svg class="ymap-r" viewBox="0 0 1148 1440" preserveAspectRatio="none" aria-hidden="true"><path class="r0" d={P.slice(0, -1).map((_, i) => seg(i)).join('')} />{P.slice(0, -1).map((_, i) => n[i] === 5 ? <path key={i} class="r1" d={seg(i)} /> : null)}<path class="r2" d={P.slice(0, -1).map((_, i) => seg(i)).join('')} /></svg>
      {ROWS.map(([g, name], r) => <section key={g} class={'yr' + (r === 1 ? ' back' : '')}><h2><span>{tt(`${g}-sinf`, `${g} класс`)}</span> {t(name)}</h2><div class="yr-g">{CITIES.slice(r * 3, r * 3 + 3).map((c, j) => { const i = r * 3 + j; return <a key={c.id} class={'yc' + (i === cur && !full ? ' cur' : '')} href={href('shahar/' + c.id)}><span class="yc-p"><Plate city={c} done={n[i]} />{i === cur && !full ? <img class="yc-i" src="./img/iks_hello.webp" alt={tt('Iks shu yerda', 'Икс здесь')} width="120" height="120" /> : null}</span><span class="yc-t"><b>{t(c.n)}</b><span>{t(c.topic)}</span><Fx f={c.f} /><small>{n[i] === 5 ? tt('naqsh to‘liq', 'узор готов') : tt(`${n[i]} / 5 qadam`, `${n[i]} из 5 шагов`)}</small></span></a> })}</div></section>)}</div>
    <section class="sec tint"><div class="wrap"><h2>{tt('Har bir shaharda besh qadam', 'Пять шагов в каждом городе')}</h2><ol class="five mt24">{STEPS.map((s, i) => <li key={s}><i>{i + 1}</i><h3>{t(STEP_N[s])}</h3><p>{t(WHAT[s])}</p></li>)}</ol></div></section>
    <section class="sec"><div class="wrap ystat"><div><h2>{tt('Tezaurusingiz holati', 'Состояние вашего тезауруса')}</h2>{I === null ? <p class="lead mt16">{tt('Hali birorta bog‘lanish tekshirilmagan. Birinchi shahardan boshlang: savollarga javob berganingiz sari bu yerda iplar paydo bo‘ladi.', 'Пока не проверена ни одна связь. Начните с первого города: по мере ответов здесь появятся нити.')}</p> : <><p class="big-n">{I}%</p><p class="lead">{tt('Tekshirilgan bog‘lanishlarning mustahkam ulushi.', 'Доля прочных связей среди проверенных.')}</p></>}
        <div class="row mt24"><a class="btn line" href={href('tezaurus')}>{tt('Tezaurus xaritasi', 'Карта тезауруса')}</a>{all || I !== null || st.att.length ? <button class="lnk" onClick={() => set(true)}><Icon n="user" />{tt('Boshqa o‘quvchi uchun boshidan', 'Начать заново для другого ученика')}</button> : null}</div></div>
      <div>{bad.length ? <><h3 class="mb16">{tt('Avval shu iplarni bog‘lang', 'Сначала свяжите эти нити')}</h3><ul class="torn-l">{bad.map(e => <li key={e.id}><Thread a={byId[e.link[0]].n} b={byId[e.link[1]].n} st={errState(e.id, st)} /><p><b><R x={errById[e.id].n} />.</b> <a href={href('xato/' + e.id)}>{tt('Tiklash', 'Связать')}</a></p></li>)}</ul></> : <div class="ystat-p"><Thread big a={tt('Formula', 'Формула')} b={tt('Grafik', 'График')} st={I === null ? 'none' : 'ok'} /><p class="muted mt16 ctr">{I === null ? tt('Bog‘lanish hali tekshirilmagan', 'Связь ещё не проверена') : tt('Uzilgan bog‘lanish yo‘q', 'Порванных связей нет')}</p></div>}</div></div></section>
    <Modal open={ask} close={() => set(false)} title={tt('Boshidan boshlaymizmi?', 'Начать с начала?')}><p>{tt('Shu qurilmadagi barcha qadamlar, ballar va test natijalari o‘chadi. Test topshirgan bo‘lsangiz, avval natija kodini ustozga bering.', 'На этом устройстве сотрутся все шаги, баллы и результаты тестов. Если вы проходили тест, сначала передайте код результата учителю.')}</p><div class="row mt24"><button class="btn anor" onClick={() => { resetMe(); set(false) }}>{tt('O‘chirish', 'Стереть')}</button><button class="btn line" onClick={() => set(false)}>{tt('Bekor qilish', 'Отмена')}</button></div></Modal></>
}
