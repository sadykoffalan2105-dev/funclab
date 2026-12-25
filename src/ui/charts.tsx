import type { ComponentChildren } from 'preact'
import { useEffect, useState } from 'preact/hooks'
import { R as Rich, t, tt, type T } from '../i18n'
import { errById } from '../data/errors'
import { score, type Res } from '../data/score'
import type { ErrRow } from '../data/teach'
import type { Three } from '../data/exper'
import { mean, sd, tCrit } from '../math/stats'
import { href } from '../router'
import { levelName } from './result'

/* Colours were checked with the palette validator: groups #2353f0 / #cc8300, counts and levels one hue from light to dark. */
export const EG = '#2353f0', CG = '#cc8300', ORD = ['#c3d1f3', '#6f8fdf', '#2353f0']

/** one tooltip for the page: any element with data-tip, by pointer or keyboard */
export function Tips() {
  const [s, set] = useState<{ x: number; y: number; t: string } | null>(null)
  useEffect(() => {
    const on = (e: Event) => { const el = (e.target as Element | null)?.closest?.('[data-tip]'); if (!el) { set(null); return } const r = el.getBoundingClientRect(); set({ x: Math.max(110, Math.min(innerWidth - 110, r.left + r.width / 2)), y: r.top, t: el.getAttribute('data-tip')! }) }, off = () => set(null)
    addEventListener('pointerover', on); addEventListener('focusin', on); addEventListener('scroll', off, true); addEventListener('hashchange', off)
    return () => { removeEventListener('pointerover', on); removeEventListener('focusin', on); removeEventListener('scroll', off, true); removeEventListener('hashchange', off) }
  }, [])
  return s ? <div class="ctip" role="tooltip" style={`left:${s.x}px;top:${s.y - 8}px`}>{s.t}</div> : null
}
export const GLegend = ({ demo }: { demo?: boolean }) => <div class="lg"><span><i class="sq" style={`--c:${EG}`} />{tt('Tajriba guruhi', 'Экспериментальная группа')}</span><span><i class="sq" style={`--c:${CG}`} />{tt('Nazorat guruhi', 'Контрольная группа')}</span>{demo ? <span class="demo-t">{tt('DEMO', 'ДЕМО')}</span> : null}</div>
/** title, legend and a mark that the numbers are invented: it stays on a screenshot of the figure */
export const Fig = ({ n, sub, demo, children, legend }: { n: ComponentChildren; sub?: ComponentChildren; demo?: boolean; children: ComponentChildren; legend?: ComponentChildren }) => <figure class="fig"><figcaption><h3>{n}{demo ? <span class="demo-t">{tt('DEMO', 'ДЕМО')}</span> : null}</h3>{sub ? <p>{sub}</p> : null}</figcaption>{legend}{children}</figure>

/** rows: errors, columns: pupils. A dot is one coincidence, a full cell two and more; the bar is the share of pupils with a stable error. */
export function ErrMatrix({ R, rows, link }: { R: Res[]; rows: ErrRow[]; link: (no: number) => string }) {
  return <div class="scrx"><table class="emx"><thead><tr><th scope="col">{tt('Xato', 'Ошибка')}</th>{R.map(r => <th key={r.no} scope="col" class="p"><a href={link(r.no)} aria-label={`№ ${r.no}`}>{r.no}</a></th>)}<th scope="col" class="s">{tt('Barqaror', 'Устойчиво')}</th></tr></thead>
    <tbody>{rows.map(x => <tr key={x.e}><th scope="row"><a href={href('xato/' + x.e)}><Rich x={errById[x.e].n} /></a></th>
      {R.map(r => { const s = score(r), k = s.errs[x.e] ?? 0, m = s.seen[x.e] ?? 0, tip = tt(`№ ${r.no}: ${m} topshiriqdan ${k} tasida`, `№ ${r.no}: в ${k} из ${m} заданий`); return <td key={r.no} class={'p k' + Math.min(2, k)} data-tip={tip} aria-label={tip}><i /></td> })}
      <td class="s" data-tip={tt(`Barqaror: ${x.two.length}, shubha: ${x.one.length}, jami ${x.n} o‘quvchi`, `Устойчиво: ${x.two.length}, подозрение: ${x.one.length}, всего ${x.n} учеников`)}><span><u style={`width:${100 * x.two.length / x.n}%`} /></span><b>{x.two.length}</b></td></tr>)}</tbody></table></div>
}
export const MatrixLegend = () => <div class="lg emx-l"><span><i class="k0" />{tt('xato yo‘q', 'ошибки нет')}</span><span><i class="k1" />{tt('bir marta: shubha', 'один раз: подозрение')}</span><span><i class="k2" />{tt('ikki va undan ko‘p: barqaror', 'два раза и больше: устойчивая')}</span></div>

/** distribution by levels, 100% bars */
export function LevelBars({ rows }: { rows: { n: string; v: Three }[] }) {
  return <div class="lvb"><div class="lg">{(['low', 'mid', 'high'] as const).map((l, i) => <span key={l}><i class="sq" style={`--c:${ORD[i]}`} />{levelName(l)}</span>)}</div>
    {rows.map((r, j) => { const n = r.v[0] + r.v[1] + r.v[2]; return <div class="lvb-r" key={j}><span>{r.n}</span><div role="img" aria-label={(['low', 'mid', 'high'] as const).map((l, i) => `${levelName(l)}: ${r.v[i]}`).join(', ')}>{r.v.map((v, i) => v ? <i key={i} style={`flex:${v};background:${ORD[i]};color:${i === 0 ? '#0f1b46' : '#fff'}`} data-tip={`${levelName((['low', 'mid', 'high'] as const)[i])}: ${v} / ${n}, ${Math.round(100 * v / n)}%`}>{v / n >= .07 ? v : ''}</i> : null)}</div></div> })}</div>
}

/** every pupil is a dot; the line is the mean with its 95% interval */
export function DotRows({ rows, steps = 16 }: { rows: { n: string; v: number[]; c: string }[]; steps?: number }) {
  const W = 640, L = 14, X = (p: number) => L + p / 100 * (W - 2 * L), bins = rows.map(r => { const m = new Map<number, number>(); r.v.forEach(p => { const k = Math.round(p / 100 * steps); m.set(k, (m.get(k) ?? 0) + 1) }); return m }), D = 11
  return <div class="dtr">{rows.map((r, j) => { const max = Math.max(1, ...bins[j].values()), H = Math.max(52, max * D + 26), m = mean(r.v), h = r.v.length > 1 ? tCrit(.05, r.v.length - 1) * sd(r.v) / Math.sqrt(r.v.length) : 0
    return <div class="dtr-r" key={j}><div class="dtr-n"><b>{r.n}</b><span>{tt(`o‘rtacha ${Math.round(m)}%, n = ${r.v.length}`, `среднее ${Math.round(m)}%, n = ${r.v.length}`)}</span></div><svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${r.n}: ${Math.round(m)}%`}>
      <path d={`M${L} ${H - 15}H${W - L}`} stroke="#8f9cc0" stroke-width="1.5" />{[0, 25, 50, 75, 100].map(p => <path key={p} d={`M${X(p)} ${H - 15}v5`} stroke="#8f9cc0" stroke-width="1.5" />)}
      <rect x={X(Math.max(0, m - h))} y={2} width={X(Math.min(100, m + h)) - X(Math.max(0, m - h))} height={H - 17} fill={r.c} opacity=".13" data-tip={tt(`O‘rtacha ${m.toFixed(1).replace('.', ',')}%, 95% oraliq ±${h.toFixed(1).replace('.', ',')}`, `Среднее ${m.toFixed(1).replace('.', ',')}%, 95% интервал ±${h.toFixed(1).replace('.', ',')}`)} />
      {[...bins[j]].flatMap(([k, n]) => Array.from({ length: n }, (_, i) => <circle key={k + '-' + i} cx={X(100 * k / steps)} cy={H - 22 - i * D} r="4.600" fill={r.c} data-tip={tt(`${Math.round(100 * k / steps)}%: ${n} o‘quvchi`, `${Math.round(100 * k / steps)}%: учеников ${n}`)} />))}
      <path d={`M${X(m)} 2V${H - 15}`} stroke="#0f1b46" stroke-width="2.500" pointer-events="none" /></svg></div> })}
    <div class="dtr-r ax" aria-hidden="true"><span /><p>{[0, 25, 50, 75, 100].map(p => <small key={p}>{p}%</small>)}</p></div></div>
}

/** before -> after in both groups on one scale from 0 to 100% */
export function Dumb({ rows, note }: { rows: { n: T; go?: string; e: [number, number]; c: [number, number]; t?: ComponentChildren; et?: [string, string]; ct?: [string, string] }[]; note?: ComponentChildren }) {
  const line = (v: [number, number], c: string, y: number, w: string, q?: [string, string]) => { const [a, b] = v, tip = (i: 0 | 1) => `${w}, ${i ? tt('keyin', 'после') : tt('oldin', 'до')}: ${q ? q[i] : Math.round(v[i]) + '%'}`; return <g><path d={`M${8 + a * 4} ${y}H${8 + b * 4}`} stroke={c} stroke-width="3" /><circle cx={8 + a * 4} cy={y} r="5" fill="#fff" stroke={c} stroke-width="2.500" data-tip={tip(0)} /><circle cx={8 + b * 4} cy={y} r="6.500" fill={c} data-tip={tip(1)} /></g> }
  return <div class="dmb"><div class="lg"><span><i class="sq" style={`--c:${EG}`} />{tt('Tajriba guruhi', 'Экспериментальная группа')}</span><span><i class="sq" style={`--c:${CG}`} />{tt('Nazorat guruhi', 'Контрольная группа')}</span><span class="dmb-k"><svg width="58" height="14" aria-hidden="true"><path d="M8 7H48" stroke="#56638f" stroke-width="3" /><circle cx="8" cy="7" r="4.500" fill="#fff" stroke="#56638f" stroke-width="2.500" /><circle cx="49" cy="7" r="6" fill="#56638f" /></svg>{tt('oldin → keyin', 'до → после')}</span></div>
    {rows.map((r, i) => <div class="dmb-r" key={i}><span>{r.go ? <a href={href(r.go)}><Rich x={r.n} /></a> : <Rich x={r.n} />}</span><svg viewBox="0 0 416 40" role="img" aria-label={`${t(r.n).replace(/\$/g, '')}: ${tt('tajriba', 'эксп.')} ${Math.round(r.e[0])}% → ${Math.round(r.e[1])}%, ${tt('nazorat', 'контр.')} ${Math.round(r.c[0])}% → ${Math.round(r.c[1])}%`}>{[0, 25, 50, 75, 100].map(p => <path key={p} d={`M${8 + p * 4} 0V40`} stroke="#e0e6f3" stroke-width="1" />)}{line(r.e, EG, 12, tt('Tajriba', 'Эксп.'), r.et)}{line(r.c, CG, 28, tt('Nazorat', 'Контр.'), r.ct)}</svg><em>{r.t}</em></div>)}
    <div class="dmb-r ax" aria-hidden="true"><span /><p>{[0, 25, 50, 75, 100].map(p => <small key={p}>{p}%</small>)}</p><em>{note}</em></div></div>
}
