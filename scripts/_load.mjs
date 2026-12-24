// loads the site's TypeScript modules in node through vite
import { createServer } from 'vite'
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} }
export async function load(...paths) {
  const s = await createServer({ configFile: './vite.config.ts', cacheDir: 'node_modules/.vite-test', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true, include: [] } })
  const m = []; for (const p of paths) m.push(await s.ssrLoadModule(p))
  await s.close(); return m
}
