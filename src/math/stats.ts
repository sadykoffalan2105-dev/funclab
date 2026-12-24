/** Statistics for the pedagogical experiment. Checked against published tables in scripts/stats.test.mjs. */
export const sum = (v: number[]) => v.reduce((a, b) => a + b, 0)
export const mean = (v: number[]) => v.length ? sum(v) / v.length : NaN
/** sample variance and standard deviation, n - 1 */
export const variance = (v: number[]) => { if (v.length < 2) return NaN; const m = mean(v); return sum(v.map(x => (x - m) ** 2)) / (v.length - 1) }
export const sd = (v: number[]) => Math.sqrt(variance(v))
export const median = (v: number[]) => { if (!v.length) return NaN; const s = [...v].sort((a, b) => a - b), k = s.length >> 1; return s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2 }

/* ---------- special functions ---------- */
export function lnGamma(z: number): number {
  const c = [676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7]
  if (z < .5) return Math.log(Math.PI / Math.sin(Math.PI * z)) - lnGamma(1 - z)
  let x = .99999999999980993; z -= 1; for (let i = 0; i < 8; i++) x += c[i] / (z + i + 1); const t = z + 7.5
  return .5 * Math.log(2 * Math.PI) + (z + .5) * Math.log(t) - t + Math.log(x)
}
/** upper regularized incomplete gamma Q(a, x) */
export function gammaQ(a: number, x: number): number {
  if (x <= 0) return 1
  if (x < a + 1) { let s = 1 / a, d = s, n = a; for (let i = 0; i < 1000; i++) { n++; d *= x / n; s += d; if (Math.abs(d) < Math.abs(s) * 1e-15) break } return 1 - s * Math.exp(-x + a * Math.log(x) - lnGamma(a)) }
  let b = x + 1 - a, c = 1 / 1e-300, d = 1 / b, h = d
  for (let i = 1; i < 1000; i++) { const an = -i * (i - a); b += 2; d = an * d + b; if (Math.abs(d) < 1e-300) d = 1e-300; c = b + an / c; if (Math.abs(c) < 1e-300) c = 1e-300; d = 1 / d; const e = d * c; h *= e; if (Math.abs(e - 1) < 1e-15) break }
  return Math.exp(-x + a * Math.log(x) - lnGamma(a)) * h
}
/** regularized incomplete beta I_x(a, b) */
export function betaI(a: number, b: number, x: number): number {
  if (x <= 0) return 0; if (x >= 1) return 1
  const f = Math.exp(lnGamma(a + b) - lnGamma(a) - lnGamma(b) + a * Math.log(x) + b * Math.log(1 - x))
  const cf = (a: number, b: number, x: number) => {
    const g = (v: number) => Math.abs(v) < 1e-300 ? 1e-300 : v; let c = 1, d = 1 / g(1 - (a + b) * x / (a + 1)), h = d
    for (let m = 1; m < 1000; m++) { const m2 = 2 * m; let q = m * (b - m) * x / ((a + m2 - 1) * (a + m2)); d = 1 / g(1 + q * d); c = g(1 + q / c); h *= d * c; q = -(a + m) * (a + b + m) * x / ((a + m2) * (a + m2 + 1)); d = 1 / g(1 + q * d); c = g(1 + q / c); const e = d * c; h *= e; if (Math.abs(e - 1) < 1e-15) break }
    return h
  }
  return x < (a + 1) / (a + b + 2) ? f * cf(a, b, x) / a : 1 - f * cf(b, a, 1 - x) / b
}
/** two-sided p of Student's distribution */
export const tP = (t: number, df: number) => isFinite(t) ? betaI(df / 2, .5, df / (df + t * t)) : 0
/** two-sided critical value */
export function tCrit(p: number, df: number) { let a = 0, b = 1e4; for (let i = 0; i < 200; i++) { const m = (a + b) / 2; if (tP(m, df) > p) a = m; else b = m } return (a + b) / 2 }
export const chiP = (x: number, df: number) => gammaQ(df / 2, x / 2)
export function chiCrit(p: number, df: number) { let a = 0, b = 1e4; for (let i = 0; i < 200; i++) { const m = (a + b) / 2; if (chiP(m, df) > p) a = m; else b = m } return (a + b) / 2 }
export const normP = (z: number) => gammaQ(.5, z * z / 2)      // two-sided

/* ---------- tests ---------- */
export interface TRes { t: number; df: number; p: number; crit: number; diff: number; lo: number; hi: number; d: number }
/** Student's t for two independent groups, pooled variance; with a 95% interval for the difference and Cohen's d */
export function tTest(a: number[], b: number[]): TRes | null {
  if (a.length < 2 || b.length < 2) return null; const n = a.length, m = b.length, df = n + m - 2, s2 = ((n - 1) * variance(a) + (m - 1) * variance(b)) / df, se = Math.sqrt(s2 * (1 / n + 1 / m)), diff = mean(a) - mean(b)
  if (!(se > 0)) return null; const t = diff / se, crit = tCrit(.05, df); return { t, df, p: tP(t, df), crit, diff, lo: diff - crit * se, hi: diff + crit * se, d: diff / Math.sqrt(s2) }
}
/** the same without the assumption of equal variances (Welch) */
export function welch(a: number[], b: number[]) { if (a.length < 2 || b.length < 2) return null; const u = variance(a) / a.length, v = variance(b) / b.length; if (!(u + v > 0)) return null; const t = (mean(a) - mean(b)) / Math.sqrt(u + v), df = (u + v) ** 2 / (u * u / (a.length - 1) + v * v / (b.length - 1)); return { t, df, p: tP(t, df) } }
/** t for the same pupils before and after */
export function paired(pre: number[], post: number[]): TRes | null {
  const d = post.map((x, i) => x - pre[i]); if (d.length < 2) return null; const s = sd(d), n = d.length; if (!(s > 0)) return null
  const diff = mean(d), se = s / Math.sqrt(n), t = diff / se, df = n - 1, crit = tCrit(.05, df); return { t, df, p: tP(t, df), crit, diff, lo: diff - crit * se, hi: diff + crit * se, d: diff / s }
}
export interface ChiRes { x: number; df: number; p: number; crit: number; low: boolean; exp: number[][] }
/** Pearson's chi-square for a table of counts; low: some expected count is below 5 */
export function chi2(o: number[][]): ChiRes | null {
  const cols = o[0].map((_, j) => j).filter(j => o.some(r => r[j] > 0)), T = o.map(r => cols.map(j => r[j])).filter(r => sum(r) > 0); if (T.length < 2 || cols.length < 2) return null
  const R = T.map(sum), C = cols.map((_, j) => sum(T.map(r => r[j]))), n = sum(R), exp = T.map((r, i) => r.map((_, j) => R[i] * C[j] / n)), x = sum(T.flatMap((r, i) => r.map((v, j) => (v - exp[i][j]) ** 2 / exp[i][j]))), df = (T.length - 1) * (cols.length - 1)
  return { x, df, p: chiP(x, df), crit: chiCrit(.05, df), low: exp.some(r => r.some(e => e < 5)), exp }
}
/** Fisher's exact test for a 2 x 2 table, two-sided: used when counts are small */
export function fisher(a: number, b: number, c: number, d: number) {
  const n = a + b + c + d, lf = (k: number) => lnGamma(k + 1), pr = (x: number) => Math.exp(lf(a + b) + lf(c + d) + lf(a + c) + lf(b + d) - lf(n) - lf(x) - lf(a + b - x) - lf(a + c - x) - lf(d - a + x)), p0 = pr(a); let p = 0
  for (let x = Math.max(0, a - d); x <= Math.min(a + b, a + c); x++) { const q = pr(x); if (q <= p0 * (1 + 1e-9)) p += q } return Math.min(1, p)
}
/** Holm's correction for several tests made at once */
export function holm(p: number[]) { const o = p.map((v, i) => [v, i] as const).sort((a, b) => a[0] - b[0]), r = p.slice(); let m = 0; o.forEach(([v, i], k) => { m = Math.max(m, Math.min(1, v * (p.length - k))); r[i] = m }); return r }
/** Mann-Whitney U, normal approximation with ties and continuity correction */
export function mannWhitney(a: number[], b: number[]) {
  const n = a.length, m = b.length; if (!n || !m) return null; const all = [...a.map(v => [v, 0]), ...b.map(v => [v, 1])].sort((x, y) => x[0] - y[0]); let r = 0, ties = 0
  for (let i = 0; i < all.length;) { let j = i; while (j < all.length && all[j][0] === all[i][0]) j++; const k = j - i, rank = (i + 1 + j) / 2; ties += k ** 3 - k; for (let q = i; q < j; q++) if (all[q][1] === 0) r += rank; i = j }
  const U = r - n * (n + 1) / 2, N = n + m, s = Math.sqrt(n * m / 12 * (N + 1 - ties / (N * (N - 1)))); if (!(s > 0)) return null; const z = (Math.abs(U - n * m / 2) - .5) / s; return { U: Math.min(U, n * m - U), z: Math.max(0, z), p: z <= 0 ? 1 : normP(z) }
}
/** Cronbach's alpha: rows are pupils, columns are tasks. For 0/1 answers it equals KR-20. */
export function alpha(x: number[][]) { const k = x[0]?.length ?? 0; if (k < 2 || x.length < 3) return null; const vt = variance(x.map(sum)); if (!(vt > 0)) return null; return k / (k - 1) * (1 - sum(x[0].map((_, j) => variance(x.map(r => r[j])))) / vt) }
export const corr = (a: number[], b: number[]) => { const x = mean(a), y = mean(b), s = sum(a.map((v, i) => (v - x) * (b[i] - y))), d = Math.sqrt(sum(a.map(v => (v - x) ** 2)) * sum(b.map(v => (v - y) ** 2))); return d > 0 ? s / d : null }
/** a task against the sum of the others */
export const itemRest = (x: number[][], j: number) => corr(x.map(r => r[j]), x.map(r => sum(r) - r[j]))
