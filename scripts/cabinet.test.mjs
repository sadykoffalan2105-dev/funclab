import test from 'node:test'
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { load } from './_load.mjs'

const [T, X, S, Z, ST, C, I] = await load('/src/data/teach.ts', '/src/data/exper.ts', '/src/data/score.ts', '/src/ui/xlsx.ts', '/src/math/stats.ts', '/src/data/code.ts', '/src/data/items.ts')
const right = (g, v) => I.TESTS[g].map(id => 'ABCD'[S.itemKey(id, v).ok]).join('')
const res = (cls, no, s, k, g = 7, extra = {}) => { const v = S.variantOf(no, s), r = right(g, v); return { cls, no, g, v, s, day: '2026-01-1' + s, ans: [...r].map((c, i) => i < k ? c : 'ABCD'[('ABCD'.indexOf(c) + 1) % 4]).join(''), mot: '', min: 25, ...extra } }

test('results are imported once, a second different sheet is not written over the first', () => {
  T.real.set({ cls: [], res: [] })
  const a = res('7A', 3, 0, 9), b = res('7A', 3, 0, 12), c = res('7A', 30, 1, 5)
  let r = T.addRes([a, c]); assert.equal(r.add.length, 2); assert.deepEqual(T.real.get().cls, [{ id: '7A', g: 7, t: '', n: 30 }])
  r = T.addRes([{ ...a }]); assert.equal(r.dup, 1); assert.equal(r.add.length, 0)
  r = T.addRes([b]); assert.equal(r.conf.length, 1); assert.equal(S.score(T.real.get().res.find(x => x.no === 3)).n, 9)
  T.putRes(b); assert.equal(S.score(T.real.get().res.find(x => x.no === 3)).n, 12); assert.equal(T.real.get().res.length, 2)
  T.dropCls('7A'); assert.deepEqual(T.real.get(), { cls: [], res: [] })
})
test('an open answer that came later completes the result', () => {
  T.real.set({ cls: [], res: [] }); const a = res('7A', 3, 0, 9); T.addRes([a]); T.addRes([{ ...a, open: 'chunki' }]); assert.equal(T.real.get().res[0].open, 'chunki'); T.real.set({ cls: [], res: [] })
})
test('a link with the code and the open answer is read back', () => {
  const a = res('7A', 3, 0, 9), text = `Salom! https://example.org/#/uz/ustoz?r=${C.encode(a)}&o=${C.pack('Ha, chunki o‘zgarmas — да')} rahmat`, f = C.findCodes(text)
  assert.equal(f.length, 1); assert.equal(f[0].res.ans, a.ans); assert.equal(f[0].res.open, 'Ha, chunki o‘zgarmas — да')
})
test('backup: damaged rows are left out, foreign files are refused', () => {
  const a = res('7A', 3, 0, 9); assert.equal(T.readBackup('{"x":1}'), null); assert.equal(T.readBackup('no'), null)
  const b = T.readBackup(JSON.stringify({ kind: 'cabinet', cls: [{ id: '7A', g: 7, t: 'e', n: 25 }, { id: 5 }], res: [a, { ...a, ans: 'AB' }] })); assert.equal(b.cls.length, 1); assert.equal(b.res.length, 1)
})
test('experiment: numbers agree with a direct calculation', () => {
  const e0 = [6, 7, 8, 5, 9, 7, 6, 8], e1 = [12, 13, 11, 10, 15, 12, 9, 14], c0 = [7, 6, 8, 6, 9, 5, 7, 8], c1 = [9, 8, 9, 7, 11, 6, 9, 10], R = []
  e0.forEach((k, i) => R.push(res('E', i + 1, 0, k), res('E', i + 1, 1, e1[i]))); c0.forEach((k, i) => R.push(res('K', i + 1, 0, k), res('K', i + 1, 1, c1[i])))
  R.push(res('E', 20, 0, 4))                                      // wrote only one test
  const x = X.exper({ cls: [{ id: 'E', g: 7, t: 'e', n: 20 }, { id: 'K', g: 7, t: 'c', n: 8 }, { id: 'Z', g: 7, t: '', n: 8 }], res: R }, 7), p = k => 100 * k / 16
  assert.equal(x.e.length, 8); assert.equal(x.lost.e, 1); const t = ST.tTest(e1.map(p), c1.map(p)); assert.ok(Math.abs(x.st[1].t.t - t.t) < 1e-9); assert.equal(x.st[1].t.df, 14)
  const lev = v => { const o = [0, 0, 0]; v.forEach(k => { const q = Math.round(p(k)); o[q >= 80 ? 2 : q >= 50 ? 1 : 0]++ }); return o }
  assert.deepEqual(x.st[1].lev.e, lev(e1)); assert.deepEqual(x.st[0].lev.c, lev(c0)); assert.ok(Math.abs(x.pe.diff - ST.mean(e1.map((v, i) => p(v) - p(e0[i])))) < 1e-9); assert.equal(X.exper({ cls: [], res: [] }, 7), null)
  for (const w of X.words(x)) for (const l of ['uz', 'ru']) { assert.ok(w.b[l].length > 20); assert.doesNotMatch(w.b[l], /NaN|undefined|Infinity|null/) }
})
test('no difference is never called equality, and a worse result is not praised', () => {
  const mk = (cls, a, b) => a.flatMap((k, i) => [res(cls, i + 1, 0, k), res(cls, i + 1, 1, b[i])]), cls = [{ id: 'E', g: 7, t: 'e', n: 6 }, { id: 'K', g: 7, t: 'c', n: 6 }]
  let x = X.exper({ cls, res: [...mk('E', [6, 7, 8, 9, 7, 8], [8, 9, 9, 10, 8, 9]), ...mk('K', [6, 8, 8, 9, 7, 7], [8, 9, 10, 10, 8, 8])] }, 7), w = X.words(x)[1].b.ru; assert.match(w, /не доказано/); assert.doesNotMatch(w, /одинаков/)
  x = X.exper({ cls, res: [...mk('E', [6, 7, 8, 9, 7, 8], [5, 6, 5, 6, 5, 7]), ...mk('K', [6, 8, 8, 9, 7, 7], [12, 13, 14, 12, 13, 15])] }, 7); assert.match(X.words(x)[1].b.ru, /значимо ниже/)
})
test('demo class: always the same, labelled, plausible', () => {
  const a = T.makeDemo(), b = T.makeDemo(); assert.deepEqual(a, b); assert.ok(a.res.every(r => r.src === 'demo' && r.cls.startsWith('DEMO') && r.ans.length === 16 && /^[1-5]{10}$/.test(r.mot)))
  const x = X.exper(a, 0), m = x.st.map(s => [ST.mean(s.e), ST.mean(s.c)].map(Math.round)); console.log('demo means EG/CG by stage', JSON.stringify(m), 'levels', JSON.stringify(x.st.map(s => s.lev)), 'pre p', x.st[0].t.p.toFixed(2), 'alpha', x.rel.map(r => r.a?.toFixed(2)).join(), 'errors', x.err.map(e => `${e.e}:${e.n.join('/')}`).join(' '))
  assert.ok(x.st[0].t.p > .05); const c = X.checks(x, true); assert.equal(c[0].ok, false); assert.ok(X.psycho(a.res).rows.length === 16)
  const g = T.groups(T.sheet(a.res, 'DEMO-1', 0)); assert.equal(g.reduce((n, q) => n + q.no.length, 0), T.sheet(a.res, 'DEMO-1', 0).length)
})
test('xlsx: written for a check by openpyxl', () => {
  const b = Z.xlsx([{ name: 'Natijalar/1', note: 'DEMO', head: ['Sinf', 'Ball', 'Izoh'], rows: [['7A', 62.5, 'o‘quvchi <1> & "x"'], ['7B', 7, null]] }, { name: 'Ikki', head: ['a', 'b'], rows: [[1, 'да']] }]); assert.equal(String.fromCharCode(b[0], b[1]), 'PK'); if (process.env.XLSX_OUT) writeFileSync(process.env.XLSX_OUT, b)
  assert.equal(Z.crc32(new TextEncoder().encode('123456789')), 0xcbf43926); assert.equal(Z.col(0) + Z.col(25) + Z.col(26) + Z.col(701) + Z.col(702), 'AZAAZZAAA'); assert.equal(Z.csv({ name: '', head: ['a', 'b'], rows: [['x,"y"', 1.5]] }), '\ufeffa,b\r\n"x,""y""",1.5')
})
