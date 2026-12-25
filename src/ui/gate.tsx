import { useEffect, useMemo, useRef } from 'preact/hooks'
import type { City } from '../data/cities'
import { bow, crown, half, HOW, LOOK, pattern, PLANE, quarters, rise, SPRING, trace } from '../data/gates'
import { CRIT, type CityId, type Crit } from '../data/items'
import { R, t, tt } from '../i18n'
import { use3 } from '../lab/common'
import type { GateApi } from '../three/gate'
import { CritIcon, SIGN } from './crit'
import type { Seg } from './girih'

export type Mark = boolean | null
/* the drawing: 51.25 points are one metre, the axis Oy of the doors is x = 200, the ground is y = 333 */
const CR: Crit[] = ['c', 'g', 'm', 'a'], M = 51.25, K = 20.5, X = (x: number) => +(200 + K * x).toFixed(1), Y = (y: number) => +(248 - K * y).toFixed(1), mx = (x: number) => +(200 + M * x).toFixed(1), my = (y: number) => +(333 - M * y).toFixed(1)
const lines = (S: Seg[], dx = 0) => S.map(([a, b, c, d]) => `M${mx(a + dx)} ${my(b)}L${mx(c + dx)} ${my(d)}`).join('')
/** the right half of an arch from its top down to the spring */
const bend = (i: number, d: number) => { const a = half(i) + d, r = rise(i) + d * 1.18; return Array.from({ length: 15 }, (_, k) => { const q = Math.sin(k / 14 * Math.PI / 2); return [a * q, SPRING + bow(q, r)] }) }
const arch = (i: number, s: number) => 'M' + bend(i, .05).map(([x, y]) => `${mx(s * x)} ${my(y)}`).join('L') + 'V333', whole = (i: number) => { const P = bend(i, 0), pt = (s: number) => ([x, y]: number[]) => `${mx(s * x)} ${my(y)}`; return `M${mx(-half(i))} 333L${[...[...P].reverse().map(pt(-1)), ...P.map(pt(1))].join('L')}V333Z` }
const STAR = Array.from({ length: 16 }, (_, i) => { const a = i * Math.PI / 8, r = i % 2 ? 17.300 : 22.500; return `${(r * Math.cos(a)).toFixed(1)} ${(r * Math.sin(a)).toFixed(1)}` }).join('L')

/** The flat gate: the same doors, graph, lamps and arches of light. It is seen while the model loads and on devices without WebGL. */
function Flat({ id, next, marks, open }: { id: CityId; next?: CityId; marks: Mark[]; open: boolean }) {
  const P = PLANE[id], [ca, cb] = LOOK[id], n = marks.filter(Boolean).length
  const D = useMemo(() => { const G = pattern(id); return { side: [lines(G.side, -2.575), lines(G.side, 2.575)], top: lines(G.top), field: lines(G.field), bars: crown(id), hole: whole(0), step: [4, 3, 2, 1].map(whole), arc: [0, 1, 2, 3].map(i => [arch(i, -1), arch(i, 1)]), Q: quarters(id).map(([a, b]) => ({ a, b, s: a + b < 0 ? 0 : 1, d: 'M' + trace(P.f, a, b, 48).map(([x, y]) => `${X(x)} ${Y(y)}`).join('L') })) } }, [id]), on = (x: number) => D.Q.some((q, i) => marks[i] && x >= q.a - 1e-6 && x <= q.b + 1e-6)
  return <svg class={'gf' + (open ? ' open' : '')} viewBox="0 -64 400 394" style={`--ca:${ca};--cb:${cb}`} aria-hidden="true"><defs>
    <linearGradient id="gf-t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color={ca} /><stop offset="1" stop-color={cb} /></linearGradient><radialGradient id="gf-l"><stop offset="0" stop-color="#ffd98a" stop-opacity=".9" /><stop offset="1" stop-color="#ffb84a" stop-opacity="0" /></radialGradient><clipPath id="gf-h"><path d={D.hole} /></clipPath></defs>
    <path class="gf-c" d="M0 172h14V330H0zM19 128h26V330H19zM355 146h22V330h-22zM383 116h17V330h-17z" /><path class="gf-w" d="M24 138h4v5h-4zM36 138h4v5h-4zM30 154h4v5h-4zM24 170h4v5h-4zM36 186h4v5h-4zM30 202h4v5h-4zM24 226h4v5h-4zM360 156h4v5h-4zM368 172h4v5h-4zM360 188h4v5h-4zM368 212h4v5h-4zM360 236h4v5h-4zM388 128h4v5h-4zM388 160h4v5h-4zM4 184h4v5H4zM4 216h4v5H4z" />
    <path class="gf-m" d="M10.500 90h8V330h-8zM381.500 90h8V330h-8z" /><circle cx="385.500" cy="74" r="14" fill="none" stroke="#bfe9ff" stroke-width="1.500" /><ellipse cx="385.500" cy="74" rx="6" ry="14" fill="none" stroke="#bfe9ff" stroke-width="1.500" /><circle cx="385.500" cy="74" r="5" fill={ca} /><path d="M1 90c2-10 26-10 28 0z" fill="#8b6236" />
    {D.bars.map((b, i) => { const h = 7 + 44 * b.h; return <rect key={i} x={mx(b.x * .685) - 1.900} y={-13 - h} width="3.800" height={h} class={'gf-b' + (marks[b.q] ? ' on' : '')} /> })}
    <path class="gf-m" d="M47-14H353V-6H47zM53.500-6H346.500V333H53.500z" /><path d="M57-4.500H343" stroke={ca} stroke-width="1.600" /><path d="M79.500 1H320.500V52H79.500z" fill="#0c1846" /><path d={D.field} class="gf-g" /><path d="M59.500 58.500h17v242h-17zM323.500 58.500h17v242h-17z" fill="#14246b" /><g fill="url(#gf-t)" class="gf-s" style={`--n:${open ? 1 : n / 4}`}><rect x="59.500" y="58.500" width="17" height="242" /><rect x="323.500" y="58.500" width="17" height="242" /></g><path d={D.side.join('')} class="gf-i" />
    {marks.map((m, i) => <g key={i} class={'lp' + (m ? ' on' : '')} transform={`translate(${mx([-1.725, -.575, .575, 1.725][i])} 27)`}><circle class="lp-h" r="38" fill="url(#gf-l)" /><path class="lp-g" d={`M${STAR}Z`} /><path d={SIGN[CR[i]]} transform="translate(-12 -12)" class="lp-i" /></g>)}
    {D.step.map((d, i) => <path key={i} d={d} class="gf-p" style={`--k:${i}`} />)}
    <g clip-path="url(#gf-h)"><rect x="110" y="96" width="180" height="240" fill="#ffe6c0" /><image href={next ? `./img/city_${next}.webp` : './img/iks_joy.webp'} x="114" y="160" width="172" height="174" preserveAspectRatio="xMidYMid slice" class="gf-n" /><path d="M110 96h180v58H110z" fill="url(#gf-t)" opacity=".75" /><path d={D.top} class="gf-i" />
      {[0, 1].map(s => { const x = s ? 200 : 116; return <g key={s} class={s ? 'lf lf-r' : 'lf lf-l'}><rect x={x} y="165" width="84" height="168" fill="#0a1545" /><path d={[1, 2, 3].map(i => `M${X(s ? i : -i)} 166V331`).join('') + [-3, -2, -1, 1, 2, 3].map(j => `M${x} ${Y(j)}h84`).join('')} stroke="#2b49c4" stroke-width="1" /><path d={`M${x} 248h84M${s ? 200.8 : 199.2} 168v164`} stroke="#d3f1ff" stroke-width="2" /><path d={s ? 'M282 248l-9-4.500v9zM200 167l4.500 9h-4.500z' : 'M200 167v9h-4.500z'} fill="#d3f1ff" />
        {D.Q.map((q, i) => q.s === s ? <path key={i} d={q.d} class={'gq' + (marks[i] ? ' on' : '')} /> : null)}{P.pts.map(([u, v], i) => (u < 0 ? 0 : 1) === s ? <circle key={i} cx={X(u)} cy={Y(v)} r="3.600" class={'gn' + (on(u) ? ' on' : '')} /> : null)}</g> })}<path class="gf-m" d="M110 153h180v12H110z" /></g>
    {D.arc.map((d, i) => <g key={i} class={'gr' + (marks[i] ? ' on' : '')} style={`--i:${i}`}>{d.map((q, j) => <path key={j} d={q} pathLength="1" class="gr-0" />)}{d.map((q, j) => <path key={'l' + j} d={q} pathLength="1" class="gr-1" />)}</g>)}</svg>
}

/** the four criteria under the gate: the same signs as on its lamps */
function Lamps({ marks, now }: { marks: Mark[]; now: number }) {
  return <ol class="gt-l">{CR.map((k, i) => <li key={k} class={marks[i] ? 'ok' : marks[i] === false ? 'no' : i === now ? 'now' : ''}><CritIcon k={k} />{t(CRIT[k].s)}<span class="vh">{marks[i] ? tt(': chiroq yonib turibdi', ': лампа горит') : marks[i] === false ? tt(': chiroq yonmadi', ': лампа не зажглась') : ''}</span></li>)}</ol>
}

export function GateView({ c, nx, marks, open, run }: { c: City; nx?: City; marks: Mark[]; open: boolean; run: boolean }) {
  const last = useRef({ marks, open }); last.current = { marks, open }; const [box, api, on] = use3<GateApi>(async b => (await import('../three/gate')).mountGate(b, c.id, nx?.id, last.current.marks, last.current.open)), P = PLANE[c.id], n = marks.filter(Boolean).length
  useEffect(() => { if (on) api.current?.show(marks, open) }, [marks.join(), open, on])
  return <figure class="gt"><div class={'gt-v sc3' + (on ? ' on' : '') + (open ? ' day' : '')} role="img" aria-label={(open ? tt('Darvoza ochiq', 'Ворота открыты') : tt('Darvoza yopiq', 'Ворота закрыты')) + tt(`. Yongan chiroqlar: ${n} / 4`, `. Горит ламп: ${n} из 4`)}><Flat id={c.id} next={nx?.id} marks={marks} open={open} /><div class="sc3-c" ref={box} /></div>
    <Lamps marks={marks} now={run ? marks.indexOf(null) : -1} />{run ? null : <figcaption><R x={P.how ?? HOW} /> <R x={P.say} /></figcaption>}</figure>
}
