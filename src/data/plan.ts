import type { CityId } from './items'

/** The city that the pupil builds is planned on a coordinate plane: two avenues are the axes and every district lies along the graph of its own function. The model in blender/nx_mycity.py uses the same numbers. */
export type Pt = [number, number]
export interface Plot { /** address of the district */ at: Pt; /** the rule on the plan */ f: string; lines: Pt[][] }
export const FUN: Partial<Record<CityId, (x: number) => number>> = {
  andijon: x => x / 2, navoiy: x => -x / 4 - 2.2, beruniy: x => -14 / x, buxoro: x => Math.abs(x) - 7, xiva: x => Math.sqrt(x - 1) + 5, samarqand: x => x * x / 20 - 3.2, yangitosh: x => (x - 8) ** 3 / 8 + 2.3, moynoq: t => .6 * 1.35 ** (t + 10) - 8
}
const run = (id: CityId, a: number, b: number, n = 36, up = 0): Pt[] => Array.from({ length: n + 1 }, (_, i) => { const x = a + (b - a) * i / n; return [x, FUN[id]!(x) + up] })
export const PLAN: Record<CityId, Plot> = {
  toshkent: { at: [-2, 3], f: 'A(-2; 3)', lines: [[[-2, 0], [-2, 3]], [[0, 3], [-2, 3]]] },
  andijon: { at: [4, 2], f: 'y = x/2', lines: [run('andijon', -10, 10, 2)] },
  navoiy: { at: [7.6, -5.3], f: 'y = -x/4 + b', lines: [0, -1.2, -2.4].map(b => run('navoiy', 4.6, 10.8, 2, b)) },
  beruniy: { at: [-4.6, 3.05], f: 'y = -14/x', lines: [run('beruniy', -11, -1.7)] },
  buxoro: { at: [0, -5.6], f: 'y = |x| - 7', lines: [run('buxoro', -2.6, 2.6, 2)] },
  xiva: { at: [4, 6.75], f: 'y = √(x - 1) + 5', lines: [run('xiva', 1, 10)] },
  samarqand: { at: [0, -3.2], f: 'y = x^2/20 - 3,2', lines: [run('samarqand', -9, 9)] },
  yangitosh: { at: [8, 2.3], f: 'y = (x - 8)^3/8 + 2,3', lines: [run('yangitosh', 5.8, 10.2)] },
  moynoq: { at: [-6.5, -6.2], f: 'S(t)', lines: [run('moynoq', -10, -4)] }
}
export const FRAME = { x0: -11.8, x1: 11.8, y0: -8.6, y1: 9 }
