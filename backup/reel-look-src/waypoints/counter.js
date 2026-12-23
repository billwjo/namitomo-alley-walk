import { CylinderGeometry, Group, MathUtils, Vector3 } from 'three'
import { ink } from '../world/ink.js'
import { BOX, TUBE, part } from '../world/kit.js'
import { sign } from '../world/art.js'

const W = 4, H = 2.4
export default {
  s: 25, side: 1, mode: 'drag', cat: [2.1, -0.6],
  title: 'A seat at the counter', hint: 'Slide the doors apart. Tap the sign to open up.',

  build({ frame, alley, sound }) {
    Object.assign(this, { sound, frame, open: 0.04, want: 0.04, flip: 0, isOpen: false })
    alley.room(frame, 10, W, H, 2.8, '#e0ae6c')
    const g = new Group(); g.applyMatrix4(frame)
    this.frameInverse = frame.clone().invert()
    const wood = ink({ color: '#a8623a', pattern: 'wood' }), top = ink({ color: '#edb56b', pattern: 'wood' }), dark = ink({ color: '#43293a' }), red = ink({ color: '#c23a2a' })
    part(g, BOX, wood, [0, 0.5, -1.35], [W, 1, 0.4]); part(g, BOX, top, [0, 1.03, -1.25], [W, 0.08, 0.72])
    for (let i = 0; i < 5; i++) { const x = -1.5 + i * 0.75; part(g, TUBE, red, [x, 0.66, -0.55], [0.36, 0.09, 0.36]); part(g, TUBE, dark, [x, 0.31, -0.55], [0.06, 0.62, 0.06]); part(g, TUBE, dark, [x, 0.02, -0.55], [0.3, 0.03, 0.3]) }
    const glass = ['#3f8a62', '#8a4f2a', '#d9e2ea', '#2f5f8a', '#e2a53a'].map(c => ink({ color: c })), label = ink({ color: '#fbf1dc' })
    for (let r = 0; r < 3; r++) { part(g, BOX, wood, [0, 1.22 + r * 0.42, -2.75], [W - 0.2, 0.05, 0.3]); for (let i = 0; i < 17; i++) { const x = -1.78 + i * 0.222, h = 0.22 + ((i * 7 + r) % 4) * 0.025; part(g, TUBE, glass[(i * 3 + r) % 5], [x, 1.25 + r * 0.42 + h / 2, -2.72], [0.1, h, 0.1]); part(g, TUBE, glass[(i * 3 + r) % 5], [x, 1.25 + r * 0.42 + h + 0.03, -2.72], [0.04, 0.07, 0.04]); part(g, BOX, label, [x, 1.24 + r * 0.42 + h / 2, -2.665], [0.07, h * 0.45, 0.01]) } }
    for (const x of [-1.2, -0.45, 1.05]) { part(g, TUBE, label, [x, 1.13, -1.1], [0.1, 0.13, 0.1]); part(g, BOX, red, [x + 0.24, 1.08, -1.1], [0.22, 0.02, 0.14]) }
    this.lights = [-1.2, 0, 1.2].map(x => {
      const mat = ink({ color: '#ffdc9a' }); part(g, new CylinderGeometry(0.05, 0.19, 0.17, 16), mat, [x, 1.92, -1.1]); part(g, TUBE, dark, [x, 2.2, -1.1], [0.012, 0.42, 0.012])
      return alley.lamp(new Vector3(x, 1.8, -1.0).applyMatrix4(frame), { mat, manual: true, power: 0, halo: 0.9, color: '#ffbd68', glow: 1.2 })
    })
    this.doors = [-1, 1].map(e => {
      const d = new Group(); g.add(d); d.userData.e = e
      const paper = ink({ color: '#ffe2ae', id: 0.61 }), bar = ink({ color: '#8a5236', id: 0.62 }), w = W / 2 + 0.04
      const pane = part(d, BOX, paper, [0, H / 2 + 0.2, 0], [w, H - 0.4, 0.03]); part(d, BOX, ink({ color: '#8a5236', pattern: 'wood', id: 0.62 }), [0, 0.28, 0.01], [w, 0.56, 0.05])
      for (let i = 0; i <= 5; i++) part(d, BOX, bar, [-w / 2 + (w * i) / 5, H / 2, 0.025], [i % 5 ? 0.04 : 0.09, H, 0.05])
      for (let i = 0; i <= 6; i++) part(d, BOX, bar, [0, 0.56 + i * 0.3, 0.025], [w, i === 6 ? 0.09 : 0.04, 0.05])
      part(d, BOX, dark, [-e * (w / 2 - 0.1), 1.08, 0.06], [0.05, 0.22, 0.02]); pane.userData.door = e
      return { d, e, paper, pane }
    })
    const plaque = this.plaque = new Group(); plaque.position.set(-1.4, 1.92, 0.62); g.add(plaque)
    const opt = { w: 0.34, h: 0.95, bg: '#3a2630', fg: '#fbf1dc' }
    const front = part(plaque, BOX, ink({ map: sign('準備中', opt) }), [0, 0, 0.018], [0.34, 0.95, 0.03]); this.openMat = ink({ map: sign('営業中', { ...opt, bg: '#c4301f' }) })
    const back = part(plaque, BOX, this.openMat, [0, 0, -0.018], [0.34, 0.95, 0.03], [0, Math.PI, 0]); part(plaque, TUBE, dark, [0, 0.6, 0], [0.012, 0.26, 0.012])
    this.signs = [front, back]
    this.targets = [...this.signs, ...this.doors.map(d => d.pane)]
    this.sign = alley.lamp(new Vector3(-1.4, 1.8, 1).applyMatrix4(frame), { manual: true, power: 0, halo: 0, color: '#ff8a50' })
    return g
  },

  down(hit) { this.grab = null; if (this.signs.includes(hit.object)) { this.isOpen = !this.isOpen; this.sound.tick(0.3, 700); if (this.isOpen) this.sound.note(660, 0.08, 1.6, 'sine') } else this.grab = hit.object.userData.door },
  drag(_, { dx }) { if (this.grab) this.want = MathUtils.clamp(this.want + dx * this.grab * 1.5, 0, 1) },
  up() { if (this.grab) this.want = this.want > 0.4 ? 1 : 0.04; this.grab = null },
  activate() { const o = this.want < 0.5; this.want = o ? 1 : 0.04; this.isOpen = o },

  update(dt, { presence }) {
    const before = this.open
    this.open = MathUtils.damp(this.open, this.want, 6, dt)
    this.rumble = Math.abs(this.open - before) / Math.max(dt, 1e-3)
    if (Math.floor(this.open * 14) !== Math.floor(before * 14)) this.sound.tick(0.1 * presence, 420)
    for (const { d, e, paper } of this.doors) { d.position.set(e * (W / 4 + this.open * (W / 2 - 0.05)), 0, 0.17); paper.glow = 0.42 + 0.35 * MathUtils.smoothstep(this.open, 0.02, 0.3) }
    this.lights.forEach((l, i) => { l.power = (0.3 + 0.9 * MathUtils.smoothstep(this.open, 0.1 + i * 0.2, 0.4 + i * 0.2)) * Math.min(1, presence * 4 + this.open) })
    this.flip = MathUtils.damp(this.flip, this.isOpen ? 1 : 0, 6, dt); this.plaque.rotation.y = this.flip * Math.PI
    this.openMat.glow = this.flip * 0.7; this.sign.power = this.flip * 0.6
  },
}
