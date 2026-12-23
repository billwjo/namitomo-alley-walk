/** Tiny synth, so there are no sound files to load. Swap in Howler + recordings when you have them. */
export class Sound {
  constructor() { this.on = true; this.ctx = null }

  start() {
    if (this.ctx || !this.on) { this.ctx?.state === 'suspended' && this.on && this.ctx.resume(); return }
    const c = this.ctx = new AudioContext()
    this.out = c.createGain()
    this.out.connect(c.destination)
    const n = c.createBuffer(1, c.sampleRate * 3, c.sampleRate), d = n.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
    this.noise = n
    const loop = (freq, q) => {
      const src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain()
      src.buffer = n; src.loop = true; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0
      src.connect(f).connect(g).connect(this.out); src.start()
      return { f, g }
    }
    this.air = loop(180, 0.4)
    this.air.g.gain.setTargetAtTime(0.02, c.currentTime, 2)
    this.gust = loop(380, 0.8)
    this.hiss = loop(2800, 0.7)
    this.rain = loop(1400, 0.5)
  }

  toggle() {
    this.on = !this.on
    if (this.on) this.start(); else this.ctx?.suspend()
    return this.on
  }

  level(name, v) { if (this.ctx) this[name].g.gain.setTargetAtTime(v, this.ctx.currentTime, 0.08) }

  note(freq, vol = 0.12, decay = 1.4, type = 'triangle') {
    if (!this.ctx || !this.on || vol < 0.002) return
    const c = this.ctx, t = c.currentTime
    for (const [mul, v] of [[1, 1], [2.01, 0.25]]) {
      const o = c.createOscillator(), g = c.createGain()
      o.type = type; o.frequency.value = freq * mul
      g.gain.setValueAtTime(0, t)
      g.gain.linearRampToValueAtTime(vol * v, t + 0.008)
      g.gain.exponentialRampToValueAtTime(0.0001, t + decay / mul)
      o.connect(g).connect(this.out); o.start(t); o.stop(t + decay)
    }
  }

  growl() {
    if (!this.ctx || !this.on) return
    const c = this.ctx, t = c.currentTime, g = c.createGain(), f = c.createBiquadFilter()
    f.type = 'lowpass'; f.frequency.setValueAtTime(300, t); f.frequency.linearRampToValueAtTime(1300, t + 0.4); f.frequency.linearRampToValueAtTime(200, t + 1.5)
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.3, t + 0.15); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.6)
    for (const [hz, wob] of [[72, 23], [109, 31]]) {
      const o = c.createOscillator(), l = c.createOscillator(), d = c.createGain()
      o.type = 'sawtooth'; o.frequency.setValueAtTime(hz, t); o.frequency.linearRampToValueAtTime(hz * 1.7, t + 0.45); o.frequency.linearRampToValueAtTime(hz * 0.7, t + 1.6)
      l.frequency.value = wob; d.gain.value = 26; l.connect(d).connect(o.frequency); o.connect(f); o.start(t); l.start(t); o.stop(t + 1.7); l.stop(t + 1.7)
    }
    f.connect(g).connect(this.out)
  }

  tick(vol = 0.1, freq = 1800) {
    if (!this.ctx || !this.on) return
    const c = this.ctx, t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain()
    s.buffer = this.noise; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 2
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07)
    s.connect(f).connect(g).connect(this.out); s.start(t, Math.random() * 2, 0.08)
  }
}
