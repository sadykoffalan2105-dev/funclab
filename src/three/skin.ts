import type { WebGLProgramParametersWithUniforms } from 'three'
import { SKY_GL } from './air'

/** Materials of the modern city. The walls carry no pictures: the shader draws windows, floors and night lights out of two numbers per point (window column, floor) and the colour of the frame; the alpha of this colour picks the glass. */
export type Skin = 'G' | 'W' | 'B' | 'V' | 'led' | 'pave' | 'far' | 'grass' | 'jet' | 'train' | 'gloss' | 'solar' | 'hill' | 'water' | ''
export const skinOf = (n: string): Skin => /^fac[GWBV]/.test(n) ? n[3] as Skin : /^led/.test(n) ? 'led' : /^pave/.test(n) ? 'pave' : /^farland/.test(n) ? 'far' : /^grass/.test(n) ? 'grass' : /^jet/.test(n) ? 'jet' : /^trainwin/.test(n) ? 'train' : /^gloss/.test(n) ? 'gloss' : /^solar/.test(n) ? 'solar' : /^farhill/.test(n) ? 'hill' : /^water/.test(n) ? 'water' : ''
const BOX = { G: '.045,.075,.955,.975', W: '.2,.24,.8,.82', B: '.03,.3,.97,.84', V: '.3,.05,.74,.97' }

const HELP = `${SKY_GL}
float flH( vec2 p ) { p = fract( p * vec2( .1031, .1137 ) ); p += dot( p, p.yx + 33.33 ); return fract( ( p.x + p.y ) * p.x * 13.7 ); }
float flLine( vec2 g, float w ) { vec2 d = abs( fract( g - .5 ) - .5 ), f = fwidth( g ); vec2 l = 1. - smoothstep( vec2( w ), w + f * 1.3, d ); return max( l.x, l.y ) * ( 1. - smoothstep( .25, .7, max( f.x, f.y ) ) ); }
vec3 flGlass( float t ) { t *= 4.; vec3 c = mix( vec3( .035, .2, .72 ), vec3( .0, .33, .37 ), clamp( t, 0., 1. ) ); c = mix( c, vec3( .012, .035, .12 ), clamp( t - 1., 0., 1. ) ); c = mix( c, vec3( .62, .28, .07 ), clamp( t - 2., 0., 1. ) ); return mix( c, vec3( .3, .6, .9 ), clamp( t - 3., 0., 1. ) ); }
/** the city that the glass sees: sky above, dark houses below the horizon */
vec3 flMirror( vec3 r ) { float a = atan( r.z, r.x ) * 5.; float i = floor( a ), f = fract( a ); float top = mix( flH( vec2( i, 7. ) ), flH( vec2( i + 1., 7. ) ), smoothstep( .47, .53, f ) ) * .3 - .06; vec3 s = flSky( r.y * 1.15 + .06 ); if ( r.y > .02 && uCloud > .01 ) { vec2 p = flSkyP( r, uT ); s = mix( s, mix( vec3( 1. ), uSkyC, .3 ), smoothstep( .5, .74, flNs( p ) * .6 + flNs( p * 2.3 + 7. ) * .4 ) * smoothstep( .02, .2, r.y ) * uCloud * .8 ); } return mix( uSkyB * .32 + uSkyC * .1, s, smoothstep( top - .03, top + .03, r.y ) ); }
`
/** a room behind the glass: the ray goes on into a box two windows wide and one floor high. Says how light the thing is that it meets: ceiling with a lamp, back wall with furniture, side walls, floor */
const ROOM = `
float flRoom( vec2 f, vec3 V, vec3 N, float h ) {
vec3 px = dFdx( vFl ), py = dFdy( vFl ); vec2 ux = dFdx( vFac ), uy = dFdy( vFac ); float dt = ux.x * uy.y - ux.y * uy.x; if ( abs( dt ) < 1e-9 ) return .85;
vec3 T = ( px * uy.y - py * ux.y ) / dt, B = ( py * ux.x - px * uy.x ) / dt; vec2 q = vec2( fract( vFac.x * .5 ) * 2., f.y ), d = vec2( dot( V, T ) / dot( T, T ), dot( V, B ) / dot( B, B ) ); float c = max( .04, - dot( V, N ) ) / ( length( B ) * ( 1.1 + h ) ); if ( B.y < 0. ) { q.y = 1. - q.y; d.y = - d.y; }
if ( h > .7 && q.y > fract( h * 23. ) ) return .98;      /* a blind */
vec2 s = vec2( d.x > 0. ? ( 2. - q.x ) / d.x : q.x / max( 1e-5, - d.x ), d.y > 0. ? ( 1. - q.y ) / d.y : q.y / max( 1e-5, - d.y ) ); float b = 1. / c, t = min( b, min( s.x, s.y ) ); vec2 at = q + d * t;
float r = t == b ? .94 - .55 * step( at.y, .24 + .34 * flH( vec2( floor( at.x * 3. ), floor( h * 91. ) ) ) ) : t == s.y ? ( d.y > 0. ? 1.05 + .75 * ( 1. - smoothstep( .1, .3, abs( t * c - .5 ) ) ) : .46 ) : .68; return r * ( 1.08 - .34 * t * c ); }
`
const NRM = 'vec3 flN = inverseTransformDirection( normal, viewMatrix ), flR = reflect( normalize( vFl - cameraPosition ), flN ); float flF = pow( 1. - abs( dot( normalize( vFl - cameraPosition ), flN ) ), 3. );'

/** changes the text of a standard material */
export function skin(k: Skin, sh: WebGLProgramParametersWithUniforms) {
  const sub = (a: string, b: string) => { sh.fragmentShader = sh.fragmentShader.replace(`#include <${a}>`, `#include <${a}>\n${b}`) }
  if (!k) return; const wall = k === 'G' || k === 'W' || k === 'B' || k === 'V'
  if (wall || k === 'solar') { sh.vertexShader = 'attribute vec2 _fac;varying vec2 vFac;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFac = _fac;\n#ifdef FL_TALL\nvFac = vec2( _fac.x + floor( instanceMatrix[3].x * 5. + 40. ) * 11., position.y * instanceMatrix[1].y * 4.6 );\n#endif'); sh.fragmentShader = 'varying vec2 vFac;\n' + sh.fragmentShader }
  sh.fragmentShader = sh.fragmentShader.replace('void main() {', HELP + (wall ? ROOM : '') + 'float flK = 0.;\nvoid main() {')
  if (wall) {
    sub('color_fragment', `vec4 flB = vec4( ${BOX[k as 'G']} ); vec2 flw = fwidth( vFac ) * .8, flf = fract( vFac ), flc = smoothstep( flB.xy - flw, flB.xy + flw, flf ) * ( 1. - smoothstep( flB.zw - flw, flB.zw + flw, flf ) );
flK = mix( flc.x * flc.y, ( flB.z - flB.x ) * ( flB.w - flB.y ), smoothstep( .28, .75, max( flw.x, flw.y ) ) ); float flh = mix( flH( floor( vFac ) ), .5, smoothstep( .35, .9, max( flw.x, flw.y ) ) ), flr = mix( flH( floor( vec2( vFac.x * .5, vFac.y ) ) + 5. ), .5, smoothstep( .35, .9, max( flw.x, flw.y ) ) );
vec3 flg = flGlass( vColor.a ) * ( .74 + .5 * flh ); ${k === 'G' ? '' : 'flg = mix( flg, vec3( .5, .53, .56 ), step( .8, flh ) * step( fract( flh * 31. ), flf.y ) * .8 );'}
diffuseColor.rgb = mix( diffuseColor.rgb, flg, flK );`)
    sub('roughnessmap_fragment', 'roughnessFactor = mix( roughnessFactor, .08, flK );')
    sub('emissivemap_fragment', `{ ${NRM} float ice = smoothstep( .8, 1., vColor.a ), rm = mix( flRoom( flf, normalize( vFl - cameraPosition ), flN, flr ), .86, smoothstep( .1, .32, max( flw.x, flw.y ) ) ); diffuseColor.rgb *= mix( 1., .25 + rm, flK * .8 ); totalEmissiveRadiance += flK * ( 1. - uNight * .72 ) * flMirror( flR ) * ( .3 + .1 * ice + .6 * flF ) * ( .86 + .28 * flh );
float row = flH( vec2( floor( vFac.y ), 3. + floor( vFac.x * .11 ) ) ), on = smoothstep( .6, .64, flr * .66 + row * .46 ) * smoothstep( flr * .7, flr * .7 + .2, uNight ); vec3 lamp = mix( vec3( 1., .62, .2 ), vec3( .7, .86, 1. ), step( .86, fract( flr * 7.31 ) ) * .8 ); diffuseColor.rgb *= 1. - .85 * on * flK; totalEmissiveRadiance += flK * on * lamp * ( .42 + .62 * fract( flr * 17.7 ) ) * rm * rm;
${k === 'G' ? 'float ed = mix( 1. - smoothstep( .03, .05 + flw.y, min( flf.y, 1. - flf.y ) ), .12, smoothstep( .2, .5, flw.y ) ), wv = .5 + .5 * sin( vFac.y * .3 - uT * 1.15 + vFac.x * .16 ); totalEmissiveRadiance += ed * uNight * mix( vec3( .06, .5, 1. ), vec3( .1, 1., .72 ), fract( vColor.a * 3.7 ) ) * ( .12 + 1.5 * wv * wv * wv * wv );' : ''} }`)
  }
  if (k === 'solar') { sub('color_fragment', `{ vec2 fw = fwidth( vFac ); float far = 1. - smoothstep( .3, .8, max( fw.x, fw.y ) ); diffuseColor.rgb = mix( vec3( .012, .055, .24 ), vec3( .02, .1, .4 ), fract( floor( vFac.x ) * .37 + floor( vFac.y ) * .61 ) * .6 ) + vec3( .3, .42, .6 ) * flLine( vFac, .035 ) * .5 * far; }`); sub('roughnessmap_fragment', 'roughnessFactor = .12;'); sub('emissivemap_fragment', `{ ${NRM} totalEmissiveRadiance += flSky( flR.y ) * ( .1 + .55 * flF ) * ( 1. - uNight * .75 ); }`) }
  if (k === 'led') sub('emissivemap_fragment', 'totalEmissiveRadiance = vColor.rgb * ( .75 + uNight * 1.9 );')
  if (k === 'gloss') sub('emissivemap_fragment', `{ ${NRM} totalEmissiveRadiance += flMirror( flR ) * ( .035 + .42 * flF ) * ( 1. - uNight * .6 ); }`)
  if (k === 'train') sub('emissivemap_fragment', `{ ${NRM} totalEmissiveRadiance += flMirror( flR ) * ( .16 + .5 * flF ) * ( 1. - uNight * .7 ) + uNight * vec3( 1., .74, .42 ) * .95; }`)
  if (k === 'pave') sub('color_fragment', `{ vec2 g = vFl.xz; float far = smoothstep( 26., 9., length( vFl - cameraPosition ) - 6. ); diffuseColor.rgb *= ( .82 + .13 * flNs( g * .8 ) - .05 * flNs( g * 5. ) ) * ( 1. - .045 * flH( floor( g * 4. ) ) * far ); diffuseColor.rgb *= 1. - .07 * flLine( g * 4., .012 ) * far; diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .34, .5, .95 ), flLine( g, .012 ) * .3 ); }`)
  if (k === 'far') sub('color_fragment', `{ vec2 g = vFl.xz * .62, i = floor( g ); float h = flH( i ), r = flLine( g, .07 ); float gn = step( diffuseColor.r, diffuseColor.g ); diffuseColor.rgb *= .86 + .13 * flNs( vFl.xz * .16 ); vec3 c = mix( diffuseColor.rgb, h > .62 ? mix( diffuseColor.rgb * .9, vec3( .3, .6, .3 ), gn ) : h > .3 ? diffuseColor.rgb * .95 : min( vec3( 1. ), diffuseColor.rgb * 1.05 ), .55 ); diffuseColor.rgb = mix( c, diffuseColor.rgb * vec3( .74, .78, .88 ), r * .5 ); }`)
  if (k === 'hill') sh.fragmentShader = sh.fragmentShader.replace('#include <fog_fragment>', `{ vec3 hz = sRGBTransferOETF( vec4( uSkyC, 1. ) ).rgb; gl_FragColor.rgb = mix( gl_FragColor.rgb, hz, .3 + .5 * ( 1. - smoothstep( 0., 2.6, vFl.y ) ) ); }`)
  if (k === 'grass') sub('color_fragment', `{ vec2 g = vFl.xz * 9.; float n = flNs( vFl.xz * 2.6 ) * .5 + flNs( g ) * .3 + flH( floor( g * 2.7 ) ) * .2; diffuseColor.rgb *= mix( vec3( .74, .86, .66 ), vec3( 1.12, 1.08, .92 ), n ); }`)
  if (k === 'water') {      /* real water: the colour of the depth, gusts of small waves, the sky and the houses in the mirror */
    sub('color_fragment', `{ vec2 p = vFl.xz; float d = flNs( p * .5 + uT * .02 ), e = flNs( p * 2.1 - uT * .06 ), ca = pow( 1. - abs( sin( ( flNs( p * 2.4 + uT * .12 ) + flNs( p * 4.3 - uT * .16 ) ) * 5. ) ), 6. ); diffuseColor.rgb = mix( vec3( .004, .1, .17 ), vec3( .012, .27, .34 ), d * .65 + e * .35 ) + vec3( .1, .3, .32 ) * ca * .16;
#ifdef SHORE
float wr = length( vUv2 ), wf = smoothstep( .9, 1., wr + .035 * sin( uT * 1.3 + atan( vUv2.y, vUv2.x ) * 9. ) ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .9 ), wf * .7 );
#endif
}`)
    sub('normal_fragment_maps', `{ vec2 p = vFl.xz, w = p + vec2( flNs( p * 1.1 + uT * .2 ), flNs( p * 1.1 + 9. - uT * .17 ) ) * .7; float gust = .3 + 1.2 * smoothstep( .32, .72, flNs( p * .4 + vec2( uT * .07, 0. ) ) ), near = 1. - smoothstep( .02, .09, max( fwidth( p.x ), fwidth( p.y ) ) );
vec2 g = vec2( .8, .6 ) * cos( dot( w, vec2( .8, .6 ) ) * 6. + uT * 1.9 ) * .034 + vec2( -.5, .87 ) * cos( dot( w, vec2( -.5, .87 ) ) * 9.7 + uT * 2.6 ) * .03 + near * ( vec2( .96, -.28 ) * cos( dot( w, vec2( .96, -.28 ) ) * 17. + uT * 3.4 ) * .03 + vec2( .2, -.98 ) * cos( dot( w, vec2( .2, -.98 ) ) * 27. + uT * 4.3 ) * .024 );
normal = normalize( ( viewMatrix * vec4( normalize( vec3( - g.x * gust, 1., - g.y * gust ) ), 0. ) ).xyz ); }`)
    sub('emissivemap_fragment', `{ vec3 V = normalize( vFl - cameraPosition ), N = inverseTransformDirection( normal, viewMatrix ), R = reflect( V, N ); R.y = abs( R.y ) + .01; float F = .06 + .94 * pow( 1. - clamp( dot( - V, N ), 0., 1. ), 3.6 ); totalEmissiveRadiance += flMirror( R ) * F * ( 1. - uNight * .25 ); if ( uNight > .02 ) { vec2 e = vFl.xz - cameraPosition.xz; float sx = atan( dot( e, vec2( viewMatrix[0][0], viewMatrix[2][0] ) ), - dot( e, vec2( viewMatrix[0][2], viewMatrix[2][2] ) ) ) * 34. + ( N.x + N.z ) * 5.; float a = flNs( vec2( sx, 3. ) ), b = flNs( vec2( sx * 2.3, 8. ) ); vec3 lc = mix( vec3( 1., .58, .2 ), vec3( .16, .75, 1. ), step( .55, flH( vec2( floor( sx + .5 ), 4. ) ) ) ); totalEmissiveRadiance += uNight * lc * smoothstep( .5, .95, a * .7 + b * .3 ) * ( .2 + .8 * smoothstep( .35, .65, flNs( vec2( sx * .5, length( e ) * 7. - uT * 1.1 ) ) ) ) * ( .12 + F ) * 1.5; } }`)
  }
  if (k === 'jet') { sub('color_fragment', 'diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 1. ), .5 + .5 * sin( vFl.y * 46. - uT * 11. + vFl.x * 9. ) );'); sub('emissivemap_fragment', 'totalEmissiveRadiance += vec3( .3, .62, .8 ) * ( .32 + uNight * .8 );') }
}
