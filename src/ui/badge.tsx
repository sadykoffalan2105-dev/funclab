import type { City } from '../data/cities'
import type { CityId } from '../data/items'
import { t, tt } from '../i18n'

/** the graph of a city as a sign: axes and one line in a field of 100 x 100 */
const SIGN: Record<CityId, [axes: string, line: string]> = {
  toshkent: ['M27 73H77M27 73V24', 'M29 62C36 28 46 34 53 50S70 64 75 32'], andijon: ['M27 73H77M27 73V24', 'M27 73L73 29'], navoiy: ['M27 73H77M27 73V24', 'M27 57L74 30'],
  beruniy: ['M27 73H77M27 73V24', 'M33 27C35 53 45 65 75 68'], buxoro: ['M24 66H77M50 72V24', 'M27 34L50 66L73 34'], xiva: ['M27 73H77M27 73V24', 'M27 73C29 46 50 34 76 31'],
  samarqand: ['M24 68H77M50 74V22', 'M28 72Q50 -14 72 72'], yangitosh: ['M24 50H77M50 76V24', 'M30 75C36 48 44 50 50 50S64 52 70 25'], moynoq: ['M27 73H77M27 73V24', 'M29 30L42 35L55 47L67 67L76 68']
}
export const Sign = ({ id }: { id: CityId }) => <g class="bd-g" fill="none" stroke-linecap="round" stroke-linejoin="round"><path class="bd-a" d={SIGN[id][0]} /><path class="bd-l" d={SIGN[id][1]} pathLength="1" /></g>

/** The badge of a city: its graph inside, around it five parts of a ring. Every finished step lights one of them. */
export function Badge({ city, done, size, fresh }: { city: City; done: number; size?: number; fresh?: number }) {
  const n = 5, R = 45.5, gap = 7, arc = (i: number) => { const a = (-90 + i * 72 + gap / 2) * Math.PI / 180, b = (-90 + (i + 1) * 72 - gap / 2) * Math.PI / 180; return `M${(50 + R * Math.cos(a)).toFixed(2)} ${(50 + R * Math.sin(a)).toFixed(2)}A${R} ${R} 0 0 1 ${(50 + R * Math.cos(b)).toFixed(2)} ${(50 + R * Math.sin(b)).toFixed(2)}` }
  return <svg class={'bdg' + (done >= n ? ' full' : '')} data-badge={city.id} style={`--c:${city.col}${size ? `;width:${size}px` : ''}`} viewBox="0 0 100 100" role="img" aria-label={`${t(city.n)}: ${tt(`${done} / 5 qadam`, `${done} из 5 шагов`)}`}>
    <circle class="bd-b" cx="50" cy="50" r="38.5" /><Sign id={city.id} />{Array.from({ length: n }, (_, i) => <path key={i} d={arc(i)} pathLength="1" class={'bd-r' + (i === fresh ? ' on fresh' : i < done ? ' on' : '')} />)}</svg>
}
