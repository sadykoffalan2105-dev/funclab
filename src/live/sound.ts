/** Small sounds of the live quiz made on the spot, no files. The switch is remembered on this computer. */
let ac: AudioContext | null = null, out: GainNode | null = null, on = (() => { try { return localStorage.getItem('fl.sound') !== '0' } catch { return true } })()
const ctx = () => { if (!ac) { const A = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext; if (!A) return null; ac = new A(); out = ac.createGain(); out.gain.value = .5; const c = ac.createDynamicsCompressor(); out.connect(c); c.connect(ac.destination) } if (ac.state === 'suspended') void ac.resume(); return ac }
function note(f: number, at = 0, len = .22, v = .3, type: OscillatorType = 'triangle', to = f) {
  if (!on) return; const c = ctx(); if (!c || !out) return; const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, t); if (to !== f) o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.0008, t + len); o.connect(g); g.connect(out); o.start(t); o.stop(t + len + .02)
}
/** steps of a major pentatonic: any order of them sounds well */
const S = [0, 2, 4, 7, 9], hz = (n: number, base = 262) => base * 2 ** ((S[((n % 5) + 5) % 5] + 12 * Math.floor(n / 5)) / 12)
export const sound = {
  on: () => on, set(v: boolean) { on = v; try { localStorage.setItem('fl.sound', v ? '1' : '0') } catch { /* private mode */ } if (v) note(523, 0, .2) }, ready: () => { ctx() },
  join: (n: number) => { note(hz(n % 11, 330), 0, .3, .22); note(hz(n % 11 + 2, 330), .07, .3, .16) }, count: (n: number) => note(n ? 440 : 880, 0, n ? .16 : .5, .32, 'triangle'), tick: (n: number) => note(n < 4 ? 988 : 740, 0, .06, .16, 'square'), got: (n: number) => note(hz(n % 10, 392), 0, .14, .14), stop: () => note(220, 0, .5, .3, 'sawtooth', 110),
  show: () => [0, 2, 4].forEach((k, i) => note(hz(k), i * .07, .7, .2)), good: () => [2, 4, 7].forEach((k, i) => note(hz(k, 330), i * .08, .4, .22)), bad: () => { note(311, 0, .26, .2); note(233, .16, .4, .2) }, fan: () => [0, 2, 4, 5, 4, 5, 7].forEach((k, i) => note(hz(k), i * .13, i === 6 ? 1.2 : .3, .26)),
  /** the graph as a melody: the higher the point, the higher the sound */
  graph(f: (x: number) => number, x: [number, number], y: [number, number], ms = 1900) { for (let i = 0; i < 17; i++) { const v = f(x[0] + (x[1] - x[0]) * i / 16); if (isFinite(v) && v >= y[0] && v <= y[1]) note(hz(Math.round((v - y[0]) / (y[1] - y[0]) * 12), 247), i * ms / 17000, .3, .15) } }
}
