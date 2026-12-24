import test from 'node:test'
import assert from 'node:assert/strict'
import { load } from './_load.mjs'
const [S, SC, CO, I, M, FIT] = await load('/src/math/stats.ts', '/src/data/score.ts', '/src/data/code.ts', '/src/data/items.ts', '/src/data/method.ts', '/src/math/fit.ts')
const near = (a, b, e = 5e-4) => assert.ok(Math.abs(a - b) <= e, `${a} is not close to ${b}`)

test('critical values agree with the printed tables', () => {
  for (const [df, c] of [[1, 12.706], [5, 2.571], [10, 2.228], [30, 2.042], [60, 2.000], [120, 1.980]]) near(S.tCrit(.05, df), c, 6e-4)
  for (const [df, c] of [[10, 3.169], [30, 2.750], [60, 2.660]]) near(S.tCrit(.01, df), c, 6e-4)
  for (const [df, c] of [[1, 3.841], [2, 5.991], [3, 7.815], [4, 9.488], [10, 18.307]]) near(S.chiCrit(.05, df), c, 6e-4)
  near(S.chiCrit(.01, 2), 9.210, 6e-4); near(S.normP(1.959964), .05, 1e-6)
})
test('distributions agree with direct numerical integration', () => {
  const simpson = (f, a, b, n = 20000) => { const h = (b - a) / n; let s = f(a) + f(b); for (let i = 1; i < n; i++) s += f(a + i * h) * (i % 2 ? 4 : 2); return s * h / 3 }
  for (const df of [3, 12, 47]) { const c = Math.exp(S.lnGamma((df + 1) / 2) - S.lnGamma(df / 2)) / Math.sqrt(df * Math.PI); for (const t of [.4, 1.7, 3.1]) near(S.tP(t, df), 1 - 2 * simpson(x => c * (1 + x * x / df) ** (-(df + 1) / 2), 0, t), 1e-8) }
  for (const df of [2, 5, 8]) for (const x of [1, 4.2, 11]) near(S.chiP(x, df), 1 - simpson(u => u <= 0 ? (df === 2 ? .5 : 0) : Math.exp((df / 2 - 1) * Math.log(u) - u / 2 - df / 2 * Math.log(2) - S.lnGamma(df / 2)), 0, x), 1e-6)
})
test('t tests on a small worked example', () => {
  const a = [30.02, 29.99, 30.11, 29.97, 30.01, 29.99], b = [29.89, 29.93, 29.72, 29.98, 30.02, 29.98]      // the classic screws example
  const r = S.tTest(a, b); near(r.t, 1.959, 1e-3); assert.equal(r.df, 10); near(r.p, .0785, 2e-4); near(r.diff, .095, 1e-9)
  const w = S.welch(a, b); near(w.t, 1.959, 1e-3); near(w.df, 7.03, 1e-2); near(w.p, .0907, 2e-4)
  const p = S.paired([1, 2, 3, 4, 5], [2, 4, 4, 6, 7]); near(p.t, 6.532, 1e-3); assert.equal(p.df, 4)
})
test('chi-square, Fisher, Holm, Mann-Whitney', () => {
  const c = S.chi2([[10, 20, 30], [20, 20, 20]]); near(c.x, 5.3333, 1e-4); assert.equal(c.df, 2); near(c.p, .0695, 1e-4)
  near(S.fisher(3, 1, 1, 3), .4857, 1e-4); near(S.fisher(1, 9, 11, 3), .002759, 1e-6)
  assert.deepEqual(S.holm([.01, .04, .03]).map(x => +x.toFixed(4)), [.03, .06, .06])
  const u = S.mannWhitney([1, 2, 3, 4, 5], [6, 7, 8, 9, 10]); assert.equal(u.U, 0); near(u.p, .01219, 1e-4)
  assert.equal(S.chi2([[5, 0], [7, 0]]), null)
})
test('alpha equals KR-20 for 0/1 answers', () => {
  const x = [[1, 1, 1, 1], [1, 1, 1, 0], [1, 1, 0, 0], [1, 0, 0, 0], [0, 0, 0, 0], [1, 1, 0, 1]], k = 4, tot = x.map(r => r.reduce((a, b) => a + b)), m = tot.reduce((a, b) => a + b) / 6
  const pq = [0, 1, 2, 3].map(j => { const p = x.reduce((s, r) => s + r[j], 0) / 6; return p * (1 - p) }).reduce((a, b) => a + b), vt = tot.reduce((s, t) => s + (t - m) ** 2, 0) / 6
  near(S.alpha(x), k / (k - 1) * (1 - pq / vt), 1e-12)
})
test('least squares: exact data give back the parameters', () => {
  const xs = [1, 2, 4, 5, 8]
  for (const [m, p] of [['prop', { k: 2.5 }], ['lin', { k: -1.5, b: 7 }], ['inv', { k: 12 }], ['sqrt', { a: 3 }], ['quadv', { a: -.5, m: 4, n: 9 }], ['cube', { a: .2 }]]) { const d = xs.map(x => [x, FIT.MODELS[m].f(x, p)]), r = FIT.MODELS[m].fit(d); for (const k in p) near(r[k], p[k], 1e-6); near(FIT.miss(m, r, d), 0, 1e-6) }
  assert.equal(FIT.MODELS.quadv.fit([[1, 2], [1, 3], [2, 4]]), null)
})
test('the result code survives a round trip and rejects a changed character', () => {
  for (const g of [7, 8, 9]) for (let v = 0; v < 6; v++) {
    const r = { cls: '7A', no: 12, g, v, s: v % 4, day: '2026-12-24', ans: 'ABCD-ABCDABCDABC', mot: '5432112345', min: 27 }, c = CO.encode(r); assert.deepEqual(CO.decode(c), r)
    assert.equal(typeof CO.decode(c.replace('ABCD-', 'ABDD-')), 'string'); assert.ok(c.length < 70)
  }
  assert.equal(CO.decode('hello'), 'form'); assert.equal(CO.cleanCls('7-б sinf'), '7-BSINF')
  const c = CO.encode({ cls: '9B', no: 3, g: 9, v: 0, s: 1, day: '2027-02-01', ans: 'A'.repeat(16), mot: '', min: 20 }), o = 'Chunki $x = 3$ да скобка равна нулю'
  const f = CO.findCodes(`salom https://x.uz/#/uz/ustoz?r=${c}&o=${CO.pack(o)} va yana ${c}`); assert.equal(f.length, 1); assert.equal(f[0].res.open, o); assert.equal(f[0].res.mot, '')
})
test('scoring: all right is 100, every wrong option leads to its error', () => {
  for (const g of [7, 8, 9]) for (let v = 0; v < 3; v++) {
    const ok = I.TESTS[g].map(id => I.keyOf(id, v)).join(''), base = { cls: 'X', no: 1, g, v, s: 0, day: '2026-12-24', mot: '', min: 1 }, s = SC.score({ ...base, ans: ok }); assert.equal(s.pct, 100); assert.equal(s.tez, 100); assert.equal(s.level, 'high'); assert.deepEqual(s.errs, {})
    I.TESTS[g].forEach((id, i) => { const k = SC.itemKey(id, v); k.e.forEach((e, j) => { if (j === k.ok) return; const a = ok.split(''); a[i] = 'ABCD'[j]; const z = SC.score({ ...base, ans: a.join('') }); assert.equal(z.n, 15); if (e) assert.deepEqual(z.errs, { [e]: 1 }) }) })
    const z = SC.score({ ...base, ans: '-'.repeat(16) }); assert.equal(z.n, 0); assert.equal(z.blank, 16); assert.deepEqual(z.crit, { c: 0, g: 0, m: 0, a: 0 })
  }
  const hi = [...M.MOTIV].map(q => q.rev ? 1 : 5).join(''); assert.equal(SC.motOf(hi), 100); assert.equal(SC.motOf('3'.repeat(10)), 50); assert.equal(SC.motOf('33'), null)
  assert.deepEqual([1, 2, 3, 4].map(n => SC.variantOf(n, 0)), [0, 1, 2, 0]); assert.equal(new Set([0, 1, 2].map(s => SC.variantOf(5, s))).size, 3)
})
test('every error of the map can be found by the control tests', () => {
  const all = new Set(); for (const g of [7, 8, 9]) for (const id of I.TESTS[g]) SC.itemKey(id, 0).e.forEach(e => e && all.add(e)); assert.equal(all.size, 14, [...all].join())
})
