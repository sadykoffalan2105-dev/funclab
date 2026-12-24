import { useEffect } from 'preact/hooks'
import { tt } from '../i18n'
import { nf } from '../math/fn'
import { createStore } from '../store'
import { Icon } from './kit'

/** A lesson without internet: the 3D scenes and pictures are fetched in advance into the same cache the service worker uses.
 *  The list of files with their sizes is written by the build (vite.config.ts). The mark tells the next version of the site to fetch its files too. */
type File1 = [string, number]
interface Off { st: 'wait' | 'none' | 'part' | 'run' | 'ok' | 'bad'; got: number; all: number }
const off = createStore<Off>({ st: 'wait', got: 0, all: 0 }), MARK = './offline-on', size = (l: File1[]) => l.reduce((a, f) => a + f[1], 0)
let stop = false

async function look(): Promise<{ c: Cache; need: File1[] } | null> {
  try {
    if (!('caches' in window) || !('serviceWorker' in navigator)) throw 0
    const { v, files } = await (await fetch('./offline.json')).json() as { v: string; files: File1[] }, c = await caches.open(v), have = new Set((await c.keys()).map(r => r.url)), need = files.filter(f => !have.has(new URL(f[0], document.baseURI).href)), all = size(files)
    off.set({ st: need.length ? 'part' : 'ok', all, got: all - size(need) }); return { c, need }
  } catch { off.set({ st: 'none' }); return null }
}

export async function run() {
  if (off.get().st === 'run') return
  const w = await look(); if (!w || !w.need.length) return
  stop = false; off.set({ st: 'run' }); let i = 0, bad = 0
  const one = async () => { while (!stop && i < w.need.length) { const [u, b] = w.need[i++]; try { const r = await fetch(u); if (!r.ok) throw 0; await w.c.put(u, r); off.set(s => ({ ...s, got: s.got + b })) } catch { bad++ } } }
  try { await w.c.put(MARK, new Response('1')); await navigator.storage?.persist?.() } catch { /* the files are kept without a promise */ }
  await Promise.all([one(), one(), one(), one()]); off.set({ st: stop ? 'part' : bad ? 'bad' : 'ok' })
}

/** short: the heading beside the button already says what it is for */
export function Offline({ short }: { short?: boolean }) {
  const s = off.use(), mb = (b: number) => nf(b / 1e6, 1); useEffect(() => { if (s.st !== 'run') void look() }, [])
  const Get = ({ n }: { n: string }) => <button type="button" class={'btn line' + (short ? '' : ' sm')} onClick={() => void run()}><Icon n="down" s={18} />{n}</button>
  return <div class="ofl noprint" aria-live="polite">{s.st === 'run' ? <><span class="meter" role="progressbar" aria-label={tt('Yuklanmoqda', 'Загрузка')} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(s.got / s.all * 100)}><i style={`width:${s.got / s.all * 100}%`} /></span><span class="sm">{tt(`${mb(s.got)} / ${mb(s.all)}\u00a0MB`, `${mb(s.got)} из ${mb(s.all)}\u00a0МБ`)}</span><button type="button" class="btn sm line" onClick={() => { stop = true }}>{tt('To‘xtatish', 'Остановить')}</button></>
    : s.st === 'ok' ? <p class="ofl-k"><Icon n="check" s={18} />{tt('Sayt shu qurilmada internetsiz ham to‘liq ochiladi', 'На этом устройстве сайт полностью открывается без интернета')}</p>
    : s.st === 'none' ? <p class="note">{tt('Bu brauzer saytni xotirada saqlay olmaydi. Chrome, Edge yoki Safari’da oching.', 'Этот браузер не умеет сохранять сайт. Откройте его в Chrome, Edge или Safari.')}</p>
    : s.st === 'bad' ? <><p class="note">{tt('Hammasi yuklanmadi: internet va bo‘sh joyni tekshiring.', 'Скачалось не всё: проверьте интернет и свободное место.')}</p><Get n={tt('Davom ettirish', 'Продолжить')} /></>
    : <Get n={(short ? tt('Yuklab olish', 'Скачать') : tt('Internetsiz dars uchun yuklab olish', 'Скачать для урока без интернета')) + (s.all ? tt(`, ${mb(s.all - s.got)}\u00a0MB`, `, ${mb(s.all - s.got)}\u00a0МБ`) : '')} />}</div>
}
