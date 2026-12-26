import { AdditiveBlending, CanvasTexture, CircleGeometry, Color, Group, LinearMipmapLinearFilter, Mesh, PlaneGeometry, PointLight, ShaderMaterial, SRGBColorSpace, Vector3, type Fog } from 'three'
import { Lights } from './glow'
import { Stage, dress, ease, gltf, hero, shade, still } from './stage'

/** The evening square: the pattern of the pupil shines on the round screen of a modern portal and in the polished stones before it.
 *  The screen is made of small lamps; a new pattern comes as a wave from the middle; `turn` checks the symmetry. The model: blender/nx_lab.py */
export interface FacadeApi { show(svg: string): void; turn(deg: number): Promise<void>; dispose(): void }
const R = 2.6, CY = 3.5, CZ = .262, EYE = 2.3, FOV = 26, SIZE = 1024
const LED = `uniform sampler2D uA, uB; uniform float uK, uT, uAng;
vec3 pic( vec2 p, float bias ) { float c = cos( uAng ), s = sin( uAng ); p = vec2( p.x * c - p.y * s, p.x * s + p.y * c ); vec2 uv = p * .5 * ${(204 / 208).toFixed(4)} + .5; float d = length( p ), w = uK * 1.35; vec3 a = texture2D( uA, uv, bias ).rgb, b = texture2D( uB, uv, bias ).rgb; return mix( a, b, smoothstep( w, w - .12, d ) ) + vec3( .5, .75, 1. ) * smoothstep( .1, 0., abs( d - w + .06 ) ) * step( uK, .985 ) * .9; }`

export async function mountFacade(box: HTMLElement): Promise<FacadeApi> {
  const calm = still(), [g, folk] = await Promise.all([gltf('facade'), gltf('folk')]), st = new Stage(box, { pos: [0, EYE, 22], look: [0, EYE, 0], fov: FOV, turn: .42, shadow: 9, air: 'night' }); st.sway = .03; const fog = st.scene.fog as Fog; fog.near = 24; fog.far = 90; st.setNight(1, true)
  const root = g.scene.clone(true); dress(root, st.U); st.scene.add(root); root.traverse(o => { if (o.name === 'Far') o.traverse(m => { m.castShadow = false }) })
  st.onSize = (w, h) => { const H = Math.max(9, 7.8 / (w / h)), px = h / H; st.pos.z = H / (2 * Math.tan(FOV * Math.PI / 360)); st.cam.setViewOffset(w, h, 0, -(H / 2 - .72 - EYE) * px, w, h); st.cam.near = 3; st.cam.far = 140 }

  const sheet = () => { const c = document.createElement('canvas'); c.width = c.height = SIZE; const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 4; t.minFilter = LinearMipmapLinearFilter; t.generateMipmaps = true; return { c, x: c.getContext('2d', { willReadFrequently: false })!, t } }, S = [sheet(), sheet()], tiny = document.createElement('canvas'); tiny.width = tiny.height = 1; const tx = tiny.getContext('2d', { willReadFrequently: true })!
  const U = { uA: { value: S[0].t }, uB: { value: S[1].t }, uK: { value: 1 }, uT: st.U.uT as { value: number }, uAng: { value: 0 } }
  const lamp = new Mesh(new CircleGeometry(R, 96), new ShaderMaterial({ uniforms: U, vertexShader: 'varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }', fragmentShader: `${LED} varying vec2 vP;
void main() { float n = 27.; vec2 g = vP * n, f = fract( g ) - .5; float w = max( fwidth( g.x ), fwidth( g.y ) ), far = smoothstep( .22, .6, w ), m = mix( smoothstep( .5, .3, length( f ) ) * 1.35, .86, far ); vec2 q = mix( ( floor( g ) + .5 ) / n, vP, far ) / ${R.toFixed(2)}; vec3 c = pic( q, 0. ); c = c * ( .2 + 1.02 * m ) * ( .96 + .04 * sin( uT * 1.7 + vP.y * 1.4 ) ); gl_FragColor = vec4( c, 1. );
#include <colorspace_fragment>
}`, toneMapped: false })); lamp.position.set(0, CY, CZ); lamp.userData.own = true; st.scene.add(lamp)
  /* the stones show the screen: the ray from the eye is thrown back up to its plane (the picture is moved down to the stairs, else only the feet of the square would see it) */
  const fl = new PlaneGeometry(18, 8.4); fl.rotateX(-Math.PI / 2); const wet = new Mesh(fl, new ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: AdditiveBlending, vertexShader: 'varying vec3 vW; void main() { vec4 p = modelMatrix * vec4( position, 1. ); vW = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }', fragmentShader: `${LED} varying vec3 vW;
void main() { vec3 d = normalize( vW - cameraPosition ); float t = ( ${CZ.toFixed(3)} - vW.z ) / d.z; vec2 h = vec2( vW.x + d.x * t, vW.y - d.y * t ) - vec2( 0., ${(R + .12).toFixed(2)} ); h.x += .05 * sin( vW.z * 9. ); float r = length( h ) / ${R.toFixed(2)}; vec3 c = pic( h / ${R.toFixed(2)}, 3.6 ) * smoothstep( 1.06, .9, r ); gl_FragColor = vec4( c * .5 * smoothstep( 9.2, 2., vW.z ), 1. );
#include <colorspace_fragment>
}`, toneMapped: false })); wet.position.set(0, .02, 5.2); wet.userData.own = true; wet.renderOrder = 2; st.scene.add(wet)
  const shine = [new PointLight('#ffffff', 22, 12, 1.5), new PointLight('#e6edff', 5, 6, 1.6)]; shine[0].position.set(0, 3.2, 2.6); shine[1].position.set(-2.6, 2.4, 6.4); st.scene.add(...shine); const tone = new Color('#7fb0ff')

  /* those who came to look */
  const crowd: [string, number, number, number][] = [['qiz', 1.15, 4.3, .2], ['talaba', 1.95, 4.0, .35], ['opa', 3.1, 4.5, .5], ['bola', 2.55, 5.2, .4], ['gitarachi', -3.35, 4.0, -.45]], P = crowd.map(([k, x, z, a]) => { const o = new Group(), b = folk.scene.getObjectByName(k)!.clone(true); b.position.set(0, 0, 0); b.rotation.set(0, 0, 0); o.add(shade(b)); o.scale.setScalar(.62); o.position.set(x, 0, z); o.rotation.y = Math.PI + a; st.scene.add(o); return o })
  const iks = await hero('iks', st, .8); iks.root.position.set(-1.9, 0, 4.4); iks.root.rotation.y = Math.PI / 2 - .55; iks.play('Idle'); if (calm) iks.speed(0); st.scene.add(iks.root)

  const mark = new Lights(2, st.scene, st); let ang = 0, to = 0, from = 0, k = 1, busy = false, queue = '', key = '', done: (() => void) | null = null; const v = new Vector3()
  const ease3 = (x: number) => x * x * (3 - 2 * x)
  st.upd.push((dt, t) => {
    if (U.uK.value < 1) U.uK.value = calm ? 1 : Math.min(1, U.uK.value + dt * 1.15)
    if (k < 1) { k = calm ? 1 : Math.min(1, k + dt / 1.9); ang = from + (to - from) * ease3(k); if (k >= 1) { done?.(); done = null } }
    U.uAng.value = ang; const on = k < 1 || to !== 0 ? 1 : 0; for (let i = 0; i < 2; i++) { const a = Math.PI / 2 - (i ? ang : 0); v.set(Math.cos(a) * (R + .13), CY + Math.sin(a) * (R + .13), CZ + .1); mark.put(i, v.x, v.y, v.z, i ? '#ffe14a' : '#ff5a47', on * (i ? 1.6 : 1.1), i ? .95 : .7) } mark.done()
    shine[0].color.lerp(tone, Math.min(1, dt * 3)); if (!calm) P.forEach((o, i) => { o.position.y = U.uK.value < 1 || k < 1 ? .07 * Math.abs(Math.sin(t * 7 + i * 1.3)) : ease(o.position.y, 0, dt, 8) })
  })
  const load = async (svg: string) => {
    if (busy) { queue = svg; return } busy = true
    const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); await im.decode().catch(() => null)
    const big = svg.length - key.length > 900 || key.length - svg.length > 900 || !key; key = svg; const [a, b] = S; if (big) { a.x.drawImage(b.c, 0, 0); a.t.needsUpdate = true; U.uK.value = 0; if (!calm && !iks.busy()) iks.once('Joy') }
    b.x.clearRect(0, 0, SIZE, SIZE); if (im.width) b.x.drawImage(im, 0, 0, SIZE, SIZE); b.t.needsUpdate = true; tx.drawImage(b.c, 0, 0, 1, 1); const d = tx.getImageData(0, 0, 1, 1).data; tone.setRGB(d[0] / 255, d[1] / 255, d[2] / 255, SRGBColorSpace).lerp(new Color('#cfe0ff'), .35); st.wake(); busy = false; if (queue) { const q = queue; queue = ''; void load(q) }
  }
  st.size(); await st.start()
  return { show: s => { void load(s) }, turn: deg => new Promise<void>(r => { done?.(); from = 0; ang = 0; to = deg * Math.PI / 180; k = 0; st.wake(); done = () => { setTimeout(() => { if (k >= 1) { to = 0; ang = 0; from = 0 } r() }, calm ? 0 : 700) } }), dispose() { S.forEach(s => s.t.dispose()); st.dispose() } }
}
