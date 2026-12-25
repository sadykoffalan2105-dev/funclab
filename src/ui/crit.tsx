import type { Crit } from '../data/items'

/** Signs of the four criteria in a field of 24 x 24: linked notions, a graph, a model, a magnifier. The page draws them as SVG, the lamps of the gate as a picture on the glass. */
export const SIGN: Record<Crit, string> = {
  c: 'M8.6 6.5h6.800M7.400 8.900l3.200 6.400M16.600 8.900l-3.200 6.400M9 6.500a2.750 2.750 0 1 1-5.500 0a2.750 2.750 0 1 1 5.500 0zM20.500 6.500a2.750 2.750 0 1 1-5.500 0a2.750 2.750 0 1 1 5.500 0zM14.750 17.600a2.750 2.750 0 1 1-5.500 0a2.750 2.750 0 1 1 5.500 0z',
  g: 'M4.500 3.500v16h16M7.500 15.500c4.500 0 4.200-8.500 11.500-9.500',
  m: 'M12 3.200l7.600 4.400v8.800L12 20.800l-7.600-4.400V7.600zM4.700 7.800L12 12l7.300-4.200M12 12v8.500',
  a: 'M10.300 3.800a6.500 6.500 0 1 0 0 13a6.500 6.500 0 1 0 0-13zM15.100 15.100l5.400 5.400M7.600 10.500l2 2l3.400-4'
}
export const CritIcon = ({ k, s = 22 }: { k: Crit; s?: number }) => <svg class="crit-i" viewBox="0 0 24 24" width={s} height={s} aria-hidden="true"><path d={SIGN[k]} fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg>
