import { BackSide, Color, Mesh, ShaderMaterial, SphereGeometry, type IUniform } from 'three'

/** The sky of a city: what the glass of the towers reflects, what the horizon fades into and how the sun shines. */
export interface Air { a: string; b: string; c: string; sun: string; sunI: number; at: [number, number, number]; hemi: string; low: string; hemiI: number; cloud: number; stars: number; /** how much of the evening light is already on */ lit: number }
export const AIR = {
  day: { a: '#1f6ff0', b: '#5fb0ff', c: '#d8ecff', sun: '#fff2dc', sunI: 3.35, at: [-7, 11, 8], hemi: '#d6e6ff', low: '#a3b3d6', hemiI: 1.5, cloud: .95, stars: 0, lit: 0 },
  noon: { a: '#1767e0', b: '#4ea6f7', c: '#dcedfb', sun: '#fff0d2', sunI: 3.4, at: [-5, 12, 7], hemi: '#dbe8ff', low: '#cdb187', hemiI: 1.45, cloud: .5, stars: 0, lit: 0 },
  gold: { a: '#2f6fdc', b: '#86b4f0', c: '#ffdcc0', sun: '#ffd09a', sunI: 3.6, at: [-10, 7, 7.5], hemi: '#cfdcff', low: '#b08f98', hemiI: 1.45, cloud: 1, stars: 0, lit: .12 },
  dusk: { a: '#131f66', b: '#4a4fb8', c: '#ff9f7c', sun: '#ffa884', sunI: 1.5, at: [-10, 5, 5], hemi: '#a2acff', low: '#54458f', hemiI: 1.4, cloud: .6, stars: .55, lit: .62 },
  night: { a: '#050a26', b: '#0d1a4e', c: '#27408f', sun: '#a3bdff', sunI: 1.05, at: [-6, 11, 7], hemi: '#8399f2', low: '#2f3880', hemiI: 1.15, cloud: .25, stars: 1, lit: 1 },
  /** the evening over the pupil's own city: a clear glowing horizon, every lamp is on */
  eve: { a: '#0d1a63', b: '#4650c4', c: '#ffa27a', sun: '#ffb48f', sunI: 1.75, at: [-10, 5, 5], hemi: '#97a6ff', low: '#4c4590', hemiI: 1.12, cloud: .5, stars: .6, lit: .86 }
} satisfies Record<string, Air>
export type AirName = keyof typeof AIR

const mix = (a: number, b: number, k: number) => a + (b - a) * k
export function blend(p: Air, q: Air, k: number) { const C = (x: string, y: string) => new Color(x).lerp(new Color(y), k); return { a: C(p.a, q.a), b: C(p.b, q.b), c: C(p.c, q.c), sun: C(p.sun, q.sun), hemi: C(p.hemi, q.hemi), low: C(p.low, q.low), sunI: mix(p.sunI, q.sunI, k), hemiI: mix(p.hemiI, q.hemiI, k), cloud: mix(p.cloud, q.cloud, k), stars: mix(p.stars, q.stars, k), lit: mix(p.lit, q.lit, k), at: p.at.map((x, i) => mix(x, q.at[i], k)) as [number, number, number] } }

/** the sky in a direction; shared by the dome and by the glass */
export const SKY_GL = `
uniform vec3 uSkyA,uSkyB,uSkyC;
vec3 flSky( float h ) { vec3 c = mix( uSkyC, uSkyB, smoothstep( -.03, .17, h ) ); return mix( c, uSkyA, smoothstep( .12, .8, h ) ); }`

export function dome(U: Record<string, IUniform>) {
  const m = new ShaderMaterial({ side: BackSide, depthWrite: false, fog: false, toneMapped: false, uniforms: U, vertexShader: 'varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * mat4( mat3( viewMatrix ) ) * vec4( position, 1. ); gl_Position = p.xyww; }',
    fragmentShader: `varying vec3 vD; uniform float uT,uCloud,uStars; ${SKY_GL}
float h2( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * .1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
float ns( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f ); return mix( mix( h2( i ), h2( i + vec2( 1., 0. ) ), f.x ), mix( h2( i + vec2( 0., 1. ) ), h2( i + vec2( 1., 1. ) ), f.x ), f.y ); }
void main() { vec3 d = normalize( vD ); vec3 c = flSky( d.y );
if ( uCloud > .01 && d.y > .015 ) { vec2 p = d.xz / ( d.y + .16 ) * 1.5 + vec2( uT * .006, 0. ); float n = ns( p ) * .55 + ns( p * 2.3 + 7. ) * .3 + ns( p * 4.9 + 3. ) * .15; float k = smoothstep( .52, .8, n ) * smoothstep( .015, .16, d.y ) * uCloud; c = mix( c, mix( vec3( 1. ), uSkyC, .35 + .6 * uStars ), k * .85 ); }
if ( uStars > .01 && d.y > .05 ) { vec2 q = vec2( atan( d.z, d.x ) * 38., asin( d.y ) * 42. ); vec2 i = floor( q ), f = fract( q ) - .5; float h = h2( i ); vec2 o = vec2( h2( i + 3. ), h2( i + 9. ) ) - .5; float s = smoothstep( .075, .0, length( f - o * .7 ) ) * step( .8, h ); c += s * uStars * ( .55 + .45 * sin( uT * 1.6 + h * 60. ) ) * smoothstep( .05, .3, d.y ); }
gl_FragColor = vec4( c, 1. );
#include <colorspace_fragment>
}` })
  const o = new Mesh(new SphereGeometry(1, 32, 20), m); o.frustumCulled = false; o.renderOrder = -10; o.userData.own = true; o.userData.sky = true; return o
}
