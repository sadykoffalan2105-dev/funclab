import { useState } from 'preact/hooks'
import { R, tt, T_ } from '../i18n'
import { ARAL } from '../data/cities'
import { nf } from '../math/fn'
import { Fx } from '../ui/formula'
import { Say, Slider } from '../ui/kit'
import { COL, Plot } from '../ui/plot'
import { Tbl } from '../ui/quiz'
import { Ask, Mission, useDone, type ToolP } from './common'

/** Fit a straight line to the measured area of the Aral Sea and find where the model stops working. */
export default function Aral({ done }: ToolP) {
  const [k, setK] = useState(-.5), [b, setB] = useState(60), [s, pick] = useState<number | null>(null), f = (y: number) => k * (y - 1960) + b, err = ARAL.reduce((a, [x, y]) => a + Math.abs(f(x) - y), 0) / ARAL.length, fit = err <= 4.2, [seen, see] = useState(false), z = k < 0 ? 1960 - b / k : NaN; useDone(fit && s === 1, done)
  if (fit && !seen) see(true)
  return <div class="tool two-c wide-l"><div><Plot x={[1956, 2036]} y={[-14, 80]} ratio={.62} maxH={460} step={[10, 10]} numX={v => String(v)} lx={T_('yil', 'год')} ly={T_('ming km²', 'тыс. км²')} curves={[{ f, c: COL.main }]} segs={ARAL.map(([x, y]) => ({ a: [x, y] as [number, number], b: [x, f(x)] as [number, number], c: COL.anor, w: 2 }))} pts={ARAL.map(([x, y]) => ({ x, y, c: COL.turq }))} label={tt('Orol dengizi maydoni va to‘g‘ri chiziqli model', 'Площадь Арала и линейная модель')} />
      <div class="lg mt8"><span><i class="sq" style={`--c:${COL.turq}`} />{tt('o‘lchangan', 'измерено')}</span><span><i style={`--c:${COL.main}`} />{tt('model', 'модель')}</span><span><i style={`--c:${COL.anor}`} />{tt('xatolik', 'отклонение')}</span></div><p class="note mt8">{tt('Ma’lumot: Micklin va boshq., 2020, 4.1-jadval.', 'Данные: Micklin и др., 2020, таблица 4.1.')}</p></div>
    <div class="col"><Mission items={[[tt('To‘g‘ri chiziqni nuqtalarga yaqinlashtiring: o‘rtacha xatolik 4,2 dan oshmasin', 'Подведите прямую к точкам: среднее отклонение не больше 4,2'), seen], [tt('Model qayerda ishlamay qolishini ayting', 'Скажите, где модель перестаёт работать'), s === 1]]} />
      <p class="big-f"><Fx f={`S = \\t{k}{${nf(k)}}(t - 1960) + \\t{b}{${nf(b)}}`} /></p><Slider k="k" v={k} min={-2} max={.5} step={.05} set={setK} /><Slider k="b" v={b} min={40} max={90} step={1} set={setB} />
      <p>{tt('O‘rtacha xatolik', 'Среднее отклонение')}: <b class={fit ? 'okc' : ''}>{nf(err, 1)}</b> {tt('ming km²', 'тыс. км²')}</p><Tbl x={[ARAL.map(a => String(a[0])), ARAL.map(a => a[1])]} n={[tt('yil', 'год'), 'S']} />
      {seen ? <Ask q={<R x={isFinite(z) ? { uz: `Modelga ko‘ra ${Math.round(z)}-yilda maydon 0 bo‘ladi, keyin esa manfiy. Nima deb xulosa qilamiz?`, ru: `По модели в ${Math.round(z)} году площадь станет нулём, а потом отрицательной. Какой вывод сделаем?` }  : { uz: 'Model kelajakda ham ishlaydimi?', ru: 'Работает ли модель в будущем?' }} />} sel={s} set={pick} opts={[[tt('Shu yilda dengiz butunlay yo‘qoladi', 'В этот год море исчезнет полностью'), false], [tt('Chiziqli model faqat o‘lchangan davr atrofida yaroqli', 'Линейная модель годится только вблизи измеренных лет'), true]]} /> : null}
      {s === 1 ? <Say small pose="iks_joy" tone="ok">{tt('To‘g‘ri. 2005-yilda qurilgan Ko‘korol to‘g‘oni Shimoliy Orolni saqlab qoldi: hayot modeldan murakkab.', 'Верно. Кокаральская плотина, построенная в 2005 году, сохранила Северный Арал: жизнь сложнее модели.')}</Say> : null}</div></div>
}
