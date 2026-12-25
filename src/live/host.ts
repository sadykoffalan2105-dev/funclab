import { cityById } from '../data/cities'
import { build, itemById } from '../data/items'
import type { ErrId } from '../data/errors'
import { rng } from '../math/fn'
import { createStore, type Store } from '../store'
import { logs, type Log } from './log'
import { today } from '../state'
import { checks, cleanNick, close, judge, mark, nick, places, plan, print, repair, row, secs, skyById, topicCity, torn, total, xOf, type Ask, type Game, type Pl, type Topic } from './game'
import { join, newCode, type Msg, type Net } from './net'
import { t } from '../i18n'

/** The board: it keeps the only true copy of the game, repeats its state every two seconds and answers for every pupil what it has received from him. */
export interface Setup { topic: Topic; n: number; tempo: number; fast: boolean; gen: boolean; show: boolean }
export interface Host { g: Store<Game>; net: Store<{ up: number; all: number }>; go(): void; left(): number; kick(no: number): void; lock(b: boolean): void; bots(n: number): void; again(errs: ErrId[] | null): void; wake(): void; stop(): void; at: { on: ((e: Ev) => void) | null } }
export type Ev = { k: 'join'; p: Pl } | { k: 'ans'; p: Pl } | { k: 'phase' }
export const GET = 3600
const KEY = 'fl.live', AWAY = 20000
export const saved = (): Game | null => { try { const g = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as Game | null; return g && g.ph !== 'end' && g.pl.length ? g : null } catch { return null } }
export const forget = () => { try { sessionStorage.removeItem(KEY) } catch { /* private mode */ } }

export async function host(s: Setup, old?: Game | null): Promise<Host> {
  const seed = (Date.now() / 1000 | 0) ^ (Math.random() * 1e9 | 0), day = today()
  const g = createStore<Game>(old ? { ...old, ph: old.ph === 'ask' || old.ph === 'ready' ? 'lobby' : old.ph, end: 0 } : { code: newCode(), topic: s.topic, ph: 'lobby', asks: plan(s.topic, s.n, seed, s.show), i: -1, dur: 0, end: 0, pl: [], out: [], no: 0, lock: false, fast: s.fast, gen: s.gen, tempo: s.tempo, demo: false, round: 1, day })
  const net = createStore({ up: 0, all: 0 }), at: Host['at'] = { on: null }; let link: Net | null = null, dead = false, last = 0, late: ReturnType<typeof setTimeout> | undefined, turn: ReturnType<typeof setTimeout> | undefined, acts: ReturnType<typeof setTimeout>[] = []
  if (old && (old.ph === 'ask' || old.ph === 'ready')) g.set(x => ({ ...x, i: x.i - 1, pl: x.pl.map(p => ({ ...p, ans: p.ans.slice(0, x.i) })) }))
  const keep = () => { try { const x = g.get(); if (!x.demo) sessionStorage.setItem(KEY, JSON.stringify(x)) } catch { /* no room: only a reload would need it */ } }, left = () => { const x = g.get(); return x.end ? Math.max(0, x.end - Date.now()) : 0 }

  /* ---- what the phones hear ---- */
  const state = (): Msg => {
    const x = g.get(), a = x.asks[x.i], on = x.ph === 'ready' || x.ph === 'ask' || x.ph === 'show' || x.ph === 'race', done = x.ph === 'show' || x.ph === 'race' || x.ph === 'end', rs: Record<number, [number, number, number, number]> = {}
    if (done) for (const { p, at } of places(x.pl)) if (!p.bot) { const q = p.ans[x.i]; rs[p.no] = [q ? q.ok ? 1 : 0 : -1, total(p) - (p.sc[x.i - 1] ?? 0), total(p), at] }
    return { t: 's', ph: x.ph, q: x.i, of: x.asks.length, a: a && on ? [a.k, a.id, a.v, mark(a)] : 0, left: left(), dur: x.dur, lk: x.lock ? 1 : 0, gn: x.gen ? 1 : 0, tp: x.topic, rd: x.round, all: x.pl.length, pl: x.pl.filter(p => !p.bot).map(p => [p.tag, p.no, p.a]), out: x.out, ...(x.ph === 'ask' ? { got: x.pl.filter(p => !p.bot && p.ans[x.i]).map(p => [p.no, p.ans[x.i]!.o]) } : {}), ...(done ? { rs } : {}) }
  }
  const say = () => { clearTimeout(late); if (dead) return; const n = Date.now(), w = 260 - (n - last); if (w > 0) { late = setTimeout(say, w); return } last = n; link?.send(state()) }
  const set = (f: (x: Game) => Game) => { g.set(f); keep(); say() }

  /* ---- what the phones say ---- */
  const hear = (m: Msg) => {
    const id = String(m.p ?? ''), x = g.get(), p = x.pl.find(q => q.id === id); if (!id || id.length > 24) return
    if (m.t === 'j' && !p) {
      const tag = print(id); if (x.out.includes(tag) || x.lock || x.ph === 'end' || x.pl.filter(q => !q.bot).length >= 60) { say(); return }
      let n = cleanNick(String(m.n ?? '')).trim() || t(nick()); const base = n; for (let k = 2; x.pl.some(q => q.n === n); k++) n = `${base.slice(0, 13)} ${k}`
      const q: Pl = { id, tag, no: x.no + 1, n, a: Math.abs(+(m.a ?? 0)) % 8 | 0, seen: Date.now(), run: 0, sc: [], ans: [] }; set(y => ({ ...y, no: q.no, pl: [...y.pl, q] })); at.on?.({ k: 'join', p: q }); return
    }
    if (!p) { say(); return }
    p.seen = Date.now(); if (m.t === 'j') { say(); return }
    if (m.t === 'x') { if (x.ph === 'lobby') { set(y => ({ ...y, pl: y.pl.filter(q => q.id !== id) })); at.on?.({ k: 'phase' }) } else p.seen = 0; return }
    if (m.t === 'a') answer(p.no, +(m.q ?? -1), +(m.o ?? NaN), +(m.ms ?? 0))
  }
  function answer(no: number, i: number, o: number, ms: number) {
    const x = g.get(), a = x.asks[x.i]; if (x.ph !== 'ask' || i !== x.i || !a || !isFinite(o)) { say(); return }
    const p = x.pl.find(q => q.no === no); if (!p) return; const had = p.ans[i]; if (had && had.o === o) { say(); return }
    const j = judge(a, no, o), v = { o, ms: Math.max(0, Math.min(x.dur, ms)), ok: j.ok, ...(j.e ? { e: j.e } : {}) }, ans = p.ans.slice(); for (let k = 0; k < i; k++) ans[k] ??= null; ans[i] = v; const q = { ...p, ans }
    set(y => ({ ...y, pl: y.pl.map(r => r.no === no ? q : r) })); at.on?.({ k: 'ans', p: q }); full()
  }
  /** everybody who is here has answered: a short moment to change one's mind, then the answer is shown */
  const full = () => { const x = g.get(), n = Date.now(), here = x.pl.filter(p => p.bot || n - p.seen < AWAY); if (x.ph === 'ask' && here.length && here.every(p => p.ans[x.i]) && left() > 2200) { set(y => ({ ...y, end: Date.now() + 2200 })); wait(2200, show) } }

  /* ---- the course of the game ---- */
  const wait = (ms: number, f: () => void) => { clearTimeout(turn); turn = setTimeout(f, ms) }
  const phase = (p: Partial<Game>) => { set(x => ({ ...x, ...p })); at.on?.({ k: 'phase' }) }
  const ready = () => { const x = g.get(); if (x.i + 1 >= x.asks.length) { finish(); return } phase({ ph: 'ready', i: x.i + 1, end: Date.now() + GET, dur: GET }); wait(GET, ask) }
  const ask = () => { const x = g.get(), d = secs(x.asks[x.i], x.tempo) * 1000; phase({ ph: 'ask', dur: d, end: Date.now() + d }); wait(d + 700, show); play() }
  const show = () => { clearTimeout(turn); acts.forEach(clearTimeout); acts = []; if (g.get().ph !== 'ask') return; phase({ ph: 'show', end: 0, pl: close(g.get()) }) }
  const finish = () => { clearTimeout(turn); phase({ ph: 'end', end: 0 }); keepLog(g.get()); forget() }
  const go = () => { const x = g.get(); if (x.ph === 'lobby' || x.ph === 'race') ready(); else if (x.ph === 'ready') { clearTimeout(turn); ask() } else if (x.ph === 'ask') show(); else if (x.ph === 'show') { if (x.i + 1 >= x.asks.length) finish(); else if (x.i % 2) phase({ ph: 'race' }); else ready() } }

  /* ---- invented pupils for a demonstration: each has weak links of his own, and the answers follow from them ---- */
  const mind = new Map<number, { th: number; weak: (e: string) => number; r: () => number }>()
  const bots = (n: number) => { for (let k = 0; k < n; k++) setTimeout(() => { if (dead) return; const x = g.get(), no = x.no + 1, r = rng(no * 7919 + 11), w = new Map<string, number>(); let nm = t(nick(r)); while (x.pl.some(q => q.n === nm)) nm = t(nick()); const p: Pl = { id: 'bot' + no, tag: 'bot' + no, no, n: nm, a: no % 8, seen: Date.now(), run: 0, sc: [], ans: [], bot: 1 }; mind.set(no, { th: r(), weak: e => { if (!w.has(e)) w.set(e, r() ** 1.6); return w.get(e)! }, r }); set(y => ({ ...y, no, demo: true, pl: [...y.pl, p] })); at.on?.({ k: 'join', p }) }, 160 + k * 190) }
  const play = () => {
    const x = g.get(), a = x.asks[x.i]; for (const p of x.pl) if (p.bot) { const m = mind.get(p.no); if (!m) continue; const { r } = m, ms = Math.min(x.dur * .9, x.dur * (.09 + .3 * r() + .16 * (1 - m.th))); if (r() < .03) continue
      const o = a.k === 'q' ? (() => { const w = build(a.id, a.v).opts.map(q => q.ok ? .55 + m.th : .03 + .8 * (q.e ? m.weak(q.e) : 0)); let z = r() * w.reduce((s, v) => s + v, 0), i = 0; while (i < 3 && (z -= w[i]) > 0) i++; return i })() : (() => { const s = skyById[a.id], q = xOf(s, a.v, p.no), y = s.f(q), b = s.bad(q).filter(([v]) => v !== y && Number.isInteger(v) && v >= s.y[0] && v <= s.y[1]); return r() < .62 + .3 * m.th ? y : b.length && r() < .8 ? b[Math.floor(r() * b.length)][0] : Math.max(s.y[0], Math.min(s.y[1], y + (r() < .5 ? 1 : -1))) })()
      acts.push(setTimeout(() => answer(p.no, x.i, o, ms), ms)) }
  }

  const beat = setInterval(() => { if (dead) return; if (Date.now() - last > 1700) say(); full() }, 1000)
  const self: Host = {
    g, net, at, go, left, bots,
    kick: no => { set(x => ({ ...x, out: [...x.out, ...x.pl.filter(p => p.no === no).map(p => p.tag)], pl: x.pl.filter(p => p.no !== no) })); at.on?.({ k: 'phase' }) },
    lock: b => set(x => ({ ...x, lock: b })),
    again: errs => { clearTimeout(turn); const x = g.get(), n = Math.max(5, Math.min(8, x.asks.length)), asks: Ask[] = errs?.length ? repair(errs, n, Date.now() | 0, x.asks) : plan(x.topic, x.asks.length, Date.now() | 0, x.asks.some(a => a.k === 's'), x.asks.filter(a => a.k === 'q').map(a => a.id)); phase({ ph: 'lobby', asks, i: -1, round: x.round + 1, end: 0, pl: x.pl.map(p => ({ ...p, sc: [], ans: [], run: 0 })) }) },
    wake: () => link?.wake(),
    stop: () => { dead = true; clearTimeout(turn); clearTimeout(late); clearInterval(beat); acts.forEach(clearTimeout); link?.close() }
  }
  link = await join(g.get().code, true, hear, () => { if (link && !dead) { net.set({ up: link.up(), all: link.all }); if (link.up()) say() } }); net.set({ up: link.up(), all: link.all }); say()
  return self
}

/* ---- the log of played quizzes for the cabinet: only numbers, no nicknames ---- */
function keepLog(g: Game) {
  const qs = g.asks.slice(0, g.i + 1).map((a, i) => { const r = row(g, i); return { k: a.k, id: a.id, v: a.v, n: r.n, ok: r.ok, top: r.top, topN: r.topN } }), L: Log = { id: g.code + '-' + g.round, day: g.day, topic: g.topic, n: g.pl.length, round: g.round, demo: g.demo, qs, errs: torn(g).map(x => [x.e, x.who.length]), seen: [...new Set(g.asks.slice(0, g.i + 1).flatMap(checks))] }
  if (!g.demo && qs.some(q => q.n)) logs.set(s => ({ list: [L, ...s.list.filter(x => x.id !== L.id)].slice(0, 60) }))
}
export const cityOf = (a: Ask) => cityById[a.k === 'q' ? itemById[a.id].city : skyById[a.id].city]
export { logs, topicCity }
