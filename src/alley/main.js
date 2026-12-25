import { Color, ColorManagement, LinearFilter, LinearSRGBColorSpace, Matrix4, PerspectiveCamera, Scene, WebGLRenderTarget, WebGLRenderer } from 'three'
import { N, ROOMS, mod } from './plan.js'
import { Walk } from './walk.js'
import { Eye } from './eye.js'
import { Rooms } from './rooms.js'
import { Film } from './film.js'
import { buildStreet } from './street.js'
import { control } from './control.js'
import { Reel } from './reel.js'
import { sound } from '../components/player.js'
import { link } from '../components/url.js'

ColorManagement.enabled = false
const canvas = document.getElementById('alley'), root = document.documentElement
const links = [...document.querySelectorAll('#track .room')], head = document.getElementById('playhead'), said = document.getElementById('said')

function start() {
  const renderer = new WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' })
  renderer.outputColorSpace = LinearSRGBColorSpace; renderer.autoClear = true; renderer.setClearColor(new Color(.010, .007, .006))

  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, small = Math.min(innerWidth, innerHeight) < 700
  const first = Math.max(0, ROOMS.findIndex(r => '#' + r.id === location.hash))
  let place = root.classList.contains('home') ? 'film' : 'alley', clock = 0, playing = !calm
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
  walk.arrived = i => { if (place === 'entering') place = 'alley'; if (place === 'alley') arrive(i) }

  // Home: the street film, then the title. Enter dissolves the film into the alley and walks to the sake bar.
  const reel = new Reel(link(`film/street${innerWidth < innerHeight ? '-s' : ''}.mp4`), canvas.parentElement), $ = id => document.getElementById(id)
  const title = () => root.classList.add('titled')
  // A phone in Low Power Mode refuses to start a film by itself: offer a button, and let any tap start it.
  let blocked = false
  const block = b => { blocked = b; root.classList.toggle('blocked', b) }
  const roll = () => reel.play().then(() => block(false), e => { if (e.name === 'NotAllowedError') block(true); else if (e.name !== 'AbortError') title() })
  const wake = () => { if (!playing) return; if (place === 'film') { if (reel.video?.paused) roll() } else rooms.wake() }
  const enter = () => {
    if (place !== 'film') return
    place = 'entering'; clock = 0; root.classList.remove('home'); root.classList.add('drawn'); sound.scene('alley'); walk.locked = false
    if (calm) { reel.alpha = 0; reel.pause(); walk.go(0); return }
    eye.straight = true; eye.ahead = 1; walk.place(-1.45); walk.v = .4; walk.go(0, 5); rooms.update(0, 0, playing); canvas.focus({ preventScroll: true })
  }
  const showFilm = () => {
    place = 'film'; walk.place(0); walk.locked = true; eye.straight = false; reel.alpha = 1; reel.push = 0; root.classList.add('home', 'titled')
    history.replaceState(null, '', location.pathname + location.search); said.textContent = ''
    if (!calm && playing) roll(); $('enter').focus({ preventScroll: true })
  }
  const leave = () => {
    if (place !== 'alley' && place !== 'entering') return
    sound.scene('street'); if (calm) return showFilm()
    place = 'leaving'; clock = 0; reel.push = 0; reel.play().catch(() => {})
    walk.place(walk.at); walk.go(walk.at + 1.1, 3.6); walk.locked = true; eye.straight = true
  }
  if (place === 'film') {
    walk.locked = true; reel.alpha = 1; sound.scene('street')
    if (calm) title(); else { roll(); reel.video.addEventListener('playing', () => setTimeout(title, 12500), { once: true }); setTimeout(() => { if (!blocked && !reel.ready) title() }, 9000) }
    // Any touch brings the title up at once, except a press on Skip: the title would hide it before the click lands.
    for (const k of ['pointerdown', 'wheel', 'keydown']) addEventListener(k, e => { if (place === 'film' && !blocked && e.target.id !== 'skip') title() }, { passive: true })
  } else { sound.scene('alley'); arrive(first) }
  for (const k of ['touchend', 'click', 'keydown']) addEventListener(k, e => { if (!e.target.closest?.('[data-pause]')) wake() }, { passive: true })
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake() }); addEventListener('pageshow', wake)
  $('enter').addEventListener('click', enter); $('skip').addEventListener('click', enter)
  document.querySelectorAll('[data-film]').forEach(a => a.addEventListener('click', e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); $('menu').open && $('menu').close(); leave() }))
  const stops = document.querySelectorAll('[data-pause]')
  const label = () => stops.forEach(b => { b.textContent = playing ? 'Pause' : 'Play' })
  stops.forEach(b => { b.hidden = calm; b.addEventListener('click', () => { playing = !playing; label(); if (place === 'film' || place === 'leaving') playing ? roll() : reel.pause() }) }); label()
  const pointer = control({ canvas, walk, links, line: head.parentElement })
  addEventListener('hashchange', () => { const i = ROOMS.findIndex(r => '#' + r.id === location.hash); if (i >= 0 && place === 'film') enter(); if (i >= 0 && i !== walk.room) walk.goRoom(i) })

  let last = performance.now(), time = 0
  const tick = now => {
    const real = (now - last) / 1000, dt = Math.min(.05, real); last = now; if (playing) time += dt; clock += dt
    // A slow device loses sharpness before it loses smoothness.
    slow = Math.max(0, slow + (real > .024 && real < .2 ? 1 : -1)); if (slow > 45 && quality > .8) { quality = Math.max(.75, quality - .35); slow = 0; resize() }
    walk.update(dt); mark(); street.update(time)
    if (place === 'entering') { eye.straight = walk.at < -.5; const t = Math.min(1, clock / 2); reel.push = clock / 2; reel.alpha = 1 - t * t * (3 - 2 * t); if (t === 1) reel.pause() }
    else if (place === 'alley') { eye.straight = false; if (reel.alpha > 0) { reel.alpha = 0; reel.pause() } }
    else if (place === 'leaving') { const t = Math.max(0, Math.min(1, (clock - 1.9) / 1.7)); reel.alpha = t * t * (3 - 2 * t); if (clock > 3.65) showFilm() }
    reel.dim += ((root.classList.contains('titled') && root.classList.contains('home') ? .24 : 0) - reel.dim) * Math.min(1, dt * 2)
    if (place === 'film' && reel.ready || place !== 'film') root.classList.add('drawn')
    rooms.update(dt, walk.at, playing && place !== 'film')
    const covered = place === 'film' && reel.ready && reel.alpha >= 1
    const camera = eye.update(dt, walk, pointer, W / H, calm)
    rooms.face(camera.position.z)
    under.projectionMatrix.copy(camera.projectionMatrix); under.projectionMatrixInverse.copy(camera.projectionMatrixInverse)
    under.matrixWorld.multiplyMatrices(flip, camera.matrixWorld); under.matrixWorldInverse.copy(under.matrixWorld).invert(); under.matrixWorldAutoUpdate = false
    if (!covered) { street.floors.visible = false; renderer.setRenderTarget(mirror); renderer.render(scene, under); street.floors.visible = true }
    renderer.setRenderTarget(film.scene); if (!covered) renderer.render(scene, camera)
    reel.draw(renderer, W / H)
    film.finish(time, !playing)
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
  if (import.meta.env.DEV) window.alley = { reel, sound, get place() { return place }, walk, eye, rooms, film, renderer, pointer, get quality() { return quality } }
}

// Without WebGL the page simply stays as it was served: six pictures and a menu.
try { if (canvas) start() } catch (e) { root.classList.remove('live', 'home'); console.warn('The alley needs WebGL 2.', e) }
