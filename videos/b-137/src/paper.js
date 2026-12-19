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
  // head tipped back: features ride high on the face
  blob(x, (c) => {
    c.moveTo(cx - 146, 400); c.bezierCurveTo(cx - 158, 250, cx - 84, 186, cx, 186); c.bezierCurveTo(cx + 84, 186, cx + 158, 250, cx + 146, 400)
    c.bezierCurveTo(cx + 138, 540, cx + 68, 604, cx, 604); c.bezierCurveTo(cx - 68, 604, cx - 138, 540, cx - 146, 400)
  }, S)
  for (const q of [-1, 1]) blob(x, (c) => c.ellipse(cx + q * 152, 404, 24, 42, 0, 0, 7), S, 7)
  x.fillStyle = 'rgba(120,70,55,.28)'; x.beginPath(); x.ellipse(cx, 548, 96, 48, 0, 0, 7); x.fill()
  x.fillStyle = '#3a2a20'
  for (const q of [-1, 1]) { x.beginPath(); x.moveTo(cx + q * 150, 372); x.quadraticCurveTo(cx + q * 164, 250, cx + q * 86, 204); x.quadraticCurveTo(cx + q * 118, 272, cx + q * 128, 352); x.fill() }
  x.strokeStyle = '#3a2a20'; x.lineWidth = 7
  for (let i = 0; i < 7; i++) { x.beginPath(); x.moveTo(cx - 54 + i * 18, 194); x.quadraticCurveTo(cx - 50 + i * 17, 160, cx - 66 + i * 22, 134); x.stroke() }
  for (const q of [-1, 1]) {
    blob(x, (c) => c.ellipse(cx + q * 62, 338, 50, 60, 0, 0, 7), '#fbf7ea', 8)
    x.fillStyle = INK; x.beginPath(); x.arc(cx + q * 58, 304, 12, 0, 7); x.fill()
    x.strokeStyle = '#3a2a20'; x.lineWidth = 15; x.lineCap = 'round'; x.beginPath(); x.moveTo(cx + q * 22, 250); x.quadraticCurveTo(cx + q * 62, 222, cx + q * 112, 262); x.stroke()
    x.strokeStyle = 'rgba(90,40,40,.55)'; x.lineWidth = 6; x.beginPath(); x.arc(cx + q * 62, 350, 62, 0.5, 2.6); x.stroke()
  }
  x.strokeStyle = INK; x.lineWidth = 8; x.beginPath(); x.moveTo(cx - 12, 418); x.quadraticCurveTo(cx, 434, cx + 14, 418); x.stroke()
  blob(x, (c) => c.ellipse(cx, 510, 42, 58, 0, 0, 7), '#2a0d0d', 8)
  x.fillStyle = '#f2e8cf'; x.fillRect(cx - 24, 460, 48, 13)
  x.fillStyle = '#9a4440'; x.beginPath(); x.ellipse(cx, 550, 25, 14, 0, 0, 7); x.fill()
  x.fillStyle = 'rgba(215,238,246,.95)'
  for (const [a, b] of [[-112, 300], [118, 330], [-126, 460]]) { x.beginPath(); x.ellipse(cx + a, b, 8, 14, 0, 0, 7); x.fill() }
}

// the man in the aisle: crouched, hands over his mouth
export function drawHider(x, w) {
  const S = '#c99270', cx = w / 2
  limb(x, [[cx - 70, 640], [cx - 150, 520], [cx - 96, 720]], 88, '#33445a')
  limb(x, [[cx + 70, 640], [cx + 150, 520], [cx + 96, 720]], 88, '#2c3b4f')
  blob(x, (c) => { c.moveTo(cx - 120, 390); c.quadraticCurveTo(cx, 340, cx + 120, 390); c.lineTo(cx + 112, 690); c.lineTo(cx - 112, 690) }, '#6b5637')
  blob(x, (c) => c.ellipse(cx, 262, 112, 128, 0, 0, 7), S)
  for (const q of [-1, 1]) {
    blob(x, (c) => c.ellipse(cx + q * 44, 240, 35, 42, 0, 0, 7), '#fbf7ea', 7)
    x.fillStyle = INK; x.beginPath(); x.arc(cx + q * 44 + 12, 216, 10, 0, 7); x.fill()
  }
  blob(x, (c) => { c.moveTo(cx - 168, 178); c.quadraticCurveTo(cx, 120, cx + 168, 178); c.quadraticCurveTo(cx, 212, cx - 168, 178) }, '#b99a66')
  blob(x, (c) => { c.moveTo(cx - 92, 160); c.quadraticCurveTo(cx - 84, 50, cx, 62); c.quadraticCurveTo(cx + 84, 50, cx + 92, 160); c.quadraticCurveTo(cx, 186, cx - 92, 160) }, '#c9aa74')
  limb(x, [[cx - 120, 430], [cx - 128, 520], [cx - 34, 344]], 52, '#6b5637')
  limb(x, [[cx + 120, 430], [cx + 128, 520], [cx + 34, 344]], 52, '#5f4c30')
  blob(x, (c) => c.ellipse(cx, 336, 64, 34, 0, 0, 7), S, 7)
}
