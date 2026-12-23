import { ConeGeometry, Group, MathUtils, Mesh, SphereGeometry, CapsuleGeometry, Vector3 } from 'three'
import { ink } from './ink.js'

/** A cat that keeps a few metres ahead of you, and waits wherever you stop. */
export class Cat {
  constructor(scene, journey) {
    this.journey = journey
    const fur = ink({ color: '#3d3850', id: 0.77 }), eye = ink({ color: '#ffe08a', glow: 1 })
    const add = (parent, geo, mat, x, y, z) => { const m = new Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m }
    const g = this.group = new Group()
    this.body = new Group(); this.body.position.y = 0.24; g.add(this.body)
    add(this.body, new CapsuleGeometry(0.085, 0.24, 4, 10), fur, 0, 0, 0).rotation.x = Math.PI / 2
    this.head = new Group(); this.head.position.set(0, 0.11, 0.23); this.body.add(this.head)
    add(this.head, new SphereGeometry(0.09, 14, 10), fur, 0, 0, 0)
    for (const x of [-0.05, 0.05]) {
      add(this.head, new ConeGeometry(0.035, 0.08, 4), fur, x, 0.09, 0)
      add(this.head, new SphereGeometry(0.014, 8, 6), eye, x * 0.75, 0.015, 0.08)
    }
    this.tail = new Group(); this.tail.position.set(0, 0.03, -0.18); this.body.add(this.tail)
    add(this.tail, new CapsuleGeometry(0.02, 0.32, 3, 6), fur, 0, 0.16, 0)
    this.legs = [[-0.05, 0.13], [0.05, 0.13], [-0.05, -0.13], [0.05, -0.13]].map(([x, z]) => {
      const leg = new Group(); leg.position.set(x, 0.22, z); g.add(leg)
      add(leg, new CapsuleGeometry(0.022, 0.16, 3, 6), fur, 0, -0.1, 0)
      return leg
    })
    g.scale.setScalar(1.25)
    this.s = journey.s + 5; this.x = 0.9; this.sit = 0; this.steps = 0; this.angle = 0
    this.eye = new Vector3()
    scene.add(g)
  }

  update(dt, time, camera) {
    const j = this.journey
    const stop = j.stops.find(p => Math.abs(p.s - j.s) < 2.5)
    const want = Math.min(stop ? stop.s + (stop.cat?.[0] ?? 2) : j.s + 4.5, j.max + 3)
    const wantX = stop?.cat?.[1] ?? Math.sin(j.s * 0.12) * 0.5 + 0.7
    const before = this.s
    this.s = MathUtils.damp(this.s, want, 2.6, dt)
    this.x = MathUtils.damp(this.x, wantX, 2, dt)
    const v = dt ? (this.s - before) / dt : 0, moving = Math.min(1, Math.abs(v) / 0.6)
    this.steps += Math.abs(v) * dt
    this.sit = MathUtils.damp(this.sit, moving < 0.3 ? 1 : 0, 5, dt)

    const p = j.point(this.s, this.group.position), t = j.tangent(this.s)
    p.x += -t.z * this.x; p.z += t.x * this.x
    const face = moving > 0.3 ? Math.atan2(t.x * Math.sign(v), t.z * Math.sign(v)) : Math.atan2(camera.position.x - p.x, camera.position.z - p.z)
    const turn = Math.atan2(Math.sin(face - this.angle), Math.cos(face - this.angle))
    this.angle += turn * (1 - Math.exp(-6 * dt))
    this.group.rotation.y = this.angle

    this.body.rotation.x = -this.sit * 0.75
    this.body.position.set(0, 0.24 + this.sit * 0.0, -this.sit * 0.03)
    this.head.rotation.x = this.sit * 0.6
    this.tail.rotation.x = -0.7 - this.sit * 0.9
    this.tail.rotation.z = Math.sin(time * 1.7) * 0.35
    this.legs.forEach((leg, i) => {
      leg.rotation.x = Math.sin(this.steps * 9 + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.6 * moving - (i > 1 ? this.sit * 1.2 : 0)
      leg.position.y = i > 1 ? 0.22 - this.sit * 0.14 : 0.22
    })
  }
}
