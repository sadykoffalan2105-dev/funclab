// the game layer: every goal can be reached with the sliders, every city has its people, its curve and its place in the sky and on the map
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { load } from './_load.mjs'
const [C, TH, SAY] = await load('/src/data/cities.ts', '/src/data/thesaurus.ts', '/src/data/say.ts').catch(e => { console.error(e); process.exit(1) })
const src = f => readFileSync('src/' + f, 'utf8'), grid = p => { const n = Math.round((p.max - p.min) / p.step); return Array.from({ length: n + 1 }, (_, i) => +(p.min + i * p.step).toFixed(6)).filter(v => !p.no0 || v !== 0) }
const all = c => c.live.ps.reduce((A, p) => A.flatMap(o => grid(p).map(v => ({ ...o, [p.k]: v }))), [{}])

test('goals: each one can be reached with the sliders, the first one is not reached by itself', () => {
  for (const c of C.CITIES) {
    const S = all(c), d = Object.fromEntries(c.live.ps.map(p => [p.k, p.def])); assert.ok(S.length > 3 && S.length < 400000, `${c.id}: ${S.length} positions`)
    for (const p of c.live.ps) assert.ok(grid(p).includes(p.def), `${c.id}: the default of ${p.k} is not a position of the slider`)
    c.live.goals.forEach((g, i) => { const n = S.filter(v => g.ok(v)).length; assert.ok(n > 0, `${c.id}: goal ${i + 1} cannot be reached`); assert.ok(n < S.length * .6, `${c.id}: goal ${i + 1} is reached almost everywhere`) })
    assert.ok(!c.live.goals[0].ok(d), `${c.id}: the first goal is already reached`)
    for (let i = 1; i < c.live.goals.length; i++) assert.ok(S.some(v => c.live.goals[i - 1].ok(v) && !c.live.goals[i].ok(v)), `${c.id}: goal ${i + 1} comes free with goal ${i}`)
  }
})
test('the picture of the model stays finite in every position', () => {
  for (const c of C.CITIES) for (const v of all(c)) { const y = c.live.y(v); assert.ok(Number.isFinite(y), `${c.id} ${JSON.stringify(v)}`); assert.ok(!/NaN|undefined/.test(c.live.fx(v) + c.live.out(v).uz + c.live.out(v).ru), c.id) }
})
test('every city has residents who talk, a curve for the curtain, a firework and a place on the map', () => {
  const mv = src('moves.ts'), pa = src('three/party.ts'), wo = src('three/world.ts')
  for (const c of C.CITIES) { assert.ok(SAY.SAY[c.id]?.length >= 2, 'say ' + c.id); for (const [n, s] of [['moves', mv], ['party', pa], ['world', wo]]) assert.match(s, new RegExp(`\\b${c.id}:`), `${n}: ${c.id}`) }
})
test('the sky: every concept belongs to a group with a colour of its own', () => {
  const G = TH.GROUPS, hue = Object.values(G).map(g => g.s); assert.equal(new Set(hue).size, hue.length); for (const h of hue) assert.match(h, /^#[0-9a-f]{6}$/i)
  for (const c of TH.C) assert.ok(G[c.g], c.id)
  const on = new Set(TH.LINKS.flatMap(l => [l.a, l.b])); for (const c of TH.C) assert.ok(on.has(c.id), c.id + ' hangs alone')
})
test('the tour stops at pages that exist', () => {
  const P = [...src('ui/tour.tsx').matchAll(/\{ p: '([^']*)'/g)].map(m => m[1].split('?')[0]); assert.equal(P.length, 11); assert.match(src('pages/home.tsx'), /Одиннадцать остановок/); const main = src('main.tsx')
  for (const p of P) { const [a, b, c] = p.split('/'); if (a) assert.match(main, new RegExp(`\\n  ${a}: \\{`), p); if (a === 'shahar') assert.ok(C.cityById[b] && C.STEPS.includes(c), p); if (a === 'xato') assert.match(src('data/errors.ts'), new RegExp(`id: '${b}'`), p); if (a === 'lab') assert.match(src('lab/index.tsx'), new RegExp(`id: '${b}'`), p) }
})
test('the language: head, foot and windows change together with the page', () => { assert.match(src('ui/shell.tsx'), /function Shell\([^\n]*langStore\.use\(\)/); assert.match(src('main.tsx'), /function View\(\) \{\n[^\n]*langStore\.use\(\)/) })
test('typography: a dash or a unit never starts a new line', () => {
  const walk = d => readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(d + '/' + e.name) : /\.tsx?$/.test(e.name) ? [d + '/' + e.name] : [])
  for (const f of walk('src')) readFileSync(f, 'utf8').split('\n').forEach((l, i) => { if (/^\s*(\/\/|\*|\/\*)/.test(l)) return; for (const m of l.matchAll(/(?:T_|tt|L)\((?:'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`)(?:, (?:'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`))?/g)) { assert.ok(!/\S — /.test(m[0].replace(/\u00a0/g, '')) || /\u00a0— /.test(m[0]), `${f}:${i + 1} dash: ${m[0].slice(0, 90)}`); assert.ok(!/\d (км|km|сум|so‘m|мин|daqiqa|см|sm)(?![\p{L}‘’])/u.test(m[0]), `${f}:${i + 1} unit: ${m[0].slice(0, 90)}`) } })
})
