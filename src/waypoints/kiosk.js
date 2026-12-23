import { ExtrudeGeometry, Group, MathUtils, Shape, Vector3 } from 'three'
import { ink } from '../world/ink.js'
import { BOX, TUBE, part } from '../world/kit.js'
import { sign, draw, lettering } from '../world/art.js'

export default {
  s: 43, side: 1, mode: 'tap', cat: [2.2, -0.3],
  title: 'The corner kiosk', hint: 'Tap the sign, the till or the red tin.',

  build({ frame, alley, sound }) {
    Object.assign(this, { sound, alley, frame, signOn: false, sOn: 0, drawer: 0, dWant: 0, lid: 0, lWant: 0 })
    this.focus = new Vector3(0, 1.6, 0).applyMatrix4(frame)
    alley.room(frame, 10, 4.2, 2.6, 1.9, '#6a6f9a')
    const g = new Group(); g.applyMatrix4(frame)
    const cream = ink({ color: '#f5d892', id: 0.81 }), wood = ink({ color: '#93512f', pattern: 'wood' }), top = ink({ color: '#d99550', pattern: 'wood' }), dark = ink({ color: '#33243a' }), red = ink({ color: '#d2321f' }), steel = ink({ color: '#a9b4cc' })
    // Counter with a display case.
    part(g, BOX, wood, [0, 0.42, 0.1], [3.3, 0.84, 0.8]); part(g, BOX, top, [0, 0.9, 0.1], [3.5, 0.09, 0.96])
    const lit = alley.wake(ink({ color: '#ffd998' }), this.s, 0.75); part(g, BOX, lit, [0, 0.5, 0.51], [3, 0.52, 0.02])
    const colours = ['#d2321f', '#2f7fb0', '#f0b429', '#3a8a62', '#fbf1dc', '#e8788a', '#5a4aa0'].map(c => ink({ color: c }))
    for (let i = 0; i < 22; i++) part(g, BOX, colours[(i * 5) % 7], [-1.4 + i * 0.134, 0.37 + ((i * 3) % 4) * 0.02, 0.55], [0.1, 0.2 + ((i * 3) % 4) * 0.04, 0.06])
    for (const y of [0.25, 0.77]) part(g, BOX, wood, [0, y, 0.55], [3.1, 0.05, 0.1])
    for (const x of [-1.6, 1.6]) for (const z of [0.42, -0.3]) part(g, BOX, wood, [x, 1.55, z], [0.12, 1.35, 0.12])
    // Rounded canopy.
    const sh = new Shape(), W = 1.85, D = 0.62, R = 0.4
    sh.moveTo(-W + R, -D); sh.lineTo(W - R, -D); sh.quadraticCurveTo(W, -D, W, -D + R); sh.lineTo(W, D - R); sh.quadraticCurveTo(W, D, W - R, D); sh.lineTo(-W + R, D); sh.quadraticCurveTo(-W, D, -W, D - R); sh.lineTo(-W, -D + R); sh.quadraticCurveTo(-W, -D, -W + R, -D)
    const canopy = new ExtrudeGeometry(sh, { depth: 0.52, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 2, curveSegments: 8 }).rotateX(-Math.PI / 2)
    part(g, canopy, cream, [0, 2.12, 0.12])
    this.signMat = ink({ map: sign('たばこ', { w: 1.9, h: 0.4, bg: '#fff6e0', fg: '#d2321f' }) }); this.sign = part(g, BOX, this.signMat, [0, 2.38, 0.8], [1.9, 0.38, 0.05]); part(g, BOX, dark, [0, 2.38, 0.785], [2, 0.47, 0.04])
    // Shelves behind.
    for (let r = 0; r < 3; r++) { part(g, BOX, wood, [0, 1.12 + r * 0.36, -1.75], [3.9, 0.05, 0.34]); for (let i = 0; i < 24; i++) { const h = 0.14 + ((i * 5 + r * 3) % 5) * 0.028; part(g, i % 5 === 2 ? TUBE : BOX, colours[(i * 3 + r * 2) % 7], [-1.82 + i * 0.158, 1.145 + r * 0.36 + h / 2, -1.7], [0.12, h, 0.12]) } }
    // Till.
    const till = new Group(); till.position.set(0.85, 0.95, 0.05); till.rotation.y = 0.12; g.add(till)
    this.till = [part(till, BOX, ink({ color: '#8a4a30', pattern: 'wood' }), [0, 0.1, 0], [0.56, 0.2, 0.46]), part(till, BOX, ink({ color: '#5a3442' }), [0, 0.3, -0.06], [0.5, 0.26, 0.3], [-0.35, 0, 0])]
    for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) part(till, TUBE, i === 3 ? red : cream, [-0.15 + i * 0.1, 0.27 + r * 0.065, 0.125 - r * 0.028], [0.06, 0.03, 0.06], [1.2, 0, 0])
    this.show = ink({ map: sign('¥780', { w: 0.4, h: 0.16, bg: '#1f3a34', fg: '#9dffc0', font: 'monospace' }) }); this.till.push(part(till, BOX, this.show, [0, 0.52, -0.14], [0.4, 0.16, 0.06]))
    this.tray = new Group(); till.add(this.tray); part(this.tray, BOX, steel, [0, 0.09, 0], [0.48, 0.11, 0.4]); for (let i = 0; i < 4; i++) part(this.tray, TUBE, ink({ color: '#ffd35e' }), [-0.16 + i * 0.105, 0.16, 0.05], [0.07, 0.04, 0.07])
    // Tin.
    const tin = new Group(); tin.position.set(-0.75, 0.95, 0.2); tin.rotation.y = -0.15; g.add(tin)
    this.tin = [part(tin, BOX, red, [0, 0.12, 0], [0.46, 0.24, 0.32])]; part(tin, TUBE, cream, [0, 0.13, 0.165], [0.16, 0.01, 0.16], [Math.PI / 2, 0, 0])
    this.lidG = new Group(); this.lidG.position.set(0, 0.25, -0.16); tin.add(this.lidG); this.tin.push(part(this.lidG, BOX, red, [0, 0.03, 0.16], [0.49, 0.07, 0.35])); part(this.lidG, BOX, cream, [0, 0.08, 0.16], [0.12, 0.03, 0.04])
    this.sweets = Array.from({ length: 9 }, (_, i) => ({ m: part(tin, BOX, colours[i % 7], [0, 0.16, 0], [0.06, 0.06, 0.06]), p: new Vector3(((i % 3) - 1) * 0.11, 0.16, (Math.floor(i / 3) - 1) * 0.07), v: new Vector3(), t: 9 }))
    // Television above, and a round sign on the wall.
    const tv = new Group(); tv.position.set(-1.25, 3.02, 1.25); tv.rotation.set(0.12, 0.2, 0); g.add(tv); part(tv, BOX, dark, [0, 0, -0.1], [0.8, 0.6, 0.42])
    this.tv = Array.from({ length: 3 }, (_, k) => draw(128, 96, (x, w, h) => { x.fillStyle = ['#a9d4ff', '#ffd9a0', '#cfe8ff'][k]; x.fillRect(0, 0, w, h); x.fillStyle = '#3a4f8a'; x.beginPath(); x.moveTo(0, h); x.lineTo(30 + k * 26, 34); x.lineTo(60 + k * 26, h); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(100 - k * 30, 24, 12, 0, 7); x.fill() }))
    this.tvMat = ink({ map: this.tv[0], glow: 1.1 }); part(tv, BOX, this.tvMat, [0, 0, 0.115], [0.66, 0.48, 0.02])
    this.tvLamp = alley.lamp(new Vector3(-1.25, 2.9, 1.7).applyMatrix4(frame), { s: this.s, color: '#9cc4ff', power: 0.6, halo: 0 })
    const disc = alley.wake(ink({ map: draw(256, 256, (x, w) => { x.fillStyle = '#fff3d6'; x.fillRect(0, 0, w, w); lettering(x, 'たばこ', w / 2, w / 2, 66, false, '#d2321f') }) }), this.s, 1.1)
    part(g, TUBE, disc, [2.35, 2.72, 1.25], [0.8, 0.1, 0.8], [Math.PI / 2, 0, 0.0]).rotation.set(Math.PI / 2, Math.PI / 2, 0)
    this.under = [-0.9, 0.9].map(x => alley.lamp(new Vector3(x, 1.95, 0.35).applyMatrix4(frame), { manual: true, power: 0, halo: 0, color: '#ffc884' }))
    this.targets = [this.sign, ...this.till, ...this.tin]
    return g
  },

  tap(hit) {
    if (hit.object === this.sign) { this.signOn = !this.signOn; this.sound.tick(0.35, 1500) }
    else if (this.till.includes(hit.object)) { this.dWant = this.dWant ? 0 : 1; if (this.dWant) { this.sound.note(1568, 0.1, 1.4, 'sine'); this.sound.note(2093, 0.07, 1.8, 'sine') } this.sound.tick(0.3, 900) }
    else { this.lWant = this.lWant ? 0 : 1; this.sound.tick(0.3, 2400); if (this.lWant) for (const s of this.sweets) { s.t = 0; s.v.set((Math.random() - 0.5) * 0.9, 1.7 + Math.random() * 0.9, (Math.random() - 0.3) * 0.5) } }
  },
  activate() { this.turn = ((this.turn ?? -1) + 1) % 3; this.tap({ object: [this.sign, this.till[0], this.tin[0]][this.turn] }) },

  update(dt, { time, presence }) {
    if (presence < 0.001 && this.alley.journey.s < 30) return
    this.sOn = MathUtils.damp(this.sOn, this.signOn ? 1 : 0, 5, dt)
    const buzz = this.signOn && this.sOn < 0.9 && Math.random() < 0.4 ? 0.3 : 1
    this.signMat.glow = (0.15 + this.sOn * 1.05) * buzz; for (const l of this.under) l.power = (0.22 + this.sOn * 0.85) * buzz
    this.drawer = MathUtils.damp(this.drawer, this.dWant, 12, dt); this.tray.position.z = this.drawer * 0.3; this.show.glow = 0.3 + this.drawer * 0.8
    this.lid = MathUtils.damp(this.lid, this.lWant, 9, dt); this.lidG.rotation.x = -this.lid * 1.9
    for (const s of this.sweets) {
      s.t += dt; s.v.y -= 5.5 * dt
      const k = Math.min(1, s.t / 0.75)
      s.m.position.copy(s.p); if (s.t < 0.9) { s.m.position.x += s.v.x * s.t * (1 - k); s.m.position.y += Math.max(0, 0.75 * Math.sin(k * Math.PI)); s.m.position.z += s.v.z * s.t * (1 - k); s.m.rotation.set(s.t * 9, s.t * 7, 0) }
    }
    this.tvMat.uniforms.uMap.value = this.tv[Math.floor(time * 1.3) % 3]; this.tvLamp.power = 0.5 + 0.2 * Math.sin(Math.floor(time * 9) * 2.3)
  },
}
