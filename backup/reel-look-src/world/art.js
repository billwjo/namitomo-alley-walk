import { CanvasTexture } from 'three'

/**
 * Placeholder artwork, drawn in code. To use a real illustration, load it with
 * TextureLoader and pass it as `map` wherever one of these is used today.
 */
export const BRUSH = '"Yuji Boku", "Hiragino Mincho ProN", serif', PRINT = '"Shippori Mincho", "Hiragino Mincho ProN", serif'

export async function loadFonts() {
  const text = '飲み友のみともたばこ営業準備中お食事処小料理旬味丼屋堂焼き鳥枝豆冷奴おでん餃子唐揚げ生ビール日本酒だし巻玉魚漬物ラーメン居場祭夜月酒肴横丁提灯珈琲おもちゃ'
  await Promise.race([Promise.all([document.fonts.load(`40px "Yuji Boku"`, text), document.fonts.load(`40px "Shippori Mincho"`, text)]).catch(() => {}), new Promise(r => setTimeout(r, 4000))])
}

export function draw(w, h, fn) {
  const c = document.createElement('canvas'); c.width = w; c.height = h
  fn(c.getContext('2d'), w, h)
  const t = new CanvasTexture(c); t.anisotropy = 8
  return t
}

export function lettering(x, text, cx, cy, size, vertical, color, font = BRUSH, gap = 1.08) {
  x.fillStyle = color; x.font = `${size}px ${font}`; x.textAlign = 'center'; x.textBaseline = 'middle'
  const chars = [...text]
  chars.forEach((c, i) => {
    const o = (i - (chars.length - 1) / 2) * size * gap
    if (vertical && c === 'ー') { x.save(); x.translate(cx, cy + o); x.rotate(Math.PI / 2); x.fillText(c, 0, 0); x.restore() }
    else x.fillText(c, vertical ? cx : cx + o, vertical ? cy + o : cy)
  })
}

export function sign(text, { w = 1, h = 1, bg = '#f6e7c4', fg = '#2a1c22', vertical = h > w, font = BRUSH, border = '' } = {}) {
  const k = 512 / Math.max(w, h)
  return draw(Math.round(w * k), Math.round(h * k), (x, W, H) => {
    x.fillStyle = bg; x.fillRect(0, 0, W, H)
    if (border) { x.strokeStyle = border; x.lineWidth = 14; x.strokeRect(12, 12, W - 24, H - 24) }
    const n = [...text].length
    const size = vertical ? Math.min(W * 0.72, H * 0.88 / (n * 1.08)) : Math.min(H * 0.7, W * 0.9 / (n * 1.08))
    lettering(x, text, W / 2, H / 2, size, vertical, fg, font)
  })
}

export const lantern = (text, base = '#ff6a2c') => draw(512, 256, (x, W, H) => {
  const g = x.createLinearGradient(0, 0, 0, H)
  g.addColorStop(0, '#d8411d'); g.addColorStop(0.5, base); g.addColorStop(1, '#d8411d')
  x.fillStyle = g; x.fillRect(0, 0, W, H)
  for (const cx of [W / 4, W * 3 / 4]) lettering(x, text, cx, H / 2, Math.min(100, 200 / [...text].length), true, '#2a0d14')
  x.fillStyle = 'rgba(80,10,10,.35)'
  for (let y = 10; y < H; y += 21) x.fillRect(0, y, W, 4)
})

const DISHES = ['焼き鳥', '枝豆', '冷奴', 'おでん', '餃子', '唐揚げ', '生ビール', '日本酒', 'だし巻き玉子', '焼き魚', '漬物', 'ラーメン']
export const menu = (count = 12, seed = 0) => draw(1024, 300, (x, W, H) => {
  const w = W / count
  for (let i = 0; i < count; i++) {
    const t = DISHES[(i + seed) % DISHES.length], y = 6 + (i * 7 % 5) * 4
    x.fillStyle = ['#f6e9cb', '#f1dfba', '#fbf1dc'][i % 3]; x.fillRect(i * w + 5, y, w - 10, H - 30)
    lettering(x, t, i * w + w / 2, y + (H - 30) / 2, Math.min(w * 0.62, (H - 50) / ([...t].length * 1.08)), true, i % 4 === 1 ? '#b3261e' : '#241a26')
  }
})

const TOYS = ['#e2442f', '#f7c331', '#2b8fc4', '#f4ead2', '#36a07f', '#ef7fa0', '#f28a2e', '#5a4aa0']
export const toyWall = () => draw(2048, 1024, (x, W, H) => {
  let seed = 5; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  x.fillStyle = '#c99a56'; x.fillRect(0, 0, W, H)
  for (let i = 0; i < 200; i++) { x.fillStyle = `rgba(70,35,15,${0.05 + r() * 0.12})`; x.fillRect(0, i * 5.2, W, 2) }
  const cw = 86, rh = 128
  for (let row = 0; row < 8; row++) for (let i = 0; i < 24; i++) {
    const X = i * cw + 4, Y = row * rh + 4, w = cw - 8, h = rh - 12, a = TOYS[Math.floor(r() * 8)], b = TOYS[Math.floor(r() * 8)]
    x.fillStyle = a; x.fillRect(X, Y, w, h)
    x.fillStyle = '#fbf1dc'; x.fillRect(X + 5, Y + 24, w - 10, h - 32)
    x.fillStyle = b === a ? '#241a26' : b
    const cx = X + w / 2, cy = Y + 24 + (h - 32) / 2, k = Math.floor(r() * 6)
    x.beginPath()
    if (k === 0) { x.arc(cx, cy, 22, 0, 7) }                                               // ball
    else if (k === 1) { x.moveTo(cx, cy - 32); x.lineTo(cx + 24, cy); x.lineTo(cx, cy + 32); x.lineTo(cx - 24, cy) }  // kite
    else if (k === 2) { x.ellipse(cx - 4, cy, 22, 13, 0, 0, 7); x.moveTo(cx + 12, cy); x.lineTo(cx + 30, cy - 14); x.lineTo(cx + 30, cy + 14) } // fish
    else if (k === 3) { for (let n = 0; n < 10; n++) { const A = n * Math.PI / 5 - Math.PI / 2, R = n % 2 ? 12 : 28; x.lineTo(cx + Math.cos(A) * R, cy + Math.sin(A) * R) } } // star
    else if (k === 4) { x.rect(cx - 24, cy - 4, 48, 16); x.rect(cx - 12, cy - 18, 24, 14) }  // car
    else { x.moveTo(cx - 24, cy - 14); x.lineTo(cx + 24, cy - 14); x.lineTo(cx, cy + 32) }   // spinning top
    x.fill()
    if (k === 4) { x.fillStyle = '#241a26'; x.beginPath(); x.arc(cx - 14, cy + 14, 7, 0, 7); x.arc(cx + 14, cy + 14, 7, 0, 7); x.fill() }
    x.strokeStyle = 'rgba(35,20,40,.55)'; x.lineWidth = 2.5; x.strokeRect(X, Y, w, h)
    x.fillStyle = '#241a26'; x.beginPath(); x.arc(cx, Y + 9, 4, 0, 7); x.fill()
    x.fillStyle = 'rgba(255,255,255,.28)'; x.beginPath(); x.moveTo(X + 6, Y + h - 10); x.lineTo(X + 6, Y + 50); x.lineTo(X + 34, Y + 26); x.fill()
  }
})

const dot = (x, c, ...a) => { x.fillStyle = c; x.beginPath(); x.ellipse(...a, 0, 0, 7); x.fill() }
const path = (x, c, w, pts) => { x.strokeStyle = c; x.lineWidth = w; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); x.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 4) x.quadraticCurveTo(...pts.slice(i, i + 4)); x.stroke() }
const both = (x, fn) => { fn(); x.save(); x.translate(256, 0); x.scale(-1, 1); fn(); x.restore() }

/** Traditional faces plus one invented robot: nothing here is a licensed character. */
export const MASKS = [
  { name: 'Fox', base: '#fbf3e2', ears: ['#fbf3e2', 'fox'], face: x => { both(x, () => { path(x, '#211522', 9, [60, 118, 84, 100, 108, 126]); path(x, '#d8301f', 8, [48, 98, 78, 74, 104, 96]); path(x, '#d8301f', 6, [36, 170, 60, 172, 78, 184]); path(x, '#d8301f', 6, [42, 192, 62, 192, 78, 198]) }); dot(x, '#d8301f', 128, 52, 9, 20); dot(x, '#211522', 128, 186, 11, 7); path(x, '#211522', 5, [104, 212, 128, 226, 152, 212]) } },
  { name: 'Oni', base: '#d8301f', ears: ['#f7d98a', 'horn'], face: x => { both(x, () => { path(x, '#211522', 20, [44, 76, 78, 74, 112, 104]); dot(x, '#f7d98a', 80, 118, 20, 15); dot(x, '#211522', 84, 120, 8, 8) }); dot(x, '#a81d1a', 128, 156, 26, 18); x.fillStyle = '#211522'; x.fillRect(74, 186, 108, 32); x.fillStyle = '#fbf3e2'; for (const a of [78, 154]) { x.beginPath(); x.moveTo(a, 218); x.lineTo(a + 11, 176); x.lineTo(a + 24, 218); x.fill() } } },
  { name: 'Cat', base: '#f6b93d', ears: ['#f6b93d', 'fox'], face: x => { both(x, () => { dot(x, '#fbf3e2', 80, 116, 25, 25); dot(x, '#211522', 84, 116, 9, 21); path(x, '#211522', 5, [20, 160, 44, 160, 68, 168]); path(x, '#211522', 5, [22, 190, 46, 184, 68, 184]) }); dot(x, '#d8301f', 128, 160, 12, 8); path(x, '#211522', 6, [96, 186, 116, 200, 128, 178, 140, 200, 160, 186]); for (const a of [100, 128, 156]) path(x, '#a85a1c', 10, [a, 26, a, 40, a, 58]) } },
  { name: 'Daruma', base: '#c9261c', face: x => { dot(x, '#f8dcb4', 128, 136, 88, 74); both(x, () => { path(x, '#211522', 20, [58, 98, 84, 70, 114, 98]); dot(x, '#fffaf0', 88, 130, 22, 20); path(x, '#211522', 11, [66, 176, 90, 188, 112, 170]) }); dot(x, '#211522', 88, 130, 9, 9); path(x, '#211522', 7, [108, 194, 128, 202, 148, 194]); path(x, '#f6c343', 9, [88, 34, 128, 14, 168, 34]) } },
  { name: 'Robot', base: '#7fa3a8', ears: ['#e2442f', 'bolt'], face: x => { x.fillStyle = '#1c2c3a'; x.fillRect(36, 88, 184, 56); both(x, () => dot(x, '#6fffa0', 88, 116, 21, 15)); x.fillStyle = '#e2442f'; x.fillRect(116, 24, 24, 48); x.fillStyle = '#1c2c3a'; for (let i = 0; i < 5; i++) x.fillRect(78 + i * 22, 180, 12, 34); path(x, '#4f7076', 5, [34, 164, 128, 158, 222, 164]) } },
  { name: 'Moon', base: '#f3ead0', face: x => { dot(x, '#4b4a78', 176, 128, 104, 134); both(x, () => 0); path(x, '#211522', 8, [42, 122, 62, 138, 84, 122]); path(x, '#f3ead0', 8, [140, 122, 162, 138, 184, 122]); path(x, '#211522', 7, [58, 186, 84, 208, 110, 192]); for (const [a, b] of [[190, 62], [214, 170], [160, 206]]) dot(x, '#f6c343', a, b, 7, 7) } },
]
