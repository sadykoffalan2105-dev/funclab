import { CustomBlending, FramebufferTexture, LinearFilter, Mesh, NoBlending, OneFactor, OneMinusSrcColorFactor, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, Vector2, WebGLRenderTarget, type Texture, type WebGLRenderer } from 'three'

const VERT = 'varying vec2 v; void main() { v = uv; gl_Position = vec4( position.xy, 0., 1. ); }'
const quad = (frag: string, u: Record<string, { value: unknown }>, add = false) => new ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: 'varying vec2 v;\n' + frag, depthTest: false, depthWrite: false, toneMapped: false, transparent: add, ...(add ? { blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcColorFactor, blendSrcAlpha: OneFactor, blendDstAlpha: OneFactor } : { blending: NoBlending }) })

/** Light that spills over the edges of lamps, screens and windows at night. The picture is drawn as always; then its bright parts are copied, blurred in three sizes and laid on top. Only what gives light may shine: the sky, stone, people and everything in the haze write an alpha a little under 1 (DIM) and stay out of it; the last pass puts the alpha back to 1. */
export const DIM = '( 1. - .024 * step( .05, uNight ) )'
export class Bloom {
  private shot?: FramebufferTexture; private rt: WebGLRenderTarget[] = []; private w = 0; private h = 0; private at = new Vector2()
  private pick = quad('uniform sampler2D t; uniform vec2 p; uniform float q; vec3 g( vec2 o ) { vec4 c = texture2D( t, v + o ); return c.rgb * mix( 1., smoothstep( .982, .998, c.a ) * smoothstep( .62, 1., max( c.r, max( c.g, c.b ) ) ), q ); } void main() { gl_FragColor = vec4( ( g( p ) + g( - p ) + g( vec2( p.x, - p.y ) ) + g( vec2( - p.x, p.y ) ) ) * .25, 1. ); }', { t: { value: null }, p: { value: new Vector2() }, q: { value: 1 } })
  private soft = quad('uniform sampler2D t; uniform vec2 p; void main() { vec3 c = texture2D( t, v ).rgb * .2270270; c += ( texture2D( t, v + p * 1.3846154 ).rgb + texture2D( t, v - p * 1.3846154 ).rgb ) * .3162162; c += ( texture2D( t, v + p * 3.2307692 ).rgb + texture2D( t, v - p * 3.2307692 ).rgb ) * .0702703; gl_FragColor = vec4( c, 1. ); }', { t: { value: null }, p: { value: new Vector2() } })
  private lay = quad('uniform sampler2D a, b, c; uniform float k; void main() { gl_FragColor = vec4( ( texture2D( a, v ).rgb * .5 + texture2D( b, v ).rgb * .62 + texture2D( c, v ).rgb * .5 ) * k, 1. ); }', { a: { value: null }, b: { value: null }, c: { value: null }, k: { value: 1 } }, true)
  private m = new Mesh(new PlaneGeometry(2, 2), this.pick); private s = new Scene(); private cam = new OrthographicCamera(-1, 1, 1, -1, 0, 1)
  constructor() { this.m.frustumCulled = false; this.s.add(this.m) }
  private size(w: number, h: number) {
    this.clear(); this.w = w; this.h = h; this.shot = new FramebufferTexture(w, h); this.shot.minFilter = this.shot.magFilter = LinearFilter; this.shot.generateMipmaps = false
    this.rt = [4, 4, 8, 8, 16, 16].map(d => new WebGLRenderTarget(Math.max(1, w / d | 0), Math.max(1, h / d | 0), { depthBuffer: false, generateMipmaps: false })); [this.lay.uniforms.a.value, this.lay.uniforms.b.value, this.lay.uniforms.c.value] = [this.rt[0].texture, this.rt[2].texture, this.rt[4].texture]
  }
  private pass(ren: WebGLRenderer, m: ShaderMaterial, to: WebGLRenderTarget | null, t?: Texture, x = 0, y = 0) { if (t) { m.uniforms.t.value = t; (m.uniforms.p.value as Vector2).set(x, y) } this.m.material = m; ren.setRenderTarget(to); ren.render(this.s, this.cam) }
  /** k: how strong the light is, from 0 to 1 */
  draw(ren: WebGLRenderer, k: number) {
    const { x: w, y: h } = ren.getDrawingBufferSize(this.at); if (w < 32 || h < 32) return; if (w !== this.w || h !== this.h) this.size(w, h)
    const auto = ren.autoClear, R = this.rt; ren.autoClear = false; ren.copyFramebufferToTexture(this.shot!)
    for (let i = 0; i < 6; i += 2) { const src = i ? R[i - 2].texture : this.shot!, d = R[i]; this.pick.uniforms.q.value = i ? 0 : 1; const a = i ? R[i - 2] : { width: w, height: h }; this.pass(ren, this.pick, d, src, 1 / a.width, 1 / a.height); this.pass(ren, this.soft, R[i + 1], d.texture, 1 / d.width, 0); this.pass(ren, this.soft, d, R[i + 1].texture, 0, 1 / d.height) }
    this.lay.uniforms.k.value = k; this.pass(ren, this.lay, null); ren.autoClear = auto
  }
  private clear() { this.shot?.dispose(); this.rt.forEach(r => r.dispose()); this.rt = [] }
  dispose() { this.clear(); this.m.geometry.dispose(); [this.pick, this.soft, this.lay].forEach(m => m.dispose()) }
}
