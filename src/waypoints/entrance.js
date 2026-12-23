import { MathUtils, PlaneGeometry, Vector3 } from 'three'
import { ink } from '../world/ink.js'
import { TUBE, part } from '../world/kit.js'
import { draw, lettering } from '../world/art.js'

const AT = 8, W = 0.98, H = 1.35
export default {
  s: 4.4, mode: 'hover', cat: [2.2, 0.75],
  title: 'Come on in', hint: 'Brush the curtain aside, then walk through.',

  build({ scene, sound }) {
    this.sound = sound
    this.focus = new Vector3(0, 1.75, -AT)
    part(scene, TUBE, ink({ color: '#43293a' }), [0, 2.55, -AT], [0.07, 4.5, 0.07], [0, 0, Math.PI / 2])
    this.cloths = [...'のみとも'].map((ch, i) => {
      const map = draw(384, 512, (x, w, h) => {
        x.fillStyle = '#c4301f'; x.fillRect(0, 0, w, h); x.fillStyle = '#a92619'; x.fillRect(0, 0, w, 34); x.fillStyle = '#fbf1dc'; x.fillRect(0, h - 48, w, 8)
        lettering(x, ch, w / 2, h / 2 + 8, 250, false, '#fbf1dc')
      })
      const x = (i - 1.5) * 1.03, mat = ink({ map, cloth: H }), m = part(scene, new PlaneGeometry(W, H, 14, 18).translate(0, -H / 2, 0), mat, [x, 2.55, -AT])
      m.frustumCulled = false
      return { x, u: mat.uniforms, push: 0, v: 0, at: new Vector3(x, 1.95, -AT) }
    })
  },

  hover(ray, { speed }) { for (const c of this.cloths) c.v += Math.max(0, 1 - ray.distanceToPoint(c.at) / 0.9) * Math.min(speed, 3) * 1.6 },
  activate() { this.cloths.forEach((c, i) => { c.v += 5 + i }) },

  update(dt, { journey, presence }) {
    const gap = AT - journey.s, near = 1 - MathUtils.smoothstep(Math.abs(gap - 0.3), 0.5, 2)
    let energy = 0
    for (const c of this.cloths) {
      const middle = Math.abs(c.x) < 1 ? 1 : 0.35
      c.v += ((near * middle * 1.25 - c.push) * 22 - c.v * 2.4) * dt
      c.push = MathUtils.clamp(c.push + c.v * dt, -1.3, 1.45)
      c.u.uPush.value = c.push * -1          // away from you, into the alley
      c.u.uSplit.value = Math.sign(c.x) * near * middle * 0.55
      energy += Math.abs(c.v)
    }
    if (presence > 0.01 || this.loud) this.sound.level('gust', Math.min(0.14, energy * 0.008))
    this.loud = presence > 0.01
  },
}
