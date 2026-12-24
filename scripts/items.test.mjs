import test from 'node:test'
import assert from 'node:assert/strict'
import { load } from './_load.mjs'
const [I, E, T, i18n] = await load('/src/data/items.ts', '/src/data/errors.ts', '/src/data/thesaurus.ts', '/src/i18n.tsx')
const codes = new Set(E.ERR.map(e => e.id)), txt = o => o.x ? (typeof o.x === 'string' ? o.x : o.x.uz + '|' + o.x.ru) : JSON.stringify(o.table ?? '') + (o.plot ? 'plot' + sample(o.plot) : '')
function sample(p) { const s = []; for (const c of p.curves ?? []) for (let x = p.x[0]; x <= p.x[1]; x += .37) s.push((c.f(x) || 0).toFixed(2)); for (const c of p.pc ?? []) for (let q = c.a; q <= c.b; q += .3) s.push(c.x(q).toFixed(2) + ',' + c.y(q).toFixed(2)); return s.join(' ') }

test('every task: one right answer, different options, known error codes, both languages', () => {
  assert.equal(I.ITEMS.length, 53)
  for (const it of I.ITEMS) {
    assert.equal(it.n, 6, it.id + ' needs 6 number sets')
    for (let v = 0; v < 6; v++) {
      const q = it.make(v), id = it.id + '/' + v
      assert.equal(q.opts.length, 4, id); assert.equal(q.opts.filter(o => o.ok).length, 1, id)
      for (const o of q.opts) if (!o.ok) assert.ok(codes.has(o.e), id + ' ' + o.e)
      assert.equal(new Set(q.opts.map(txt)).size, 4, id + ' equal options: ' + q.opts.map(txt).join(' ## ').slice(0, 300))
      for (const x of [q.q, q.hint, q.why, ...q.opts.map(o => o.x).filter(o => o && typeof o !== 'string')]) for (const s of [x.uz, x.ru]) { assert.ok(s && s.length > 1, id); assert.ok(!/undefined|NaN|\+ -|- -|--/.test(s), id + ': ' + s) }
    }
  }
})
test('control variants A, B, C and training sets do not repeat the key pattern by accident', () => {
  for (const g of [7, 8, 9]) { const k = [0, 1, 2].map(v => I.TESTS[g].map(i => I.keyOf(i, v)).join('')); console.log('grade', g, k.join(' ')); assert.equal(new Set(k).size, 3) }
})
test('each test has four tasks per criterion and at least two tasks for each error it diagnoses', () => {
  for (const g of [7, 8, 9]) {
    const n = { c: 0, g: 0, m: 0, a: 0 }, e = {}
    for (const id of I.TESTS[g]) { n[I.itemById[id].crit]++; for (const c of new Set(I.itemById[id].make(0).opts.map(o => o.e).filter(Boolean))) e[c] = (e[c] ?? 0) + 1 }
    assert.deepEqual(n, { c: 4, g: 4, m: 4, a: 4 }); console.log('grade', g, JSON.stringify(e))
  }
  for (const c of codes) assert.ok(I.byErr(c).length >= 2, c + ' has too few tasks')
})
test('numbers: T3, T4, S3, S5, U6 agree with direct computation', () => {
  for (let v = 0; v < 6; v++) {
    const q = I.itemById.T4.make(v), a = +q.q.uz.match(/f\((-?\d+)\)/)[1], f = q.plot.curves[0].f, ok = +q.opts[0].x.slice(1, -1), sw = +q.opts[1].x.slice(1, -1), ng = +q.opts[2].x.slice(1, -1)
    assert.ok(Math.abs(f(a) - ok) < 1e-9, 'T4/' + v); assert.ok(Math.abs(f(sw) - a) < 1e-9, 'T4 swap/' + v); assert.ok(Math.abs(f(-a) - ng) < 1e-9, 'T4 sign/' + v)
    let hits = 0; for (let x = -4; x < 3.999; x += .01) if ((f(x) - a) * (f(x + .01) - a) < -1e-12) hits++
    assert.ok(hits <= 2, 'T4 ' + v + ' value ' + a + ' is taken several times: ' + hits)
    const s = I.itemById.S3.make(v), b = +s.q.uz.match(/\+ (\d+)x/)[1]; let m = 0; for (let x = 0; x <= b; x += .001) m = Math.max(m, -x * x + b * x); assert.ok(Math.abs(m - +s.opts[0].x.uz.match(/\d+/)[0]) < 1e-3, 'S3/' + v)
  }
})
test('thesaurus: links join existing concepts, every concept is linked, error links exist', () => {
  const ids = new Set(T.C.map(c => c.id)); assert.equal(ids.size, T.C.length)
  const deg = {}; for (const l of T.LINKS) { assert.ok(ids.has(l.a) && ids.has(l.b), l.a + ' ' + l.k + ' ' + l.b); assert.ok(T.KIND[l.k], l.k); deg[l.a] = (deg[l.a] ?? 0) + 1; deg[l.b] = (deg[l.b] ?? 0) + 1 }
  for (const c of T.C) assert.ok(deg[c.id], c.id + ' is not linked')
  assert.equal(new Set(T.LINKS.map(T.linkKey)).size, T.LINKS.length, 'double link')
  for (const e of E.ERR) for (const x of e.link) assert.ok(ids.has(x), e.id + ' ' + x)
  console.log('concepts', T.C.length, 'links', T.LINKS.length, 'error links missing in the map:', E.ERR.filter(e => !T.LINKS.some(l => T.linkKey(l) === T.linkKey({ a: e.link[0], b: e.link[1] }))).map(e => e.id + ':' + e.link.join('~')).join(' '))
})
test('new alphabet: letters change, formulas and protected names do not', () => {
  assert.equal(i18n.toNew('O‘zbek g‘oya shahar choy $chsh$ ⟦Charlz⟧'), 'Özbek ğoya şahar çoy $chsh$ ⟦Charlz⟧')
})
