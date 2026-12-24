import { Color, ColorManagement, LinearFilter, LinearSRGBColorSpace, Matrix4, PerspectiveCamera, Scene, WebGLRenderTarget, WebGLRenderer } from 'three'
import { N, ROOMS, mod } from './plan.js'
import { Walk } from './walk.js'
import { Eye } from './eye.js'
import { Rooms } from './rooms.js'
import { Film } from './film.js'
import { buildStreet } from './street.js'
import { control } from './control.js'

ColorManagement.enabled = false
const canvas = document.getElementById('alley'), root = document.documentElement
const links = [...document.querySelectorAll('#track .room')], head = document.getElementById('playhead'), said = document.getElementById('said')

function start() {
  const renderer = new WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' })
  renderer.outputColorSpace = LinearSRGBColorSpace; renderer.autoClear = true; renderer.setClearColor(new Color(.010, .007, .006))
  root.classList.add('live')

  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, small = Math.min(innerWidth, innerHeight) < 700
  const first = Math.max(0, ROOMS.findIndex(r => '#' + r.id === location.hash))
  const walk = new Walk(first, calm), eye = new Eye(), film = new Film(renderer), street = buildStreet()
  const rooms = new Rooms({ small, anisotropy: Math.min(8, renderer.capabilities.getMaxAnisotropy()) })
  const scene = new Scene(); scene.add(street.solid, street.floors, rooms.group)
  const mirror = new WebGLRenderTarget(4, 4, { minFilter: LinearFilter, magFilter: LinearFilter }), flip = new Matrix4().makeScale(1, -1, 1), under = new PerspectiveCamera()
  under.matrixAutoUpdate = false; street.stone.uniforms.mirror.value = mirror.texture

  // The room you start at, then its neighbours, then the rest.
  ;(async () => { for (const d of [0, 1, -1, 2, -2, 3]) await rooms.loadOne(mod(first + d, N)).catch(e => console.warn('Room did not load', e)) })()

  let quality = Math.min(devicePixelRatio, 2), slow = 0, W = 0, H = 0
  const resize = () => {
    const b = canvas.parentElement.getBoundingClientRect(); W = Math.max(1, b.width); H = Math.max(1, b.height)
    renderer.setPixelRatio(quality); renderer.setSize(W, H, false)
    film.resize(canvas.width, canvas.height, quality); mirror.setSize(Math.ceil(canvas.width / 3), Math.ceil(canvas.height / 3)); street.stone.uniforms.size.value.set(canvas.width, canvas.height)
  }
  new ResizeObserver(resize).observe(canvas.parentElement); resize()

  let shown = -1
  const mark = () => {
    head.style.left = mod(walk.at + .5, N) / N * 100 + '%'
    const i = walk.room; if (i === shown) return
    shown = i; links.forEach((a, k) => k === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'))
  }
  const arrive = i => { history.replaceState(null, '', '#' + ROOMS[i].id); said.textContent = `${ROOMS[i].name}. ${ROOMS[i].alt}` }
  walk.arrived = arrive; said.textContent = `${ROOMS[first].name}. ${ROOMS[first].alt}`
  const pointer = control({ canvas, walk, links, line: head.parentElement })
  addEventListener('hashchange', () => { const i = ROOMS.findIndex(r => '#' + r.id === location.hash); if (i >= 0 && i !== walk.room) walk.goRoom(i) })

  let last = performance.now(), time = 0
  const tick = now => {
    const real = (now - last) / 1000, dt = Math.min(.05, real); last = now; if (!calm) time += dt
    // A slow device loses sharpness before it loses smoothness.
    slow = Math.max(0, slow + (real > .024 && real < .2 ? 1 : -1)); if (slow > 45 && quality > .8) { quality = Math.max(.75, quality - .35); slow = 0; resize() }
    walk.update(dt); mark(); street.update(time); rooms.update(dt)
    const camera = eye.update(dt, walk, pointer, W / H, calm)
    under.projectionMatrix.copy(camera.projectionMatrix); under.projectionMatrixInverse.copy(camera.projectionMatrixInverse)
    under.matrixWorld.multiplyMatrices(flip, camera.matrixWorld); under.matrixWorldInverse.copy(under.matrixWorld).invert(); under.matrixWorldAutoUpdate = false
    street.floors.visible = false; renderer.setRenderTarget(mirror); renderer.render(scene, under)
    street.floors.visible = true; renderer.setRenderTarget(film.scene); renderer.render(scene, camera)
    film.finish(time, calm)
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
  if (import.meta.env.DEV) window.alley = { walk, eye, rooms, film, renderer, pointer, get quality() { return quality } }
}

// Without WebGL the page simply stays as it was served: six pictures and a menu.
try { if (canvas) start() } catch (e) { root.classList.remove('live'); console.warn('The alley needs WebGL 2.', e) }
