/** Figures of the drone show: points with whole coordinates, lines between them, colours from the bottom to the top. `l` gives the pairs of points to join */
export interface Fig { n: [string, string]; p: [number, number][]; l: [number, number][]; c: [string, string, string]; on: [string, string] }
const ring = (n: number): [number, number][] => Array.from({ length: n }, (_, i) => [i, (i + 1) % n])
export const FIGS: Fig[] = [
  { n: ['Yulduz', 'Звезда'], c: ['#ff6b57', '#ffc42e', '#fff3c4'], p: [[0, 5], [3, -4], [-5, 2], [5, 2], [-3, -4]], l: ring(5), on: ['Beshta nuqta, beshta juft son. Mirzo Ulug‘bek ham Samarqandda yulduzlarning o‘rnini ikkita son bilan yozgan.', 'Пять точек и пять пар чисел. Мирзо Улугбек в Самарканде тоже записывал место звезды двумя числами.'] },
  { n: ['Qush', 'Птица'], c: ['#4e7bff', '#7fe9ff', '#ffffff'], p: [[6, 2], [3, 1], [1, 0], [-1, 5], [-2, 0], [-6, -1], [0, -3]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 2], [2, 4]], on: ['Qanot uchi $(-1; 5)$ nuqtada, tumshug‘i $(6; 2)$ da. Har bir nuqtaga bitta juftlik yetdi.', 'Кончик крыла в точке $(-1; 5)$, клюв в точке $(6; 2)$. На каждую точку хватило одной пары чисел.'] },
  { n: ['Lola', 'Тюльпан'], c: ['#9fe870', '#ff5f8a', '#ffb347'], p: [[0, -5], [0, -1], [3, 1], [3, 5], [0, 2], [-3, 5], [-3, 1]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 1]], on: ['$(3; 5)$ va $(-3; 5)$ nuqtalar $Oy$ o‘qiga nisbatan simmetrik: $x$ lari qarama-qarshi, $y$ lari teng. Juft funksiyaning grafigi ham shunday tuzilgan.', 'Точки $(3; 5)$ и $(-3; 5)$ симметричны относительно оси $Oy$: $x$ противоположны, $y$ равны. Так же устроен график чётной функции.'] }
]
/** places for n drones, evenly along the lines of a figure */
export function along(f: Fig, n: number): [number, number][] {
  const L = f.l.map(([a, b]) => Math.hypot(f.p[a][0] - f.p[b][0], f.p[a][1] - f.p[b][1])), S = L.reduce((a, b) => a + b, 0)
  return Array.from({ length: n }, (_, i) => { let s = (i + .5) / n * S, k = 0; while (k < L.length - 1 && s > L[k]) s -= L[k++]; const [a, b] = f.l[k], t = s / L[k]; return [f.p[a][0] + (f.p[b][0] - f.p[a][0]) * t, f.p[a][1] + (f.p[b][1] - f.p[a][1]) * t] })
}
