import type { WebGLProgramParametersWithUniforms } from 'three'
import { SKY_GL } from './air'

/** Materials of the modern city. The walls carry no pictures: the shader draws windows, floors and night lights out of two numbers per point (window column, floor) and the colour of the frame; the alpha of this colour picks the glass. */
export type Skin = 'G' | 'W' | 'B' | 'V' | 'led' | 'pave' | 'far' | 'grass' | 'jet' | 'train' | 'gloss' | 'solar' | 'hill' | ''
export const skinOf = (n: string): Skin => /^fac[GWBV]/.test(n) ? n[3] as Skin : /^led/.test(n) ? 'led' : /^pave/.test(n) ? 'pave' : /^farland/.test(n) ? 'far' : /^grass/.test(n) ? 'grass' : /^jet/.test(n) ? 'jet' : /^trainwin/.test(n) ? 'train' : /^gloss/.test(n) ? 'gloss' : /^solar/.test(n) ? 'solar' : /^farhill/.test(n) ? 'hill' : ''
const BOX = { G: '.045,.075,.955,.975', W: '.2,.24,.8,.82', B: '.03,.3,.97,.84', V: '.3,.05,.74,.97' }

const HELP = `${SKY_GL}
float flH( vec2 p ) { p = fract( p * vec2( .1031, .1137 ) ); p += dot( p, p.yx + 33.33 ); return fract( ( p.x + p.y ) * p.x * 13.7 ); }
float flLine( vec2 g, float w ) { vec2 d = abs( fract( g - .5 ) - .5 ), f = fwidth( g ); vec2 l = 1. - smoothstep( vec2( w ), w + f * 1.3, d ); return max( l.x, l.y ) * ( 1. - smoothstep( .25, .7, max( f.x, f.y ) ) ); }
vec3 flGlass( float t ) { t *= 4.; vec3 c = mix( vec3( .035, .2, .72 ), vec3( .0, .33, .37 ), clamp( t, 0., 1. ) ); c = mix( c, vec3( .012, .035, .12 ), clamp( t - 1., 0., 1. ) ); c = mix( c, vec3( .62, .28, .07 ), clamp( t - 2., 0., 1. ) ); return mix( c, vec3( .3, .6, .9 ), clamp( t - 3., 0., 1. ) ); }
/** the city that the glass sees: sky above, dark houses below the horizon */
vec3 flMirror( vec3 r ) { float a = atan( r.z, r.x ) * 5.; float i = floor( a ), f = fract( a ); float top = mix( flH( vec2( i, 7. ) ), flH( vec2( i + 1., 7. ) ), smoothstep( .47, .53, f ) ) * .3 - .06; vec3 s = flSky( r.y * 1.15 + .06 ); return mix( uSkyB * .32 + uSkyC * .1, s, smoothstep( top - .03, top + .03, r.y ) ); }
`
const NRM = 'vec3 flN = inverseTransformDirection( normal, viewMatrix ), flR = reflect( normalize( vFl - cameraPosition ), flN ); float flF = pow( 1. - abs( dot( normalize( vFl - cameraPosition ), flN ) ), 3. );'

/** changes the text of a standard material */
export function skin(k: Skin, sh: WebGLProgramParametersWithUniforms) {
  const sub = (a: string, b: string) => { sh.fragmentShader = sh.fragmentShader.replace(`#include <${a}>`, `#include <${a}>\n${b}`) }
  if (!k) return; const wall = k === 'G' || k === 'W' || k === 'B' || k === 'V'
  if (wall || k === 'solar') { sh.vertexShader = 'attribute vec2 _fac;varying vec2 vFac;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFac = _fac;\n#ifdef FL_TALL\nvFac = vec2( _fac.x + floor( instanceMatrix[3].x * 5. + 40. ) * 11., position.y * instanceMatrix[1].y * 4.6 );\n#endif'); sh.fragmentShader = 'varying vec2 vFac;\n' + sh.fragmentShader }
  sh.fragmentShader = sh.fragmentShader.replace('void main() {', HELP + 'float flK = 0.;\nvoid main() {')
  if (wall) {
    sub('color_fragment', `vec4 flB = vec4( ${BOX[k as 'G']} ); vec2 flw = fwidth( vFac ) * .8, flf = fract( vFac ), flc = smoothstep( flB.xy - flw, flB.xy + flw, flf ) * ( 1. - smoothstep( flB.zw - flw, flB.zw + flw, flf ) );
flK = mix( flc.x * flc.y, ( flB.z - flB.x ) * ( flB.w - flB.y ), smoothstep( .28, .75, max( flw.x, flw.y ) ) ); float flh = mix( flH( floor( vFac ) ), .5, smoothstep( .35, .9, max( flw.x, flw.y ) ) );
diffuseColor.rgb = mix( diffuseColor.rgb, flGlass( vColor.a ) * ( .78 + .44 * flh ), flK );`)
    sub('roughnessmap_fragment', 'roughnessFactor = mix( roughnessFactor, .08, flK );')
    sub('emissivemap_fragment', `{ ${NRM} float ice = smoothstep( .8, 1., vColor.a ); totalEmissiveRadiance += flK * ( 1. - uNight * .72 ) * flMirror( flR ) * ( .3 + .1 * ice + .6 * flF ) * ( .86 + .28 * flh );
float row = flH( vec2( floor( vFac.y ), 3. + floor( vFac.x * .11 ) ) ), on = smoothstep( .6, .64, flh * .66 + row * .46 ) * smoothstep( flh * .7, flh * .7 + .2, uNight ); vec3 lamp = mix( vec3( 1., .58, .22 ), vec3( .7, .84, 1. ), step( .86, fract( flh * 7.31 ) ) * .8 ); totalEmissiveRadiance += flK * on * lamp * ( .5 + .5 * fract( flh * 17.7 ) ) * ( .55 + .45 * smoothstep( .05, .5, fract( vFac.y ) ) ); }`)
  }
  if (k === 'solar') { sub('color_fragment', `{ vec2 fw = fwidth( vFac ); float far = 1. - smoothstep( .3, .8, max( fw.x, fw.y ) ); diffuseColor.rgb = mix( vec3( .012, .055, .24 ), vec3( .02, .1, .4 ), fract( floor( vFac.x ) * .37 + floor( vFac.y ) * .61 ) * .6 ) + vec3( .3, .42, .6 ) * flLine( vFac, .035 ) * .5 * far; }`); sub('roughnessmap_fragment', 'roughnessFactor = .12;'); sub('emissivemap_fragment', `{ ${NRM} totalEmissiveRadiance += flSky( flR.y ) * ( .1 + .55 * flF ) * ( 1. - uNight * .75 ); }`) }
  if (k === 'led') sub('emissivemap_fragment', 'totalEmissiveRadiance = vColor.rgb * ( .75 + uNight * 1.9 );')
  if (k === 'gloss') sub('emissivemap_fragment', `{ ${NRM} totalEmissiveRadiance += flMirror( flR ) * ( .035 + .42 * flF ) * ( 1. - uNight * .6 ); }`)
  if (k === 'train') sub('emissivemap_fragment', `{ ${NRM} totalEmissiveRadiance += flMirror( flR ) * ( .16 + .5 * flF ) * ( 1. - uNight * .7 ) + uNight * vec3( 1., .74, .42 ) * .95; }`)
  if (k === 'pave') sub('color_fragment', `{ vec2 g = vFl.xz; float far = smoothstep( 26., 9., length( vFl - cameraPosition ) - 6. ); diffuseColor.rgb *= 1. - .05 * flLine( g * 4., .012 ) * far; diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .34, .5, .95 ), flLine( g, .012 ) * .3 ); }`)
  if (k === 'far') sub('color_fragment', `{ vec2 g = vFl.xz * .62, i = floor( g ); float h = flH( i ), r = flLine( g, .07 ); float gn = step( diffuseColor.r, diffuseColor.g ); vec3 c = mix( diffuseColor.rgb, h > .62 ? mix( diffuseColor.rgb * .9, vec3( .3, .6, .3 ), gn ) : h > .3 ? diffuseColor.rgb * .95 : min( vec3( 1. ), diffuseColor.rgb * 1.05 ), .55 ); diffuseColor.rgb = mix( c, diffuseColor.rgb * vec3( .74, .78, .88 ), r * .5 ); }`)
  if (k === 'hill') sh.fragmentShader = sh.fragmentShader.replace('#include <fog_fragment>', `{ vec3 hz = sRGBTransferOETF( vec4( uSkyC, 1. ) ).rgb; gl_FragColor.rgb = mix( gl_FragColor.rgb, hz, .3 + .5 * ( 1. - smoothstep( 0., 2.6, vFl.y ) ) ); }`)
  if (k === 'grass') sub('color_fragment', `{ vec2 g = vFl.xz * 9.; float n = flH( floor( g ) ) * .5 + flH( floor( g * 2.7 ) ) * .5; diffuseColor.rgb *= .9 + .2 * n; }`)
  if (k === 'jet') { sub('color_fragment', 'diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 1. ), .5 + .5 * sin( vFl.y * 46. - uT * 11. + vFl.x * 9. ) );'); sub('emissivemap_fragment', 'totalEmissiveRadiance += vec3( .3, .62, .8 ) * ( .32 + uNight * .8 );') }
}
