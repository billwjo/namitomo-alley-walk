import { AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, Color, GLSL3, InstancedMesh, Matrix4, Mesh, Points, Quaternion, Euler, ShaderMaterial, SphereGeometry, Vector3 } from 'three'
import { ink, shared, NOISE } from './ink.js'

const GREENS = ['#6f9f4e', '#4f8650', '#8fb85a', '#3f7355', '#a9c468'], BLOOMS = ['#f6b7c0', '#fff1d8', '#f3c65a', '#e9808a']
const p = new Vector3(), q = new Quaternion(), s = new Vector3(), e = new Euler()

/** One leaf: a pointed oval, folded slightly along the middle. */
const LEAF = new BufferGeometry()
LEAF.setAttribute('position', new BufferAttribute(new Float32Array([0, 0, 0, -0.32, 0.38, 0.09, 0, 0.45, 0, 0.32, 0.38, 0.09, 0, 1, -0.06]), 3))
LEAF.setAttribute('uv', new BufferAttribute(new Float32Array([0.5, 0, 0, 0.45, 0.5, 0.5, 1, 0.45, 0.5, 1]), 2))
LEAF.setIndex([0, 2, 1, 0, 3, 2, 1, 2, 4, 2, 3, 4]); LEAF.computeVertexNormals()

/** Everything alive in the alley, and the sky over it. */
export class Garden {
  constructor(scene) {
    this.scene = scene; this.leaves = []; this.seed = 7
    this.sky()
  }
  r() { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647 }

  leaf(frame, at, size, color) {
    const m = new Matrix4().compose(p.set(...at), q.setFromEuler(e.set(this.r() * 2.4 - 0.4, this.r() * 6.3, this.r() * 2 - 1)), s.setScalar(size)).premultiply(frame)
    this.leaves.push([m, new Color(color).multiplyScalar(0.82 + this.r() * 0.36)])
  }

  bush(frame, [x, y, z], radius, count, flowers = false, scale = 1) {
    for (let i = 0; i < count; i++) {
      const a = this.r() * 6.3, u = this.r() * 2 - 1, k = radius * Math.cbrt(0.25 + this.r() * 0.75), c = Math.sqrt(1 - u * u)
      const bloom = flowers && this.r() < 0.28
      this.leaf(frame, [x + Math.cos(a) * c * k, y + u * k * 0.8, z + Math.sin(a) * c * k], (bloom ? 0.1 : 0.17 + this.r() * 0.1) * scale, bloom ? BLOOMS[Math.floor(this.r() * 4)] : GREENS[Math.min(4, Math.floor((u * 0.5 + 0.5) * 3 + this.r() * 2))])
    }
  }

  vine(frame, x, y, z, length) {
    let dx = 0
    for (let d = 0; d < length; d += 0.055) { dx += (this.r() - 0.5) * 0.05; this.leaf(frame, [x + dx + (this.r() - 0.5) * 0.14, y - d, z + (this.r() - 0.5) * 0.12], 0.12 + this.r() * 0.08, GREENS[Math.floor(this.r() * 5)]) }
  }

  /** Ivy on one building: over the eave, down a post, along the roof. */
  dress(frame, w, { eave, top, open, seed }) {
    this.seed = Math.abs(Math.round(seed * 991)) + 13
    const spots = Math.max(1, Math.round(w / 3.2))
    for (let i = 0; i < spots; i++) {
      const x = -w / 2 + w * (i + 0.15 + this.r() * 0.7) / spots
      if (this.r() < 0.75) {
        const wide = 0.5 + this.r() * 0.8
        for (let k = 0; k < 4; k++) this.bush(frame, [x + (k / 3 - 0.5) * wide * 2, eave + 0.16, 0.95], 0.2, 20, this.r() < 0.3)
        for (let k = 0; k < 6; k++) this.vine(frame, x + (this.r() - 0.5) * wide * 2, eave + 0.05, 1.04, open ? 0.12 + this.r() * 0.2 : 0.25 + this.r() * 0.75)
      }
      if (this.r() < 0.8) for (let k = 0; k < 4; k++) this.bush(frame, [x + this.r() * 1.6 - 0.8, top + 0.12, 0.6], 0.3, 22, false, 1.25)
    }
    if (!open) { const side = this.r() < 0.5 ? -1 : 1; for (let k = 0; k < 5; k++) this.vine(frame, side * (w / 2 - 0.05 - this.r() * 0.35), 2.7, 0.18, 1 + this.r() * 1.7) }
  }

  build(lamps) {
    // Keep ivy clear of the lanterns.
    this.leaves = this.leaves.filter(([m]) => { p.setFromMatrixPosition(m); return !lamps.some(l => l.sway && Math.abs(p.z - l.position.z) < 0.42 && Math.abs(p.x - l.position.x) < 0.5 && Math.abs(p.y - l.position.y) < 0.55) })
    const mat = ink({ pattern: 'leaf', id: 0.05, smooth: true, double: true }), mesh = new InstancedMesh(LEAF, mat, this.leaves.length)
    this.leaves.forEach(([m, c], i) => { mesh.setMatrixAt(i, m); mesh.setColorAt(i, c) })
    mesh.frustumCulled = false; this.scene.add(mesh); this.count = this.leaves.length; this.leaves = null
    // Petals on the air.
    this.petals = new InstancedMesh(LEAF, mat, 36); this.petals.frustumCulled = false
    this.fall = Array.from({ length: 36 }, (_, i) => { this.petals.setColorAt(i, new Color(BLOOMS[i % 4])); return { x: Math.random() * 4.4 - 2.2, y: Math.random() * 5, z: -Math.random() * 16, k: Math.random() * 9 } })
    this.scene.add(this.petals)
    // Fireflies.
    const n = 240, pos = new Float32Array(n * 3), geo = new BufferGeometry()
    for (let i = 0; i < n; i++) pos.set([Math.random() * 4.2 - 2.1, 0.3 + Math.random() * 3.2, -3 - Math.random() * 98], i * 3)
    geo.setAttribute('position', new BufferAttribute(pos, 3))
    this.flies = new Points(geo, new ShaderMaterial({
      glslVersion: GLSL3, transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { uTime: shared.uTime, on: { value: 0 }, unit: { value: 1 } },
      vertexShader: `uniform float uTime, unit; out float a; void main(){ vec3 p = position; float k = position.x * 40. + position.z * 7.;
        p += vec3(sin(uTime * .5 + k), sin(uTime * .7 + k * 1.7) * .6, cos(uTime * .4 + k * .6)) * .35; vec4 v = viewMatrix * vec4(p, 1.);
        a = smoothstep(-.1, .9, sin(uTime * 1.2 + k * 3.)) * smoothstep(.8, 2.2, -v.z) * (1. - smoothstep(16., 26., -v.z)); gl_PointSize = unit * .1 / max(-v.z, .5); gl_Position = projectionMatrix * v; }`,
      fragmentShader: `precision highp float; uniform float on; in float a; layout(location=0) out vec4 o; layout(location=1) out vec4 i;
        void main(){ float r = 1. - clamp(length(gl_PointCoord - .5) * 2., 0., 1.); o = vec4(vec3(1., .92, .5) * (r * r * .8 + smoothstep(.62, .7, r) * 1.2), a * on); i = vec4(0.); }`,
    }))
    this.flies.frustumCulled = false; this.scene.add(this.flies)
  }

  sky() {
    this.dome = new Mesh(new SphereGeometry(110, 32, 20), new ShaderMaterial({
      glslVersion: GLSL3, side: BackSide, depthWrite: false, uniforms: { uTime: shared.uTime },
      vertexShader: 'out vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `precision highp float; in vec3 d; uniform float uTime; layout(location=0) out vec4 o; layout(location=1) out vec4 info;
        ${NOISE}
        float puff(vec2 p){ vec2 i = floor(p), f = fract(p); float m = 1.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 c = vec2(x, y), r = c + .2 + .6 * h22(i + c) - f; m = min(m, dot(r, r)); } return 1. - m; }
        float heap(vec2 p){ return vnoise(p * vec2(.95, 1.25) + 2.) * .62 + vnoise(p * 2.1 + 5.) * .22 + puff(p * 2.6) * .15 + puff(p * 5.7 + 8.) * .08 + puff(p * 12. + 3.) * .035; }
        void main(){
          vec3 n = normalize(d); float h = n.y;
          vec3 c = mix(vec3(.33, .50, .62), vec3(.12, .24, .45), smoothstep(-.02, .32, h)); c = mix(c, vec3(.055, .115, .29), smoothstep(.25, .85, h));
          vec2 g = n.xz / (h + .5) * 26.; float r = h21(floor(g));
          c += step(.93, r) * smoothstep(.16, .03, length(fract(g) - .5)) * (.55 + .45 * sin(uTime * 1.5 + r * 400.)) * vec3(1., .95, .8) * smoothstep(.1, .4, h);
          vec3 md = normalize(vec3(.1, .37, -.92)); float m = dot(n, md);
          c += vec3(.30, .36, .36) * pow(max(m, 0.), 60.) + vec3(.1, .13, .15) * pow(max(m, 0.), 8.);
          c = mix(c, vec3(1., .95, .78) * (.93 + .1 * vnoise(n.xy * 60.)), smoothstep(.9972, .9976, m));
          // Heaped summer clouds, lit from the moon's side.
          vec2 p = vec2(atan(n.x, -n.z) * 2.6 + uTime * .006, h * 4.2); vec2 toMoon = normalize(vec2(.1 * 2.6 - p.x + .001, .37 * 4.2 - p.y)) * .16;
          float a = heap(p) - .22 * smoothstep(.3, 1., h), b = heap(p + toMoon) - .22 * smoothstep(.3, 1., h);
          float cover = smoothstep(.60, .63, a), lit = smoothstep(-.02, .13, a - b), core = smoothstep(.6, .85, a);
          vec3 cloud = mix(vec3(.20, .33, .50), vec3(.42, .56, .68), core * .7); cloud = mix(cloud, vec3(.86, .88, .82), lit * .75);
          c = mix(c, cloud, cover * .94);
          o = vec4(c, 1.); info = vec4(0., 0., 100., .05);
        }`,
    }))
    this.dome.renderOrder = -1; this.dome.frustumCulled = false; this.scene.add(this.dome)
  }

  update(dt, time, camera, on) {
    this.dome.position.copy(camera.position)
    this.flies.material.uniforms.on.value = on; this.flies.material.uniforms.unit.value = innerHeight * devicePixelRatio
    const m = new Matrix4()
    this.fall.forEach((f, i) => {
      f.y -= dt * 0.28; f.x += Math.sin(time * 0.8 + f.k) * dt * 0.25
      const z = camera.position.z + 1 - ((((camera.position.z - f.z) % 16) + 16) % 16)
      if (f.y < 0.02) { f.y = 4.8; f.x = Math.random() * 4.4 - 2.2 }
      this.petals.setMatrixAt(i, m.compose(p.set(f.x, f.y, z), q.setFromEuler(e.set(time * 0.9 + f.k, f.k * 3, time * 0.6 + f.k)), s.setScalar(0.075)))
    })
    this.petals.instanceMatrix.needsUpdate = true
  }
}
