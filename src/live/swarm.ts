import type { Sky } from './game'

/** The flight of the drones without any picture: where everybody wants to be and how he gets there. The 3D sky and the plain one draw the same flight. */
export interface Fn { f: (x: number) => number; x: [number, number]; y: [number, number] }
export interface Guest { no: number; n: string; c: string }
export type Form =
  | { k: 'swarm'; f?: Fn }                                                    // names can be read, small lights draw the graph behind them
  | { k: 'graph'; f: Fn }                                                     // everybody is a point of the graph
  | { k: 'text'; s: string }
  | { k: 'plot'; s: Sky; x: Record<number, number>; y: Record<number, number | null>; ok: Record<number, boolean>; open: boolean }     // a drone show: x is given, y is the answer
  | { k: 'race'; v: Record<number, number>; max: number; top: number[] }      // the height is the number of points
  | { k: 'podium'; v: Record<number, number>; top: number[][] }                // three towers; equal points share one tower
/** a piece of the sky in units of the scene: everything flies inside it */
export interface Box { l: number; r: number; b: number; t: number }
export interface Bird extends Guest { x: number; y: number; z: number; vx: number; vy: number; vz: number; tx: number; ty: number; tz: number; s: number; ts: number; g: number; tg: number; say: boolean; sub: string; /** another text on the label */ lab: string; mark: 0 | 1 | 2; wait: number; me: boolean }
const LIME = '#c5f04a', CORAL = '#ff5a47'
const rnd = (i: number) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s) }

/** the graph cut into its branches: only where it has values and stays inside the picture, so a hyperbola never gets a line through its gap */
export function pieces({ f, x: [a, b], y: [c, d] }: Fn): [number, number][] {
  const ok = (x: number) => { const y = f(x); return isFinite(y) && y >= c - 1e-9 && y <= d + 1e-9 }, N = 480, o: [number, number][] = [], at = (i: number) => a + (b - a) * i / N, edge = (p: number, q: number) => { for (let i = 0; i < 30; i++) { const m = (p + q) / 2; if (ok(m)) p = m; else q = m } return p }
  let s: number | null = ok(a) ? a : null; for (let i = 1; i <= N; i++) { const p = at(i - 1), q = at(i), P = ok(p), Q = ok(q); if (P && Q && Math.abs(f(p) - f(q)) > (d - c) * .5) { if (s !== null) o.push([s, p]); s = q } else if (P && !Q) { if (s !== null) o.push([s, edge(p, q)]); s = null } else if (!P && Q) s = edge(q, p) }
  if (s !== null) o.push([s, b]); return o.filter(([p, q]) => q - p > 1e-6)
}
/** points inside the letters of a word, evenly spread, about as many as needed */
function letters(s: string, want: number): { p: [number, number][]; w: number; h: number } {
  const c = document.createElement('canvas'), H = 150; let x = c.getContext('2d')!; const font = `800 ${H}px Unbounded, "Onest Variable", sans-serif`; x.font = font; const W = Math.ceil(x.measureText(s).width) + 12; c.width = W; c.height = H * 1.1; x = c.getContext('2d', { willReadFrequently: true })!; x.font = font; x.textBaseline = 'middle'; x.fillText(s, 6, H * .56); const d = x.getImageData(0, 0, W, c.height).data
  const grid = (g: number) => { const o: [number, number][] = []; let r = 0; for (let j = g / 2; j < c.height; j += g * .866, r++) for (let i = g / 2 + (r % 2 ? g / 2 : 0); i < W; i += g) if (d[((j | 0) * W + (i | 0)) * 4 + 3] > 120) o.push([i, j]); return o }
  let a = 3, b = 60; for (let k = 0; k < 14; k++) { const m = (a + b) / 2; if (grid(m).length > want) a = m; else b = m } return { p: grid(b), w: W, h: c.height }
}

export class Swarm {
  G: Bird[] = []; H: Bird[] = []; form: Form = { k: 'swarm' }; box: Box = { l: -6, r: 6, b: 4, t: 9 }; since = 0; /** how much of the graph is drawn */ line = 0; private lineT = 0; fn: Fn | null = null; private age = 0
  constructor(public spare = 64, private calm = false) { for (let i = 0; i < spare; i++) this.H.push(this.bird({ no: -1 - i, n: '', c: i % 3 ? '#dfe8ff' : LIME }, false, i)) }
  private bird(g: Guest, me: boolean, i: number): Bird { return { ...g, x: (rnd(i + 3) - .5) * 14, y: me ? .4 : 1 + rnd(i) * 3, z: me ? 1.5 : -1.5, vx: 0, vy: me ? 3 : 0, vz: 0, tx: 0, ty: 6, tz: 0, s: 0, ts: me ? 1 : .42, g: 0, tg: 1, say: me, sub: '', lab: '', mark: 0, wait: 0, me } }
  people(L: Guest[]) { const old = new Map(this.G.map(g => [g.no, g])); this.G = L.map(g => { const o = old.get(g.no); return o ? Object.assign(o, g) : this.bird(g, true, g.no) }); this.aim() }
  set(f: Form) { const same = f.k === this.form.k && f.k !== 'text'; this.form = f; if (!same) { this.since = 0; this.line = 0 } this.aim() }
  size(b: Box) { this.box = b; this.aim() }
  /** place of a point of the plane inside the sky */
  at(f: Fn, x: number, y: number): [number, number] { const { l, r, b, t } = this.box; return [l + (r - l) * (x - f.x[0]) / (f.x[1] - f.x[0]), b + (t - b) * (y - f.y[0]) / (f.y[1] - f.y[0])] }
  private curve(f: Fn, n: number) {
    /* points at equal distances along the graph, inside the picture */
    const P: [number, number][] = []; let L = 0; const D: number[] = []; for (let i = 0; i <= 400; i++) { const x = f.x[0] + (f.x[1] - f.x[0]) * i / 400, y = f.f(x); if (!isFinite(y) || y < f.y[0] || y > f.y[1]) continue; const p = this.at(f, x, y), q = P[P.length - 1]; if (q) { const d = Math.hypot(p[0] - q[0], p[1] - q[1]); L += d > 1.2 ? .02 : d } P.push(p); D.push(L) }
    return Array.from({ length: n }, (_, i) => { const s = L * (n > 1 ? i / (n - 1) : .5); let k = 0; while (k < D.length - 1 && D[k] < s) k++; return P[k] ?? [0, 6] as [number, number] })
  }
  /** gives everybody a target */
  aim() {
    const F = this.form, G = this.G, H = this.H, { l, r, b, t } = this.box, W = r - l, T = t - b, cx = (l + r) / 2, put = (q: Bird, x: number, y: number, z = 0) => { q.tx = x; q.ty = y; q.tz = z }
    for (const q of G) { q.say = false; q.sub = ''; q.lab = ''; q.ts = 1; q.tg = 1; q.mark = 0 } for (const q of H) { q.ts = .42; q.tg = .75 } this.lineT = 0; this.fn = null
    const ring = (L: Bird[]) => L.forEach((q, i) => { const a = i / Math.max(1, L.length) * Math.PI * 2; put(q, cx + Math.cos(a) * W * .5, (b + t) / 2 + Math.sin(a) * T * .52, -1.5); q.tg = .4 })
    if (F.k === 'swarm') {
      const n = G.length, cols = Math.max(1, Math.min(n, this.wide, Math.ceil(Math.sqrt(n * W / T * .62)))), rows = Math.max(1, Math.ceil(n / cols)), dx = Math.min(2.6, W / Math.max(1, cols)), dy = Math.min(1.7, T / rows)
      G.forEach((q, i) => { const R = Math.floor(i / cols), c = i % cols, m = Math.min(cols, n - R * cols); put(q, cx + (c - (m - 1) / 2) * dx + (rows > 1 && m === cols ? (R % 2 ? .12 : -.12) * dx : 0), (b + t) / 2 + ((rows - 1) / 2 - R) * dy, (rnd(q.no) - .5) * .9); q.say = true })
      if (F.f) { this.fn = F.f; this.curve(F.f, H.length).forEach((p, i) => { put(H[i], p[0], p[1], -1.6); H[i].tg = n > 8 ? .34 : .6 }) } else ring(H)
    } else if (F.k === 'graph') {
      this.fn = F.f; const all = this.curve(F.f, G.length + H.length), step = all.length / Math.max(1, G.length), used = new Set<number>(); G.forEach((q, i) => { const k = Math.min(all.length - 1, Math.floor((i + .5) * step)); used.add(k); put(q, all[k][0], all[k][1], .1); q.say = G.length <= 9 }); let k = 0; for (const h of H) { while (used.has(k)) k++; const p = all[Math.min(k++, all.length - 1)]; put(h, p[0], p[1], 0) } this.lineT = 1
    } else if (F.k === 'text') {
      const A = letters(F.s, G.length + H.length), k = Math.min(T / A.h * 1.12, W / A.w * .9), all: Bird[] = []; const g = G.slice(), h = H.slice(), every = Math.max(1, Math.floor(A.p.length / Math.max(1, g.length))); A.p.forEach((_, i) => { const q = i % every === 0 && g.length ? g.shift()! : h.shift() ?? g.shift(); if (q) all.push(q) }); A.p.forEach((p, i) => { if (all[i]) { put(all[i], cx + (p[0] - A.w / 2) * k, (b + t) / 2 - (p[1] - A.h / 2) * k, .3); if (!all[i].me) { all[i].ts = .75; all[i].tg = 1.25 } else all[i].tg = 1.5 } }); ring([...g, ...h])
    } else if (F.k === 'plot') {
      const f: Fn = { f: F.s.f, x: [F.s.xs[0] - 1, F.s.xs[F.s.xs.length - 1] + 1], y: F.s.y }; this.fn = f; const here = new Map<string, number>(), stack = (x: number, y: number) => { const k = x + '/' + y, n = here.get(k) ?? 0; here.set(k, n + 1); return n }, fixed = F.open && this.since > 5.2
      for (const q of G) { const x = F.x[q.no], y = F.y[q.no]; if (x === undefined) { put(q, l, b); q.ts = 0; continue } const ans = y !== null && y !== undefined, right = !!F.ok[q.no]
        if (!F.open) { const n = stack(x, 0), p = this.at(f, x, 0); put(q, p[0] + (n % 2 ? -1 : 1) * Math.ceil(n / 2) * .3, p[1] + (ans ? .34 : 0), .2 + n * .05); q.ts = ans ? .92 : .7; q.tg = ans ? 1.25 : .3 }
        else if (!ans) { const p = this.at(f, x, f.y[0]); put(q, p[0], p[1] - .5, -.5); q.ts = .5; q.tg = .15 }
        else { const Y = right || fixed ? F.s.f(x) : Math.max(f.y[0], Math.min(f.y[1], y)), n = stack(x, Y), p = this.at(f, x, Y); put(q, p[0] + (n % 2 ? -1 : 1) * Math.ceil(n / 2) * .2, p[1] + (n > 2 ? .1 : 0), .3 + n * .12); q.mark = right ? 1 : fixed ? 0 : 2; q.ts = right || fixed ? 1 : .86 } }
      const pts = F.open ? this.curve(f, H.length) : []; H.forEach((q, i) => { if (F.open) { put(q, pts[i][0], pts[i][1], -.1); q.ts = .4; q.tg = this.since > 2 ? .95 : .1 } else { const a = i / H.length; put(q, l + W * a, b - .25, -1.2); q.tg = .16 } }); this.lineT = F.open && this.since > 2.1 ? 1 : 0
    } else if (F.k === 'race') {
      const n = G.length, top = new Set(F.top), slot = new Map<number, number>(); if (n > 6) { const five = F.top.map((_, i) => Math.round((i + .5) / F.top.length * n - .5)), rest = G.map((_, i) => i).filter(i => !five.includes(i)), order = [2, 0, 4, 1, 3].filter(i => i < five.length); F.top.forEach((no, i) => slot.set(no, five[order[i]])); for (const q of G) if (!top.has(q.no)) slot.set(q.no, rest.shift()!) }
      G.forEach((q, j) => { const i = slot.get(q.no) ?? j; const v = F.v[q.no] ?? 0; put(q, n > 1 ? l + W * (.04 + .92 * i / (n - 1)) : cx, b + T * (.04 + .84 * v / Math.max(1, F.max)), top.has(q.no) ? .8 : 0); q.say = top.has(q.no); q.ts = top.has(q.no) ? 1.15 : .8; q.tg = top.has(q.no) ? 1.2 : .6 }); H.forEach((q, i) => { put(q, l + W * i / (H.length - 1), b - .1, -.8); q.tg = .3 })
    } else {
      const high = new Set(F.top.flat()); this.peak = F.top.map((_, i) => [cx + [0, -1, 1][i] * Math.min(2.7, W * .27), b + T * [.66, .46, .33][i]]); F.top.forEach((L, i) => { const [px, py] = this.peak[i], M = L.map(no => G.find(q => q.no === no)!).filter(Boolean), m = Math.min(5, M.length), big = M.length > 1 ? 1.25 : 1.7; M.forEach((q, j) => { const row = Math.floor(j / 5); put(q, px + (j % 5 - (Math.min(m, M.length - row * 5) - 1) / 2) * .46, py + row * .42, 1.2); q.ts = big; q.tg = 1.5 }); const q = M[0]; if (q) { q.say = true; q.sub = String(F.v[q.no] ?? 0); q.lab = M.slice(0, 3).map(g => g.n).join(', ') + (M.length > 3 ? ' +' + (M.length - 3) : '') } })
      const R = [...G.filter(q => !high.has(q.no)), ...H]; R.forEach((q, i) => { const a = Math.PI * (1 - (i + .5) / R.length); put(q, cx + Math.cos(a) * W * .5, b + T * (.3 + .72 * Math.sin(a)), -.8 + (i % 3) * .3); q.tg = q.me ? 1 : .7; if (q.me) q.ts = .8 })
    }
    if (this.calm) for (const q of [...G, ...H]) { q.x = q.tx; q.y = q.ty; q.z = q.tz; q.s = q.ts; q.g = q.tg; q.vx = q.vy = q.vz = 0; this.line = this.lineT }
  }
  /** the towers of the winners: where they stand and how high the drones hover over them */
  peak: [number, number][] = []
  /** how many names fit side by side */
  wide = 8
  private was = 0
  step(dt: number) {
    this.since += dt; this.age += dt; const F = this.form, quick = F.k === 'text', k = quick ? 30 : F.k === 'race' ? 5 : 9, d = quick ? 9.6 : F.k === 'race' ? 4.4 : 5.6
    /* a drone show has two acts: the graph appears, then those who missed fly to their places */
    if (F.k === 'plot' && F.open) { const act = this.since > 5.2 ? 2 : this.since > 2.1 ? 1 : 0; if (act !== this.was) { this.was = act; this.aim() } } else this.was = 0
    const n = Math.max(1, Math.ceil(dt / .017)), h = dt / n; for (const L of [this.G, this.H]) for (const q of L) { for (let i = 0; i < n; i++) { q.vx += ((q.tx - q.x) * k - q.vx * d) * h; q.vy += ((q.ty - q.y) * k - q.vy * d) * h; q.vz += ((q.tz - q.z) * k - q.vz * d) * h; q.x += q.vx * h; q.y += q.vy * h; q.z += q.vz * h } const e = Math.min(1, dt * 5); q.s += (q.ts - q.s) * e; q.g += (q.tg - q.g) * e }
    this.line += (this.lineT > this.line ? Math.min(dt / 1.7, this.lineT - this.line) : (this.lineT - this.line) * Math.min(1, dt * 6))
  }
  /** a little hop when an answer has come */
  hop(no: number) { const q = this.G.find(g => g.no === no); if (q && !this.calm) { q.vy += 3.4; q.g = 2.4 } }
  col(q: Bird) { return q.mark === 1 ? LIME : q.mark === 2 ? CORAL : q.c }
}
