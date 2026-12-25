import type { ErrId } from '../data/errors'
import { createStore, type Store } from '../store'
import { record } from '../state'
import { checks, judge, mark, print, type Ask, type Phase, type Topic } from './game'
import { join, type Msg, type Net } from './net'

/** The phone of a pupil. It shows what the board says and repeats its own words until the board has confirmed them. */
export interface Res { ok: boolean; none: boolean; plus: number; sum: number; at: number }
export interface Note { a: Ask; o: number | null; ok: boolean; e?: ErrId }
/** link: looking for the board; name: the room is found; in: playing; out: removed by the teacher; shut: the room is closed; lost: the board is silent */
export interface View {
  st: 'link' | 'name' | 'wait' | 'in' | 'out' | 'shut' | 'lost'; up: boolean; ph: Phase; i: number; of: number; a: Ask | null; same: boolean; dur: number; end: number
  no: number; all: number; gen: boolean; topic: Topic; round: number; pick: number | null; sent: boolean; res: Res | null; log: Note[]; n: string; ava: number
}
export interface Phone { v: Store<View>; enter(n: string, ava: number): void; answer(o: number): void; leave(): void; wake(): void; stop(): void }
interface Keep { id: string; n: string; ava: number; log: Note[]; round: number }

export async function phone(code: string): Promise<Phone> {
  const KEY = 'fl.phone.' + code, had = (() => { try { return JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as Keep | null } catch { return null } })()
  const id = had?.id ?? [...crypto.getRandomValues(new Uint8Array(8))].map(b => b.toString(36)).join('').slice(0, 14), tag = print(id)
  const v = createStore<View>({ st: 'link', up: false, ph: 'lobby', i: -1, of: 0, a: null, same: true, dur: 0, end: 0, no: 0, all: 0, gen: false, topic: 'all', round: 1, pick: null, sent: false, res: null, log: had?.log ?? [], n: had?.n ?? '', ava: had?.ava ?? Math.floor(Math.random() * 8) })
  let net: Net | null = null, dead = false, want = !!had?.n, heard = 0, born = Date.now(), start = 0, tries = 0, again: ReturnType<typeof setInterval> | undefined, took = 0
  const keep = () => { try { const x = v.get(); sessionStorage.setItem(KEY, JSON.stringify({ id, n: x.n, ava: x.ava, log: x.log, round: x.round } satisfies Keep)) } catch { /* private mode */ } }
  const say = (m: Msg) => net?.send({ ...m, p: id })
  const hello = () => { const x = v.get(); say({ t: 'j', n: x.n, a: x.ava }) }
  const tell = () => { const x = v.get(); if (x.pick !== null && !x.sent && x.ph === 'ask') say({ t: 'a', q: x.i, o: x.pick, ms: Math.round(took) }) }

  function hear(m: Msg) {
    if (m.t !== 's') return; heard = Date.now(); const x = v.get(), pl = m.pl as [string, number, number][], me = pl?.find(p => p[0] === tag), left = +(m.left ?? 0), dur = +(m.dur ?? 0), ph = m.ph as Phase, q = +(m.q ?? -1), rd = +(m.rd ?? 1)
    if ((m.out as string[] | undefined)?.includes(tag)) { want = false; v.set({ st: 'out' }); return }
    const base: Partial<View> = { up: true, gen: !!m.gn, topic: m.tp as Topic, all: +(m.all ?? 0), of: +(m.of ?? 0) }
    if (!me) { v.set({ ...base, no: 0, st: m.lk ? 'shut' : ph === 'end' ? 'lost' : want ? 'wait' : 'name' }); if (want && !m.lk) hello(); return }
    const no = me[1], raw = m.a as [Ask['k'], string, number, string] | 0, a: Ask | null = raw ? { k: raw[0], id: raw[1], v: raw[2] } : null, fresh = q !== x.i || rd !== x.round || ph === 'ask' && x.ph !== 'ask', p: Partial<View> = { ...base, st: 'in', no, ph, i: q, a, dur, round: rd }
    if (rd !== x.round) { p.log = []; p.res = null }
    if (fresh) { p.pick = null; p.sent = false; p.res = null; try { p.same = !a || !raw || mark(a) === raw[3] } catch { p.same = false } }
    if (ph === 'ask' || ph === 'ready') { const end = Date.now() + left; if (fresh || ph !== x.ph || Math.abs(end - x.end) > 900) { p.end = end; start = end - dur } } else p.end = 0
    const got = (m.got as [number, number][] | undefined)?.find(g => g[0] === no); if (got && (fresh ? null : x.pick) === null) { p.pick = got[1]; p.sent = true } else if (got && got[1] === x.pick) p.sent = true
    const rs = (m.rs as Record<string, [number, number, number, number]> | undefined)?.[no]
    if (rs) {
      p.res = { ok: rs[0] === 1, none: rs[0] < 0, plus: rs[1], sum: rs[2], at: rs[3] }
      const log = p.log ?? x.log; if (ph === 'show' && a && q >= 0 && !log[q]) { const o = rs[0] < 0 ? null : p.pick !== undefined ? p.pick : x.pick, j = o === null ? { ok: false } as { ok: boolean; e?: ErrId } : judge(a, no, o), L = log.slice(); for (let k = 0; k < q; k++) L[k] ??= { a, o: null, ok: false }; L[q] = { a, o, ok: j.ok, e: j.e }; p.log = L; if (o !== null) record(j.ok, j.e, checks(a)) }
    }
    v.set(p); if (p.log) keep()
  }
  net = await join(code, false, hear, () => { if (!dead) { const up = (net?.up() ?? 0) > 0; if (up !== v.get().up) v.set({ up }); if (up && want) hello() } })
  const beat = setInterval(() => {
    if (dead) return; const x = v.get(), n = Date.now(); if (x.st === 'out') return; tries++
    if (want && x.st !== 'in') hello(); else if (tries % 5 === 0 && x.st === 'in') say({ t: 'h' }); tell()
    if (n - Math.max(heard, born) > 9000 && x.st !== 'lost') { v.set({ st: 'lost' }); net?.wake() } else if (n - heard > 6000 && tries % 6 === 0) net?.wake()
  }, 1000)
  const back = () => { if (!document.hidden) { born = Math.max(born, Date.now() - 4000); net?.wake(); if (want) setTimeout(hello, 400) } }
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', back); if (typeof addEventListener !== 'undefined') addEventListener('online', back)
  if (want) { v.set({ st: 'wait' }); hello() }
  return {
    v, wake: back,
    enter(n, ava) { want = true; v.set({ n, ava, st: 'wait' }); keep(); hello() },
    answer(o) { const x = v.get(); if (x.ph !== 'ask' || Date.now() > x.end + 400) return; if (x.pick === o) return; took = Math.max(0, Date.now() - start); v.set({ pick: o, sent: false }); tell(); clearInterval(again); again = setInterval(() => { if (v.get().sent || v.get().ph !== 'ask') clearInterval(again); else tell() }, 700) },
    leave() { say({ t: 'x' }); try { sessionStorage.removeItem(KEY) } catch { /* */ } },
    stop() { dead = true; clearInterval(beat); clearInterval(again); if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', back); if (typeof removeEventListener !== 'undefined') removeEventListener('online', back); setTimeout(() => net?.close(), 250) }
  }
}
