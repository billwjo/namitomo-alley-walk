import { ConeGeometry, Group, MathUtils, Vector2, Vector3 } from 'three'
import { ink } from '../world/ink.js'
import { BALL, BOX, TUBE, part, span } from '../world/kit.js'

export default {
  s: 34, side: -1, mode: 'tap', cat: [1.9, 0.4], eye: 1.45,
  title: 'The regular', hint: 'It watches you. Tap it if you dare.',

  build({ frame, alley, sound }) {
    Object.assign(this, { sound, alley, frame, roar: 0, look: new Vector2(), blink: 3, aim: new Vector3() })
    this.focus = new Vector3(0, 1.38, 0.6).applyMatrix4(frame)
    this.stand = new Vector3(0, 0, 3.75).applyMatrix4(frame)
    const g = new Group(); g.applyMatrix4(frame)
    const gold = ink({ color: '#e8a23c', id: 0.71 }), deep = ink({ color: '#b5642a', id: 0.72 }), belly = ink({ color: '#ffe6a6', id: 0.73 }), dark = ink({ color: '#2a1830', id: 0.74 }), white = ink({ color: '#fff3d8', id: 0.75 }), mouth = ink({ color: '#8a1f2c', id: 0.76 })
    part(g, BOX, ink({ color: '#8a4a2e', pattern: 'wood' }), [0, 0.09, 0.72], [1.6, 0.18, 1.15]); part(g, BOX, ink({ color: '#c23a2a' }), [0, 0.2, 0.72], [1.4, 0.05, 1])
    const b = this.body = new Group(); b.position.set(0, 0.22, 0.7); g.add(b)
    // Stacked rings, like a caterpillar that learned to stand up.
    this.rings = [0, 1, 2, 3, 4].map(i => { const r = part(b, BALL, i % 2 ? gold : belly, [0, 0.27 + i * 0.2, 0], [1.2 - i * 0.075, 0.5, 1.05 - i * 0.06]); return r })
    const head = this.head = new Group(); head.position.set(0, 1.36, 0.02); b.add(head)
    part(head, BALL, gold, [0, 0.14, 0], [1.02, 0.66, 0.9]); this.jaw = part(head, BALL, gold, [0, -0.02, 0.03], [0.96, 0.36, 0.87]); this.gob = part(head, BALL, mouth, [0, 0.02, 0.06], [0.86, 0.1, 0.84])
    this.teeth = Array.from({ length: 2 }, (_, i) => { const a = (i - 0.5) * 0.62; return part(head, new ConeGeometry(0.045, 0.12, 5), white, [Math.sin(a) * 0.4, 0.0, 0.04 + Math.cos(a) * 0.38], [1, 1, 1], [Math.PI, 0, 0]) })
    for (let i = 0; i < 11; i++) { const a = i * 2.4, r = 0.14 + 0.028 * i; const c = part(head, new ConeGeometry(0.07, 0.2, 7), deep, [Math.cos(a) * r, 0.44 - r * r * 0.7, Math.sin(a) * r * 0.85 - 0.05]); c.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), new Vector3(Math.cos(a) * r * 1.6, 1, Math.sin(a) * r * 1.6).normalize()) }
    this.eyes = [-1, 1].map(e => { part(head, TUBE, gold, [e * 0.2, 0.5, 0.2], [0.13, 0.28, 0.13], [0.2, 0, -e * 0.15]); const o = new Group(); o.position.set(e * 0.225, 0.72, 0.24); head.add(o); part(o, BALL, white, [0, 0, 0], [0.31, 0.31, 0.31]); part(o, BALL, dark, [0, 0, 0.1], [0.18, 0.21, 0.13]); part(o, BALL, white, [0.035, 0.05, 0.158], [0.06, 0.06, 0.02]); const lid = part(o, BALL, gold, [0, 0.03, -0.01], [0.33, 0.32, 0.33]); return { o, lid } })
    this.arms = [-1, 1].map(e => ({ e, up: part(b, TUBE, gold), low: part(b, TUBE, gold), hand: part(b, BALL, deep, [0, 0, 0], [0.19, 0.16, 0.19]), joint: part(b, BALL, gold, [0, 0, 0], [0.2, 0.2, 0.2]) }))
    // Rosy cheeks, and a sprout, because nobody has dusted it in years.
    const blush = ink({ color: '#f0855a', id: 0.71 }), leaf = ink({ color: '#7fb35a' })
    for (const e of [-1, 1]) part(head, BALL, blush, [e * 0.36, 0.1, 0.3], [0.17, 0.11, 0.1], [0, e * 0.8, 0])
    part(head, TUBE, leaf, [0, 0.56, -0.05], [0.025, 0.24, 0.025]); for (const e of [-1, 1]) part(head, BALL, leaf, [e * 0.09, 0.7, -0.05], [0.2, 0.05, 0.11], [0, 0, e * 0.5])
    part(b, TUBE, ink({ color: '#2f6f62' }), [0, 1.22, 0], [0.8, 0.09, 0.72])
    for (const e of [-1, 1]) part(b, BALL, deep, [e * 0.27, 0.02, 0.26], [0.36, 0.18, 0.5])
    this.tail = part(b, new ConeGeometry(0.2, 0.9, 10), gold, [0.5, 0.2, -0.2], [1, 1, 1], [0, 0, -1.9])
    // One hit box: simpler and kinder to fingers than many small parts.
    this.targets = [part(g, BOX, ink(), [0, 1.2, 0.7], [1.3, 2.3, 1])]; this.targets[0].material.visible = false
    alley.lamp(new Vector3(0.9, 2.3, 1.5).applyMatrix4(frame), { s: this.s, halo: 0, power: 1.15, color: '#ffc27a' })
    return g
  },

  hover(ray) { ray.at(0.9, this.aim) },
  tap() { if (this.roar > 0.3) return; this.roar = 1.6; this.sound.growl(); },
  activate() { this.tap() },

  update(dt, { time, presence, camera }) {
    if (this.posed && presence < 0.001 && this.roar <= 0) return
    this.posed = true
    this.roar = Math.max(0, this.roar - dt)
    const r = MathUtils.smoothstep(this.roar, 0, 0.35) * (1 - MathUtils.smoothstep(this.roar, 1.35, 1.6))
    if (r > 0.1) this.alley.flick = 0.25 + Math.random() * 0.9
    const shake = r * 0.02
    this.body.position.x = Math.sin(time * 70) * shake
    this.rings.forEach((m, i) => { m.scale.y = 0.5 * (1 + Math.sin(time * 1.8 - i * 0.5) * 0.04 + r * 0.1); m.position.x = Math.sin(time * 1.1 + i * 0.5) * 0.012 * i })
    this.head.position.y = 1.36 + Math.sin(time * 1.8 - 2) * 0.015 + r * 0.14; this.head.rotation.x = -r * 0.32
    this.jaw.position.y = -0.02 - r * 0.2; this.gob.scale.y = 0.1 + r * 0.42; this.gob.position.y = 0.02 - r * 0.08
    for (const t of this.teeth) t.position.y = 0.01 + r * 0.01
    const target = this.aim.lengthSq() ? this.aim : camera.position
    this.blink -= dt; if (this.blink < -0.14) this.blink = 1.5 + Math.random() * 3
    for (const { o, lid } of this.eyes) {
      const to = this.head.worldToLocal(target.clone()).sub(o.position)
      o.rotation.y = MathUtils.damp(o.rotation.y, MathUtils.clamp(Math.atan2(to.x, to.z), -0.9, 0.9), 8, dt); o.rotation.x = MathUtils.damp(o.rotation.x, MathUtils.clamp(-Math.atan2(to.y, Math.hypot(to.x, to.z)), -0.7, 0.7), 8, dt)
      o.scale.setScalar(1 + r * 0.25); lid.position.z = this.blink < 0 ? 0.03 : -0.045
    }
    for (const a of this.arms) {
      const wave = Math.sin(time * 2.2 + a.e) * 0.03, sh = new Vector3(a.e * 0.36, 0.98, 0.1), h = new Vector3(a.e * (0.3 + r * 0.42), 0.92 + wave + r * 0.55, 0.52 - r * 0.15), el = new Vector3(a.e * (0.62 + r * 0.05), 0.72 + r * 0.2, 0.28)
      span(a.up, sh, el, 0.1); span(a.low, el, h, 0.09); a.hand.position.copy(h); a.joint.position.copy(el)
    }
    this.tail.rotation.y = Math.sin(time * 1.5) * 0.25
    if (r > 0.6 && Math.random() < 0.35) this.alley.steam.puff(new Vector3(0, 1.72, 1.35).applyMatrix4(this.frame), 0.13, 0.3)
  },
}
