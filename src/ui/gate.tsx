import { useEffect, useMemo, useRef } from 'preact/hooks'
import type { City } from '../data/cities'
import { HOW, PLANE, quarters, trace } from '../data/gates'
import { CRIT, type CityId, type Crit } from '../data/items'
import { R, t, tt } from '../i18n'
import { use3 } from '../lab/common'
import type { GateApi } from '../three/gate'

export type Mark = boolean | null
const CR: Crit[] = ['c', 'g', 'm', 'a'], K = 20.5, X = (x: number) => +(200 + K * x).toFixed(1), Y = (y: number) => +(248 - K * y).toFixed(1)
const HOLE = 'M118 330V150C118 96 168 66 200 34C232 66 282 96 282 150V330Z'

/** The flat gate: the same doors, graph and lamps. It is seen while the model loads and on devices without WebGL. */
function Flat({ id, next, marks, open }: { id: CityId; next?: CityId; marks: Mark[]; open: boolean }) {
  const P = PLANE[id], Q = useMemo(() => quarters(id).map(([a, b]) => ({ a, b, s: a + b < 0 ? 0 : 1, d: 'M' + trace(P.f, a, b, 48).map(([x, y]) => `${X(x)} ${Y(y)}`).join('L') })), [id]), on = (x: number) => Q.some((q, i) => marks[i] && x >= q.a - 1e-6 && x <= q.b + 1e-6)
  return <svg class={'gf' + (open ? ' open' : '')} viewBox="0 -64 400 394" aria-hidden="true"><defs>
    <pattern id="po-t" width="26.667" height="26.667" patternUnits="userSpaceOnUse" patternTransform="translate(40 -56)"><rect width="26.667" height="26.667" fill="#1a3a9c" /><path d="M13.300 2.800l3 7.500 7.500 3-7.500 3-3 7.500-3-7.500-7.500-3 7.500-3z" fill="#57dcd9" /><path d="M0 0l4 4M26.667 0l-4 4M0 26.667l4-4M26.667 26.667l-4-4" stroke="#f2ac2a" stroke-width="2.200" /></pattern>
    <pattern id="po-s" width="34" height="34" patternUnits="userSpaceOnUse" patternTransform="translate(200 34)"><rect width="34" height="34" fill="#0c7d85" /><path d="M17 4c3 5 8 8 13 13-5 5-10 8-13 13-3-5-8-8-13-13 5-5 10-8 13-13z" fill="none" stroke="#fff" stroke-width="1.800" /><circle cx="17" cy="17" r="3.600" fill="#f2ac2a" /><circle cx="0" cy="0" r="3" fill="#fff" /><circle cx="34" cy="0" r="3" fill="#fff" /><circle cx="0" cy="34" r="3" fill="#fff" /><circle cx="34" cy="34" r="3" fill="#fff" /></pattern>
    <pattern id="po-g" width="32.800" height="32.800" patternUnits="userSpaceOnUse" patternTransform="translate(200 152)"><path d="M0 0H32.800L16.400 16.400Z" fill="#f2ac2a" /><path d="M32.800 0V32.800L16.400 16.400Z" fill="#12a0a6" /><path d="M32.800 32.800H0L16.400 16.400Z" fill="#cb2840" /><path d="M0 32.800V0L16.400 16.400Z" fill="#2f63d8" /><path d="M0 0L32.800 32.800M32.800 0L0 32.800M0 0H32.800M0 0V32.800" stroke="#f3e3be" stroke-width="2.200" /></pattern>
    <radialGradient id="po-l"><stop offset="0" stop-color="#ffd98a" /><stop offset="1" stop-color="#ffb84a" stop-opacity="0" /></radialGradient><clipPath id="po-h"><path d={HOLE} /></clipPath></defs>
    <path d="M8 330V84Q8 78 14 78H40V330ZM392 330V84Q392 78 386 78H360V330Z" fill="#cfae77" /><path d="M8 84C8 58 40 58 40 84ZM360 84C360 58 392 58 392 84Z" fill="#12a0a6" />
    <path d="M40 330V-56H360V330H282V150C282 96 232 66 200 34C168 66 118 96 118 150V330Z" fill="#e6cd9d" /><path d="M66.667 32H333.333V150H282C282 96 232 66 200 34C168 66 118 96 118 150H66.667Z" fill="url(#po-s)" /><path d="M78 164h28v72H78zM294 164h28v72h-28zM78 250h28v72H78zM294 250h28v72h-28z" fill="none" stroke="#1a3a9c" stroke-width="3" /><path d="M92 178l10 22-10 22-10-22zM308 178l10 22-10 22-10-22zM92 264l10 22-10 22-10-22zM308 264l10 22-10 22-10-22z" fill="#12a0a6" />
    <rect x="66.667" y="-30" width="266.667" height="62" fill="#f7f5ee" />{marks.map((m, i) => { const x = 100 + i * 66.667; return <g key={i} class={'lp' + (m ? ' on' : '')} transform={`translate(${x} 0)`}><path d="M-22 30V2C-22-10-8-16 0-26C8-16 22-10 22 2V30Z" fill="#14307f" stroke="#12a0a6" stroke-width="3" /><circle class="lp-h" cx="0" cy="8" r="30" fill="url(#po-l)" /><path class="lp-g" d="M-7-3H7L9 8 6 18H-6L-9 8Z" /><path d="M-8-3L-3-11H3L8-3ZM-6 18H6L4 23H-4Z" fill="#e2a92c" /></g> })}
    <path d="M40 330V-56H360V330H333.333V-29.333H66.667V330Z" fill="url(#po-t)" /><path d="M66.667 32H333.333" stroke="#12a0a6" stroke-width="4" />
    <g clip-path="url(#po-h)"><rect x="118" y="30" width="164" height="300" fill="#ffe2a4" /><image href={next ? `./img/city_${next}.webp` : './img/iks_joy.webp'} x="120" y="168" width="160" height="160" class="gf-n" /><rect x="118" y="30" width="164" height="122" fill="url(#po-g)" />
      {[0, 1].map(s => { const x = s ? 200 : 118; return <g key={s} class={s ? 'lf lf-r' : 'lf lf-l'}><rect x={x} y="166" width="82" height="164" fill="#4a2c19" />{Array.from({ length: 32 }, (_, i) => <rect key={i} x={x + 1.500 + (i % 4) * K} y={167.500 + (i >> 2) * K} width="17.500" height="17.500" rx="2" fill={(i + (i >> 2)) % 2 ? '#83542f' : '#74492a'} />)}<path d={`M${x} 248h82M${s ? 200.8 : 199.2} 166v164`} stroke="#e2a92c" stroke-width="3" /><path d={s ? 'M282 248l-9-5v10zM200 166l5 10h-5z' : 'M200 166v10h-5z'} fill="#e2a92c" />
        {Q.map((q, i) => q.s === s ? <path key={i} d={q.d} class={'gq' + (marks[i] ? ' on' : '')} /> : null)}{P.pts.map(([u, v], i) => (u < 0 ? 0 : 1) === s ? <circle key={i} cx={X(u)} cy={Y(v)} r="3.600" class={'gn' + (on(u) ? ' on' : '')} /> : null)}</g> })}<path d="M118 152h164v14H118z" fill="#9a6238" /></g>
    <path d={HOLE} fill="none" stroke="#0c7d85" stroke-width="9" /><path d={HOLE} fill="none" stroke="#fff" stroke-width="2" /></svg>
}

/** the four criteria under the gate */
function Lamps({ marks, now }: { marks: Mark[]; now: number }) {
  return <ol class="gt-l">{CR.map((k, i) => <li key={k} class={marks[i] ? 'ok' : marks[i] === false ? 'no' : i === now ? 'now' : ''}><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path class="gl-g" d="M7 9h10l1.500 5-2.500 5H8l-2.500-5z" /><path d="M6.500 9l3-4h5l3 4M8 19h8M12 5V2.500" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round" /></svg>{t(CRIT[k].s)}<span class="vh">{marks[i] ? tt(': chiroq yonib turibdi', ': лампа горит') : marks[i] === false ? tt(': chiroq yonmadi', ': лампа не зажглась') : ''}</span></li>)}</ol>
}

export function GateView({ c, nx, marks, open, run }: { c: City; nx?: City; marks: Mark[]; open: boolean; run: boolean }) {
  const last = useRef({ marks, open }); last.current = { marks, open }; const [box, api, on] = use3<GateApi>(async b => (await import('../three/gate')).mountGate(b, c.id, nx?.id, last.current.marks, last.current.open)), P = PLANE[c.id], n = marks.filter(Boolean).length
  useEffect(() => { if (on) api.current?.show(marks, open) }, [marks.join(), open, on])
  return <figure class="gt"><div class={'gt-v sc3' + (on ? ' on' : '') + (open ? ' day' : '')} role="img" aria-label={(open ? tt('Darvoza ochiq', 'Ворота открыты') : tt('Darvoza yopiq', 'Ворота закрыты')) + tt(`. Yongan chiroqlar: ${n} / 4`, `. Горит ламп: ${n} из 4`)}><Flat id={c.id} next={nx?.id} marks={marks} open={open} /><div class="sc3-c" ref={box} /></div>
    <Lamps marks={marks} now={run ? marks.indexOf(null) : -1} />{run ? null : <figcaption><R x={P.how ?? HOW} /> <R x={P.say} /></figcaption>}</figure>
}
