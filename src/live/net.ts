import { LIVE } from '../config'
import { mqtt } from './mqtt'

/** One room of the live quiz. Every message is encrypted with a key made from the room code, so the open message servers see only noise.
 *  They promise nothing, therefore the board repeats its state and the phones repeat their answers until the board confirms them. */
export type Msg = { t: string; i?: string } & Record<string, unknown>
export interface Net { send(m: Msg): void; up(): number; all: number; wake(): void; close(): void }

export const ABC = '23456789ABCDEFGHJKMNPQRSTUVWXYZ', LEN = 6
const LOOK: Record<string, string> = { А: 'A', В: 'B', С: 'C', Е: 'E', Н: 'H', К: 'K', М: 'M', Р: 'P', Т: 'T', Х: 'X', У: 'Y', З: '3' }
export const cleanCode = (s: string) => [...s.toUpperCase()].map(c => LOOK[c] ?? c).filter(c => ABC.includes(c)).join('').slice(0, LEN)
export const newCode = () => { const r = crypto.getRandomValues(new Uint32Array(LEN)); return [...r].map(x => ABC[x % ABC.length]).join('') }
export const nice = (c: string) => c.slice(0, 3) + ' ' + c.slice(3)
/** encryption works only on a page that came through https or from this very computer */
export const canLive = () => !!globalThis.crypto?.subtle

const enc = new TextEncoder(), dec = new TextDecoder()
export async function secret(code: string) {
  const raw = await crypto.subtle.importKey('raw', enc.encode(code), 'PBKDF2', false, ['deriveBits']), bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode('funclab live 1'), iterations: 120000 }, raw, 384))
  return { key: await crypto.subtle.importKey('raw', bits.slice(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt']), room: [...bits.slice(32)].map(b => b.toString(16).padStart(2, '0')).join('') }
}
export async function seal(key: CryptoKey, m: Msg) { const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(m)))), o = new Uint8Array(12 + c.length); o.set(iv); o.set(c, 12); return o }
export async function unseal(key: CryptoKey, d: Uint8Array<ArrayBuffer>) { try { return JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: d.slice(0, 12) }, key, d.slice(12)))) as Msg } catch { return null } }

export async function join(code: string, host: boolean, on: (m: Msg) => void, state: () => void): Promise<Net> {
  const { key, room } = await secret(code), base = `funclab/${room}/`, mine = base + (host ? 'h' : 'p'), other = base + (host ? 'p' : 'h'), me = Math.random().toString(36).slice(2, 8); let k = 0, dead = false
  const old = new Set<string>(), got = async (d: Uint8Array) => { const m = await unseal(key, new Uint8Array(d)); if (!m || dead || !m.i || old.has(m.i)) return; old.add(m.i); if (old.size > 900) for (const x of old) { old.delete(x); if (old.size < 600) break } on(m) }
  const W = LIVE.map(u => mqtt(u, other, got, state)), near = typeof BroadcastChannel === 'undefined' ? null : { a: new BroadcastChannel(mine), b: new BroadcastChannel(other) }
  if (near) near.b.onmessage = e => got(new Uint8Array(e.data as ArrayBuffer))
  return {
    all: W.length, up: () => W.filter(w => w.up()).length, wake: () => W.forEach(w => w.wake()),
    send(m) { if (dead) return; seal(key, { ...m, i: me + (k++).toString(36) }).then(d => { if (dead) return; for (const w of W) w.send(mine, d); near?.a.postMessage(d.buffer) }).catch(() => { /* the message will be repeated */ }) },
    close() { dead = true; W.forEach(w => w.close()); near?.a.close(); near?.b.close() }
  }
}
