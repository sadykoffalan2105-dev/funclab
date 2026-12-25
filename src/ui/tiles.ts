/** A handful of tiles flies up and falls down: stars, rhombs and petals from the patterns of the site. `host` is a dialog when one is open. */
const COLS: [string, string][] = [['#2353f0', '#0b2270'], ['#14b8c4', '#007f8a'], ['#ffc02e', '#cc8300'], ['#e4304f', '#a51a35'], ['#ffffff', '#d7dff1'], ['#57dcd9', '#14b8c4']]
const star = (n: number, r: number) => { const p = new Path2D(); for (let i = 0; i < n * 2; i++) { const a = i / n * Math.PI, q = i % 2 ? r : 1; p[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q) } p.closePath(); return p }
let shapes: Path2D[] | null = null
const make = () => shapes ??= [star(8, .74), star(4, .44), new Path2D('M0-1L.6 0 0 1-.6 0Z'), new Path2D('M-1 0C-.4-.8.4-.8 1 0 .4.8-.4.8-1 0Z'), new Path2D('M-.8-.8H.8V.8H-.8Z')]

export function tiles(x: number, y: number, n = 60, host: HTMLElement = document.body, power = 1) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || document.hidden) return
  const c = document.createElement('canvas'), k = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = innerHeight; c.width = W * k; c.height = H * k; c.className = 'tiles'; c.setAttribute('aria-hidden', 'true'); host.append(c)
  const g = c.getContext('2d')!, S = make(), P = Array.from({ length: n }, (_, i) => { const a = -Math.PI / 2 + (Math.random() - .5) * 2.1, v = (430 + Math.random() * 620) * power; return { x: x + (Math.random() - .5) * 30, y: y + (Math.random() - .5) * 20, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 6 + Math.random() * 8, a: Math.random() * 6, va: (Math.random() - .5) * 7, f: Math.random() * 6, vf: 3 + Math.random() * 7, s: S[i % S.length], c: COLS[(i * 7) % COLS.length] } })
  let last = performance.now(), t = 0
  const step = (now: number) => {
    const dt = Math.min(.04, (now - last) / 1000); last = now; t += dt; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); let live = false
    for (const p of P) {
      p.vx *= 1 - 1.1 * dt; p.vy = p.vy * (1 - .55 * dt) + 1050 * dt; if (p.vy > 330) p.vy = 330; p.x += (p.vx + Math.sin(t * 3 + p.f) * 26) * dt; p.y += p.vy * dt; p.a += p.va * dt; p.f += p.vf * dt; if (p.y > H + 20) continue; live = true
      const q = Math.cos(p.f), s = Math.sin(p.a), h = Math.cos(p.a), r = p.r * k; g.setTransform(h * r, s * r, -s * r * q, h * r * q, p.x * k, p.y * k); g.fillStyle = p.c[q > 0 ? 0 : 1]; g.fill(p.s)
    }
    if (live && t < 7) requestAnimationFrame(step); else c.remove()
  }
  requestAnimationFrame(step)
}
