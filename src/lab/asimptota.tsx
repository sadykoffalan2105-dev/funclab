import { useState } from 'preact/hooks'
import { R, tt, T_ } from '../i18n'
import { nf } from '../math/fn'
import { Fx } from '../ui/formula'
import { Say, Seg } from '../ui/kit'
import { COL, Plot } from '../ui/plot'
import { Ask, Mission, useDone, type ToolP } from './common'

const SM = [1, .5, .1, .01, .001], BG = [1, 10, 100, 1000]
/** heights to compare with when one unit is one metre: Kalan minaret about 46 m, Tashkent TV tower 375 m */
const LIKE: Record<string, [string, string]> = { 1: ['Iksning bo‘yidek', 'ростом с Икса'], .5: ['baland bo‘yli odamdek', 'как высокий человек'], .1: ['uch qavatli uydek', 'как трёхэтажный дом'], .01: ['ikkita Kalon minorasidan baland', 'выше двух минаретов Калян'], .001: ['Toshkent teleminorasidan ikki yarim marta baland', 'в два с половиной раза выше Ташкентской телебашни'] }

/** y = 1/x near zero and far away: the gap to the axis gets smaller and never closes. */
export default function Asimptota({ done }: ToolP) {
  const [far, setFar] = useState(false), [x, setX] = useState(1), [seen, see] = useState<number[]>([]), [zero, setZ] = useState(false), [s, pick] = useState<number | null>(null); const y = 1 / x, go = (v: number) => { setX(v); setZ(false); see(s => s.includes(v) ? s : [...s, v]) }
  const near = SM.slice(1, 4).every(v => seen.includes(v)), away = seen.includes(100) || seen.includes(1000); useDone(near && zero && s === 1, done)
  const f = (q: number) => q === 0 ? NaN : 1 / q, big = far ? Math.max(4, x * 1.3) : 3, tall = far ? 1.3 : Math.max(3, y * 1.25)
  return <div class="tool"><Mission items={[[<R key="a" x={T_('Iksni nolga yaqinlashtiring: 0,5; 0,1; 0,01', 'Подводите Икса к нулю: 0,5; 0,1; 0,01')} />, near], [tt('Endi aynan nolga qo‘yib ko‘ring', 'Теперь попробуйте поставить его ровно в ноль'), near && zero], [tt('Grafik o‘qqa tegadimi? Javob bering', 'Касается ли график оси? Ответьте'), s === 1]]} />
    <div class="two-c wide-l"><div><div class="lens-w"><Plot x={far ? [0, big] : [-3, 3]} y={far ? [0, tall] : [-tall * .5, tall]} ratio={.66} maxH={470} curves={zero && !far ? [{ f }] : [{ f }]} pts={zero ? [] : [{ x, y, c: COL.anor, r: 7, label: `(${nf(x, 3)}; ${nf(y, 3)})`, dx: far ? -12 : 14, dy: -12 }]} segs={zero ? [] : [{ a: far ? [x, 0] : [0, y], b: [x, y], c: COL.saf, w: 3 }]} label={tt('y = 1/x grafigi', 'график y = 1/x')} />
          <div class="lens"><Plot x={far ? [0, x * 2] : [0, x * 2.4]} y={far ? [0, y * 2.4] : [0, y * 2]} mini frame={false} ratio={1} step={[1e9, 1e9]} curves={[{ f }]} pts={[{ x, y, c: COL.anor, r: 6 }]} segs={[{ a: far ? [x, 0] : [0, y], b: [x, y], c: COL.saf, w: 4 }]} lx="" ly="" /><span>{tt('lupa', 'лупа')}</span></div></div>
        <p class="note mt8">{tt('Masshtab o‘zi o‘zgaradi. Lupa nuqta atrofini kattalashtirib ko‘rsatadi: sariq oraliq doim bor.', 'Масштаб меняется сам. Лупа показывает место у точки крупно: жёлтый промежуток есть всегда.')}</p></div>
      <div class="col"><Seg wide v={far ? 'far' : 'near'} set={v => { setFar(v === 'far'); setX(1); setZ(false) }} label={tt('Yo‘nalish', 'Направление')} items={[['near', tt('Nolga tomon', 'К нулю')], ['far', tt('Uzoqqa', 'Вдаль')]]} />
        <div class="chips" role="group" aria-label="x">{(far ? BG : SM).map(v => <button type="button" key={v} class={'chip' + (x === v && !zero ? ' on' : '')} aria-pressed={x === v && !zero} onClick={() => go(v)}><Fx f={`x = ${nf(v, 3)}`} /></button>)}{!far ? <button type="button" class={'chip' + (zero ? ' on' : '')} aria-pressed={zero} onClick={() => setZ(true)}><Fx f="x = 0" /></button> : null}</div>
        {zero ? <Say small pose="iks_think"><R x={T_('$\\frac{1}{0}$ degan son yo‘q: nolga bo‘lib bo‘lmaydi. Bu joyda Igrekning balandligi ham yo‘q.', 'Числа $\\frac{1}{0}$ нет: на ноль делить нельзя. В этом месте у Игрека нет высоты.')} /></Say> : <><p class="big-f"><Fx f={`y = \\frac{1}{${nf(x, 3)}} = ${nf(y, 3)}`} big /></p>{!far ? <p>{tt('1 birlik 1 metr bo‘lsa:', 'Если 1 единица — это 1 метр:')} <b>{tt(...LIKE[String(x)])}</b></p> : <p>{tt('Odam ko‘paygan sari har biriga tegadigan ulush kamayadi, lekin nol bo‘lmaydi.', 'Чем больше людей, тем меньше доля каждого, но нулём она не становится.')}</p>}</>}
        {near && zero || s !== null ? <Ask q={<R x={T_('$x$ yanada kichik bo‘lsa, grafik $Oy$ o‘qiga tegadimi?', 'Если взять $x$ ещё меньше, коснётся ли график оси $Oy$?')} />} sel={s} set={pick} opts={[[tt('Ha, juda baland joyda tegadi', 'Да, где-то очень высоко'), false], [<R key="n" x={T_('Yo‘q: buning uchun $x = 0$ kerak, u esa aniqlanish sohasida yo‘q', 'Нет: для этого нужен $x = 0$, а его нет в области определения')} />, true]]} /> : null}
        {s === 1 ? <Say small pose="iks_joy" tone="ok">{tt('Grafik yaqinlashadigan, lekin tegmaydigan chiziq asimptota deb ataladi.', 'Линию, к которой график приближается, но которой не касается, называют асимптотой.')}{!away ? ' ' + tt('«Uzoqqa» bo‘limida ikkinchisini toping.', 'Вторую найдите в разделе «Вдаль».') : ''}</Say> : null}</div></div></div>
}
