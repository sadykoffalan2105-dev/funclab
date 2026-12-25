/** The smallest MQTT 3.1.1 client over a WebSocket: one subscription, messages without confirmation (QoS 0), ping, and it connects again by itself. */
export interface Wire { send(topic: string, data: Uint8Array): boolean; up(): boolean; wake(): void; close(): void }
const enc = new TextEncoder()
const str = (s: string) => { const b = enc.encode(s); return [b.length >> 8, b.length & 255, ...b] }
const size = (n: number) => { const o: number[] = []; do { let b = n % 128; n = Math.floor(n / 128); if (n) b |= 128; o.push(b) } while (n); return o }
export function pack(head: number, body: ArrayLike<number>) { const l = size(body.length), u = new Uint8Array(1 + l.length + body.length); u[0] = head; u.set(l, 1); u.set(body, 1 + l.length); return u }
export const letter = (topic: string, data: Uint8Array) => { const h = str(topic), b = new Uint8Array(h.length + data.length); b.set(h); b.set(data, h.length); return pack(0x30, b) }
/** cuts the stream into packets; an unfinished one waits for the next piece */
export function cutter(on: (head: number, body: Uint8Array) => void) {
  let rest = new Uint8Array(0)
  return (d: Uint8Array) => {
    if (rest.length) { const j = new Uint8Array(rest.length + d.length); j.set(rest); j.set(d, rest.length); d = j }
    let p = 0; for (;;) { let q = p + 1, n = 0, k = 1, b = 128; while (b & 128 && q < d.length && k <= 2097152) { b = d[q++]; n += (b & 127) * k; k *= 128 } if (b & 128 || q + n > d.length) break; on(d[p], d.subarray(q, q + n)); p = q + n }
    rest = d.slice(p)
  }
}
export function mqtt(url: string, topic: string, on: (data: Uint8Array) => void, state: (up: boolean) => void): Wire {
  let ws: WebSocket | null = null, live = false, dead = false, wait = 900, heard = 0, timer: ReturnType<typeof setTimeout> | undefined, ping: ReturnType<typeof setInterval> | undefined
  const set = (v: boolean) => { if (live !== v) { live = v; state(v) } }
  const again = () => { clearInterval(ping); set(false); if (dead) return; clearTimeout(timer); timer = setTimeout(open, wait * (.8 + Math.random() * .4)); wait = Math.min(15000, wait * 1.8) }
  function open() {
    if (dead) return; let s: WebSocket; try { s = new WebSocket(url, 'mqtt') } catch { again(); return }
    ws = s; s.binaryType = 'arraybuffer'; const late = setTimeout(() => s.close(), 9000)
    const cut = cutter((h, b) => {
      heard = Date.now(); const k = h >> 4
      if (k === 2) { if (b[1]) s.close(); else s.send(pack(0x82, [0, 1, ...str(topic), 0])) }
      else if (k === 9) { if (b[2] === 128) s.close(); else { clearTimeout(late); wait = 900; set(true) } }
      else if (k === 3) { const n = b[0] << 8 | b[1]; on(b.slice(2 + n + (h >> 1 & 3 ? 2 : 0))) }
    })
    s.onopen = () => s.send(pack(0x10, [...str('MQTT'), 4, 2, 0, 45, ...str('fl' + Math.random().toString(36).slice(2, 12))]))
    s.onmessage = e => cut(new Uint8Array(e.data as ArrayBuffer)); s.onclose = () => { clearTimeout(late); if (ws === s) { ws = null; again() } }
    clearInterval(ping); ping = setInterval(() => { if (!live) return; if (Date.now() - heard > 45000) s.close(); else s.send(pack(0xc0, [])) }, 15000)
  }
  open()
  /** a phone that comes back from the pocket: its line is often dead without telling, so an old one is replaced at once */
  const wake = () => { if (dead || live && Date.now() - heard < 4000) return; clearTimeout(timer); wait = 900; const s = ws; ws = null; if (s) { s.onclose = s.onmessage = s.onopen = null; try { s.close() } catch { /* never opened */ } } set(false); open() }
  return {
    wake,
    up: () => live, send(t, d) { if (!live || ws?.readyState !== 1) return false; ws.send(letter(t, d)); return true },
    close() { dead = true; clearTimeout(timer); clearInterval(ping); const s = ws; ws = null; if (s) { try { if (live) s.send(pack(0xe0, [])) } catch { /* already closed */ } s.close() } set(false) }
  }
}
