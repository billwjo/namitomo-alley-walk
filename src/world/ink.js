import { Color, DoubleSide, FrontSide, GLSL3, ShaderMaterial, Vector3 } from 'three'

export const LAMPS = 16   // lights evaluated per pixel; the nearest ones are chosen each frame
export const PATTERN = { plain: 0, wood: 1, plaster: 2, stone: 3, ribs: 4, leaf: 5, steel: 6 }

/** Uniforms shared by every surface. */
export const shared = {
  uTime: { value: 0 },
  uLampPos: { value: Array.from({ length: LAMPS }, () => new Vector3(0, -99, 0)) },
  uLampCol: { value: Array.from({ length: LAMPS }, () => new Color(0, 0, 0)) },
}

export const NOISE = /* glsl */`
  float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  vec2 h22(vec2 p){ return vec2(h21(p), h21(p + 19.7)); }
  float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
    return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
  float fbm(vec2 p){ return vnoise(p)*.55 + vnoise(p*2.1+7.)*.3 + vnoise(p*4.3+3.)*.15; }`

const vertexShader = /* glsl */`
  uniform float uTime, uId, uPush, uSplit, uPhase, uDrop;
  out vec3 vLocal, vSize, vWorld, vNormal; out vec2 vUv; out float vId; out vec3 vTint;
  void main(){
    vec3 p = position;
    #ifdef CLOTH
      float k = clamp(-p.y / uDrop, 0., 1.);
      float a = uPush * k + .05 * k * sin(uTime * 1.4 + uPhase);
      p.z += sin(p.x * 11. + uPhase) * .03 * (.3 + k) + sin(p.y * 6. + uTime * 5. + uPhase) * k * min(abs(uPush), 1.) * .08 + sin(a) * -p.y;
      p.x += uSplit * k * k;
      p.y *= cos(a);
    #endif
    mat4 m = modelMatrix;
    #ifdef USE_INSTANCING
      m = modelMatrix * instanceMatrix;
    #endif
    vTint = vec3(1.);
    #ifdef USE_INSTANCING_COLOR
      vTint = instanceColor;
    #endif
    vSize = vec3(length(m[0].xyz), length(m[1].xyz), length(m[2].xyz));
    vLocal = position * vSize;
    vNormal = normalize(mat3(m) * (normal / (vSize * vSize)));
    vUv = uv;
    vId = uId > 0. ? uId : fract(dot(m[3].xyz, vec3(3.17, 5.31, 1.73)));
    vec4 w = m * vec4(p, 1.);
    #if PATTERN == 5
      float breeze = sin(uTime * 1.1 + w.x * 1.3 + w.z * .9) + .5 * sin(uTime * 2.7 + w.z * 3.);
      w.xyz += vec3(.018, .008, .014) * breeze * (.4 + position.y);
    #endif
    vWorld = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }`

const fragmentShader = /* glsl */`
  precision highp float;
  layout(location = 0) out vec4 oColor;
  layout(location = 1) out vec4 oInfo;   // for the line pass: normal, distance, object id
  in vec3 vLocal, vSize, vWorld, vNormal; in vec2 vUv; in float vId; in vec3 vTint;
  uniform vec3 uColor; uniform sampler2D uMap, uForm; uniform float uKey, uGlow, uSmooth, uTime;
  uniform vec3 uLampPos[${LAMPS}], uLampCol[${LAMPS}];
  ${NOISE}
  void main(){
    vec3 col = uColor * vTint, n = normalize(vNormal);
    if (!gl_FrontFacing) n = -n;
    #ifdef USE_ART
      vec4 art = texture(uMap, vUv);
      if (art.a < .5) discard;
      col *= art.rgb;
    #endif
    vec3 an = abs(vNormal);
    vec2 q = an.y > .6 ? vLocal.xz : vec2(vLocal.x + vLocal.z, vLocal.y);
    float id = vId, wet = 0.;
    #if PATTERN == 1
      vec2 g = vSize.y > max(vSize.x, vSize.z) ? q : q.yx;
      float grain = vnoise(vec2(g.x * 42. + vId * 50., g.y * 1.3));
      col *= .74 + .4 * vnoise(vec2(g.x * 9. + vId * 90., g.y * .7)) - .22 * smoothstep(.66, .8, grain);
    #elif PATTERN == 2
      col *= .86 + .22 * fbm(q * vec2(2.2, 1.1) + vId * 9.);
      col *= mix(.76, 1., smoothstep(-.1, .8, vWorld.y + fbm(q * 3.) * .5));
      col = mix(col, vec3(.50, .56, .40), .3 * smoothstep(.5, .72, fbm(q * vec2(1.3, .8) + 11.) + .18 * smoothstep(1.6, .2, vWorld.y)));
    #elif PATTERN == 3
      vec2 sp = vWorld.xz * vec2(1.75, 1.45) + .3 * vec2(vnoise(vWorld.xz * 2.), vnoise(vWorld.zx * 2.));
      vec2 ip = floor(sp), fp = fract(sp); float f1 = 9., f2 = 9.; vec2 who = vec2(0.);
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
        vec2 c = vec2(x, y), o = c + .15 + .7 * h22(ip + c) - fp; float d = dot(o, o);
        if (d < f1) { f2 = f1; f1 = d; who = ip + c; } else if (d < f2) f2 = d;
      }
      float px = max(fwidth(sp.x), fwidth(sp.y)), detail = 1. - smoothstep(.06, .3, px);
      float gap = 1. - smoothstep(.03, .09 + px, sqrt(f2) - sqrt(f1));
      col *= mix(1., .74 + .5 * h21(who), detail) * (1. - gap * .6 * detail);
      float moss = smoothstep(.44, .66, fbm(vWorld.xz * .9 + 4.) + smoothstep(.9, 2.3, abs(vWorld.x)) * .2);
      col = mix(col, vec3(.30, .47, .27) * (.75 + .5 * vnoise(vWorld.xz * 14.)), moss * mix(.35, .3 + .7 * gap, detail));
      wet = (1. - gap * .5 * detail) * (1. - moss * .6);
    #elif PATTERN == 4
      float rib = sin(vLocal.x * 52.);
      col *= mix(1., smoothstep(-.5, .1, rib) * .42 + .62, 1. - smoothstep(.02, .09, fwidth(vLocal.x)));
    #elif PATTERN == 5
      col *= .72 + .5 * vUv.y;
    #elif PATTERN == 6
      // Drawn stainless steel: hard vertical bands that slide as you move past.
      float turn = an.y > .6 ? vLocal.x * 2.2 + .2 : atan(vNormal.x, vNormal.z) + vLocal.x * .5 + (cameraPosition.z - vWorld.z) * .12;
      float band = sin(turn * 5.) * .5 + sin(turn * 11. + 1.) * .3 + (vnoise(vec2(turn * 9., vLocal.y * 3.)) - .5) * .35;
      vec3 plate = mix(vec3(.40, .46, .58), mix(vec3(.60, .64, .71), vec3(.98, .88, .68), smoothstep(.45, .53, band)), smoothstep(-.14, -.04, band));
      col = (an.y > .6 ? vec3(.52, .57, .66) : mix(plate, plate * .72, smoothstep(.35, .95, abs(vNormal.x)))) * uColor;
    #endif

    // Gouache: broad dabs that drift between warm and cool.
    float dab = vnoise(q * vec2(5., 8.) + vId * 31.), wash = fbm(q * 1.4 + vId * 13.);
    #ifndef USE_ART
      col *= .92 + .16 * dab;
      col *= mix(vec3(.93, 1.02, 1.07), vec3(1.07, 1., .92), smoothstep(.3, .7, wash));
    #endif

    vec3 light = vec3(0.), streak = vec3(0.);
    vec3 eye = normalize(vWorld - cameraPosition);
    for (int i = 0; i < ${LAMPS}; i++) {
      vec3 L = uLampPos[i] - vWorld; float d2 = dot(L, L);
      float lam = max(dot(n, L * inversesqrt(d2 + 1e-4)), 0.);
      light += uLampCol[i] * (.3 + .7 * lam) / (1. + d2 * .42) * (1. - smoothstep(16., 46., d2));
      #if PATTERN == 3
        vec2 r = eye.xz; float t = dot(L.xz, r) / max(dot(r, r), 1e-4);
        if (t > 0.) {
          float side = length(r * t - L.xz), up = -eye.y * t - L.y;
          streak += uLampCol[i] * exp(-side * side * 22.) * exp(-up * up * .3);
        }
      #endif
    }
    // Two flat tones with a slightly wandering, hand-cut edge between them.
    float lum = max(light.r, max(light.g, light.b));
    if (uSmooth < .5) lum *= 1. + .42 * dot(n, normalize(vec3(-.25, .75, .6)) * vec3(1., 1., sign(cameraPosition.z - vWorld.z)));   // gives round things a shaded side
    float edge = (fbm(q * 3.1 + vId * 7.) - .5) * .24 + (vnoise(q * 16.) - .5) * .05;
    float t1 = smoothstep(.05, .20, lum + edge * .4), t2 = smoothstep(.24, .50, lum + edge), t3 = smoothstep(.75, 1.25, lum + edge);
    vec3 hue = light / max(lum, 1e-3);
    vec3 dark = col * vec3(.27, .40, .60) + vec3(.012, .032, .062);
    vec3 dim = col * mix(vec3(.46, .50, .62), hue * .74, .45);
    vec3 lit = col * mix(vec3(1.), hue, .42) * 1.12;
    vec3 c = mix(mix(mix(dark, dim, t1), lit, t2), lit * 1.22, t3);
    #ifdef USE_FORM
      // Drawn figure. The form map says how much each spot faces the lamp (r) and where it catches the edge light (g);
      // the shader decides, every frame, where light stops and shadow starts.
      vec4 form = texture(uForm, vUv);
      float power = clamp(lum * 1.5, 0., 1.25);
      float brush = (fbm(vUv * vec2(26., 34.)) - .5) * .20 + (vnoise(vUv * vec2(150., 60.)) - .5) * .10;
      float face = form.r + uKey + brush * .6;
      float on1 = smoothstep(.47, .52, face), on2 = smoothstep(.74, .80, face);
      vec3 shade = col * vec3(.56, .52, .68) + vec3(.012, .016, .04);
      vec3 sun = mix(col * vec3(1.08, .90, .68), col * vec3(1.30, 1.08, .74) + vec3(.05, .03, 0.), on2);
      c = mix(shade * .62, mix(shade, sun, on1), min(power, 1.));
      c += vec3(1., .70, .34) * smoothstep(.35, .6, form.g + brush * .5) * power * .62;
    #endif
    #if PATTERN == 3
      float broken = smoothstep(.36, .5, vnoise(vec2(vWorld.x * 2.2, vWorld.z * 7.)) + .1 * vnoise(vWorld.xz * 20.));
      c += streak * wet * broken * 1.25;
    #endif
    c = mix(c, vec3(.10, .17, .30), smoothstep(12., 48., distance(vWorld, cameraPosition)) * .8);
    c = mix(c, col * max(1., uGlow), clamp(uGlow, 0., 1.));
    oColor = vec4(c, 1.);
    oInfo = uSmooth > .5 ? vec4(0., 0., distance(vWorld, cameraPosition), id) : vec4(n.x + n.z * .5, n.y, distance(vWorld, cameraPosition), id);
  }`

/**
 * The one material everything uses.
 * map: art texture (transparent areas are cut out) · glow: 0..2, self-lit amount · cloth: hangs and swings
 * id: fixed line id, so touching parts with the same id read as one drawn shape
 */
export function ink({ color = '#fff', map = null, pattern = 'plain', glow = 0, id = 0, cloth = 0, smooth = false, double = false, form = null } = {}) {
  const defines = { PATTERN: PATTERN[pattern] }
  if (map) defines.USE_ART = 1
  if (form) defines.USE_FORM = 1
  if (cloth) defines.CLOTH = 1
  const m = new ShaderMaterial({
    glslVersion: GLSL3, vertexShader, fragmentShader, defines, side: double || cloth ? DoubleSide : FrontSide,
    uniforms: {
      ...shared, uColor: { value: new Color(color) }, uMap: { value: map }, uGlow: { value: glow }, uId: { value: id }, uSmooth: { value: +smooth }, uForm: { value: form }, uKey: { value: 0 },
      uPush: { value: 0 }, uSplit: { value: 0 }, uPhase: { value: Math.random() * 6 }, uDrop: { value: cloth || 1 },
    },
  })
  Object.defineProperty(m, 'glow', { get: () => m.uniforms.uGlow.value, set: v => { m.uniforms.uGlow.value = v } })
  return m
}
