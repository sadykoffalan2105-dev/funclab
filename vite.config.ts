import { defineConfig, type Plugin } from 'vite'
import preact from '@preact/preset-vite'
import { readdirSync, readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'

const print = (dir: string) => readdirSync(dir).sort().reduce((h, f) => h.update(f).update(readFileSync(dir + '/' + f)), createHash('sha1')).digest('hex').slice(0, 8)
/** fingerprint of the models: it is part of their address */
const MV = print('public/models')

/** Service worker with the list of core files: after the first visit the site opens without internet. */
function offline(): Plugin {
  return {
    name: 'funclab-offline',
    apply: 'build',
    generateBundle(_o, bundle) {
      const core = Object.keys(bundle).filter(f => /\.(js|css|woff2)$/.test(f) && !/(stage|hero|life|world|party|sky|machine|water|jsQR)-/.test(f))
      const stamp = Object.keys(bundle).sort().join('|') + MV + print('public/img') + print('public/video')
      let h = 0
      for (let i = 0; i < stamp.length; i++) h = (h * 31 + stamp.charCodeAt(i)) | 0
      const src = readFileSync('scripts/sw.js', 'utf8')
        .replace('__VERSION__', 'fl-' + (h >>> 0).toString(36))
        .replace('__CORE__', JSON.stringify(['./', ...core.map(f => './' + f)]))
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: src })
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
