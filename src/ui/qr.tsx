import qrcode from 'qrcode-generator'
import { useMemo } from 'preact/hooks'
import { SITE } from '../config'

/** QR code as one SVG path: prints sharply at any size */
export function QR({ text, size = 220, label }: { text: string; size?: number; label?: string }) {
  const [n, d] = useMemo(() => { const q = qrcode(0, 'M'); q.addData(text, 'Byte'); q.make(); const n = q.getModuleCount(); let d = ''; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) { let k = 1; while (c + k < n && q.isDark(r, c + k)) k++; d += `M${c} ${r}h${k}v1h-${k}z`; c += k } return [n, d] as const }, [text])
  return <svg class="qr" viewBox={`-4 -4 ${n + 8} ${n + 8}`} width={size} height={size} role="img" aria-label={(label ?? 'QR').replace(/\$/g, '')} shape-rendering="crispEdges"><rect x="-4" y="-4" width={n + 8} height={n + 8} fill="#fff" /><path d={d} fill="#10205c" /></svg>
}
/** address that works on another device: a local copy is replaced by the published site */
export const siteUrl = (p: string) => { const l = location; return (/^https?:$/.test(l.protocol) && !/^(localhost|127\.|\[::1\])/.test(l.hostname) ? l.origin + l.pathname : SITE) + '#/' + p }
