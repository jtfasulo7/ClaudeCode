// B-137, whole body. A starved human shape with one joint too many in every limb,
// an ordinary pair of human eyes, and tendrils growing out of its back.
import * as THREE from 'three'
import { smin, smax, hash, vnoise, cone, ev, surfaceNets } from './sdf.js'
import { nail } from './hand.js'
import { cv, tex } from './paper.js'

const V = (x, y, z) => new THREE.Vector3(x, y, z)
const ease = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t) }

// where the head is and which way it looks; the camera shots use this too
export const HEAD = { c: V(0.3, 15.5, -1.2), s: 1.25 }
HEAD.f = V(0, -0.3, 0.95).normalize()
HEAD.x = V(1, 0.21, 0).addScaledVector(HEAD.f, -V(1, 0.21, 0).dot(HEAD.f)).normalize() // tilted, like a curious animal
HEAD.u = HEAD.f.clone().cross(HEAD.x)
const toWorld = (p) => HEAD.c.clone().addScaledVector(HEAD.x, p.x * HEAD.s).addScaledVector(HEAD.u, p.y * HEAD.s).addScaledVector(HEAD.f, p.z * HEAD.s)

export function buildCreature({ skin, headSkin, draft }) {
  const G = new THREE.Group(), body = [], fine = [], digits = [], joints = [], tips = [], hands = []
  const chain = (p, r, k = 0.45) => { for (let i = 0; i + 1 < p.length; i++) body.push(cone(p[i], p[i + 1], r[i], r[i + 1], k)) }
  const knob = (p, r, k = 0.4) => { body.push(cone(p, p, r, r, k)); joints.push({ p, r }) }

  // ---- torso: sunken belly, huge ribcage, long neck
  const spine = [V(0, 8.5, -9), V(0, 10.4, -9.4), V(0.1, 13, -8.8), V(0.1, 15.4, -7.4), V(0, 17.2, -5.7)]
  chain(spine, [0.95, 0.62, 1.25, 1.72, 1.0], 0.7)
  chain([spine[4], V(0.1, 18.1, -4.5), V(0.25, 17.7, -3.1), V(0.3, 16.5, -2.2)], [0.8, 0.5, 0.46, 0.62], 0.5)
  const T = spine[4].clone().sub(spine[2]).normalize(), F = V(0, -T.z, T.y).normalize() // F = out of the chest
  for (let i = 0; i < 9; i++) {
    const t = i / 8, c = spine[2].clone().lerp(spine[4], t * 0.92 - 0.06), R = 1.22 + 0.62 * Math.sin(Math.PI * (0.18 + t * 0.72))
    for (const s of [-1, 1]) {
      let q = null
      for (let j = 0; j <= 7; j++) {
        const a = 0.3 + j * 0.34 + (hash(i, j, s) - 0.5) * 0.04
        const p = c.clone().addScaledVector(V(1, 0, 0), s * Math.sin(a) * R * 1.06).addScaledVector(F, Math.cos(a) * R).addScaledVector(T, -0.55 * Math.cos(a) + 0.1)
        if (q) fine.push(cone(q, p, 0.135, 0.135, 0.2))
        q = p
      }
    }
  }
  for (const s of [-1, 1]) { // tendons of the neck, collar bones, hips
    fine.push(cone(V(s * 0.45, 17.1, -4.9), V(0.25 + s * 0.42, 17.0, -2.7), 0.12, 0.13, 0.3), cone(V(s * 0.25, 16.2, -4.9), V(s * 2.7, 16.9, -5.6), 0.2, 0.22, 0.3))
    body.push(cone(V(0, 8.9, -8.6), V(s * 1.25, 9.3, -8.6), 0.4, 0.42, 0.4))
  }
  for (let i = 0; i < 10; i++) { const p = spine[2].clone().lerp(spine[4], i / 7).addScaledVector(F, -1.5 + i * 0.07); fine.push(cone(p, p.clone().addScaledVector(F, -0.45), 0.24, 0.1, 0.25)) }

  // ---- limbs: shoulder, elbow, SECOND elbow, wrist
  const limb = (p, r) => {
    chain(p, r, 0.35)
    for (let i = 1; i < p.length - 1; i++) knob(p[i], r[i] * 1.32)
    for (let i = 0; i + 1 < p.length; i++) { // ropes of tendon under the skin
      const d = p[i + 1].clone().sub(p[i]), o = V(0, 0, 1).cross(d).normalize()
      for (const s of [-1, 1]) fine.push(cone(p[i].clone().lerp(p[i + 1], 0.06).addScaledVector(o, s * r[i] * 0.75).add(V(0, 0, r[i] * 0.45)), p[i].clone().lerp(p[i + 1], 0.94).addScaledVector(o, s * r[i + 1] * 0.5).add(V(0, 0, r[i + 1] * 0.55)), 0.12, 0.1, 0.25))
    }
  }
  const wl = V(-4.9, 2.35, 0.2), wr = V(4.5, 7.7, -0.5)
  knob(V(-2.8, 16.5, -6.2), 0.85); knob(V(2.8, 16.7, -6.1), 0.85)
  limb([V(-2.8, 16.5, -6.2), V(-6.5, 14.0, -5.6), V(-6.5, 7.6, -3.4), wl], [0.62, 0.44, 0.4, 0.36])
  limb([V(2.8, 16.7, -6.1), V(6.6, 15.6, -4.6), V(6.6, 10.2, -1.6), wr], [0.62, 0.44, 0.4, 0.36])
  limb([V(-1.1, 8.7, -8.8), V(-5.0, 11.2, -8.0), V(-4.3, 5.2, -10), V(-4.6, 1.0, -7.4)], [0.75, 0.5, 0.42, 0.36])
  limb([V(1.1, 8.7, -8.8), V(5.0, 11.6, -8.2), V(4.5, 5.4, -10.2), V(4.8, 1.0, -7.6)], [0.75, 0.5, 0.42, 0.36])

  const hand = (W, f, up, k, bend, spread, flip) => {
    f = f.clone().normalize(); const n = up.clone().addScaledVector(f, -up.dot(f)).normalize(), s = f.clone().cross(n).multiplyScalar(flip)
    const digit = (q, dir, len, R, ang) => {
      const p = [q]; let a = 0
      for (let j = 0; j < 4; j++) { a += ang[j]; q = q.clone().addScaledVector(dir, Math.cos(a) * len[j]).addScaledVector(n, -Math.sin(a) * len[j]); p.push(q) }
      const c = []
      for (let j = 0; j < 4; j++) { c.push(cone(p[j], p[j + 1], R[j] * 0.8, R[j + 1] * 0.86, 0.1), cone(p[j], p[j], R[j] * 1.1, R[j] * 1.1, 0.16)); joints.push({ p: p[j], r: R[j] * 1.1 }) }
      digits.push(c); tips.push(p[4]); G.userData.nails.push(nail({ p, r: R }))
    }
    for (let i = 0; i < 4; i++) {
      const o = i - 1.5, kn = W.clone().addScaledVector(f, (1.75 - 0.12 * o * o) * k).addScaledVector(s, o * 0.52 * k).addScaledVector(n, (0.1 - 0.05 * o * o) * k)
      body.push(cone(W, kn, 0.36 * k, 0.33 * k, 0.35)); fine.push(cone(W.clone().addScaledVector(n, 0.28 * k), kn.clone().addScaledVector(n, 0.27 * k), 0.08, 0.07, 0.15))
      const L = [1.0, 1.12, 1.05, 0.82][i] * k, j = (hash(i, W.x, 3) - 0.5) * 0.2
      digit(kn, f.clone().addScaledVector(s, o * spread).normalize(), [1.5 * L, 1.35 * L, 1.1 * L, 0.75 * L], [0.36, 0.27, 0.235, 0.195, 0.125].map((v) => v * k), bend.map((b) => b + j * 0.5))
    }
    const tb = W.clone().addScaledVector(f, 0.55 * k).addScaledVector(s, -0.6 * k)
    body.push(cone(W, tb, 0.38 * k, 0.36 * k, 0.35))
    digit(tb, f.clone().multiplyScalar(0.55).addScaledVector(s, -0.85).normalize(), [1.2 * k, 1.1 * k, 0.95 * k, 0.65 * k], [0.38, 0.29, 0.25, 0.2, 0.13].map((v) => v * k), bend.map((b) => b * 0.85))
    hands.push({ c: W.clone().addScaledVector(f, 2.3 * k).addScaledVector(n, -0.8 * k), r: 4.1 * k })
  }
  G.userData.nails = []
  hand(wl, V(-0.05, 0, 1), V(0, 1, 0), 0.95, [-0.38, 0.95, 0.75, 0.2], 0.3, 1) // planted beside the shop
  hand(wr, V(-0.62, -0.42, 0.45), V(-0.1, 1, 0.45), 1.05, [-0.1, 0.5, 0.5, 0.4], 0.26, -1) // hanging over the open roof
  const nh = hands.length
  hand(V(-4.6, 1.0, -7.4), V(-0.25, -0.05, 1), V(0, 1, 0), 0.8, [-0.1, 0.35, 0.3, 0.1], 0.25, 1)
  hand(V(4.8, 1.0, -7.6), V(0.25, -0.05, 1), V(0, 1, 0), 0.8, [-0.1, 0.35, 0.3, 0.1], 0.25, -1)
  hands.length = nh // feet stay at body resolution

  // ---- head, in its own coordinates: y up, z out of the face
  const hp = [], lip = [], gum = [], H = (l, a, b, ra, rb, k) => l.push(cone(V(...a), V(...b), ra, rb, k))
  H(hp, [0, 0.62, -0.4], [0, 0.82, 0.02], 0.94, 0.83, 0.3); H(hp, [0, 0.3, 0.25], [0, -0.62, 0.42], 0.7, 0.47, 0.35)
  H(hp, [0, -0.5, -0.15], [0, -1.35, 0.12], 0.45, 0.3, 0.3)
  for (const s of [-1, 1]) {
    H(hp, [0, 0.3, 0.9], [s * 0.56, 0.33, 0.68], 0.13, 0.15, 0.2) // brow
    H(hp, [s * 0.52, -0.16, 0.72], [s * 0.74, -0.04, 0.1], 0.14, 0.16, 0.2) // cheekbone
    H(hp, [s * 0.7, -0.2, 0.02], [s * 0.6, -1.0, 0.16], 0.17, 0.15, 0.2); H(hp, [s * 0.6, -1.0, 0.16], [s * 0.34, -1.62, 0.62], 0.15, 0.15, 0.2); H(hp, [s * 0.34, -1.62, 0.62], [0, -1.7, 0.78], 0.15, 0.17, 0.2) // dropped jaw
    for (const [x, z, r] of [[0.57, 0.56, 0.05], [0.63, 0.4, 0.065]]) H(lip, [s * x, -0.42, z], [s * (x - 0.12), -1.48, z + 0.06], r, r * 0.8, 0.14) // cheeks stretched to strings
    for (let j = 0; j < 9; j++) { // lids pulled wide open
      const a = j / 9 * 6.283, b = (j + 1) / 9 * 6.283, e = (t) => [s * 0.35 + Math.cos(t) * 0.175, 0.07 + Math.sin(t) * 0.115, 0.71 - 0.05 * Math.abs(Math.cos(t))]
      H(lip, e(a), e(b), 0.034, 0.034, 0.07)
    }
  }
  H(hp, [0, 0.2, 0.92], [0, -0.2, 0.96], 0.075, 0.1, 0.16) // what is left of a nose
  const arc = (y, w, z, d, i, n) => { const a = (i / (n - 1) - 0.5) * 2.5; return [Math.sin(a) * w, y + 0.07 * (1 - Math.cos(a)) * Math.sign(y + 1), z + Math.cos(a) * d] }
  for (let i = 0; i < 12; i++) { H(gum, arc(-0.5, 0.45, 0.4, 0.42, i, 13), arc(-0.5, 0.45, 0.4, 0.42, i + 1, 13), 0.062, 0.062, 0.08); H(gum, arc(-1.5, 0.37, 0.42, 0.36, i, 13), arc(-1.5, 0.37, 0.42, 0.36, i + 1, 13), 0.06, 0.06, 0.08) }
  const ell = (x, y, z, cx, cy, cz, a, b, c) => { const p = (x - cx) / a, q = (y - cy) / b, r = (z - cz) / c, l = Math.hypot(p, q, r); return (l - 1) * Math.min(a, b, c) }
  const mouth = (x, y, z) => ell(x, y, z, 0, -1.0, 0.78, 0.46, 0.53, 0.72)
  const socket = (x, y, z) => ell(Math.abs(x), y, z, 0.35, 0.07, 0.94, 0.27, 0.24, 0.36)

  // ---- field
  let bA = body, fA = fine, dA = digits, jA = joints, nearHead = true, loc = [0, 0, 0]
  const cH = HEAD.c, sH = HEAD.s
  const local = (x, y, z) => { const a = x - cH.x, b = y - cH.y, c = z - cH.z; loc = [HEAD.x, HEAD.u, HEAD.f].map((v) => (a * v.x + b * v.y + c * v.z) / sH); return loc }
  const enter = (x, y, z, r) => {
    const keep = (c) => ev(c, x, y, z) < r + 0.95
    bA = body.filter(keep); fA = fine.filter(keep); dA = digits.map((d) => d.filter(keep)).filter((d) => d.length)
    jA = joints.filter((j) => Math.hypot(x - j.p.x, y - j.p.y, z - j.p.z) < j.r * 2.4 + r)
    nearHead = Math.hypot(x - cH.x, y - cH.y, z - cH.z) < 2.7 * sH + r
  }
  const base = (x, y, z) => {
    let d = 9
    for (const c of bA) d = smin(d, ev(c, x, y, z), c.k)
    for (const c of fA) d = smin(d, ev(c, x, y, z), c.k)
    let m = 9
    for (const g of dA) { let e = 9; for (const c of g) e = smin(e, ev(c, x, y, z), c.k); if (e < m) m = e }
    d = smin(d, m, 0.25)
    if (nearHead) {
      const [a, b, c] = local(x, y, z)
      let e = 9
      for (const q of hp) e = smin(e, ev(q, a, b, c), q.k)
      d = smin(d / sH, e, 0.22)
      d = smax(d, -mouth(a, b, c), 0.07); d = smax(d, -socket(a, b, c), 0.09)
      d = smax(d, -ell(Math.abs(a), b, c, 0.055, -0.24, 1.04, 0.03, 0.075, 0.1), 0.03)
      for (const q of lip) d = smin(d, ev(q, a, b, c), q.k)
      for (const q of gum) d = smin(d, ev(q, a, b, c), q.k)
      d *= sH
    }
    return d
  }
  const sdf = (x, y, z) => {
    const d = base(x, y, z)
    if (Math.abs(d) > 0.4) return d
    const k = !nearHead ? 1 : 0.62 * (0.12 + 0.88 * ease(0.03, 0.2, socket(...local(x, y, z))))
    return d + ((vnoise(x * 2.1, y * 2.1, z * 2.1) - 0.5) * 0.1 + (vnoise(x * 6, y * 6, z * 6) - 0.5) * 0.045) * k
  }

  // ---- skin colour
  const sunk = new THREE.Color(0.075, 0.035, 0.042), pale = new THREE.Color(0.46, 0.50, 0.50), bruise = new THREE.Color(0.27, 0.12, 0.14), vein = new THREE.Color(0.23, 0.25, 0.30), dirt = new THREE.Color(0.10, 0.07, 0.055), raw = new THREE.Color(0.13, 0.022, 0.022), black = new THREE.Color(0.012, 0.004, 0.004), c = new THREE.Color()
  const paint = (x, y, z) => {
    c.copy(pale)
    const w = vnoise(x * 1.3, y * 1.3, z * 1.3), v = Math.abs(vnoise(x * 1.7 + w * 2, y * 1.1 + w, z * 1.7) - 0.5)
    c.lerp(vein, 0.55 * (1 - ease(0.0, 0.055, v)))
    let k = 0
    for (const j of jA) k = Math.max(k, 1 - Math.hypot(x - j.p.x, y - j.p.y, z - j.p.z) / (j.r * 2.1))
    c.lerp(bruise, Math.min(0.85, k * 1.1 * (0.5 + 0.7 * vnoise(x * 3, y * 3, z * 3))))
    let t = 0
    for (const p of tips) t = Math.max(t, 1 - Math.hypot(x - p.x, y - p.y, z - p.z) / 1.5)
    c.lerp(dirt, t * 0.9)
    c.multiplyScalar(0.62 + 0.62 * vnoise(x * 1.6 + 9, y * 1.6, z * 1.6))
    if (nearHead) {
      const [a, b, q] = local(x, y, z)
      c.lerp(sunk, 0.93 * (1 - ease(-0.02, 0.2, socket(a, b, q))))
      const m = mouth(a, b, q)
      c.lerp(raw, 0.9 * (1 - ease(-0.03, 0.045, m)))
      let gd = 9; for (const g of gum) gd = Math.min(gd, ev(g, a, b, q))
      if (gd < 0.03) c.copy(raw).multiplyScalar(1.15)
      if (m < 0.06) c.lerp(black, 1 - ease(0.1, 0.62, q))
    }
    return c
  }
  const part = (mn, mx, cell, clip) => {
    const nor = [], col = [], e = cell * 0.4, f = (x, y, z) => clip(sdf(x, y, z), x, y, z)
    const { pos, idx } = surfaceNets(mn, mx, cell, {
      enter, base: (x, y, z) => base(x, y, z), sdf: f, reach: 0.4,
      onVert(x, y, z) {
        const a = sdf(x + e, y, z) - sdf(x - e, y, z), b = sdf(x, y + e, z) - sdf(x, y - e, z), d = sdf(x, y, z + e) - sdf(x, y, z - e), l = Math.hypot(a, b, d) || 1
        nor.push(a / l, b / l, d / l); paint(x, y, z); col.push(c.r, c.g, c.b)
      },
    })
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx)
    tris += idx.length / 3
    return g
  }
  const put = (g, m) => { const k = new THREE.Mesh(g, m); k.castShadow = k.receiveShadow = true; G.add(k); return k }
  let tris = 0
  // head and hands get a finer grid than the body; each overlaps the body slightly
  const regions = [{ c: cH, r: 2.25 * sH, cell: draft ? 0.04 : 0.024, m: headSkin }, ...hands.map((h) => ({ ...h, cell: draft ? 0.06 : 0.04 }))]
  const ball = (r, x, y, z) => Math.hypot(x - r.c.x, y - r.c.y, z - r.c.z)
  put(part(V(-8.2, 0, -12), V(8.2, 19.6, 5.4), draft ? 0.095 : 0.07, (d, x, y, z) => { for (const r of regions) d = Math.max(d, r.r - 0.3 - ball(r, x, y, z)); return d }), skin)
  for (const r of regions) put(part(r.c.clone().subScalar(r.r + 0.1), r.c.clone().addScalar(r.r + 0.1), r.cell, (d, x, y, z) => Math.max(d, ball(r, x, y, z) - r.r)), r.m || skin)

  const horn = new THREE.MeshPhysicalMaterial({ color: '#57492f', roughness: 0.35, clearcoat: 0.6, side: THREE.DoubleSide })
  for (const g of G.userData.nails) put(g, horn)

  // ---- teeth: human, stained, and too many of them
  const ivories = ['#bdb59f', '#a79a7c', '#b3a88c', '#8a7654'].map((color) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.34, clearcoat: 0.7, clearcoatRoughness: 0.2 }))
  const q0 = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(HEAD.x, HEAD.u, HEAD.f))
  const tooth = (p, up, i, n) => {
    const a = (i / (n - 1) - 0.5) * 2.5, w = 0.033 + 0.017 * Math.cos(a), len = (up ? 0.19 : 0.14) * (0.8 + 0.4 * hash(i, up, 5)), g = new THREE.CapsuleGeometry(w, len, 5, 10)
    g.scale(1, 1, 0.62)
    const P = g.attributes.position // squared biting edge
    for (let j = 0; j < P.count; j++) { const y = P.getY(j) * (up ? -1 : 1); if (y > len * 0.5) P.setY(j, (up ? -1 : 1) * (len * 0.5 + (y - len * 0.5) * 0.65)) }
    g.computeVertexNormals()
    const m = put(g, ivories[Math.floor(hash(i, up, 9) * 3.99)]), o = V(...p); o.y += (up ? -1 : 1) * (0.115 + len * 0.45)
    m.position.copy(toWorld(o)); m.scale.setScalar(sH)
    m.quaternion.copy(q0).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler((hash(i, up, 2) - 0.5) * 0.3, a, (hash(i, up, 1) - 0.5) * 0.28)))
  }
  for (let i = 0; i < 17; i++) { tooth(arc(-0.5, 0.45, 0.42, 0.44, i, 17), 1, i, 17); if (i < 15) tooth(arc(-1.5, 0.37, 0.44, 0.38, i, 15), 0, i, 15) }

  // ---- eyes: ordinary, human, and looking straight at you
  const [ec, ex] = cv(1024, 512)
  ex.fillStyle = '#b3aa98'; ex.fillRect(0, 0, 1024, 512)
  for (let i = 0; i < 70; i++) { const a = i * 2.4, r = 75 + hash(i, 1, 1) * 30; ex.strokeStyle = `rgba(150,30,25,${0.2 + hash(i, 2, 1) * 0.4})`; ex.lineWidth = 1.5; ex.beginPath(); ex.moveTo(256 + Math.cos(a) * 170, 256 + Math.sin(a) * 170); ex.quadraticCurveTo(256 + Math.cos(a + 0.2) * 120, 256 + Math.sin(a + 0.1) * 120, 256 + Math.cos(a) * r, 256 + Math.sin(a) * r); ex.stroke() }
  const ig = ex.createRadialGradient(256, 256, 14, 256, 256, 64); ig.addColorStop(0, '#b9c4b4'); ig.addColorStop(0.75, '#7d93a0'); ig.addColorStop(1, '#1d2a30')
  ex.fillStyle = ig; ex.beginPath(); ex.arc(256, 256, 64, 0, 7); ex.fill()
  ex.fillStyle = '#050505'; ex.beginPath(); ex.arc(256, 256, 22, 0, 7); ex.fill()
  const et = tex(ec), eyeM = new THREE.MeshPhysicalMaterial({ map: et, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.04, emissiveMap: et, emissive: '#ffffff', emissiveIntensity: 0.05 })
  G.userData.eyes = [-1, 1].map((s) => { const m = put(new THREE.SphereGeometry(0.185 * sH, 40, 30), eyeM); m.position.copy(toWorld(V(s * 0.35, 0.07, 0.6))); return m })

  // ---- a few strands of wet hair
  const hairM = new THREE.MeshPhysicalMaterial({ color: '#0d0a09', roughness: 0.35, clearcoat: 0.7 })
  for (let i = 0; i < 260; i++) {
    const a = (hash(i, 3, 1) - 0.5) * 4.6, e = 0.5 + hash(i, 4, 1) * 0.9, n = V(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e) * 0.75 - 0.2)
    const root = toWorld(V(n.x * 0.86, 0.72 + n.y * 0.84, -0.15 + n.z * 0.86)), out = toWorld(n).sub(cH), L = 0.8 + hash(i, 5, 1) * 2.2
    const p = [root, root.clone().addScaledVector(out, 0.12).add(V(0, 0.02, 0)), root.clone().addScaledVector(out, 0.3).add(V(0, -0.3 * L, 0.05)), root.clone().addScaledVector(out, 0.3).add(V((hash(i, 6, 1) - 0.5) * 0.5, -L, 0.1))]
    if (Math.abs(a) < 1.75) continue // keep the face visible
    put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 18, 0.013, 5), hairM)
  }

  // ---- tendrils fanning out of the back
  for (let i = 0; i < 11; i++) {
    const a = (i / 10 - 0.5) * 2.75 + (hash(i, 7, 1) - 0.5) * 0.12, root = spine[2].clone().lerp(spine[4], 0.2 + 0.7 * hash(i, 8, 1)).addScaledVector(F, -1.1), L = 8 + hash(i, 9, 1) * 5, s = Math.sign(a) || 1
    const at = (r, b, z) => root.clone().add(V(Math.sin(b) * r, Math.cos(b) * r, z)), w = (hash(i, 10, 1) - 0.5) * 1.3
    const cu = new THREE.CatmullRomCurve3([root, at(L * 0.3, a * 1.25, -1.6), at(L * 0.6, a * 0.9 + w * 0.4, -1), at(L * 0.88, a + w * 0.3, 1.2), at(L, a + s * 0.1 - w * 0.12, 3), at(L * 1.1, a + s * 0.2, 5)])
    const nu = 150, nr = 14, g = new THREE.TubeGeometry(cu, nu, 1, nr), P = g.attributes.position, col = []
    for (let j = 0; j <= nu; j++) {
      const t = j / nu, m = cu.getPointAt(t), r = (0.4 * Math.pow(1 - t, 0.8) + 0.045) * (1 + 0.025 * Math.sin(t * 230) + 0.5 * (vnoise(t * 13, i * 7, 0) - 0.5))
      for (let k = 0; k <= nr; k++) {
        const o = j * (nr + 1) + k; P.setXYZ(o, m.x + (P.getX(o) - m.x) * r, m.y + (P.getY(o) - m.y) * r, m.z + (P.getZ(o) - m.z) * r)
        c.copy(pale).lerp(bruise, 0.25 + 0.6 * t).lerp(dirt, t * t * 0.8).multiplyScalar(0.6 + 0.5 * vnoise(j * 0.2, k, i)); col.push(c.r, c.g, c.b)
      }
    }
    g.computeVertexNormals(); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); put(g, skin)
  }
  return { group: G, tris }
}
