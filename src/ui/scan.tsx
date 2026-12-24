import { useEffect, useRef, useState } from 'preact/hooks'
import { tt } from '../i18n'
import { Icon } from './kit'

type Detector = { detect(v: CanvasImageSource): Promise<{ rawValue: string }[]> }
/** Reads QR codes one after another. Uses the detector of the browser, otherwise a small library loaded only here. */
export function Scan({ on }: { on: (text: string) => void }) {
  const [st, set] = useState<'off' | 'wait' | 'on' | 'deny' | 'none'>('off'), v = useRef<HTMLVideoElement>(null), stop = useRef<() => void>(() => { /* not started */ }), cb = useRef(on); cb.current = on
  useEffect(() => () => stop.current(), [])
  const start = async () => {
    set('wait'); let s: MediaStream
    try { s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } }, audio: false }) } catch (e) { set((e as Error).name === 'NotAllowedError' ? 'deny' : 'none'); return }
    let live = true, last = '', at = 0; stop.current = () => { live = false; s.getTracks().forEach(t => t.stop()) }; set('on'); await new Promise(r => setTimeout(r, 30)); const el = v.current; if (!el) { stop.current(); return } el.srcObject = s; await el.play().catch(() => { /* starts itself */ })
    const W = window as unknown as { BarcodeDetector?: { new(o: { formats: string[] }): Detector; getSupportedFormats(): Promise<string[]> } }; let det: Detector | null = null
    try { if (W.BarcodeDetector && (await W.BarcodeDetector.getSupportedFormats()).includes('qr_code')) det = new W.BarcodeDetector({ formats: ['qr_code'] }) } catch { det = null }
    const js = det ? null : (await import('jsqr')).default, c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true })!
    const step = async () => {
      if (!live) return
      if (el.readyState >= 2 && el.videoWidth) { let t: string | undefined; try { if (det) t = (await det.detect(el))[0]?.rawValue; else if (js) { const k = Math.min(1, 900 / el.videoWidth); c.width = el.videoWidth * k; c.height = el.videoHeight * k; g.drawImage(el, 0, 0, c.width, c.height); const i = g.getImageData(0, 0, c.width, c.height); t = js(i.data, i.width, i.height, { inversionAttempts: 'dontInvert' })?.data } } catch { /* next frame */ } if (t && (t !== last || Date.now() - at > 6000)) { last = t; at = Date.now(); cb.current(t) } }
      setTimeout(step, 160)
    }
    step()
  }
  const end = () => { stop.current(); set('off') }
  return <div class="scan">{st === 'on' || st === 'wait' ? <><div class="scan-v"><video ref={v} muted playsInline /><i /></div><button class="btn sm line" onClick={end}>{tt('Kamerani o‘chirish', 'Выключить камеру')}</button></> : <button class="btn line" onClick={start}><Icon n="eye" />{tt('Kamera bilan o‘qish', 'Считать камерой')}</button>}
    {st === 'deny' ? <p class="note mt8">{tt('Kameraga ruxsat berilmadi. Brauzer sozlamasida ruxsat bering yoki kodni matn qilib joylang.', 'Доступ к камере не разрешён. Разрешите его в настройках браузера или вставьте код текстом.')}</p> : st === 'none' ? <p class="note mt8">{tt('Kamera topilmadi. Kodni matn qilib joylang.', 'Камера не найдена. Вставьте код текстом.')}</p> : null}</div>
}
