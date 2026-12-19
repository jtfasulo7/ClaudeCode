// Distance-field helpers and the mesher used for everything that is flesh.
const mix = (a, b, t) => a + (b - a) * t
export const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25 }
export const smax = (a, b, k) => -smin(-a, -b, k)
export const hash = (x, y, z) => { const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return n - Math.floor(n) }
export function vnoise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z)
  let f = x - i, g = y - j, h = z - k
  f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); h = h * h * (3 - 2 * h)
  return mix(
    mix(mix(hash(i, j, k), hash(i + 1, j, k), f), mix(hash(i, j + 1, k), hash(i + 1, j + 1, k), f), g),
    mix(mix(hash(i, j, k + 1), hash(i + 1, j, k + 1), f), mix(hash(i, j + 1, k + 1), hash(i + 1, j + 1, k + 1), f), g), h)
}
// capsule with a different radius at each end
export const cone = (a, b, ra, rb, k) => {
  const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z
  return { ax: a.x, ay: a.y, az: a.z, dx, dy, dz, l2: dx * dx + dy * dy + dz * dz || 1e-9, ra, rb, k }
}
export const ev = (c, x, y, z) => {
  const px = x - c.ax, py = y - c.ay, pz = z - c.az
  let t = (px * c.dx + py * c.dy + pz * c.dz) / c.l2
  t = t < 0 ? 0 : t > 1 ? 1 : t
  const qx = px - c.dx * t, qy = py - c.dy * t, qz = pz - c.dz * t
  return Math.sqrt(qx * qx + qy * qy + qz * qz) - (c.ra + (c.rb - c.ra) * t)
}

// Surface nets, evaluated only in blocks near the surface.
// enter(x,y,z,reach) lets the caller drop far-away parts before a block; onVert runs once per vertex.
export function surfaceNets(mn, mx, cell, { base, sdf, enter, onVert, reach = 0.32 }) {
  const B = 10, h = B * cell / 2, pos = [], idx = [], act = [], vid = new Map()
  const [nx, ny, nz] = ['x', 'y', 'z'].map((a) => Math.ceil((mx[a] - mn[a]) / cell) + 1)
  const g = new Float32Array(nx * ny * nz).fill(9), id = (i, j, k) => i + nx * (j + ny * k), off = [1, nx, nx * ny]
  const each = (i, j, k, fn) => {
    for (let c = k; c < Math.min(k + B, nz); c++) for (let b = j; b < Math.min(j + B, ny); b++) for (let a = i; a < Math.min(i + B, nx); a++) fn(a, b, c)
  }
  const go = (i, j, k) => { const p = [mn.x + i * cell + h, mn.y + j * cell + h, mn.z + k * cell + h]; if (enter) enter(...p, h * 1.75 + cell * 2); return p }
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
    const c = base(...go(i, j, k))
    if (Math.abs(c) > h * 1.75 + reach) { if (c < 0) each(i, j, k, (a, b, q) => { g[id(a, b, q)] = -9 }); continue }
    act.push([i, j, k])
    each(i, j, k, (a, b, q) => { g[id(a, b, q)] = sdf(mn.x + a * cell, mn.y + b * cell, mn.z + q * cell) })
  }
  const vert = (i, j, k) => {
    const key = id(i, j, k)
    let v = vid.get(key)
    if (v !== undefined) return v
    let sx = 0, sy = 0, sz = 0, n = 0
    for (let ax = 0; ax < 3; ax++) for (let u = 0; u < 2; u++) for (let w = 0; w < 2; w++) {
      const o = [0, 0, 0]; o[(ax + 1) % 3] = u; o[(ax + 2) % 3] = w
      const a = id(i + o[0], j + o[1], k + o[2]), A = g[a], C = g[a + off[ax]]
      if ((A < 0) !== (C < 0)) { o[ax] += A / (A - C); sx += o[0]; sy += o[1]; sz += o[2]; n++ }
    }
    v = pos.length / 3
    const p = [mn.x + (i + sx / n) * cell, mn.y + (j + sy / n) * cell, mn.z + (k + sz / n) * cell]
    pos.push(...p); vid.set(key, v)
    if (onVert) onVert(...p)
    return v
  }
  for (const [bi, bj, bk] of act) {
    go(bi, bj, bk)
    each(bi, bj, bk, (i, j, k) => {
      if (!i || !j || !k || i >= nx - 1 || j >= ny - 1 || k >= nz - 1) return
      const a = id(i, j, k), A = g[a]
      for (let ax = 0; ax < 3; ax++) {
        if ((A < 0) === (g[a + off[ax]] < 0)) continue
        const e = [0, 0, 0], f = [0, 0, 0]; e[(ax + 1) % 3] = 1; f[(ax + 2) % 3] = 1
        const q = [vert(i, j, k), vert(i - e[0], j - e[1], k - e[2]), vert(i - e[0] - f[0], j - e[1] - f[1], k - e[2] - f[2]), vert(i - f[0], j - f[1], k - f[2])]
        if (A < 0) idx.push(q[0], q[1], q[2], q[0], q[2], q[3]); else idx.push(q[0], q[2], q[1], q[0], q[3], q[2])
      }
    })
  }
  return { pos, idx }
}
