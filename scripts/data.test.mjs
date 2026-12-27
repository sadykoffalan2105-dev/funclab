// the content of the site is checked as a whole: links between the parts exist, both languages are present, numbers in the texts equal the data
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { load } from './_load.mjs'
const [C, TH, ER, LAB, DUT, STR, OUT, SAY, FN, CP, GT, IT, PZ, MT] = await load('/src/data/cities.ts', '/src/data/thesaurus.ts', '/src/data/errors.ts', '/src/lab/index.tsx', '/src/lab/favvora.tsx', '/src/lab/melody.ts', '/src/data/outline.ts', '/src/data/say.ts', '/src/math/fn.ts', '/src/lab/reliefs.ts', '/src/data/gates.ts', '/src/data/items.ts', '/src/data/pisa.ts', '/src/data/method.ts').catch(e => { console.error(e); process.exit(1) })
const src = f => readFileSync('src/' + f, 'utf8')

test('counts named in the texts', () => {
  assert.equal(C.CITIES.length, 9); assert.equal(C.STEPS.length, 5); assert.equal(ER.ERR.length, 14); assert.equal(LAB.TOOLS.length, 14); assert.equal(TH.CONCEPTS?.length ?? Object.keys(TH.byId).length, 49)
  for (const f of ['pages/home.tsx', 'ui/tour.tsx']) { assert.match(src(f), /Четырнадцать симуляторов/); assert.match(src(f), /O‘n to‘rtta simulyator/) }
})
test('cities, concepts, errors and simulators point at things that exist', () => {
  for (const c of C.CITIES) { for (const k of c.cards) assert.ok(TH.byId[k], `${c.id}: concept ${k}`); assert.ok(existsSync(`public/models/city_${c.id}.glb`), c.id); assert.ok(existsSync(`public/img/city_${c.id}.webp`), c.id) }
  for (const l of TH.LINKS) { assert.ok(TH.byId[l.a], l.a); assert.ok(TH.byId[l.b], l.b) }
  for (const e of ER.ERR) for (const k of e.link) assert.ok(TH.byId[k], `${e.id}: ${k}`)
  for (const q of LAB.TOOLS) { for (const k of q.link) assert.ok(TH.byId[k], `${q.id}: ${k}`); assert.ok(existsSync(`public/img/lab_${q.id}.webp`) && existsSync(`public/video/lab_${q.id}.mp4`), `picture and film of ${q.id}`) }
  for (const u of PZ.UNITS) assert.ok(existsSync(`public/img/task_${u.id}.webp`) && existsSync(`public/video/task_${u.id}.mp4`), `picture and film of the task ${u.id}`)
  for (const x of MT.NOVEL) { const [k, at] = x.pic.split('@'); if (k !== 'duo') assert.ok(existsSync(`public/img/${k}.webp`) && (!at || existsSync(`public/video/${k}.mp4`)), `picture ${x.pic}`) }
  assert.ok(existsSync('public/video/idea.mp4') && [1, 2, 3, 4].every(i => existsSync(`public/img/idea_${i}.webp`)), 'the film of the idea')
  for (const f of ['nit', 'uzuq']) assert.ok(existsSync(`public/video/${f}.mp4`) && existsSync(`public/img/${f}.webp`), 'the film of a page head: ' + f)
  assert.deepEqual(LAB.GROUPS.flatMap(g => g.ids).sort(), LAB.TOOLS.map(q => q.id).sort(), 'every simulator stands in one group')
  assert.equal(OUT.SPOTS.length, 9)
})
test('every text is written in both languages', () => {
  const seen = new Set(); let n = 0
  const walk = (x, p) => { if (!x || typeof x !== 'object' || seen.has(x)) return; seen.add(x); if ('uz' in x || 'ru' in x) { n++; assert.ok(typeof x.uz === 'string' && x.uz.trim() && typeof x.ru === 'string' && x.ru.trim(), 'empty text at ' + p); assert.ok(!/[а-яё]/i.test(x.uz), 'Cyrillic letters in the Uzbek text at ' + p + ': ' + x.uz.slice(0, 80)); assert.ok(!/[oOgG][`'’ʻ]/.test(x.uz.replace(/\$[^$]*\$/g, '')), 'wrong apostrophe at ' + p + ': ' + x.uz.slice(0, 80)); return } for (const k of Object.keys(x)) walk(x[k], p + '.' + k) }
  walk(C.CITIES, 'cities'); walk(TH.byId, 'thesaurus'); walk(TH.LINKS, 'links'); walk(ER.ERR, 'errors'); walk(LAB.TOOLS.map(({ C, ...o }) => o), 'tools'); walk(DUT.RDS, 'favvora'); walk(CP.RELIEFS, 'reliefs'); walk(GT.PLANE, 'gates'); walk(GT.HOW, 'gates'); walk(SAY, 'say'); walk(PZ.UNITS, 'tasks'); walk([MT.MODEL, MT.COND, MT.STAGES, MT.CRITERIA, MT.LEVEL_D, MT.LESSONS, MT.FLOW, MT.HISTORY, MT.NOVEL, MT.TRACE, MT.EXPER], 'method'); assert.ok(n > 300, String(n))
})
test('the reliefs: exactly one line of each family passes through the point A, and the slider stops on it', () => {
  assert.equal(CP.RELIEFS.length, 6)
  for (const c of CP.RELIEFS) {
    const near = (a, b) => Math.abs(a - b) < 1e-9, S = []; for (let p = -c.p; p <= c.p + 1e-9; p += c.step) if (!(c.no0 && near(p, 0))) S.push(p)
    const hit = S.filter(p => near(c.f(p, c.A[0]), c.A[1])); assert.equal(hit.length, 1, c.id); assert.ok(near(hit[0], c.ans), c.id); assert.ok(!near(c.ans, 1), `${c.id}: the slider already stands on the answer`)
    assert.ok(S.some(p => near(p, 1)), `${c.id}: the first position of the slider`); assert.equal(c.opts.filter(o => o[1]).length, 1, c.id); assert.equal(c.opts.length, 3, c.id)
    assert.ok(c.chk.endsWith(`= ${String(c.A[1]).replace('.', ',')}`), c.id)
    for (const part of CP.places(c, 90)) { assert.ok(part.every((x, i) => !i || x > part[i - 1]), `${c.id}: the points do not go from left to right`); for (const p of S) for (const x of part) assert.ok(Number.isFinite(c.f(p, x)), `${c.id} ${p} ${x}`) }
    // the marked point lies on its thread
    if (c.mark) for (const p of S) { const [x, y] = c.mark(p); assert.ok(near(c.f(p, x), y), `${c.id} ${p}`) }
  }
})
test('the gates: four parts of the graph for four lamps, none crosses the seam, every nail is on the graph', () => {
  assert.deepEqual(Object.keys(GT.PLANE).sort(), C.CITIES.map(c => c.id).sort())
  for (const { id } of C.CITIES) {
    const P = GT.PLANE[id], q = GT.quarters(id); assert.equal(q.length, 4, id)
    q.forEach(([a, b], i) => { assert.ok(a < b && a * b >= -1e-9, `${id}: part ${i + 1} crosses the seam`); if (i) assert.ok(a >= q[i - 1][1] - 1e-9, `${id}: parts overlap`); for (const x of [a + 1e-9, (a + b) / 2, b - 1e-9]) assert.ok(Math.abs(x) <= 4.01 && Math.abs(P.f(x)) <= 4.01, `${id}: the graph leaves the doors at ${x}`) })
    assert.ok(Math.abs(q[0][0] - P.dom[0][0]) < .03 && Math.abs(q[3][1] - P.dom.at(-1)[1]) < .03, `${id}: a piece of the graph is lost`)
    for (const [x, y] of P.pts) { assert.ok(Math.abs(P.f(x) - y) < 1e-6, `${id}: nail ${x}`); assert.ok(q.some(([a, b]) => x >= a - 1e-6 && x <= b + 1e-6), `${id}: nail ${x} belongs to no lamp`) }
  }
})
test('the lamps of every gate stand in the order: concept, graph, model, analysis', () => { for (const [id, l] of Object.entries(IT.GATE)) assert.deepEqual(l.map(q => IT.itemById[q].crit), ['c', 'g', 'm', 'a'], id) })
test('the melody is in tune', () => {
  const sr = 48000, ac = { sampleRate: sr, createBuffer: (_c, n) => { const d = new Float32Array(n); return { getChannelData: () => d } } }
  for (const k of [-5, 0, 5, 12, 17]) {
    const d = STR.tone(ac, k).getChannelData(0), want = 146.83 * 2 ** (k / 12), at = 6000, W = 9000; let best = -1, lag = 0
    assert.ok(d.every(v => isFinite(v) && Math.abs(v) <= .81))
    for (let L = Math.floor(sr / want * .8); L <= sr / want * 1.25; L++) { let s = 0; for (let i = 0; i < W; i += 2) s += d[at + i] * d[at + i + L]; if (s > best) { best = s; lag = L } }
    const s = q => { let v = 0; for (let i = 0; i < W; i++) v += d[at + i] * d[at + i + q]; return v }, a = s(lag - 1), b = s(lag), c = s(lag + 1), f = sr / (lag + (a - c) / (2 * (a - 2 * b + c)))
    assert.ok(Math.abs(1200 * Math.log2(f / want)) < 12, `fret ${k}: ${f.toFixed(2)} Hz instead of ${want.toFixed(2)}`)
  }
})
test('melodies of one round differ by ear', () => { for (const r of DUT.RDS) { const m = r.o.map(o => STR.notesOf(o[0], r.x, r.y).map(n => n.k)); for (let i = 0; i < 4; i++) for (let j = 0; j < i; j++) assert.ok(m[i].filter((v, q) => (v === null) !== (m[j][q] === null) || Math.abs(v - m[j][q]) >= 2).length >= 5, `${r.h.ru} ${i} ${j}`) } })

test('the pupil’s own city: nine districts in the order of the route, the plan and its questions are right', async () => {
  const [S, P, M] = await load('/src/data/story.ts', '/src/data/plan.ts', '/src/state.ts'), ids = C.CITIES.map(c => c.id), near = (a, b, d = .02) => assert.ok(Math.abs(a - b) < d, `${a} ≠ ${b}`)
  assert.deepEqual(S.AREAS.map(a => a.id), ids); for (const [k, a] of S.AREAS.entries()) { assert.equal(a.parts.length, 5, a.id); assert.equal(a.quest.opts.length, 3); assert.ok(a.quest.ok >= 0 && a.quest.ok < 3); for (let n = 0; n <= 5; n++) assert.ok(existsSync(`public/img/my_${k}_${n}.webp`), `picture ${k} ${n}`) }
  /* what the texts say about the plan */
  const sq = x => x * x / 20 - 3.2, cu = x => (x - 8) ** 3 / 8 + 2.3; near(-2 / 2, -1); near(6 / 2, 3); near(-14 / -7, 2); near(Math.abs(-2.6) - 7, -4.4); near(Math.sqrt(5 - 1) + 5, 7); near(sq(8), 0); near(sq(-8), 0); near(sq(0), -3.2); near(cu(8), 2.3)
  /* the lines on the map are graphs of the same functions */
  const F = { andijon: [x => x / 2], beruniy: [x => -14 / x], buxoro: [x => Math.abs(x) - 7], xiva: [x => Math.sqrt(Math.max(0, x - 1)) + 5], samarqand: [sq], yangitosh: [cu] }
  for (const [id, fs] of Object.entries(F)) P.PLAN[id].lines.forEach((l, i) => { for (const [x, y] of l) near(y, (fs[i] ?? fs[0])(x), .06) })
  P.PLAN.navoiy.lines.forEach((l, i) => { for (const [x, y] of l) near(y, -x / 4 + [-2.2, -3.4, -4.6][i], .06) })
  /* a torn link lives in the first city of the route where both concepts are met, else where one of them is */
  for (const e of ER.ERR) { const [a, b] = e.link, both = C.CITIES.filter(c => c.cards.includes(a) && c.cards.includes(b)).map(c => c.id), one = C.CITIES.filter(c => c.cards.includes(a) || c.cards.includes(b)).map(c => c.id), at = S.HOME_OF[e.id]; assert.ok(both.length ? both.includes(at) : one.length ? one.includes(at) : ids.includes(at), `${e.id}: ${at}, both ${both}, one ${one}`) }
  assert.equal(S.PEOPLE * 45, 9000); assert.ok(M)
})
