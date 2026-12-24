import { N, mod } from './plan.js'

const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

/** Owns one number: `at`, counted in rooms. 0 is the sake bar, 6 is the sake bar again. */
export class Walk {
  constructor(start = 0, calm = false) {
    this.at = this.want = this.home = start; this.calm = calm
    this.v = 0; this.held = false; this.quiet = 0; this.glide = null; this.arrived = null; this.locked = false
  }
  get resting() { return !this.glide && !this.held && this.at === Math.round(this.at) }
  get room() { return mod(Math.round(this.at), N) }

  /** Scroll or drag, in rooms. */
  push(d) {
    if (this.locked) return
    if (this.calm) { this.pent = (this.pent ?? 0) + d; if (Math.abs(this.pent) > .3) { this.step(Math.sign(this.pent)); this.pent = 0 } return }
    if (this.glide) { this.glide = null; this.want = this.at }
    this.want = clamp(this.want + d, this.at - 1.6, this.at + 1.6); this.quiet = 0
  }
  hold() { if (this.locked) return; this.held = true; if (this.glide) { this.glide = null; this.want = this.at } }
  release() { if (this.held) { this.held = false; if (!this.calm) this.settle() } }

  /** Never rest between two rooms: past 16% of the way goes on, less goes back. */
  settle() {
    const from = this.home, d = this.want - from, whole = Math.trunc(d), part = d - whole
    this.go(from + whole + (Math.abs(part) > .16 ? Math.sign(part) : 0), clamp(.9 + Math.abs(this.want - this.at) + (1 - Math.abs(part)) * 1.1, .9, 2.4))
  }
  step(d) { if (!this.locked) this.go((this.glide ? this.glide.to : Math.round(this.at)) + d) }
  goRoom(i) { if (this.locked) return; let d = mod(i - this.at, N); if (d > N / 2) d -= N; this.go(Math.round(this.at + d)) }

  /** Put the visitor somewhere at once, facing whatever is there. */
  place(at) { this.at = this.want = at; this.home = Math.round(at); this.glide = null; this.held = false; this.v = 0; this.quiet = 0 }

  go(to, time) {
    if (this.calm) { this.at = this.want = this.home = to; this.v = 0; this.arrived?.(this.room); return }
    const d = Math.abs(to - this.at)
    if (d < 1e-4) { this.at = this.want = this.home = to; this.v = 0; return }
    this.glide = { from: this.at, to, v: this.v, t: 0, time: time ?? Math.min(5.5, 1.8 + d * .8) }
  }

  update(dt) {
    if (!dt) return
    const before = this.at
    if (this.glide) {
      const g = this.glide; g.t = Math.min(1, g.t + dt / g.time)
      // Hermite curve: carries on at the speed you were going, then slows to a stop.
      const t = g.t, a = t * t * (3 - 2 * t), b = t * (1 - t) * (1 - t), span = g.to - g.from, v = clamp(g.v * g.time, -2.6 * Math.abs(span), 2.6 * Math.abs(span))
      this.at = this.want = g.from + span * a + v * b
      if (t === 1) { this.at = this.want = this.home = g.to; this.glide = null; this.v = 0; this.arrived?.(this.room); return }
    } else {
      this.at += (this.want - this.at) * (1 - Math.exp(-dt * (this.held ? 16 : 8)))
      if (Math.abs(this.at - this.home) > 1) this.home += Math.trunc(this.at - this.home)
      this.quiet += dt
      if (!this.held && this.quiet > .65 && this.want !== this.home) this.settle()
      else if (!this.held && this.quiet > .65) this.at = this.home
    }
    this.v += ((this.at - before) / dt - this.v) * (1 - Math.exp(-dt * 12))
  }
}
