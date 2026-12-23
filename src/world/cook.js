import { Group } from 'three'
import { EDGE, fill, grey, inside, line, sheet, soft, trace } from './drawn.js'

/**
 * The noodle cook, drawn from contours. Coordinates are in "drawing pixels"
 * (y down, counter line at 915); PX of them make one metre.
 * Every layer has two drawings: its colours, and a form map the shader lights it with
 *   red   = how much the surface faces the lamp   green = edge light
 */
const PX = 500, BASE = 915, MID = 640

const { layer, hinge } = sheet(PX, BASE, MID)
const INK = '#1a1626', SKIN = '#e9a574', SKIN2 = '#d58a5c', CLOTH = '#4c5c94', CLOTH2 = '#363d5e', HAIR = '#28243a'

// ---- contours ----
const FACE = [[655, 196], [650, 226], [655, 246], [658, 258], [650, 280], [642, 299, 1], [648, 308], [661, 312, 1], [658, 323], [665, 330], [661, 338], [669, 347], [672, 362], [690, 373], [716, 371], [745, 356], [772, 320], [800, 270], [806, 215], [760, 160], [690, 160]]
const NECK = [[728, 345], [742, 372], [742, 410], [790, 430], [838, 372], [826, 336], [812, 300], [806, 250], [770, 280]]
const HAIRTOP = [[655, 200], [643, 186], [640, 164], [630, 146], [650, 134], [654, 108], [682, 100], [700, 76], [732, 82], [760, 78], [782, 98], [806, 112], [818, 142], [824, 180], [820, 214], [812, 250], [803, 262], [796, 232], [782, 222], [760, 224], [752, 244], [744, 268], [735, 250], [728, 222], [700, 206]]
const BAND = [[646, 172], [660, 180], [700, 186], [750, 188], [790, 186], [820, 178], [822, 206], [788, 215], [746, 217], [698, 214], [662, 207], [648, 200]]
const EAR = [[762, 232], [774, 226], [786, 236], [786, 258], [776, 278], [766, 280], [762, 262]]
const BODY = [[742, 384], [720, 404], [700, 436], [686, 486], [672, 540], [652, 590], [640, 650], [634, 720], [636, 800], [628, 915, 1], [900, 915, 1], [906, 840], [908, 760], [924, 660], [936, 560], [932, 490], [914, 424], [884, 374], [848, 338], [832, 330, 1], [812, 352], [780, 372]]
const APRON = [[676, 560], [720, 580], [800, 590], [880, 580], [926, 570], [916, 700], [904, 800], [902, 915, 1], [630, 915, 1], [636, 800], [640, 700], [650, 610]]
const SLEEVE = [[846, 398], [800, 408], [764, 446], [738, 506], [706, 560], [664, 598], [640, 612, 1], [632, 664], [640, 716, 1], [700, 722], [772, 704], [838, 662], [890, 598], [912, 520], [900, 440], [876, 404]]
const ARM = [[664, 612], [620, 604], [584, 588], [552, 574], [520, 570], [494, 582], [470, 600], [450, 622], [442, 642], [450, 652], [464, 650], [474, 662], [496, 662], [520, 656], [548, 660], [590, 682], [632, 704], [668, 712]]
const FAR = [[660, 596], [620, 590], [590, 572], [560, 560], [536, 562], [530, 580], [560, 600], [610, 622], [660, 640]]
const BASKET = [[262, 588], [262, 640], [274, 700], [296, 740], [332, 752], [364, 738], [392, 690], [414, 650], [420, 632], [360, 606], [300, 590]]
const BASKET_TOP = [[262, 588], [280, 581], [340, 592], [400, 616], [421, 636], [396, 638], [330, 616], [278, 600]]

export class Cook {
  constructor() {
    const g = this.group = new Group()
    const body = layer([600, 330, 960, 916], 0.221, x => {
      fill(x, CLOTH, BODY)
      inside(x, BODY, () => {
        fill(x, '#efe3cb', [[742, 384], [748, 416], [764, 452], [800, 410], [838, 344], [826, 332], [800, 366], [770, 380]])      // undershirt
        fill(x, CLOTH2, [[742, 380], [726, 402], [744, 470], [762, 540], [778, 540], [772, 470], [760, 420]]); fill(x, CLOTH2, [[830, 328], [846, 344], [812, 420], [772, 500], [764, 470], [796, 400]])  // collar
        line(x, INK, 3, [[742, 384], [756, 440], [774, 540]]); line(x, INK, 3, [[840, 340], [808, 410], [768, 486]])
        for (const [a, b, c] of [[720, 470, 40], [704, 520, 36]]) line(x, INK, 2, [[a, b], [a + 14, b + c * 0.5], [a + 20, b + c]])
        // Small wave crest on the back.
        x.strokeStyle = '#e8d8b4'; x.lineWidth = 5; for (const r of [30, 20, 10]) { x.beginPath(); x.arc(884, 500, r, 0, 7); x.stroke() }
      })
      fill(x, '#b04a36', APRON); inside(x, APRON, () => { x.strokeStyle = '#8e3529'; x.lineWidth = 5; for (let k = 0; k < 5; k++) line(x, '#8e3529', 4, [[676 + k * 52, 600], [668 + k * 56, 740], [664 + k * 58, 915]]); line(x, '#f0dcb0', 9, [[640, 606], [720, 628], [800, 636], [926, 620]]) })
      fill(x, '#8e3529', [[880, 588], [926, 576], [934, 604], [912, 616]]); line(x, '#8e3529', 9, [[916, 604], [934, 660], [928, 720]])
      line(x, INK, 4, [[640, 700], [676, 560], [720, 580], [800, 590], [880, 580], [930, 566]])
      trace(x, BODY); x.strokeStyle = INK; x.lineWidth = 6; x.stroke()
    }, x => {
      x.fillStyle = grey(0.2); x.fillRect(600, 330, 360, 600)
      soft(x, 16, () => { fill(x, grey(0.72), [[850, 330], [980, 420], [980, 930], [880, 930], [890, 720], [902, 560], [880, 440]]); fill(x, grey(0.8), [[690, 470], [716, 520], [690, 640], [672, 930], [620, 930], [630, 620]]) })
      soft(x, 3, () => line(x, EDGE, 13, [[836, 330], [884, 370], [916, 424], [936, 490], [940, 560], [926, 660], [910, 760], [908, 915]]))
    })
    const head = layer([620, 60, 850, 440], 0.212, x => {
      fill(x, SKIN2, NECK); line(x, INK, 4, [[742, 372], [742, 408]]); line(x, INK, 4, [[812, 290], [826, 336], [838, 372]])
      line(x, '#a8603f', 3, [[790, 300], [776, 340], [752, 392]])
      fill(x, SKIN, FACE); trace(x, FACE); x.strokeStyle = INK; x.lineWidth = 4.5; x.stroke()
      fill(x, HAIR, HAIRTOP); trace(x, HAIRTOP); x.strokeStyle = INK; x.lineWidth = 3; x.stroke()
      for (const p of [[[662, 150], [682, 124], [716, 108]], [[700, 158], [736, 124], [782, 126]], [[752, 164], [782, 160], [804, 170]], [[800, 224], [810, 232], [806, 250]]]) line(x, '#4b4668', 4, p)
      fill(x, '#f3e8d2', BAND); trace(x, BAND); x.strokeStyle = INK; x.lineWidth = 3.5; x.stroke(); line(x, '#c4553a', 7, [[650, 188], [700, 199], [750, 202], [820, 193]])
      fill(x, '#f3e8d2', [[816, 178], [838, 168], [848, 182], [830, 194]]); fill(x, '#f3e8d2', [[816, 198], [836, 206], [842, 228], [824, 216]]); line(x, INK, 3, [[816, 180], [838, 168], [848, 182], [820, 196], [842, 228], [822, 214]])
      fill(x, SKIN, EAR); trace(x, EAR); x.strokeStyle = INK; x.lineWidth = 3.5; x.stroke(); line(x, '#a8603f', 3, [[769, 238], [778, 242], [776, 258], [770, 266]])
      // Face: eyes lowered to the pot, a short beard, half a smile.
      line(x, INK, 7, [[662, 238], [676, 231], [696, 234]]); line(x, INK, 5, [[664, 262], [674, 268], [692, 262]]); for (const a of [0, 1, 2]) line(x, INK, 2.5, [[666 + a * 6, 266], [662 + a * 6, 273]]); line(x, '#b87048', 2.5, [[672, 254], [682, 251], [693, 254]])
      line(x, '#a8603f', 3, [[656, 298], [664, 296], [666, 306]]); line(x, INK, 3.5, [[661, 330], [674, 331], [684, 325]]); line(x, '#a8603f', 2.5, [[690, 312], [696, 322], [692, 332]])
      x.globalAlpha = 0.55; fill(x, '#4a3b46', [[668, 346], [684, 344], [706, 340], [736, 318], [752, 284], [764, 284], [762, 322], [742, 354], [716, 371], [690, 373], [673, 364]]); x.globalAlpha = 1
      x.globalAlpha = 0.3; fill(x, '#e0563c', [[686, 288], [708, 284], [716, 300], [700, 312], [686, 304]]); x.globalAlpha = 1
    }, x => {
      x.fillStyle = grey(0.68); x.fillRect(620, 60, 230, 380)
      soft(x, 7, () => { fill(x, grey(0.2), [[712, 372], [752, 350], [784, 300], [800, 330], [780, 440], [720, 440]]); fill(x, grey(0.24), [[640, 206], [830, 218], [826, 230], [700, 224], [650, 217]]); fill(x, grey(0.22), [[676, 366], [716, 350], [750, 320], [770, 330], [740, 384], [690, 384]]); fill(x, grey(0.98), [[792, 270], [822, 280], [846, 372], [812, 372]]); fill(x, grey(0.95), [[640, 150], [700, 80], [780, 90], [810, 120], [720, 112]]) })
      soft(x, 2, () => { line(x, EDGE, 7, [[654, 108], [700, 78], [760, 80], [806, 112], [824, 170]]); line(x, EDGE, 9, [[812, 262], [818, 300], [832, 336], [840, 370]]) })
    })
    const far = layer([520, 540, 680, 660], 0.231, x => { fill(x, SKIN2, FAR); trace(x, FAR); x.strokeStyle = INK; x.lineWidth = 4.5; x.stroke() }, x => { x.fillStyle = grey(0.3); x.fillRect(520, 540, 160, 120); soft(x, 5, () => fill(x, grey(0.8), [[530, 556], [660, 590], [660, 602], [540, 574]])) })
    const arm = layer([430, 556, 690, 724], 0.232, x => {
      fill(x, SKIN, ARM); trace(x, ARM); x.strokeStyle = INK; x.lineWidth = 5; x.stroke()
      for (const p of [[[474, 662], [480, 646], [500, 630]], [[464, 650], [470, 634], [490, 616]], [[496, 662], [506, 648], [522, 638]], [[494, 582], [508, 594], [530, 598]]]) line(x, '#9a5236', 3.2, p)
      fill(x, '#f6cfa6', [[446, 640], [452, 634], [458, 642], [452, 649]]); line(x, '#c07a50', 2.5, [[566, 596], [610, 624], [652, 640]])
    }, x => {
      x.fillStyle = grey(0.62); x.fillRect(430, 556, 260, 170)
      soft(x, 7, () => { fill(x, grey(0.12), [[470, 668], [530, 636], [600, 656], [680, 690], [680, 730], [470, 730]]); fill(x, grey(1), [[500, 562], [560, 572], [660, 606], [660, 622], [560, 590], [500, 590]]) })
      soft(x, 2, () => line(x, EDGE, 6, [[496, 580], [522, 570], [554, 574], [620, 604], [660, 612]]))
    })
    const sleeve = layer([610, 380, 930, 740], 0.241, x => {
      fill(x, CLOTH, SLEEVE)
      inside(x, SLEEVE, () => { fill(x, CLOTH2, [[624, 600], [660, 592], [656, 724], [620, 730]]); line(x, '#e8d8b4', 5, [[662, 600], [652, 660], [660, 722]]); for (const p of [[[738, 506], [776, 540], [840, 548]], [[706, 560], [752, 604], [826, 606]], [[876, 440], [850, 500], [862, 560]], [[690, 700], [740, 660], [800, 650]]]) line(x, INK, 3.5, p) })
      trace(x, SLEEVE); x.strokeStyle = INK; x.lineWidth = 5; x.stroke()
    }, x => {
      x.fillStyle = grey(0.24); x.fillRect(610, 380, 320, 360)
      soft(x, 12, () => { fill(x, grey(0.85), [[850, 392], [930, 430], [930, 560], [890, 600], [874, 520], [840, 440], [790, 450], [780, 420]]); fill(x, grey(0.8), [[752, 462], [784, 480], [752, 548], [690, 600], [646, 610], [716, 552]]) })
      soft(x, 3, () => { line(x, EDGE, 9, [[764, 440], [800, 406], [846, 396], [880, 406], [904, 440], [914, 520], [892, 598]]) })
    })
    // Basket: wire mesh, with holes you can see the noodles through.
    const mesh = layer([240, 560, 470, 770], 0.251, x => {
      inside(x, BASKET, () => { x.strokeStyle = '#8f8a88'; x.lineWidth = 2.6; for (let k = -12; k < 30; k++) { x.beginPath(); x.moveTo(230 + k * 11, 570); x.quadraticCurveTo(262 + k * 8.5, 680, 300 + k * 3.6, 770); x.stroke(); x.beginPath(); x.moveTo(240, 570 + k * 10); x.quadraticCurveTo(330, 612 + k * 10, 450, 600 + k * 10); x.stroke() } })
      trace(x, BASKET); x.strokeStyle = '#3a3340'; x.lineWidth = 6; x.stroke(); fill(x, '#e9bd62', BASKET_TOP); trace(x, BASKET_TOP); x.strokeStyle = INK; x.lineWidth = 3.5; x.stroke()
      line(x, '#3a3340', 13, [[414, 634], [440, 640], [466, 632]]); line(x, '#a9744a', 7, [[418, 634], [442, 639], [466, 632]])
    }, x => { x.fillStyle = grey(0.62); x.fillRect(240, 560, 230, 210); soft(x, 9, () => fill(x, grey(0.95), [[260, 580], [300, 590], [310, 740], [280, 720]])); soft(x, 2, () => line(x, EDGE, 4, [[264, 588], [300, 588], [360, 602], [418, 630]])) })
    const NEST = [[270, 640], [300, 622], [340, 626], [380, 640], [404, 660], [388, 694], [362, 734], [330, 746], [300, 736], [278, 700]]
    const LOOP = [[280, 640], [276, 560], [292, 490], [318, 448], [346, 440], [376, 470], [398, 530], [408, 600], [400, 660], [340, 690]]
    const strands = (x, pts, cx, cy) => { fill(x, '#f2c667', pts); inside(x, pts, () => { for (let k = 1; k < 9; k++) { const s = 1 - k * 0.115; line(x, k % 2 ? '#c58a38' : '#ffe6a0', 4, pts.concat([pts[0]]).map(([a, b]) => [cx + (a - cx) * s, cy + (b - cy) * s])) } }); trace(x, pts); x.strokeStyle = '#7a4a26'; x.lineWidth = 4; x.stroke() }
    const nest = layer([250, 600, 420, 760], 0.261, x => strands(x, NEST, 336, 690), x => { x.fillStyle = grey(0.55); x.fillRect(250, 600, 170, 160); soft(x, 9, () => fill(x, grey(1), [[260, 610], [330, 610], [320, 740], [270, 720]])) })
    const loop = layer([260, 424, 424, 710], 0.262, x => strands(x, LOOP, 344, 610), x => { x.fillStyle = grey(0.56); x.fillRect(260, 424, 164, 286); soft(x, 12, () => { fill(x, grey(1), [[270, 700], [270, 540], [310, 440], [344, 440], [310, 520], [310, 700]]); fill(x, grey(0.2), [[380, 460], [420, 560], [420, 700], [370, 700], [386, 580]]) }) })

    this.torso = hinge(g, 760, 915, 0, body); this.head = hinge(g, 800, 380, 0.012, head)
    this.arms = hinge(g, 720, 660, 0.05, far, arm); far.position.z = -0.02
    this.sleeve = hinge(g, 850, 440, 0.075, sleeve)
    // The basket hangs from the hands and stays closer to level than the arm does.
    this.basket = hinge(g, 452, 640, 0.03, nest, loop, mesh); nest.position.z = 0.004; mesh.position.z = 0.012
    loop.position.z = 0.002; this.loop = loop; this.loopY = loop.position.y; this.nest = nest; this.toss = 0; this.tossV = 0
    this.lit = [body, head, far, arm, sleeve, mesh, nest, loop].map(m => m.material.uniforms.uKey)
    this.group.scale.setScalar(1)
  }

  /** lift 0..1 · speed = how fast it is rising · key = -1..1, which way the light leans */
  update(dt, time, lift, speed, key) {
    const angle = 0.40 - lift * 0.68
    this.arms.rotation.z = angle
    const s = 0.55, dx = 452 - 720, dy = 660 - 640, c = Math.cos(angle), n = Math.sin(angle)   // follow the hands
    this.basket.position.x = this.arms.position.x + (dx * c - dy * n) / PX; this.basket.position.y = this.arms.position.y + (dx * n + dy * c) / PX
    this.basket.rotation.z = angle * (1 - s) - 0.06 + Math.sin(time * 11) * 0.025 * lift
    this.sleeve.rotation.z = (0.4 - lift) * 0.10
    this.torso.rotation.z = Math.sin(time * 1.2) * 0.004; this.torso.scale.y = 1 + Math.sin(time * 1.6) * 0.004
    this.head.rotation.z = 0.05 - lift * 0.07 + Math.sin(time * 0.9) * 0.012; this.head.position.y = (BASE - 380) / PX + Math.sin(time * 1.6) * 0.003
    // A quick lift tosses the noodles into a loop above the rim.
    if (speed > 0.9 && lift > 0.45) this.tossV += speed * dt * 16
    this.tossV += (-this.toss * 26 - this.tossV * 5) * dt; this.toss = Math.max(0, Math.min(1.05, this.toss + this.tossV * dt)); if (!this.toss) this.tossV = Math.max(0, this.tossV)
    const up = Math.max(this.toss, Math.max(0, lift - 0.7) * 2.6)
    this.loop.visible = up > 0.03; this.loop.scale.y = 0.25 + 0.75 * up; this.loop.position.y = this.loopY - (1 - up) * 0.23
    for (const u of this.lit) u.value += (key * 0.17 - u.value) * Math.min(1, dt * 5)
  }
}

