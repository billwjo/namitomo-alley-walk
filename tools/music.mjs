// Writes the stand-in music, public/audio/music.mp3: an original piece, made of nothing but sums here.
// Run: FFMPEG=/path/to/ffmpeg node tools/music.mjs
import { writeFileSync, mkdirSync, rmSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const rate = 44100, beat = 60 / 80, bars = 32, size = bars * 4 * beat * rate, TAU = Math.PI * 2
const stereo = () => [new Float64Array(size), new Float64Array(size)]
const dry = stereo(), wet = stereo()
let seed = 11
const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
const human = s => (random() - .5) * 2 * s

// Notes past the end wrap round to the start, so the loop has no seam to hide.
function mix(sound, at, pan, level, echo) {
  const from = Math.round(at * rate) + size, l = level * Math.cos((pan + 1) * Math.PI / 4), r = level * Math.sin((pan + 1) * Math.PI / 4)
  for (let i = 0; i < sound.length; i++) {
    const o = (from + i) % size, x = sound[i]
    dry[0][o] += x * l; dry[1][o] += x * r
    wet[0][o] += x * l * echo; wet[1][o] += x * r * echo
  }
}
const hz = midi => 440 * 2 ** ((midi - 69) / 12)

// A plucked string: each overtone rings and dies on its own, the high ones first.
function koto(midi, loud = 1, ring = 1) {
  const f = hz(midi), long = ring * 1.5 * (262 / f) ** .4, out = new Float64Array(Math.ceil(long * 4 * rate)), pluck = .17 + human(.02)
  for (let k = 1; k < 20; k++) {
    const fk = f * k * Math.sqrt(1 + .00012 * k * k)
    if (fk > 7000) break
    const w = TAU * fk / rate, die = Math.exp(-(1 + .28 * (k - 1) + .02 * k * k) / (long * rate)), c = 2 * die * Math.cos(w)
    let a = 0, b = Math.sin(w) * die * Math.sin(Math.PI * k * pluck) / k * (.55 + .45 * loud) ** k
    for (let i = 1; i < out.length; i++) { out[i] += b; const n = c * b - die * die * a; a = b; b = n }
  }
  const fade = .2 * rate
  for (let i = 0; i < out.length; i++) out[i] *= loud * Math.min(1, i / 70) * Math.min(1, (out.length - i) / fade)
  return out
}

// A bamboo flute: nearly a pure tone, leaning up into the note, with the vibrato arriving late.
function flute(midi, secs, loud = 1) {
  const f = hz(midi), out = new Float64Array(Math.ceil((secs + .25) * rate))
  let turn = 0, a = 0, b = 0
  const w = TAU * f / rate, near = .995
  for (let i = 0; i < out.length; i++) {
    const t = i / rate, late = Math.min(1, Math.max(0, t - .35) / .8)
    const swell = Math.min(1, t / .11) ** 2 * (3 - 2 * Math.min(1, t / .11)) * (t < secs ? 1 : Math.max(0, 1 - (t - secs) / .25) ** 2)
    const cents = -45 * Math.exp(-t / .05) + 14 * late * Math.sin(TAU * 4.7 * t)
    turn += w * 2 ** (cents / 1200)
    const n = (random() - .5) * .0025 + 2 * near * Math.cos(w) * b - near * near * a; a = b; b = n   // a trace of breath, at the note's own pitch
    out[i] = loud * swell * (1 + .1 * late * Math.sin(TAU * 4.7 * t + 1)) * (Math.sin(turn) + .16 * Math.sin(2 * turn) + .07 * Math.sin(3 * turn) + .015 * Math.sin(4 * turn) + n)
  }
  return out
}

// Soft held chords: two slightly detuned tones per note, slow in and slow out.
function pad(midi, secs) {
  const f = hz(midi), out = new Float64Array(Math.ceil((secs + 1.6) * rate))
  for (let i = 0; i < out.length; i++) {
    const t = i / rate, env = Math.sin(Math.PI / 2 * Math.min(1, t / 1.1)) ** 2 * Math.sin(Math.PI / 2 * Math.min(1, (secs + 1.6 - t) / 1.8)) ** 2
    let x = 0
    for (const d of [-.0014, .0014]) { const p = TAU * f * (1 + d) * t; x += Math.sin(p) + .22 * Math.sin(2 * p) + .06 * Math.sin(3 * p) }
    out[i] = x * env
  }
  return out
}

function bass(midi, secs) {
  const f = hz(midi), out = new Float64Array(Math.ceil((secs + .3) * rate))
  for (let i = 0; i < out.length; i++) {
    const t = i / rate, p = TAU * f * t
    out[i] = (Math.sin(p) + .35 * Math.sin(2 * p) * Math.exp(-t * 2) + .1 * Math.sin(3 * p) * Math.exp(-t * 5)) * Math.min(1, t / .015) * Math.exp(-t * .9) * Math.min(1, (secs + .3 - t) / .3)
  }
  return out
}

const names = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
const midi = n => names[n[0]] + 12 * (+n[1] + 1)
// "D5 1  - .5" is a one-beat D, then half a beat of rest. "|" is only for reading. Each part must fill its bars.
function play(from, length, text, note) {
  const words = text.replaceAll('|', ' ').trim().split(/\s+/)
  let at = 0
  for (let i = 0; i < words.length; i += 2) {
    if (words[i] !== '-') note(midi(words[i]), (from * 4 + at) * beat, +words[i + 1], at)
    at += +words[i + 1]
  }
  if (Math.abs(at - length * 4) > 1e-6) throw new Error(`bar ${from + 1}: ${at} beats, not ${length * 4}`)
}

// First tune, in the open yo scale (D E G A B): sets out, climbs, and settles half way home.
const setOut = 'D5 1 E5 .5 G5 .5 A5 1.5 G5 .5 | E5 1 D5 1 B4 1 - 1 | A4 .5 B4 .5 D5 1 E5 1.5 D5 .5 | B4 3 - 1 |'
const climb = 'D5 1 E5 .5 G5 .5 B5 1.5 A5 .5 | G5 1 A5 .5 G5 .5 E5 1 - 1 | D5 .5 E5 .5 G5 1 E5 .5 D5 .5 B4 1 | A4 3 - 1'
const settle = 'D5 1 E5 .5 G5 .5 B5 1.5 A5 .5 | G5 1 E5 1 D5 1 - 1 | B4 .5 D5 .5 E5 1 D5 .5 B4 .5 A4 1 | G4 3 - 1'
const string = level => (m, at, beats, pos) => {
  const loud = level * (pos % 4 === 0 ? 1 : pos % 1 ? .72 : .86) * (1 + human(.05)), t = at + human(.007)
  if (beats >= 3) mix(koto(m - 12, loud * .5, 1.2), t + .03, -.25, .3, .5)            // long notes get the octave under them
  if (beats === 1.5) mix(koto(m - (m % 12 === 7 || m % 12 === 2 ? 3 : 2), loud * .4, .15), t - .07, -.2, .3, .3)   // and a quick note leaning in
  mix(koto(m, loud, 1.2), t, -.2, .3, .5)
}
play(0, 8, setOut + climb, string(.9))
play(8, 8, setOut + settle, string(.95))
play(24, 8, setOut + settle, string(.85))

// Second tune, in the darker in scale (E F A B C): the flute leads, the koto only keeps walking.
const blow = level => (m, at, beats) => mix(flute(m, beats * beat * .94, level * (1 + human(.04))), at + human(.012), .25, .13, .8)
play(16, 8, `E5 2 F5 .5 E5 .5 C5 1 | B4 3 - 1 | A4 1 B4 .5 C5 .5 E5 2 | F5 .5 E5 2.5 - 1 |
  A5 2 F5 1 E5 1 | C5 1 E5 .5 C5 .5 B4 2 | A4 1 C5 1 B4 1.5 A4 .5 | A4 2 D5 1 - 1`, blow(1))
// Elsewhere it answers the koto where the koto rests.
play(8, 8, '- 7 D5 1 | - 4 | - 1 G5 1.5 E5 .5 D5 1 | - 7 A5 1 | - 4 | - 1 D5 1 E5 1 G5 1', blow(.62))
play(24, 8, '- 12 | - 1 G5 1.5 A5 .5 B5 1 | - 7 B5 1 | - 4 | - 1 D5 2 - 1', blow(.6))

// Per bar: bass note, then the chord from low to high.
const chords = {
  G: 'G2 G3 B3 D4 A4', Em: 'E2 G3 B3 D4 E4', C: 'C3 G3 C4 D4 E4', D: 'D3 A3 D4 E4 A4', Am: 'A2 A3 C4 E4 B4', Es: 'E2 A3 B3 E4 B4', F: 'F2 A3 C4 E4 A4', Ds: 'D3 A3 D4 G4 A4' }
const walk = 'G Em C G  G C Em D   G Em C G  G C Em G   Am Es Am F  F Am F Ds   G Em C G  G C Em G'.split(/\s+/)
const steps = [[1, 2, 3, 4, 3, 2, 3, 0], [1, 3, 2, 4, 0, 3, 2, 3]]   // eighth notes; 0 rests
walk.forEach((name, bar) => {
  const [low, ...chord] = chords[name].split(' ').map(midi), at = bar * 4 * beat, thin = bar < 4 || bar > 29
  for (const m of chord.slice(0, 3)) mix(pad(m, 4 * beat - .6), at, (m % 5 - 2) * .2, thin ? .011 : .016, .6)
  mix(bass(low, 2.4 * beat), at, 0, .13, .1)
  if (!thin) mix(bass(low + (low < 41 ? 12 : 0), 1.2 * beat), at + 2.5 * beat, 0, .07, .1)
  steps[bar % 2].forEach((step, i) => {
    if (!step || (thin && i % 2)) return
    mix(koto(chord[step - 1], (i % 4 ? .42 : .55) * (1 + human(.1)), .8), at + i / 2 * beat + human(.008), .35, bar >= 16 && bar < 24 ? .24 : .16, .5)
  })
})

// A small wooden room. Going round the loop twice lets the last bar's echo fall on the first.
function room(input, combs, alls) {
  let out = new Float64Array(size)
  for (const secs of combs) {
    const line = new Float64Array(Math.round(secs * rate)), keep = 10 ** (-3 * secs / 1.7)
    let soft = 0, p = 0
    for (let i = 0; i < size * 2; i++) {
      const x = line[p]
      soft += (x - soft) * .3
      line[p] = input[i % size] + soft * keep
      if (i >= size) out[i - size] += x * .12
      p = (p + 1) % line.length
    }
  }
  for (const secs of alls) {
    const line = new Float64Array(Math.round(secs * rate)), next = new Float64Array(size)
    let p = 0
    for (let i = 0; i < size * 2; i++) {
      const x = out[i % size], y = line[p] - .6 * x
      line[p] = x + .6 * y; next[i % size] = y
      p = (p + 1) % line.length
    }
    out = next
  }
  return out
}
const echo = [room(wet[0], [.0297, .0371, .0411, .0437], [.0113, .0037]), room(wet[1], [.0307, .0353, .0419, .0453], [.0109, .0041])]

// Tape wobble: read the loop slightly early and late. Whole turns per loop, so it meets itself.
const tape = (x, i) => {
  const t = i / size * TAU, at = i + size + rate * (.0007 * Math.sin(t * 53) + .00035 * Math.sin(t * 131 + 1) + .00001 * Math.sin(t * 590))
  const j = Math.floor(at), u = at - j, [a, b, c, d] = [-1, 0, 1, 2].map(k => x[(j + k) % size])
  return b + .5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a)))
}
let left = dry[0].map((x, i) => x + echo[0][i]), right = dry[1].map((x, i) => x + echo[1][i])
;[left, right] = [left, right].map(x => {
  const mean = x.reduce((a, b) => a + b) / size, moved = x.map(v => v - mean)
  return moved.map((_, i) => tape(moved, i))
})

// One extra second of the loop at each end: MP3 adds silence there, and the player loops inside it.
let peak = 0
for (let i = 0; i < size; i++) peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]))
const gain = 10 ** (-7 / 20) / peak, total = size + 2 * rate, wav = Buffer.alloc(44 + total * 4)
wav.write('RIFF', 0); wav.writeUInt32LE(36 + total * 4, 4); wav.write('WAVEfmt ', 8); wav.writeUInt32LE(16, 16)
wav.writeUInt16LE(1, 20); wav.writeUInt16LE(2, 22); wav.writeUInt32LE(rate, 24); wav.writeUInt32LE(rate * 4, 28)
wav.writeUInt16LE(4, 32); wav.writeUInt16LE(16, 34); wav.write('data', 36); wav.writeUInt32LE(total * 4, 40)
for (let i = 0; i < total; i++) {
  const o = (i - rate + size) % size
  for (const [k, x] of [left, right].entries()) wav.writeInt16LE(Math.round(x[o] * gain * 32767 + random() - random()), 44 + i * 4 + k * 2)
}
const file = join(tmpdir(), 'nomitomo-music.wav')
writeFileSync(file, wav)
mkdirSync('public/audio', { recursive: true })
execFileSync(process.env.FFMPEG || 'ffmpeg', ['-v', 'error', '-y', '-i', file, '-codec:a', 'libmp3lame', '-b:a', '96k', 'public/audio/music.mp3'])
rmSync(file)
