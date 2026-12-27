import { defineConfig, type Plugin } from 'vite'
import preact from '@preact/preset-vite'
import { readdirSync, readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'

const sha = (...parts: (string | Buffer)[]) => parts.reduce((h, x) => h.update(x), createHash('sha1')).digest('hex').slice(0, 8), read = (f: string) => readFileSync(f)
/** fingerprint of every model: it is part of the address, so an update fetches only what has changed */
const MV: Record<string, string> = Object.fromEntries(readdirSync('public/models').sort().map(f => [f.replace('.glb', ''), sha(read('public/models/' + f))]))
/** what is not needed for the first page: 3D scenes and the QR reader */
const LAZY = /(RoundedBoxGeometry|stage|hero|life|world|party|sky|cities|flock|live|flat|swarm|trip|machine|water|rail|four|relief|drones|facade|fountain|glow|gate|land|mycity|jsQR)-/
/** files for a lesson without internet and their sizes; the film stays online, and so does the live quiz: it needs the network anyway */
const extra = (): [string, number][] => [...Object.keys(MV).filter(m => m !== 'live').map(m => [`./models/${m}.glb?v=${MV[m]}`, read(`public/models/${m}.glb`).length] as [string, number]), ...readdirSync('public/img').filter(f => f !== 'og.jpg' && !/^night_(?!samarqand)/.test(f)).map(f => ['./img/' + f, read('public/img/' + f).length] as [string, number])]

/** Service worker with the list of core files: after the first visit the site opens without internet. */
function offline(): Plugin {
  return {
    name: 'funclab-offline',
    configureServer(server) { server.middlewares.use('/offline.json', (_q, r) => { r.setHeader('content-type', 'application/json'); r.end(JSON.stringify({ v: 'fl-dev', files: extra() })) }) },
    generateBundle: {
      order: 'post',
      handler(_o, bundle) {
        const names = Object.keys(bundle).filter(f => /\.(js|css|woff2)$/.test(f)).sort(), lazy = names.filter(f => LAZY.test(f)).map((f): [string, number] => { const x = bundle[f]; return ['./' + f, Buffer.byteLength(x.type === 'chunk' ? x.code : x.source)] })
        const files = [...lazy, ...extra()], page = bundle['index.html'], v = 'fl-' + sha(page?.type === 'asset' ? page.source.toString() : '', names.join('|'), JSON.stringify(files), ...readdirSync('public/img').sort().map(f => read('public/img/' + f)), read('scripts/sw.js'))
        this.emitFile({ type: 'asset', fileName: 'offline.json', source: JSON.stringify({ v, files }) })
        this.emitFile({ type: 'asset', fileName: 'sw.js', source: read('scripts/sw.js').toString().replace('__VERSION__', v).replace('__CORE__', JSON.stringify(['./', './offline.json', ...names.filter(f => !LAZY.test(f)).map(f => './' + f)])) })
      }
    }
  }
}

export default defineConfig({
  base: './',
  plugins: [preact(), offline()],
  define: { __MV__: JSON.stringify(MV) },
  build: {
    target: 'es2020',
    assetsInlineLimit: 2048,
    chunkSizeWarningLimit: 900
  },
  // lazy libraries are prepared at the start of the dev server, otherwise the first open of a 3D page loads everything again
  optimizeDeps: { include: ['three', 'three/examples/jsm/loaders/GLTFLoader.js', 'three/examples/jsm/libs/meshopt_decoder.module.js', 'three/examples/jsm/utils/SkeletonUtils.js', 'three/examples/jsm/geometries/RoundedBoxGeometry.js', 'jsqr', 'qrcode-generator'] },
  server: { port: 5179, strictPort: true }
})
