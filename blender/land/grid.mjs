/** Grids over a frame of the map: distances, polygons, soft edges, reading between the cells */
export const grid = (f, d) => ({ ...f, d, w: Math.round((f.x1 - f.x0) / d) + 1, h: Math.round((f.y1 - f.y0) / d) + 1 })
/** the least distance to a set of lines, exact up to `far` */
export function dist(g, lines, far) {
  const D = new Float32Array(g.w * g.h).fill(far)
  for (const L of lines) for (let s = 1; s < L.length; s++) {
    const [ax, ay] = L[s - 1], [bx, by] = L[s], vx = bx - ax, vy = by - ay, l = vx * vx + vy * vy || 1e-9, i0 = Math.max(0, Math.ceil((Math.min(ax, bx) - far - g.x0) / g.d)), i1 = Math.min(g.w - 1, Math.floor((Math.max(ax, bx) + far - g.x0) / g.d)), j0 = Math.max(0, Math.ceil((Math.min(ay, by) - far - g.y0) / g.d)), j1 = Math.min(g.h - 1, Math.floor((Math.max(ay, by) + far - g.y0) / g.d))
    for (let j = j0; j <= j1; j++) { const y = g.y0 + j * g.d; for (let i = i0; i <= i1; i++) { const x = g.x0 + i * g.d; let t = ((x - ax) * vx + (y - ay) * vy) / l; t = t < 0 ? 0 : t > 1 ? 1 : t; const q = Math.hypot(x - ax - t * vx, y - ay - t * vy), k = j * g.w + i; if (q < D[k]) D[k] = q } }
  }
  return D
}
export function inside(g, L) {      // 1 in the polygon
  const M = new Uint8Array(g.w * g.h)
  for (let j = 0; j < g.h; j++) { const y = g.y0 + j * g.d, X = []; for (let i = 0; i < L.length; i++) { const [ax, ay] = L[i], [bx, by] = L[(i + 1) % L.length]; if (ay > y !== by > y) X.push(ax + (y - ay) * (bx - ax) / (by - ay)) } X.sort((a, b) => a - b); for (let k = 0; k + 1 < X.length; k += 2) for (let i = Math.max(0, Math.ceil((X[k] - g.x0) / g.d)); i <= Math.min(g.w - 1, Math.floor((X[k + 1] - g.x0) / g.d)); i++) M[j * g.w + i] = 1 }
  return M
}
export function blur(a, w, h, r) {
  const o = new Float32Array(a.length), t = new Float32Array(a.length), n = 2 * r + 1
  for (let p = 0; p < 2; p++) { const s = p ? o : a; for (let j = 0; j < h; j++) { let q = 0; for (let i = -r; i <= r; i++) q += s[j * w + Math.min(w - 1, Math.max(0, i))]; for (let i = 0; i < w; i++) { t[j * w + i] = q / n; q += s[j * w + Math.min(w - 1, i + r + 1)] - s[j * w + Math.max(0, i - r)] } } for (let i = 0; i < w; i++) { let q = 0; for (let j = -r; j <= r; j++) q += t[Math.min(h - 1, Math.max(0, j)) * w + i]; for (let j = 0; j < h; j++) { o[j * w + i] = q / n; q += t[Math.min(h - 1, j + r + 1) * w + i] - t[Math.max(0, j - r) * w + i] } } }
  return o
}
/** bicubic (Catmull-Rom) reading of a grid at a place on the map */
export function read(a, g, x, y) {
  const u = Math.min(g.w - 1.001, Math.max(0, (x - g.x0) / g.d)), v = Math.min(g.h - 1.001, Math.max(0, (y - g.y0) / g.d)), i = u | 0, j = v | 0, p = u - i, q = v - j, c = (a0, a1, a2, a3, t) => a1 + .5 * t * (a2 - a0 + t * (2 * a0 - 5 * a1 + 4 * a2 - a3 + t * (3 * (a1 - a2) + a3 - a0))), X = k => Math.min(g.w - 1, Math.max(0, i + k)), Y = k => Math.min(g.h - 1, Math.max(0, j + k)) * g.w
  const R = k => { const y0 = Y(k); return c(a[y0 + X(-1)], a[y0 + X(0)], a[y0 + X(1)], a[y0 + X(2)], p) }; return c(R(-1), R(0), R(1), R(2), q)
}
