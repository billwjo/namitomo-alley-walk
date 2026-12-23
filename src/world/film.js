import { Color, GLSL3, HalfFloatType, Mesh, NearestFilter, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, Vector2, WebGLRenderTarget } from 'three'
import { NOISE } from './ink.js'

/** Look of the final image. Turn any of these to 0 to remove it. */
export const LOOK = { lines: 0.62, grain: 0.02, dust: 0, scratches: 0, halation: 1.1, vignette: 0.24, brush: 1 }

const vertexShader = 'out vec2 uvv; void main(){ uvv = uv; gl_Position = vec4(position.xy, 0., 1.); }'

/** Draws the scene, then lines, lamp glow, film wear and mask views over it. */
export class Film {
  constructor(renderer, calm) {
    this.renderer = renderer
    this.calm = calm
    this.target = new WebGLRenderTarget(4, 4, { count: 2, type: HalfFloatType, samples: 4 })
    this.target.textures[1].minFilter = this.target.textures[1].magFilter = NearestFilter
    this.a = new WebGLRenderTarget(4, 4, { type: HalfFloatType, depthBuffer: false })
    this.b = this.a.clone()
    this.quad = new Mesh(new PlaneGeometry(2, 2)); this.quad.frustumCulled = false
    this.scene = new Scene(); this.scene.add(this.quad)
    this.camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1)
    const make = (uniforms, body) => new ShaderMaterial({ glslVersion: GLSL3, depthTest: false, depthWrite: false, vertexShader, uniforms, fragmentShader: `precision highp float; in vec2 uvv; layout(location=0) out vec4 o; ${body}` })
    this.blur = make({ tex: { value: null }, dir: { value: new Vector2() }, cut: { value: 0 } }, `
      uniform sampler2D tex; uniform vec2 dir; uniform float cut;
      void main(){ vec3 s = vec3(0.); float w = 0.;
        for (int i = -7; i <= 7; i++) { float g = exp(-float(i*i) / 30.); vec3 c = min(texture(tex, uvv + dir * float(i)).rgb, vec3(2.)); s += max(c - cut, 0.) * g; w += g; }
        o = vec4(s / w, 1.); }`)
    this.final = make({
      tex: { value: this.target.textures[0] }, info: { value: this.target.textures[1] }, glow: { value: this.b.texture },
      px: { value: new Vector2() }, aspect: { value: 1 }, time: { value: 0 }, mask: { value: 0 }, worn: { value: 0 }, line: { value: 1 },
      k1: { value: new Color() }, k2: { value: new Color() },
    }, `
      uniform sampler2D tex, info, glow; uniform vec2 px; uniform float aspect, time, worn, line; uniform int mask; uniform vec3 k1, k2;
      ${NOISE}
      float edges(vec2 uv){
        vec4 c = texture(info, uv); float e = 0.; vec2 d = px * line;
        vec4 l = texture(info, uv - vec2(d.x,0)), r = texture(info, uv + vec2(d.x,0)), u = texture(info, uv + vec2(0,d.y)), b = texture(info, uv - vec2(0,d.y));
        e = max(e, smoothstep(.012, .04, (abs(l.z + r.z - 2.*c.z) + abs(u.z + b.z - 2.*c.z)) / max(c.z, .3)));
        e = max(e, .85 * smoothstep(.25, .6, length(l.xy - r.xy) + length(u.xy - b.xy)));
        e = max(e, .6 * step(.002, abs(l.w - r.w) + abs(u.w - b.w)));
        if (abs(c.w - .05) < .004) e *= .22;   // leaves are painted, not outlined
        return e * (1. - smoothstep(9., 34., c.z) * .75);
      }
      // Kuwahara filter: averages the calmest of four neighbouring patches, which reads as brush dabs.
      vec3 brushed(vec2 uv){
        vec3 best = vec3(0.); float low = 1e9;
        for (int k = 0; k < 4; k++) {
          vec2 s = vec2(k % 2 == 0 ? -1. : 1., k < 2 ? -1. : 1.); vec3 m = vec3(0.), v = vec3(0.);
          for (int y = 0; y < 3; y++) for (int x = 0; x < 3; x++) { vec3 c = min(texture(tex, uv + vec2(x, y) * s * px * line * 1.15).rgb, 2.); m += c; v += c * c; }
          m /= 9.; v = abs(v / 9. - m * m); float t = v.r + v.g + v.b;
          if (t < low) { low = t; best = m; }
        }
        return best;
      }
      void main(){
        vec2 uv = uvv, sc = (uvv - .5) * vec2(aspect, 1.);
        if (mask == 2) uv.x += sin(uv.y * 26. + time * 3.) * .004 * worn;
        if (mask == 5) { vec2 cells = vec2(170. * aspect, 170.); uv = mix(uv, (floor(uv * cells) + .5) / cells, step(.5, worn)); }
        // The outline wobbles very slightly, like a pen.
        vec2 wob = (vec2(vnoise(uv * 160.), vnoise(uv * 160. + 40.)) - .5) * px * 1.4;
        vec3 c = mix(texture(tex, uv).rgb, brushed(uv), ${LOOK.brush.toFixed(2)});
        float e = edges(uv + wob) * ${LOOK.lines.toFixed(2)}, l = dot(c, vec3(.3,.55,.15));
        // Dark ink where it is lit, pale pencil where it is not.
        c = mix(c, mix(vec3(.13,.21,.34), c * vec3(.34,.24,.27) + vec3(.03,.02,.04), smoothstep(.07, .2, l)), e * (1. - smoothstep(.95, 1.3, l) * .7));
        vec3 g = texture(glow, uv).rgb;
        c += g * vec3(1., .72, .42) * ${LOOK.halation.toFixed(2)};
        c = c / (1. + max(max(c.r, max(c.g, c.b)) - .85, 0.));
        l = dot(c, vec3(.3,.55,.15));
        if (mask > 0) {
          vec3 m = c; float s = smoothstep(.18, .22, l) * .5 + smoothstep(.42, .47, l) * .5;
          if (mask == 1) m = mix(mix(vec3(.09,.03,.09), vec3(.82,.16,.12), smoothstep(.1,.13,l)), vec3(1.,.93,.82), smoothstep(.4,.44,l));
          if (mask == 2) m = vec3(l * 1.7 + .06, l * l * 1.1, l * .22);
          if (mask == 3) m = mix(vec3(.02,.12,.17), vec3(.62,1.,.78), pow(l, .6));
          if (mask == 4) m = mix(mix(vec3(.16,.05,.13), vec3(.86,.47,.12), s), vec3(1.,.88,.5), smoothstep(.55,.6,l));
          if (mask == 5) m = vec3(.1,1.,.42) * pow(l, .75) * (.72 + .28 * sin(uvv.y / px.y * .9)) + vec3(0.,.05,.03);
          if (mask == 6) m = vec3(.93,.96,1.) * pow(1. - l, 1.7) + vec3(.02,.02,.09);
          c = mix(c, m, worn);
          vec2 q = vec2(abs(sc.x) - .36 * min(aspect, 1.5), sc.y);
          float hole = length(q / vec2(.62 * min(aspect, 1.5), .52));
          c *= 1. - smoothstep(.9, 1.02, hole) * .93 * worn;
        }
        c *= 1. - ${LOOK.vignette.toFixed(2)} * smoothstep(.35, 1.05, length(sc / vec2(max(aspect, .75), 1.)) * 1.35);
        c *= .975 + .05 * vnoise(gl_FragCoord.xy / line * .55);   // paper tooth
        // Film wear, redrawn twelve times a second.
        float f = floor(time * 12.); vec2 gp = floor(uvv / px / max(line, 1.));
        float grain = h21(mod(gp + f * vec2(17., 31.), 997.)) + h21(mod(floor(gp * .5) + f * 13., 991.)) - 1.;
        c += grain * ${LOOK.grain.toFixed(2)} * (.55 + .8 * sqrt(max(l, 0.)));
        for (int i = 0; i < 5; i++) {
          vec2 r = h22(vec2(f, float(i) * 7.3)), d = (uvv - r) * vec2(aspect, 1.);
          float on = step(.55, h21(vec2(f * 1.7, float(i)))), size = .0008 + .0022 * h21(vec2(float(i), f));
          c = mix(c, i < 2 ? vec3(.95,.9,.8) : vec3(.03), (1. - smoothstep(size * .7, size, length(d))) * on * ${LOOK.dust.toFixed(2)});
        }
        float sx = h21(vec2(floor(time * 2.5), 3.)), sOn = step(.6, h21(vec2(floor(time * 2.5), 8.)));
        c += (1. - smoothstep(px.x * .5, px.x * 1.5, abs(uvv.x - sx))) * sOn * .3 * ${LOOK.scratches.toFixed(2)};
        o = vec4(c, 1.);
      }`)
  }

  resize(w, h, ratio) {
    this.target.setSize(w, h)
    const bw = Math.max(2, Math.round(w / ratio / 4)), bh = Math.max(2, Math.round(h / ratio / 4))
    this.a.setSize(bw, bh); this.b.setSize(bw, bh)
    this.final.uniforms.px.value.set(1 / w, 1 / h)
    this.final.uniforms.aspect.value = w / h
    this.final.uniforms.line.value = Math.max(1, ratio * 0.75)
  }

  pass(material, target) { this.quad.material = material; this.renderer.setRenderTarget(target); this.renderer.render(this.scene, this.camera) }

  render(scene, camera, time) {
    const u = this.blur.uniforms, w = this.a.width, h = this.a.height
    this.renderer.setRenderTarget(this.target)
    this.renderer.render(scene, camera)
    u.tex.value = this.target.textures[0]; u.cut.value = 0.86; u.dir.value.set(2.1 / w, 0); this.pass(this.blur, this.a)
    u.tex.value = this.a.texture; u.cut.value = 0; u.dir.value.set(0, 2.1 / h); this.pass(this.blur, this.b)
    this.final.uniforms.time.value = this.calm ? 1 : time
    this.pass(this.final, null)
  }
}
