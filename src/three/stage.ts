import { AdditiveBlending, AnimationMixer, BufferAttribute, BufferGeometry, CanvasTexture, Color, DirectionalLight, DoubleSide, Fog, Group, HemisphereLight, LoopRepeat, Mesh, MeshBasicMaterial, MeshStandardMaterial, NeutralToneMapping, Object3D, PCFShadowMap, PerspectiveCamera, Points, PointsMaterial, RepeatWrapping, SRGBColorSpace, Scene, ShaderChunk, Vector3, WebGLRenderer, type Texture, type AnimationAction, type AnimationClip, type Material, type WebGLProgramParametersWithUniforms } from 'three'
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { clone as skinned } from 'three/examples/jsm/utils/SkeletonUtils.js'
import { AIR, blend, dome, NOISE, type Air, type AirName } from './air'
import { skin, skinOf } from './skin'
import { Bloom, DIM } from './bloom'

export const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches
export const weak = () => matchMedia('(pointer: coarse)').matches || (navigator.hardwareConcurrency ?? 8) <= 4
let gl: boolean | undefined
export function hasGL() { if (gl === undefined) { try { gl = !!document.createElement('canvas').getContext('webgl2') } catch { gl = false } if (!gl) document.documentElement.classList.add('nogl') } return gl }

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
const files = new Map<string, Promise<GLTF>>()
const bytes = new Map<string, Promise<ArrayBuffer>>()
const raw = (name: string) => { let p = bytes.get(name); if (!p) { p = fetch(`./models/${name}.glb?v=${__MV__[name]}`).then(r => { if (!r.ok) throw new Error(name + ' ' + r.status); return r.arrayBuffer() }); bytes.set(name, p); p.catch(() => bytes.delete(name)) } return p }
/** models that a scene needs a little later: they come over the line at the same time and not one after another */
export const order = (...n: string[]) => { for (const q of n) if (!files.has(q)) raw(q) }
export const gltf = (name: string) => { let p = files.get(name); if (!p) { p = raw(name).then(b => loader.parseAsync(b, './models/')); files.set(name, p); p.then(() => bytes.delete(name), () => files.delete(name)) } return p }

export interface Tag { el: HTMLElement; at: Vector3; on: boolean; /** pixels a label moves down so that two labels do not cover each other */ dy?: number; x?: number; y?: number; /** box of the label beside its point, the text it was measured for, the shift and the side it gave way to */ bb?: number[]; t?: string; s?: [number, number]; up?: boolean }

/* Glazed tiles reflect a bright horizon and three soft lamps. It is computed in the material: a prepared environment map costs half a second at the start and more work per pixel. */
if (!/flLamp/.test(ShaderChunk.lights_pars_begin)) {      // the dev server may run this file twice
ShaderChunk.lights_pars_begin += `
float flLamp( vec3 r, vec3 d, float a, float w ) { return smoothstep( cos( a + w ), cos( max( 0., a - w ) ), dot( r, d ) ) * a * a / ( ( a + w * .8 ) * ( a + w * .8 ) ); }`
ShaderChunk.lights_fragment_maps += `
#if defined( RE_IndirectSpecular ) && defined( STANDARD ) && ( NUM_HEMI_LIGHTS > 0 )
{ vec3 flR = transformDirectionByInverseViewMatrix( normalize( mix( reflect( - geometryViewDir, geometryNormal ), geometryNormal, pow2( material.roughness ) ) ), viewMatrix ); float flW = .035 + material.roughness * .8;
radiance += hemisphereLights[ 0 ].skyColor * RECIPROCAL_PI * ( .3 * exp( - flR.y * flR.y * 10. / ( 1. + 5. * material.roughness ) ) + 9. * flLamp( flR, vec3( - .494, .714, .494 ), .15, flW ) + 5. * flLamp( flR, vec3( .739, .538, .403 ), .16, flW ) + 2.6 * flLamp( flR, vec3( .174, .87, - .464 ), .2, flW ) ); }
#endif`
}

/** shared by all materials of one stage: time, growth out of the plate, wind, night */
export interface Uni { uT: { value: number }; uPop: { value: number }; uWind: { value: number }; uNight: { value: number }; uSkyA: { value: Color }; uSkyB: { value: Color }; uSkyC: { value: Color }; uCloud: { value: number }; uStars: { value: number }; /** height of the mountains on the horizon */ uHill: { value: number }; /** how far below the eye the ground ends: the mountains stand there */ uBase: { value: number } }
const HEAD = `uniform float uT,uPop,uWind;attribute vec3 _pop;attribute float _lag;varying vec3 vFl;\n`
/** the model grows thing by thing; leaves and cloth move in the wind */
const grow = (kind: string) => `
{ vec3 fp = vec3(_pop.x, _pop.z, -_pop.y); float ft = clamp((uPop - _lag) / .62, 0., 1.), f1 = ft - 1.; float fs = ft <= 0. ? 0. : 1. + 2.3 * f1 * f1 * f1 + 1.3 * f1 * f1;
${kind === 'leaf' ? 'float ip = 0.;\n#ifdef USE_INSTANCING\nip = instanceMatrix[3].x * 2.1 + instanceMatrix[3].z * 1.3;\n#endif\nfloat fh = max(0., transformed.y - fp.y), fw = sin(uT * 1.5 + ip + position.x * 1.7 + position.z * 1.3) + .45 * sin(uT * 3.3 + ip + position.x * 5. + position.y * 4.); transformed.x += fw * fh * uWind * .03; transformed.z += fw * fh * uWind * .014;' : ''}
${kind === 'cloth' ? 'if (fp.y > .45) { float fw = sin(uT * 2.6 + position.x * 7. + position.y * 5.) + .5 * sin(uT * 4.1 + position.x * 13.); transformed += normal * fw * uWind * .013; }' : ''}
transformed = fp + (transformed - fp) * fs; }
#ifdef USE_INSTANCING
vFl = (modelMatrix * instanceMatrix * vec4(transformed, 1.)).xyz;
#else
vFl = (modelMatrix * vec4(transformed, 1.)).xyz;
#endif`
/** what gives light at night (see bloom.ts); the rest and everything in the haze stays out of the glow */
const SHINE = /^(glow|led|fac|train|water|jet|lattice|screen|skin)/, dim = (f: string, shines: boolean) => f.replace('#include <dithering_fragment>', `#include <dithering_fragment>
#ifdef OPAQUE
gl_FragColor.a = ${shines ? '1.' : DIM};
#ifdef USE_FOG
gl_FragColor.a = min( gl_FragColor.a, 1. - .024 * step( .05, uNight ) * smoothstep( .3, .55, fogFactor ) );
#endif
#endif`)
/** gives the cached model its own materials with growth, wind, water, night light and stronger baked shade */
export function dress(root: Object3D, U: Uni, o: { cast?: boolean } = {}) {
  const mats = new Map<Material, MeshStandardMaterial>()
  root.traverse(ob => {
    const m = ob as Mesh; if (!m.isMesh || (m.material as Material).userData.fl) return; const src = m.material as MeshStandardMaterial, n = src.name, kind = /foliage|saxaul/.test(n) ? 'leaf' : /cloth|ikat/.test(n) ? 'cloth' : '', has = !!m.geometry.attributes._pop
    if (has && !m.userData.flat) { m.geometry = flat(m); m.userData.flat = true; m.position.set(0, 0, 0); m.quaternion.identity(); m.scale.setScalar(1); m.updateMatrix() }
    let k = mats.get(src); const sk = skinOf(n), water = /^water/.test(n), glow = /^glow/.test(n), win = /^lattice/.test(n)
    if (!k) {
      k = src.clone(); k.userData.fl = true; if (glow) { k.emissive = k.color.clone(); k.emissiveIntensity = .55 } if (water) { k.color.set('#19a5bd'); k.roughness = .16; k.vertexColors = false } if (sk === 'hill') k.fog = false; if (k.normalMap) k.normalScale.setScalar(/^side/.test(n) ? .3 : .6); if (k.map) k.map.anisotropy = 8; k.envMapIntensity = 1
      if (has) k.onBeforeCompile = (sh: WebGLProgramParametersWithUniforms) => {
        Object.assign(sh.uniforms, U); sh.vertexShader = HEAD + (water ? 'attribute vec2 _shore;varying vec2 vUv2;\n' : '') + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>' + grow(kind) + (water ? '\nvUv2 = _shore;' : ''))
        let f = 'uniform float uT,uCloud,uNight;varying vec3 vFl;\n' + NOISE + (water ? 'varying vec2 vUv2;\n' : '') + sh.fragmentShader
        f = f.replace('#include <aomap_fragment>', '#include <aomap_fragment>\n#ifdef USE_AOMAP\nreflectedLight.directDiffuse *= mix(1., ambientOcclusion, .42);\n#endif')
        if (kind === 'leaf') f = f.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= mix(vec3(.6, .74, .66), vec3(1.2, 1.14, .84), flNs(vFl.xz * 4.6 + vFl.y * 3.7) * .5 + flNs(vFl.xy * 12. + vFl.z * 7.) * .5);')
        if (!glow && !/^(led|hill|jet)$/.test(sk)) f = f.replace('#include <opaque_fragment>', '{ vec2 sp = (vFl.xz + vec2(.64, -.73) * vFl.y) * .085 + vec2(uT * .014, uT * .005); outgoingLight *= mix(vec3(1.), vec3(.6, .68, .83), smoothstep(.5, .72, flNs(sp) * .65 + flNs(sp * 2.6 + 5.) * .35) * uCloud * (1. - uNight) * .72); }\n#include <opaque_fragment>')
        if (win) f = f.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1., .66, .26) * uNight * 1.5 * (1. - smoothstep(.08, .4, diffuseColor.r));')
        if (glow) f = f.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= 1. + uNight * 3.;')
        sh.fragmentShader = dim(f, SHINE.test(n)); skin(sk, sh)
      }; else k.onBeforeCompile = sh => { sh.uniforms.uNight = U.uNight; sh.fragmentShader = 'uniform float uNight;\n' + dim(sh.fragmentShader, SHINE.test(n)) }
      if (water && /^Sea/.test(m.name)) k.defines = { ...k.defines, SHORE: '' }
      k.customProgramCacheKey = () => 'fl' + kind + (water ? 'w' + m.name.slice(0, 3) : '') + (win ? 'n' : '') + (glow ? 'g' : '') + sk + has + SHINE.test(n); mats.set(src, k)
    }
    m.material = k; m.castShadow = o.cast !== false && !water && !glow && !/^(led|pave|far|hill|jet|grass)$/.test(sk); m.receiveShadow = !glow && sk !== 'led'
    if (water && has && !m.geometry.attributes._shore) { const u = m.geometry.attributes.uv, c = m.geometry.attributes.position.count, a = new Float32Array(c * 2); if (u) for (let i = 0; i < c; i++) { a[i * 2] = u.getX(i); a[i * 2 + 1] = u.getY(i) } m.geometry.setAttribute('_shore', new BufferAttribute(a, 2)) }
  })
  return root
}
/** compressed positions are unpacked into the units of the model, because the growth needs them */
function flat(m: Mesh) {
  const g = m.geometry; if (g.userData.flat) return g.userData.flat as BufferGeometry; m.updateMatrix(); const out = g.clone(), p = g.attributes.position, v = new Vector3(), a = new Float32Array(p.count * 3)
  for (let i = 0; i < p.count; i++) v.fromBufferAttribute(p, i).applyMatrix4(m.matrix).toArray(a, i * 3); out.setAttribute('position', new BufferAttribute(a, 3)); out.boundingBox = null; out.boundingSphere = null; out.computeBoundingSphere(); out.boundingSphere!.radius *= 1.2; g.userData.flat = out; return out
}
/** how high the mountains stand on the horizon: the Tian Shan near Tashkent, the Zarafshan range near Samarkand, low hills near Navoi and Beruniy, a plain elsewhere */
export const HILL = { toshkent: .128, andijon: .15, navoiy: .075, beruniy: .06, buxoro: 0, xiva: 0, samarqand: .122, yangitosh: .135, moynoq: 0 }
/** mountains of the sky (air.ts) instead of modelled ones: h is their height, rim the distance where the ground ends */
export function peaks(root: Object3D, st: Stage, h: number, rim = 75) { root.traverse(q => { const m = q as Mesh; if (m.isMesh && /^farhill/.test((m.material as Material).name)) m.visible = false }); st.U.uHill.value = h; st.rim = rim }
/** round glows around the lamps, visible at night */
export function halos(root: Object3D, U: Uni) {
  const at = new Map<string, { s: Vector3; n: number; f: number }>(), v = new Vector3(); root.updateMatrixWorld(true)
  root.traverse(o => { const m = o as Mesh; if (!m.isMesh || !/^glow$/.test((m.material as Material).name)) return; const p = m.geometry.attributes.position, q = m.geometry.attributes._pop; if (!q) return; for (let i = 0; i < p.count; i++) { const k = q.getX(i).toFixed(2) + q.getY(i).toFixed(2) + m.parent!.name; const e = at.get(k) ?? { s: new Vector3(), n: 0, f: q.getZ(i) }; e.s.add(v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld)); e.n++; at.set(k, e) } })
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!, gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,214,140,.95)'); gr.addColorStop(.25, 'rgba(255,190,100,.4)'); gr.addColorStop(1, 'rgba(255,170,80,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64)
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array([...at.values()].flatMap(e => e.s.divideScalar(e.n).toArray())), 3)); const m = new PointsMaterial({ map: new CanvasTexture(c), size: 1.5, transparent: true, depthWrite: false, blending: AdditiveBlending, opacity: 0 }), P = new Points(g, m); P.userData.own = true; P.frustumCulled = false; P.visible = false
  const L = [...at.values()].filter(e => e.s.y < 1.75), lp: number[] = [], lu: number[] = [], li: number[] = []; L.forEach((e, i) => { const r = 1.15; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { lp.push(e.s.x + a * r, e.f + .045, e.s.z + b * r); lu.push((a + 1) / 2, (b + 1) / 2) } li.push(4 * i, 4 * i + 2, 4 * i + 1, 4 * i, 4 * i + 3, 4 * i + 2) })
  const q = new BufferGeometry(); q.setAttribute('position', new BufferAttribute(new Float32Array(lp), 3)); q.setAttribute('uv', new BufferAttribute(new Float32Array(lu), 2)); q.setIndex(li); const w = new MeshBasicMaterial({ map: m.map, transparent: true, depthWrite: false, blending: AdditiveBlending, opacity: 0 }), D = new Mesh(q, w); D.userData.own = true; D.frustumCulled = false; P.add(D)
  return { P, upd() { m.opacity = U.uNight.value * .8; w.opacity = U.uNight.value * .42; P.visible = m.opacity > .01 } }
}
/** One canvas with camera, light, tags in HTML and a loop that sleeps when nobody looks. */
export class Stage {
  scene = new Scene(); cam: PerspectiveCamera; ren: WebGLRenderer; box: HTMLElement; upd: ((dt: number, t: number) => void)[] = []; tags: Tag[] = []
  az = 0; azT = 0; /** a turn that a flight of the camera adds */ roam = 0; /** the part of the width on the right that a panel covers */ cover = 0; look = new Vector3(); pos = new Vector3(); fitW = 0; private raf = 0; private last = 0; private seen = true; private ro: ResizeObserver; private io: IntersectionObserver; private dead = false; private slow = false; sun: DirectionalLight; hemi: HemisphereLight; U: Uni = { uT: { value: 0 }, uPop: { value: 99 }, uWind: { value: 1 }, uNight: { value: 0 }, uSkyA: { value: new Color(AIR.day.a) }, uSkyB: { value: new Color(AIR.day.b) }, uSkyC: { value: new Color(AIR.day.c) }, uCloud: { value: 0 }, uStars: { value: 0 }, uHill: { value: 0 }, uBase: { value: .088 } }; night = 0; private dim = 0; private air?: Air; private airB: Air = AIR.night; private lag = 0; private ticks = 0; private dpr = 1; mx = 0; my = 0; private px = 0; private py = 0
  constructor(box: HTMLElement, o: { pos: [number, number, number]; look: [number, number, number]; fov: number; fitW?: number; turn?: number; shadow?: number; air?: AirName; /** the light that setNight(1) brings */ to?: AirName }) {
    this.box = box; const low = weak(); this.slow = low; if (import.meta.env.DEV) (globalThis as { __st?: Stage }).__st = this
    this.ren = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); this.ren.debug.checkShaderErrors = false /* asking the driver for its log costs a tenth of a second per material */; this.ren.outputColorSpace = SRGBColorSpace; this.ren.toneMapping = NeutralToneMapping; this.ren.toneMappingExposure = 1.02
    this.dpr = Math.min(devicePixelRatio || 1, low ? 1.6 : 2); this.ren.setPixelRatio(this.dpr); this.ren.shadowMap.enabled = true; this.ren.shadowMap.type = PCFShadowMap
    const cv = this.ren.domElement; cv.setAttribute('aria-hidden', 'true'); box.append(cv)
    this.cam = new PerspectiveCamera(o.fov, 1, .1, 200); this.pos.set(...o.pos); this.look.set(...o.look); this.fitW = o.fitW ?? 0
    this.scene.add(this.hemi = new HemisphereLight(0xf4f8ff, 0xe3d3b8, SKY)); const s = this.sun = new DirectionalLight(0xfff0d8, 2.7); s.position.set(-6, 11, 7); s.castShadow = true
    const R = o.shadow ?? 4.2; Object.assign(s.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: 1, far: 34 }); s.shadow.mapSize.set(low ? 1024 : 2048, low ? 1024 : 2048); s.shadow.bias = -.0006; s.shadow.normalBias = .03; s.shadow.radius = 3; this.scene.add(s, s.target)
    if (o.air) { this.air = AIR[o.air]; this.airB = AIR[o.to ?? 'night']; this.scene.add(dome(this.U as unknown as Record<string, { value: unknown }>)); this.scene.fog = new Fog(0xffffff, 17, 46); this.light(0) }
    this.ro = new ResizeObserver(() => this.size()); this.ro.observe(box); this.io = new IntersectionObserver(e => { this.seen = e[0].isIntersecting; if (this.seen) this.wake() }, { rootMargin: '80px' }); this.io.observe(box)
    if (o.turn) this.turnable(o.turn); this.size()
    if (!low && !still()) { const mv = (e: PointerEvent) => { this.mx = e.clientX / innerWidth * 2 - 1; this.my = e.clientY / innerHeight * 2 - 1 }; addEventListener('pointermove', mv, { passive: true }); this.off.push(() => removeEventListener('pointermove', mv)) }
  }
  /** materials are prepared in the background, so that the picture does not freeze when a model appears */
  async warm(o: Object3D) { try { for (const m of firsts(o)[1]) { this.ren.compile(m, this.cam, this.scene); await nap(); if (this.dead) return o } await this.ren.compileAsync(o, this.cam, this.scene); for (const p of [...this.ren.info.programs ?? []]) { if (this.dead) return o; const q = p as unknown as { flOk?: boolean; getUniforms(): unknown; getAttributes(): unknown }; if (q.flOk) continue; q.flOk = true; q.getUniforms(); q.getAttributes(); await nap() } } catch { /* it will be prepared while drawing */ } return o }
  /** 0 is a sunny day, 1 is a night with lamps */
  setNight(k: number, now = false) { this.night = k; if (now || still()) this.light(k); this.wake() }
  private evening?: Air
  /** 0 is the light chosen for this place, 1 is the deep night of a show */
  deepen(k: number) { const e = this.evening ??= this.airB, q = blend(e, AIR.night, k), H = (c: Color) => '#' + c.getHexString(); this.airB = { ...q, a: H(q.a), b: H(q.b), c: H(q.c), sun: H(q.sun), hemi: H(q.hemi), low: H(q.low) }; this.light(this.dim) }
  private light(k: number) {
    if (this.air) { const q = blend(this.air, this.airB, k), U = this.U; this.dim = k; U.uNight.value = q.lit; U.uSkyA.value.copy(q.a); U.uSkyB.value.copy(q.b); U.uSkyC.value.copy(q.c); U.uCloud.value = q.cloud; U.uStars.value = q.stars; this.sun.color.copy(q.sun); this.sun.intensity = q.sunI; this.sun.position.set(...q.at).add(this.sun.target.position); this.hemi.color.copy(q.hemi); this.hemi.groundColor.copy(q.low); this.hemi.intensity = q.hemiI; (this.scene.fog as Fog).color.copy(q.c); return }
    this.dim = this.U.uNight.value = k; const L = (a: number, b: number) => a + (b - a) * k; this.sun.intensity = L(2.7, .75); this.sun.color.set('#fff0d8').lerp(new Color('#8fb0ff'), k); this.hemi.intensity = L(SKY, .85); this.hemi.color.set('#f4f8ff').lerp(new Color('#7d97ef'), k); this.hemi.groundColor.set('#e3d3b8').lerp(new Color('#3a3f86'), k);
  }
  /** things grow out of the plate one after another; the shadows come when everything stands */
  pop() { const q = still(); this.U.uPop.value = q ? 99 : 0; this.sun.shadow.intensity = q ? 1 : 0; this.wake() }
  size() {
    const w = this.box.clientWidth, h = this.box.clientHeight; if (!w || !h) return
    this.ren.setPixelRatio(Math.min(this.dpr, Math.sqrt(3.6e6 / (w * h)))); this.ren.setSize(w, h, false); this.cam.aspect = w / h; if (this.cover) this.cam.setViewOffset(w, h, w * this.cover / 2, 0, w, h); else if (this.cam.view) this.cam.clearViewOffset(); this.onSize?.(w, h); this.cam.updateProjectionMatrix(); this.wake()
  }
  /** horizontal drag turns the model, vertical drag still scrolls the page */
  private turnable(max: number) {
    const el = this.box; let x0 = 0, a0 = 0, on = false; el.style.touchAction = 'pan-y'; el.style.cursor = 'grab'
    el.addEventListener('pointerdown', e => { if ((e.target as HTMLElement).closest('button,input,a')) return; on = true; x0 = e.clientX; a0 = this.azT; el.style.cursor = 'grabbing' })
    const mv = (e: PointerEvent) => { if (on) { this.azT = Math.max(-max, Math.min(max, a0 - (e.clientX - x0) * .006)); this.wake() } }, up = () => { on = false; el.style.cursor = 'grab' }
    addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up); this.off.push(() => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up) })
  }
  off: (() => void)[] = []; onSize?: (w: number, h: number) => void
  private held = true
  /** everything is in its place: the materials are prepared in the background, then the first picture is drawn. When the device could not build one of them, the caller keeps its drawing instead of a broken scene */
  async start() {
    await this.warm(this.scene); await this.touch(this.scene); const gl = this.ren.getContext()
    if (!this.dead && this.ren.info.programs?.some(p => !gl.getProgramParameter((p as unknown as { program: WebGLProgram }).program, gl.LINK_STATUS))) { this.dispose(); throw new Error('this device cannot draw the scene') }
    this.held = false; this.wake()
  }
  /** every material is drawn once before the show, one at a time: the driver gets its work in small pieces and the page does not freeze */
  async touch(root: Object3D) {
    const [L, first] = firsts(root), cull = first.map(m => m.frustumCulled)
    L.forEach(m => { m.visible = false }); let n = 0; for (const m of first) { m.visible = true; m.frustumCulled = false; if (this.held) { this.frame(); await (++n % 7 ? nap() : this.idle()) } else await frame(); if (this.dead) return; m.visible = false } if (this.held) await this.idle(); first.forEach((m, i) => { m.frustumCulled = cull[i] }); L.forEach(m => { m.visible = true })
  }
  private idle() {
    const gl = this.ren.getContext() as WebGL2RenderingContext, s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); const t0 = performance.now()
    return new Promise<void>(r => { const q = () => { if (this.dead || !s || performance.now() - t0 > 700 || gl.getSyncParameter(s, gl.SYNC_STATUS) === gl.SIGNALED) { if (s && !this.dead) gl.deleteSync(s); r() } else setTimeout(q, 6) }; setTimeout(q, 1) })
  }
  wake() { if (!this.raf && !this.dead && !this.held) { this.last = performance.now(); this.raf = requestAnimationFrame(this.tick) } }
  private tick = (now: number) => {
    this.raf = 0; if (this.dead || !this.seen || document.hidden) { if (!this.dead && document.hidden) addEventListener('visibilitychange', () => this.wake(), { once: true }); return }
    if (this.slow && now - this.last < 28) { this.raf = requestAnimationFrame(this.tick); return }
    const win = document.querySelector('dialog[open]'); if (win && !win.contains(this.box)) { this.last = now; this.raf = requestAnimationFrame(this.tick); return }      /* a window covers the page: the scene behind it rests */
    this.raf = -1 /* wake() called by a move of this very frame must not start a second loop */; const raw = now - this.last, dt = Math.min(.05, raw / 1000); this.last = now; const U = this.U; if (!still()) U.uT.value = (U.uT.value + dt) % 6000; if (U.uPop.value < 90) { U.uPop.value += dt; this.sun.shadow.intensity = Math.max(0, Math.min(1, (U.uPop.value - 2.6) / 1.6)); if (U.uPop.value > 6) U.uPop.value = 99 }
    if (Math.abs(this.dim - this.night) > .002) this.light(this.dim + (this.night - this.dim) * Math.min(1, dt * 2.2))
    for (const f of this.upd) f(dt, now / 1000); this.px += (this.mx - this.px) * Math.min(1, dt * 3); this.py += (this.my - this.py) * Math.min(1, dt * 3); this.care(raw)
    this.az += (this.azT - this.az) * Math.min(1, dt * 9); this.frame(); this.raf = requestAnimationFrame(this.tick)
  }
  /** a slow device gets fewer pixels, and then no shadows */
  private care(ms: number) {
    if (ms > 400 || document.hidden) return; this.lag += ms; if (++this.ticks < 45) return; const a = this.lag / this.ticks; this.lag = this.ticks = 0
    if (a > (this.slow ? 46 : 34)) { if (this.shine && this.bloom) { this.shine = false; this.bloom.dispose(); this.bloom = undefined } else if (this.dpr > 1) { this.dpr = Math.max(1, this.dpr * .78); this.size() } else if (this.ren.shadowMap.enabled && a > 60) { this.ren.shadowMap.enabled = false; this.scene.traverse(o => { const m = (o as Mesh).material as Material | undefined; if (m && 'needsUpdate' in m) m.needsUpdate = true }) } }
  }
  /** how strongly the view follows the mouse */
  sway = .05
  private d = new Vector3()
  /** lamps and screens glow at night; phones and slow computers do without it */
  shine = !weak(); /** how strong lamps and screens glow at night */ glow = 1; /** the ground ends at this distance */ rim = 75; private bloom?: Bloom
  frame() {
    const d = this.d.copy(this.pos).sub(this.look); const need = this.fitW ? this.fitW / (2 * Math.tan(this.cam.fov * Math.PI / 360) * this.cam.aspect * (1 - this.cover)) : 0; if (need > d.length()) d.setLength(need)
    d.applyAxisAngle(UP, this.az + this.roam - this.px * this.sway); d.y += this.py * this.sway * 6; this.cam.position.copy(this.look).add(d); this.cam.lookAt(this.look); this.U.uBase.value = Math.max(.004, this.cam.position.y / this.rim); this.ren.render(this.scene, this.cam)
    const lit = this.shine && !this.held ? Math.min(1, (this.U.uNight.value - .1) / .6) * this.glow : 0; if (lit > 0) (this.bloom ??= new Bloom()).draw(this.ren, lit)
    const w = this.box.clientWidth, h = this.box.clientHeight
    for (const g of this.tags) { const v = this.d.copy(g.at).project(this.cam); g.x = (v.x + 1) / 2 * w; g.y = (1 - v.y) / 2 * h + (g.dy ?? 0); g.el.style.opacity = g.on && v.z < 1 ? '1' : '0' }
    if (this.apart.length) this.spread(w); for (const g of this.tags) g.el.style.transform = `translate(${(g.x! + (g.s?.[0] ?? 0)).toFixed(1)}px,${(g.y! + (g.s?.[1] ?? 0)).toFixed(1)}px)`
  }
  /** labels that keep clear of each other and of the left and right edge, the most important first */
  apart: Tag[] = []
  private spread(w: number) {
    const put: number[][] = [], G = 4
    for (const g of this.apart) {
      const el = g.el.firstElementChild as HTMLElement, key = el.textContent + g.el.className; if (!g.on) { g.s = undefined; continue }
      if (g.t !== key) { const a = el.getBoundingClientRect(), o = g.el.getBoundingClientRect(); g.bb = [a.left - o.left, a.top - o.top, a.width, a.height]; g.t = a.width ? key : undefined } const [l, t, bw, bh] = g.bb!; if (!bw) continue
      let x = g.x! + l, y = g.y! + t, n = 0; if (g.x! > 0 && g.x! < w) x = Math.max(6, Math.min(w - bw - 6, x))
      for (; n < 6; n++) { const q = put.find(q => x < q[0] + q[2] + G && q[0] < x + bw + G && y < q[1] + q[3] + G && q[1] < y + bh + G); if (!q) break; if (!n) g.up ??= y + bh / 2 < q[1] + q[3] / 2; y = g.up ? q[1] - bh - G - 1 : q[1] + q[3] + G + 1 }
      if (!n) g.up = undefined; put.push([x, y, bw, bh]); const dx = x - g.x! - l, dy = y - g.y! - t; if (!g.s || still()) g.s = [dx, dy]; else { g.s[0] += (dx - g.s[0]) * .16; g.s[1] += (dy - g.s[1]) * .16 }
    }
  }
  tag(cls: string) { const el = document.createElement('div'); el.className = 'tag3 ' + cls; const i = document.createElement('span'); el.append(i); this.box.append(el); const g: Tag & { set(s: string): void } = { el, at: new Vector3(), on: true, set: s => { if (i.textContent !== s) i.textContent = s } }; this.tags.push(g); return g }
  dispose() {
    this.dead = true; this.bloom?.dispose(); cancelAnimationFrame(this.raf); this.ro.disconnect(); this.io.disconnect(); this.off.forEach(f => f()); this.tags.forEach(g => g.el.remove())
    this.scene.traverse(o => { const m = o as Mesh; if (m.isMesh && m.userData.own) { m.geometry.dispose(); (m.material as Material).dispose?.() } }); this.ren.dispose(); this.ren.forceContextLoss(); this.ren.domElement.remove()
  }
}
const UP = new Vector3(0, 1, 0), SKY = 2.55
const nap = () => new Promise<void>(r => setTimeout(r, 0)), frame = () => new Promise<void>(r => { let ok = false; const go = () => { if (!ok) { ok = true; r() } }; requestAnimationFrame(go); setTimeout(go, 120) })
/** all visible things with a material, and one thing for every kind of material */
function firsts(root: Object3D): [Mesh[], Mesh[]] {
  const L: Mesh[] = [], seen = new Set<string>(); root.traverse(o => { const m = o as Mesh; if (m.material && m.visible && !m.children.length) L.push(m) })
  return [L, L.filter(m => { const q = m.material as Material, k = (q.type === 'SpriteMaterial' ? q.type : q.uuid) + ((m as unknown as { isInstancedMesh?: boolean }).isInstancedMesh ? 'i' : '') + m.castShadow; return seen.has(k) ? false : !!seen.add(k) })]
}
/** heroes and people carry a soft light of their own: faces can be read in the evening too */
const SOFT = new WeakMap<Uni, Map<Material, MeshStandardMaterial>>()
export function soft(root: Object3D, U: Uni, k = .36) {
  const mats = SOFT.get(U) ?? new Map<Material, MeshStandardMaterial>(); SOFT.set(U, mats)
  root.traverse(o => {
    const m = o as Mesh, src = m.material as MeshStandardMaterial; if (!m.isMesh || !src.isMeshStandardMaterial || src.userData.soft || src.userData.fl) return; let q = mats.get(src)
    if (!q) { q = src.clone(); q.userData.soft = true; q.onBeforeCompile = sh => { sh.uniforms.uNight = U.uNight; sh.fragmentShader = 'uniform float uNight;\n' + dim(sh.fragmentShader, false).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * uNight * ${k.toFixed(2)};`) }; q.customProgramCacheKey = () => 'soft' + k; mats.set(src, q) }
    m.material = q
  })
}
export const shade = (o: Object3D, cast = true) => { o.traverse(m => { if ((m as Mesh).isMesh) { m.castShadow = cast; m.receiveShadow = true } }); return o }

/** play: a move that repeats; once: a short move, after it the last repeated one goes on */
export interface Hero3 { root: Object3D; play(n: string, fade?: number): void; once(n: string, reps?: number): void; busy(): boolean; speed(v: number): void; mix: AnimationMixer; map?: Texture }
export async function hero(name: 'iks' | 'igrek', st: Stage, scale: number, /** light of its own at night */ own = 0): Promise<Hero3> {
  const g = await gltf(name), root = new Group(), body = skinned(g.scene); root.add(body); body.scale.setScalar(scale); shade(root); let map: Texture | undefined; body.traverse(o => { const m = o as Mesh; if (m.isMesh) { m.frustumCulled = false; map ??= (m.material as MeshStandardMaterial).map ?? undefined } }); soft(root, st.U, own); const mix = new AnimationMixer(body); const A: Record<string, AnimationAction> = {}
  g.animations.forEach((c: AnimationClip) => { A[c.name] = mix.clipAction(c); A[c.name].setLoop(LoopRepeat, Infinity) }); let cur = '', back = '', left = 0
  const to = (n: string, fade: number) => { if (cur === n || !A[n]) return; const a = A[n]; a.reset().play(); if (cur) A[cur].crossFadeTo(a, fade, false); cur = n }
  st.upd.push(dt => { mix.update(dt); if (left > 0 && (left -= dt) <= 0) to(back, .3) })
  return { root, mix, map, speed: v => { mix.timeScale = v }, busy: () => left > 0, play(n, fade = .25) { back = n; if (left <= 0) to(n, fade) }, once(n, reps = 1) { if (!A[n] || left > 0) return; back ||= cur; mix.timeScale = 1; left = A[n].getClip().duration * reps - .25; to(n, .2) } }
}

/** Tube that is rebuilt in place: used for graphs in space. */
export class Line3 {
  mesh: Mesh; private n: number; private k: number; private pos: BufferAttribute; private nor: BufferAttribute
  constructor(n: number, public r: number, color: string, k = 8, glow = 0) {
    this.n = n; this.k = k; const g = new BufferGeometry(), ix: number[] = []; this.pos = new BufferAttribute(new Float32Array((n * k + 2) * 3), 3); this.nor = new BufferAttribute(new Float32Array((n * k + 2) * 3), 3); g.setAttribute('position', this.pos); g.setAttribute('normal', this.nor)
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < k; j++) { const a = i * k + j, b = i * k + (j + 1) % k; ix.push(a, a + k, b, b, a + k, b + k) }
    for (let j = 0; j < k; j++) { ix.push(n * k, j, (j + 1) % k, n * k + 1, (n - 1) * k + (j + 1) % k, (n - 1) * k + j) } g.setIndex(ix)
    this.mesh = new Mesh(g, new MeshStandardMaterial({ color, roughness: .62, side: DoubleSide, emissive: new Color(color), emissiveIntensity: glow })); this.mesh.castShadow = true; this.mesh.frustumCulled = false; this.mesh.userData.own = true
  }
  /** points of a flat curve in the plane z = const */
  set(p: (t: number) => [number, number, number]) {
    const { n, k, r } = this; const P: [number, number, number][] = []; for (let i = 0; i < n; i++) P.push(p(i / (n - 1)))
    for (let i = 0; i < n; i++) {
      const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], c = P[i]; let tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2]; const l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l
      let ux = -ty, uy = tx; const ul = Math.hypot(ux, uy) || 1; ux /= ul; uy /= ul; const wx = -tz * uy, wy = tz * ux, wz = tx * uy - ty * ux
      for (let j = 0; j < k; j++) { const q = j / k * Math.PI * 2, s = Math.sin(q), h = Math.cos(q); const nx = ux * h + wx * s, ny = uy * h + wy * s, nz = wz * s; this.nor.setXYZ(i * k + j, nx, ny, nz); this.pos.setXYZ(i * k + j, c[0] + nx * r, c[1] + ny * r, c[2] + nz * r) }
    }
    this.pos.setXYZ(n * k, ...P[0]); this.pos.setXYZ(n * k + 1, ...P[n - 1]); this.nor.setXYZ(n * k, -1, 0, 0); this.nor.setXYZ(n * k + 1, 1, 0, 0); this.pos.needsUpdate = this.nor.needsUpdate = true
  }
}
export const ease = (a: number, b: number, dt: number, k = 7) => Math.abs(b - a) < 1e-4 ? b : a + (b - a) * Math.min(1, dt * k)

/** a strip of carpet in the colour of a graph; the side of the pattern is as long as the strip is wide */
export function weave(c: string) {
  const k = document.createElement('canvas'); k.width = k.height = 128; const x = k.getContext('2d')!, D = (r: number, f: string) => { x.fillStyle = f; x.beginPath(); x.moveTo(64 - r, 64); x.lineTo(64, 64 - r); x.lineTo(64 + r, 64); x.lineTo(64, 64 + r); x.fill() }
  x.fillStyle = c; x.fillRect(0, 0, 128, 128); x.fillStyle = '#fff'; x.fillRect(0, 9, 128, 6); x.fillRect(0, 113, 128, 6); D(46, '#fff'); D(34, c); D(18, '#ffd75e'); x.fillStyle = '#ffffffb0'; for (const a of [0, 128]) { x.beginPath(); x.moveTo(a - 14, 64); x.lineTo(a, 50); x.lineTo(a + 14, 64); x.lineTo(a, 78); x.fill() }
  const t = new CanvasTexture(k); t.colorSpace = SRGBColorSpace; t.wrapS = RepeatWrapping; t.anisotropy = 8; return t
}
