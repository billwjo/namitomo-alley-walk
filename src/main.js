import { ColorManagement, LinearSRGBColorSpace, Scene, Vector3, WebGLRenderer } from 'three'
import { END, GATE, START } from './config.js'
import { Journey } from './core/journey.js'
import { Rig } from './core/rig.js'
import { Sound } from './core/audio.js'
import { setupInput } from './core/input.js'
import { shared } from './world/ink.js'
import { Film } from './world/film.js'
import { loadFonts } from './world/art.js'
import { Cat } from './world/cat.js'

// Colours are painted, not photographed: what is written in the code is what reaches the screen.
ColorManagement.enabled = false
const { Alley } = await import('./world/alley.js')
const { default: stops } = await import('./waypoints/index.js')
await loadFonts()

const $ = id => document.getElementById(id), canvas = $('scene')
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
const renderer = new WebGLRenderer({ canvas, powerPreference: 'high-performance' })
renderer.outputColorSpace = LinearSRGBColorSpace
renderer.setClearColor('#14163c')

const scene = new Scene(), journey = new Journey(), rig = new Rig(journey, calm), sound = new Sound(), film = new Film(renderer, calm)
const alley = new Alley(scene, journey)
for (const stop of stops) {
  const frame = journey.frame(stop.s, stop.side ?? 0), object = stop.build({ frame, alley, journey, sound, scene, film })
  if (object) scene.add(object)
  if (stop.side) {
    stop.focus ??= new Vector3(0, 1.55, 0).applyMatrix4(frame)
    stop.stand ??= new Vector3(0, 0, 3.7).applyMatrix4(frame)   // step back towards the far wall
  }
}
alley.kit.build(scene)
journey.stops = stops
const cat = new Cat(scene, journey), doors = stops.at(-1), masks = stops.at(-2)
alley.onWake = l => sound.note(196 + (l.s * 37 % 5) * 49, 0.025, 1.6, 'sine')

// ---- Page furniture ----
const buttons = stops.map((stop, i) => {
  const b = document.createElement('button'), name = document.createElement('span')
  b.type = 'button'; b.id = `stop-${i + 1}`; name.textContent = stop.title
  b.append(name, document.createElement('i'))
  b.onclick = () => { sound.start(); journey.goTo(stop.s); canvas.focus() }
  $('stops').append(b)
  return b
})
$('sound').onclick = () => { const on = sound.toggle(); $('sound').textContent = on ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', on) }
masks.onWear = name => { $('unmask').hidden = !name }
$('unmask').onclick = () => { masks.wear(0); canvas.focus() }
doors.onOpen = () => { if (active === doors) $('caption').children[1].textContent = 'Keep walking.' }
$('again').onclick = () => {
  journey.jump = null; journey.s = journey.target = START; journey.max = GATE; journey.pushedAtGate = 0
  doors.reset(); masks.wear(0)
  for (const l of [...alley.lamps, ...alley.glows]) if (!l.manual) { l.woke = false; l.on = 0 }
  canvas.focus()
}

let active = null, finished = false
function furniture() {
  const stop = stops.find(p => journey.presence(p) > 0.55) ?? null
  $('intro').classList.toggle('gone', journey.s > 1.6)
  const done = journey.s > END - 3
  if (done !== finished) { finished = done; $('end').classList.toggle('on', done); $('end').inert = !done }
  if (stop === active) return
  active?.up?.()
  active = stop
  $('caption').classList.toggle('on', !!stop)
  buttons.forEach((b, i) => { b.setAttribute('aria-current', stops[i] === stop); if (stops[i] === stop) b.classList.add('lit') })
  if (stop) { $('caption').children[0].textContent = stop.title; $('caption').children[1].textContent = stop === doors && doors.isOpen ? 'Keep walking.' : stop.hint }
}
const pointer = setupInput({ canvas, journey, rig, current: () => active, onGesture: () => sound.start() })

let quality = Math.min(devicePixelRatio, 2), slow = 0
function resize() {
  renderer.setPixelRatio(quality); renderer.setSize(innerWidth, innerHeight, false)
  film.resize(canvas.width, canvas.height, quality)
  rig.resize(innerWidth / innerHeight)
}
addEventListener('resize', resize); resize()

let last = performance.now()
renderer.setAnimationLoop(now => {
  const raw = (now - last) / 1000, dt = Math.min(raw, 0.05); last = now
  // If the device cannot keep up, trade sharpness for smoothness.
  slow = raw > 0.024 && raw < 0.5 ? slow + 1 : Math.max(0, slow - 2)
  if (slow > 50 && quality > 0.8) { quality = Math.max(0.75, quality - 0.4); slow = 0; resize() }
  const time = shared.uTime.value += dt
  journey.update(dt); rig.update(dt, pointer)
  for (const stop of stops) stop.update(dt, { time, journey, camera: rig.camera, presence: journey.presence(stop) })
  alley.update(dt, time, rig.camera); cat.update(dt, time, rig.camera); furniture()
  film.render(scene, rig.camera, time)
})
if (import.meta.env.DEV) window.alley = { cat, journey, renderer, stops, rig, alley, sound, get quality() { return quality } }
