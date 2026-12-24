import { TESTS, type Grade } from './items'
import { MOTIV } from './method'
import type { Res, Stg } from './score'

/** Result code: FL1.<grade><variant>.<class>.<number>.<stage>.<days since 2026-01-01>.<answers>.<questionnaire>.<minutes>.<check>
 *  Short enough for a QR code or a message; a wrong character is caught by the check sum. */
const D0 = Date.UTC(2026, 0, 1), day2n = (d: string) => Math.max(0, Math.round((Date.parse(d + 'T00:00:00Z') - D0) / 864e5)), n2day = (n: number) => new Date(D0 + n * 864e5).toISOString().slice(0, 10)
const chk = (s: string) => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0 } return (h % 46656).toString(36).toUpperCase().padStart(3, '0') }
/** class code: Latin letters and digits only, so that it can be typed on any keyboard */
const CYR: Record<string, string> = { А: 'A', Б: 'B', В: 'V', Г: 'G', Д: 'D', Е: 'E', Ё: 'E', Ж: 'J', З: 'Z', И: 'I', Й: 'Y', К: 'K', Л: 'L', М: 'M', Н: 'N', О: 'O', П: 'P', Р: 'R', С: 'S', Т: 'T', У: 'U', Ф: 'F', Х: 'X', Ц: 'S', Ч: 'C', Ш: 'S', Ы: 'I', Э: 'E', Ю: 'U', Я: 'Y' }
export const cleanCls = (s: string) => [...s.toUpperCase()].map(c => CYR[c] ?? c).join('').replace(/[^A-Z0-9-]/g, '').slice(0, 10)
export function encode(r: Res): string { const b = ['FL1', `${r.g}${'ABCDEF'[r.v]}`, r.cls, r.no, r.s, day2n(r.day), r.ans, r.mot || '0', Math.min(999, Math.round(r.min))].join('.'); return b + '.' + chk(b) }
export type Bad = 'form' | 'check' | 'test'
export function decode(x: string): Res | Bad {
  const s = x.trim().toUpperCase().replace(/\s+/g, ''), p = s.split('.'); if (p.length !== 10 || p[0] !== 'FL1') return 'form'
  if (chk(p.slice(0, 9).join('.')) !== p[9]) return 'check'
  const g = +p[1][0] as Grade, v = 'ABCDEF'.indexOf(p[1][1]), no = +p[3], st = +p[4], d = +p[5], min = +p[8]
  if (!TESTS[g] || v < 0 || p[1].length !== 2 || !/^[A-Z0-9-]{1,10}$/.test(p[2]) || !Number.isInteger(no) || no < 1 || no > 99 || ![0, 1, 2, 3].includes(st) || !Number.isInteger(d) || !new RegExp(`^[ABCD-]{${TESTS[g].length}}$`).test(p[6]) || !(p[7] === '0' || new RegExp(`^[1-5]{${MOTIV.length}}$`).test(p[7])) || !Number.isInteger(min)) return 'test'
  return { g, v, cls: p[2], no, s: st as Stg, day: n2day(d), ans: p[6], mot: p[7] === '0' ? '' : p[7], min }
}
/** all codes found in a message or a list, with the open answers that travel in the links */
export function findCodes(text: string): { res: Res | Bad; raw: string }[] {
  const out: { res: Res | Bad; raw: string }[] = [], seen = new Set<string>()
  for (const m of text.matchAll(/FL1(?:\.[A-Z0-9-]+){9}(?:&o=([A-Za-z0-9_-]+))?/gi)) { const raw = m[0].split('&')[0].toUpperCase(); if (seen.has(raw)) continue; seen.add(raw); const res = decode(raw); if (typeof res !== 'string' && m[1]) { const o = unpack(m[1]); if (o) res.open = o } out.push({ res, raw }) }
  return out
}
export const pack = (s: string) => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
export const unpack = (s: string) => { try { return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))) } catch { return '' } }
