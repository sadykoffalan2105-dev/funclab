import { BackSide, Color, Mesh, ShaderMaterial, SphereGeometry, type IUniform } from 'three'
import { DIM } from './bloom'

/** The sky of a city: what the glass of the towers reflects, what the horizon fades into and how the sun shines. */
export interface Air { a: string; b: string; c: string; sun: string; sunI: number; at: [number, number, number]; hemi: string; low: string; hemiI: number; cloud: number; stars: number; /** how much of the evening light is already on */ lit: number }
export const AIR = {
  day: { a: '#1f6ff0', b: '#5fb0ff', c: '#d8ecff', sun: '#fff2dc', sunI: 3.35, at: [-7, 11, 8], hemi: '#d6e6ff', low: '#a3b3d6', hemiI: 1.5, cloud: .95, stars: 0, lit: 0 },
  noon: { a: '#1767e0', b: '#4ea6f7', c: '#dcedfb', sun: '#fff0d2', sunI: 3.4, at: [-5, 12, 7], hemi: '#dbe8ff', low: '#cdb187', hemiI: 1.45, cloud: .5, stars: 0, lit: 0 },
  gold: { a: '#2f6fdc', b: '#86b4f0', c: '#ffdcc0', sun: '#ffd09a', sunI: 3.6, at: [-10, 7, 7.5], hemi: '#cfdcff', low: '#b08f98', hemiI: 1.45, cloud: 1, stars: 0, lit: .12 },
  dusk: { a: '#131f66', b: '#4a4fb8', c: '#ff9f7c', sun: '#ffa884', sunI: 1.5, at: [-10, 5, 5], hemi: '#a2acff', low: '#54458f', hemiI: 1.4, cloud: .6, stars: .55, lit: .62 },
  night: { a: '#050a26', b: '#0d1a4e', c: '#27408f', sun: '#a3bdff', sunI: .95, at: [-6, 11, 7], hemi: '#7d92ee', low: '#2a3278', hemiI: .98, cloud: .25, stars: 1, lit: 1 },
  /** the evening over the pupil's own city: a clear glowing horizon, every lamp is on */
  eve: { a: '#0d1a63', b: '#4650c4', c: '#ffa27a', sun: '#ffb48f', sunI: 1.75, at: [-10, 5, 5], hemi: '#97a6ff', low: '#4c4590', hemiI: 1.12, cloud: .5, stars: .6, lit: .86 }
} satisfies Record<string, Air>
export type AirName = keyof typeof AIR

const mix = (a: number, b: number, k: number) => a + (b - a) * k
export function blend(p: Air, q: Air, k: number) { const C = (x: string, y: string) => new Color(x).lerp(new Color(y), k); return { a: C(p.a, q.a), b: C(p.b, q.b), c: C(p.c, q.c), sun: C(p.sun, q.sun), hemi: C(p.hemi, q.hemi), low: C(p.low, q.low), sunI: mix(p.sunI, q.sunI, k), hemiI: mix(p.hemiI, q.hemiI, k), cloud: mix(p.cloud, q.cloud, k), stars: mix(p.stars, q.stars, k), lit: mix(p.lit, q.lit, k), at: p.at.map((x, i) => mix(x, q.at[i], k)) as [number, number, number] } }

/** soft noise for clouds, their shadows, water and stone */
export const NOISE = `
#ifndef FL_NS
#define FL_NS
float flH2( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * .1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
float flNs( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f ); return mix( mix( flH2( i ), flH2( i + vec2( 1., 0. ) ), f.x ), mix( flH2( i + vec2( 0., 1. ) ), flH2( i + vec2( 1., 1. ) ), f.x ), f.y ); }
#endif
`
/** the sky in a direction; shared by the dome, by the glass and by the water */
export const SKY_GL = `${NOISE}
uniform vec3 uSkyA,uSkyB,uSkyC;
vec3 flSky( float h ) { vec3 c = mix( uSkyC, uSkyB, smoothstep( -.03, .17, h ) ); return mix( c, uSkyA, smoothstep( .12, .8, h ) ); }
vec2 flSkyP( vec3 d, float t ) { return d.xz / ( d.y + .16 ) * 1.5 + vec2( t * .012, t * .003 ); }`

export function dome(U: Record<string, IUniform>) {
  const m = new ShaderMaterial({ side: BackSide, depthWrite: false, fog: false, toneMapped: false, uniforms: U, vertexShader: 'varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * mat4( mat3( viewMatrix ) ) * vec4( position, 1. ); gl_Position = p.xyww; }',
    fragmentShader: `varying vec3 vD; uniform float uT,uCloud,uStars,uHill,uNight; ${SKY_GL}
float cl( vec2 p ) { return flNs( p ) * .5 + flNs( p * 2.3 + 7. ) * .28 + flNs( p * 4.9 + 3. ) * .14 + flNs( p * 10.7 + 1. ) * .08; }
void main() { vec3 d = normalize( vD ); vec3 c = flSky( d.y );
if ( uCloud > .01 && d.y > .015 ) { vec2 p = flSkyP( d, uT ); float n = cl( p ), k = smoothstep( .47, .7, n ) * smoothstep( .015, .13, d.y ) * uCloud, lit = clamp( .55 + ( n - cl( p + vec2( -.2, .15 ) ) ) * 3.4, 0., 1. ); vec3 w = mix( mix( uSkyB * .82 + .12, vec3( 1. ), lit ), mix( uSkyC * .55, uSkyC * 1.12, lit ), clamp( .16 + uStars, 0., 1. ) ); c = mix( c, w, k * .92 ); }
if ( uStars > .01 && d.y > .05 ) { vec2 q = vec2( atan( d.z, d.x ) * 38., asin( d.y ) * 42. ); vec2 i = floor( q ), f = fract( q ) - .5; float h = flH2( i ); vec2 o = vec2( flH2( i + 3. ), flH2( i + 9. ) ) - .5; float s = smoothstep( .075, .0, length( f - o * .7 ) ) * step( .8, h ); c += s * uStars * ( .55 + .45 * sin( uT * 1.6 + h * 60. ) ) * smoothstep( .05, .3, d.y ); }
if ( uHill > .001 && d.y < uHill * 1.5 ) { float a = atan( d.x, - d.z ), y = d.y + .088;      /* the ground of a city ends a little below the horizon */ for ( int i = 0; i < 3; i ++ ) {      /* three ranges of mountains, each one nearer, lower and darker */
float k = float( i ), x = a * ( 3.1 + 1.9 * k ) + k * 17.3, r = 1. - abs( 2. * flNs( vec2( x, 2. ) ) - 1. ), r2 = 1. - abs( 2. * flNs( vec2( x * 2.7, 8. ) ) - 1. ), h = uHill * ( 1. - .3 * k ) * ( .28 + .62 * r * ( .6 + .4 * r2 ) + .2 * r2 + .07 * flNs( vec2( x * 9., 4. ) ) + .035 * flNs( vec2( x * 27., 5. ) ) ), e = fwidth( d.y ) * .8 + .0004;
float f = flNs( vec2( x * 7. + y * 60., y * 34. - x * 3. ) ), snow = smoothstep( .62, .8, y / uHill + f * .16 ) * ( 1. - .5 * k ); vec3 m = mix( uSkyB * ( .58 - .1 * k ), uSkyC * .74, .42 - .1 * k ) * ( .8 + .4 * f ); m = mix( m, uSkyC * 1.05, snow * .8 ); m = mix( uSkyC, m, smoothstep( .016, h * .8 + .02, y ) * ( .74 + .1 * k ) ); c = mix( c, m, smoothstep( h + e, h - e, y ) ); } }
gl_FragColor = vec4( c, ${DIM} );
#include <colorspace_fragment>
}` })
  const o = new Mesh(new SphereGeometry(1, 32, 20), m); o.frustumCulled = false; o.renderOrder = -10; o.userData.own = true; o.userData.sky = true; return o
}
