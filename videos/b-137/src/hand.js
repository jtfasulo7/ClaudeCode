// The creature's hand: smooth-blended bones -> surface nets mesh.
// Everything else in the film is paper; this is not.
import * as THREE from 'three'
import { smin, hash, vnoise, cone, ev, surfaceNets } from './sdf.js'

const V = (x, y, z) => new THREE.Vector3(x, y, z)
export function buildHand(cell = 0.034) {
  const wrist = V(0.15, 6.5, -3.3), elbow = V(-0.9, 11.6, -8.2)
  // knuckle, then FOUR segments (one more than a person has), ending at the tip
  const F = [
    { p: [V(-1.15, 5.15, -1.75), V(-1.75, 5.0, -0.25), V(-1.9, 3.85, 0.95), V(-1.6, 2.55, 1.35), V(-1.15, 1.55, 1.1)], r: [0.4, 0.29, 0.25, 0.21, 0.135] },
    { p: [V(-0.1, 5.4, -1.5), V(0.05, 6.0, -0.1), V(0.3, 5.7, 1.1), V(0.45, 4.85, 1.35), V(0.4, 3.95, 1.05)], r: [0.42, 0.3, 0.26, 0.215, 0.14] },
    { p: [V(0.95, 5.2, -1.6), V(1.6, 5.2, -0.1), V(2.0, 4.15, 1.1), V(1.95, 2.8, 1.45), V(1.6, 1.75, 1.15)], r: [0.39, 0.285, 0.245, 0.2, 0.13] },
    { p: [V(1.75, 4.85, -2.0), V(2.6, 4.6, -0.85), V(3.05, 3.5, -0.05), V(3.05, 2.4, 0.15), V(2.75, 1.55, -0.05)], r: [0.33, 0.235, 0.2, 0.165, 0.11] },
    { p: [V(-1.0, 5.65, -2.95), V(-2.2, 4.9, -2.2), V(-3.0, 3.7, -1.3), V(-3.05, 2.45, -0.6), V(-2.7, 1.5, -0.3)], r: [0.5, 0.35, 0.29, 0.24, 0.155] },
  ]
  const knuck = F.slice(0, 4).map((f) => f.p[0])
  const palm = knuck.map((k) => cone(wrist.clone().lerp(k, 0.08), k, 0.5, 0.37))
  palm.push(cone(wrist, F[4].p[0], 0.52, 0.5), cone(F[4].p[0], F[4].p[1], 0.48, 0.35))
  // forearm: two separate bones under starved skin
  palm.push(
    cone(wrist.clone().add(V(-0.33, 0.05, 0)), elbow.clone().add(V(-0.4, 0, 0)), 0.36, 0.46),
    cone(wrist.clone().add(V(0.36, 0.05, 0)), elbow.clone().add(V(0.45, 0, 0)), 0.33, 0.42))
  const tendons = knuck.map((k, i) => cone(k.clone().add(V(0, 0.34, -0.05)), wrist.clone().add(V((i - 1.5) * 0.17, 0.45, 0.1)), 0.075, 0.1))
  const fingers = F.map((f) => ({
    s: [0, 1, 2, 3].map((i) => cone(f.p[i], f.p[i + 1], f.r[i] * 0.8, f.r[i + 1] * 0.86)),
    j: f.p.slice(0, 4).map((p, i) => ({ p, r: f.r[i] * 1.07 })),
  }))
  // veins wander from the wrist over the back of the hand and up the arm
  const veins = []
  const walk = (a, b, n, r, seed) => {
    let q = a.clone()
    for (let i = 1; i <= n; i++) {
      const e = a.clone().lerp(b, i / n)
      if (i < n) { e.x += (hash(seed, i, 1) - 0.5) * 0.42; e.y += (hash(seed, i, 2) - 0.5) * 0.1 }
      veins.push(cone(q, e, r, r * 0.92)); q = e
    }
  }
  walk(wrist.clone().add(V(-0.2, 0.5, 0.2)), knuck[0].clone().lerp(knuck[1], 0.5).add(V(0, 0.33, 0.02)), 7, 0.05, 3)
  walk(wrist.clone().add(V(0.2, 0.5, 0.2)), knuck[2].clone().lerp(knuck[3], 0.4).add(V(0, 0.32, 0.02)), 7, 0.048, 9)
  walk(wrist.clone().add(V(-0.2, 0.5, 0.2)), elbow.clone().add(V(-0.5, 0.4, 0.45)), 12, 0.055, 14)
  walk(wrist.clone().add(V(0.25, 0.45, 0.25)), elbow.clone().add(V(0.5, 0.4, 0.45)), 12, 0.05, 21)
  const joints = fingers.flatMap((f) => f.j)

  function base(x, y, z) {
    let d = 1e9
    for (const c of palm) d = smin(d, ev(c, x, y, z), 0.42)
    for (const c of tendons) d = smin(d, ev(c, x, y, z), 0.16)
    let m = 1e9
    for (const f of fingers) {
      let e = 1e9
      for (const c of f.s) e = smin(e, ev(c, x, y, z), 0.1)
      for (const j of f.j) e = smin(e, Math.hypot(x - j.p.x, y - j.p.y, z - j.p.z) - j.r, 0.16)
      if (e < m) m = e
    }
    return smin(d, m, 0.3)
  }
  function sdf(x, y, z) {
    let d = base(x, y, z)
    if (d > 0.35) return d
    let v = 1e9
    for (const c of veins) { const q = ev(c, x, y, z); if (q < v) v = q }
    d = smin(d, v, 0.09)
    // knuckle creases, then loose lumpy skin
    for (const j of joints) {
      const dy = y - j.p.y, dz = z - j.p.z, r = Math.hypot(x - j.p.x, dy, dz)
      if (r < j.r * 2) d += 0.011 * Math.sin((dy * 0.8 - dz * 0.9) * 34 + vnoise(x * 5, y * 5, z * 5) * 5) * (1 - r / (j.r * 2))
    }
    return d + (vnoise(x * 3.1, y * 3.1, z * 3.1) - 0.5) * 0.075 + (vnoise(x * 9, y * 9, z * 9) - 0.5) * 0.012
  }

  const { pos, idx } = surfaceNets(V(-4, 0.9, -8.6), V(4, 11.9, 2.3), cell, { base, sdf })

  // smooth normals from the field, skin colour painted per vertex
  const geo = new THREE.BufferGeometry(), n = pos.length / 3, nor = new Float32Array(n * 3), col = new Float32Array(n * 3), e = 0.012
  const pale = new THREE.Color(0.74, 0.64, 0.53), bruise = new THREE.Color(0.42, 0.15, 0.14), vein = new THREE.Color(0.20, 0.25, 0.31), dirt = new THREE.Color(0.075, 0.05, 0.04), c = new THREE.Color()
  for (let i = 0; i < n; i++) {
    const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2]
    const a = sdf(x + e, y, z) - sdf(x - e, y, z), b = sdf(x, y + e, z) - sdf(x, y - e, z), d = sdf(x, y, z + e) - sdf(x, y, z - e), l = Math.hypot(a, b, d) || 1
    nor.set([a / l, b / l, d / l], i * 3)
    c.copy(pale)
    let v = 1e9
    for (const s of veins) { const q = ev(s, x, y, z); if (q < v) v = q }
    c.lerp(vein, 0.62 * Math.max(0, 1 - Math.max(v, 0) / 0.13))
    let k = 0
    for (const j of joints) k = Math.max(k, 1 - Math.hypot(x - j.p.x, y - j.p.y, z - j.p.z) / (j.r * 1.75))
    c.lerp(bruise, Math.min(1, k * 0.95 * (0.55 + 0.6 * vnoise(x * 4, y * 4, z * 4))))
    let t = 0
    for (const f of F) t = Math.max(t, 1 - Math.hypot(x - f.p[4].x, y - f.p[4].y, z - f.p[4].z) / 1.05)
    c.lerp(dirt, Math.pow(t, 1.2) * 0.9)
    c.multiplyScalar(0.72 + 0.5 * vnoise(x * 2.3 + 9, y * 2.3, z * 2.3))
    col.set([c.r, c.g, c.b], i * 3)
  }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3))
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3))
  geo.setIndex(idx)

  // long, split, human nails
  const nails = F.map(nail)
  return { geo, nails, tris: idx.length / 3 }
}

// f = { p: five joints ending at the tip, r: their radii }
export function nail(f) {
  const a = f.p[3], b = f.p[4], d = b.clone().sub(a).normalize(), prev = a.clone().sub(f.p[2]).normalize()
  const out = prev.clone().sub(d.clone().multiplyScalar(prev.dot(d)))
  if (out.length() < 0.05) out.set(0, 0.3, 1)
  out.normalize()
  const side = d.clone().cross(out).normalize(), R = f.r[4], L = R * 4.6, W = R * 0.98
  const G = new THREE.PlaneGeometry(1, 1, 18, 26), P = G.attributes.position
  for (let i = 0; i < P.count; i++) {
    const u = P.getX(i) * 2, w = P.getY(i) + 0.5, jag = w > 0.97 ? (hash(i, R * 99, 2) - 0.5) * 0.16 : 0
    const q = b.clone().addScaledVector(d, (w - 0.36) * L + jag * L * 0.35).addScaledVector(side, u * W * (1 - 0.5 * Math.pow(w, 2.6)))
      .addScaledVector(out, R * 1.13 - u * u * W * 0.55 - Math.pow(Math.max(0, w - 0.3), 2) * L * 0.28 + 0.008 * Math.sin(u * 26))
    P.setXYZ(i, q.x, q.y, q.z)
  }
  G.computeVertexNormals()
  return G
}
