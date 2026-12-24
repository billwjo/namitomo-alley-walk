import { GLSL3, HalfFloatType, LinearFilter, Mesh, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, Vector2, WebGLRenderTarget } from 'three'

/** The film stock. Everything on screen goes through this. */
export const LOOK = { grain: .085, fade: .05, warmth: .5, colour: .92, halo: .45, vignette: .26, softness: .6 }

const quad = new Mesh(new PlaneGeometry(2, 2)), flat = new Scene().add(quad), lens = new OrthographicCamera(-1, 1, 1, -1, 0, 1)
const pass = (body, uniforms) => new ShaderMaterial({ glslVersion: GLSL3, depthTest: false, depthWrite: false, uniforms, vertexShader: 'out vec2 uv0; void main(){ uv0 = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `precision highp float; in vec2 uv0; out vec4 o; uniform sampler2D map; ${body}` })

export class Film {
  constructor(renderer) {
    this.r = renderer; const t = (o = {}) => new WebGLRenderTarget(4, 4, { minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false, ...o })
    this.scene = t({ depthBuffer: true, samples: 4 }); this.a = t({ type: HalfFloatType }); this.b = t({ type: HalfFloatType })
    this.bright = pass('uniform vec2 px; void main(){ vec3 c = vec3(0.); for (int y = 0; y < 2; y++) for (int x = 0; x < 2; x++) c += texture(map, uv0 + (vec2(x, y) - .5) * px * 2.).rgb; c *= .25; o = vec4(c * smoothstep(.52, .95, max(c.r, max(c.g, c.b))), 1.); }', { map: { value: null }, px: { value: new Vector2() } })
    this.blur = pass('uniform vec2 dir; void main(){ vec3 c = vec3(0.); float w = 0.; for (float i = -8.; i <= 8.; i++) { float k = exp(-i * i / 26.); c += texture(map, uv0 + dir * i).rgb * k; w += k; } o = vec4(c / w, 1.); }', { map: { value: null }, dir: { value: new Vector2() } })
    this.print = pass(`uniform sampler2D halo; uniform vec2 px; uniform float frame, scale; uniform float grain, fade, warmth, colour, halation, vignette, softness;
      float h(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
      void main(){
        vec2 uv = uv0 + (vec2(h(vec2(frame, 1.)), h(vec2(frame, 2.))) - .5) * px * scale * .7;            // the frame never sits quite still
        vec2 s = px * scale * softness;
        vec3 c = texture(map, uv).rgb * .4 + (texture(map, uv + vec2(s.x, 0.)).rgb + texture(map, uv - vec2(s.x, 0.)).rgb + texture(map, uv + vec2(0., s.y)).rgb + texture(map, uv - vec2(0., s.y)).rgb) * .15;
        c += texture(halo, uv).rgb * vec3(1., .46, .24) * halation;
        float l = dot(c, vec3(.299, .587, .114)); c = mix(vec3(l), c, colour);
        c *= mix(vec3(1.), vec3(1.05, 1., .90), warmth);
        c = mix(c, vec3(1., .93, .84) * .5, fade * (1. - l) * .55);
        vec2 g = uv0 / px / scale; vec2 at = vec2(h(vec2(frame, 5.)), h(vec2(frame, 9.))) * 400.;
        float gr = n(g / 1.15 + at) + n(g / 2.1 + at.yx) * .6 - .8;
        c += gr * grain * 1.7 * (.35 + .65 * smoothstep(0., .25, l)) * (1. - smoothstep(.65, 1.05, l) * .7);
        vec2 e = uv0 - .5; c *= 1. - vignette * smoothstep(.12, .56, dot(e, e) * 1.25);
        o = vec4(c, 1.);
      }`, { map: { value: null }, halo: { value: null }, px: { value: new Vector2() }, frame: { value: 0 }, scale: { value: 1 }, grain: { value: LOOK.grain }, fade: { value: LOOK.fade }, warmth: { value: LOOK.warmth }, colour: { value: LOOK.colour }, halation: { value: LOOK.halo }, vignette: { value: LOOK.vignette }, softness: { value: LOOK.softness } })
  }
  resize(w, h, scale) {
    this.scene.setSize(w, h); const q = Math.max(1, Math.round(4 * scale / 1.5)); this.w = Math.ceil(w / q); this.h = Math.ceil(h / q); this.a.setSize(this.w, this.h); this.b.setSize(this.w, this.h)
    this.bright.uniforms.px.value.set(1 / w, 1 / h); this.print.uniforms.px.value.set(1 / w, 1 / h); this.print.uniforms.scale.value = scale
  }
  draw(material, map, to) { quad.material = material; material.uniforms.map.value = map; this.r.setRenderTarget(to); this.r.render(flat, lens) }
  finish(time, still) {
    this.draw(this.bright, this.scene.texture, this.a)
    for (const k of [1, 2.6]) { this.blur.uniforms.dir.value.set(k / this.w, 0); this.draw(this.blur, this.a.texture, this.b); this.blur.uniforms.dir.value.set(0, k / this.h); this.draw(this.blur, this.b.texture, this.a) }
    this.print.uniforms.halo.value = this.a.texture; this.print.uniforms.frame.value = still ? 1 : Math.floor(time * 24) % 997
    this.draw(this.print, this.scene.texture, null)
  }
}
