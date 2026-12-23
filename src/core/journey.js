import { CatmullRomCurve3, MathUtils, Matrix4, Vector3 } from 'three'
import { PATH, START, GATE, HALF_WIDTH } from '../config.js'

const UP = new Vector3(0, 1, 0)
const smooth = MathUtils.smoothstep

/** Owns one number: `s`, how many metres down the alley we are. Everything else derives from it. */
export class Journey {
  constructor() {
    this.curve = new CatmullRomCurve3(PATH, false, 'centripetal')
    this.curve.arcLengthDivisions = 600
    this.length = this.curve.getLength()
    this.s = this.target = START
    this.velocity = 0
    this.idle = 0
    this.held = 0       // -1, 0, 1 while an arrow key is down
    this.jump = null
    this.stops = []
    this.max = GATE     // raised once the end doors open
    this.pushedAtGate = 0
  }

  point(s, out = new Vector3()) { return this.curve.getPointAt(MathUtils.clamp(s / this.length, 0, 1), out) }
  tangent(s, out = new Vector3()) { return this.curve.getTangentAt(MathUtils.clamp(s / this.length, 0, 1), out) }

  /** Local frame on a wall: +X along the wall, +Y up, +Z out into the alley. side: -1 left, 1 right, 0 centre line. */
  frame(s, side = 0, setback = 0) {
    const t = this.tangent(s), right = new Vector3().crossVectors(t, UP).normalize()
    const z = side ? right.clone().multiplyScalar(-side) : t.clone().negate()
    const x = new Vector3().crossVectors(UP, z)
    const p = this.point(s).addScaledVector(right, side * (HALF_WIDTH + setback))
    return new Matrix4().makeBasis(x, UP, z).setPosition(p)
  }

  /** 0..1: how much a stop owns the camera right now. */
  presence(stop) { return 1 - smooth(Math.abs(this.s - stop.s), 0.7, stop.reach ?? 4.6) }

  push(metres) {
    this.jump = null
    this.idle = 0
    // Walking slows a little beside a stop, so it is hard to miss one.
    const near = Math.max(0, ...this.stops.map(p => this.presence(p)))
    const next = this.target + metres * (1 - near * 0.45)
    if (next > this.max) this.pushedAtGate += next - this.max
    this.target = MathUtils.clamp(MathUtils.clamp(next, this.s - 8, this.s + 8), START, this.max)
  }

  goTo(s) {
    const d = Math.abs(s - this.s)
    this.jump = { from: this.s, to: Math.min(s, this.max), t: 0, dur: MathUtils.clamp(d / 13, 1.2, 6) }
  }

  update(dt) {
    const before = this.s
    if (this.held) this.push(this.held * 5 * dt)
    if (this.jump) {
      const j = this.jump
      j.t = Math.min(1, j.t + dt / j.dur)
      this.s = this.target = MathUtils.lerp(j.from, j.to, smooth(j.t, 0, 1))
      if (j.t === 1) this.jump = null
    } else {
      this.idle += dt
      if (this.idle > 0.5) {
        const stop = this.stops.find(p => Math.abs(p.s - this.target) < 1.6)
        if (stop) this.target = MathUtils.damp(this.target, stop.s, 2, dt)
      }
      this.s = MathUtils.damp(this.s, this.target, 3.2, dt)
    }
    this.velocity = dt > 0 ? (this.s - before) / dt : 0
  }
}
