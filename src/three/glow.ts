import { AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, Color, Mesh, MeshBasicMaterial, PlaneGeometry, Points, ShaderMaterial, SRGBColorSpace, type Object3D } from 'three'
import { dot } from './life'
import type { Stage } from './stage'

/** a line of light, seen across: glow, colour, white core */
export function beam(c: string) {
  const k = document.createElement('canvas'); k.width = 4; k.height = 64; const x = k.getContext('2d')!, g = x.createLinearGradient(0, 0, 0, 64); for (const [a, q] of [[0, '00'], [.26, '50'], [.4, 'ff'], [.6, 'ff'], [.74, '50'], [1, '00']] as const) g.addColorStop(a, c + q); x.fillStyle = g; x.fillRect(0, 0, 4, 64); x.fillStyle = '#fff'; x.fillRect(0, 28, 4, 8)
  const t = new CanvasTexture(k); t.colorSpace = SRGBColorSpace; return t
}
/** a bright line between two points that face the viewer */
export class Ray {
  m: Mesh<PlaneGeometry, MeshBasicMaterial>
  constructor(c: string, public w: number, add: Object3D, front = false) { const m = this.m = new Mesh(new PlaneGeometry(1, 1).translate(.5, 0, 0), new MeshBasicMaterial({ map: beam(c), transparent: true, depthWrite: false, depthTest: !front, toneMapped: false, fog: false })); m.userData.own = true; m.frustumCulled = false; if (front) m.renderOrder = 5; add.add(m) }
  set(x0: number, y0: number, x1: number, y1: number, z = 0) { const l = Math.hypot(x1 - x0, y1 - y0); this.m.visible = l > .01; if (l > .01) { this.m.position.set(x0, y0, z); this.m.rotation.z = Math.atan2(y1 - y0, x1 - x0); this.m.scale.set(l, this.w, 1) } }
}
/** soft lights that are added to the picture: each with its own colour, strength and size in units of the scene */
export class Lights {
  P: Points; private p: BufferAttribute; private c: BufferAttribute; private s: BufferAttribute; private q = new Color()
  constructor(public n: number, add: Object3D, st: Stage, front = false) {
    const g = new BufferGeometry(), uPx = { value: 1 }; this.p = new BufferAttribute(new Float32Array(n * 3), 3); this.c = new BufferAttribute(new Float32Array(n * 4), 4); this.s = new BufferAttribute(new Float32Array(n), 1); g.setAttribute('position', this.p); g.setAttribute('aC', this.c); g.setAttribute('aS', this.s)
    this.P = new Points(g, new ShaderMaterial({ uniforms: { uPx, uM: { value: dot() } }, transparent: true, depthWrite: false, depthTest: !front, blending: AdditiveBlending, vertexShader: 'uniform float uPx; attribute vec4 aC; attribute float aS; varying vec4 vC; void main() { vec4 v = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * v; vC = aC; gl_PointSize = aS * uPx / -v.z; }', fragmentShader: 'uniform sampler2D uM; varying vec4 vC; void main() { float d = texture2D(uM, gl_PointCoord).a; gl_FragColor = vec4(vC.rgb * d * .95 + vec3(1.) * pow(d, 14.) * .9, d * min(1., vC.a)); }' })); this.P.frustumCulled = false; this.P.userData.own = true; this.P.renderOrder = 4; add.add(this.P)
    st.upd.push(() => { uPx.value = st.ren.domElement.height / (2 * Math.tan(st.cam.fov * Math.PI / 360)) })
  }
  put(i: number, x: number, y: number, z: number, c: string | Color, a: number, s: number) { const q = this.q.set(c); this.p.setXYZ(i, x, y, z); this.c.setXYZW(i, q.r, q.g, q.b, a); this.s.setX(i, a > .003 ? s : 0) }
  done() { this.p.needsUpdate = this.c.needsUpdate = this.s.needsUpdate = true }
}
