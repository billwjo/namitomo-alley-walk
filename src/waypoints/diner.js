import { CylinderGeometry, Group, MathUtils, MeshBasicMaterial, PlaneGeometry, Vector3 } from 'three'
import { ink } from '../world/ink.js'
import { BALL, BOX, TUBE, part } from '../world/kit.js'
import { draw, menu } from '../world/art.js'
import { Cook } from '../world/cook.js'

const AT = [0.45, 0.72, -1.2], POT = -0.24
/** Painted kitchen wall: cool on the left, lamplight on the right, so the cook reads against both. */
const kitchen = () => draw(2048, 980, (x, W, H) => {
  const g = x.createLinearGradient(0, 0, W, 0); g.addColorStop(0, '#3c5484'); g.addColorStop(0.4, '#56709c'); g.addColorStop(0.56, '#e2b46c'); g.addColorStop(0.72, '#f3d596'); g.addColorStop(1, '#dba468')
  x.fillStyle = g; x.fillRect(0, 0, W, H)
  x.strokeStyle = 'rgba(40,36,70,.22)'; x.lineWidth = 3; for (let i = 0; i < 28; i++) { x.beginPath(); x.moveTo(0, i * 62); x.lineTo(W, i * 62); x.stroke() } for (let r = 0; r < 16; r++) for (let i = 0; i < 20; i++) { x.beginPath(); x.moveTo(i * 110 + (r % 2) * 55, r * 62); x.lineTo(i * 110 + (r % 2) * 55, r * 62 + 62); x.stroke() }
  const poly = (c, p) => { x.fillStyle = c; x.beginPath(); p.forEach(a => x.lineTo(...a)); x.closePath(); x.fill(); x.strokeStyle = '#241f38'; x.lineWidth = 5; x.stroke() }
  poly('#33456f', [[240, -10], [1290, -10], [1160, 250], [330, 250]]); poly('#ffd98e', [[330, 250], [1160, 250], [1130, 284], [360, 284]])
  for (let i = 0; i < 9; i++) poly(i % 2 ? '#4a608e' : '#6d83ac', [[330 + i * 100, 20], [366 + i * 100, 20], [380 + i * 92, 226], [350 + i * 92, 226]])
  // Hanging ladles and strainers.
  poly('#8d95a8', [[200, 330], [900, 330], [900, 342], [200, 342]])
  for (let i = 0; i < 8; i++) { const X = 240 + i * 84, L = 120 + (i * 37 % 60); x.strokeStyle = '#241f38'; x.lineWidth = 13; x.beginPath(); x.moveTo(X, 338); x.lineTo(X, 338 + L); x.stroke(); x.strokeStyle = '#c3cad8'; x.lineWidth = 6; x.stroke(); x.fillStyle = i % 3 ? '#8b97b4' : '#caa26a'; x.beginPath(); x.ellipse(X, 350 + L, 27, 23, 0, 0, 7); x.fill(); x.strokeStyle = '#241f38'; x.lineWidth = 4; x.stroke(); x.strokeStyle = '#fff0c8'; x.beginPath(); x.arc(X - 5, 346 + L, 13, 2.6, 4.4); x.stroke() }
  // Shelves of bowls, jars and cups.
  for (let r = 0; r < 2; r++) {
    const Y = 520 + r * 190; poly('#7a4b38', [[1330, Y], [2030, Y], [2030, Y + 18], [1330, Y + 18]])
    for (let i = 0; i < 8; i++) {
      const X = 1370 + i * 84
      if ((i + r) % 3 === 0) for (let k = 0; k < 4; k++) poly(['#c4553a', '#f3e8d2', '#4d6ea0'][(k + r) % 3], [[X - 30, Y - 22 - k * 20], [X + 30, Y - 22 - k * 20], [X + 17, Y - k * 20 - 2], [X - 17, Y - k * 20 - 2]])
      else if ((i + r) % 3 === 1) { poly('#dfe4e2', [[X - 24, Y - 86], [X + 24, Y - 86], [X + 24, Y], [X - 24, Y]]); poly(['#c9853c', '#8c4030', '#6f8a4e'][i % 3], [[X - 21, Y - 54], [X + 21, Y - 54], [X + 21, Y - 4], [X - 21, Y - 4]]); poly('#7a4b38', [[X - 27, Y - 98], [X + 27, Y - 98], [X + 27, Y - 84], [X - 27, Y - 84]]) }
      else poly('#4d6ea0', [[X - 22, Y - 60], [X + 22, Y - 60], [X + 18, Y], [X - 18, Y]])
    }
  }
})

export default {
  s: 15, side: -1, mode: 'drag', cat: [1.9, 0.9], eye: 1.68,
  title: 'The noodle cook', hint: 'Lift the basket to drain the noodles. Flick it to toss them.',

  build({ frame, alley, sound }) {
    Object.assign(this, { sound, frame, alley, lift: 0, want: 0, held: false, clock: 0, key: 0, inverse: frame.clone().invert(), local: new Vector3() })
    this.focus = new Vector3(0.02, 1.58, -0.6).applyMatrix4(frame); this.stand = new Vector3(0.02, 0, 1.75).applyMatrix4(frame)
    alley.room(frame, 8, 5.4, 2.5, 2.7)
    const g = this.g = new Group(); g.applyMatrix4(frame)
    const steel = ink({ pattern: 'steel' }), dark = ink({ color: '#33385e' }), wood = ink({ color: '#b87543', pattern: 'wood' }), top = ink({ color: '#e0a862', pattern: 'wood' })
    part(g, BOX, wood, [0, 0.46, -0.32], [5.3, 0.92, 0.3]); part(g, BOX, top, [0, 0.96, -0.2], [5.4, 0.08, 0.66])
    part(g, BOX, steel, [-1.2, 0.36, -1.25], [2.9, 0.72, 0.7]); part(g, BOX, steel, [1.6, 0.46, -2.3], [2, 0.92, 0.6])
    part(g, new PlaneGeometry(5.38, 2.48), ink({ map: kitchen() }), [0, 1.25, -2.8])
    part(g, new PlaneGeometry(1.9, 0.42), ink({ map: menu(7, 3), double: true }), [1.72, 2.16, -2.6])
    const bowl = new CylinderGeometry(0.17, 0.09, 0.13, 20)
    for (const [x, c] of [[-1.35, '#c23a2a'], [1.25, '#2f5f8a'], [1.7, '#c23a2a']]) { part(g, bowl, ink({ color: c }), [x, 1.065, -0.12]); part(g, TUBE, ink({ color: '#e9b75e' }), [x, 1.128, -0.12], [0.31, 0.02, 0.31]); part(g, BALL, ink({ color: '#fff4dc' }), [x + 0.05, 1.142, -0.1], [0.09, 0.04, 0.09]); part(g, BALL, ink({ color: '#f29a35' }), [x + 0.05, 1.16, -0.095], [0.045, 0.03, 0.045]); for (let k = 0; k < 5; k++) part(g, BOX, ink({ color: '#6f9f4e' }), [x - 0.07 + k * 0.02, 1.143, -0.12 + (k % 3) * 0.03], [0.025, 0.01, 0.015]) }
    part(g, TUBE, ink({ color: '#8a3a28' }), [0.92, 1.1, -0.1], [0.1, 0.2, 0.1]); for (let i = 0; i < 5; i++) part(g, TUBE, top, [0.89 + i * 0.015, 1.26, -0.1], [0.012, 0.26, 0.012], [0.1 * (i - 2), 0, 0.1 * (i - 2)])
    // Stock pots, with rims and handles.
    const broth = ink({ color: '#d99a45' }), rim = ink({ color: '#e8dcc0' })
    for (const [x, r, h, z, y] of [[POT, 0.62, 0.32, -1.2, 0.72], [-1.0, 0.58, 0.56, -1.3, 0.72], [-1.66, 0.5, 0.4, -1.2, 0.72], [1.5, 0.5, 0.4, -2.3, 0.92]]) { part(g, TUBE, steel, [x, y + h / 2, z], [r, h, r]); part(g, TUBE, rim, [x, y + h, z], [r + 0.035, 0.025, r + 0.035]); part(g, TUBE, broth, [x, y + 0.016 + h, z], [r * 0.93, 0.01, r * 0.93]); for (const e of [-1, 1]) part(g, BOX, dark, [x + e * (r / 2 + 0.03), y + h * 0.75, z], [0.07, 0.03, 0.14]) }

    this.cook = new Cook(); this.cook.group.position.set(...AT); g.add(this.cook.group)
    this.drops = Array.from({ length: 16 }, () => ({ m: part(g, BALL, ink({ color: '#fff0cf', glow: 0.5, id: 0.5, smooth: true }), [0, -9, 0], [0.012, 0.07, 0.012]), y: -9, v: 0 }))
    this.targets = [part(g, new PlaneGeometry(1.15, 1.35), new MeshBasicMaterial({ visible: false }), [-0.08, 1.45, -1.05])]
    // A lamp either side of him: one behind the shoulder for the edge light, one over the pot.
    for (const [x, z, power] of [[1.15, -0.75, 1.15], [-1.25, -0.65, 0.8]]) { const mat = ink({ color: '#ffe0a0' }); part(g, new CylinderGeometry(0.06, 0.2, 0.16, 20), mat, [x, 2.2, z]); part(g, TUBE, dark, [x, 2.39, z], [0.012, 0.24, 0.012]); alley.lamp(new Vector3(x, 2.06, z + 0.05).applyMatrix4(frame), { s: this.s, mat, power, halo: 0.9, color: '#ffc070' }) }
    return g
  },

  down() { this.held = true },
  drag(_, { dy }) { this.want = MathUtils.clamp(this.want - dy * 2.6, 0, 1) },
  up() { this.held = false },
  activate() { this.want = 1; this.auto = 1.6 },
  hover(ray) { ray.at(2, this.local); this.local.applyMatrix4(this.inverse); this.key = MathUtils.clamp(this.local.x * 0.9, -1, 1) },

  update(dt, { time, presence, camera }) {
    if (this.posed && presence < 0.001 && this.lift < 0.001 && Math.abs(this.s - this.alley.journey.s) > 14) return
    this.posed = true
    if (this.auto > 0) this.auto -= dt
    else if (!this.held) this.want = MathUtils.damp(this.want, 0, 0.9, dt)
    const before = this.lift
    this.lift = MathUtils.damp(this.lift, this.want, 7, dt)
    const lift = this.lift, speed = (lift - before) / Math.max(dt, 1e-3), c = this.cook
    c.update(dt, time, lift, speed, this.key * presence)
    // He is a drawing, so he turns part of the way towards you as you pass.
    this.local.copy(camera.position).applyMatrix4(this.inverse)
    c.group.rotation.y = MathUtils.clamp(Math.atan2(this.local.x - AT[0], this.local.z - AT[2]) * 0.7, -0.75, 0.75)

    const b = c.basket.position, bx = AT[0] + b.x - 0.23, by = AT[1] + b.y - 0.2
    for (const d of this.drops) {
      d.v += 5 * dt; d.y -= d.v * dt
      if (d.y < 1.06) { if (lift > 0.2 && Math.random() < 0.25) { d.y = by; d.v = 0.2; d.m.position.x = bx + (Math.random() - 0.5) * 0.16; d.m.position.z = AT[2] + 0.02 } else d.y = -9 }
      d.m.position.y = d.y
    }
    this.clock += dt
    if (this.clock > 0.3 - lift * 0.2 && presence > 0.02) {
      this.clock = 0
      const over = lift > 0.2 || Math.random() < 0.5, at = new Vector3(over ? bx - 0.05 : -1.0, over ? 1.12 + lift * 0.45 : 1.36, -1.68)
      for (let i = 0; i < 3; i++) this.alley.steam.puff(at.clone().applyMatrix4(this.frame), (over ? 0.2 : 0.14) + lift * 0.24, 0.35 + lift * 0.35)
    }
    this.sound.level('hiss', presence * lift * 0.03)
  },
}
