import { CanvasTexture, Group, Mesh, PlaneGeometry } from 'three'
import { ink } from './ink.js'

// Tools for figures drawn from contours and lit by the shader. Used by the cook and the cat.
const RES = 2

export function trace(x, pts, close = true) {   // smooth curve through points; a point with a third value is a sharp corner
  const n = pts.length, at = i => close ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]
  x.beginPath(); x.moveTo(pts[0][0], pts[0][1])
  for (let i = 0; i < (close ? n : n - 1); i++) {
    const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), k = 1 / 6
    const h1 = b[2] ? [b[0], b[1]] : [b[0] + (c[0] - a[0]) * k, b[1] + (c[1] - a[1]) * k], h2 = c[2] ? [c[0], c[1]] : [c[0] - (d[0] - b[0]) * k, c[1] - (d[1] - b[1]) * k]
    x.bezierCurveTo(h1[0], h1[1], h2[0], h2[1], c[0], c[1])
  }
  if (close) x.closePath()
}
export const fill = (x, c, pts) => { trace(x, pts); x.fillStyle = c; x.fill() }
export const line = (x, c, w, pts) => { trace(x, pts, false); x.strokeStyle = c; x.lineWidth = w; x.lineCap = x.lineJoin = 'round'; x.stroke() }
export const inside = (x, pts, fn) => { x.save(); trace(x, pts); x.clip(); fn(); x.restore() }
export const soft = (x, blur, fn) => { x.save(); x.filter = `blur(${blur * RES}px)`; fn(); x.restore() }
export const grey = v => `rgb(${Math.round(v * 255)},0,0)`
export const EDGE = 'rgb(255,255,0)'

/** A drawing surface: px drawing pixels to the metre, ground line at y = base, middle at x = mid. */
export function sheet(PX, BASE, MID) {
  function layer([x0, y0, x1, y1], id, colours, form) {
    const make = fn => {
      const c = document.createElement('canvas'); c.width = (x1 - x0) * RES; c.height = (y1 - y0) * RES
      const x = c.getContext('2d'); x.scale(RES, RES); x.translate(-x0, -y0); fn(x)
      const t = new CanvasTexture(c); t.anisotropy = 8
      return t
    }
    const m = new Mesh(new PlaneGeometry((x1 - x0) / PX, (y1 - y0) / PX), ink({ map: make(colours), form: make(form), id, double: true }))
    m.position.set(((x0 + x1) / 2 - MID) / PX, (BASE - (y0 + y1) / 2) / PX, 0)
    return m
  }
  /** A group whose origin is a drawing point, so a layer can turn about it. */
  function hinge(parent, px, py, z, ...meshes) {
    const g = new Group(); g.position.set((px - MID) / PX, (BASE - py) / PX, z); parent.add(g)
    for (const m of meshes) { m.position.x -= g.position.x; m.position.y -= g.position.y; g.add(m) }
    return g
  }
  return { layer, hinge }
}
