import { GLSL3, LinearFilter, Mesh, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, VideoTexture } from 'three'

/** Safari is only dependable with films that are in the page, so each one lives in `home`, behind the canvas. */
export function clip(src, home, first = false) {
  const v = document.createElement('video')
  Object.assign(v, { muted: true, defaultMuted: true, loop: true, playsInline: true, preload: 'auto', crossOrigin: 'anonymous', src }); v.setAttribute('playsinline', ''); v.setAttribute('muted', '')
  v.className = first ? 'reel' : 'clip'; v.autoplay = first; v.tabIndex = -1; v.setAttribute('aria-hidden', 'true'); v.disablePictureInPicture = true; home.prepend(v)
  return v
}
export function moving(v) { const t = new VideoTexture(v); t.minFilter = t.magFilter = LinearFilter; t.generateMipmaps = false; return t }

/** The street film. Drawn over the alley, under the same grain, so one can dissolve into the other. */
export class Reel {
  constructor(src, home) {
    this.src = src; this.home = home; this.video = null; this.alpha = 0; this.push = 0; this.dim = 0
    this.material = new ShaderMaterial({
      glslVersion: GLSL3, transparent: true, depthTest: false, depthWrite: false,
      uniforms: { map: { value: null }, fit: { value: [1, 1] }, alpha: { value: 0 }, dim: { value: 0 } },
      vertexShader: 'out vec2 q; void main(){ q = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: 'precision highp float; in vec2 q; out vec4 o; uniform sampler2D map; uniform vec2 fit; uniform float alpha, dim; void main(){ o = vec4(texture(map, (q - vec2(.5, .47)) * fit + vec2(.5, .47)).rgb * (1. - dim), alpha); }',
    })
    this.scene = new Scene().add(new Mesh(new PlaneGeometry(2, 2), this.material)); this.lens = new OrthographicCamera(-1, 1, 1, -1, 0, 1)
  }
  get ready() { return !!this.video && this.video.readyState >= 2 }
  play() {
    if (!this.video) { this.video = clip(this.src, this.home, true); this.material.uniforms.map.value = moving(this.video) }
    return this.video.play()
  }
  pause() { this.video?.pause() }
  draw(renderer, aspect) {
    if (!this.ready || this.alpha <= 0) return
    const a = this.video.videoWidth / this.video.videoHeight, z = 1 / (1 + this.push * .45), u = this.material.uniforms
    u.fit.value = aspect > a ? [z, z * a / aspect] : [z * aspect / a, z]; u.alpha.value = Math.min(1, this.alpha); u.dim.value = this.dim
    renderer.autoClear = false; renderer.render(this.scene, this.lens); renderer.autoClear = true
  }
}
