/** The voice of the fountain, a plucked string without any sound files. The way of making it is that of Karplus and Strong,
    that is a burst of noise which runs round a short delay line and becomes softer with every turn. */
export const FRETS = 17
/** frets of the melody string and of the open second string, null: silence */
export interface Note { k: number | null; k2?: number | null }
let ac: AudioContext | null = null, out: AudioNode | null = null
const tones = new Map<number, AudioBuffer>()

export function tone(c: Pick<AudioContext, 'sampleRate' | 'createBuffer'>, k: number) {
  let b = tones.get(k); if (b) return b
  const sr = c.sampleRate, f = 146.83 * 2 ** (k / 12), P = sr / f, N = Math.floor(P - .5), D = P - N - .5, C = (1 - D) / (1 + D), g = 10 ** (-3 / (f * 2.1)), len = Math.round(sr * 1.7), raw = new Float32Array(N), line = new Float32Array(N)
  let r = 7 + k * 131; for (let i = 0; i < N; i++) { r = (r * 16807) % 2147483647; raw[i] = r / 1073741824 - 1 }
  for (let q = 0; q < 3; q++) for (let i = 0; i < N; i++) raw[i] = .5 * (raw[i] + raw[(i + N - 1) % N])          // a finger is softer than a plectrum
  const pl = Math.round(N / 6); for (let i = 0; i < N; i++) line[i] = raw[i] - raw[(i + N - pl) % N]              // the string is plucked at one sixth of its length
  b = c.createBuffer(1, len, sr); const d = b.getChannelData(0); let j = 0, p = 0, x1 = 0, y1 = 0, top = 0
  for (let n = 0; n < len; n++) { const x = line[j], lp = g * (.52 * x + .48 * p), y = C * lp + x1 - C * y1; p = x; x1 = lp; y1 = y; line[j] = y; d[n] = x; top = Math.max(top, Math.abs(x)); j = j + 1 === N ? 0 : j + 1 }
  for (let n = 0; n < len; n++) d[n] *= .8 / top * Math.min(1, n / 60) * Math.min(1, (len - n) / 2400)
  tones.set(k, b); return b
}
function engine() {
  if (ac) return ac
  const A = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext; if (!A) return null
  ac = new A(); const a = ac.createBiquadFilter(), b = ac.createBiquadFilter(), c = ac.createDynamicsCompressor(), g = ac.createGain()
  a.type = b.type = 'peaking'; a.frequency.value = 235; a.Q.value = 1.6; a.gain.value = 6; b.frequency.value = 610; b.Q.value = 1.2; b.gain.value = 3.5; g.gain.value = .85
  a.connect(b); b.connect(c); c.connect(g); g.connect(ac.destination); out = a; return ac
}
/** plays the notes one after another; step is called when a note sounds, also when the device has no sound at all */
export function play(notes: Note[], ms: number, step: (i: number) => void, end: () => void): () => void {
  let stopped = false, raf = 0; const c = engine(), bus = c?.createGain() ?? null, t0 = performance.now() + 90; let last = -1
  if (c && bus && out) {
    bus.connect(out); const go = () => { if (stopped) return; const at = c.currentTime + Math.max(0, t0 - performance.now()) / 1000, hit = (k: number, i: number, v: number) => { const s = c.createBufferSource(), g = c.createGain(), q = at + i * ms / 1000; s.buffer = tone(c, k); g.gain.setValueAtTime(v, q); g.gain.setTargetAtTime(0, q + ms / 1000 * 1.5, .16); s.connect(g); g.connect(bus); s.start(q); s.stop(q + 1.6) }
      notes.forEach((n, i) => { if (n.k !== null) { hit(n.k, i, .9); if (i % 4 === 0) hit(-5, i, .2) } if (n.k2 !== null && n.k2 !== undefined) hit(n.k2, i, .8) }) }
    if (c.state === 'running') go(); else c.resume().then(go).catch(() => { /* the picture plays on without sound */ })
  }
  const tick = () => { if (stopped) return; const i = Math.floor((performance.now() - t0) / ms); if (i > last && i >= 0) { last = Math.min(i, notes.length - 1); if (i < notes.length) step(i) } if (i >= notes.length + 1) { stopped = true; end(); return } raf = requestAnimationFrame(tick) }
  raf = requestAnimationFrame(tick)
  return () => { if (stopped) return; stopped = true; cancelAnimationFrame(raf); if (c && bus) { bus.gain.setTargetAtTime(0, c.currentTime, .04); setTimeout(() => bus.disconnect(), 300) } }
}
/** seventeen notes of a graph: the height of the sound is y, silence means that there is no value (or that it is outside the picture) */
export const N = 17
export const xOf = (i: number, x: [number, number]) => x[0] + (x[1] - x[0]) * i / (N - 1)
export const notesOf = (f: (x: number) => number, x: [number, number], y: [number, number]): Note[] => Array.from({ length: N }, (_, i) => { const v = f(+xOf(i, x).toFixed(9)); return { k: !isFinite(v) || v < y[0] - 1e-6 || v > y[1] + 1e-6 ? null : Math.round((v - y[0]) / (y[1] - y[0]) * FRETS) } })
