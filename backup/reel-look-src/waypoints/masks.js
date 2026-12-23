import { ConeGeometry, Group, MathUtils, PlaneGeometry, SphereGeometry, Vector3 } from 'three'
import { ink } from '../world/ink.js'
import { BOX, TUBE, part } from '../world/kit.js'
import { MASKS, draw, sign, toyWall } from '../world/art.js'

export default {
  s: 52, side: -1, mode: 'tap', cat: [2.1, 0.8],
  title: 'Another face', hint: 'Pick a mask and see the alley its way.',

  build({ frame, alley, sound, film }) {
    Object.assign(this, { sound, film, worn: 0, amount: 0 })
    const g = new Group(); g.applyMatrix4(frame)
    part(g, new PlaneGeometry(5.2, 2.5), ink({ map: toyWall() }), [0, 1.4, 0.17]); part(g, BOX, ink({ color: '#93512f', pattern: 'wood' }), [0, 2.68, 0.2], [5.4, 0.1, 0.2]); part(g, BOX, ink({ color: '#93512f', pattern: 'wood' }), [0, 0.12, 0.3], [5.4, 0.24, 0.4])
    part(g, BOX, ink({ map: sign('おもちゃ', { w: 1.7, h: 0.46, bg: '#f0b429', fg: '#b3261e' }) }), [0, 3.5, 0.6], [1.7, 0.46, 0.06])
    // Planar mapping, so each drawn face sits flat on the front of the shell.
    const shell = new SphereGeometry(0.5, 28, 20, 0, Math.PI), P = shell.attributes.position, U = shell.attributes.uv
    for (let i = 0; i < P.count; i++) U.setXY(i, P.getX(i) + 0.5, P.getY(i) + 0.5)
    this.masks = MASKS.map((m, i) => {
      const map = draw(256, 256, x => { x.fillStyle = m.base; x.fillRect(0, 0, 256, 256); m.face(x) }), o = new Group()
      o.position.set(((i % 3) - 1) * 1.25, i < 3 ? 2.02 : 1.2, 0.2); g.add(o)
      const mesh = part(o, shell, ink({ map, id: 0.9 + i * 0.01, double: true }), [0, 0, 0], [0.56, 0.66, 0.44])
      if (m.ears) for (const e of [-1, 1]) {
        const c = ink({ color: m.ears[0] })
        if (m.ears[1] === 'bolt') part(o, TUBE, c, [e * 0.29, 0, 0.04], [0.14, 0.09, 0.14], [0, 0, Math.PI / 2])
        else part(o, new ConeGeometry(m.ears[1] === 'horn' ? 0.05 : 0.1, m.ears[1] === 'horn' ? 0.24 : 0.22, m.ears[1] === 'horn' ? 10 : 4), c, [e * 0.17, 0.36, 0.05], [1, 1, 0.6], [0, 0, -e * 0.22])
      }
      return { o, mesh, lift: 0 }
    })
    this.targets = this.masks.map(m => m.mesh)
    alley.lamp(new Vector3(-1.2, 2.5, 1.7).applyMatrix4(frame), { s: this.s, halo: 0, power: 1.25, color: '#ffdca0' }); alley.lamp(new Vector3(1.2, 2.5, 1.7).applyMatrix4(frame), { s: this.s, halo: 0, power: 1.25, color: '#ffdca0' })
    return g
  },

  wear(n) {
    this.worn = n
    if (n) { this.film.final.uniforms.mask.value = n; this.amount = 0; this.sound.note([523, 196, 659, 294, 880, 392][n - 1], 0.1, 1.8, n === 5 ? 'square' : 'triangle') }
    this.onWear?.(n ? MASKS[n - 1].name : '')
  },
  tap(hit) { const n = this.targets.indexOf(hit.object) + 1; this.wear(n === this.worn ? 0 : n) },
  activate() { this.wear((this.worn + 1) % (MASKS.length + 1)) },

  update(dt, { time }) {
    this.amount = MathUtils.damp(this.amount, this.worn ? 1 : 0, 5, dt)
    this.film.final.uniforms.worn.value = this.amount
    if (!this.worn && this.amount < 0.01) this.film.final.uniforms.mask.value = 0
    this.masks.forEach((m, i) => { m.lift = MathUtils.damp(m.lift, this.worn === i + 1 ? 1 : 0, 7, dt); m.o.position.z = 0.2 + m.lift * 0.35; m.o.rotation.z = Math.sin(time * 1.2 + i * 2) * 0.03 })
  },
}
