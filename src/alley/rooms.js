import { BufferAttribute, BufferGeometry, DoubleSide, GLSL3, Group, ImageLoader, Mesh, ShaderMaterial, Texture, LinearFilter, LinearMipmapLinearFilter } from 'three'
import { EYE, HALF, LOOP, PICTURE, N, PITCH, ROOMS, STAND, mod, side } from './plan.js'
import { FOG } from './light.js'
import { clip, moving } from './reel.js'

const base = import.meta.env.BASE_URL.replace(/\/?$/, '/')
const load = file => new ImageLoader().loadAsync(base + 'rooms/' + file)
const RELIEF = .5         // 1 is the true depth of the room; less keeps people from stretching when seen from the side
export const SWING = .44   // radians, about 25 degrees
const ease = (x, a, b) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

/**
 * A photograph pushed back into depth. Every point slides along its own line of sight from the spot where you
 * stand, so from there it is exactly the supplied picture and from anywhere else it is a room.
 */
function relief(img, { near, far, relief = RELIEF }, cols, rows) {
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0)
  const px = x.getImageData(0, 0, c.width, c.height).data
  // Grow whatever is in front by a few pixels, so what stretches behind a person is wall, not hair.
  const W = c.width, H = c.height, grown = new Uint8Array(W * H), R = 4
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    let m = 0
    for (let b = -R; b <= R; b += 2) for (let a = -R; a <= R; a += 2) if (a * a + b * b <= R * R + 1) m = Math.max(m, px[(Math.max(0, Math.min(H - 1, j + b)) * W + Math.max(0, Math.min(W - 1, i + a))) * 4])
    grown[j * W + i] = m
  }
  const depth = (u, v) => grown[Math.round(v * (H - 1)) * W + Math.round(u * (W - 1))] / 255
  const pos = new Float32Array((cols + 1) * (rows + 1) * 3), index = new Uint32Array(cols * rows * 6)
  for (let j = 0, n = 0; j <= rows; j++) for (let i = 0; i <= cols; i++, n += 3) {
    const u = i / cols, v = j / rows, dx = (u - .5) * PICTURE[0] / STAND, dy = (.5 - v) * PICTURE[1] / STAND
    let z = 1 / (1 / far + (1 / near - 1 / far) * depth(u, v))
    z = STAND + (z - STAND) * relief
    z += (STAND + .05 - z) * (1 - ease(Math.min(u, 1 - u), .0, .07))              // meet the piers at both sides
    if (dy > 0) z += (Math.min(z, STAND + .05) - z) * ease(v, .06, 0)
    if (dy < 0) z = Math.min(z, (EYE - .004) / -dy)                               // the photographed floor lies on the real one
    pos.set([dx * z, dy * z, -z], n)
  }
  for (let j = 0, n = 0; j < rows; j++) for (let i = 0; i < cols; i++, n += 6) { const a = j * (cols + 1) + i, b = a + cols + 1; index.set([a, b, a + 1, b, b + 1, a + 1], n) }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(pos, 3)); g.setIndex(new BufferAttribute(index, 1)); g.computeBoundingSphere()
  return g
}

export class Rooms {
  constructor({ small, anisotropy }) {
    this.group = new Group(); this.small = small; this.anisotropy = anisotropy
    this.list = ROOMS.map((r, i) => ({ ...r, i, ready: 0, meshes: [] }))
  }
  async loadOne(i) {
    const r = this.list[i], [img, deep] = await Promise.all([load(r.id + (this.small ? '-s' : '') + '.webp'), load(r.id + '-depth.png')])
    const t = new Texture(img); t.anisotropy = this.anisotropy; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.needsUpdate = true
    r.material = new ShaderMaterial({
      glslVersion: GLSL3, side: DoubleSide, transparent: true, uniforms: { picture: { value: t }, awake: { value: 0 }, clip: { value: null }, play: { value: 0 }, soft: { value: Math.log2(img.width / 854) + 1 } },
      vertexShader: 'out vec3 L; out float D; void main(){ L = position; vec4 v = modelViewMatrix * vec4(position, 1.); D = length(v.xyz); gl_Position = projectionMatrix * v; }',
      fragmentShader: `precision highp float; uniform sampler2D picture; uniform sampler2D clip; uniform float awake, play, soft; in vec3 L; in float D; out vec4 o;
      void main(){
        vec2 q = L.xy / -L.z * ${STAND.toFixed(1)} / vec2(${PICTURE[0].toFixed(3)}, ${PICTURE[1].toFixed(3)}) + .5;
        vec2 e = min(q, 1. - q);
        float a = smoothstep(0., .016, e.x) * smoothstep(0., .02, e.y);
        vec3 c = texture(picture, q).rgb;
        if (play > 0.) {
          // The clips are a 3.3% tighter crop of the stills. Where nothing has moved, keep the still: it is three times sharper.
          vec2 v = (q - .5) * vec2(1.0326, 1.0334) + .5, w = min(v, 1. - v), p = vec2(1.3 / 854., 1.3 / 480.);
          vec3 m = texture(clip, v).rgb;
          vec3 near = (m * 2. + texture(clip, v + p).rgb + texture(clip, v - p).rgb + texture(clip, v + vec2(p.x, -p.y)).rgb + texture(clip, v + vec2(-p.x, p.y)).rgb) / 6. + .008;
          float still = 1. - smoothstep(.026, .075, length(near - textureLod(picture, q, soft).rgb));
          c = mix(c, mix(m + .008, c, still), play * step(0., min(w.x, w.y)));
        }
        o = vec4(mix(${FOG}, c, exp(-D * D * .0034)), a * awake);
      }`,
    })
    const g = relief(deep, r, this.small ? 160 : 256, this.small ? 90 : 144), s = side(i)
    for (const k of [1, 0, -1]) {
      const m = new Mesh(g, r.material); m.position.set(-s * (STAND - HALF), EYE, -i * PITCH + k * LOOP); m.rotation.y = -s * Math.PI / 2; m.userData = { s, z: m.position.z }
      this.group.add(m); r.meshes.push(m)
    }
    r.ready = 1
  }
  /**
   * A photograph has no sides, so a room you are not in front of swings towards you, hinged on its far edge.
   * The post beside it hides the gap. Within half a metre of the middle it is dead straight: the supplied picture.
   */
  face(z) {
    for (const r of this.list) for (const m of r.meshes) {
      const { s, z: home } = m.userData, d = z - home, way = Math.sign(d) || 1, a = s * way * SWING * ease(Math.abs(d), .5, 4.5)
      const ex = s * HALF, ez = home - way * PICTURE[0] / 2, x = -s * (STAND - HALF) - ex, b = home - ez, c = Math.cos(a), n = Math.sin(a)
      m.position.set(ex + x * c + b * n, EYE, ez - x * n + b * c); m.rotation.y = -s * Math.PI / 2 + a
    }
  }
  /** Phones saving power only start a film during a tap: call this from one. */
  wake() { for (const r of this.list) if (r.on && r.video.paused) r.video.play().catch(() => {}) }
  /** Rooms within two steps move; the rest wait. */
  update(dt, at, playing) {
    for (const r of this.list) {
      if (!r.ready) continue
      const u = r.material.uniforms; u.awake.value = Math.min(1, u.awake.value + dt * 1.6)
      const d = Math.abs(mod(at - r.i + N / 2, N) - N / 2), on = playing && d < 1.7
      if (on && !r.video) { r.video = clip(base + 'rooms/' + r.id + '.mp4', document.querySelector('.picture')); u.clip.value = moving(r.video) }
      if (r.video && on !== !!r.on) { r.on = on; if (on) r.video.play().catch(() => {}); else r.video.pause() }
      if (r.video?.readyState >= 2 && r.video.currentTime > 0) u.play.value = Math.min(1, u.play.value + dt * 2)
    }
  }
}
