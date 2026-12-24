import { useEffect, useMemo, useRef, useState } from 'preact/hooks'
import { lang, t, tt } from '../i18n'
import { BOX, POS } from '../data/layout'
import { byId, C, GROUPS, KIND, LINKS, linkKey, type Group } from '../data/thesaurus'
import { linkState, type St } from '../state'
import { Icon } from './kit'

type P = [number, number]
interface Node { id: string; x: number; y: number; w: number; h: number; ls: string[]; big: boolean }
const F = 15; let ctx: CanvasRenderingContext2D | null = null
const width = (s: string, big: boolean) => { ctx ??= document.createElement('canvas').getContext('2d'); if (!ctx) return s.length * 8.4; ctx.font = `650 ${big ? 21 : F}px "Onest Variable", sans-serif`; return ctx.measureText(s).width }
/** long names are broken into two lines of about the same length */
const wrap = (s: string) => { if (s.length <= 15) return [s]; const w = s.split(' '); let best: string[] = [s], m = s.length; for (let i = 1; i < w.length; i++) { const a = w.slice(0, i).join(' '), b = w.slice(i).join(' '), q = Math.max(a.length, b.length); if (q < m) { m = q; best = [a, b] } } return best }
export const shortName = (id: string) => t(byId[id].n).split(' (')[0].split(':')[0]
const inside = (x: number, y: number, n: Node, g: number) => Math.abs(x - n.x) < n.w / 2 + g && Math.abs(y - n.y) < n.h / 2 + g
/** a link is a straight line; it bends only when it would run under somebody else's name */
function bend(a: Node, b: Node, all: Node[]): P {
  const L = Math.hypot(b.x - a.x, b.y - a.y), nx = -(b.y - a.y) / L, ny = (b.x - a.x) / L; let best: P = [(a.x + b.x) / 2, (a.y + b.y) / 2], bd = 1e9
  for (const k of [0, .1, -.1, .2, -.2, .32, -.32, .46, -.46]) { const q: P = [(a.x + b.x) / 2 + nx * L * k, (a.y + b.y) / 2 + ny * L * k]; let c = Math.abs(k) * .2; for (let i = 1; i < 26; i++) { const u = i / 26, v = 1 - u, x = v * v * a.x + 2 * u * v * q[0] + u * u * b.x, y = v * v * a.y + 2 * u * v * q[1] + u * u * b.y; for (const n of all) if (n !== a && n !== b && inside(x, y, n, 5)) c += 1 } if (c < bd) { bd = c; best = q } }
  return best
}

export interface MapP { sel: string | null; pick: (id: string | null) => void; mine?: boolean; st: St; path?: string[] | null; grade?: number; group?: Group | null; panel?: boolean }
/** Map of the thesaurus. The normative view shows how concepts must be linked, the personal one how they are linked in the learner's head. */
export function TMap({ sel, pick, mine, st, path, grade, group, panel }: MapP) {
  const l = lang(), [fonts, ready] = useState(0), box = useRef<HTMLDivElement>(null), svg = useRef<SVGSVGElement>(null), [hov, setHov] = useState<string | null>(null), vb = useRef([0, 0, BOX[0], BOX[1]]), raf = useRef(0), [zoomed, setZoomed] = useState(false)
  useEffect(() => { document.fonts?.ready.then(() => ready(1)) }, [])
  const nodes = useMemo(() => C.map((c): Node => { const big = c.id === 'funksiya', ls = big ? [shortName(c.id)] : wrap(shortName(c.id)), [x, y] = POS[c.id]; return { id: c.id, x, y, ls, big, w: Math.max(...ls.map(s => width(s, big))) + (big ? 40 : 25), h: big ? 52 : ls.length * 18 + 17 } }), [l, fonts])
  const N = useMemo(() => Object.fromEntries(nodes.map(n => [n.id, n])) as Record<string, Node>, [nodes]), links = useMemo(() => LINKS.map(k => { const a = N[k.a], b = N[k.b], q = bend(a, b, nodes); return { k, q, key: linkKey(k), d: `M${a.x} ${a.y}Q${q[0].toFixed(1)} ${q[1].toFixed(1)} ${b.x} ${b.y}` } }), [nodes])
  const act = hov ?? sel, near = useMemo(() => { if (path) return new Set(path); if (!act) return null; const s = new Set([act]); LINKS.forEach(k => { if (k.a === act) s.add(k.b); if (k.b === act) s.add(k.a) }); return s }, [act, path])
  const onPath = (a: string, b: string) => { if (!path) return false; const i = path.indexOf(a), j = path.indexOf(b); return i >= 0 && j >= 0 && Math.abs(i - j) === 1 }
  const small = () => (box.current?.clientWidth ?? 1200) < 860
  const fly = (to: number[]) => {
    cancelAnimationFrame(raf.current); const from = vb.current.slice(), t0 = performance.now(), D = matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 620
    const step = (n: number) => { const u = Math.min(1, (n - t0) / D), e = 1 - (1 - u) ** 3; vb.current = from.map((v, i) => v + (to[i] - v) * e); svg.current?.setAttribute('viewBox', vb.current.map(v => v.toFixed(2)).join(' ')); if (u < 1) raf.current = requestAnimationFrame(step) }; raf.current = requestAnimationFrame(step)
  }
  const whole = () => { setZoomed(false); fly([0, 0, BOX[0], BOX[1]]) }
  // the camera flies to the chosen concept and its neighbours; the card covers the right side
  useEffect(() => {
    const b = box.current; if (!b) return; const ids = path?.length ? path : sel ? [sel, ...LINKS.filter(k => k.a === sel || k.b === sel).map(k => k.a === sel ? k.b : k.a)] : null
    if (small()) { if (sel || path?.length || !b.scrollLeft) { const n = N[sel ?? path?.[Math.floor(path.length / 2)] ?? 'funksiya'], s = svg.current!.clientWidth / BOX[0]; b.scrollTo({ left: n.x * s - b.clientWidth / 2, top: n.y * s - (sel ? innerHeight * .5 - 68 : b.clientHeight) / 2, behavior: sel || path ? 'smooth' : 'auto' }) } return }
    if (!ids) { whole(); return }
    const W = b.clientWidth, H = b.clientHeight, free = panel ? W - 470 : W, xs = ids.flatMap(i => [N[i].x - N[i].w / 2, N[i].x + N[i].w / 2]), ys = ids.flatMap(i => [N[i].y - N[i].h / 2, N[i].y + N[i].h / 2]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys)
    const s = Math.max(W / BOX[0] * .62, Math.min((free - 60) / (x1 - x0), (H - 60) / (y1 - y0), W / BOX[0] * 1.5)); setZoomed(true); fly([(x0 + x1) / 2 - free / 2 / s, (y0 + y1) / 2 - H / 2 / s, W / s, H / s])
  }, [sel, path?.join(), l, fonts])
  useEffect(() => () => cancelAnimationFrame(raf.current), [])
  const zoom = (k: number) => { const [x, y, w, h] = vb.current, w1 = Math.max(420, Math.min(BOX[0], w * k)), r = w1 / w; setZoomed(w1 < BOX[0] - 1); if (w1 >= BOX[0] - 1) { whole(); return } fly([x + (w - w1) / 2, y + (h - h * r) / 2, w1, h * r]) }
  const drag = useRef<{ x: number; y: number; v: number[]; mv: boolean } | null>(null)
  const down = (e: PointerEvent) => { if (small() || !zoomed) return; drag.current = { x: e.clientX, y: e.clientY, v: vb.current.slice(), mv: false } }
  const move = (e: PointerEvent) => { const d = drag.current; if (!d) return; const dx = e.clientX - d.x, dy = e.clientY - d.y; if (!d.mv && Math.hypot(dx, dy) < 5) return; if (!d.mv) { d.mv = true; cancelAnimationFrame(raf.current); svg.current?.setPointerCapture(e.pointerId) } const s = d.v[2] / box.current!.clientWidth; vb.current = [d.v[0] - dx * s, d.v[1] - dy * s, d.v[2], d.v[3]]; svg.current?.setAttribute('viewBox', vb.current.join(' ')) }
  const up = () => { const d = drag.current; drag.current = null; if (d?.mv) setTimeout(() => { moved.current = false }, 0); moved.current = !!d?.mv }, moved = useRef(false)
  const dim = (id: string) => near ? !near.has(id) : (!!grade && byId[id].gr !== grade) || (!!group && byId[id].g !== group), live = (id: string) => links.some(k => (k.k.a === id || k.k.b === id) && linkState(k.key, st) !== 'none'), few = act ? LINKS.filter(k => k.a === act || k.b === act).length <= 9 : false
  /** the kind of a link is written on it only where the words fit between the two names */
  const tags = () => { const put: [number, number, number][] = []; return links.filter(k => path ? onPath(k.k.a, k.k.b) : k.k.a === act || k.k.b === act).map((k, i) => {
    const a = N[k.k.a], b = N[k.k.b], s = t(KIND[k.k.k].n), w = width(s, false) / 2, at = (u: number): P => { const v = 1 - u; return [v * v * a.x + 2 * u * v * k.q[0] + u * u * b.x, v * v * a.y + 2 * u * v * k.q[1] + u * u * b.y] }, free: number[] = []
    for (let j = 0; j <= 40; j++) { const [x, y] = at(j / 40); if (!inside(x, y, a, 3) && !inside(x, y, b, 3)) free.push(j) } if (!free.length) return null
    const [x, y] = at((free[0] + free[free.length - 1]) / 80); if (nodes.some(n => near?.has(n.id) && Math.abs(x - n.x) < n.w / 2 + w - 3 && Math.abs(y - n.y) < n.h / 2 + 8) || put.some(p => Math.abs(p[0] - x) < p[2] + w + 6 && Math.abs(p[1] - y) < 19)) return null
    put.push([x, y, w]); return <text key={i} x={x} y={y + 4}>{s}</text> }) }
  return <div class="tm"><div class={'tm-b' + (mine ? ' mine' : '')} ref={box}><svg ref={svg} viewBox={`0 0 ${BOX[0]} ${BOX[1]}`} class={zoomed ? 'grab' : ''} role="group" aria-label={tt('Tushunchalar xaritasi', 'Карта понятий')} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onClick={e => { if (!moved.current && !(e.target as Element).closest('.tn-g')) pick(null) }}>
      <g class="tl">{links.map((k, i) => { const on = path ? onPath(k.k.a, k.k.b) : act ? k.k.a === act || k.k.b === act : null, s = mine ? linkState(k.key, st) : 'norm'; return <path key={i} d={k.d} class={s + (k.k.k === 'vs' ? ' vs' : '') + (on ? ' on' : on === false || ((grade || group) && dim(k.k.a) && dim(k.k.b)) ? ' off' : '')} /> })}</g>
      {nodes.map(n => { const c = byId[n.id], hollow = mine && !live(n.id); return <g key={n.id} class={'tn-g' + (dim(n.id) ? ' off' : '') + (hollow ? ' hollow' : '') + (sel === n.id ? ' sel' : '')} style={`--c:${GROUPS[c.g].c}`} transform={`translate(${n.x} ${n.y})`} role="button" tabIndex={0} aria-pressed={sel === n.id} aria-label={t(c.n)}
        onClick={() => { if (!moved.current) pick(sel === n.id ? null : n.id) }} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(n.id) } }} onPointerEnter={e => { if (e.pointerType === 'mouse' && !path) setHov(n.id) }} onPointerLeave={() => setHov(null)}><rect x={-n.w / 2} y={-n.h / 2} width={n.w} height={n.h} rx={n.big ? 18 : 12} />{n.ls.map((s, i) => <text key={i} y={(i - (n.ls.length - 1) / 2) * 18 + (n.big ? 7 : 5)} class={n.big ? 'big' : ''}>{s}</text>)}</g> })}
      {(act && few) || path ? <g class="tk">{tags()}</g> : null}</svg></div>
    <div class="tm-z"><button type="button" class="ibtn line" aria-label={tt('Yaqinlashtirish', 'Приблизить')} onClick={() => zoom(.72)}><Icon n="plus" /></button><button type="button" class="ibtn line" aria-label={tt('Uzoqlashtirish', 'Отдалить')} onClick={() => zoom(1 / .72)}><Icon n="minus" /></button>{zoomed ? <button type="button" class="btn line sm" onClick={() => { pick(null); whole() }}>{tt('Butun xarita', 'Вся карта')}</button> : null}</div></div>
}
