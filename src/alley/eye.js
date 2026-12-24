import { MathUtils, PerspectiveCamera } from 'three'
import { EYE, HALF, N, PICTURE, PITCH, ROOMS, STAND, mod, side } from './plan.js'

const { smoothstep, lerp, degToRad } = MathUtils
const ZOOM = 1.045       // slightly inside the photograph, so its faded edge never shows

/** Looks down the street while you walk and turns to face a room as you come to rest. */
export class Eye {
  constructor() { this.camera = new PerspectiveCamera(50, 1, .06, 60); this.look = { x: 0, y: 0 }; this.pace = 0; this.steps = 0; this.facing = 1; this.ahead = 0; this.straight = false }

  update(dt, walk, pointer, aspect, calm) {
    const c = this.camera, k = 1 - Math.exp(-dt * 4)
    this.look.x += (pointer.x - this.look.x) * k; this.look.y += (pointer.y - this.look.y) * k
    this.pace += (Math.abs(walk.v) - this.pace) * (1 - Math.exp(-dt * 6))
    const near = Math.round(walk.at), i = mod(near, N), s = side(i), off = Math.abs(walk.at - near)
    this.ahead += ((this.straight ? 1 : 0) - this.ahead) * (1 - Math.exp(-dt * 2.6))   // walking in and out you look down the street
    const turn = 1 - smoothstep(off, .05, .46), w = this.facing = calm ? 1 : smoothstep(turn, 0, 1) * (1 - smoothstep(this.pace, .95, 1.9)) * (1 - smoothstep(this.ahead, 0, 1))
    this.steps += Math.abs(walk.v) * dt * PITCH
    const { x, y } = this.look, free = 1 - w, lean = calm ? 0 : .15 * w

    c.position.set(lerp(0, -s * (STAND - HALF), w), EYE + y * lean * .4 + Math.sin(this.steps * 4.4) * .012 * free, -mod(walk.at, N) * PITCH)
    // In front of a room you lean sideways, with your eyes kept on the shopfront.
    c.position.z += s * x * lean
    const yaw = -s * Math.PI / 2 * w - x * degToRad(24) * free + Math.atan(x * lean / STAND)
    c.rotation.set(y * degToRad(9) * free - Math.atan(y * lean * .4 / STAND), yaw, 0, 'YXZ')

    const wide = aspect >= PICTURE[0] / PICTURE[1]
    const half = (wide ? PICTURE[0] / 2 / aspect : PICTURE[1] / 2) / ZOOM / STAND
    c.aspect = aspect; c.fov = 2 * MathUtils.radToDeg(Math.atan(lerp(aspect < 1 ? .7 : .56, half, w)))
    c.updateProjectionMatrix()
    // On a tall phone, slide the lens (not the camera) to the best part of the picture: perspective stays true.
    const spare = Math.max(0, PICTURE[0] / 2 / ZOOM / (half * STAND * aspect) - 1)
    c.projectionMatrix.elements[8] += ROOMS[i].focus * spare * w
    c.projectionMatrixInverse.copy(c.projectionMatrix).invert()
    c.updateMatrixWorld()
    return c
  }
}
