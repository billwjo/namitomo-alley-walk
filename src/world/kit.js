import { BoxGeometry, Color, CylinderGeometry, Euler, IcosahedronGeometry, InstancedMesh, Matrix4, Mesh, Quaternion, SphereGeometry, Vector3 } from 'three'
import { ink } from './ink.js'

export const BOX = new BoxGeometry(), TUBE = new CylinderGeometry(0.5, 0.5, 1, 14), BALL = new SphereGeometry(0.5, 24, 16)
const p = new Vector3(), q = new Quaternion(), s = new Vector3(), e = new Euler()

export function part(parent, geo, mat, at = [0, 0, 0], size = [1, 1, 1], rot = [0, 0, 0]) {
  const m = new Mesh(geo, mat); m.position.set(...at); m.scale.set(...size); m.rotation.set(...rot)
  parent.add(m)
  return m
}

/** Stretch a unit cylinder between two points: arms, ropes, stalks. */
const UP = new Vector3(0, 1, 0), d = new Vector3()
export function span(mesh, a, b, r) {
  d.subVectors(b, a); const len = d.length()
  mesh.position.copy(a).addScaledVector(d, 0.5); mesh.scale.set(r * 2, len, r * 2); mesh.quaternion.setFromUnitVectors(UP, d.normalize())
}

/** Static scenery: each pattern/shape pair becomes one draw call. */
export class Kit {
  constructor() { this.sets = new Map() }
  add(kind, frame, at, size, color, rot = [0, 0, 0]) {
    if (!this.sets.has(kind)) this.sets.set(kind, [])
    this.sets.get(kind).push([new Matrix4().compose(p.set(...at), q.setFromEuler(e.set(...rot)), s.set(...size)).premultiply(frame), new Color(color)])
  }
  build(scene) {
    for (const [kind, list] of this.sets) {
      const tube = kind === 'tube', mesh = new InstancedMesh(tube ? TUBE : BOX, ink({ pattern: tube ? 'plain' : kind }), list.length)
      list.forEach(([m, c], i) => { mesh.setMatrixAt(i, m); mesh.setColorAt(i, c) })
      mesh.frustumCulled = false
      scene.add(mesh)
    }
  }
}

/** Puffy cartoon steam. */
export class Steam {
  constructor(scene, count = 90) {
    this.mesh = new InstancedMesh(new IcosahedronGeometry(0.5, 3), ink({ color: '#ffe9cb', id: 0.5, smooth: true, glow: 0.35 }), count)
    this.mesh.frustumCulled = false; this.items = Array.from({ length: count }, () => ({ p: new Vector3(), v: new Vector3(), age: 9, life: 1, size: 0 })); this.next = 0
    scene.add(this.mesh); this.m = new Matrix4()
  }
  puff(at, size = 0.3, rise = 0.55) {
    const i = this.items[this.next = (this.next + 1) % this.items.length]
    i.p.copy(at).add(p.set((Math.random() - 0.5) * size, 0, (Math.random() - 0.5) * size * 0.6))
    i.v.set((Math.random() - 0.5) * 0.2, rise * (0.7 + Math.random() * 0.6), 0); i.age = 0; i.life = 1.4 + Math.random() * 1.1; i.size = size * (0.6 + Math.random() * 0.7)
  }
  update(dt) {
    this.items.forEach((i, k) => {
      i.age += dt; i.p.addScaledVector(i.v, dt); i.v.y *= 1 - 0.3 * dt
      const t = Math.min(1, i.age / i.life), r = i.size * Math.min(1, t * 4) * (1 - Math.max(0, t - 0.55) / 0.45)
      this.mesh.setMatrixAt(k, this.m.makeScale(r, r * 0.9, r).setPosition(i.p))
    })
    this.mesh.instanceMatrix.needsUpdate = true
  }
}
