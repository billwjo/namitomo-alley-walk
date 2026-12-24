import { BoxGeometry, BufferAttribute, DoubleSide, GLSL3, Group, LatheGeometry, Matrix4, Mesh, PlaneGeometry, ShaderMaterial, SphereGeometry, Vector2, CylinderGeometry, Euler, Quaternion, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { HALF, LOOP, N, PITCH, side } from './plan.js'
import { LIGHT, lamps } from './light.js'

const uniforms = extra => ({ glow: lamps.glow, time: lamps.time, ...extra })
const VERT = `in vec4 grain; out vec3 P, Nn; out vec4 G;
void main(){ vec4 w = modelMatrix * vec4(position, 1.); P = w.xyz; Nn = mat3(modelMatrix) * normal; G = grain; gl_Position = projectionMatrix * viewMatrix * w; }`

/** Boxes of timber, merged. `grain` runs the wood along each box's longest side. */
function timber(list) {
  const parts = list.map(([w, h, d, x, y, z, tone = 1, rot = 0], n) => {
    const g = new BoxGeometry(w, h, d), p = g.attributes.position, a = new Float32Array(p.count * 4), nor = g.attributes.normal
    for (let i = 0; i < p.count; i++) {
      const v = [p.getX(i), p.getY(i), p.getZ(i)], m = [nor.getX(i), nor.getY(i), nor.getZ(i)].map(Math.abs)
      const face = m.indexOf(Math.max(...m)), rest = [0, 1, 2].filter(k => k !== face).sort((q, r) => [w, h, d][r] - [w, h, d][q])
      a.set([v[rest[0]] + n * 3.7, v[rest[1]] + n * 1.3, n * .618 % 1, tone], i * 4)
    }
    g.setAttribute('grain', new BufferAttribute(a, 4)); g.deleteAttribute('uv')
    return g.applyMatrix4(new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromEuler(new Euler(rot, 0, 0)), new Vector3(1, 1, 1)))
  })
  return mergeGeometries(parts)
}

const wood = new ShaderMaterial({
  glslVersion: GLSL3, side: DoubleSide, uniforms: uniforms(), vertexShader: VERT,
  fragmentShader: `precision highp float; in vec3 P, Nn; in vec4 G; out vec4 o; ${LIGHT}
  void main(){
    vec3 n = normalize(Nn);
    float ring = fbm(vec2(G.x * .9, G.y * 16. + fbm(G.xy * vec2(.6, 3.)) * 3.)), fine = noise(vec2(G.x * 7., G.y * 150.));
    vec3 c = mix(vec3(.10, .052, .028), vec3(.34, .19, .10), ring * .75 + fine * .25) * (.7 + G.z * .5) * G.w;
    n = normalize(n + (ring - .5) * .35 * vec3(0., 1., 1.));
    vec3 l = lit(P, n), v = normalize(cameraPosition - P);
    c = c * l * 4.2 + pow(max(l, 0.), vec3(1.4)) * .05 * pow(1. - abs(dot(n, v)), 3.);
    o = vec4(far(c, distance(P, cameraPosition)), 1.);
  }`,
})

const stone = new ShaderMaterial({
  glslVersion: GLSL3, uniforms: uniforms({ mirror: { value: null }, size: { value: new Vector2(1, 1) } }),
  vertexShader: `out vec3 P; void main(){ vec4 w = modelMatrix * vec4(position, 1.); P = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `precision highp float; in vec3 P; out vec4 o; uniform sampler2D mirror; uniform vec2 size; ${LIGHT}
  vec2 jit(vec2 c){ c.y = mod(c.y, 36.); return vec2(hash(c + 3.1), hash(c + 7.7)); }
  void main(){
    vec2 q = P.xz * 1.5; q += (vec2(noise(q * 1.7), noise(q * 1.7 + 9.)) - .5) * .35;          // 1.5 x 24 m = 36 stones, so the floor repeats with the street
    vec2 b = floor(q), f = fract(q), id = vec2(0.), near = vec2(0.); float d1 = 9., edge = 9.;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), r = g + .15 + .7 * jit(b + g) - f; float d = dot(r, r); if (d < d1) { d1 = d; near = r; id = b + g; } }
    for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { vec2 g = vec2(x, y), r = g + .15 + .7 * jit(b + g) - f; if (dot(r - near, r - near) > 1e-4) edge = min(edge, dot(.5 * (near + r), normalize(r - near))); }
    float seen = distance(P, cameraPosition), sharp = exp(-seen * .16);
    float tone = hash(vec2(id.x, mod(id.y, 36.))), rough = fbm(P.xz * 9.), joint = smoothstep(.015, .075, edge);
    vec3 c = mix(vec3(.13, .10, .078), vec3(.27, .215, .165), tone) * (.55 + rough * .8) * mix(.28, 1., joint);
    vec2 tilt = (vec2(noise(P.xz * 6.), noise(P.xz * 6. + 31.)) - .5) * .5 + (vec2(tone, fract(tone * 7.)) - .5) * .22;
    vec3 n = normalize(vec3(tilt.x * sharp, 1., tilt.y * sharp));
    vec3 v = normalize(cameraPosition - P);
    float wet = smoothstep(.36, .62, fbm(P.xz * .8 + 4.)) * joint, graze = pow(1. - max(0., v.y), 3.5);
    vec2 uv = gl_FragCoord.xy / size; vec3 m = vec3(0.);
    for (int i = 0; i < 6; i++) { float t = (float(i) + hash(gl_FragCoord.xy + float(i))) / 6.; m += texture(mirror, uv + n.xz * vec2(.05, .09) * (.4 + wet * .3) + vec2(0., -t * .07 * (1.2 - wet))).rgb; }
    m /= 6.;
    c = c * lit(P, n) * 3.4 + (m * .35 + m * m * 1.5) * (.12 + graze * 1.1) * mix(.4, 1., wet);
    o = vec4(far(c, seen), 1.);
  }`,
})

const paper = colour => new ShaderMaterial({
  glslVersion: GLSL3, uniforms: { colour: { value: new Vector3(...colour) }, time: lamps.time },
  vertexShader: `uniform float time; out vec3 L; out vec3 Nn; out vec3 V; out float D;
  void main(){ vec4 w = modelMatrix * vec4(position, 1.); L = position; Nn = mat3(modelMatrix) * normal; V = cameraPosition - w.xyz; D = length(V); gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `precision highp float; uniform vec3 colour; uniform float time; in vec3 L, Nn, V; in float D; out vec4 o;
  void main(){
    float f = max(0., dot(normalize(Nn), normalize(V))), rib = .80 + .20 * smoothstep(-.6, .5, sin(L.y * 170.)), cap = smoothstep(.215, .225, abs(L.y));
    vec3 c = colour * (.42 + .85 * pow(f, 1.3)) * rib + colour * colour * pow(f, 5.) * .7 + vec3(1., .8, .5) * pow(f, 9.) * .22 * smoothstep(.2, -.12, L.y);
    o = vec4(mix(mix(c, vec3(.03, .02, .015), cap), vec3(.02, .012, .008), 1. - exp(-D * D * .0016)), 1.);
  }`,
})

const profile = (r, h) => [[r * .52, -h - .035], [r * .52, -h], [r * .86, -h * .82], [r, -h * .35], [r, h * .35], [r * .86, h * .82], [r * .52, h], [r * .52, h + .035]].map(p => new Vector2(...p))

export function buildStreet() {
  const boxes = [], hang = { red: [], cream: [], small: [] }, cords = []
  for (let i = 0; i < N; i++) {
    const s = side(i), z = -i * PITCH, o = -s                               // the pier between two rooms stands opposite each room
    boxes.push([.34, 4, .74, o * (HALF + .19), 2, z, .5])                   // boarded pier
    for (const e of [-1, 1]) boxes.push([.17, 4, .15, o * (HALF + .02), 2, z + e * .36, .95])
    boxes.push([.12, .13, 7.3, s * (HALF + .02), 3.62, z, .8])              // lintel over the room
    boxes.push([.5, .5, 8, s * (HALF + .26), 3.93, z - 0, .55])
    for (const dz of [-1, 1]) boxes.push([4.9, .24, .19, 0, 3.86, z + dz, .8])
    for (const x of [-1.1, 1.1]) boxes.push([.12, .12, PITCH, x, 4.02, z, .6])
    boxes.push([.40, .05, .05, o * (HALF - .2), 2.96, z, .8])               // bracket
    hang.red.push([o * (HALF - .27), 2.62, z]); cords.push([o * (HALF - .27), 2.9, z, .1])
    hang.cream.push([0, 3.45, z - 2]); cords.push([0, 3.8, z - 2, .22])
    for (const [x, dz, y] of [[-1.35, -1.35, 3.6], [1.3, -2.6, 3.58], [-.75, -2.9, 3.62], [.8, -.95, 3.6]]) { hang.small.push([x, y, z + dz]); cords.push([x, y + .2, z + dz, .1]) }
  }
  for (let k = 0; k < 11; k++) boxes.push([.44, .04, LOOP, -2.2 + k * .44, 4.12, -LOOP / 2 + PITCH / 2, .42 + (k * 7 % 4) * .06])
  const frame = timber(boxes), swing = []
  const line = mergeGeometries(cords.map(([x, y, z, h]) => new CylinderGeometry(.006, .006, h * 2, 4).translate(x, y, z)))
  const black = new ShaderMaterial({ glslVersion: GLSL3, vertexShader: 'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'precision highp float; out vec4 o; void main(){ o = vec4(.012, .009, .008, 1.); }' })
  const red = [new LatheGeometry(profile(.17, .225), 28), paper([1, .115, .05])], cream = [new LatheGeometry(profile(.19, .225), 28), paper([1, .70, .40])]
  const tiny = [new SphereGeometry(.088, 18, 12), paper([1, .60, .28])], tinyRed = [tiny[0], paper([1, .13, .05])]

  const solid = new Group(), floors = new Group()
  // Three lengths of the same street, end to end: one behind you, one around you, one ahead.
  for (const k of [1, 0, -1]) {
    const g = new Group(); g.position.z = k * LOOP; solid.add(g)
    g.add(new Mesh(frame, wood), new Mesh(line, black))
    const put = ([geo, mat], [x, y, z], n) => { const m = new Mesh(geo, mat); m.position.set(x, y, z); m.userData.n = n; swing.push(m); g.add(m) }
    hang.red.forEach((p, n) => put(red, p, n)); hang.cream.forEach((p, n) => put(cream, p, n + 7)); hang.small.forEach((p, n) => put(n % 3 ? tiny : tinyRed, p, n * 1.7))
    const f = new Mesh(new PlaneGeometry(16, LOOP).rotateX(-Math.PI / 2), stone); f.position.z = k * LOOP - LOOP / 2 + PITCH / 2; floors.add(f)
  }
  return {
    solid, floors, stone,
    update(t) { lamps.time.value = t; for (const m of swing) { const n = m.userData.n; m.rotation.z = Math.sin(t * .9 + n * 2.1) * .035; m.rotation.x = Math.sin(t * .7 + n) * .025 } },
  }
}
