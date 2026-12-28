import { Color, Mesh, PlaneGeometry, ShaderMaterial, type Object3D } from 'three'
import PLACE from '../data/screens.json'
import { cityById } from '../data/cities'
import type { CityId } from '../data/items'
import { ease, still, type Stage } from './stage'

const N = 64
/** The big screen on a building shows the function that rules the scene: its graph, the point (x; y) and the way from x to y. It changes together with the scene. The frame is modelled in Blender from the same numbers (src/data/screens.json). */
export function screen(id: CityId, root: Object3D, st: Stage, /** the city grows with this number: the screen is lit when its building stands */ pop = st.U.uPop) {
  const add = root.getObjectByName('City_' + id) ?? root
  const p = PLACE[id], L = cityById[id].live, [x0, x1] = L.vx, [y0, y1] = L.vy, F = new Float32Array(N + 1), G = new Float32Array(N + 1), P = { x: 0, y: 0 }, Q = { x: 0, y: 0 }, uP = { value: [0, 0] }, uA = { value: 0 }, sx = L.step?.[0] ?? (x1 - x0) / 8, sy = L.step?.[1] ?? (y1 - y0) / 6
  const k = Math.max(1, Math.ceil((x1 - x0) / sx / 11)), j = Math.max(1, Math.ceil((y1 - y0) / sy / 9))
  const m = new Mesh(new PlaneGeometry(p.w, p.h), new ShaderMaterial({ toneMapped: false, uniforms: { uT: st.U.uT, uNight: st.U.uNight, uF: { value: F }, uP, uA, uR: { value: p.w / p.h }, uX: { value: [x0, x1, sx * k] }, uY: { value: [y0, y1, sy * j] }, uC: { value: new Color('#c5f04a') }, uD: { value: new Color('#ff5a47') } },
    vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }',
    fragmentShader: `varying vec2 v; uniform float uT, uNight, uF[${N + 1}], uA, uR; uniform vec2 uP; uniform vec3 uX, uY, uC, uD;
float ln( float d, float w ) { float f = fwidth( d ); return 1. - smoothstep( w, w + f * 1.4 + .0005, abs( d ) ); }
void main() { vec2 a = vec2( uR, 1. ), q = v; float px = fwidth( v.y ); vec3 c = mix( vec3( .008, .03, .15 ), vec3( .02, .1, .36 ), v.y );
vec2 g = vec2( mix( uX.x, uX.y, v.x ) / uX.z, mix( uY.x, uY.y, v.y ) / uY.z ), e = abs( fract( g - .5 ) - .5 ) / fwidth( g ); c += vec3( .05, .2, .5 ) * ( 1. - min( 1., min( e.x, e.y ) ) ) * mix( .2, .55, smoothstep( .014, .005, px ) );
vec2 o = vec2( clamp( - uX.x / ( uX.y - uX.x ), .012, .988 ), clamp( - uY.x / ( uY.y - uY.x ), .02, .98 ) ); c = mix( c, vec3( .5, .68, 1. ), max( ln( v.x - o.x, .0025 / uR ), ln( v.y - o.y, .0035 ) ) * .8 );
float u = clamp( v.x, 0., .9999 ) * ${N}., f0 = uF[ int( u ) ], f1 = uF[ int( u ) + 1 ]; if ( max( f0, f1 ) < 50. && v.x < uA ) { float y = mix( f0, f1, fract( u ) ), s = ( f1 - f0 ) * ${N}. / uR, d = ( v.y - y ) / sqrt( 1. + s * s ), w = max( .014, px * 1.1 );
float low = min( y, o.y ), top = max( y, o.y ); c += uC * step( low, v.y ) * step( v.y, top ) * ( .05 + .2 * smoothstep( .35, 0., abs( v.y - y ) ) ); c += uC * exp( - abs( d ) * 26. ) * .3; c = mix( c, uC, 1. - smoothstep( w, w * 1.7, abs( d ) ) ); }
if ( uP.y < 50. ) { vec2 r = ( v - uP ) * a; float dash = step( .45, fract( ( v.x + v.y ) * 26. - uT * .8 ) ), hv = max( ln( v.x - uP.x, .004 / uR ) * step( min( o.y, uP.y ), v.y ) * step( v.y, max( o.y, uP.y ) ), ln( v.y - uP.y, .005 ) * step( min( o.x, uP.x ), v.x ) * step( v.x, max( o.x, uP.x ) ) ); c = mix( c, vec3( 1., .78, .2 ), hv * dash * .95 ); float d = length( r ), ring = fract( uT * .5 ); c = mix( c, uD, 1. - smoothstep( .036, .036 + px * 1.5, d ) ); c += uD * ( 1. - ring ) * ( 1. - smoothstep( .0, .014, abs( d - .036 - ring * .1 ) ) ) * .7; }
float led = smoothstep( .02, .006, px ); vec2 z = fract( v * vec2( uR, 1. ) * 84. ) - .5; c *= mix( 1., .74 + .52 * smoothstep( .5, .2, length( z ) ), led ); c *= .97 + .06 * sin( v.y * 9. - uT * 2.2 );
gl_FragColor = vec4( c * ( 1. + .18 * uNight ), 1. );
#include <colorspace_fragment>
}` })); m.userData.own = true; m.position.set(p.at[0], p.at[2], -p.at[1]); m.rotation.y = p.rot; m.translateZ(.012); add.add(m)
  const norm = (y: number) => isFinite(y) ? Math.max(-2, Math.min(3, (y - y0) / (y1 - y0))) : 99
  const set = (v: Record<string, number>, now = false) => { for (let i = 0; i <= N; i++) { const x = x0 + (x1 - x0) * i / N; G[i] = L.dots && (x < L.dots[0] - .01 || x > L.dots[1] + .01) ? 99 : norm(L.y({ ...v, x })) } Q.x = (v.x - x0) / (x1 - x0); Q.y = norm(L.y(v)); if (now) { F.set(G); P.x = Q.x; P.y = Q.y } st.wake() }
  set(Object.fromEntries(L.ps.map(q => [q.k, q.def])), true); let t0 = 0
  const move = (dt: number) => { m.visible = pop.value > 2.6; if (m.visible) t0 += dt; uA.value = still() ? 1 : Math.min(1, Math.max(0, (t0 - 1.2) / 2.4)); for (let i = 0; i <= N; i++) F[i] = F[i] > 50 || G[i] > 50 ? G[i] : ease(F[i], G[i], dt, 6); P.x = ease(P.x, Q.x, dt, 6); P.y = P.y > 50 || Q.y > 50 ? Q.y : ease(P.y, Q.y, dt, 6); uP.value = [P.x, P.y] }
  move(0); st.upd.push(move); return { m, set }
}
