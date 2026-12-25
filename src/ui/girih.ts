/** Girih by the method of Hankin: from the middle of every side of a tiling two lines go inwards at the same angle, and where the lines of two neighbours meet, a star grows.
 *  The angle may depend on the place. Then the pattern itself is the picture of a function: the bigger the value, the sharper the stars. */
export type Pt = [number, number]
export type Seg = [number, number, number, number]
export type Tiling = 'oct' | 'hex' | 'sq'
export interface Box { x0: number; y0: number; x1: number; y1: number }

/** polygons of the tiling that touch the box, their corners go counter-clockwise; c is the step of the pattern */
export function tiling(kind: Tiling, c: number, b: Box): Pt[][] {
  const out: Pt[][] = [], cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, add = (P: Pt[]) => { if (P.some(([x, y]) => x > b.x0 - 1e-6 && x < b.x1 + 1e-6 && y > b.y0 - 1e-6 && y < b.y1 + 1e-6)) out.push(P) }
  const nx = Math.ceil((b.x1 - b.x0) / c / 1.4) + 2, ny = Math.ceil((b.y1 - b.y0) / c / 1.4) + 2
  if (kind === 'oct') {                      /* octagons and small squares between them */
    const h = c / 2, e = c * (Math.SQRT2 - 1) / 2, q = h - e
    for (let i = -nx; i <= nx; i++) for (let j = -ny; j <= ny; j++) { const x = cx + i * c, y = cy + j * c; add([[x + h, y - e], [x + h, y + e], [x + e, y + h], [x - e, y + h], [x - h, y + e], [x - h, y - e], [x - e, y - h], [x + e, y - h]]); add([[x + h + q, y + h], [x + h, y + h + q], [x + h - q, y + h], [x + h, y + h - q]]) }
  } else if (kind === 'hex') {
    const r = c / Math.sqrt(3)
    for (let j = -ny - 1; j <= ny + 1; j++) for (let i = -nx; i <= nx; i++) { const x = cx + (i + (j & 1 ? .5 : 0)) * c, y = cy + j * r * 1.5; add(Array.from({ length: 6 }, (_, k) => { const a = Math.PI / 6 + k * Math.PI / 3; return [x + r * Math.cos(a), y + r * Math.sin(a)] as Pt })) }
  } else {
    const h = c / 2; for (let i = -nx; i <= nx; i++) for (let j = -ny; j <= ny; j++) { const x = cx + i * c, y = cy + j * c; add([[x - h, y - h], [x + h, y - h], [x + h, y + h], [x - h, y + h]]) }
  }
  return out
}

/** lines of the pattern; `angle` is measured in degrees from the side of a polygon */
export function girih(kind: Tiling, c: number, b: Box, angle: number | ((x: number, y: number) => number)): Seg[] {
  const f = typeof angle === 'number' ? () => angle : angle, out: Seg[] = []
  for (const P of tiling(kind, c, b)) {
    const n = P.length, M = P.map(([x, y], i) => { const [u, v] = P[(i + 1) % n], l = Math.hypot(u - x, v - y), m: Pt = [(x + u) / 2, (y + v) / 2], a = f(...m) * Math.PI / 180; return { m, ex: (u - x) / l, ey: (v - y) / l, c: Math.cos(a), s: Math.sin(a) } })
    M.forEach((p, i) => {
      const q = M[(i + 1) % n], dx = p.ex * p.c - p.ey * p.s, dy = p.ey * p.c + p.ex * p.s, gx = -q.ex * q.c - q.ey * q.s, gy = -q.ey * q.c + q.ex * q.s, wx = q.m[0] - p.m[0], wy = q.m[1] - p.m[1], D = dx * gy - dy * gx
      if (Math.abs(D) < 1e-6) return; const t = (wx * gy - wy * gx) / D; if (t <= 0) return; const X = p.m[0] + dx * t, Y = p.m[1] + dy * t; out.push([...p.m, X, Y], [X, Y, ...q.m])
    })
  }
  return out
}

/** the pieces of the lines that lie inside of a figure */
export function trim(S: Seg[], inside: (x: number, y: number) => boolean): Seg[] {
  const out: Seg[] = []
  for (const s of S) {
    const [a, b, c, d] = s, at = (t: number): Pt => [a + (c - a) * t, b + (d - b) * t], p = inside(a, b), q = inside(c, d); if (p && q) { out.push(s); continue } if (!p && !q) continue
    let lo = 0, hi = 1; for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2; if (inside(...at(m)) === p) lo = m; else hi = m } const [x, y] = at(lo); out.push(p ? [a, b, x, y] : [x, y, c, d])
  }
  return out
}
export const inBox = (b: Box) => (x: number, y: number) => x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1
export const svg = (S: Seg[], k = 1) => S.map(s => { const [a, b, c, d] = s.map(v => +(v * k).toFixed(1)); return `M${a} ${b}L${c} ${d}` }).join('')
