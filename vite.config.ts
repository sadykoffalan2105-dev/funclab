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

/** What a page needs for its first sight: its code, the code of its live scene, the models, the still picture. Without it a slow line fetches them one after another: page, code, 3D library, model, people. */
const FIRST: Record<string, { page?: string; scene?: string; glb?: string[]; img?: string[]; raw?: string[] }> = {
  yol: { page: 'pages/yol.tsx', scene: 'three/world.ts', glb: ['land', 'world', 'iks', 'igrek', 'things'], img: ['world'], raw: ['land_far', 'land_night', 'land_data'] },
  shahrim: { page: 'pages/shahrim.tsx', scene: 'three/mycity.ts', glb: ['mycity', 'things', 'iks', 'igrek'] },
  shahar: { page: 'pages/shahar.tsx' }, hikoya: { scene: 'three/cities.ts', glb: ['things', 'iks', 'igrek', 'folk'] }, darvoza: { scene: 'three/gate.ts', glb: ['gate', 'iks', 'igrek'] },
  sayohat: { page: 'pages/sayohat.tsx', scene: 'three/trip.ts', glb: ['trip', 'iks', 'igrek'] },
  ...Object.fromEntries(['tezaurus', 'lab', 'masalalar', 'daftar', 'diagnostika', 'xatolar', 'ustoz', 'metodika'].map(k => [k, { page: `pages/${k}.tsx` }])), kviz: { page: 'pages/kviz.tsx' }
}
/** the script in index.html that asks for all of it at once; it reads the address and the language */
const ASK = (F: object, V: object, T: object) => `(function(){var F=${JSON.stringify(F)},V=${JSON.stringify(V)},T=${JSON.stringify(T)},d=document,h=location.hash.split('?')[0].split('/'),k=h[2]||'',c=h[3]||'',s=h[4]||'hikoya',G='WebGL2RenderingContext'in window,small=matchMedia('(pointer: coarse)').matches||(navigator.hardwareConcurrency||8)<=4||innerWidth*Math.min(2,devicePixelRatio)<1100,L='uz';
var was={};function ask(r,u,a,p){if(was[u])return;was[u]=1;var e=d.createElement('link');e.rel=r;if(a)e.as=a;if(a!='image')e.crossOrigin='';if(p)e.setAttribute('fetchpriority',p);e.href=u;d.head.appendChild(e)}
function pic(n){ask('preload','./img/'+n+'.webp','image','high')}function mod(n){if(V[n])ask('preload','./models/'+n+'.glb?v='+V[n],'fetch','low')}
function all(n){var f=F[n];if(!f)return;(f.c||[]).forEach(function(u){ask('modulepreload','./'+u)});(f.i||[]).forEach(pic);if(!G)return;(f.s||[]).forEach(function(u){ask('modulepreload','./'+u)});(f.m||[]).forEach(mod);(f.r||[]).forEach(function(n){ask('preload','./img/'+n+'.webp','fetch','low')})}
try{L=h[1]||localStorage.getItem('fl.lang')||'uz'}catch(e){}(T[L]||T[L.replace(/"/g,'')]||[]).forEach(function(u){ask('preload','./'+u,'font')});
if(!k)pic(innerWidth>700?'shahar':'shahar_m');else{all(k);if(k=='yol'&&G)ask('preload','./img/land'+(small?'_s':'')+'.webp','fetch','low');if(k=='shahar'&&c){if(s=='hikoya')pic('city_'+c);all(s);if(s=='hikoya'&&G)mod('city_'+c)}if(k=='sayohat'&&G)mod('city_'+c);try{if(k=='shahrim'&&!localStorage.getItem('fl.me'))pic('mycity_0')}catch(e){}}})()`
function boot(): Plugin {
  return {
    name: 'funclab-boot',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        if (!ctx.bundle) return; const B = Object.values(ctx.bundle), C = B.flatMap(x => x.type === 'chunk' ? [x] : []), at = (f: string) => { const c = C.find(q => q.facadeModuleId?.replace(/\\/g, '/').endsWith('/src/' + f)); if (!c) throw new Error('no chunk of ' + f); return c }
        const deps = (f: string, S = new Set<string>()) => { if (S.has(f)) return S; S.add(f); for (const q of C.find(c => c.fileName === f)?.imports ?? []) deps(q, S); return S }, own = deps(C.find(c => c.isEntry)!.fileName), need = (f?: string) => f ? [...deps(at(f).fileName)].filter(u => !own.has(u)) : []
        const F = Object.fromEntries(Object.entries(FIRST).map(([k, f]) => { const c = need(f.page); return [k, { c, s: need(f.scene).filter(u => !c.includes(u)), m: f.glb, i: f.img, r: f.raw }] }))
        const font = (...n: string[]) => n.map(q => { const f = Object.keys(ctx.bundle!).find(x => x.endsWith('.woff2') && x.startsWith('assets/' + q)); if (!f) throw new Error('no font ' + q); return f })
        const T = { ru: font('unbounded-cyrillic-', 'onest-cyrillic-wght', 'unbounded-latin-', 'onest-latin-wght'), uz: font('unbounded-latin-', 'onest-latin-wght', 'onest-latin-ext-wght') }, used = Object.fromEntries(Object.entries(MV).filter(([m]) => m.startsWith('city_') || Object.values(FIRST).some(f => f.glb?.includes(m))))
        const css = /<link rel="stylesheet"[^>]*>/.exec(html)?.[0]; if (!css) throw new Error('no style sheet')      // it stands after the opening drawing, so the drawing does not wait for it; the code of the site still does
        return html.replace(css, '').replace('</body>', () => `  ${css}\n</body>`).replace('<link rel="icon"', () => `<script>${ASK(F, used, T)}</script>\n  <link rel="icon"`)      // before the style sheet: a script after it would wait for it
      }
    }
  }
}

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
  plugins: [preact(), boot(), offline()],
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
