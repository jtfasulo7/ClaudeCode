// Everything made of paper: drawn textures and cut-out characters.
import * as THREE from 'three'

let seed = 7
export const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
export const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')] }
export const tex = (c, srgb = true) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t }

export function fibre(w = 512, h = 512) {
  const [c, x] = cv(w, h), d = x.createImageData(w, h)
  for (let i = 0; i < w * h; i++) { const v = 128 + (rnd() - 0.5) * 46; d.data.set([v, v, v, 255], i * 4) }
  x.putImageData(d, 0, 0)
  for (let i = 0; i < 900; i++) {
    x.strokeStyle = rnd() > 0.5 ? 'rgba(255,255,255,.2)' : 'rgba(0,0,0,.2)'; x.lineWidth = 0.6 + rnd()
    const a = rnd() * w, b = rnd() * h, t = rnd() * 6.3
    x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + Math.cos(t) * 12, b + Math.sin(t) * 12, a + Math.cos(t + 0.6) * 24, b + Math.sin(t + 0.6) * 24); x.stroke()
  }
  const t = tex(c, false); t.wrapS = t.wrapT = THREE.RepeatWrapping
  return t
}
export const grain = (x, w, h, a = 0.1) => {
  for (let i = 0; i < w * h / 220; i++) {
    x.fillStyle = rnd() > 0.5 ? `rgba(255,245,220,${a * rnd()})` : `rgba(20,10,0,${a * rnd()})`
    x.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, 1 + rnd() * 2)
  }
}

// white paper margin + warm grey cut edge, as in the skill's diorama template
export function card(draw, w, h, worldH, bump) {
  const [a, x] = cv(w, h); draw(x, w, h)
  const [sil, sx] = cv(w, h); sx.drawImage(a, 0, 0); sx.globalCompositeOperation = 'source-in'
  const [f, o] = cv(w, h)
  const stamp = (col, r) => { sx.fillStyle = col; sx.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { const t = i / 40 * 6.2832; o.drawImage(sil, Math.cos(t) * r, Math.sin(t) * r) } }
  stamp('#8d8071', 17); stamp('#efe6d4', 13); o.drawImage(a, 0, 0)
  o.globalCompositeOperation = 'source-atop'; grain(o, w, h, 0.16)
  const map = tex(f), m = new THREE.MeshStandardMaterial({ map, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.93, bumpMap: bump, bumpScale: 0.6 })
  const ww = worldH * w / h, G = new THREE.PlaneGeometry(ww, worldH, 16, 24); G.translate(0, worldH / 2, 0)
  const P = G.attributes.position
  for (let i = 0; i < P.count; i++) { const q = P.getX(i) / ww; P.setZ(i, q * q * worldH * 0.16) }
  G.computeVertexNormals()
  const k = new THREE.Mesh(G, m); k.castShadow = k.receiveShadow = true
  k.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: 0.5 })
  return k
}

const INK = '#1c1512'
const blob = (x, p, fill, lw = 9) => { x.beginPath(); p(x); x.closePath(); x.fillStyle = fill; x.fill(); x.strokeStyle = INK; x.lineWidth = lw; x.lineJoin = 'round'; x.stroke() }
const limb = (x, pts, w, fill) => {
  for (const [c, lw] of [[INK, w + 16], [fill, w]]) {
    x.strokeStyle = c; x.lineWidth = lw; x.lineCap = 'round'; x.lineJoin = 'round'
    x.beginPath(); x.moveTo(...pts[0]); for (let i = 1; i < pts.length; i++) x.lineTo(...pts[i]); x.stroke()
  }
}
const palmUp = (x, cx, cy, r, ang, skin) => {
  x.save(); x.translate(cx, cy); x.rotate(ang)
  for (const [a, l] of [[-0.62, 1.5], [-0.22, 1.9], [0.14, 1.95], [0.5, 1.65]]) limb(x, [[0, 0], [Math.sin(a) * r * l, -Math.cos(a) * r * l]], r * 0.42, skin)
  limb(x, [[0, r * 0.2], [r * 1.35, -r * 0.25]], r * 0.44, skin)
  x.beginPath(); x.arc(0, 0, r, 0, 7); x.fillStyle = skin; x.fill()
  x.strokeStyle = 'rgba(90,40,30,.45)'; x.lineWidth = 5; x.beginPath(); x.arc(-r * 0.1, r * 0.35, r * 0.6, -2.6, -0.7); x.stroke()
  x.restore()
}

export function drawCashier(x, w) {
  const S = '#dba582', cx = w / 2
  limb(x, [[cx - 62, 1010], [cx - 84, 1200], [cx - 74, 1400]], 84, '#6f6249')
  limb(x, [[cx + 62, 1010], [cx + 92, 1195], [cx + 70, 1400]], 84, '#665a43')
  for (const q of [-1, 1]) blob(x, (c) => c.ellipse(cx + q * 84, 1432, 78, 32, 0, 0, 7), '#2a2320')
  limb(x, [[cx - 118, 700], [cx - 250, 600], [cx - 262, 400]], 70, S)
  limb(x, [[cx + 118, 700], [cx + 258, 620], [cx + 272, 425]], 70, S)
  limb(x, [[cx - 112, 690], [cx - 205, 628]], 98, '#a33a2c')
  limb(x, [[cx + 112, 690], [cx + 210, 640]], 98, '#932f24')
  palmUp(x, cx - 264, 352, 50, -0.16, S)
  x.save(); x.translate(2 * (cx + 276), 0); x.scale(-1, 1); palmUp(x, cx + 276, 378, 50, -0.14, S); x.restore()
  blob(x, (c) => { c.moveTo(cx - 128, 650); c.quadraticCurveTo(cx, 604, cx + 128, 650); c.lineTo(cx + 138, 1040); c.quadraticCurveTo(cx, 1076, cx - 138, 1040) }, '#b04432')
  x.fillStyle = '#8e3125'; x.beginPath(); x.moveTo(cx + 50, 636); x.lineTo(cx + 124, 654); x.lineTo(cx + 134, 1040); x.lineTo(cx + 70, 1054); x.fill()
  blob(x, (c) => { c.moveTo(cx - 62, 628); c.lineTo(cx, 722); c.lineTo(cx + 62, 628); c.lineTo(cx, 600) }, '#e6d8bd', 7)
  blob(x, (c) => c.rect(cx + 26, 770, 100, 48), '#f2e8cf', 6)
  x.fillStyle = INK; x.font = 'bold 34px Arial'; x.fillText('DALE', cx + 32, 806)
  limb(x, [[cx, 628], [cx, 570]], 76, S)
  // head tipped back: we see the underside of the jaw and nose
  blob(x, (c) => {
    c.moveTo(cx - 112, 396); c.bezierCurveTo(cx - 120, 270, cx - 72, 214, cx, 212); c.bezierCurveTo(cx + 72, 214, cx + 120, 270, cx + 112, 396)
    c.bezierCurveTo(cx + 108, 510, cx + 62, 606, cx, 608); c.bezierCurveTo(cx - 62, 606, cx - 108, 510, cx - 112, 396)
  }, S, 6)
  for (const q of [-1, 1]) blob(x, (c) => c.ellipse(cx + q * 116, 420, 15, 34, 0, 0, 7), '#c98f6d', 5)
  x.fillStyle = '#4a382b'
  for (const q of [-1, 1]) { x.beginPath(); x.moveTo(cx + q * 114, 392); x.quadraticCurveTo(cx + q * 124, 276, cx + q * 56, 224); x.quadraticCurveTo(cx + q * 92, 290, cx + q * 98, 380); x.fill() }
  face(x, cx, 372, 1)
}

// a frightened but ordinary face, looking up. cy = eye line
function face(x, cx, cy, k) {
  const soft = (a, b, rx, ry, c) => { x.save(); x.filter = 'blur(7px)'; x.fillStyle = c; x.beginPath(); x.ellipse(cx + a * k, cy + b * k, rx * k, ry * k, 0, 0, 7); x.fill(); x.restore() }
  soft(0, 196, 78, 34, 'rgba(70,40,30,.5)')
  for (const q of [-1, 1]) { soft(q * 46, 4, 38, 30, 'rgba(95,45,38,.55)'); soft(q * 70, 96, 22, 58, 'rgba(110,60,45,.42)') }
  soft(0, -96, 66, 26, 'rgba(255,225,195,.4)')
  x.lineCap = 'round'
  for (const q of [-1, 1]) {
    const ex = cx + q * 45 * k
    x.beginPath(); x.moveTo(ex - 31 * k, cy + 4 * k); x.quadraticCurveTo(ex, cy - 58 * k, ex + 31 * k, cy + 4 * k); x.quadraticCurveTo(ex, cy + 46 * k, ex - 31 * k, cy + 4 * k)
    x.save(); x.clip(); x.fillStyle = '#e4dccb'; x.fillRect(ex - 50, cy - 50, 100, 100)
    x.fillStyle = '#3b2b20'; x.beginPath(); x.arc(ex, cy - 8 * k, 9 * k, 0, 7); x.fill(); x.restore()
    x.strokeStyle = INK; x.lineWidth = 6 * k; x.beginPath(); x.moveTo(ex - 32 * k, cy + 5 * k); x.quadraticCurveTo(ex, cy - 60 * k, ex + 32 * k, cy + 5 * k); x.stroke()
    x.strokeStyle = 'rgba(80,35,30,.7)'; x.lineWidth = 4 * k; x.beginPath(); x.moveTo(ex - 26 * k, cy + 30 * k); x.quadraticCurveTo(ex, cy + 42 * k, ex + 26 * k, cy + 28 * k); x.stroke()
    // brows pulled up and together
    x.strokeStyle = '#4a382b'; x.lineWidth = 10 * k; x.beginPath(); x.moveTo(cx + q * 14 * k, cy - 70 * k); x.quadraticCurveTo(cx + q * 46 * k, cy - 64 * k, cx + q * 84 * k, cy - 34 * k); x.stroke()
  }
  x.strokeStyle = 'rgba(95,50,40,.55)'; x.lineWidth = 4 * k
  for (const b of [-82, -98]) { x.beginPath(); x.moveTo(cx - 42 * k, cy + b * k); x.quadraticCurveTo(cx, cy + (b - 9) * k, cx + 42 * k, cy + b * k); x.stroke() }
  for (const q of [-1, 1]) { x.beginPath(); x.moveTo(cx + q * 25 * k, cy + 72 * k); x.quadraticCurveTo(cx + q * 56 * k, cy + 98 * k, cx + q * 52 * k, cy + 146 * k); x.stroke() }
  // nose seen from slightly below
  x.strokeStyle = 'rgba(90,45,35,.8)'; x.lineWidth = 5 * k; x.beginPath(); x.moveTo(cx - 20 * k, cy + 60 * k); x.quadraticCurveTo(cx, cy + 78 * k, cx + 20 * k, cy + 60 * k); x.stroke()
  x.fillStyle = '#4a2019'; for (const q of [-1, 1]) { x.beginPath(); x.ellipse(cx + q * 10 * k, cy + 62 * k, 6 * k, 4 * k, 0, 0, 7); x.fill() }
  // open mouth
  x.fillStyle = '#8f4a40'; x.beginPath(); x.ellipse(cx, cy + 134 * k, 35 * k, 43 * k, 0, 0, 7); x.fill()
  x.fillStyle = '#1d0909'; x.beginPath(); x.ellipse(cx, cy + 134 * k, 27 * k, 35 * k, 0, 0, 7); x.fill()
  x.fillStyle = '#cfc3a8'; x.beginPath(); x.ellipse(cx, cy + 106 * k, 18 * k, 6 * k, 0, 0, 7); x.fill()
}

// the man in the aisle: crouched, hands over his mouth
export function drawHider(x, w) {
  const S = '#c99270', cx = w / 2
  limb(x, [[cx - 70, 640], [cx - 150, 520], [cx - 96, 720]], 88, '#33445a')
  limb(x, [[cx + 70, 640], [cx + 150, 520], [cx + 96, 720]], 88, '#2c3b4f')
  blob(x, (c) => { c.moveTo(cx - 120, 390); c.quadraticCurveTo(cx, 340, cx + 120, 390); c.lineTo(cx + 112, 690); c.lineTo(cx - 112, 690) }, '#6b5637')
  blob(x, (c) => c.ellipse(cx, 272, 96, 124, 0, 0, 7), S, 6)
  face(x, cx, 250, 0.98)
  blob(x, (c) => { c.moveTo(cx - 168, 178); c.quadraticCurveTo(cx, 120, cx + 168, 178); c.quadraticCurveTo(cx, 212, cx - 168, 178) }, '#b99a66')
  blob(x, (c) => { c.moveTo(cx - 92, 160); c.quadraticCurveTo(cx - 84, 50, cx, 62); c.quadraticCurveTo(cx + 84, 50, cx + 92, 160); c.quadraticCurveTo(cx, 186, cx - 92, 160) }, '#c9aa74')
  limb(x, [[cx - 120, 430], [cx - 128, 520], [cx - 34, 344]], 52, '#6b5637')
  limb(x, [[cx + 120, 430], [cx + 128, 520], [cx + 34, 344]], 52, '#5f4c30')
  for (const q of [-1, 1]) for (let i = 0; i < 4; i++) limb(x, [[cx + q * 62, 372 + i * 12], [cx - q * (4 + (q > 0 ? 14 : -10)), 338 + i * 21]], 13, q > 0 ? S : '#bd8765')
}
