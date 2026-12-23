import { GLSL3, Group, MathUtils, Mesh, PlaneGeometry, ShaderMaterial } from 'three'
import { EDGE, fill, grey, inside, line, sheet, soft, trace } from './drawn.js'

/**
 * A ginger cat, drawn from four sides, that keeps a few metres ahead of you and sits wherever you stop.
 * Each view is a stack of cut-outs with a form map, lit live like the cook. Drawing space: ground at y = 494.
 */
const PX = 600, G = 494, ID = 0.77
const INK = '#2a1a22', FUR = '#ee9a48', DEEP = '#cf7330', STRIPE = '#b4582a', CREAM = '#fdebcb', PINK = '#ea8d7c'
const { layer, hinge } = sheet(PX, G, 250)
const mirror = pts => pts.map(([a, b, c]) => c ? [500 - a, b, c] : [500 - a, b])
const both = (pts, fn) => { fn(pts); fn(mirror(pts)) }
const ring = (x, pts, w = 5) => { trace(x, pts); x.strokeStyle = INK; x.lineWidth = w; x.stroke() }
const oval = (x, c, ...a) => { x.fillStyle = c; x.beginPath(); x.ellipse(...a, 0, 0, 7); x.fill() }
/** Form map: a base tone, then softened light and dark patches, then a crisp edge light. */
const form = (base, lights, darks, edges = [], blur = 9) => x => {
  x.fillStyle = grey(base); x.fillRect(-200, -200, 1100, 1100)
  soft(x, blur, () => { for (const p of darks) fill(x, grey(0.16), p); for (const p of lights) fill(x, grey(0.98), p) })
  soft(x, 2, () => { for (const p of edges) line(x, EDGE, 7, p) })
}
/** A tail: a tapering stroke with an ink edge, rings and a dark tip. */
const tail = (pts, w = 34) => x => {
  line(x, INK, w + 9, pts); line(x, FUR, w, pts)
  const n = pts.length
  for (let i = 1; i < n - 1; i++) { const [a, b] = pts[i], dx = pts[i + 1][0] - pts[i - 1][0], dy = pts[i + 1][1] - pts[i - 1][1], l = Math.hypot(dx, dy), u = -dy / l * w * 0.42, v = dx / l * w * 0.42; line(x, STRIPE, 9, [[a - u, b - v], [a + dx / l * 5, b + dy / l * 5], [a + u, b + v]]) }
  line(x, STRIPE, w - 4, [pts[n - 1], [pts[n - 1][0] + 1, pts[n - 1][1] + 1]])
}

const SKULL = [[166, 150], [156, 186], [162, 208], [150, 222, 1], [172, 230], [204, 252], [250, 262], [296, 252], [328, 230], [350, 222, 1], [338, 208], [344, 186], [334, 150], [312, 120], [280, 106], [250, 102], [220, 106], [188, 120]]
const EAR = [[168, 162], [158, 104], [166, 44, 1], [206, 74], [234, 114], [204, 140]]

/** Face-on head, shared by the sitting and approaching views. */
function face(parent, z) {
  const ears = [-1, 1].map(e => {
    const f = e < 0 ? p => p : mirror, m = layer([140, 30, 360, 170], ID, x => {
      fill(x, FUR, f(EAR)); fill(x, PINK, f([[178, 140], [172, 100], [174, 70, 1], [200, 92], [214, 118]])); line(x, CREAM, 5, f([[192, 138], [188, 116], [192, 100]])); line(x, CREAM, 4, f([[204, 132], [202, 116], [206, 108]])); ring(x, f(EAR))
    }, form(0.62, [], [f([[180, 140], [176, 90], [206, 110], [210, 140]])], [f([[158, 104], [166, 46], [206, 74]])]))
    return m
  })
  const head = layer([120, 90, 380, 280], ID, x => {
    // Whiskers first, so the cheeks sit over their roots.
    for (const w of [[[182, 206], [150, 202], [124, 194]], [[182, 214], [150, 218], [122, 222]], [[186, 222], [158, 234], [134, 246]]]) both(w, p => line(x, CREAM, 3.2, p))
    fill(x, FUR, SKULL)
    inside(x, SKULL, () => {
      both([[156, 186], [176, 192], [196, 216], [206, 250], [150, 250]], p => fill(x, '#f8c58a', p))
      for (const w of [[[250, 104], [250, 122], [250, 144]], [[226, 106], [230, 124], [238, 142]], [[202, 114], [210, 128], [222, 142]]]) both(w, p => line(x, STRIPE, 9, p))
      for (const w of [[[158, 178], [174, 180], [186, 188]], [[160, 200], [174, 200], [184, 204]]]) both(w, p => line(x, STRIPE, 6, p))
      fill(x, CREAM, [[202, 214], [214, 194], [238, 182], [250, 160], [262, 182], [286, 194], [298, 214], [288, 240], [250, 254], [212, 240]])
    })
    ring(x, SKULL)
    both([[208, 172]], ([[a, b]]) => {
      oval(x, INK, a, b, 21, 22); oval(x, '#d9d56a', a, b + 1, 17, 18.5); x.save(); x.beginPath(); x.ellipse(a, b + 1, 17, 18.5, 0, 0, 7); x.clip(); oval(x, '#a8a63e', a, b - 14, 20, 12); x.restore()
      oval(x, INK, a, b + 1, 9.5, 16); oval(x, '#fffaf0', a + 5, b - 7, 5, 6); oval(x, '#fffaf0', a - 5, b + 8, 2.5, 3)
    })
    both([[182, 172], [192, 154], [212, 148], [228, 164]], p => line(x, INK, 6, p))
    fill(x, PINK, [[238, 198], [250, 195], [262, 198], [256, 208], [250, 212], [244, 208]]); line(x, INK, 3, [[238, 198], [250, 195], [262, 198]])
    line(x, INK, 3.5, [[250, 212], [249, 222], [238, 230], [226, 226]]); line(x, INK, 3.5, [[250, 212], [251, 222], [262, 230], [274, 226]])
    for (const [a, b] of [[222, 212], [230, 220], [218, 221]]) both([[a, b]], ([[c, d]]) => oval(x, '#c79a74', c, d, 1.9, 1.9))
  }, form(0.63, [[[286, 110], [344, 150], [340, 216], [310, 210], [300, 150]], [[216, 200], [250, 186], [284, 200], [270, 224], [230, 224]]], [[[150, 200], [176, 226], [250, 252], [324, 228], [300, 270], [200, 270], [150, 240]], [[150, 130], [172, 130], [172, 200], [150, 200]]], [[[280, 106], [314, 122], [336, 152], [344, 188]]], 7))
  const lids = layer([170, 140, 330, 200], ID, x => both([[208, 172]], ([[a, b]]) => { oval(x, DEEP, a, b, 22, 23); line(x, INK, 5.5, [[a - 20, b + 2], [a, b + 12], [a + 20, b + 2]]) }), form(0.55, [], []))
  const g = hinge(parent, 250, 246, z, ...ears, head, lids)
  head.position.z = 0.004; lids.position.z = 0.008
  return { g, ears, lids }
}

function sitting(root) {
  const g = new Group(); root.add(g)
  const T = [[318, 466], [372, 474], [424, 456], [442, 414], [424, 376], [396, 372]]
  const tl = hinge(g, 318, 466, -0.008, layer([290, 330, 480, 494], ID, tail(T), form(0.64, [[[400, 360], [460, 370], [470, 430], [430, 440]]], [[[320, 470], [440, 480], [440, 500], [320, 500]]], [[[380, 366], [430, 366], [458, 412], [440, 462]]])))
  const BODY = [[204, 240], [184, 296], [160, 352], [142, 414], [146, 462], [176, 488], [250, 492], [324, 488], [354, 462], [358, 414], [340, 352], [316, 296], [296, 240]]
  const body = hinge(g, 250, G, 0, layer([120, 220, 380, 494], ID, x => {
    fill(x, FUR, BODY)
    inside(x, BODY, () => {
      for (const w of [[[168, 330], [186, 334], [202, 346]], [[154, 366], [176, 368], [194, 380]], [[144, 402], [160, 402], [172, 410]]]) both(w, p => line(x, STRIPE, 10, p))
      // Front legs, then the bib over them.
      both([[216, 322], [206, 392], [208, 452], [198, 476], [204, 494], [246, 494], [250, 420], [250, 330]], p => { fill(x, '#f3a95c', p); trace(x, p, false); x.strokeStyle = INK; x.lineWidth = 3.5; x.stroke() })
      both([[202, 466], [226, 460], [248, 466], [248, 494], [198, 494]], p => fill(x, CREAM, p)); line(x, INK, 4, [[250, 372], [249, 430], [250, 494]])
      for (const a of [216, 230]) both([[a, 480], [a + 1, 486], [a, 493]], p => line(x, INK, 3, p))
      for (const y of [404, 428]) both([[208, y], [220, y + 4], [232, y + 2]], p => line(x, STRIPE, 7, p))
      fill(x, CREAM, [[204, 250], [202, 288], [216, 300, 1], [214, 322], [230, 328, 1], [234, 350], [250, 366, 1], [266, 350], [270, 328, 1], [286, 322], [284, 300, 1], [298, 288], [296, 250]])
      both([[164, 404], [190, 394], [206, 420], [200, 470], [186, 490]], p => line(x, INK, 4, p)); both([[150, 474], [172, 468], [196, 480], [190, 496], [150, 496]], p => fill(x, CREAM, p))
    })
    ring(x, BODY)
  }, form(0.64, [[[290, 250], [330, 330], [362, 420], [350, 470], [322, 440], [314, 350], [284, 290]], [[214, 340], [234, 350], [232, 450], [216, 450]], [[262, 340], [286, 340], [286, 450], [268, 450]]], [[[190, 240], [310, 240], [300, 274], [250, 292], [200, 274]], [[140, 400], [170, 420], [176, 500], [130, 500]], [[240, 380], [260, 380], [258, 500], [242, 500]]], [[[300, 250], [322, 300], [346, 354], [364, 414], [358, 466]]])))
  return { g, tl, body, head: face(g, 0.012) }
}

function legPair(g, xs, top, z, shape, base = 0.64) {
  return xs.map(cx => {
    const f = cx < 250 ? p => p : mirror
    return hinge(g, cx, top, z, layer([cx - 50, top - 30, cx + 50, 494], ID, x => { fill(x, FUR, f(shape)); inside(x, f(shape), () => { fill(x, CREAM, f([[160, 470], [250, 464], [250, 500], [160, 500]])); for (const y of [410, 436]) line(x, STRIPE, 8, f([[180, y], [204, y + 5], [228, y]])) }); ring(x, f(shape)) }, form(base, [[[cx + 6, top], [cx + 40, top], [cx + 40, 480], [cx + 10, 480]]], [[[cx - 50, top], [cx - 12, top], [cx - 12, 494], [cx - 50, 494]]])))
  })
}

function leaving(root) {
  const g = new Group(); root.add(g)
  const HEAD = [[190, 170], [188, 210], [212, 246], [250, 254], [288, 246], [312, 210], [310, 170], [286, 140], [250, 132], [214, 140]], ear = [[190, 176], [184, 126], [194, 88, 1], [222, 112], [240, 142]]
  const head = hinge(g, 250, 240, -0.006, layer([170, 76, 330, 262], ID, x => {
    both(ear, p => { fill(x, DEEP, p); ring(x, p) }); fill(x, FUR, HEAD); inside(x, HEAD, () => { for (const a of [226, 250, 274]) line(x, STRIPE, 9, [[a, 134], [a, 160], [250 + (a - 250) * 0.7, 190]]) }); ring(x, HEAD)
  }, form(0.6, [[[276, 130], [316, 170], [310, 220], [288, 180]]], [[[190, 220], [250, 240], [310, 220], [300, 262], [200, 262]]], [[[286, 140], [310, 168], [313, 210]], [[278, 112], [306, 88], [316, 126]]])))
  const far = legPair(g, [226, 274], 380, -0.01, [[208, 360], [208, 430], [204, 474], [208, 486], [240, 486], [244, 430], [246, 360]], 0.2); far.forEach(l => l.scale.setScalar(0.94))
  const legs = legPair(g, [204, 296], 360, 0.006, [[166, 340], [168, 400], [180, 440], [174, 476], [180, 494], [224, 494], [230, 470], [226, 430], [238, 384], [236, 340]])
  const R = [[200, 206], [176, 260], [162, 324], [172, 380], [206, 410], [250, 414], [294, 410], [328, 380], [338, 324], [324, 260], [300, 206], [250, 192]]
  const body = hinge(g, 250, 400, 0.01, layer([146, 180, 354, 424], ID, x => {
    fill(x, FUR, R); inside(x, R, () => { line(x, STRIPE, 15, [[250, 196], [250, 240], [250, 286]]); for (const y of [232, 268, 304, 340]) both([[172, y + 22], [192, y + 6], [222, y]], p => line(x, STRIPE, 10, p)); fill(x, '#f8c58a', [[222, 330], [250, 318], [278, 330], [282, 380], [250, 420], [218, 380]]) }); ring(x, R)
  }, form(0.64, [[[290, 200], [330, 260], [346, 330], [320, 390], [304, 320], [290, 250]]], [[[160, 300], [186, 330], [200, 400], [250, 410], [250, 430], [150, 430]]], [[[300, 208], [328, 262], [342, 324], [332, 380]]])))
  const T = [[250, 312], [264, 254], [246, 190], [250, 126], [282, 84]]
  const tl = hinge(g, 250, 312, 0.018, layer([200, 50, 330, 336], ID, tail(T, 32), form(0.62, [[[262, 60], [320, 60], [310, 110], [276, 140], [276, 320], [256, 320]]], [], [[[266, 312], [280, 254], [262, 190], [266, 132], [294, 96]]])))
  return { g, head, legs, far, body, tl }
}

function coming(root) {
  const g = new Group(); root.add(g)
  const tl = hinge(g, 262, 330, -0.014, layer([230, 60, 400, 350], ID, tail([[262, 330], [330, 270], [340, 190], [322, 130], [350, 84]], 30), form(0.45, [[[340, 60], [390, 60], [380, 200], [350, 260]]], [])))
  const far = legPair(g, [226, 274], 380, -0.01, [[208, 360], [208, 430], [204, 474], [208, 486], [240, 486], [244, 430], [246, 360]], 0.2); far.forEach(l => l.scale.setScalar(0.94))
  const legs = legPair(g, [210, 290], 360, 0.004, [[180, 336], [184, 400], [186, 450], [178, 478], [184, 494], [232, 494], [236, 474], [230, 440], [238, 384], [240, 336]])
  const C = [[196, 250], [172, 310], [172, 366], [200, 400], [250, 408], [300, 400], [328, 366], [328, 310], [304, 250]]
  const body = hinge(g, 250, 400, 0.008, layer([154, 234, 346, 418], ID, x => {
    fill(x, FUR, C); inside(x, C, () => { for (const y of [306, 340]) both([[172, y], [188, y + 4], [204, y + 14]], p => line(x, STRIPE, 10, p)); fill(x, CREAM, [[206, 250], [204, 300], [218, 312, 1], [218, 340], [236, 346, 1], [250, 384, 1], [264, 346, 1], [282, 340], [282, 312, 1], [296, 300], [294, 250]]) }); ring(x, C)
  }, form(0.64, [[[300, 256], [336, 320], [326, 390], [300, 330]]], [[[190, 240], [310, 240], [300, 280], [250, 300], [200, 280]], [[160, 340], [190, 380], [250, 400], [250, 420], [160, 420]]], [[[306, 254], [330, 312], [330, 366]]])))
  return { g, tl, legs, far, body, head: face(g, 0.02) }
}

function passing(root) {   // drawn facing left
  const g = new Group(); root.add(g)
  const at = 90                     // shift so the body, not the drawing, is centred
  const move = pts => pts.map(p => p[2] ? [p[0] - at + 32, p[1], 1] : [p[0] - at + 32, p[1]])
  const leg = (cx, shape, z, dark) => {
    const s = move(shape.map(([a, b, c]) => c ? [a + cx, b + 350, 1] : [a + cx, b + 350])), px = cx - at + 32
    return hinge(g, px, 350, z, layer([px - 56, 310, px + 56, 498], ID, x => { fill(x, dark ? DEEP : FUR, s); inside(x, s, () => { x.fillStyle = CREAM; x.fillRect(px - 60, 470, 130, 40); for (const y of [400, 426]) line(x, STRIPE, 8, [[px - 30, y], [px, y + 6], [px + 34, y]]) }); ring(x, s) }, form(dark ? 0.18 : 0.64, dark ? [] : [[[px - 10, 310], [px + 40, 310], [px + 20, 480], [px - 4, 480]]], [])))
  }
  const F = [[-28, -24], [-20, 50], [-16, 112], [-34, 128], [-32, 144], [14, 144], [18, 110], [22, 50], [32, -24]], H = [[-46, -34], [-36, 30], [-4, 74], [-6, 114], [-24, 130], [-22, 144], [24, 144], [28, 90], [42, 40], [48, -34]]
  const far = [leg(238, F, -0.012, true), leg(392, H, -0.012, true)], legs = [leg(196, F, 0.008), leg(426, H, 0.008)]
  const T = move([[452, 280], [506, 250], [520, 184], [500, 124], [522, 78]]), tl = hinge(g, ...move([[452, 280]])[0], -0.004, layer([370, 40, 500, 310], ID, tail(T, 32), form(0.6, [move([[520, 60], [560, 80], [545, 200], [520, 260], [512, 160]])], [])))
  const B = move([[156, 246], [204, 232], [300, 246], [392, 232], [446, 254], [472, 304], [458, 356], [404, 376], [320, 386], [236, 382], [172, 368], [138, 320]])
  const body = layer([60, 214, 430, 402], ID, x => {
    fill(x, FUR, B); inside(x, B, () => { fill(x, CREAM, move([[150, 372], [236, 356], [330, 362], [420, 350], [440, 400], [150, 400]])); for (const a of [226, 266, 306, 346, 386, 424]) line(x, STRIPE, 11, move([[a, 230], [a + 7, 268], [a - 2, 308]])) }); ring(x, B)
  }, form(0.64, [move([[150, 230], [470, 220], [470, 282], [300, 280], [180, 276]])], [move([[130, 350], [240, 362], [330, 366], [470, 340], [470, 410], [130, 410]])], [move([[170, 240], [204, 232], [300, 246], [392, 232], [446, 254]])])); g.add(body)
  const S = move([[48, 226, 1], [66, 206], [72, 174], [98, 148], [134, 138], [170, 154], [190, 200], [184, 246], [150, 272], [106, 272], [72, 258], [50, 242]]), E = move([[108, 154], [110, 88, 1], [146, 116], [166, 160]])
  const head = hinge(g, ...move([[160, 250]])[0], 0.014, layer([-30, 70, 150, 290], ID, x => {
    fill(x, FUR, E); fill(x, PINK, move([[118, 146], [118, 112], [140, 130], [150, 154]])); ring(x, E); fill(x, FUR, S)
    inside(x, S, () => { fill(x, CREAM, move([[40, 220], [74, 212], [100, 228], [120, 262], [90, 290], [40, 270]])); for (const p of [[[112, 142], [122, 156], [126, 174]], [[136, 138], [144, 156], [146, 174]], [[186, 204], [160, 208], [142, 220]], [[184, 232], [162, 232], [146, 242]]]) line(x, STRIPE, 9, move(p)) })
    ring(x, S); fill(x, PINK, move([[46, 226], [56, 216], [66, 220], [58, 232]])); line(x, INK, 3.5, move([[56, 236], [70, 246], [86, 242]]))
    const [ex, ey] = move([[96, 194]])[0]; oval(x, INK, ex, ey, 14, 19); oval(x, '#d9d56a', ex, ey + 1, 10.5, 15.5); oval(x, INK, ex - 2, ey + 1, 6, 13); oval(x, '#fffaf0', ex + 2, ey - 6, 3.6, 4.6); line(x, INK, 5.5, [[ex - 14, ey - 8], [ex, ey - 20], [ex + 16, ey - 8]])
    for (const p of [[[84, 236], [108, 238], [134, 232]], [[84, 244], [108, 252], [132, 254]]]) line(x, '#fff6e2', 3, move(p))
  }, form(0.62, [move([[96, 130], [150, 130], [186, 170], [170, 200], [120, 170]])], [move([[60, 256], [120, 262], [184, 230], [184, 290], [60, 290]])], [move([[98, 148], [134, 138], [170, 154], [190, 200]])], 7)))
  return { g, head, legs, far, body, tl }
}

export class Cat {
  constructor(scene, journey) {
    this.journey = journey
    const g = this.group = new Group(); g.rotation.order = 'YXZ'; scene.add(g)
    this.views = { sit: sitting(g), back: leaving(g), front: coming(g), side: passing(g) }
    this.shadow = new Mesh(new PlaneGeometry(0.72, 0.4).rotateX(-Math.PI / 2), new ShaderMaterial({
      glslVersion: GLSL3, transparent: true, depthWrite: false,
      vertexShader: 'out vec2 q; void main(){ q = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'precision highp float; in vec2 q; layout(location=0) out vec4 o; layout(location=1) out vec4 i; void main(){ o = vec4(.05, .05, .13, .62 * (1. - smoothstep(.55, .95, length(q)))); i = vec4(0.); }',
    }))
    scene.add(this.shadow)
    this.s = journey.s + 5; this.x = 0.9; this.sit = 1; this.steps = 0; this.heading = 0; this.blink = 2; this.flick = 3; this.view = 'sit'; this.swap = 1
  }

  update(dt, time, camera) {
    const j = this.journey, stop = j.stops.find(p => Math.abs(p.s - j.s) < 2.5)
    const want = Math.min(stop ? stop.s + (stop.cat?.[0] ?? 2) : j.s + 4.5, j.max + 3), before = this.s
    this.s = MathUtils.damp(this.s, want, 2.6, dt)
    this.x = MathUtils.damp(this.x, stop?.cat?.[1] ?? Math.sin(j.s * 0.12) * 0.5 + 0.7, 2, dt)
    const v = dt ? (this.s - before) / dt : 0, moving = Math.min(1, Math.abs(v) / 0.6)
    this.steps += Math.abs(v) * dt
    this.sit = MathUtils.damp(this.sit, moving < 0.3 ? 1 : 0, 7, dt)

    const p = j.point(this.s, this.group.position), t = j.tangent(this.s)
    p.x += -t.z * this.x; p.z += t.x * this.x
    const toCam = Math.atan2(camera.position.x - p.x, camera.position.z - p.z), d = Math.hypot(camera.position.x - p.x, camera.position.z - p.z)
    if (moving > 0.3) this.heading = Math.atan2(t.x * Math.sign(v), t.z * Math.sign(v))
    const turn = Math.atan2(Math.sin(this.heading - toCam), Math.cos(this.heading - toCam)), facing = Math.cos(turn)
    // Pick the drawing for this angle. The gap between limits stops it flickering between two views.
    const lean = this.view === 'side' ? 0.86 : 0.72
    const next = this.sit > 0.5 ? 'sit' : facing > lean ? 'front' : facing < -lean ? 'back' : 'side'
    if (next !== this.view) { this.view = next; this.swap = 0 }
    this.swap = Math.min(1, this.swap + dt * 5)
    for (const k in this.views) this.views[k].g.visible = k === this.view
    const pop = 1 - 0.16 * Math.sin(Math.min(1, this.swap) * Math.PI) * (1 - this.swap), flip = this.view === 'side' && Math.sin(turn) > 0 ? -1 : 1
    this.group.scale.set(flip * (2 - pop), pop, 1)
    // Always face the viewer, leaning back a little because you look down at it.
    this.group.rotation.set(-0.45 * Math.atan2(camera.position.y - 0.3, d), toCam, 0)
    this.shadow.position.set(p.x, 0.012, p.z); this.shadow.rotation.y = toCam

    const V = this.views[this.view], swing = Math.sin(this.steps * 10), wag = Math.sin(time * 1.6)
    this.blink -= dt; if (this.blink < -0.13) this.blink = 1.6 + Math.random() * 3.5
    this.flick -= dt; if (this.flick < -0.22) this.flick = 2 + Math.random() * 4
    if (V.head.lids) { V.head.lids.visible = this.blink < 0; V.head.ears.forEach((e, i) => { e.rotation.z = this.flick < 0 && i === 1 ? Math.sin(time * 45) * 0.06 : 0 }) }
    if (this.view === 'sit') {
      V.body.scale.y = 1 + Math.sin(time * 2) * 0.008; V.head.g.rotation.z = Math.sin(time * 0.6) * 0.06; V.tl.rotation.z = wag * 0.07
    } else {
      const bob = Math.abs(swing) * 0.008

      ;(V.head.g ?? V.head).rotation.z = Math.sin(this.steps * 5) * 0.03
      V.tl.rotation.z = Math.sin(time * 2.4) * 0.16
      if (this.view === 'side') { V.legs.forEach((l, i) => { l.rotation.z = (i ? -1 : 1) * swing * 0.42 }); V.far.forEach((l, i) => { l.rotation.z = (i ? 1 : -1) * swing * 0.42 }) }
      else {   // seen end-on, a step is a leg lifting
        const lift = [Math.max(0, swing), Math.max(0, -swing)], base = this.rest ??= new Map()
        for (const [set, k] of [[V.legs, 1], [V.far, -1]]) set.forEach((l, i) => { if (!base.has(l)) base.set(l, l.position.y); l.position.y = base.get(l) + lift[k > 0 ? i : 1 - i] * 0.035 })
        V.g.position.x = swing * 0.008
      }
      V.g.position.y = bob
    }
  }
}
