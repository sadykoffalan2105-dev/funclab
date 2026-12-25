import { useEffect, useRef, useState } from 'preact/hooks'
import { t, tt, T_, type T } from '../i18n'
import { CITIES, cityById } from '../data/cities'
import { COLS, type Game, type Topic } from '../live/game'
import { forget, host, saved, type Host, type Setup } from '../live/host'
import { logs } from '../live/log'
import { canLive, cleanCode, LEN, nice } from '../live/net'
import { sound } from '../live/sound'
import type { Fn } from '../live/swarm'
import type { LiveSky } from '../three/live'
import { go } from '../router'
import { Fx } from '../ui/formula'
import { Icon, Seg } from '../ui/kit'
import { Board } from './kviz/board'
import { Sign } from './kviz/parts'
import { Logs } from './kviz/logs'
import { Pult } from './kviz/pult'

const PACE: [number, T][] = [[1.5, T_('Shoshilmay', 'Спокойно')], [1, T_('Odatdagi', 'Обычно')], [.7, T_('Tez', 'Быстро')]]
const GR: [Topic, T][] = [['7', T_('7-sinf', '7 класс')], ['8', T_('8-sinf', '8 класс')], ['9', T_('9-sinf', '9 класс')], ['all', T_('7–9 birga', '7–9 вместе')]]

/** six boxes for the code of the room; letters that look alike are understood */
function Join() {
  const [c, set] = useState(''), r = useRef<HTMLInputElement>(null), [on, foc] = useState(false), ok = c.length === LEN, enter = () => { if (ok) go('kviz?c=' + c) }
  return <form class="kv-j" onSubmit={e => { e.preventDefault(); enter() }}><h2>{tt('Telefondan kirish', 'Войти с телефона')}</h2><p>{tt('Doskadagi QR kodni kamera bilan oching yoki kodni yozing.', 'Откройте QR-код с доски камерой или введите код.')}</p>
    <label class={'kv-c' + (on ? ' on' : '')} onClick={() => r.current?.focus()}><span class="vh">{tt('Xona kodi', 'Код комнаты')}</span>{Array.from({ length: LEN }, (_, i) => <i key={i} class={i === c.length ? 'cur' : ''} aria-hidden="true">{c[i] ?? ''}</i>)}<input ref={r} value={c} inputMode="text" autoCapitalize="characters" autoComplete="off" spellcheck={false} maxLength={12} onFocus={() => foc(true)} onBlur={() => foc(false)} onInput={e => { const i = e.target as HTMLInputElement, v = cleanCode(i.value); i.value = v; set(v) }} /></label>
    <button type="submit" class="btn lime big" disabled={!ok}>{tt('Kirish', 'Войти')}<Icon n="right" /></button></form>
}

/** over the heading the drones write a formula and then draw its graph */
const SHOW: [string, Fn][] = [['x²', { f: x => x * x, x: [-2.3, 2.3], y: [-.3, 5.4] }], ['x³', { f: x => x ** 3, x: [-1.7, 1.7], y: [-5, 5] }], ['|x|', { f: Math.abs, x: [-4, 4], y: [-.3, 4.1] }], ['√x', { f: Math.sqrt, x: [-.4, 9], y: [-.2, 3.1] }], ['2x', { f: x => 2 * x, x: [-3, 3], y: [-6, 6] }]]
function useShow() {
  const box = useRef<HTMLDivElement>(null), free = useRef<HTMLDivElement>(null)
  useEffect(() => { let dead = false, sky: LiveSky | null = null, i = 0; const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    import('../live/flat').then(m => { if (dead || !box.current || !free.current) return; const el = box.current, fr = free.current; sky = m.mountFlat(el, () => { const a = el.getBoundingClientRect(), b = fr.getBoundingClientRect(); return { l: b.left - a.left, r: b.right - a.left, t: b.top - a.top, b: b.bottom - a.top } }, calm); sky.people(Array.from({ length: 26 }, (_, k) => ({ no: k + 1, n: '', c: COLS[k % 8] }))); let k = calm ? 1 : 0; const f = () => { const [s, g] = SHOW[(k >> 1) % SHOW.length]; sky!.form(k % 2 ? { k: 'graph', f: g } : { k: 'text', s }); k++ }; f(); if (!calm) i = window.setInterval(f, 3900) })
    return () => { dead = true; clearInterval(i); sky?.dispose() } }, [])
  return { box, free }
}

function Door({ start, tp }: { start: (s: Setup, demo?: boolean, old?: Game | null) => void; tp: Topic }) {
  const [topic, setT] = useState<Topic>(tp), [n, setN] = useState(8), [tempo, setP] = useState(1), [fast, setF] = useState(true), [gen, setG] = useState(false), [show, setS] = useState(true), [busy, wait] = useState(false), L = logs.use().list, [gone, hide] = useState(false), old = gone ? null : saved(), safe = canLive(), s: Setup = { topic, n, tempo, fast, gen, show }, city = topic in cityById, { box, free } = useShow()
  const run = (d?: boolean) => { if (busy) return; wait(true); sound.ready(); start(s, d) }
  return <div class="kv"><section class="kv-h on-blue"><img class="kv-bg" src="./img/night_toshkent.webp" alt="" width="1440" height="810" /><div class="wrap"><div class="kv-t"><h1>{tt('Jonli viktorina', 'Живой квиз')}</h1><p class="lead">{tt('Butun sinf QR kod orqali telefondan kiradi, har kim taxallus tanlaydi va doskadagi osmonda o‘z dronini uchiradi. Savollar hammaga bir vaqtda keladi, dronlar esa birga funksiya grafigini chizadi.', 'Весь класс входит по QR-коду с телефонов, каждый берёт ник и поднимает в небо над доской свой дрон. Вопросы приходят всем сразу, а дроны вместе рисуют графики функций.')}</p><div class="kv-fr" ref={free} role="img" aria-label={tt('Dronlar formulani yozadi, keyin uning grafigini chizadi', 'Дроны пишут формулу, а потом рисуют её график')} /></div><Join /></div><div class="kv-sky" ref={box} /></section>
    <section class="wrap kv-s"><div class="kv-form"><h2>{tt('Sinfda o‘tkazish', 'Провести в классе')}</h2><p class="muted mt8">{tt('Bu sahifani doska yoki proyektorda oching.', 'Откройте эту страницу на доске или проекторе.')}</p>
      {old ? <div class="kv-old"><p>{tt(`Tugallanmagan viktorina bor: ${nice(old.code)}, ${old.pl.length} o‘quvchi.`, `Есть незаконченный квиз: ${nice(old.code)}, учеников: ${old.pl.length}.`)}</p><button type="button" class="btn sm saf" onClick={() => { wait(true); sound.ready(); start(s, false, old) }}>{tt('Davom ettirish', 'Продолжить')}</button><button type="button" class="lnk" onClick={() => { forget(); hide(true) }}>{tt('O‘chirish', 'Удалить')}</button></div> : null}
      <h3>{tt('Mavzu', 'Тема')}</h3><Seg v={city ? '' : topic} set={k => { if (k) setT(k as Topic) }} items={GR.map(([k, x]) => [k as string, t(x)])} label={tt('Sinf', 'Класс')} />
      <div class="kv-g">{CITIES.map(c => <button type="button" key={c.id} class={topic === c.id ? 'on' : ''} aria-pressed={topic === c.id} style={`--c:${c.col}`} onClick={() => setT(c.id)}><img src={`./img/city_${c.id}_s.webp`} alt="" width="480" height="300" loading="lazy" /><span><Fx f={c.f} /></span><b>{t(c.topic)}</b></button>)}</div>
      <div class="kv-o"><div><h3>{tt('Savollar soni', 'Сколько вопросов')}</h3><Seg v={n} set={setN} items={[[5, '5'], [8, '8'], [12, '12']]} label={tt('Savollar soni', 'Сколько вопросов')} /></div><div><h3>{tt('Sur’at', 'Темп')}</h3><Seg v={tempo} set={setP} items={PACE.map(([k, x]) => [k, t(x)])} label={tt('Sur’at', 'Темп')} /></div></div>
      <div class="kv-x"><label class="check"><input type="checkbox" checked={fast} onChange={e => setF((e.target as HTMLInputElement).checked)} /><span>{tt('Tezlik uchun ham ball', 'Очки и за скорость')}</span></label><label class="check"><input type="checkbox" checked={show} onChange={e => setS((e.target as HTMLInputElement).checked)} /><span>{tt('Dronlar shousi: sinf birga grafik quradi', 'Шоу дронов: класс вместе строит график')}</span></label><label class="check"><input type="checkbox" checked={gen} onChange={e => setG((e.target as HTMLInputElement).checked)} /><span>{tt('Faqat tayyor taxalluslar', 'Только готовые ники')}</span></label></div>
      {safe ? <div class="row mt24"><button type="button" class="btn big" disabled={busy} onClick={() => run()}>{busy ? tt('Ochilmoqda…', 'Открываем…') : tt('Xonani ochish', 'Открыть комнату')}<Icon n="right" /></button><button type="button" class="btn big line" disabled={busy} onClick={() => run(true)}>{tt('Demo sinf bilan ko‘rish', 'Посмотреть с демо-классом')}</button></div> : <p class="note mt24">{tt('Viktorina faqat himoyalangan (https) sahifada ishlaydi.', 'Квиз работает только на защищённой странице (https).')}</p>}</div>
      <aside class="kv-w"><h2>{tt('Qanday o‘tadi', 'Как это проходит')}</h2><ol><li><b>{tt('Kirish', 'Вход')}</b><p>{tt('Doskada QR kod. Telefon kamerasi, taxallus — va dron osmonda.', 'На доске QR-код. Камера телефона, ник — и дрон в небе.')}</p></li><li><b>{tt('Savol', 'Вопрос')}</b><p>{tt('Savol doskada ham, telefonda ham ko‘rinadi. Javob — to‘rt rangdan biri:', 'Вопрос виден и на доске, и на телефоне. Ответ — один из четырёх цветов:')}</p><span class="kv-4" aria-hidden="true">{[0, 1, 2, 3].map(i => <i key={i} class={'t' + i}><Sign i={i} s={26} /></i>)}</span></li><li><b>{tt('Dronlar shousi', 'Шоу дронов')}</b><p>{tt('Har kim o‘z x i uchun y ni topadi. Dronlar joyiga uchadi va grafik paydo bo‘ladi.', 'Каждый находит y для своего x. Дроны летят на места, и в небе появляется график.')}</p></li><li><b>{tt('Uzilgan ip', 'Порванная нить')}</b><p>{tt('Har savoldan keyin sinfda qaysi bog‘lanish uzilgani ko‘rinadi, ikkinchi raund aynan shuni tuzatadi.', 'После вопроса видно, какая связь порвалась у класса, и второй раунд чинит именно её.')}</p></li></ol>
        <p class="kv-n"><Icon n="info" />{tt('Viktorina uchun internet kerak. Taxallus va javoblar xona kodi bilan shifrlanib, ochiq xabarlar serveri orqali o‘tadi. Bu bepul server ishlashiga kafolat yo‘q, shuning uchun darsdan oldin bir marta sinab ko‘ring.', 'Квизу нужен интернет. Ники и ответы шифруются кодом комнаты и идут через открытый сервер сообщений. Бесплатный сервер не даёт гарантий, поэтому один раз проверьте связь до урока.')}</p></aside></section>
    {L.length ? <section class="wrap kv-l"><h2>{tt('O‘tkazilgan viktorinalar', 'Проведённые квизы')}</h2><Logs /></section> : null}</div>
}
export default function Page({ q }: { path: string[]; q: URLSearchParams }) {
  const code = cleanCode(q.get('c') ?? ''), [h, set] = useState<Host | null>(null), ref = useRef<Host | null>(null), tp = q.get('t') ?? ''
  useEffect(() => () => { ref.current?.stop(); ref.current = null }, [])
  if (code.length === LEN) return canLive() ? <Pult code={code} key={code} /> : <div class="wrap sec"><p class="note">{tt('Viktorina faqat himoyalangan (https) sahifada ishlaydi.', 'Квиз работает только на защищённой странице (https).')}</p></div>
  const start = async (s: Setup, demo?: boolean, old?: Game | null) => { const H = await host(s, old); ref.current = H; set(H); scrollTo(0, 0); if (demo) setTimeout(() => H.bots(16), 900) }
  return h ? <Board h={h} close={() => { h.stop(); forget(); ref.current = null; set(null); if (document.fullscreenElement) document.exitFullscreen().catch(() => { /* already left */ }) }} /> : <Door start={start} tp={tp in cityById || ['7', '8', '9', 'all'].includes(tp) ? tp as Topic : '7'} />
}
