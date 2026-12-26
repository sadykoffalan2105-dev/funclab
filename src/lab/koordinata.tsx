import { useEffect, useRef, useState } from 'preact/hooks'
import { FIGS } from '../data/drones'
import { R, tt, T_ } from '../i18n'
import { nf } from '../math/fn'
import type { ShowApi } from '../three/drones'
import { Fx } from '../ui/formula'
import { Icon, Say, Seg, Slider } from '../ui/kit'
import { Plot, type Scale } from '../ui/plot'
import { use3, useDone, type ToolP } from './common'

type P = [number, number]
const A = 'ABCDEFG', co = (p: P) => `(\\t{k}{${nf(p[0])}}; \\t{m}{${nf(p[1])}})`

/** A drone show: Iks takes the horizontal step, Igrek takes the vertical one, every pair of numbers lights a drone. */
export default function Koordinata({ q, done }: ToolP) {
  const [c, go] = useState(0), [n, setN] = useState(0), [x, setX] = useState(0), [y, setY] = useState(0), [say, set] = useState<string | null>(null), tap = useRef((_: number, __: number) => { /* */ }); const S = FIGS[c], g = S.p[n], full = n >= S.p.length; useDone(full, done)
  const [box, api, on] = use3<ShowApi>(async b => (await import('../three/drones')).mountDrones(b, FIGS, (a, b) => tap.current(a, b))); tap.current = (a, b) => { if (full) return; setX(a); setY(b); set(null) }
  useEffect(() => { api.current?.open(c); api.current?.lit(n) }, [c, on]); useEffect(() => { api.current?.lit(n) }, [n]); useEffect(() => { api.current?.aim(x, y) }, [x, y, on])
  const open = (i: number) => { go(i); setN(0); setX(0); setY(0); set(null) }
  const light = () => {
    if (x === g[0] && y === g[1]) { setN(n + 1); set(null); setX(0); setY(0); return }
    api.current?.miss(); set(x === g[1] && y === g[0] ? tt(`Siz (${nf(x)}; ${nf(y)}) ga bordingiz. Juftlikda birinchi son Iksniki: u gorizontal yuradi.`, `Вы пришли в (${nf(x)}; ${nf(y)}). Первое число в паре у Икса: он ходит по горизонтали.`) : x === -g[0] && x !== 0 ? tt('Gorizontal ishoraga qarang: manfiy son chapda.', 'Посмотрите на знак по горизонтали: отрицательное число слева.') : y === -g[1] && y !== 0 ? tt('Vertikal ishoraga qarang: manfiy son pastda.', 'Посмотрите на знак по вертикали: отрицательное число внизу.') : x !== g[0] ? tt('Avval Iksni to‘g‘ri joyga olib boring.', 'Сначала приведите Икса в нужное место.') : tt('Iks joyida. Endi Igrekning balandligini to‘g‘rilang.', 'Икс на месте. Теперь поправьте высоту Игрека.'))
  }
  // without 3D: the same sky, flat
  const sky = (k: Scale) => { const X = k.X(x), Y = k.Y(y), O = k.Y(0), St = (p: P, i: number) => <g key={i} transform={`translate(${k.X(p[0])} ${k.Y(p[1])})`} class="star"><circle r="15" fill={S.c[1]} opacity=".35" /><circle r="6.500" fill="#fff" /><text x="14" y="-11">{A[i]}</text></g>
    return <g>{full ? S.l.map(([a, b], i) => <line key={'l' + i} class="sl" style={`stroke:${S.c[1]};animation-delay:${i * .12}s`} x1={k.X(S.p[a][0])} y1={k.Y(S.p[a][1])} x2={k.X(S.p[b][0])} y2={k.Y(S.p[b][1])} pathLength={1} />) : <><path d={`M${k.X(0)} ${O}H${X}`} stroke="#ff7b8d" stroke-width="5" stroke-linecap="round" /><path d={`M${X} ${O}V${Y}`} stroke="#57dcd9" stroke-width="5" stroke-linecap="round" /><circle cx={X} cy={Y} r="7" fill="#fff" stroke="#0b2a86" stroke-width="2" /></>}{S.p.slice(0, n).map(St)}</g> }
  return <div class="tool two-c wide-l"><div class={'dk sc3' + (on ? ' on' : '')}><div class="sky"><Plot x={[-7, 7]} y={[-5.4, 6]} step={[1, 1]} maxH={560} tap={(a, b) => tap.current(Math.max(-6, Math.min(6, Math.round(a))), Math.max(-5, Math.min(5, Math.round(b))))} label={tt('Koordinatalar tekisligi', 'Координатная плоскость')}>{sky}</Plot></div><div class="sc3-c" ref={box} /></div>
    <div class="col">{!q ? <Seg v={c} set={open} label={tt('Osmondagi shakl', 'Фигура в небе')} items={FIGS.map((s, i) => [i, tt(...s.n)])} /> : null}
      <div class="dots" role="img" aria-label={`${n} / ${S.p.length}`}>{S.p.map((_, i) => <i key={i} class={i < n ? 'ok' : i === n ? 'now' : ''} />)}</div>
      {!full ? <><p class="qq">{tt(`${A[n]} nuqtaga dron yuboring:`, `Отправьте дрон в точку ${A[n]}:`)}</p><p class="big-f"><Fx f={`${A[n]}${co(g)}`} big /></p>
        <Slider k="k" v={x} min={-6} max={6} step={1} set={v => { setX(v); set(null) }} label={tt('Iks: o‘ngga yoki chapga', 'Икс: вправо или влево')} /><Slider k="m" v={y} min={-5} max={5} step={1} set={v => { setY(v); set(null) }} label={tt('Igrek: yuqoriga yoki pastga', 'Игрек: вверх или вниз')} />
        <button class="btn" onClick={light}><Icon n="star" />{tt('Dronni yuborish', 'Отправить дрон')}</button>{say ? <Say small pose="iks_think" tone="no">{say}</Say> : <p class="note">{tt('Osmonga bosib ham ko‘rsatish mumkin.', 'Можно и просто нажать на небо.')}</p>}</>
        : <Say pose="iks_joy" tone="ok"><b>{tt(...S.n)}.</b> <R x={T_(...S.on)} />{c < FIGS.length - 1 && !q ? <><br /><button class="btn sm mt8" onClick={() => open(c + 1)}>{tt('Keyingi shakl', 'Следующая фигура')}<Icon n="right" /></button></> : null}</Say>}</div></div>
}
