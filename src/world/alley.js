import { AdditiveBlending, Color, GLSL3, LatheGeometry, MathUtils, Mesh, PlaneGeometry, ShaderMaterial, Vector2, Vector3 } from 'three'
import { CEILING, DOORS, WAKE } from '../config.js'
import { ink, shared, LAMPS } from './ink.js'
import { BOX, Kit, Steam, TUBE, part } from './kit.js'
import { lantern, menu, sign } from './art.js'
import { Garden } from './garden.js'

const WOOD = '#80553c', DARK = '#543a3c', PALE = '#cf9c62', CREAM = '#f2e2bd'
const CHOCHIN = new LatheGeometry([[0.001, -0.27], [0.1, -0.27], [0.16, -0.22], [0.2, -0.1], [0.205, 0], [0.2, 0.1], [0.16, 0.22], [0.1, 0.27], [0.001, 0.27]].map(a => new Vector2(...a)), 24)

export class Alley {
  constructor(scene, journey) {
    Object.assign(this, { scene, journey, lamps: [], glows: [], kit: new Kit(), flick: 1, streetOpen: false })
    this.steam = new Steam(scene); this.garden = new Garden(scene)
    this.halo = new ShaderMaterial({
      glslVersion: GLSL3, transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { col: { value: new Color() }, power: { value: 0 }, size: { value: 1 } },
      vertexShader: 'uniform float size; out vec2 q; void main(){ q = position.xy * 2.; vec4 c = viewMatrix * modelMatrix * vec4(0.,0.,0.,1.); c.xy += position.xy * size; c.z += .25; gl_Position = projectionMatrix * c; }',
      fragmentShader: 'precision highp float; layout(location=0) out vec4 o; layout(location=1) out vec4 i; in vec2 q; uniform vec3 col; uniform float power; void main(){ float r = 1. - clamp(length(q), 0., 1.); o = vec4(col * (r * r * r * .55 + r * r * .14), power); i = vec4(0.); }',
    })
    const right = [[0, 9, 'lattice'], [9, 20, 'shop'], [20, 30, null], [30, 38, 'tin'], [38, 48, null], [48, 57, 'lattice'], [57, DOORS, 'shop']]
    const left = [[0, 11, 'menu'], [11, 19, null], [19, 29, 'lattice'], [29, 39, 'plain'], [39, 47, 'menu'], [47, 57, 'plain'], [57, DOORS, 'lattice']]
    left.forEach(b => this.bay(-1, ...b)); right.forEach(b => this.bay(1, ...b))
    for (let s = DOORS + 0.6, i = 0; s < 104; s += 7, i++) { this.bay(-1, s, s + 7, i % 2 ? 'shop' : 'lattice', true); this.bay(1, s, s + 7, i % 2 ? 'lattice' : 'shop', true) }
    this.shell(); this.lanterns(); this.garden.build(this.lamps)
  }

  /** Light that wakes when you come within WAKE metres of `s`. power can also be driven by a stop. */
  lamp(position, { s = -position.z, color = '#ffa045', power = 1, halo = 1.5, mat = null, glow = 1.15, manual = false } = {}) {
    const l = { position, s, color: new Color(color), power, mat, glow, manual, on: manual ? 1 : 0, delay: Math.random() * 0.5 }
    if (halo) {
      const h = this.halo.clone(); h.uniforms.col.value = new Color(color).lerp(new Color('#ff8a30'), 0.25); h.uniforms.size.value = halo
      l.halo = new Mesh(new PlaneGeometry(), h); l.halo.position.copy(position); l.halo.frustumCulled = false; this.scene.add(l.halo)
    }
    this.lamps.push(l)
    return l
  }
  /** A window, sign or screen that wakes the same way but does not light its surroundings. */
  wake(mat, s, glow = 1) { this.glows.push({ mat, s, glow, on: 0 }); return mat }

  bay(side, s0, s1, style, street = false) {
    const { kit, journey } = this, w = s1 - s0, s = (s0 + s1) / 2, f = journey.frame(s, side), H = street ? 6.2 : CEILING, g = this.group(f)
    const n = Math.max(1, Math.round(w / 2.4)), eave = 2.72
    if (style) {
      kit.add('plaster', f, [0, H / 2, -0.15], [w, H, 0.3], { shop: '#e6cd9f', lattice: '#cfa983', menu: CREAM, tin: '#d0a868', plain: '#b98f7c' }[style])
      kit.add('wood', f, [0, 0.45, 0.02], [w, 0.9, 0.06], style === 'menu' ? PALE : WOOD)
      kit.add('wood', f, [0, 0.93, 0.04], [w, 0.07, 0.12], DARK)
    }
    for (let i = 0; i <= n; i++) if (style || i === 0 || i === n) kit.add('wood', f, [-w / 2 + (w * i) / n, H / 2, 0.06], [0.16, H, 0.18], DARK)
    // Eave: beam, brackets, ribbed roof.
    kit.add('wood', f, [0, eave - 0.1, 0.1], [w, 0.2, 0.2], DARK)
    for (let x = -w / 2 + 0.5; x < w / 2; x += 1) { kit.add('wood', f, [x, eave + 0.06, 0.5], [0.08, 0.1, 0.95], WOOD); kit.add('wood', f, [x, eave - 0.14, 0.34], [0.06, 0.07, 0.62], WOOD, [-0.75, 0, 0]) }
    kit.add('ribs', f, [0, eave + 0.24, 0.55], [w, 0.05, 1.15], '#4f7f86', [0.26, 0, 0])
    kit.add('wood', f, [0, eave + 0.02, 0.98], [w, 0.09, 0.06], DARK)
    // Tiled roof along the top, open to the sky.
    kit.add('ribs', f, [0, H + 0.16, 0.1], [w + 0.1, 0.09, 1.5], ['#4b7482', '#5b6f8c', '#4f8078'][Math.abs(Math.round(s0)) % 3], [0.42, 0, 0]); kit.add('wood', f, [0, H - 0.1, 0.62], [w, 0.1, 0.1], DARK)
    this.garden.dress(f, w, { eave: eave + 0.05, top: H, open: !style, seed: s0 * 7 + side })
    // Upper floor: slats and a painted board.
    for (let x = -w / 2 + 0.15; x < w / 2; x += 0.22) kit.add('plain', f, [x, 3.95, 0.1], [0.05, 1.1, 0.06], DARK)
    if (!style || style === 'shop') {
      const text = ['お食事処', '旬の味', '小料理', '居酒屋'][Math.abs(Math.round(s0)) % 4]
      part(g, BOX, ink({ map: sign(text, { w: 2.6, h: 0.72, border: '#8a3a28' }) }), [0, 3.82, 0.26], [2.6, 0.72, 0.06], [0.1, 0, 0])
    }
    if (style === 'lattice') for (let i = 0; i < n; i++) this.lattice(g, f, s, -w / 2 + (w * (i + 0.5)) / n, w / n - 0.5, street)
    if (style === 'menu') {
      part(g, new PlaneGeometry(w - 0.6, 0.6), ink({ map: menu(Math.round(w * 2.2), Math.round(s0)), double: true }), [0, 2.22, 0.06])
      ;['#c23a2a', '#2f5f8a', '#e2a53a'].forEach((c, i) => { const x = -w / 4 + i * w / 4; kit.add('plain', f, [x, 1.42, 0.05], [0.62, 0.84, 0.03], c); kit.add('plain', f, [x, 1.34, 0.07], [0.46, 0.46, 0.02], CREAM); kit.add('tube', f, [x, 1.36, 0.085], [0.28, 0.02, 0.28], i === 1 ? '#c23a2a' : '#2b2440', [Math.PI / 2, 0, 0]) })
    }
    if (style === 'tin') { kit.add('ribs', f, [0, 1.5, 0.05], [w - 0.5, 2.2, 0.06], '#f0b429'); this.vending(g, f, s, 1.6) }
    if (style === 'shop') for (let i = 0; i < n; i++) {
      const x = -w / 2 + (w * (i + 0.5)) / n
      if (i % 2) {
        const mat = this.wake(ink({ map: sign(['酒', '焼き鳥', '珈琲', '餃子'][(i + Math.round(s0)) % 4], { w: 0.42, h: 1.15, bg: '#fff0c8', fg: '#b3261e' }) }), s + x * -side, 1.05)
        part(g, BOX, mat, [x, 1.75, 0.42], [0.12, 1.1, 0.42]); kit.add('plain', f, [x, 2.36, 0.3], [0.05, 0.05, 0.5], DARK)
      } else this.lattice(g, f, s, x, w / n - 0.6, street)
    }
    // Things people leave outside.
    if (style && style !== 'plain') for (let i = 0; i < n; i++) {
      const x = -w / 2 + (w * (i + 0.28)) / n, k = (i * 3 + Math.round(s0)) % 4
      if (k === 0) for (let j = 0; j < 3; j++) { kit.add('wood', f, [x + (j % 2) * 0.12, 0.17 + j * 0.31, 0.42], [0.56, 0.28, 0.42], ['#e2a53a', '#c23a2a', PALE][j]); kit.add('plain', f, [x + (j % 2) * 0.12, 0.19 + j * 0.31, 0.64], [0.3, 0.09, 0.02], DARK) }
      if (k === 1) { for (const [o, r, h] of [[0, 0.4, 0.4], [0.42, 0.27, 0.27], [-0.34, 0.22, 0.3]]) { kit.add('tube', f, [x + o, h / 2, 0.42], [r, h, r], o ? '#c9714c' : '#4f86a0'); this.garden.bush(f, [x + o, h + r * 0.75, 0.42], r * 1.05, o ? 34 : 90, o > 0) } }
      if (k === 2) for (const o of [0, 0.5]) { kit.add('tube', f, [x + o, 0.46, 0.5], [0.34, 0.06, 0.34], '#c23a2a'); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) kit.add('plain', f, [x + o + a * 0.11, 0.22, 0.5 + b * 0.11], [0.03, 0.44, 0.03], DARK) }
    }
    return g
  }

  group(f) { const g = new Mesh(); g.geometry = BOX; g.visible = true; g.material.visible = false; g.applyMatrix4(f); this.scene.add(g); return g }

  lattice(g, f, s, x, w, street) {
    const glass = this.wake(ink({ color: '#ffb95e' }), street ? s : s, street ? 0.95 : 0.8)
    part(g, BOX, glass, [x, 1.62, 0.03], [w, 1.3, 0.04])
    const cols = Math.max(3, Math.round(w / 0.3))
    for (let i = 0; i <= cols; i++) this.kit.add('plain', f, [x - w / 2 + (w * i) / cols, 1.62, 0.07], [0.04, 1.34, 0.05], WOOD)
    for (let i = 0; i <= 4; i++) this.kit.add('plain', f, [x, 0.97 + i * 0.325, 0.08], [w + 0.06, 0.04, 0.05], WOOD)
  }

  vending(g, f, s, x) {
    this.kit.add('plain', f, [x, 0.95, 0.42], [0.95, 1.9, 0.7], '#c23a2a')
    const mat = this.wake(ink({ color: '#dff0ff' }), s, 1.15)
    part(g, BOX, mat, [x, 1.36, 0.78], [0.8, 0.86, 0.03])
    for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) this.kit.add('tube', f, [x - 0.31 + i * 0.125, 1.09 + r * 0.28, 0.83], [0.08, 0.18, 0.08], ['#c23a2a', '#2f7fb0', '#f0b429', '#3a8a62', '#fbf1dc'][(r * 2 + i) % 5])
    this.kit.add('plain', f, [x, 0.42, 0.78], [0.6, 0.2, 0.03], '#241a30')
    this.lamp(new Vector3(x, 1.4, 1.1).applyMatrix4(f), { color: '#a9cdf5', power: 0.55, halo: 0 })
  }

  shell() {
    const f = this.journey.frame(0, 0), { scene, kit } = this
    const floor = new Mesh(new PlaneGeometry(16, 112).rotateX(-Math.PI / 2), ink({ pattern: 'stone', color: '#6d6a92', id: 0.31 })); floor.position.z = -50; scene.add(floor)
    kit.add('plaster', f, [0, CEILING / 2, 2.2], [6, CEILING, 0.2], '#54405e')
    // Back of the street: distant roofs.
    for (let i = 0; i < 9; i++) kit.add('plain', f, [(i - 4) * 1.6, 2 + (i * 5 % 4) * 0.7, -106 - (i % 3)], [1.7, 5 + (i * 5 % 4) * 1.4, 1], '#44648a')
    for (let i = 0; i < 9; i++) this.garden.bush(f, [(i - 4) * 1.7, 1.2 + (i % 3) * 0.6, -103], 1.5, 60, false, 3)
  }

  lanterns() {
    const words = ['酒', '祭', '焼き鳥', '飲み友', 'おでん', '月'], tex = words.map(w => lantern(w))
    const cap = ink({ color: '#241a30' })
    let i = 0
    const hang = (s, side, y = 2.28, scale = 1) => {
      const mat = ink({ map: tex[i % tex.length] }), pos = new Vector3(side * 1.42, y, -s), g = part(this.scene, CHOCHIN, mat, pos.toArray(), [scale, scale, scale], [0, i * 1.3 + Math.PI / 2, 0])
      for (const e of [-1, 1]) part(g, TUBE, cap, [0, e * 0.28, 0], [0.22, 0.05, 0.22])
      part(this.scene, TUBE, cap, [pos.x, y + 0.42 * scale, pos.z], [0.015, 0.4, 0.015])
      const l = this.lamp(pos, { mat, s, power: s > DOORS ? 1.15 : 1, halo: 1.9 * scale }); l.sway = g; i++
    }
    for (const [s, side] of [[4.6, -1], [6.6, 1], [10.4, -1], [12.6, 1], [17.6, 1], [19.7, -1], [23.6, -1], [30.4, 1], [31, -1], [37.6, -1], [38.4, 1], [43, -1], [48, 1], [47.4, -1], [53, 1], [57.4, -1], [60, 1], [63.4, -1], [63.4, 1]]) hang(s, side)
    for (let s = 69; s < 102; s += 3.2) { hang(s, -1, 2.5, 1.15); hang(s + 1.5, 1, 2.4, 1.15) }
    // Bulbs strung zig-zag overhead. Too many to light the walls, so they only glow.
    for (let k = 0; k < 9; k++) {
      const s0 = 3 + k * 7, mat = this.wake(ink({ color: '#ffd592' }), s0 + 3, 1.6)
      const mesh = []
      for (let j = 0; j < 14; j++) {
        const t = j / 13, x = MathUtils.lerp(-1.9, 1.9, k % 2 ? t : 1 - t), y = 4.05 - Math.sin(t * Math.PI) * 0.5, z = -(s0 + t * 6)
        mesh.push(new Vector3(x, y, z)); part(this.scene, BOX, mat, [x, y - 0.06, z], [0.06, 0.09, 0.06])
        if (j) { const a = mesh[j - 1], b = mesh[j], d = b.clone().sub(a), o = part(this.scene, BOX, cap, a.clone().lerp(b, 0.5).toArray(), [0.012, 0.012, d.length()]); o.lookAt(b) }
      }
    }
  }

  update(dt, time, camera) {
    const s = this.journey.s, start = MathUtils.smoothstep(s, 0.6, 2.4), reach = this.streetOpen ? 26 : MathUtils.lerp(4.2, WAKE, start), glowReach = this.streetOpen ? 26 : MathUtils.lerp(1, WAKE, start)
    for (const g of this.glows) {
      if (s > g.s - glowReach && (g.s < DOORS || this.streetOpen)) g.woke = true
      g.on = MathUtils.damp(g.on, g.woke ? 1 : 0, 2.2, dt); g.mat.glow = g.on * g.glow * this.flick
    }
    for (const l of this.lamps) {
      if (!l.manual) {
        if (!l.woke && s > l.s - reach && (l.s < DOORS || this.streetOpen)) { l.woke = true; l.wait = l.delay + (l.s > DOORS ? (l.s - DOORS) * 0.09 : 0); this.onWake?.(l) }
        if (l.woke && (l.wait -= dt) < 0) l.on = Math.min(1, l.on + dt * 1.1)
      }
      // A little overshoot, so each one blooms rather than fades.
      const e = l.on * l.on * (3 - 2 * l.on), bloom = e * (1 + 0.5 * Math.sin(Math.min(1, l.on) * Math.PI)) * this.flick * (1 + 0.025 * Math.sin(time * 7 + l.delay * 40))
      l.now = l.power * bloom
      if (l.mat) l.mat.glow = bloom * l.glow
      if (l.halo) { l.halo.material.uniforms.power.value = Math.min(1.4, l.now); l.halo.visible = l.now > 0.01 }
      if (l.sway) l.sway.rotation.z = Math.sin(time * 0.9 + l.delay * 20) * 0.035
      l.d = l.now > 0.004 ? l.position.distanceTo(camera.position) + (l.position.z > camera.position.z + 3 ? 12 : 0) : 999
    }
    const near = [...this.lamps].sort((a, b) => a.d - b.d)
    for (let i = 0; i < LAMPS; i++) {
      const l = near[i], fade = l && l.d < 900 ? 1 - MathUtils.smoothstep(l.d, 18, 27) : 0
      if (l) shared.uLampPos.value[i].copy(l.position)
      shared.uLampCol.value[i].copy(l?.color ?? new Color(0, 0, 0)).multiplyScalar(fade * (l?.now ?? 0))
    }
    this.flick = MathUtils.damp(this.flick, 1, 6, dt)
    this.steam.update(dt); this.garden.update(dt, time, camera, MathUtils.smoothstep(s, 1, 6))
  }

  /** An empty room behind an opening in the wall, for stops that need depth. */
  room(f, bayW, w, h, depth, color = '#d6a566') {
    const { kit } = this, j = (bayW - w) / 2
    for (const e of [-1, 1]) { kit.add('plaster', f, [e * (w / 2 + j / 2), CEILING / 2, -0.15], [j, CEILING, 0.3], '#cfa983'); kit.add('wood', f, [e * (w / 2 + 0.06), h / 2, 0.05], [0.14, h, 0.2], DARK); kit.add('plaster', f, [e * (w / 2 + 0.05), h / 2, -depth / 2 - 0.3], [0.1, h, depth], color) }
    kit.add('plaster', f, [0, (CEILING + h) / 2, -0.15], [w, CEILING - h, 0.3], '#cfa983')
    kit.add('plaster', f, [0, h / 2, -depth - 0.2], [w + 0.2, h, 0.1], color)
    kit.add('wood', f, [0, h + 0.02, -depth / 2 - 0.2], [w + 0.2, 0.08, depth], WOOD)
  }
}
