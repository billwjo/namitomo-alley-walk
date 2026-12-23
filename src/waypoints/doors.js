import { GLSL3, Group, MathUtils, ShaderMaterial, Vector3 } from 'three'
import { CEILING, DOORS, END } from '../config.js'
import { ink } from '../world/ink.js'
import { BOX, TUBE, part } from '../world/kit.js'
import { sign } from '../world/art.js'

const W = 3.4, H = 2.75
export default {
  s: 60.5, mode: 'tap', cat: [3.2, 0.9], reach: 4,
  title: 'The way out', hint: 'Tap the doors.',

  build({ scene, alley, sound, journey }) {
    Object.assign(this, { sound, alley, journey, open: 0, isOpen: false, wait: 0 })
    this.focus = new Vector3(0, 1.75, -DOORS)
    const g = new Group(); g.position.z = -DOORS
    const wall = ink({ color: '#4f5a94', pattern: 'plaster' }), dark = ink({ color: '#33243a', pattern: 'wood' }), j = (5.4 - W) / 2
    for (const e of [-1, 1]) { part(g, BOX, wall, [e * (W / 2 + j / 2), CEILING / 2, -0.12], [j, CEILING, 0.2]); part(g, BOX, dark, [e * (W / 2 + 0.07), H / 2, 0], [0.18, H, 0.3]) }
    part(g, BOX, wall, [0, (CEILING + H) / 2, -0.12], [W, CEILING - H, 0.2]); part(g, BOX, dark, [0, H + 0.06, 0], [W + 0.5, 0.2, 0.32])
    part(g, BOX, alley.wake(ink({ map: sign('飲み友横丁', { w: 2.5, h: 0.56, bg: '#fff0c8', fg: '#2a1c22' }) }), DOORS - 1, 1), [0, 3.35, 0.14], [2.5, 0.56, 0.12])
    this.doors = [-1, 1].map(e => {
      const d = new Group(); g.add(d); const w = W / 2, pane = ink({ color: '#7f97cf', id: 0.51 }), bar = ink({ color: '#7a4632', id: 0.52 })
      const hit = part(d, BOX, pane, [0, H / 2, 0], [w, H, 0.04])
      part(d, BOX, bar, [0, 0.35, 0.02], [w, 0.7, 0.06]); for (let i = 0; i <= 4; i++) part(d, BOX, bar, [-w / 2 + (w * i) / 4, H / 2, 0.03], [i % 4 ? 0.05 : 0.12, H, 0.06]); for (let i = 0; i <= 5; i++) part(d, BOX, bar, [0, 0.72 + i * 0.39, 0.03], [w, 0.05, 0.06])
      part(d, TUBE, ink({ color: '#f0b429' }), [-e * (w / 2 - 0.12), 1.15, 0.08], [0.09, 0.03, 0.09], [Math.PI / 2, 0, 0])
      return { d, e, pane, hit }
    })
    this.targets = this.doors.map(d => d.hit)
    // Rain, only out in the street.
    this.rain = new Group(); const drop = new ShaderMaterial({   // see-through, no ink line, fades out near the camera
      glslVersion: GLSL3, transparent: true, depthWrite: false,
      vertexShader: 'out float a; void main(){ vec4 v = modelViewMatrix * vec4(position, 1.); a = smoothstep(1.5, 4., -v.z) * .45; gl_Position = projectionMatrix * v; }',
      fragmentShader: 'precision highp float; in float a; layout(location=0) out vec4 o; layout(location=1) out vec4 i; void main(){ o = vec4(.72, .78, 1., a); i = vec4(0.); }',
    })
    this.drops = Array.from({ length: 130 }, () => { const m = part(this.rain, BOX, drop, [(Math.random() - 0.5) * 4.4, Math.random() * 6, -DOORS - 1.5 - Math.random() * 26], [0.006, 0.26, 0.006]); return { m, v: 7 + Math.random() * 3 } })
    this.rain.visible = false; scene.add(this.rain)
    return g
  },

  unlock() {
    if (this.isOpen) return
    this.isOpen = this.alley.streetOpen = true; this.journey.max = END
    for (let i = 0; i < 6; i++) setTimeout(() => this.sound.tick(0.2, 300 + i * 30), i * 110)
    ;[261.6, 329.6, 392, 523.3].forEach((f, i) => setTimeout(() => this.sound.note(f, 0.08, 3, 'sine'), 500 + i * 220))
    this.onOpen?.()
  },
  tap() { this.unlock() },
  activate() { this.unlock() },
  reset() { this.isOpen = false; this.alley.streetOpen = false },

  update(dt, { journey, time }) {
    if (!this.isOpen && journey.pushedAtGate > 7) this.unlock()   // walking into them works too
    this.open = MathUtils.damp(this.open, this.isOpen ? 1 : 0, 2.2, dt)
    for (const { d, e, pane } of this.doors) { d.position.set(e * (W / 4 + this.open * (W / 2 - 0.08)), 0, 0.12); pane.glow = 0.12 + this.open * 0.2 }
    this.rain.visible = this.open > 0.02
    if (this.rain.visible) for (const { m, v } of this.drops) { m.position.y -= v * dt; if (m.position.y < 0) m.position.y = 6 }
    this.sound.level('rain', this.open * 0.05 * MathUtils.smoothstep(journey.s, 52, 68))
  },
}
