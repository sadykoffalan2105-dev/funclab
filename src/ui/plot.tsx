import type { ComponentChildren, JSX } from 'preact'
import { useEffect, useMemo, useRef, useState } from 'preact/hooks'
import { nf, type Iv } from '../math/fn'
import { t, type T } from '../i18n'

export const COL = { main: '#1f49b6', anor: '#cb2840', turq: '#00949c', saf: '#c57d00', ghost: '#9aa7c7', ink: '#10205c' }
export interface Curve { f: (x: number) => number; c?: string; w?: number; dash?: string; from?: number; to?: number; op?: number; label?: ComponentChildren; at?: number; dy?: number; dx?: number }
export interface Pt { x: number; y: number; c?: string; hollow?: boolean; label?: string; dx?: number; dy?: number; r?: number; drag?: (x: number, y: number) => void; name?: string }
export interface Seg { a: [number, number]; b: [number, number]; c?: string; w?: number; dash?: string; op?: number }
export interface ParC { x: (t: number) => number; y: (t: number) => number; a: number; b: number; c?: string; w?: number; fill?: string }
export interface Poly { p: [number, number][]; c?: string; w?: number; fill?: string; close?: boolean; dash?: string; op?: number }
export interface Mark { ax: 'x' | 'y'; iv: Iv[]; c?: string; bare?: boolean }
export interface Scale { X: (x: number) => number; Y: (y: number) => number; ix: (px: number) => number; iy: (py: number) => number; W: number; H: number }
export interface PlotProps {
  x: [number, number]; y: [number, number]; ratio?: number; curves?: Curve[]; pts?: Pt[]; segs?: Seg[]; marks?: Mark[]; pc?: ParC[]; poly?: Poly[]
  lx?: string | T; ly?: string | T; step?: [number, number]; hover?: boolean; tap?: (x: number, y: number) => void
  children?: (s: Scale) => ComponentChildren; mini?: boolean; label?: string; maxH?: number; frame?: boolean; numX?: (v: number) => string; numY?: (v: number) => string
}

export function useWidth<E extends HTMLElement>(init = 520) {
  const ref = useRef<E>(null); const [w, set] = useState(init)
  useEffect(() => {
    const el = ref.current; if (!el) return
    const ro = new ResizeObserver(() => { const v = el.clientWidth; if (v > 0) set(v) }); ro.observe(el); if (el.clientWidth) set(el.clientWidth)
    return () => ro.disconnect()
  }, [])
  return [ref, w] as const
}
const nice = (span: number, px: number, min: number) => { const raw = span / (px / min); const p = 10 ** Math.floor(Math.log10(raw)); const m = raw / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p }

/** path of a graph: steep places and ends of the domain are sampled more densely, a jump through infinity lifts the pen */
export function pathOf(f: (x: number) => number, a: number, b: number, s: Scale, yr: [number, number]) {
  const n = Math.max(24, Math.round((s.X(b) - s.X(a)) / 2.4)), span = yr[1] - yr[0], lo = yr[0] - span, hi = yr[1] + span, cl = (y: number) => Math.max(lo, Math.min(hi, y)); let d = '', pen = false, py = NaN
  const put = (x: number, y: number) => {
    if (!isFinite(y)) { pen = false; return }
    const c = cl(y); if (pen && (c >= hi && py <= lo || c <= lo && py >= hi)) pen = false
    d += `${pen ? 'L' : 'M'}${s.X(x).toFixed(1)} ${s.Y(c).toFixed(1)}`; pen = true; py = c
  }
  const rec = (x0: number, y0: number, x1: number, y1: number, k: number) => {
    const A = isFinite(y0), B = isFinite(y1); if (k > 0 && (A !== B || A && B && Math.abs(s.Y(cl(y0)) - s.Y(cl(y1))) > 7)) { const m = (x0 + x1) / 2, ym = f(m); rec(x0, y0, m, ym, k - 1); rec(m, ym, x1, y1, k - 1) } else put(x1, y1)
  }
  let x0 = a, y0 = f(a); put(x0, y0)
  for (let i = 1; i <= n; i++) { const x = a + (b - a) * i / n, y = f(x); rec(x0, y0, x, y, 9); x0 = x; y0 = y }
  return d
}
let uid = 0

export function Plot(p: PlotProps) {
  const [ref, cw] = useWidth<HTMLDivElement>(p.mini ? 180 : 520); const id = useMemo(() => 'pl' + ++uid, [])
  const m = p.mini, W = Math.max(80, cw)
  let H = p.ratio ? W * p.ratio : W * (p.y[1] - p.y[0]) / (p.x[1] - p.x[0]); if (p.maxH) H = Math.min(H, p.maxH)
  // plots of the first quarter get a margin for the numbers, the axes stand on the smallest values
  const pl_ = p.x[0] >= 0 ? (m ? 26 : 40) : 0, pb = p.y[0] >= 0 ? (m ? 18 : 26) : 0
  const x0 = p.x[0] - pl_ / (W - pl_) * (p.x[1] - p.x[0]), y0 = p.y[0] - pb / (H - pb) * (p.y[1] - p.y[0]), xs = p.x[1] - x0, ys = p.y[1] - y0
  const s: Scale = { W, H, X: x => (x - x0) / xs * W, Y: y => H - (y - y0) / ys * H, ix: q => x0 + q / W * xs, iy: q => y0 + (H - q) / H * ys }
  const sx = p.step?.[0] ?? nice(xs, W, m ? 26 : 34), sy = p.step?.[1] ?? nice(ys, H, m ? 26 : 30)
  const gx: number[] = [], gy: number[] = []
  for (let v = Math.ceil(p.x[0] / sx - 1e-9) * sx; v <= p.x[1] + 1e-9; v += sx) gx.push(+v.toFixed(6))
  for (let v = Math.ceil(p.y[0] / sy - 1e-9) * sy; v <= p.y[1] + 1e-9; v += sy) gy.push(+v.toFixed(6))
  const ax = s.X(Math.max(p.x[0], Math.min(p.x[1], 0))), ay = s.Y(Math.max(p.y[0], Math.min(p.y[1], 0)))
  const svg = useRef<SVGSVGElement>(null); const drag = useRef<number>(-1); const [hv, setHv] = useState<number | null>(null)
  const loc = (e: PointerEvent) => { const r = svg.current!.getBoundingClientRect(); return [s.ix((e.clientX - r.left) / r.width * W), s.iy((e.clientY - r.top) / r.height * H)] as const }
  const onMove = (e: PointerEvent) => {
    const [x, y] = loc(e); const q = drag.current >= 0 ? p.pts?.[drag.current] : null
    if (q?.drag) { e.preventDefault(); q.drag(Math.max(p.x[0], Math.min(p.x[1], x)), Math.max(p.y[0], Math.min(p.y[1], y))) } else if (p.hover) setHv(x)
  }
  /** the place for a label where it covers the fewest lines */
  const spot = (q: Pt): [number, number] => {
    const X = s.X(q.x), Y = s.Y(q.y), w = q.label!.length * 8.4, r = (q.r ?? 5.5) + 6; let best: [number, number] = [r, -9], bd = 1e9
    for (const [dx, dy] of [[r, -9], [-r, -9], [r, 21], [-r, 21], [r + 3, 5], [-r - 3, 5]] as [number, number][]) {
      const x0 = dx < 0 ? X + dx - w : X + dx, x1 = x0 + w, y1 = Y + dy + 4, y0 = y1 - 18; let c = 0; if (x0 < 3 || x1 > W - 3 || y0 < 3 || y1 > H - 3) c += 20
      for (const k of p.curves ?? []) for (let i = 0; i <= 8; i++) { const x = s.ix(x0 + (x1 - x0) * i / 8); if (x < (k.from ?? -1e9) || x > (k.to ?? 1e9)) continue; const y = s.Y(k.f(x)); if (y > y0 - 2 && y < y1 + 2) c += 2 }
      for (const g of p.segs ?? []) for (let i = 0; i <= 10; i++) { const x = s.X(g.a[0] + (g.b[0] - g.a[0]) * i / 10), y = s.Y(g.a[1] + (g.b[1] - g.a[1]) * i / 10); if (x > x0 - 2 && x < x1 + 2 && y > y0 && y < y1) c += 1 }
      for (const o of p.pts ?? []) if (o !== q && s.X(o.x) > x0 - 7 && s.X(o.x) < x1 + 7 && s.Y(o.y) > y0 - 7 && s.Y(o.y) < y1 + 7) c += 3
      if (ax > x0 && ax < x1) c += 1.5; if (ay > y0 && ay < y1 + 16) c += 1.2; if (c < bd - .01) { bd = c; best = [dx, dy] }
    }
    return best
  }
  const main = p.curves?.[0]; const hy = hv !== null && main ? main.f(hv) : NaN
  const numX = p.numX ?? nf, numY = p.numY ?? nf
  const nearTop = ay < 22, nearBottom = ay > H - 16, wl = (v?: string | T) => v !== undefined && (t(v).length > 1 || /[а-яё]/i.test(t(v))), wy = wl(p.ly)
  /* numbers on the axes never cover each other: those near zero are placed first */
  const cw1 = m ? 6.6 : 7.8
  // when there is no room for every number, only multiples of 2, 5, 10 … steps are written
  const every = (st: number, px: number, need: number) => st * ([1, 2, 5, 10, 20, 50].find(k => k * px >= need) ?? 100), on = (v: number, st: number) => Math.abs(v / st - Math.round(v / st)) < 1e-6
  const ex = every(sx, sx / xs * W, Math.max(1, ...gx.map(v => numX(v).length)) * cw1 + 4), ey = every(sy, sy / ys * H, m ? 13 : 16)
  const show = { x: new Set<number>(), y: new Set<number>() }, box: [number, number, number, number][] = [], place = (k: 'x' | 'y', v: number) => {
    const l = (k === 'x' ? numX : numY)(v); if (!l || (Math.abs(v) < 1e-9 && (k === 'y' || p.x[0] < 0))) return; const w = l.length * cw1, h = m ? 11 : 13, X = s.X(v), Y = s.Y(v), by = nearBottom ? ay - 6 : ay + 14
    const b: [number, number, number, number] = k === 'x' ? [X - w / 2, by - h + 1, X + w / 2, by + 1] : ax < 26 ? [ax + 6, Y + 4 - h, ax + 6 + w, Y + 5] : [ax - 6 - w, Y + 4 - h, ax - 6, Y + 5]
    if (box.some(o => b[0] < o[2] + 2 && b[2] > o[0] - 2 && b[1] < o[3] + 1 && b[3] > o[1] - 1)) return; box.push(b); show[k].add(v)
  }
  const tags = (p.pts ?? []).map(q => q.label ? q.dx !== undefined || q.dy !== undefined ? [q.dx ?? 10, q.dy ?? -9] as [number, number] : spot(q) : null)
  p.pts?.forEach((q, i) => { const g = tags[i]; if (!g) return; const X = s.X(q.x) + g[0], Y = s.Y(q.y) + g[1], w = q.label!.length * 9; box.push(g[0] < 0 ? [X - w, Y - 13, X, Y + 3] : [X, Y - 13, X + w, Y + 3]) })
  for (const [k, v] of [...gx.filter(v => on(v, ex)).map(v => ['x', v] as const), ...gy.filter(v => on(v, ey)).map(v => ['y', v] as const)].sort((a, b) => Math.abs(a[1] / sx) - Math.abs(b[1] / sx) || b[1] - a[1])) place(k, v)
  return <div ref={ref} class={'plot' + (m ? ' mini' : '') + (p.frame === false ? ' bare' : '')}>
    <svg ref={svg} width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={p.label} style={p.tap || p.pts?.some(q => q.drag) ? 'touch-action:none' : undefined}
      onPointerMove={onMove as unknown as JSX.PointerEventHandler<SVGSVGElement>} onPointerUp={() => { drag.current = -1 }} onPointerLeave={() => { setHv(null) }}
      onClick={p.tap ? e => { const [x, y] = loc(e as unknown as PointerEvent); p.tap!(x, y) } : undefined}>
      <defs><clipPath id={id}><rect width={W} height={H} /></clipPath></defs>
      <g class="grid">{gx.map(v => <line key={'x' + v} x1={s.X(v)} x2={s.X(v)} y1={0} y2={pb ? ay : H} />)}{gy.map(v => <line key={'y' + v} x1={pl_ ? ax : 0} x2={W} y1={s.Y(v)} y2={s.Y(v)} />)}</g>
      <g clip-path={`url(#${id})`}>
        {p.marks?.map((k, i) => k.iv.map((v, j) => {
          const lo = Math.max(v.a, k.ax === 'x' ? p.x[0] : p.y[0]), hi = Math.min(v.b, k.ax === 'x' ? p.x[1] : p.y[1]); const c = k.c ?? COL.turq
          return k.ax === 'x' ? <g key={i + '-' + j}><rect opacity={k.bare ? 0 : .09} x={s.X(lo)} width={Math.max(0, s.X(hi) - s.X(lo))} y={0} height={pb ? ay : H} fill={c} /><line x1={s.X(lo)} x2={s.X(hi)} y1={ay} y2={ay} stroke={c} stroke-width="7" stroke-linecap="butt" opacity=".9" /></g>
            : <g key={i + '-' + j}><rect opacity={k.bare ? 0 : .09} y={s.Y(hi)} height={Math.max(0, s.Y(lo) - s.Y(hi))} x={pl_ ? ax : 0} width={W} fill={c} /><line y1={s.Y(lo)} y2={s.Y(hi)} x1={ax} x2={ax} stroke={c} stroke-width="7" opacity=".9" /></g>
        }))}
      </g>
      <g class="axes">
        <line x1={pl_ ? ax : 0} x2={W - 3} y1={ay} y2={ay} /><path d={`M${W - 1} ${ay}l-9 -4.2v8.4z`} />
        <line x1={ax} x2={ax} y1={3} y2={pb ? ay : H} /><path d={`M${ax} 1l-4.2 9h8.4z`} />
      </g>
      <g class="nums">
        {gx.map(v => (show.x.has(v) && s.X(v) > 8 && s.X(v) < W - (wl(p.lx) && pb ? 14 + t(p.lx!).length * 8.6 : 16)) ? <text key={v} x={s.X(v)} y={nearBottom ? ay - 6 : ay + 14} text-anchor="middle">{numX(v)}</text> : null)}
        {gy.map(v => (show.y.has(v) && s.Y(v) > (wy && !m ? 26 : 12) && s.Y(v) < H - 6) ? <text key={v} x={ax < 26 ? ax + 6 : ax - 6} y={s.Y(v) + 4} text-anchor={ax < 26 ? 'start' : 'end'}>{numY(v)}</text> : null)}
        {!m && p.x[0] < 0 && p.y[0] <= 0 && ax > 12 && !nearBottom ? <text x={ax - 5} y={ay + 14} text-anchor="end">0</text> : null}
      </g>
      <g clip-path={`url(#${id})`} fill="none" stroke-linecap="round" stroke-linejoin="round">
        {p.segs?.map((q, i) => <line key={'s' + i} x1={s.X(q.a[0])} y1={s.Y(q.a[1])} x2={s.X(q.b[0])} y2={s.Y(q.b[1])} stroke={q.c ?? COL.ghost} stroke-width={q.w ?? 1.5} stroke-dasharray={q.dash} opacity={q.op} />)}
        {p.pc?.map((c, i) => <path key={'r' + i} d={Array.from({ length: 121 }, (_, j) => { const q = c.a + (c.b - c.a) * j / 120; return `${j ? 'L' : 'M'}${s.X(c.x(q)).toFixed(1)} ${s.Y(c.y(q)).toFixed(1)}` }).join('')} stroke={c.c ?? COL.main} stroke-width={c.w ?? (m ? 2.4 : 3)} fill={c.fill ?? 'none'} />)}
        {p.poly?.map((c, i) => <path key={'l' + i} d={c.p.map((q, j) => `${j ? 'L' : 'M'}${s.X(q[0]).toFixed(1)} ${s.Y(q[1]).toFixed(1)}`).join('') + (c.close ? 'Z' : '')} stroke={c.c ?? COL.main} stroke-width={c.w ?? (m ? 2.4 : 3)} fill={c.fill ?? 'none'} stroke-dasharray={c.dash} opacity={c.op} />)}
        {p.curves?.map((c, i) => <path key={'c' + i} d={pathOf(c.f, Math.max(p.x[0], c.from ?? -1e9), Math.min(p.x[1], c.to ?? 1e9), s, p.y)} stroke={c.c ?? COL.main} stroke-width={c.w ?? (m ? 2.4 : 3)} stroke-dasharray={c.dash} opacity={c.op} />)}
      </g>
      <g class="nums">
        <text class={'nm' + (wl(p.lx) ? ' w' : '')} x={W - 6} y={pb && wl(p.lx) ? ay + 15 : nearTop ? ay + 17 : ay - 9} text-anchor="end">{t(p.lx ?? 'x')}</text><text class={'nm' + (wy ? ' w' : '')} x={ax > W - 90 && p.ly ? ax - 9 : ax + 9} y={14} text-anchor={ax > W - 90 && p.ly ? 'end' : 'start'}>{t(p.ly ?? 'y')}</text>
      </g>
      {p.children?.(s)}
      {hv !== null && isFinite(hy) && drag.current < 0 && hy >= p.y[0] && hy <= p.y[1] ? <g class="hov"><line x1={s.X(hv)} x2={s.X(hv)} y1={ay} y2={s.Y(hy)} /><line x1={ax} x2={s.X(hv)} y1={s.Y(hy)} y2={s.Y(hy)} /><circle cx={s.X(hv)} cy={s.Y(hy)} r="5" fill={main!.c ?? COL.main} />
        <g transform={`translate(${Math.min(W - 104, Math.max(4, s.X(hv) + 10))} ${Math.max(6, s.Y(hy) - 34)})`}><rect width="100" height="25" rx="7" /><text x="50" y="17" text-anchor="middle">({nf(hv, 1)}; {nf(hy, 1)})</text></g></g> : null}
      {p.pts?.map((q, i) => { const X = s.X(q.x), Y = s.Y(q.y), c = q.c ?? COL.anor; if (X < -8 || X > W + 8 || Y < -8 || Y > H + 8) return null
        return <g key={'p' + i} class={q.drag ? 'dragpt' : ''} onPointerDown={q.drag ? e => { drag.current = i; (e.currentTarget as Element).setPointerCapture(e.pointerId); e.stopPropagation() } : undefined}>
          {q.drag ? <circle cx={X} cy={Y} r="20" fill={c} opacity=".14" /> : null}<circle cx={X} cy={Y} r={(q.r ?? (m ? 3.6 : 5.5)) + 2} fill="#fff" /><circle cx={X} cy={Y} r={q.r ?? (m ? 3.6 : 5.5)} fill={q.hollow ? '#fff' : c} stroke={c} stroke-width={q.hollow ? 2.4 : 0} />
          {q.label ? (([dx, dy]) => <text class="ptl" x={X + dx} y={Y + dy} text-anchor={dx < 0 ? 'end' : 'start'}>{q.label}</text>)(tags[i]!) : null}</g> })}
    </svg>
  </div>
}
