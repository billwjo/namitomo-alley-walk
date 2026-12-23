import { CylinderGeometry, Group, MathUtils, Mesh, MeshBasicMaterial, PlaneGeometry, SphereGeometry, Vector3 } from 'three'
import { ink } from '../world/ink.js'
import { BALL, BOX, TUBE, part, span } from '../world/kit.js'
import { menu } from '../world/art.js'

export default {
  s: 15, side: -1, mode: 'drag', cat: [1.9, 0.9], eye: 1.62,
  title: 'The noodle cook', hint: 'Lift the basket to drain the noodles.',

  build({ frame, alley, sound }) {
    Object.assign(this, { sound, frame, alley, lift: 0, want: 0, v: 0, held: false, clock: 0 })
    alley.room(frame, 8, 5.4, 2.5, 2.7)
    const g = this.g = new Group(); g.applyMatrix4(frame)
    const steel = ink({ color: '#7f8bb0' }), dark = ink({ color: '#33385e' }), wood = ink({ color: '#b87543', pattern: 'wood' }), top = ink({ color: '#e0a862', pattern: 'wood' })
    part(g, BOX, wood, [0, 0.46, -0.32], [5.3, 0.92, 0.3]); part(g, BOX, top, [0, 0.96, -0.2], [5.4, 0.08, 0.66])
    part(g, BOX, steel, [0, 0.46, -1.3], [5.2, 0.92, 0.75]); part(g, BOX, steel, [-0.7, 2.28, -1.5], [2.8, 0.42, 1.1])
    part(g, new PlaneGeometry(5, 0.62), ink({ map: menu(14, 3), double: true }), [0, 1.98, -2.82])
    part(g, BOX, wood, [1.7, 1.45, -2.65], [1.7, 0.05, 0.3])
    for (let i = 0; i < 7; i++) part(g, TUBE, ink({ color: ['#fbf1dc', '#2f5f8a', '#c23a2a'][i % 3] }), [1.05 + i * 0.21, 1.53, -2.62], [0.17, 0.12, 0.17])
    // Things on the counter: bowls and chopsticks.
    const bowl = new CylinderGeometry(0.17, 0.09, 0.13, 20)
    for (const [x, c] of [[-1.9, '#c23a2a'], [1.35, '#2f5f8a'], [2.05, '#c23a2a']]) { part(g, bowl, ink({ color: c }), [x, 1.07, -0.15]); part(g, TUBE, ink({ color: '#f2cf83' }), [x, 1.13, -0.15], [0.29, 0.02, 0.29]) }
    part(g, TUBE, ink({ color: '#8a3a28' }), [0.85, 1.1, -0.12], [0.1, 0.2, 0.1]); for (let i = 0; i < 5; i++) part(g, TUBE, top, [0.82 + i * 0.015, 1.26, -0.12], [0.012, 0.26, 0.012], [0.1 * (i - 2), 0, 0.1 * (i - 2)])
    // Stock pots.
    for (const [x, r, h] of [[-0.72, 0.72, 0.36], [-1.75, 0.56, 0.5]]) { part(g, TUBE, steel, [x, 0.92 + h / 2, -1.2], [r, h, r]); part(g, TUBE, ink({ color: '#c98d3f' }), [x, 0.925 + h, -1.2], [r * 0.9, 0.01, r * 0.9]) }

    // The cook: an original stand-in, to be replaced by your illustration.
    const skin = ink({ color: '#e8a878', id: 0.21, }), robe = ink({ color: '#4a6fa0', id: 0.22 }), hair = ink({ color: '#2a2440', id: 0.23 }), band = ink({ color: '#fbf1dc', id: 0.24 })
    const cook = this.cook = new Group(); cook.position.set(0.42, 0.06, -1.66); g.add(cook)
    part(cook, BALL, robe, [0, 1.18, 0], [0.86, 1.02, 0.66]); part(cook, BALL, robe, [0, 1.48, 0], [0.68, 0.42, 0.46])
    part(cook, BALL, band, [0, 1.08, 0.1], [0.66, 0.72, 0.52]); part(cook, BALL, band, [0, 1.66, 0.06], [0.32, 0.12, 0.32])
    const head = this.head = new Group(); head.position.set(0, 1.86, 0.06); cook.add(head)
    const rosy = ink({ color: '#ee8a68', id: 0.21 }), grey = ink({ color: '#f1ece2', id: 0.25 })
    part(head, BALL, skin, [0, 0, 0], [0.44, 0.42, 0.42]); part(head, BALL, rosy, [0, -0.02, 0.21], [0.1, 0.09, 0.1])
    part(head, new SphereGeometry(0.5, 24, 12, 0, 6.3, 0, 1.3), band, [0, 0.045, -0.01], [0.47, 0.44, 0.45]); part(head, TUBE, ink({ color: '#c4553a', id: 0.26 }), [0, 0.1, -0.005], [0.455, 0.05, 0.44])
    for (const e of [-1, 1]) {
      part(head, BALL, hair, [e * 0.088, 0.02, 0.19], [0.036, 0.046, 0.03]); part(head, BALL, grey, [e * 0.095, 0.07, 0.185], [0.085, 0.026, 0.04], [0, 0, e * -0.25])
      part(head, BALL, rosy, [e * 0.145, -0.045, 0.145], [0.085, 0.06, 0.06]); part(head, BALL, grey, [e * 0.062, -0.082, 0.195], [0.15, 0.065, 0.07], [0, 0, e * -0.35])
      part(head, BALL, skin, [e * 0.215, -0.01, 0], [0.07, 0.11, 0.08]); part(head, BALL, grey, [e * 0.19, -0.04, -0.05], [0.09, 0.17, 0.16])
    }
    this.arms = [-1, 1].map(e => ({ e, upper: part(g, TUBE, robe), fore: part(g, TUBE, skin), joint: part(g, BALL, robe, [0, 0, 0], [0.22, 0.22, 0.22]), hand: part(g, BALL, skin, [0, 0, 0], [0.15, 0.14, 0.15]) }))

    const basket = this.basket = new Group(); g.add(basket)
    part(basket, new CylinderGeometry(0.17, 0.1, 0.27, 18, 1, true), ink({ color: '#d7c9a8', pattern: 'ribs', double: true }), [0, 0, 0])
    part(basket, new CylinderGeometry(0.18, 0.18, 0.03, 18), steel, [0, 0.14, 0]); this.handle = part(basket, TUBE, ink({ color: '#8a4f33' }), [0.32, 0.2, 0], [0.035, 0.46, 0.035], [0, 0, -1.25])
    const noodle = ink({ color: '#ffd578', id: 0.41 }); part(basket, BALL, noodle, [0, 0.14, 0], [0.29, 0.17, 0.29])
    this.strands = Array.from({ length: 16 }, (_, i) => part(g, TUBE, noodle, [0, 0, 0], [0.022, 1, 0.022]))
    this.drops = Array.from({ length: 10 }, () => ({ m: part(g, BALL, ink({ color: '#fff0cf', glow: 0.4 }), [0, -9, 0], [0.025, 0.06, 0.025]), y: -9, v: 0 }))
    const grab = part(g, new PlaneGeometry(1.7, 1.5), new MeshBasicMaterial({ visible: false }), [-0.5, 1.6, -0.7])
    this.targets = [grab]
    for (const x of [-1.5, 1.2]) { const mat = ink({ color: '#ffe0a0' }); part(g, new CylinderGeometry(0.06, 0.2, 0.16, 16), mat, [x, 2.12, -0.55]); alley.lamp(new Vector3(x, 2.0, -0.5).applyMatrix4(frame), { s: this.s, mat, power: 1.05, halo: 1, color: '#ffc070' }) }
    return g
  },

  down() { this.held = true },
  drag(_, { dy }) { this.want = MathUtils.clamp(this.want - dy * 2.6, 0, 1) },
  up() { this.held = false },
  activate() { this.want = 1; this.auto = 1.6 },

  update(dt, { time, presence }) {
    if (this.posed && presence < 0.001 && this.lift < 0.001) return
    this.posed = true
    if (this.auto > 0) this.auto -= dt
    else if (!this.held) this.want = MathUtils.damp(this.want, 0, 0.9, dt)
    const before = this.lift
    this.lift = MathUtils.damp(this.lift, this.want, 7, dt); this.v = (this.lift - before) / Math.max(dt, 1e-3)
    const y = 1.32 + this.lift * 0.62 + Math.sin(time * 2) * 0.008, x = -0.72, z = -1.2
    this.basket.position.set(x, y, z); this.basket.rotation.z = Math.sin(time * 9) * 0.05 * this.lift
    this.strands.forEach((m, i) => {
      const a = i * 2.4, r = 0.03 + 0.1 * ((i * 7) % 5) / 5, len = Math.max(0.01, (this.lift * 0.6) * (0.75 + 0.25 * Math.sin(i * 3)))
      m.position.set(x + Math.cos(a) * r + Math.sin(time * 5 + i) * 0.012 * this.lift, y - 0.12 - len / 2, z + Math.sin(a) * r); m.scale.y = len
    })
    for (const d of this.drops) {
      d.v += 5 * dt; d.y -= d.v * dt
      if (d.y < 1.3) { if (this.lift > 0.25 && Math.random() < 0.3) { d.y = y - 0.2 - this.lift * 0.5; d.v = 0; d.m.position.x = x + (Math.random() - 0.5) * 0.26; d.m.position.z = z + 0.1 } else d.y = -9 }
      d.m.position.y = d.y
    }
    this.cook.rotation.y = -0.35 + Math.sin(time * 1.3) * 0.03; this.head.rotation.set(0.16 - this.lift * 0.12, -0.25, 0)
    const tip = this.basket.position
    for (const a of this.arms) {
      const sh = new Vector3(0.42 + a.e * 0.22, 1.55, -1.68), h = new Vector3(tip.x + (a.e < 0 ? 0.38 : 0.52), tip.y + (a.e < 0 ? 0.2 : 0.28), tip.z + 0.02), el = sh.clone().lerp(h, 0.5).add(new Vector3(a.e * 0.06, -0.16 + this.lift * 0.1, 0.12))
      span(a.upper, sh, el, 0.105); span(a.fore, el, h, 0.062); a.hand.position.copy(h); a.joint.position.copy(el)
    }
    this.clock += dt
    if (this.clock > 0.2 - this.lift * 0.14 && presence > 0.02) {
      this.clock = 0
      this.alley.steam.puff(new Vector3(this.lift > 0.2 || Math.random() < 0.6 ? -0.72 : -1.75, 1.45 + this.lift * 0.55, -1.3).applyMatrix4(this.frame), 0.26 + this.lift * 0.26, 0.4 + this.lift * 0.4)
    }
    this.sound.level('hiss', presence * this.lift * 0.09)
  },
}
