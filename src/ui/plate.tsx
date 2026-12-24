import type { City } from '../data/cities'
import { t, tt } from '../i18n'

/** Diorama on a plate; the ring around it is painted piece by piece, one piece for each finished step. */
export function Plate({ city, done, size, fresh }: { city: City; done: number; size?: number; fresh?: number }) {
  const n = 5, R = 95.5, gap = 5, arc = (i: number) => { const a = (-90 + i * 72 + gap / 2) * Math.PI / 180, b = (-90 + (i + 1) * 72 - gap / 2) * Math.PI / 180; return `M${100 + R * Math.cos(a)} ${100 + R * Math.sin(a)}A${R} ${R} 0 0 1 ${100 + R * Math.cos(b)} ${100 + R * Math.sin(b)}` }
  return <span class={'plate' + (done >= n ? ' full' : '')} data-plate={city.id} style={size ? `width:${size}px` : undefined}>
    <svg viewBox="0 0 200 200" role="img" aria-label={`${t(city.n)}: ${tt(`${done} / 5 qadam`, `${done} из 5 шагов`)}`}>{Array.from({ length: n }, (_, i) => <path key={i} d={arc(i)} pathLength="1" class={i === fresh ? 'on fresh' : i < done ? 'on' : ''} />)}</svg>
    <img src={`./img/city_${city.id}.webp`} alt="" loading="lazy" width="300" height="300" />
  </span>
}
