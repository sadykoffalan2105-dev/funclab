import type { ComponentChildren } from 'preact'
import { useCallback, useEffect, useMemo, useRef, useState } from 'preact/hooks'
import { lang, R, t, tt } from '../../i18n'
import { errById, type ErrId } from '../../data/errors'
import { build, CRIT, itemById } from '../../data/items'
import { byId } from '../../data/thesaurus'
import { COLS, places, row, skyById, topicCity, topicName, torn, total, xOf, type Ask, type Game, type Pl } from '../../live/game'
import type { Host } from '../../live/host'
import { nice } from '../../live/net'
import { sound } from '../../live/sound'
import type { Form } from '../../live/swarm'
import type { LiveSky } from '../../three/live'
import { go } from '../../router'
import { Fx } from '../../ui/formula'
import { copyText, Icon, Modal } from '../../ui/kit'
import { QR, siteUrl } from '../../ui/qr'
import { Thread } from '../../ui/thread'
import { cityName, Dron, Fig, Fit, Ring, shape, Tiles, useLeft } from './parts'

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches, flatOnly = () => { try { return !document.createElement('canvas').getContext('webgl2') || /[?&]flat/.test(location.search) } catch { return true } }
const pc = (a: number, b: number) => b ? Math.round(100 * a / b) : 0

/* ---------- the sky: 3D when the computer can, otherwise a flat canvas over the picture of the city ---------- */
function useSky(g: Game) {
  const box = useRef<HTMLDivElement>(null), free = useRef<HTMLDivElement>(null), sky = useRef<LiveSky | null>(null), [up, set] = useState(false), city = topicCity(g.topic)
  const rect = useCallback(() => { const a = box.current!.getBoundingClientRect(), b = free.current!.getBoundingClientRect(); return { l: b.left - a.left, r: b.right - a.left, t: b.top - a.top, b: b.bottom - a.top } }, [])
  useEffect(() => {
    const el = box.current; if (!el) return; let dead = false; const plain = () => import('../../live/flat').then(m => { if (!dead) { sky.current = m.mountFlat(el, rect, calm()); el.classList.add('flat'); set(true) } })
    if (flatOnly()) plain(); else import('../../three/live').then(m => m.mountLive(el, city, rect)).then(s => { if (dead) s.dispose(); else { sky.current = s; el.classList.add('on'); set(true) } }).catch(() => { el.querySelectorAll('canvas').forEach(c => c.remove()); plain() })
    return () => { dead = true; sky.current?.dispose(); sky.current = null }
  }, [city])
  return { box, free, sky, up, city }
}

/** what the drones do in every phase */
function useForms(g: Game, h: Host, sky: ReturnType<typeof useSky>) {
  const a = g.asks[g.i] as Ask | undefined, fn = useMemo(() => shape(g.topic), [g.topic]), isSky = a?.k === 's', S = sky.sky
  const people = g.pl.map(p => p.no + p.n + p.a).join('|'); useEffect(() => { S.current?.people(g.pl.map(p => ({ no: p.no, n: p.n, c: COLS[p.a] }))) }, [people, sky.up])
  useEffect(() => { S.current?.size(); S.current?.rest(!isSky && (g.ph === 'ask' || g.ph === 'show')) }, [g.ph, sky.up, isSky, g.pl.length > 0])
  /* lobby: names can be read, and from time to time the class becomes a graph */
  useEffect(() => { if (g.ph !== 'lobby' || !sky.up) return; let on = false; const f = () => { S.current?.form(on ? { k: 'graph', f: fn } : { k: 'swarm', f: fn }); if (on) sound.graph(fn.f, fn.x, fn.y) }; f(); if (calm() || g.pl.length < 3) return; const i = setInterval(() => { on = !on; f() }, 7000); return () => clearInterval(i) }, [g.ph, sky.up, g.pl.length < 3, fn])
  useEffect(() => { if (g.ph !== 'ready' || !sky.up) return; let last = 0; const f = () => { const n = Math.max(1, Math.min(3, Math.ceil(h.left() / 1200))); if (n !== last) { last = n; S.current?.form({ k: 'text', s: String(n) }); sound.count(n) } }; f(); const i = setInterval(f, 60); return () => clearInterval(i) }, [g.ph, g.i, sky.up])
  const ans = g.pl.map(p => { const q = p.ans[g.i]; return p.no + (q ? ':' + q.o : '') }).join(); useEffect(() => {
    if (!isSky || !a || !sky.up || g.ph !== 'ask' && g.ph !== 'show') return; const s = skyById[a.id], x: Record<number, number> = {}, y: Record<number, number | null> = {}, ok: Record<number, boolean> = {}; for (const p of g.pl) { const q = p.ans[g.i]; x[p.no] = xOf(s, a.v, p.no); y[p.no] = q ? q.o : null; ok[p.no] = !!q?.ok } S.current?.form({ k: 'plot', s, x, y, ok, open: g.ph === 'show' })
  }, [g.ph, g.i, sky.up, ans])
  useEffect(() => { if (g.ph !== 'race' && g.ph !== 'end' || !sky.up) return; const P = places(g.pl), v = Object.fromEntries(g.pl.map(p => [p.no, total(p)])), won = P.filter(q => total(q.p) > 0), f: Form = g.ph === 'race' ? { k: 'race', v, max: Math.max(1000, total(P[0]?.p ?? { sc: [] } as unknown as Pl)), top: P.slice(0, 5).map(q => q.p.no) } : won.length ? { k: 'podium', v, top: [...new Set(won.map(q => total(q.p)))].slice(0, 3).map(s => won.filter(q => total(q.p) === s).map(q => q.p.no)) } : { k: 'graph', f: fn }; S.current?.form(f); if (g.ph === 'end' && won.length) { const i = setTimeout(() => { S.current?.fire(); sound.fan() }, 2300); return () => clearTimeout(i) } }, [g.ph, g.i, sky.up])
}

/* ---------- small parts ---------- */
const Code = ({ c }: { c: string }) => <span class="cod" aria-label={nice(c)}>{[...c].map((x, i) => <i key={i}>{x}</i>)}</span>
const link = (c: string) => siteUrl(`${lang()}/kviz?c=${c}`)
function Top({ g, h, close }: { g: Game; h: Host; close: () => void }) {
  const net = h.net.use(), [snd, set] = useState(sound.on()), [big, setBig] = useState(false), [ask, setAsk] = useState(false), root = () => document.querySelector('.lv') as HTMLElement | null
  return <header class="lv-top"><b class="lv-t"><span>{tt('Jonli viktorina', 'Живой квиз')}</span>{t(topicName(g.topic))}</b>{g.i >= 0 && g.ph !== 'end' ? <span class="lv-pr" role="img" aria-label={`${g.i + 1} / ${g.asks.length}`}>{g.asks.map((_, i) => <i key={i} class={i < g.i ? 'was' : i === g.i ? 'now' : ''} />)}</span> : null}{g.demo ? <span class="lv-demo">DEMO</span> : null}<span class="grow" />
    {g.ph !== 'lobby' && !g.demo ? <button type="button" class="lv-b cd" onClick={() => setBig(true)}><Icon n="user" s={18} />{nice(g.code)}</button> : null}<span class={'lv-net' + (net.up ? ' ok' : '')} title={tt('Xabarlar serveri', 'Сервер сообщений')}><i />{net.up ? tt('aloqa bor', 'связь есть') : tt('ulanmoqda', 'соединяемся')}</span>
    <button type="button" class="lv-b" aria-label={snd ? tt('Ovozni o‘chirish', 'Выключить звук') : tt('Ovozni yoqish', 'Включить звук')} aria-pressed={snd} onClick={() => { sound.set(!snd); set(!snd) }}><Icon n={snd ? 'sound' : 'mute'} /></button><button type="button" class="lv-b" aria-label={tt('To‘liq ekran', 'На весь экран')} onClick={() => { if (document.fullscreenElement) document.exitFullscreen(); else root()?.requestFullscreen?.().catch(() => { /* the browser forbids it */ }) }}><Icon n="full" /></button><button type="button" class="lv-b" aria-label={tt('Yopish', 'Закрыть')} onClick={() => g.pl.length && g.ph !== 'end' ? setAsk(true) : close()}><Icon n="x" /></button>
    <Modal open={big} close={() => setBig(false)} wide title={tt('Kechikkanlar uchun', 'Для опоздавших')}><div class="lv-big"><QR text={link(g.code)} size={420} label={tt('Xonaga kirish kodi', 'Код входа в комнату')} /><Code c={g.code} /></div></Modal>
    <Modal open={ask} close={() => setAsk(false)} title={tt('Viktorinani to‘xtatasizmi?', 'Остановить квиз?')}><p>{tt('Telefonlar xonadan chiqadi, ballar saqlanmaydi.', 'Телефоны выйдут из комнаты, очки не сохранятся.')}</p><div class="row mt24"><button class="btn anor" onClick={close}>{tt('To‘xtatish', 'Остановить')}</button><button class="btn line" onClick={() => setAsk(false)}>{tt('Davom etish', 'Продолжить')}</button></div></Modal></header>
}
const Go = ({ on, children, big }: { on: () => void; children: ComponentChildren; big?: boolean }) => <button type="button" class={'btn lime' + (big ? ' big' : '')} onClick={on}>{children}</button>

/* ---------- lobby ---------- */
function Lobby({ g, h }: { g: Game; h: Host }) {
  const url = link(g.code), n = g.pl.length, [list, set] = useState(false)
  return <><aside class="lv-join"><QR text={url} size={380} label={tt('Xonaga kirish kodi', 'Код входа в комнату')} /><div class="lv-jt"><p>{tt('Telefon kamerasini kodga tuting yoki saytda «Jonli viktorina» bo‘limini ochib, kodni yozing:', 'Наведите камеру телефона на код или откройте на сайте «Живой квиз» и введите:')}</p><Code c={g.code} /><button type="button" class="lnk" onClick={() => copyText(url)}><Icon n="copy" s={18} />{tt('Havoladan nusxa olish', 'Скопировать ссылку')}</button></div></aside>
    <footer class="lv-foot"><div class="lv-nn"><b key={n}>{n}</b><div><span>{n ? tt('dron osmonda', n % 10 === 1 && n % 100 !== 11 ? 'дрон в небе' : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? 'дрона в небе' : 'дронов в небе') : tt('Osmon hali bo‘sh', 'Небо пока пустое')}</span><p class="lv-hint">{n ? tt('Har bir dron — o‘quvchi. Birga ular funksiya grafigini chizadi.', 'Каждый дрон — ученик. Вместе они рисуют график функции.') : tt('Birinchi o‘quvchi kirishi bilan bu yerda uning droni uchadi.', 'Как только войдёт первый ученик, здесь взлетит его дрон.')}</p></div></div>
      <div class="lv-act">{n ? <button type="button" class="btn line night" aria-expanded={list} onClick={() => set(!list)}><Icon n="user" s={20} />{tt('Ro‘yxat', 'Список')}</button> : null}{n ? <button type="button" class="btn line night" aria-pressed={g.lock} onClick={() => h.lock(!g.lock)}><Icon n={g.lock ? 'lock' : 'open'} s={20} />{g.lock ? tt('Kirish yopiq', 'Вход закрыт') : tt('Kirishni yopish', 'Закрыть вход')}</button> : <button type="button" class="btn line night" onClick={() => h.bots(16)}>{tt('Demo sinfni chaqirish', 'Позвать демо-класс')}</button>}<button type="button" class="btn lime big" disabled={!n} onClick={h.go}>{tt('Boshlash', 'Начать')}<Icon n="right" /></button></div>
      {n && list ? <ul class="lv-pl" aria-label={tt('Taxalluslar', 'Ники')}>{g.pl.map(p => <li key={p.no}><button type="button" onClick={() => h.kick(p.no)} aria-label={tt(`${p.n}: xonadan chiqarish`, `${p.n}: убрать из комнаты`)} style={`--c:${COLS[p.a]}`}><i />{p.n}<Icon n="x" s={14} /></button></li>)}</ul> : null}</footer></>
}

/* ---------- a question ---------- */
function Timer({ g, h }: { g: Game; h: Host }) {
  const left = useLeft(h.left, g.ph === 'ask'), s = Math.ceil(left / 1000), was = useRef(99); useEffect(() => { if (g.ph === 'ask' && s <= 5 && s > 0 && s !== was.current) sound.tick(s); was.current = s }, [s, g.ph]); return <Ring v={g.dur ? left / g.dur : 0} n={s} cls={s <= 5 ? 'hot' : ''} />
}
const Meta = ({ g, a, children }: { g: Game; a: Ask; children?: ComponentChildren }) => <div class="lv-meta"><b>{tt(`${g.i + 1}-savol`, `Вопрос ${g.i + 1}`)}</b><span>{t(cityName(a).n)}</span><span>{a.k === 's' ? tt('Dronlar shousi', 'Шоу дронов') : t(CRIT[itemById[a.id].crit].n)}</span>{children}</div>
const Got = ({ g }: { g: Game }) => { const n = g.pl.filter(p => p.ans[g.i]).length; return <div class="lv-got" role="status"><b>{n}<small> / {g.pl.length}</small></b><span>{tt('javob berdi', 'ответили')}</span><p>{g.pl.map(p => <i key={p.no} class={p.ans[g.i] ? 'on' : ''} style={`--c:${COLS[p.a]}`} />)}</p></div> }
function Torn({ e, n, all }: { e: ErrId; n: number; all: number }) { const E = errById[e]; return <div class="lv-torn"><p><b>{tt(`${n} kishida ip uzildi`, `У ${n} из ${all} порвалась нить`)}</b> «<R x={E.n} />»</p><Thread a={byId[E.link[0]].n} b={byId[E.link[1]].n} st="bad" /><p class="lv-rule"><R x={E.rule} /></p></div> }

function Ask4({ g, h, a }: { g: Game; h: Host; a: Ask }) {
  const q = build(a.id, a.v), done = g.ph === 'show', r = row(g, g.i), H = Math.max(200, innerHeight), pic = !!(q.plot || q.table)
  return <section class={'lv-q' + (done ? ' done' : '')}><div class="lv-qh"><Meta g={g} a={a} />{done ? <Ring v={r.n ? r.ok / r.n : 0} n={<>{r.ok}<small>/{r.n}</small></>} cls="res" /> : <Timer g={g} h={h} />}</div>
    <Fit cls={'lv-card' + (pic ? ' pic' : '')} on={a.id + a.v + done + lang()}><p class="lv-text"><R x={q.q} /></p>{pic ? <div class="lv-fig"><Fig q={q} h={H * (done ? .26 : .37)} /></div> : null}</Fit>
    <Tiles a={a} done={done} count={r.cnt} all={g.pl.length} h={H * (done ? .13 : .17)} />
    {done ? <Fit cls="lv-why" on={a.id + done + lang()}><div class="lv-w"><Icon n="spark" s={26} /><p><R x={q.why} /></p></div>{r.top ? <Torn e={r.top} n={r.topN} all={r.n} /> : r.n ? <p class="lv-all">{tt('Hech kimda ip uzilmadi!', 'Ни одна нить не порвалась!')}</p> : null}<Go on={h.go}>{g.i + 1 >= g.asks.length ? tt('Yakun', 'Итоги') : tt('Keyingisi', 'Дальше')}<Icon n="right" /></Go></Fit>
      : <div class="lv-bar"><Got g={g} /><button type="button" class="btn line night" onClick={h.go}>{tt('Javobni ko‘rsatish', 'Показать ответ')}</button></div>}</section>
}
/** the class builds a graph out of its answers */
function AskSky({ g, h, a }: { g: Game; h: Host; a: Ask }) {
  const s = skyById[a.id], done = g.ph === 'show', r = row(g, g.i), [act, set] = useState(0); useEffect(() => { if (!done) { set(0); return } const L = [setTimeout(() => { set(1); sound.graph(s.f, [s.xs[0], s.xs[s.xs.length - 1]], s.y) }, calm() ? 0 : 2100), setTimeout(() => set(2), calm() ? 0 : 5200)]; return () => L.forEach(clearTimeout) }, [done, a.id])
  return <><div class="lv-sh"><Meta g={g} a={a} /><p class="lv-f"><Fx f={s.tex} /></p>{done ? null : <p class="lv-st">{tt('Har kimning telefonida o‘z ', 'У каждого в телефоне свой ')}<Fx f="x" />{tt(' i bor. ', '. Найдите ')}<Fx f="y" />{tt(' ni toping va dronni joyiga yuboring.', ' и отправьте дрон на его место.')}</p>}</div>
    {done ? <aside class="lv-pan"><Ring v={r.n ? r.ok / r.n : 0} n={<>{r.ok}<small>/{r.n}</small></>} cls="res" /><h2>{act < 1 ? tt('Dronlar joyiga uchmoqda', 'Дроны летят на места') : r.n && r.ok === r.n ? tt('Grafik bexato chiqdi!', 'График без единой ошибки!') : tt('Mana grafik', 'Вот и график')}</h2><p><R x={s.say} /></p>{act > 0 && r.n > r.ok ? <p class="lv-fixd">{act > 1 ? tt(`Adashgan ${r.n - r.ok} ta dron joyiga qaytdi.`, `Дроны, которые промахнулись (${r.n - r.ok}), вернулись на график.`) : tt(`Grafikdan tashqarida: ${r.n - r.ok}.`, `Мимо графика: ${r.n - r.ok}.`)}</p> : null}{act > 0 && r.top ? <Torn e={r.top} n={r.topN} all={r.n} /> : null}<Go on={h.go}>{g.i + 1 >= g.asks.length ? tt('Yakun', 'Итоги') : tt('Keyingisi', 'Дальше')}<Icon n="right" /></Go></aside>
      : <div class="lv-bar low"><Timer g={g} h={h} /><Got g={g} /><button type="button" class="btn line night" onClick={h.go}>{tt('Dronlarni uchirish', 'Запустить дроны')}</button></div>}</>
}

/* ---------- race and end ---------- */
function Race({ g, h }: { g: Game; h: Host }) {
  const now = places(g.pl), prev = new Map(places(g.pl.map(p => ({ ...p, sc: p.sc.slice(0, Math.max(0, g.i - 1)) }))).map((q, i) => [q.p.no, i])), [late, set] = useState(false); useEffect(() => { const i = setTimeout(() => set(true), 700); return () => clearTimeout(i) }, [])
  const rows = now.slice(0, 5), jump = g.pl.map(p => ({ p, d: (prev.get(p.no) ?? 0) - now.findIndex(q => q.p.no === p.no) })).sort((a, b) => b.d - a.d)[0]
  return <><div class="lv-sh"><p class="lv-f sm">{tt('Balandlik — bu ballar yig‘indisi', 'Высота дрона — сумма очков')}</p></div><aside class="lv-pan"><h2>{tt('Eng baland uchayotganlar', 'Кто летит выше всех')}</h2><ol class="lv-top5" style={`--n:${rows.length}`}>{rows.map(({ p, at }, i) => { const from = Math.min(5, prev.get(p.no) ?? i); return <li key={p.no} style={`--i:${late ? i : from};--c:${COLS[p.a]}`}><span>{at}</span><Dron a={p.a} s={44} /><b>{p.n}</b><em>{total(p)}</em></li> })}</ol>{jump && jump.d > 1 ? <p class="lv-jump"><Icon n="up" s={20} />{tt(`${jump.p.n}: birdaniga ${jump.d} pog‘ona yuqoriga!`, `${jump.p.n}: сразу на ${jump.d} ${jump.d < 5 ? 'места' : 'мест'} вверх!`)}</p> : null}<Go on={h.go}>{tt('Keyingi savol', 'Следующий вопрос')}<Icon n="right" /></Go></aside></>
}
function End({ g, h, close }: { g: Game; h: Host; close: () => void }) {
  const T = torn(g), all = g.asks.slice(0, g.i + 1).map((_, i) => row(g, i)), n = all.reduce((s, r) => s + r.n, 0), ok = all.reduce((s, r) => s + r.ok, 0), P = places(g.pl), [who, set] = useState(false), errs = T.slice(0, 3).map(x => x.e)
  return <><div class="lv-sh"><p class="lv-f sm">{P.some(q => total(q.p) > 0) ? tt('G‘oliblar minorasi', 'Башни победителей') : tt('O‘yin uchun rahmat!', 'Спасибо за игру!')}</p></div><aside class="lv-pan end"><div class="lv-sum"><Ring v={n ? ok / n : 0} n={pc(ok, n) + '%'} cls="res" /><div><h2>{tt('Sinf natijasi', 'Итог класса')}</h2><p>{tt(`${n} javobdan ${ok} tasi to‘g‘ri.`, `Верных ответов: ${ok} из ${n}.`)}</p></div></div>
    {T.length ? <><h3>{tt('Eng ko‘p uzilgan bog‘lanishlar', 'Какие связи рвались чаще')}</h3><ul class="lv-er">{T.slice(0, 3).map(x => <li key={x.e}><Thread a={byId[errById[x.e].link[0]].n} b={byId[errById[x.e].link[1]].n} st="bad" /><span>{x.who.length}</span>{who ? <p>{x.who.map(p => p.n).join(', ')}</p> : null}</li>)}</ul><button type="button" class="lnk" onClick={() => set(!who)}><Icon n="eye" s={18} />{who ? tt('Taxalluslarni yashirish', 'Скрыть ники') : tt('Ustoz uchun: kimga yordam kerak', 'Для учителя: кому помочь')}</button></> : n ? <p class="lv-all">{tt('Birorta ham bog‘lanish uzilmadi.', 'Ни одна связь не порвалась.')}</p> : null}
    <div class="lv-ea">{T.length ? <Go on={() => h.again(errs)}>{tt('Ikkinchi raund: iplarni bog‘lash', 'Второй раунд: чиним связи')}</Go> : <Go on={() => h.again(null)}>{tt('Yana bir raund', 'Ещё раунд')}</Go>}<button type="button" class="btn line night" onClick={() => { close(); go('ustoz/viktorina') }}>{tt('Kabinetga', 'В кабинет')}</button></div>{P.length > 3 ? <details class="lv-tab"><summary>{tt('Hamma ballar', 'Все очки')}</summary><ol>{P.map(({ p, at }) => <li key={p.no}><span>{at}</span>{p.n}<em>{total(p)}</em></li>)}</ol></details> : null}</aside></>
}

export function Board({ h, close }: { h: Host; close: () => void }) {
  if (import.meta.env.DEV) (window as unknown as { __live: Host }).__live = h
  const g = h.g.use(), a = g.asks[g.i] as Ask | undefined, sky = useSky(g); useForms(g, h, sky); const kind = g.ph === 'lobby' || g.ph === 'ready' || g.ph === 'race' || g.ph === 'end' ? g.ph : (a?.k === 's' ? 's' : 'q') + g.ph
  useEffect(() => { h.at.on = e => { if (e.k === 'join') sound.join(h.g.get().pl.length); else if (e.k === 'ans') { sky.sky.current?.hop(e.p.no); sound.got(h.g.get().pl.filter(p => p.ans[h.g.get().i]).length) } else if (h.g.get().ph === 'show') sound.show() }; return () => { h.at.on = null } }, [h])
  useEffect(() => { const k = (e: KeyboardEvent) => { if ((e.target as HTMLElement).closest('button,a,input,summary,dialog') && e.key !== 'ArrowRight' || document.querySelector('dialog[open]')) return; if ([' ', 'Enter', 'ArrowRight', 'PageDown'].includes(e.key) && (h.g.get().ph !== 'lobby' || h.g.get().pl.length) && h.g.get().ph !== 'end') { e.preventDefault(); h.go() } }, v = () => { if (!document.hidden) h.wake() }; addEventListener('keydown', k); document.addEventListener('visibilitychange', v); document.body.classList.add('noscroll'); let lock: { release(): Promise<void> } | null = null; (navigator as unknown as { wakeLock?: { request(k: string): Promise<{ release(): Promise<void> }> } }).wakeLock?.request('screen').then(l => { lock = l }).catch(() => { /* the screen may fall asleep */ }); return () => { removeEventListener('keydown', k); document.removeEventListener('visibilitychange', v); document.body.classList.remove('noscroll'); lock?.release().catch(() => { /* already free */ }) } }, [h])
  return <div class={'lv on-blue k-' + kind} role="region" aria-label={tt('Jonli viktorina', 'Живой квиз')}><div class="lv-sky" ref={sky.box}><img src={`./img/night_${sky.city}.webp`} alt="" width="1440" height="810" /></div><div class="lv-veil" /><div class="lv-free" ref={sky.free} /><Top g={g} h={h} close={close} />
    {g.ph === 'lobby' ? <Lobby g={g} h={h} /> : g.ph === 'ready' && a ? <div class="lv-ready" key={g.i}><p>{tt(`${g.i + 1}-savol, jami ${g.asks.length}`, `Вопрос ${g.i + 1} из ${g.asks.length}`)}</p><h2>{t(cityName(a).n)}</h2><p>{a.k === 's' ? tt('Dronlar shousi', 'Шоу дронов') : t(CRIT[itemById[a.id].crit].n)}</p></div>
      : g.ph === 'race' ? <Race g={g} h={h} key={g.i} /> : g.ph === 'end' ? <End g={g} h={h} close={close} /> : a?.k === 's' ? <AskSky g={g} h={h} a={a} key={g.i} /> : a ? <Ask4 g={g} h={h} a={a} key={g.i} /> : null}</div>
}
