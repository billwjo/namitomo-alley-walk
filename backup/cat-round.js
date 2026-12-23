import { CatmullRomCurve3, ConeGeometry, Group, MathUtils, TubeGeometry, Vector3 } from 'three'
import { ink } from './ink.js'
import { BALL, part } from './kit.js'

/** A round ginger cat that keeps a few metres ahead of you, and sits down wherever you stop. */
export class Cat {
  constructor(scene, journey) {
    this.journey = journey
    const fur = ink({ color: '#f0a24e', id: 0.77 }), cream = ink({ color: '#fff0d2', id: 0.78 }), dark = ink({ color: '#3a2a33', id: 0.79 }), pink = ink({ color: '#f29a8a', id: 0.78 }), stripe = ink({ color: '#c9702f', id: 0.77 })
    const head = parent => {
      const h = new Group(); parent.add(h)
      part(h, BALL, fur, [0, 0, 0], [0.27, 0.235, 0.24]); part(h, BALL, cream, [0, -0.04, 0.075], [0.16, 0.12, 0.13]); part(h, BALL, pink, [0, -0.012, 0.142], [0.028, 0.02, 0.02])
      for (const e of [-1, 1]) { part(h, new ConeGeometry(0.055, 0.11, 10), fur, [e * 0.085, 0.125, 0], [1, 1, 0.6], [0, 0, -e * 0.3]); part(h, BALL, dark, [e * 0.062, 0.022, 0.106], [0.036, 0.046, 0.026]); part(h, BALL, stripe, [e * 0.035, 0.095, 0.055], [0.022, 0.05, 0.05]) }
      return h
    }
    const tail = points => new TubeGeometry(new CatmullRomCurve3(points.map(a => new Vector3(...a))), 16, 0.028, 8)
    const g = this.group = new Group(); scene.add(g)
    const w = this.walker = new Group(); g.add(w)
    this.body = part(w, BALL, fur, [0, 0.23, 0], [0.24, 0.24, 0.44]); part(w, BALL, cream, [0, 0.2, 0.02], [0.2, 0.2, 0.38]); for (const z of [-0.1, 0, 0.1]) part(w, BALL, stripe, [0, 0.305, z], [0.16, 0.09, 0.03])
    this.walkHead = head(w); this.walkHead.position.set(0, 0.37, 0.23)
    this.tail = part(w, tail([[0, 0, 0], [0, 0.12, -0.08], [0, 0.28, -0.06], [0, 0.36, -0.14]]), fur, [0, 0.28, -0.19])
    this.legs = [[-0.07, 0.13], [0.07, 0.13], [-0.07, -0.13], [0.07, -0.13]].map(([x, z]) => { const l = new Group(); l.position.set(x, 0.18, z); w.add(l); part(l, BALL, fur, [0, -0.07, 0], [0.075, 0.2, 0.085]); part(l, BALL, cream, [0, -0.155, 0.015], [0.075, 0.05, 0.095]); return l })
    const t = this.sitter = new Group(); g.add(t)
    part(t, BALL, fur, [0, 0.19, -0.02], [0.31, 0.4, 0.31]); part(t, BALL, cream, [0, 0.2, 0.06], [0.2, 0.3, 0.2]); for (const e of [-1, 1]) { part(t, BALL, cream, [e * 0.06, 0.03, 0.14], [0.08, 0.06, 0.12]); part(t, BALL, fur, [e * 0.13, 0.08, 0.02], [0.13, 0.16, 0.2]) }
    this.sitHead = head(t); this.sitHead.position.set(0, 0.47, 0.03)
    this.sitTail = part(t, tail([[0, 0.04, -0.14], [0.18, 0.03, -0.1], [0.22, 0.03, 0.06], [0.12, 0.03, 0.2]]), fur)
    g.scale.setScalar(1.15)
    this.s = journey.s + 5; this.x = 0.9; this.sit = 0; this.steps = 0; this.angle = 0
  }

  update(dt, time, camera) {
    const j = this.journey, stop = j.stops.find(p => Math.abs(p.s - j.s) < 2.5)
    const want = Math.min(stop ? stop.s + (stop.cat?.[0] ?? 2) : j.s + 4.5, j.max + 3), before = this.s
    this.s = MathUtils.damp(this.s, want, 2.6, dt)
    this.x = MathUtils.damp(this.x, stop?.cat?.[1] ?? Math.sin(j.s * 0.12) * 0.5 + 0.7, 2, dt)
    const v = dt ? (this.s - before) / dt : 0, moving = Math.min(1, Math.abs(v) / 0.6)
    this.steps += Math.abs(v) * dt
    this.sit = MathUtils.damp(this.sit, moving < 0.3 ? 1 : 0, 7, dt)

    const p = j.point(this.s, this.group.position), t = j.tangent(this.s)
    p.x += -t.z * this.x; p.z += t.x * this.x
    const face = moving > 0.3 ? Math.atan2(t.x * Math.sign(v), t.z * Math.sign(v)) : Math.atan2(camera.position.x - p.x, camera.position.z - p.z)
    this.angle += Math.atan2(Math.sin(face - this.angle), Math.cos(face - this.angle)) * (1 - Math.exp(-6 * dt))
    this.group.rotation.y = this.angle

    // Swap poses through a quick squash, the way a drawn cat would.
    const sitting = this.sit > 0.5, squash = 1 - 0.3 * Math.max(0, 1 - Math.abs(this.sit - 0.5) * 5)
    this.walker.visible = !sitting; this.sitter.visible = sitting
    this.group.scale.set(1.15 / Math.sqrt(squash), 1.15 * squash, 1.15 / Math.sqrt(squash))
    this.sitHead.rotation.z = Math.sin(time * 0.7) * 0.1; this.sitHead.rotation.x = -0.12; this.sitter.scale.y = 1 + Math.sin(time * 2) * 0.012
    this.walkHead.position.y = 0.37 + Math.sin(this.steps * 18) * 0.012 * moving
    this.tail.rotation.z = Math.sin(time * 3) * 0.25
    this.legs.forEach((l, i) => { l.rotation.x = Math.sin(this.steps * 9 + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.6 * moving })
  }
}
