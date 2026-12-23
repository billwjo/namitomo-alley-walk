import { MathUtils, PerspectiveCamera, Vector3 } from 'three'

/** Camera: walks the curve, turns to face whichever stop is near, sways with the pointer. */
export class Rig {
  constructor(journey, calm) {
    this.journey = journey
    this.calm = calm
    this.camera = new PerspectiveCamera(60, 1, 0.08, 140)
    this.sway = { x: 0, y: 0 }
    this.steps = 0
    this.look = new Vector3()
    this.ahead = new Vector3()
    this.shift = new Vector3()
  }

  resize(aspect) {
    this.camera.aspect = aspect
    this.camera.fov = aspect < 1 ? MathUtils.lerp(80, 62, MathUtils.clamp((aspect - 0.45) / 0.55, 0, 1)) : 58
    // Narrow screens stand further back, through the opposite wall; the near plane hides that wall.
    this.back = 1.9 * MathUtils.clamp((1 - aspect) / 0.4, 0, 1)
    this.camera.updateProjectionMatrix()
  }

  update(dt, pointer) {
    const { journey: j, camera, look, ahead } = this
    j.point(j.s, camera.position)
    j.point(j.s + 6, ahead)
    if (j.s + 6 > j.length) ahead.addScaledVector(j.tangent(j.length), j.s + 6 - j.length)
    look.copy(ahead).setY(1.7)
    camera.position.y = 1.6

    for (const stop of j.stops) {
      const w = j.presence(stop)
      if (!w) continue
      look.lerp(stop.focus, w)
      if (stop.stand) {
        this.shift.copy(stop.stand); this.shift.x += Math.sign(stop.stand.x - stop.focus.x) * this.back
        camera.position.lerp(this.shift.setY(stop.eye ?? 1.6), w)
      }
    }

    const near = Math.max(0.08, Math.abs(camera.position.x) - 1.3)
    if (Math.abs(near - camera.near) > 0.001) { camera.near = near; camera.updateProjectionMatrix() }

    if (!this.calm) {
      this.steps += Math.abs(j.velocity) * dt
      const gait = Math.min(1, Math.abs(j.velocity) / 2)
      camera.position.y += Math.sin(this.steps * 4.4) * 0.035 * gait
    }
    // Tilt up a touch when standing back, so the clipped edge of the floor stays out of frame.
    look.y += 0.3 * Math.max(0, near - 0.08)
    camera.lookAt(look)
    const amount = this.calm ? 0 : 1
    this.sway.x = MathUtils.damp(this.sway.x, pointer.x * amount, 3, dt)
    this.sway.y = MathUtils.damp(this.sway.y, pointer.y * amount, 3, dt)
    camera.rotateY(-this.sway.x * 0.09)
    camera.rotateX(this.sway.y * 0.05)
    camera.updateMatrixWorld()
  }
}
