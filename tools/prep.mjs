// Turns the raw stills (kept out of git) into web-sized pictures in public/. Run: npm run prep
import sharp from 'sharp'
import { mkdirSync } from 'node:fs'
const src = 'NomiTomo Interactive Website/Stills/Agent_Image_-_Still_', still = {
  sake: '1b_-_Sake_Bar_front-on', host: '2_-_Host_Stand', kissaten: '4e_-_Kissaten_front-on_two_tables',
  yatai: '3b_-_Yatai_front-on', donburi: '5d_-_Donburi_two_tables', pachinko: '6b_-_Pachinko_front-on' }
mkdirSync('public/rooms', { recursive: true }); mkdirSync('public/print', { recursive: true })
const open = id => sharp(src + still[id] + '.png').removeAlpha()
await Promise.all(Object.keys(still).flatMap(id => [
  open(id).resize(2400).webp({ quality: 78 }).toFile(`public/rooms/${id}.webp`),
  open(id).resize(1400).webp({ quality: 74 }).toFile(`public/rooms/${id}-s.webp`)]))
// The open menu: a photocopy of the bar, printed red, with two black and white snapshots.
const copy = async (img, w, h, lo, paint, out) => {
  const { data, info } = await img.resize(w, h).greyscale().normalise().sharpen({ sigma: 2, m1: 2, m2: 6 }).raw().toBuffer({ resolveWithObject: true })
  const o = Buffer.alloc(w * h * 3)
  for (let i = 0; i < w * h; i++) {
    const v = data[i * info.channels] / 255 + (Math.random() - .5) * .22, t = Math.max(0, Math.min(1, (v - lo) / .3))
    paint(t).forEach((c, k) => { o[i * 3 + k] = c })
  }
  await sharp(o, { raw: { width: w, height: h, channels: 3 } }).webp({ quality: 60 }).toFile(out)
}
const ink = t => [14 + 170 * t, 3 + 26 * t, 2 + 16 * t], grey = t => [18 + 222 * t, 17 + 220 * t, 16 + 214 * t]
await copy(open('sake'), 1600, 900, .2, ink, 'public/print/bar.webp')
await copy(open('yatai').extract({ left: 850, top: 90, width: 1000, height: 660 }), 560, 370, .36, grey, 'public/print/cart.webp')
await copy(open('kissaten').extract({ left: 1330, top: 130, width: 900, height: 600 }), 480, 320, .42, grey, 'public/print/sign.webp')
