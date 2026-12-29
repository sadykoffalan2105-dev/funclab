import { useEffect, useRef, useState } from 'preact/hooks'
import { tt } from '../i18n'
import { nf } from '../math/fn'
import { href } from '../router'

/* A computer without WebGL gets the same places as pictures taken from the 3D scenes, and they still answer: the houses follow the function, Iks can be pulled, a city on the map can be chosen. */
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/* the street of the home page: the camera of three/hero.ts, all sizes in units of the x axis; [0; 0] is the start of the axis on the picture */
const MID = 2.95, SIN = Math.sin(12.5 * Math.PI / 180), COS = Math.cos(12.5 * Math.PI / 180), D = 900 / (448 / 8.4) / 2 / Math.tan(16 * Math.PI / 180)
const see = (x: number, y: number, z: number) => { const h = y - MID, k = D / (D - h * SIN - z * COS); return [x * k, (h * COS - z * SIN) * k] }, Y0 = see(0, 0, 0)[1]
const pin = (x: number, y: number, z: number) => { const p = see(x, y, z); return `--x:${p[0].toFixed(3)};--y:${(p[1] - Y0).toFixed(3)}` }
const N13 = Array.from({ length: 13 }, (_, i) => i - 6)

/** The scene of the home page without WebGL: one picture for every function, over it Iks, Igrek and the numbers of the houses. */
export function StreetFlat({ ids, fi, f, pos, one }: { ids: string[]; /** only the picture that is needed now */ one?: boolean; fi: number; f: (x: number) => number; pos: (x: number, y: number, i: number) => void }) {
  const [all, load] = useState(false), box = useRef<HTMLDivElement>(null), rg = useRef<HTMLInputElement>(null), g = useRef({ f, fi }); g.current = { f, fi }
  useEffect(() => {
    const el = box.current!, q = (c: string) => el.querySelector<HTMLElement>(c)!, iks = q('.sf-i'), igr = q('.sf-g'), ln = q('.sf-l'), tx = q('.sf-x'), ty = q('.sf-y'), r = rg.current!, quiet = calm()
    let x = quiet ? 4 : -6, y = g.current.f(x), dir = 1, rest = 0, idle = 99, was = performance.now(), sent = 0, raf = 0, vis = true
    const draw = () => {
      const v = g.current.f(x), ok = isFinite(v), h = Math.max(.1, y); iks.style.cssText = pin(x, 0, 1.2) + `;--d:${dir}`; igr.style.cssText = pin(x, h + .2, .34) + `;--d:${dir};opacity:${ok ? 1 : 0}`; tx.style.cssText = pin(x, 0, 4.1); ty.style.cssText = pin(x, h + 1.5, 0); tx.textContent = `x = ${nf(x, 1)}`; ty.textContent = ok ? `y = ${nf(v, 1)}` : ''
      const a = see(x, 2.05, 1.2), b = see(x, Math.max(2.05, h), .34); ln.style.cssText = `--x:${a[0].toFixed(3)};--y:${(a[1] - Y0).toFixed(3)};--h:${Math.max(0, b[1] - a[1]).toFixed(3)};opacity:${ok ? 1 : 0}`; if (document.activeElement !== r || idle > 6) r.value = String(x)
    }
    const tick = (t: number) => {
      raf = requestAnimationFrame(tick); const dt = Math.min(.1, (t - was) / 1000); was = t; if (!vis) return; idle += dt; const v = g.current.f(x)
      if (!quiet && idle > 7) { if (rest > 0) rest -= dt; else { x = Math.max(-6, Math.min(6, x + dir * dt * 1.1)); if (Math.abs(x) >= 6) { rest = 2.4; dir = x > 0 ? -1 : 1 } } }
      if (isFinite(v)) y = quiet || !isFinite(y) ? v : y + (v - y) * Math.min(1, dt * 9); draw(); if (t - sent > 90) { sent = t; const p = Math.round(x * 10) / 10; pos(p, g.current.f(p), g.current.fi) }
    }
    const pull = () => { const n = +r.value; if (n !== x) dir = n > x ? 1 : -1; x = n; idle = 0; rest = 0 }
    const o = new IntersectionObserver(([e]) => { vis = e.isIntersecting }); o.observe(el); r.addEventListener('input', pull); draw(); raf = requestAnimationFrame(tick); return () => { cancelAnimationFrame(raf); o.disconnect(); r.removeEventListener('input', pull) }
  }, [])
  return <div class="hero-p"><div class="sf-b"><div class="sf" ref={box}>{ids.map((id, i) => i === fi || all && !one ? <img key={id} class={'sf-p' + (i === fi ? ' on' : '')} src={`./img/hero_${id}.webp`} alt="" width="1920" height="712" onLoad={() => load(true)} /> : null)}
    {N13.map(n => <i key={n} class={'sf-n' + (n ? '' : ' o')} style={pin(n, .2, 2.7)}>{nf(n)}</i>)}<i class="sf-l" /><span class="sf-g"><img src="./img/igrek_fly.webp" alt="" /></span><span class="sf-i"><img src="./img/iks_walk.webp" alt="" /></span><b class="sf-t sf-y" /><b class="sf-t sf-x" />
    <input ref={rg} class="sf-r" type="range" min="-6" max="6" step=".1" aria-label={tt('Iks turgan nuqta', 'Точка, в которой стоит Икс')} /></div></div></div>
}

/* where the cities stand on the picture of the map, in percent: the tag [x; y], the place of the taxi [x; y] */
const SPOT: Record<string, [number, number, number, number, string?]> = { toshkent: [75.19, 33.4, 75.84, 46.88, 'mf-a'], andijon: [89.4, 40.6, 90.6, 50.16], navoiy: [52.22, 40.2, 52.83, 48.49], beruniy: [32.45, 26.2, 32.75, 36.17], buxoro: [45.6, 46.4, 46.45, 56.05], xiva: [26.6, 31.4, 26.54, 40.42], samarqand: [63.27, 42.6, 64.06, 54.82], yangitosh: [79.38, 31.6, 80.18, 43.41, 'mf-b'], moynoq: [21.96, 21.46, 21.9, 28.71], mine: [45.96, 26.14, 0, 0] }

/** The map of the route without WebGL: a picture with buttons; on a phone the picture moves to the chosen city. */
export function MapFlat({ stops, cur, pick, own }: { stops: { id: string; no: number; name: string; done: number }[]; cur: number; pick: (i: number) => void; own: string }) {
  const s = SPOT[stops[cur].id], all = stops.reduce((q, x) => q + x.done, 0)
  return <div class="wm-p"><div class="mf" style={`--x:${s[2]};--y:${s[3]}`}><img class="mf-p" src="./img/world.webp" alt="" width="1500" height="900" /><img class="mf-i" src="./img/taxi.webp" alt="" />
    {stops.map((q, i) => { const p = SPOT[q.id]; return <button type="button" key={q.id} class={'mf-t ' + (p[4] ?? '') + (i === cur ? ' on' : '') + (q.done >= 5 ? ' full' : '')} style={`left:${p[0]}%;top:${p[1]}%;--k:${q.done}`} aria-pressed={i === cur} onClick={() => pick(i)}><i>{q.done >= 5 ? '✓' : q.no}</i>{q.name}</button> })}<a class="mf-t mf-o" href={href('shahrim')} style={`left:${SPOT.mine[0]}%;top:${SPOT.mine[1]}%`}><i>{all}/45</i>{own}</a></div></div>
}
