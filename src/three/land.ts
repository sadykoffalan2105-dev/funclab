import { BufferAttribute, BufferGeometry, Color, DataTexture, DoubleSide, LinearFilter, LinearMipmapLinearFilter, Mesh, NoColorSpace, PlaneGeometry, RedFormat, RepeatWrapping, SRGBColorSpace, ShaderMaterial, ShadowMaterial, Texture, Vector3, type IUniform, type Vector4 } from 'three'
import type { Uni } from './stage'

/** The land from above: a real picture on a relief that bends away like the globe, with air at the horizon, clouds, water that glitters and lights at night. Pictures and relief are made by blender/land */
export const BEND = { x: .4, y: -1.2, a: .0075, b: .0175 }, drop = (x: number, y: number) => BEND.a * (x - BEND.x) ** 2 + BEND.b * (y - BEND.y) ** 2
/** the sun of the painted shadows */
export const SUN: [number, number, number] = [-8, 6.4, 3.4]

const got = new Map<string, Promise<Blob>>(), blob = (name: string) => { let p = got.get(name); if (!p) { p = fetch(`./img/${name}.webp`).then(r => { if (!r.ok) throw new Error(name + ' ' + r.status); return r.blob() }); got.set(name, p); p.catch(() => got.delete(name)) } return p }
/** the painted pictures of the land come at the same time as its relief */
export const paint = (small: boolean) => { for (const n of [small ? 'land_s' : 'land', 'land_far', 'land_night', 'land_data']) blob(n) }
const pic = async (name: string, srgb = true) => {
  const b = await blob(name); let im: ImageBitmap | HTMLImageElement
  try { im = await createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }) } catch { im = new Image(); im.src = URL.createObjectURL(b); await im.decode() }
  const t = new Texture(im as unknown as HTMLImageElement); t.flipY = false; t.colorSpace = srgb ? SRGBColorSpace : NoColorSpace; t.anisotropy = 8; t.minFilter = LinearMipmapLinearFilter; t.needsUpdate = true; return t
}
/** soft noise that repeats without a seam: clouds, their shadows, glitter */
function mist(n = 256) {
  const a = new Float32Array(n * n); let s = 7; const rnd = () => (s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9e3779b9 | 0, (s ^ s >>> 13) >>> 0) / 4294967296; let amp = 1, all = 0
  for (let p = 4; p <= 128; p *= 2) { const g = Float32Array.from({ length: p * p }, rnd), k = p / n; for (let j = 0; j < n; j++) { const y = j * k, b = y | 0, v = y - b, fv = v * v * (3 - 2 * v), r0 = b * p, r1 = (b + 1) % p * p; for (let i = 0; i < n; i++) { const x = i * k, c = x | 0, u = x - c, fu = u * u * (3 - 2 * u), d = (c + 1) % p; a[j * n + i] += amp * ((g[r0 + c] * (1 - fu) + g[r0 + d] * fu) * (1 - fv) + (g[r1 + c] * (1 - fu) + g[r1 + d] * fu) * fv) } } all += amp; amp *= .56 }
  const t = new DataTexture(Uint8Array.from(a, q => Math.max(0, Math.min(255, (q / all - .5) * 340 + 127))), n, n, RedFormat); t.wrapS = t.wrapT = RepeatWrapping; t.magFilter = LinearFilter; t.minFilter = LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t
}

const AIR_GL = `
uniform float uT, uNight, uIn; uniform sampler2D tFog, tData;
const vec3 HAZE = vec3( .50, .70, .96 );
vec3 flHaze() { return mix( HAZE, vec3( .035, .07, .2 ), uNight ); }
/** how far a place lies inside the country (minus: outside), up to half a unit */
float flBorder( vec2 p ) { vec2 u = vec2( ( p.x + 10. ) / 20.4, ( 6.8 - p.y ) / 13.6 ); float i = step( 0., u.x ) * step( u.x, 1. ) * step( 0., u.y ) * step( u.y, 1. ); return mix( -.5, texture2D( tData, u ).r - .5, i ); }
float flCloud( vec2 p ) { vec2 q = p * .052 + vec2( uT * .0012, uT * .0003 ); float w = texture2D( tFog, q * 2.3 ).r - .5; return texture2D( tFog, q + w * .045 ).r * .66 + texture2D( tFog, q * 3.7 + .37 + w * .05 ).r * .24 + texture2D( tFog, q * 11. ).r * .1; }
float flEdge( vec2 p ) { return smoothstep( 0., 4.5, min( min( p.x + 19.4, 20.2 - p.x ), min( p.y + 10.4, 11.8 - p.y ) ) ); }
`
/** the depth of space, the air above the horizon, and the far ground beyond the painted land. The ray and the bent ground are solved exactly, so the glow follows the horizon at any place of the camera */
function space(U: Record<string, IUniform>) {
  const g = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3))
  const m = new Mesh(g, new ShaderMaterial({ depthWrite: false, depthTest: false, toneMapped: false, uniforms: U, vertexShader: 'varying vec3 vR; void main() { gl_Position = vec4( position.xy, 1., 1. ); vec4 p = inverse( projectionMatrix * viewMatrix ) * vec4( position.xy, 1., 1. ); vR = p.xyz / p.w - cameraPosition; }',
    fragmentShader: `varying vec3 vR; ${AIR_GL}
float h3( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * .1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
void main() { vec3 d = normalize( vR ), o = cameraPosition; float ax = ${BEND.a.toFixed(5)}, az = ${BEND.b.toFixed(5)}, x = o.x - ${BEND.x.toFixed(3)}, z = -o.z - ${BEND.y.toFixed(3)}, dz = -d.z;
float A = ax * d.x * d.x + az * dz * dz, B = d.y + 2. * ( ax * x * d.x + az * z * dz ), C = o.y + ax * x * x + az * z * z, t = max( 0., -B / ( 2. * A ) ), m = C + B * t + A * t * t;
vec3 deep = mix( vec3( .006, .014, .062 ), vec3( .0015, .003, .014 ), uNight ), air = mix( vec3( .42, .68, 1. ), vec3( .05, .14, .5 ), uNight ), low = mix( vec3( .05, .22, .86 ), vec3( .012, .04, .2 ), uNight ); float up = max( m, 0. );
vec3 c = deep + low * exp( -up * .62 ) * .8 + air * exp( -up * 2.6 ); vec2 q = vec2( atan( d.x, -d.z ), asin( d.y ) ) * 95., i = floor( q ), f = fract( q ) - .5; float h = h3( i ), s = smoothstep( .1, 0., length( f - ( vec2( h3( i + 3. ), h3( i + 9. ) ) - .5 ) * .7 ) ) * step( .86, h ); c += s * ( .5 + .5 * sin( uT * 1.4 + h * 80. ) ) * smoothstep( .8, 3., up ) * ( .5 + .5 * uNight );
c = mix( c, flHaze(), smoothstep( .06, -.05, m ) ); gl_FragColor = vec4( c, 1. );
#include <colorspace_fragment>
}` })); m.frustumCulled = false; m.renderOrder = -20; m.userData.own = true; return m
}
const LAND = `{
vec2 p = vec2( vFl.x, -vFl.z ), ui = vec2( ( p.x + 10. ) / 20.4, ( 6.8 - p.y ) / 13.6 ), uf = vec2( ( p.x + 19.6 ) / 40., ( 12. - p.y ) / 22.6 ); float ins = smoothstep( 0., .35, min( min( p.x + 10., 10.4 - p.x ), min( p.y + 6.8, 6.8 - p.y ) ) ), far = distance( vFl, cameraPosition );
vec3 c = mix( texture2D( tFar, uf ).rgb, texture2D( tIn, ui ).rgb, ins ), nl = texture2D( tNight, ui ).rgb * ins; vec4 q = texture2D( tData, ui ); float d = mix( -.5, q.r - .5, step( .001, ins ) ), water = q.g * ins, px = max( fwidth( d ), .0006 ), out_ = smoothstep( 0., .07, -d );
float sh = getShadowMask(), cover = smoothstep( .02, .42, -d ), cs = smoothstep( .47, .72, flCloud( p + vec2( -1.37, -.58 ) ) ) * cover;
c = mix( c, ( dot( c, vec3( .3, .59, .11 ) ) * .5 + c * .44 ) * vec3( .78, .88, 1.05 ), out_ * .66 ); c = ( c - .5 ) * 1.05 + .5;
c *= mix( vec3( .4, .47, .66 ), vec3( 1. ), sh ) * ( 1. - .38 * cs );
/* water: the sky in it and running sparks of the sun */
float n1 = texture2D( tFog, p * .9 + uT * .012 ).r, n2 = texture2D( tFog, p * 1.3 - uT * .015 + .4 ).r, spark = smoothstep( .36, .5, n1 * n2 ) * water; c = mix( c, c * .8 + vec3( .03, .12, .2 ), water * .4 ); c += vec3( 1., .95, .82 ) * spark * .6 * ( 1. - uNight ) * sh;
/* night: moonlight, towns, roads */
vec3 moon = c * vec3( .05, .085, .22 ) + vec3( .002, .005, .017 ); c = mix( c, moon + nl * vec3( 2.2, 1.6, 1.15 ) * ( .9 + .1 * sin( uT * 3. + p.x * 40. + p.y * 31. ) ) + vec3( .1, .16, .4 ) * spark * .5, uNight );
/* the coordinate net and the border */
float net = max( flGrid( ( p.x / ${(1.5 * Math.cos(41.35 * Math.PI / 180)).toFixed(5)} + 64.4 ) * .5 ), flGrid( ( p.y / 1.5 + 41.35 ) * .5 ) ); c = mix( c, vec3( 1. ), net * mix( .2, .03, uNight ) );
/* a sheet of squared paper in the desert: the plan of the pupil's own city */
{ vec2 g = ( p - uMine.xy ) / uMine.z; float fade = smoothstep( 14.5, 7., length( g * vec2( 1., 1.3 ) ) ) * uMine.w; vec3 ink = mix( vec3( .02, .08, .6 ), vec3( .3, .75, 1. ), uNight ); c = mix( c, mix( vec3( .93, .96, 1. ), vec3( .01, .03, .14 ), uNight ), fade * .62 ); c = mix( c, ink, fade * max( flGrid( g.x * .5 ), flGrid( g.y * .5 ) ) * .34 ); }
float line = 1. - smoothstep( .7, 1.7, abs( d ) / px ), halo = exp( -abs( d ) * 13. ) * ins, w = pow( .5 + .5 * cos( atan( p.y + .6, p.x - .4 ) * 2. + uT * .45 ), 9. ); vec3 bc = mix( vec3( .9, .98, 1. ), vec3( .35, .8, 1. ), uNight ); c = mix( c, bc, halo * ( .2 + .4 * w ) ); c = mix( c, bc, line * ins * .95 );
/* at the start there is only the plane with its net and heights; the picture runs over it like a wave */
float r = length( ( p - vec2( .4, -.4 ) ) * vec2( .62, 1. ) ), k = smoothstep( r - .5, r + .02, uIn * 17. ), edge = exp( -pow( ( uIn * 17. - r ) * 2.4, 2. ) ) * step( uIn, .995 ); if ( uIn < 1. ) { float z = vFl.y + ${BEND.a} * ( p.x - ${BEND.x} ) * ( p.x - ${BEND.x} ) + ${BEND.b} * ( p.y + ${-BEND.y} ) * ( p.y + ${-BEND.y} ), iso = flGrid( z * 14. ) * smoothstep( .03, .07, z ); vec3 plan = vec3( .012, .05, .27 ) + vec3( .1, .4, 1. ) * ( net * .55 + iso * .5 + halo * .5 + line * ins ); c = mix( plan, c, k ) + vec3( .35, .8, 1. ) * edge * .8; }
/* the air: far land turns blue */
float hz = max( smoothstep( uD * 1.06, uD * 1.95, far ) * .92, 1. - flEdge( p ) ); c = mix( c, flHaze(), hz ); gl_FragColor = vec4( c, 1. ); }`

export interface Ground { all: Mesh[]; U: Record<string, IUniform> }
/** `geo` is the relief of land.glb; `D` is the distance of the camera that shows the whole country */
export async function ground(geo: Mesh, U: Uni, D: { value: number }, mine: Vector4, small: boolean, plain: boolean): Promise<Ground> {
  const [tIn, tFar, tNight, tData] = await Promise.all([pic(small ? 'land_s' : 'land'), pic('land_far'), pic('land_night'), pic('land_data', false)]); tNight.colorSpace = SRGBColorSpace
  const W: Record<string, IUniform> = { uT: U.uT, uNight: U.uNight, uIn: { value: 0 }, uMine: { value: mine }, uD: D, tIn: { value: tIn }, tFar: { value: tFar }, tNight: { value: tNight }, tData: { value: tData }, tFog: { value: mist() } }
  const m = new ShadowMaterial(); m.transparent = false; m.depthWrite = true; m.toneMapped = false; m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, W); sh.vertexShader = 'varying vec3 vFl;\n' + sh.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\nvFl = ( modelMatrix * vec4( transformed, 1. ) ).xyz;')
    sh.fragmentShader = `varying vec3 vFl; uniform sampler2D tIn, tFar, tNight; uniform float uD; uniform vec4 uMine;\n${AIR_GL}float flGrid( float v ) { float f = max( fwidth( v ), 1e-5 ), g = abs( fract( v - .5 ) - .5 ) / f; return 1. - smoothstep( .3, 1.2, g ); }\n` + sh.fragmentShader.replace(/gl_FragColor = vec4\( color[^;]*;/, LAND)
  }; m.customProgramCacheKey = () => 'land'
  geo.updateMatrixWorld(true); const g = geo.geometry.clone(), p0 = g.attributes.position, a0 = new Float32Array(p0.count * 3), v0 = new Vector3(); for (let i = 0; i < p0.count; i++) v0.fromBufferAttribute(p0, i).applyMatrix4(geo.matrixWorld).toArray(a0, i * 3); g.setAttribute('position', new BufferAttribute(a0, 3)); g.setAttribute('normal', new BufferAttribute(Float32Array.from({ length: a0.length }, (_, i) => i % 3 === 1 ? 1 : 0), 3)); const land = new Mesh(g, m); land.receiveShadow = true; land.castShadow = false; land.frustumCulled = false; land.userData.own = true; const all = [space(W), land]
  if (!plain) {
    const cg = new PlaneGeometry(39, 22, 48, 30), P = cg.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i) + .4, y = P.getY(i) + .7; P.setXYZ(i, x, 1.1 - drop(x, y), -y) }
    const cm = new ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, side: DoubleSide, uniforms: W, vertexShader: 'varying vec3 vFl; void main() { vFl = position; gl_Position = projectionMatrix * viewMatrix * vec4( position, 1. ); }',
      fragmentShader: `varying vec3 vFl; uniform float uD; ${AIR_GL}
void main() { vec2 p = vec2( vFl.x, -vFl.z ); vec3 see = vFl + ( vFl - cameraPosition ) * ( 1.1 / ( cameraPosition.y - vFl.y ) ); float cover = smoothstep( .1, .49, -flBorder( vec2( see.x, -see.z ) ) ), n = flCloud( p ), a = smoothstep( .47, .7, n ) * cover * .96; if ( a < .01 ) discard; float l = clamp( .62 + ( n - flCloud( p + vec2( -.22, -.1 ) ) ) * 4.2, 0., 1. ); vec3 c = mix( vec3( .47, .58, .82 ), vec3( 1., .985, .95 ), l ); c = mix( c, c * vec3( .05, .08, .19 ), uNight ); float far = distance( vFl, cameraPosition ); c = mix( c, flHaze(), smoothstep( uD * 1.06, uD * 1.95, far ) * .85 );
gl_FragColor = vec4( c, a * flEdge( p ) * smoothstep( .75, 1., uIn ) * smoothstep( uD * .3, uD * .55, far ) );
#include <colorspace_fragment>
}` }); const clouds = new Mesh(cg, cm); clouds.frustumCulled = false; clouds.renderOrder = 3; clouds.userData.own = true; all.push(clouds)
  }
  return { all, U: W }
}

/** a line of light that always turns to the eye; the first part of it is lit, the rest is a thin dashed plan */
export interface Beam { mesh: Mesh; lit: { value: number }; a: { value: number } }
export function beam(P: Vector3[], w: number, U: Uni, day = '#2353f0', dark = '#6ff0ff', o: { dash?: number; run?: number; core?: number } = {}): Beam {
  const n = P.length, pos = new Float32Array(n * 6), dir = new Float32Array(n * 6), uv = new Float32Array(n * 4), ix: number[] = [], d = new Vector3(); let L = 0
  P.forEach((p, i) => { if (i) L += p.distanceTo(P[i - 1]); d.subVectors(P[Math.min(n - 1, i + 1)], P[Math.max(0, i - 1)]).normalize(); for (const s of [0, 1]) { p.toArray(pos, (i * 2 + s) * 3); d.toArray(dir, (i * 2 + s) * 3); uv[(i * 2 + s) * 2] = L; uv[(i * 2 + s) * 2 + 1] = s * 2 - 1 } if (i) { const q = i * 2; ix.push(q - 2, q - 1, q, q, q - 1, q + 1) } })
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(pos, 3)); g.setAttribute('dir', new BufferAttribute(dir, 3)); g.setAttribute('uv', new BufferAttribute(uv, 2)); g.setIndex(ix); const lit = { value: 0 }, a = { value: 0 }
  const m = new ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, side: DoubleSide, uniforms: { uT: U.uT, uNight: U.uNight, uW: { value: w }, uL: { value: L }, uK: lit, uA: a, uC: { value: new Color(day) }, uN: { value: new Color(dark) }, uF: { value: o.dash ?? 9 }, uR: { value: o.run ?? 1 }, uCore: { value: o.core ?? .8 } },
    vertexShader: 'attribute vec3 dir; varying vec2 vU; uniform float uW; void main() { vU = uv; vec4 p = modelViewMatrix * vec4( position, 1. ); vec3 t = ( modelViewMatrix * vec4( dir, 0. ) ).xyz; vec2 q = t.xy - p.xy / p.z * t.z; p.xy += normalize( vec2( -q.y, q.x ) + 1e-6 ) * uv.y * uW; gl_Position = projectionMatrix * p; }',
    fragmentShader: `varying vec2 vU; uniform float uT, uNight, uL, uK, uA, uF, uR, uCore; uniform vec3 uC, uN;
void main() { float s = abs( vU.y ), core = 1. - smoothstep( .2, .42, s ), glow = pow( 1. - s, 2. ), on = 1. - smoothstep( uK * uL - .01, uK * uL + .01, vU.x ) * step( uK, .999 ), dash = smoothstep( .2, .3, abs( fract( vU.x * uF ) - .5 ) ), run = pow( .5 + .5 * cos( vU.x * 2.2 - uT * 2.8 ), 12. ) * uR; vec3 c = mix( uC, uN, uNight ); c = mix( c, vec3( 1. ), core * on * uCore );
float a = mix( core * dash * .62, max( core, glow * ( .5 + run ) ), on ) * uA; if ( a < .004 ) discard; gl_FragColor = vec4( c, a );
#include <colorspace_fragment>
}` }); const mesh = new Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 2; mesh.userData.own = true; return { mesh, lit, a }
}
