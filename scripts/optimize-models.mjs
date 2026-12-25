// node scripts/optimize-models.mjs IN_DIR OUT_DIR [name-part] : WebP textures + meshopt; node names, clips and the _POP/_LAG attributes are kept
import { NodeIO, Logger } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { dedup, prune, weld, meshopt, resample } from '@gltf-transform/functions'
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer'
import sharp from 'sharp'
import { readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
const [src, out, part = ''] = process.argv.slice(2)
await MeshoptEncoder.ready; await MeshoptDecoder.ready
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder })
/** size and quality by the role of the picture */
const SMALL = [[/^world_map/, 2560, 78], [/^fl_shade/, 1024, 62], [/_n$/, 128, 84], [/^minaret/, 512, 84], [/./, 256, 82]], RULE = [[/^fl_shade/, 1536, 66], [/^ground_/, 1024, 80], [/^plate_/, 720, 82], [/^minaret/, 1024, 86], [/_n$/, 256, 86], [/^(ikat|girih|tiles|bannai|brick)/, 448, 82], [/./, 320, 84]]
async function shrink(doc, rule) {
  await Promise.all(doc.getRoot().listTextures().map(async t => { const [, s, q] = rule.find(r => r[0].test(t.getName())); const b = await sharp(Buffer.from(t.getImage())).resize(s, s, { fit: 'inside', withoutEnlargement: true }).removeAlpha().webp({ quality: q, effort: 6 }).toBuffer(); t.setImage(new Uint8Array(b)).setMimeType('image/webp').setURI('') }))
  doc.createExtension(ALL_EXTENSIONS.find(e => e.EXTENSION_NAME === 'EXT_texture_webp')).setRequired(true)
}
await Promise.all(readdirSync(src).filter(f => f.endsWith('.glb') && f.includes(part)).map(async f => {
  const doc = await io.read(join(src, f)); doc.setLogger(new Logger(Logger.Verbosity.ERROR))
  for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) if (/^(fac|solar)/.test(p.getMaterial()?.getName() ?? '')) { p.setAttribute('_FAC', p.getAttribute('TEXCOORD_0')); p.setAttribute('TEXCOORD_0', null) }      // columns and floors of a facade: a number of our own, so nothing throws it away
  await doc.transform(dedup({ keepUniqueNames: true }), resample(), prune({ keepLeaves: true }), weld()); await shrink(doc, f.startsWith('world') ? SMALL : RULE); await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'high' }))
  await io.write(join(out, f), doc); const R = doc.getRoot()
  console.log(f, Math.round(statSync(join(src, f)).size / 1024), '->', Math.round(statSync(join(out, f)).size / 1024), 'KB', R.listMeshes().length, 'meshes', R.listMaterials().length, 'materials', R.listTextures().map(t => t.getName().slice(0, 12) + ' ' + Math.round(t.getImage().byteLength / 1024)).join(', '), R.listAnimations().map(a => a.getName()).join(','))
  if (process.env.V) console.log('  ', R.listMeshes().map(m => m.listPrimitives()[0].listSemantics().join('+')).join(' | '))
}))
