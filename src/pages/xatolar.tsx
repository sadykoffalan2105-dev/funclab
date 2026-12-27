import { useMemo, useState } from 'preact/hooks'
import { R, t, tt } from '../i18n'
import { ERR, errById, type Err, type ErrId } from '../data/errors'
import { byErr, CRIT, itemById, TESTS, type Grade } from '../data/items'
import { srcById } from '../data/method'
import { byId } from '../data/thesaurus'
import { itemKey } from '../data/score'
import { toolById } from '../lab/index'
import { go, href } from '../router'
import { broken, errState, errStep, fixErr, me } from '../state'
import { cardPlot } from '../ui/concept'
import { Empty, Icon, Say, Seg } from '../ui/kit'
import { Band } from '../ui/story'
import { Plot } from '../ui/plot'
import { Drill, Tbl } from '../ui/quiz'
import { StTag, Thread } from '../ui/thread'
import { Lights } from '../ui/built'
import type { ComponentChildren } from 'preact'

const nm = (id: string) => { const n = byId[id].n; return { uz: n.uz.split(' (')[0].split(':')[0], ru: n.ru.split(' (')[0].split(':')[0] } }
const Step = ({ n, h, st, children }: { n: number; h: string; st: 'done' | 'now' | 'wait'; children?: ComponentChildren }) => <li class={'rp-s ' + st}><span class="rp-n">{st === 'done' ? <Icon n="check" s={20} /> : n}</span><h2>{h}</h2>{st === 'wait' ? null : <div class="rp-b">{children}</div>}</li>

/** one of the three pupils (blender/nx_pupils.py) who say the mistakes aloud */
const Pupil = ({ e, now }: { e: Err; now?: boolean }) => <img data-pupil={e.id} src={`./img/pupil_${ERR.indexOf(e) % 3 + 1}.webp`} width="360" height="480" alt="" loading={now ? 'eager' : 'lazy'} />

/** Repair of one link: contradiction, simulator, rule in own words, two control tasks */
function Fix({ e }: { e: Err }) {
  const st = me.use(), r = st.err[e.id], at = r?.st ?? 0, [pick, set] = useState<'a' | 'b' | null>(null), [own, say] = useState(''), [open, show] = useState(at >= 3), [seed, re] = useState(0), [res, end] = useState<number | null>(null), fixed = !!r?.fix && r.n === 0, tool = toolById[e.tool]
  const [redo, again] = useState(false), lvl = redo ? 0 : at, S = (n: number) => (lvl >= n ? 'done' : lvl === n - 1 ? 'now' : 'wait') as 'done' | 'now' | 'wait'
  const set2 = useMemo<[string, number][]>(() => { const L = byErr(e.id), k = seed * 2 + new Date().getDate(); return [0, 1].map(i => [L[(k + i) % L.length].id, 3 + (k + i + seed) % 3]) }, [e.id, seed])
  const others = broken(st).filter(x => x.id !== e.id), i = ERR.indexOf(e), thr = fixed ? 'ok' : at >= 2 ? 'weak' : 'bad'
  return <><header class="rp-h"><div class="wrap"><a class="crumb" href={href('xatolar')}><Icon n="left" s={18} />{tt('Xatolar xaritasi', 'Карта ошибок')}</a><div class="rp-t"><div class="rp-w"><h1><R x={e.n} /></h1><p class="lead"><R x={e.sign} /></p><Lights e={e.id} fixed={fixed} /></div><div class="rp-p"><blockquote><R x={e.voice} /></blockquote><Pupil e={e} now /></div><Thread big a={nm(e.link[0])} b={nm(e.link[1])} st={thr} onA={() => go('tezaurus/' + e.link[0])} onB={() => go('tezaurus/' + e.link[1])} /></div></div></header>
    <div class="wrap sec-s"><ol class="rp-l">
      <Step n={1} h={tt('Ziddiyat', 'Противоречие')} st={S(1)}><p class="qq"><R x={e.clash.q} /></p>{e.clash.plot ? <div class="q-fig"><Plot {...cardPlot(e.clash.plot, null)} maxH={280} /></div> : null}{e.clash.table ? <div class="q-fig"><Tbl x={[e.clash.table[0].slice(1), e.clash.table[1].slice(1)]} n={[e.clash.table[0][0], e.clash.table[1][0]]} /></div> : null}
        <div class="opts two mt16">{(['a', 'b'] as const).map(k => { const v = pick ?? (lvl >= 1 ? e.clash.ok : null); return <button type="button" key={k} class={'opt' + (v ? k === e.clash.ok ? ' ok' : v === k ? ' no' : '' : '')} disabled={!!v} onClick={() => { set(k); if (at < 1) errStep(e.id, 1) }}><span class="opt-l">{k === 'a' ? 'A' : 'B'}</span><span><R x={e.clash[k]} /></span></button> })}</div>
        {pick || lvl >= 1 ? <div class="mt16"><Say small pose={pick && pick !== e.clash.ok ? 'iks_think' : 'iks_joy'} tone={pick && pick !== e.clash.ok ? 'no' : 'ok'}><R x={e.clash.say} /></Say></div> : null}</Step>
      <Step n={2} h={tt('Simulyator', 'Симулятор')} st={S(2)}><p class="rp-m"><R x={e.mission} /></p><div class="mt16"><tool.C key={e.id + redo} q={e.toolQ ?? 'x'} done={() => { errStep(e.id, 2) }} /></div>{lvl >= 2 ? <div class="mt16"><Say small tone="ok" pose="iks_joy">{tt('Vazifa bajarildi. Endi buni so‘z bilan ayting.', 'Задание выполнено. Теперь скажите это словами.')}</Say></div> : null}</Step>
      <Step n={3} h={tt('O‘z so‘zingiz bilan', 'Своими словами')} st={S(3)}><label class="fld"><span>{tt('Nega «', 'Почему нельзя сказать: «')}<R x={e.voice} />{tt('» deyish noto‘g‘ri?', '»?')}</span><textarea class="inp" rows={2} value={own} placeholder={tt('Bir-ikki gap yozing', 'Напишите одно-два предложения')} onInput={x => say((x.target as HTMLTextAreaElement).value)} /></label>
        {open || lvl >= 3 ? <div class="rp-r mt16"><b>{tt('Qoida', 'Правило')}</b><p><R x={e.rule} /></p></div> : <button class="btn mt16" disabled={own.trim().length < 10} onClick={() => { show(true); errStep(e.id, 3) }}>{tt('Qoida bilan solishtirish', 'Сравнить с правилом')}</button>}</Step>
      <Step n={4} h={tt('Ikki savol', 'Два вопроса')} st={fixed && !redo ? 'done' : S(3) === 'done' ? 'now' : 'wait'}>{fixed && !redo ? <Say pose="iks_joy" tone="ok"><p><b>{tt('Ip bog‘landi.', 'Нить связана.')}</b> {tt('Bu xato yana chiqsa, u xaritada qaytadan paydo bo‘ladi.', 'Если ошибка вернётся, она снова появится на карте.')}</p><div class="row mt16">{others.length ? <a class="btn sm" href={href('xato/' + others[0].id)}>{tt('Keyingi uzilgan ip', 'Следующая порванная нить')}<Icon n="right" /></a> : <a class="btn sm" href={href('tezaurus?t=xarita&m=1')}>{tt('Mening tezaurusim', 'Мой тезаурус')}<Icon n="right" /></a>}<button class="btn sm line" onClick={() => { again(true); set(null); say(''); show(false); end(null); re(seed + 1) }}>{tt('Yana bir bor o‘tish', 'Пройти ещё раз')}</button></div></Say>
        : res !== null ? <Say pose="iks_think"><p>{tt(`${res} / 2 to‘g‘ri. Ip hali bo‘sh: simulyatordagi vazifani eslang va yana ikkita savolga javob bering.`, `Верно ${res} из 2. Нить ещё слабая: вспомните задание в симуляторе и ответьте ещё на два вопроса.`)}</p><button class="btn sm mt16" onClick={() => { end(null); re(seed + 1) }}>{tt('Yana ikkita savol', 'Ещё два вопроса')}</button></Say>
          : <Drill set={set2} onEnd={k => { if (k === 2) { fixErr(e.id); again(false); end(null) } else end(k) }} />}</Step></ol>
      <details class="rp-src"><summary>{tt('Bu xato ilmiy manbalarda', 'Эта ошибка в научных источниках')}</summary><ul>{e.src.map(s => srcById[s] ? <li key={s}>{srcById[s].url ? <a href={srcById[s].url} target="_blank" rel="noopener">{srcById[s].a}</a> : srcById[s].a}</li> : null)}</ul></details>
      <nav class="row sp mt40">{ERR[i - 1] ? <a class="lnk" href={href('xato/' + ERR[i - 1].id)}><Icon n="left" /><span><R x={ERR[i - 1].n} /></span></a> : <span />}{ERR[i + 1] ? <a class="lnk" href={href('xato/' + ERR[i + 1].id)}><span><R x={ERR[i + 1].n} /></span><Icon n="right" /></a> : null}</nav></div></>
}
/** which task catches which error: rows are errors, columns are tasks of the control test */
function Matrix() {
  const [g, set] = useState<Grade>(7), ids = TESTS[g], hit = ids.map(id => new Set(itemKey(id, 0).e.filter(Boolean) as ErrId[])), rows = ERR.filter(e => hit.some(h => h.has(e.id)))
  return <><div class="row sp"><Seg v={g} set={set} items={[[7, tt('7-sinf', '7 класс')], [8, tt('8-sinf', '8 класс')], [9, tt('9-sinf', '9 класс')]]} label={tt('Sinf', 'Класс')} /></div><div class="scrx mt16"><table class="mx"><thead><tr><th>{tt('Xato', 'Ошибка')}</th>{ids.map((id, i) => <th key={id} title={t(CRIT[itemById[id].crit].n)}>{i + 1}</th>)}<th>{tt('Jami', 'Всего')}</th></tr></thead><tbody>{rows.map(e => <tr key={e.id}><th scope="row"><a href={href('xato/' + e.id)}><R x={e.n} /></a></th>{hit.map((h, i) => <td key={i}>{h.has(e.id) ? <i role="img" aria-label={tt('tekshiradi', 'проверяет')} /> : null}</td>)}<td><b>{hit.filter(h => h.has(e.id)).length}</b></td></tr>)}</tbody></table></div></>
}
export default function Page({ path }: { path: string[]; q: URLSearchParams }) {
  const st = me.use(), id = path[0], e = id ? errById[id as ErrId] : null, B = broken(st)
  if (id && !e) return <Empty title={tt('Bunday xato yo‘q', 'Такой ошибки нет')}><a class="btn" href={href('xatolar')}>{tt('Xatolar xaritasi', 'Карта ошибок')}</a></Empty>
  if (e) return <Fix e={e} key={e.id} />
  return <><Band id="uzuq" at={1.75} c="nt" title={tt('Xatolar xaritasi', 'Карта ошибок')} sub={tt('O‘n to‘rtta tipik xato. Har biri — ikki tushuncha orasidagi bitta uzilgan ip. Ipni to‘rt qadamda bog‘lash mumkin.', 'Четырнадцать типичных ошибок. Каждая — это одна порванная нить между двумя понятиями. Связать её можно за четыре шага.')} />
    <div class="wrap sec-s">{B.length ? <section class="mb24"><h2>{tt('Sizdagi uzilgan iplar', 'Ваши порванные нити')}</h2><p class="lead mt8">{tt('Birinchisidan boshlang: boshqalari unga tayanadi.', 'Начните с первой: на ней держатся остальные.')}</p><div class="er-m mt24">{B.slice(0, 4).map((x, i) => <a key={x.id} class={'er-b' + (i ? '' : ' first')} href={href('xato/' + x.id)}><Thread a={nm(x.link[0])} b={nm(x.link[1])} st={errState(x.id, st)} /><b><R x={x.n} /></b><span class="lnk">{tt('Bog‘lash', 'Связать')}<Icon n="right" /></span></a>)}</div></section> : null}
      <h2>{B.length ? tt('Barcha xatolar', 'Все ошибки') : tt('Qaysi fikr sizga tanish?', 'Какая мысль вам знакома?')}</h2>
      <div class="ers mt24">{ERR.map(x => { const s = errState(x.id, st); return <a key={x.id} class="er" href={href('xato/' + x.id)}><div class="er-q"><blockquote><R x={x.voice} /></blockquote><Pupil e={x} /></div><Thread a={nm(x.link[0])} b={nm(x.link[1])} st={s === 'ok' ? 'ok' : 'bad'} /><p><b><R x={x.n} /></b><span class="row g6"><span class="tag">{tt(`${x.gr}-sinf`, `${x.gr} класс`)}</span>{s === 'none' ? null : <StTag s={s} />}</span></p></a> })}</div></div>
    <section class="sec tint"><div class="wrap"><h2>{tt('Qaysi topshiriq qaysi xatoni topadi', 'Какое задание какую ошибку находит')}</h2><p class="lead mt16 mb24">{tt('Nazorat testidagi har bir noto‘g‘ri variant bitta aniq xatoga mos. Bitta moslik shubha, ikkitasi barqaror xato hisoblanadi.', 'Каждый неверный вариант контрольного теста отвечает одной конкретной ошибке. Одно совпадение — это подозрение, два — уже устойчивая ошибка.')}</p><Matrix /></div></section></>
}
