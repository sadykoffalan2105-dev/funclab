import { useEffect, useRef, useState } from 'preact/hooks'
import { T_, t, tt, type T } from '../i18n'
import { basic, FAM, nf, type FamId, type Par } from '../math/fn'
import { href } from '../router'
import { Fx } from '../ui/formula'
import { Icon } from '../ui/kit'

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const SET: { id: FamId; n: T; p: Par }[] = [
  { id: 'quadv', n: T_('Parabola', 'Парабола'), p: { a: .5, m: -1, n: -2 } }, { id: 'lin', n: T_('To‘g‘ri chiziq', 'Прямая'), p: { k: 1, b: 1 } }, { id: 'abs', n: T_('Modul', 'Модуль'), p: { a: 1, m: 1, n: -2 } },
  { id: 'sqrt', n: T_('Ildiz', 'Корень'), p: { a: 1.5, m: -3, n: -2 } }, { id: 'inv', n: T_('Giperbola', 'Гипербола'), p: { k: 4 } }, { id: 'cube', n: T_('Kubik parabola', 'Кубическая парабола'), p: { a: .5, m: 0, n: 0 } }
]
/** what a coefficient does, in one line */
const DOES: Record<string, T> = { a: T_('cho‘zadi va ag‘daradi', 'растягивает и переворачивает'), m: T_('o‘ngga va chapga suradi', 'двигает вправо и влево'), n: T_('ko‘taradi va tushiradi', 'поднимает и опускает'), b: T_('ko‘taradi va tushiradi', 'поднимает и опускает'), k: T_('qiyalikni o‘zgartiradi', 'меняет наклон'), h: T_('tarmoqlarni markazdan uzoqlashtiradi', 'отодвигает ветви от центра') }
/** until the visitor takes the point, the graph shows by itself what every coefficient does */
const SHOW: Par[] = [{ m: 2 }, { a: 1 }, { n: 1 }, { a: -.5 }, { m: -1 }, { n: -2 }, { a: .5 }]
const XS = [-3, -2, -1, 0, 1, 2, 3], lim = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v)), half = (v: number) => Math.round(v * 2) / 2
interface Grip { x: number; y: number; k: string[]; to: (x: number, y: number) => Par }
/** the points that can be pulled: the first one carries the graph, the second one bends it */
function grips(id: FamId, p: Par, d: Par): Grip[] {
  if (id === 'lin') return [{ x: 0, y: d.b, k: ['b'], to: (_, y) => ({ ...p, b: lim(half(y), -5, 5) }) }, { x: 2, y: 2 * d.k + d.b, k: ['k'], to: (_, y) => ({ ...p, k: lim(half((y - p.b) / 2), -3, 3) }) }]
  if (id === 'inv') return [{ x: 2, y: d.k / 2, k: ['k'], to: (_, y) => ({ k: lim(Math.round(2 * y), -8, 8) || p.k }) }]
  return [{ x: d.m, y: d.n, k: ['m', 'n'], to: (x, y) => ({ ...p, m: lim(Math.round(x), -4, 4), n: lim(Math.round(y), -4, 4) }) }, { x: d.m + 1, y: d.n + d.a, k: ['a'], to: (_, y) => ({ ...p, a: lim(half(y - p.n), id === 'cube' ? -2 : -3, id === 'cube' ? 2 : 3) || p.a }) }]
}

/** The first screen of the laboratory: one glowing graph over the whole width. Pull the point: the graph, the formula and the table answer together. */
export function LabHero() {
  const box = useRef<HTMLDivElement>(null), svg = useRef<SVGSVGElement>(null), [[w, h], size] = useState([1200, 620]), [i, setI] = useState(0), fam = SET[i].id, F = FAM[fam]
  const [p, setP] = useState<Par>(SET[0].p), [d, setD] = useState<Par>(SET[0].p), [at, setAt] = useState(1), [hot, setHot] = useState<string[]>([]), [mine, take] = useState(false), now = useRef(d), fast = useRef(false)
  useEffect(() => { const e = box.current!, o = new ResizeObserver(() => size([e.clientWidth, e.clientHeight])); o.observe(e); return () => o.disconnect() }, [])
  // the curve glides after the numbers
  useEffect(() => {
    if (calm()) { now.current = p; setD(p); return }
    let r = 0, t0 = performance.now(); const step = (s: number) => { const k = 1 - Math.exp(-Math.min(60, s - t0) / (fast.current ? 55 : 240)); t0 = s; let far = 0, q: Par = {}; for (const c in p) { const a = now.current[c] ?? p[c]; q[c] = a + (p[c] - a) * k; far = Math.max(far, Math.abs(p[c] - q[c])) } if (far < .004) q = p; now.current = q; setD(q); if (q !== p) r = requestAnimationFrame(step) }
    r = requestAnimationFrame(step); return () => cancelAnimationFrame(r)
  }, [p])
  useEffect(() => {
    if (mine || calm()) return; let k = 0, seen = true; const o = new IntersectionObserver(([e]) => { seen = e.isIntersecting }); o.observe(box.current!)
    const go = setInterval(() => { if (!seen || document.hidden) return; const s = SHOW[k++ % SHOW.length]; setHot(Object.keys(s)); setP(q => ({ ...q, ...s })) }, 2300); return () => { clearInterval(go); o.disconnect() }
  }, [mine])
  const pick = (k: number) => { take(true); fast.current = false; setI(k); setHot([]); now.current = { ...basic[SET[k].id] }; setP({ ...SET[k].p }) }

  // the plane: on a wide screen the origin stands on the right, the text on the left
  const wide = w > 900, u = wide ? lim(h / 11.4, 40, 60) : lim(w / 9.4, 30, 48), ox = wide ? w * .7 : w * .5, oy = h * (wide ? .53 : .5), X = (x: number) => ox + x * u, Y = (y: number) => oy - y * u, f = (x: number) => F.f(x, d)
  const line = (g: (x: number) => number) => { let s = '', pen = false, last = 0; for (let q = -8; q <= w + 8; q += 4) { const y = g((q - ox) / u), yy = Y(y); if (!isFinite(y) || Math.abs(yy - oy) > h * 1.6 || (pen && Math.abs(yy - last) > h)) { pen = false; continue } s += (pen ? 'L' : 'M') + q.toFixed(1) + ' ' + yy.toFixed(1); pen = true; last = yy } return s }
  const path = line(f), G = grips(fam, p, d), nx = Math.ceil(ox / u), px = Math.ceil((w - ox) / u), ny = Math.ceil(oy / u), y1 = f(at)
  const hold = (g: Grip) => (e: PointerEvent) => {
    e.preventDefault(); take(true); fast.current = true; const el = e.currentTarget as SVGGElement; el.setPointerCapture(e.pointerId); let last = p
    const move = (v: PointerEvent) => { const b = svg.current!.getBoundingClientRect(), n = g.to((v.clientX - b.left - ox) / u, (oy - (v.clientY - b.top)) / u), ch = Object.keys(n).filter(c => n[c] !== last[c]); if (ch.length) { last = { ...last, ...Object.fromEntries(ch.map(c => [c, n[c]])) }; setHot(ch); setP(last) } }
    const up = () => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); fast.current = false }
    el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); setHot(g.k)
  }
  const keys = (g: Grip) => (e: KeyboardEvent) => { const s = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] } as Record<string, number[]>)[e.key]; if (!s) return; e.preventDefault(); take(true); const st = g.k[0] === 'a' || g.k[0] === 'k' ? .5 : 1; setP(g.to(Math.round(g.x) + s[0], g.y + s[1] * (fam === 'lin' && g.k[0] === 'k' ? 1 : fam === 'inv' ? .5 : st))); setHot(g.k) }
  return <header class="lh"><div class="lh-g" ref={box}>
    <svg ref={svg} viewBox={`0 0 ${w} ${h}`} width={w} height={h} role="group" aria-label={tt('Jonli grafik', 'Живой график') + ' ' + t(F.name)} onPointerMove={e => { const b = svg.current!.getBoundingClientRect(), x = Math.round((e.clientX - b.left - ox) / u); if (Math.abs(x) <= 3 && x !== at) setAt(x) }}>
      <g class="lh-n">{Array.from({ length: nx + px + 1 }, (_, k) => k - nx).map(x => x ? <path key={x} d={`M${X(x)} 0V${h}`} /> : null)}{Array.from({ length: 2 * ny + 1 }, (_, k) => k - ny).map(y => y ? <path key={'y' + y} d={`M0 ${Y(y)}H${w}`} /> : null)}</g>
      <g class="lh-x"><path d={`M0 ${oy}H${w}M${ox} 0V${h}`} />{XS.map(x => x ? <text key={x} x={X(x)} y={oy + 20}>{nf(x)}</text> : null)}{[-3, -2, -1, 1, 2, 3].map(y => <text key={'y' + y} x={ox - 14} y={Y(y) + 5}>{nf(y)}</text>)}</g>
      <path class="lh-0" d={line(x => F.f(x, basic[fam]))} />
      <g key={fam} class="lh-c"><path class="g3" d={path} /><path class="g2" d={path} /><path class="g1" d={path} pathLength={1} /></g>
      {isFinite(y1) ? <path class="lh-d" d={`M${X(at)} ${oy}V${Y(y1)}H${ox}`} /> : null}{XS.map(x => { const y = f(x); return isFinite(y) ? <circle key={x} class={'lh-p' + (x === at ? ' on' : '')} cx={X(x)} cy={Y(y)} r={x === at ? 7 : 4} /> : null })}
      {G.map((g, k) => <g key={k} class={'lh-h h' + k} transform={`translate(${X(g.x).toFixed(1)} ${Y(g.y).toFixed(1)})`} tabIndex={0} role="slider" aria-valuetext={g.k.map(c => `${c} = ${nf(p[c])}`).join(', ')} aria-valuenow={p[g.k[0]]} aria-label={k ? tt('Shaklini o‘zgartiruvchi nuqta', 'Точка, меняющая форму') : tt('Grafikni suruvchi nuqta', 'Точка, которая двигает график')} onPointerDown={hold(g)} onKeyDown={keys(g)}><circle r="26" class="hit" />{!mine && !k ? <circle r="13" class="ping" /> : null}<circle r={k ? 9 : 13} class="dot" /></g>)}
    </svg></div>
    <div class="wrap lh-t"><h1>{tt('Dinamik vizualizator', 'Динамический визуализатор')}</h1><p class="lead">{tt('Sariq nuqtani torting: grafik, formula va jadval birga o‘zgaradi.', 'Потяните жёлтую точку: график, формула и таблица меняются вместе.')}</p>
      <div class="chips" role="group" aria-label={tt('Funksiya turi', 'Вид функции')}>{SET.map((s, k) => <button type="button" key={s.id} class={'chip' + (k === i ? ' on' : '')} aria-pressed={k === i} onClick={() => pick(k)}>{t(s.n)}</button>)}</div>
      <div class="lh-b"><p class="lh-f"><Fx f={F.tex(p)} /></p><ul class="lh-k">{F.params.map(q => <li key={q.k} class={'p-' + q.k + (hot.includes(q.k) ? ' on' : '')}><Fx f={`\\t{${q.k}}{${q.k}}`} /><span>{t(DOES[fam === 'inv' ? 'h' : q.k])}</span></li>)}</ul>
        <table class="lh-v"><tbody><tr><th scope="row"><Fx f="x" /></th>{XS.map(x => <td key={x} class={x === at ? 'on' : ''} onPointerEnter={() => setAt(x)}>{nf(x)}</td>)}</tr><tr><th scope="row"><Fx f="y" /></th>{XS.map(x => { const y = F.f(x, p); return <td key={x} class={x === at ? 'on' : ''} onPointerEnter={() => setAt(x)}>{isFinite(y) ? nf(y, 1) : '—'}</td> })}</tr></tbody></table></div>
      <a class="btn saf" href={href('lab/konstruktor?f=' + fam + F.params.map(q => `&${q.k}=${p[q.k]}`).join(''))}>{tt('Konstruktorda davom etish', 'Продолжить в конструкторе')}<Icon n="right" /></a></div></header>
}
