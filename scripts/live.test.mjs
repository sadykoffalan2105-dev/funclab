import test from 'node:test'
import assert from 'node:assert/strict'
import { load } from './_load.mjs'
const [C, M, N, G, H, P, I, E, CT] = await load('/src/config.ts', '/src/live/mqtt.ts', '/src/live/net.ts', '/src/live/game.ts', '/src/live/host.ts', '/src/live/phone.ts', '/src/data/items.ts', '/src/data/errors.ts', '/src/data/cities.ts')
C.LIVE.length = 0          // no servers: the board and the phones of this test talk inside one process
const codes = new Set(E.ERR.map(e => e.id)), wait = ms => new Promise(r => setTimeout(r, ms))
const until = async (f, ms = 4000) => { const t = Date.now(); while (!f()) { if (Date.now() - t > ms) throw new Error('waited in vain: ' + f); await wait(20) } }

test('packets: long ones, and a stream cut in any place', () => {
  const body = new Uint8Array(300).map((_, i) => i), p = M.pack(0x30, body); assert.deepEqual([...p.slice(0, 3)], [0x30, 300 % 128 | 128, 2])
  const a = M.letter('a/b', new Uint8Array([1, 2, 3])), all = new Uint8Array([...p, ...a, ...M.pack(0xd0, [])])
  for (const step of [1, 7, 150, 999]) { const got = [], cut = M.cutter((h, b) => got.push([h, b.length, b[b.length - 1]])); for (let i = 0; i < all.length; i += step) cut(all.slice(i, i + step)); assert.deepEqual(got, [[0x30, 300, 299 % 256], [0x30, 8, 3], [0xd0, 0, undefined]], 'step ' + step) }
})
test('room code and encryption', async () => {
  const c = N.newCode(); assert.equal(c.length, 6); assert.equal(N.cleanCode(N.nice(c).toLowerCase()), c); assert.equal(N.cleanCode('авс 23х'), 'ABC23X'); assert.ok(!/[01IOL]/.test(N.ABC))
  const a = await N.secret('ABC234'), b = await N.secret('ABC235'), m = { t: 's', n: 'Икс ö' }, d = await N.seal(a.key, m); assert.notEqual(a.room, b.room); assert.deepEqual(await N.unseal(a.key, d), m); assert.equal(await N.unseal(b.key, d), null)
  assert.ok(!Buffer.from(d).toString('utf8').includes('Икс'))
})
test('plans: enough questions, none twice, every fourth a drone show', () => {
  for (const tp of ['all', '7', '8', '9', ...CT.CITIES.map(c => c.id)]) for (const n of [5, 8, 12]) for (const show of [true, false]) {
    const L = G.plan(tp, n, 7 + n, show), id = tp + '/' + n; assert.equal(L.length, n, id); assert.equal(new Set(L.map(a => a.id + a.v)).size, n, id + ' has a question twice')
    if (n === 5 && tp !== 'moynoq') assert.equal(L.filter(a => a.k === 's').length, show ? 1 : 0, id)
    for (const a of L) { const c = a.k === 'q' ? I.itemById[a.id].city : G.skyById[a.id].city; if (tp !== 'all') assert.ok(c === tp || String(CT.cityById[c].gr) === tp, id + ' ' + a.id); if (a.k === 'q') { assert.ok(a.v >= 3 && a.v <= 5); I.build(a.id, a.v) } else assert.ok(show) }
  }
  const R = G.repair(['E7', 'E14'], 6, 5, G.plan('7', 8, 3)); assert.ok(R.length >= 4); for (const a of R) assert.ok(I.build(a.id, a.v).opts.some(o => ['E7', 'E14'].includes(o.e)))
})
test('drone shows: the formula, the numbers and the typical mistakes', () => {
  const js = s => Function('x', 'return ' + s.replace('y = ', '').replace(/\{,\}/g, '.').replace(/\\frac\{(\w+)\}\{(\w+)\}/g, '($1/$2)').replace(/\\abs\{([^}]*)\}/g, 'Math.abs($1)').replace(/\\sqrt\{x\}/g, 'Math.sqrt(x)').replace(/x\^(\d)/g, '(x**$1)').replace(/(\d)(?=x|\()/g, '$1*').replace(/-(?=\(x\*\*)/g, '-1*'))
  for (const s of G.SKY) {
    const f = js(s.tex); for (const x of s.xs) { const y = s.f(x); assert.ok(Math.abs(f(x) - y) < 1e-9, s.id + ' formula at ' + x); assert.ok(Number.isInteger(y) && y >= s.y[0] && y <= s.y[1], `${s.id}: ${x} → ${y}`); for (const [b, e] of s.bad(x)) assert.ok(codes.has(e), s.id + e + b) }
    for (let no = 1; no <= 60; no++) for (const v of [0, 4]) assert.ok(s.xs.includes(G.xOf(s, v, no))); const n = s.xs.length; assert.equal(new Set(Array.from({ length: n }, (_, i) => G.xOf(s, 2, i + 1))).size, n, s.id + ': neighbours have equal x')
    const a = { k: 's', id: s.id, v: 1 }, x = G.xOf(s, 1, 4); assert.deepEqual(G.judge(a, 4, s.f(x)), { ok: true }); for (const [b, e] of s.bad(x)) if (Math.abs(b - s.f(x)) > 1e-6) { const j = G.judge(a, 4, b); assert.equal(j.ok, false); assert.ok(codes.has(j.e)) }
  }
})
test('points, places and torn links', () => {
  assert.equal(G.points(true, 0, 1000, true, 1), 1000); assert.equal(G.points(true, 1000, 1000, true, 1), 500); assert.equal(G.points(true, 900, 1000, false, 1), 1000); assert.equal(G.points(true, 0, 1000, true, 4), 1300); assert.equal(G.points(false, 0, 1000, true, 0), 0)
  const p = (no, sc) => ({ id: no, tag: no, no, n: 'n' + no, a: 0, seen: 0, run: 0, sc, ans: [] }), L = G.places([p(1, [500]), p(2, [900]), p(3, [500]), p(4, [])]); assert.deepEqual(L.map(q => [q.p.no, q.at]), [[2, 1], [1, 2], [3, 2], [4, 4]])
  for (let i = 0; i < 400; i++) { const n = G.nick(); for (const s of [n.uz, n.ru]) { assert.ok(s.length <= 24, s) } } assert.equal(G.cleanNick('  <b>Али</b>  2 '), 'bАлиb 2 ')
})
test('a whole game: a board, three phones, one of them late, one is sent away', async () => {
  const h = await H.host({ topic: '7', n: 5, tempo: 1, fast: true, gen: false, show: true }), code = h.g.get().code, A = await P.phone(code), B = await P.phone(code)
  await until(() => A.v.get().st === 'name' && B.v.get().st === 'name'); A.enter('Алия', 2); B.enter('Алия', 3); await until(() => A.v.get().st === 'in' && B.v.get().st === 'in'); assert.deepEqual(h.g.get().pl.map(p => p.n), ['Алия', 'Алия 2'])
  for (let i = 0; i < 5; i++) {
    h.go(); assert.equal(h.g.get().ph, 'ready'); h.go(); assert.equal(h.g.get().ph, 'ask'); await until(() => A.v.get().ph === 'ask' && A.v.get().i === i && B.v.get().ph === 'ask'); const a = h.g.get().asks[i]; assert.deepEqual(A.v.get().a, a); assert.equal(A.v.get().same, true)
    const right = no => a.k === 'q' ? I.build(a.id, a.v).opts.findIndex(o => o.ok) : G.skyById[a.id].f(G.xOf(G.skyById[a.id], a.v, no)), wrong = no => a.k === 'q' ? I.build(a.id, a.v).opts.findIndex(o => !o.ok) : right(no) + 1
    A.answer(wrong(1)); await until(() => A.v.get().sent); A.answer(right(1)); if (i !== 1) B.answer(i % 2 ? right(2) : wrong(2)); await until(() => A.v.get().sent && (i === 1 || B.v.get().sent)); assert.equal(h.g.get().pl[0].ans[i].ok, true)
    if (i === 2) { const c = await P.phone(code); c.enter('Поздний', 1); await until(() => c.v.get().st === 'in'); assert.equal(c.v.get().ph, 'ask'); h.kick(3); await until(() => c.v.get().st === 'out'); c.stop() }
    h.go(); assert.equal(h.g.get().ph, 'show'); await until(() => A.v.get().res && B.v.get().res); const r = A.v.get().res; assert.equal(r.ok, true); assert.ok(r.plus >= 500); assert.equal(r.sum, G.total(h.g.get().pl[0])); assert.equal(B.v.get().res.none, i === 1)
    if (i % 2) { h.go(); assert.equal(h.g.get().ph, 'race') }
  }
  h.go(); assert.equal(h.g.get().ph, 'end'); await until(() => A.v.get().ph === 'end'); assert.equal(A.v.get().res.at, 1); assert.equal(A.v.get().log.length, 5); assert.ok(A.v.get().log.every(x => x.ok)); assert.equal(B.v.get().log[1].o, null)
  const T = G.torn(h.g.get()); for (const x of T) assert.deepEqual(x.who.map(p => p.no), [2]); assert.equal(H.logs.get().list[0].n, 2); assert.equal(H.logs.get().list[0].qs.length, 5); assert.ok(!JSON.stringify(H.logs.get()).includes('Алия'), 'the log must not keep nicknames')
  h.again(T.length ? [T[0].e] : null); await until(() => A.v.get().round === 2 && A.v.get().ph === 'lobby'); assert.equal(A.v.get().log.length, 0); assert.equal(h.g.get().pl[0].sc.length, 0); A.stop(); B.stop(); h.stop()
})
test('the demonstration class answers by itself and leaves no log', async () => {
  const n0 = H.logs.get().list.length, h = await H.host({ topic: '9', n: 5, tempo: 1, fast: false, gen: false, show: true }); h.bots(6); await until(() => h.g.get().pl.length === 6); assert.equal(new Set(h.g.get().pl.map(p => p.n)).size, 6); assert.equal(h.g.get().demo, true)
  for (let i = 0; i < 5; i++) { h.go(); h.go(); h.go(); if (h.g.get().ph !== 'show') h.go(); if (i % 2) h.go() } if (h.g.get().ph !== 'end') h.go(); assert.equal(h.g.get().ph, 'end'); assert.equal(H.logs.get().list.length, n0); h.stop()
})
test.after(() => setTimeout(() => process.exit(process.exitCode ?? 0), 300))
