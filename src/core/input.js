import { Raycaster, Vector2 } from 'three'

/**
 * Wheel, touch, mouse and keys -> either walking or using the current stop.
 * A stop declares `targets` (meshes) and `mode`:
 *   'drag'  press on a target and it owns the gesture
 *   'tap'   a short press is a use, a longer drag still walks
 *   'hover' only pointer movement matters
 */
export function setupInput({ canvas, journey, rig, current, onGesture }) {
  const pointer = new Vector2(), ray = new Raycaster()
  let press = null, last = { x: 0, y: 0, t: 0 }

  const aim = e => {
    pointer.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2)
    ray.setFromCamera(pointer, rig.camera)
    const stop = current()
    return { stop, hit: stop?.targets?.length ? ray.intersectObjects(stop.targets, false)[0] : null }
  }

  addEventListener('wheel', e => {
    e.preventDefault()
    if (e.ctrlKey) return
    const px = e.deltaY * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? innerHeight : 1)
    journey.push(px * 0.016)
  }, { passive: false })

  canvas.addEventListener('pointerdown', e => {
    if (press) return
    onGesture()
    const { stop, hit } = aim(e)
    canvas.setPointerCapture(e.pointerId)
    last = { x: e.clientX, y: e.clientY, t: e.timeStamp }
    press = { id: e.pointerId, stop, hit, x: e.clientX, y: e.clientY, far: false, owned: !!hit && stop.mode === 'drag' }
    if (press.owned) stop.down?.(hit)
  })

  canvas.addEventListener('pointermove', e => {
    if (press && e.pointerId !== press.id) return
    const { stop, hit } = aim(e)
    const dx = e.clientX - last.x, dy = e.clientY - last.y
    const speed = Math.hypot(dx, dy) / Math.max(8, e.timeStamp - last.t)
    last = { x: e.clientX, y: e.clientY, t: e.timeStamp }
    stop?.hover?.(ray.ray, { dx, dy, speed })
    canvas.classList.toggle('can-use', !!hit)
    if (!press) return
    if (Math.hypot(e.clientX - press.x, e.clientY - press.y) > 9) press.far = true
    if (press.owned) press.stop.drag?.(hit, { dx: dx / innerHeight, dy: dy / innerHeight })
    else if (press.far) journey.push(-dy * 0.022)
  })

  const end = e => {
    if (!press || e.pointerId !== press.id) return
    if (press.owned) press.stop.up?.()
    else if (e.type === 'pointerup' && !press.far && press.hit && press.stop.mode === 'tap') press.stop.tap(press.hit)
    press = null
  }
  canvas.addEventListener('pointerup', end)
  canvas.addEventListener('pointercancel', end)

  addEventListener('keydown', e => {
    if (e.target.closest?.('button') && (e.key === 'Enter' || e.key === ' ')) return
    if (e.metaKey || e.ctrlKey || e.altKey) return
    if (e.key === 'ArrowUp' || e.key === 'w') journey.held = 1
    else if (e.key === 'ArrowDown' || e.key === 's') journey.held = -1
    else if (e.key === 'Enter' || e.key === ' ') { onGesture(); current()?.activate?.() }
    else if (journey.stops[+e.key - 1]) journey.goTo(journey.stops[+e.key - 1].s)
    else return
    e.preventDefault()
  })
  addEventListener('keyup', e => { if (['ArrowUp', 'ArrowDown', 'w', 's'].includes(e.key)) journey.held = 0 })
  addEventListener('blur', () => { journey.held = 0 })
  return pointer
}
