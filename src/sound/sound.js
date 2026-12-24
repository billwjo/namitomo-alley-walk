// Street voices and the alley's music, and the rules for when each is heard.
// Each file holds one extra second of its loop at both ends, because MP3 adds silence there.
const LEAD = 1
const TRACKS = {
  voices: { file: 'voices.mp3', secs: 26, level: .4, home: 'street' },
  music: { file: 'music.mp3', secs: 96, level: .76, home: 'alley' }
}
const OPEN = 9000, MUFFLED = 300   // Hz, for the voices' low-pass

// Private windows can refuse storage; the sound should still work.
const recall = key => { try { return sessionStorage.getItem(key) } catch { return null } }
const remember = (key, value) => { try { sessionStorage.setItem(key, value) } catch {} }

export class Sound {
  onchange = null
  #base; #ctx; #master; #tracks = {}; #scene = null; #since = -9   // when the scene last changed, on the audio clock
  #on = recall('sound') !== 'off'
  #ready = false          // the browser has let us play
  #blockedAtPress = false // it had not yet, when the current press began
  #timer; #check

  constructor({ base }) {
    this.#base = base
    const press = e => { if (!e.repeat) this.#blockedAtPress = this.#on && !this.#ready }
    const release = () => setTimeout(() => { this.#blockedAtPress = false }, 400)
    const nudge = () => { if (this.#on && this.#ctx?.state !== 'running') this.#wake() }
    const listen = (types, fn) => types.forEach(t => addEventListener(t, fn, { capture: true, passive: true }))
    listen(['pointerdown', 'keydown'], press)
    listen(['pointerup', 'pointercancel', 'keyup'], release)
    // Browsers differ on which of these count, and a phone call can stop the sound later, so these stay on.
    listen(['pointerdown', 'pointerup', 'click', 'touchend', 'keydown'], nudge)
    document.addEventListener('visibilitychange', () => document.hidden ? this.#hush() : this.#wake())
    addEventListener('pagehide', () => {
      const at = this.#position()
      if (at !== null) remember('sound-at', at.toFixed(2))
    })
    this.#wake()
  }

  get label() { return !this.#on ? 'Sound off' : this.#ready ? 'Sound on' : 'Click for sound' }

  scene(name) {
    if (name === this.#scene) return
    this.#scene = name
    if (this.#ctx?.state === 'running') this.#since = this.#ctx.currentTime
    this.#load()
    for (const track of Object.values(this.#tracks)) this.#fade(track)
  }

  toggle() {
    // The press that lands on the button may already have unlocked the sound; it must not also turn it off.
    if (this.#on && (!this.#ready || this.#blockedAtPress)) { this.#blockedAtPress = false; return this.#wake() }
    this.#on = !this.#on
    remember('sound', this.#on ? 'on' : 'off')
    if (this.#on) { this.#ready = true; this.#wake() } else this.#hush()
    this.#changed()
  }

  #changed() { this.onchange?.(this.label) }
  #setReady(ready) { if (ready !== this.#ready) { this.#ready = ready; this.#changed() } }

  #wake() {
    if (!this.#on || document.hidden) return
    if (!this.#ctx) this.#build()
    if (!this.#ctx) return
    clearTimeout(this.#timer); clearTimeout(this.#check)
    this.#ctx.resume().catch(() => {})
    this.#master.gain.cancelScheduledValues(this.#ctx.currentTime)
    this.#master.gain.setTargetAtTime(1, this.#ctx.currentTime, .12)
    this.#load()
    // resume() can wait for ever rather than fail, so look whether it worked.
    this.#check = setTimeout(() => { if (this.#on && !document.hidden) this.#setReady(this.#ctx.state === 'running') }, 1000)
  }

  #hush() {
    if (!this.#ctx) return
    clearTimeout(this.#timer); clearTimeout(this.#check)
    this.#master.gain.cancelScheduledValues(this.#ctx.currentTime)
    this.#master.gain.setTargetAtTime(0, this.#ctx.currentTime, .08)
    this.#timer = setTimeout(() => this.#ctx.suspend().catch(() => {}), 450)   // time stops too, so it carries on from here
  }

  #build() {
    const Context = window.AudioContext || window.webkitAudioContext
    if (!Context) return
    const ctx = this.#ctx = new Context()
    this.#master = ctx.createGain()
    this.#master.gain.value = 0
    this.#master.connect(ctx.destination)
    ctx.onstatechange = () => {
      if (!this.#on || document.hidden) return
      if (ctx.state === 'running') { this.#setReady(true); this.#load() }
      else if (ctx.state === 'interrupted') this.#setReady(false)
    }
  }

  async #load() {
    const ctx = this.#ctx, name = Object.keys(TRACKS).find(n => TRACKS[n].home === this.#scene)
    if (!name || !this.#on || ctx?.state !== 'running' || this.#tracks[name]) return
    const { file, secs } = TRACKS[name], track = this.#tracks[name] = { ...TRACKS[name] }
    try {
      const res = await fetch(this.#base + 'audio/' + file)
      if (!res.ok) throw new Error(res.status)
      const buffer = await ctx.decodeAudioData(await res.arrayBuffer())
      const source = new AudioBufferSourceNode(ctx, { buffer, loop: true, loopStart: LEAD, loopEnd: LEAD + secs })
      track.from = name === 'music' ? (+recall('sound-at') || 0) % secs : 0
      track.gain = new GainNode(ctx, { gain: 0 })
      track.gain.connect(this.#master)
      if (name === 'voices') {
        track.filter = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: MUFFLED, Q: .5 })
        track.filter.connect(track.gain)
      }
      source.connect(track.filter ?? track.gain)
      source.start(0, LEAD + track.from)
      track.began = ctx.currentTime
      this.#fade(track, Math.max(0, this.#since + .7 - ctx.currentTime))   // a slow download has done its waiting
    } catch { delete this.#tracks[name] }   // stay quiet; the next scene or press tries again
  }

  // What is leaving has gone in 2.2 s; what is arriving waits .7 s and is full by about 4 s.
  // A target curve starts from wherever the value is, so turning back half way never jumps.
  #fade(track, wait = .7) {
    if (!track.gain) return
    const here = track.home === this.#scene, at = this.#ctx.currentTime + (here ? wait : 0), ease = here ? .8 : .5
    const move = (param, to) => { param.cancelScheduledValues(this.#ctx.currentTime); param.setTargetAtTime(to, at, ease) }
    move(track.gain.gain, here ? track.level : 0)
    if (track.filter) move(track.filter.frequency, here ? OPEN : MUFFLED)
  }

  #position() {
    const { music } = this.#tracks
    return music?.gain ? (music.from + this.#ctx.currentTime - music.began) % music.secs : null
  }
}
