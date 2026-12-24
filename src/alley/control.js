import { N, mod } from './plan.js'

/** Scroll, drag, tap, keys and the scroll bar, all turned into walking. Returns where the mouse is, -1 to 1. */
export function control({ canvas, walk, links, line }) {
  const pointer = { x: 0, y: 0 }, busy = () => !!document.querySelector('dialog[open]')
  let press = null

  addEventListener('wheel', e => {
    if (busy() || e.ctrlKey) return
    e.preventDefault()
    const unit = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? innerHeight : 1, d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY
    walk.push(d * unit / 850)
  }, { passive: false })

  canvas.addEventListener('pointerdown', e => {
    if (press || e.button) return
    canvas.setPointerCapture(e.pointerId); press = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, far: false }
  })
  canvas.addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse' && !press) { const b = canvas.getBoundingClientRect(); pointer.x = (e.clientX - b.left) / b.width * 2 - 1; pointer.y = 1 - (e.clientY - b.top) / b.height * 2 }
    if (!press || e.pointerId !== press.id) return
    const dx = press.x - e.clientX, dy = e.clientY - press.y
    if (!press.far && Math.hypot(e.clientX - press.x0, e.clientY - press.y0) > 8) { press.far = true; walk.hold(); canvas.classList.add('dragging') }
    if (press.far) walk.push((dx + dy) / Math.min(620, innerWidth * .95))   // pull the street towards you: left or down
    press.x = e.clientX; press.y = e.clientY
  })
  const end = e => {
    if (!press || e.pointerId !== press.id) return
    const p = press; press = null; canvas.classList.remove('dragging')
    if (p.far) walk.release(); else if (e.type === 'pointerup') walk.step(1)
  }
  canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end)
  canvas.addEventListener('pointerleave', () => { pointer.x = pointer.y = 0 })

  addEventListener('keydown', e => {
    if (busy() || e.metaKey || e.ctrlKey || e.altKey) return
    const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]
    if (d) { e.preventDefault(); if (!e.repeat || !walk.glide) walk.step(d) }
  })

  // Scroll bar: press a name to walk there, or drag anywhere along the line.
  const bar = line.closest('nav'); let slide = null
  const along = e => { const b = line.getBoundingClientRect(); return (e.clientX - b.left) / b.width * N - .5 }
  links.forEach((a, i) => a.addEventListener('click', e => { e.preventDefault(); if (slide?.far) return; walk.goRoom(i) }))
  bar.addEventListener('pointerdown', e => { if (!e.button) slide = { id: e.pointerId, x: e.clientX, far: false } })
  addEventListener('pointermove', e => {
    if (!slide?.id || e.pointerId !== slide.id) return
    if (!slide.far && Math.abs(e.clientX - slide.x) > 6) { slide.far = true; walk.hold() }
    if (slide.far) { let d = mod(Math.max(-.49, Math.min(N - .51, along(e))) - walk.at, N); if (d > N / 2) d -= N; if (!walk.calm) { walk.want = walk.at + d; walk.quiet = 0 } }
  })
  const drop = e => {
    if (!slide || e.pointerId !== slide.id) return
    if (slide.far) { walk.home = Math.round(walk.want); if (walk.calm) walk.goRoom(mod(Math.round(along(e)), N)); walk.held = false; walk.go(Math.round(walk.want)) }
    else if (!e.target.closest?.('a')) walk.goRoom(mod(Math.round(along(e)), N))
    const s = slide; s.id = null; setTimeout(() => { if (slide === s) slide = null })
  }
  addEventListener('pointerup', drop); addEventListener('pointercancel', drop)
  bar.addEventListener('dragstart', e => e.preventDefault())
  return pointer
}
