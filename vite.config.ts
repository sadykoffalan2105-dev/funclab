import { defineConfig, type Plugin } from 'vite'
import preact from '@preact/preset-vite'
import { readdirSync, readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'

/** fingerprint of the models: it is part of their address */
const MV = readdirSync('public/models').sort().reduce((h, f) => h.update(f).update(readFileSync('public/models/' + f)), createHash('sha1')).digest('hex').slice(0, 8)

/** Service worker with the list of core files: after the first visit the site opens without internet. */
function offline(): Plugin {
  return {
    name: 'funclab-offline',
    apply: 'build',
    generateBundle(_o, bundle) {
      const core = Object.keys(bundle).filter(f => /\.(js|css|woff2)$/.test(f) && !/(stage|hero|life|world|party|jsQR)-/.test(f))
      const stamp = Object.keys(bundle).sort().join('|') + MV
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
  server: { port: 5179, strictPort: true }
})
