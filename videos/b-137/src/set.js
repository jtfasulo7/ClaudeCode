// The Lone Star gas station, built from printed cardboard.
import * as THREE from 'three'
import { rnd, cv, tex, grain, card, drawCashier, drawHider } from './paper.js'
import { v3 } from './stage.js'

const v2 = (p) => new THREE.Vector2(...p)

export function buildSet({ S, add, box, P, T, printed, bump }) {
  // ---- ground: painted cardboard
  const ground = add(new THREE.PlaneGeometry(40, 40), printed(T(1400, 1400, (x, w, h) => {
    x.fillStyle = '#4a4844'; x.fillRect(0, 0, w, h)
    for (let i = 0; i < 70; i++) { x.fillStyle = `rgba(${rnd() > 0.5 ? '20,18,16' : '110,104,94'},.07)`; x.beginPath(); x.ellipse(rnd() * w, rnd() * h, 30 + rnd() * 150, 12 + rnd() * 50, rnd() * 3, 0, 7); x.fill() }
    x.strokeStyle = '#b8a468'; x.lineWidth = 9
    for (const a of [420, 610, 800, 990]) { x.beginPath(); x.moveTo(a, 905); x.lineTo(a + 3, 1090); x.stroke() }
  }), { roughness: 0.62 }))
  ground.rotation.x = -Math.PI / 2

  // ---- the shop, a cardboard box with printed walls
  const X = 3.65, ZB = -3, ZF = 2.5, HH = 2.5, th = 0.13
  const floor = add(new THREE.PlaneGeometry(X * 2, ZF - ZB), printed(T(1024, 800, (x, w, h) => {
    const n = 13
    for (let i = 0; i < n; i++) for (let j = 0; j < 10; j++) { x.fillStyle = (i + j) % 2 ? '#cfc3a4' : '#86493d'; x.fillRect(i * w / n, j * h / 10, w / n + 1, h / 10 + 1) }
    x.strokeStyle = 'rgba(40,25,15,.35)'; x.lineWidth = 2; for (let i = 0; i < n; i++) x.strokeRect(i * w / n, -5, w / n, h + 10)
  }), { roughness: 0.75 }), 0, 0.02, (ZF + ZB) / 2)
  floor.rotation.x = -Math.PI / 2
  const kraft = P('#a9825a')
  const edge = new THREE.MeshStandardMaterial({ roughness: 0.95, map: T(1024, 32, (x, w, h) => {
    x.fillStyle = '#b48a5c'; x.fillRect(0, 0, w, h); x.strokeStyle = '#5b3d22'; x.lineWidth = 3.5; x.beginPath()
    for (let i = 0; i < w; i++) { const y = 16 + Math.sin(i * 0.16) * 11; i ? x.lineTo(i, y) : x.moveTo(i, y) }
    x.stroke(); x.fillStyle = '#d4b083'; x.fillRect(0, 0, w, 4); x.fillRect(0, 28, w, 4)
  }) })
  const inner = printed(T(1400, 520, (x, w, h) => { x.fillStyle = '#b7b698'; x.fillRect(0, 0, w, h); x.fillStyle = '#7d3a30'; x.fillRect(0, h * 0.55, w, 18); x.fillStyle = '#8f9179'; x.fillRect(0, h * 0.585, w, h) }))
  const midZ = (ZF + ZB) / 2
  add(box(X * 2 + th * 2, HH, th), [kraft, kraft, edge, kraft, inner, kraft], 0, HH / 2, ZB - th / 2)
  add(box(th, HH, ZF - ZB), [inner, kraft, edge, kraft, kraft, kraft], -X - th / 2, HH / 2, midZ)
  add(box(th, HH, ZF - ZB), [kraft, inner, edge, kraft, kraft, kraft], X + th / 2, HH / 2, midZ)
  const front = new THREE.Shape([[-X - th, 0], [X + th, 0], [X + th, 1.95], [-X - th, 1.95]].map(v2))
  for (const [a, b, c, d] of [[-3.4, 0.45, -1.95, 1.5], [-1.75, 0.45, -0.35, 1.5], [-0.1, 0.02, 0.95, 1.55], [1.2, 0.45, 3.4, 1.5]]) front.holes.push(new THREE.Path([[a, b], [c, b], [c, d], [a, d]].map(v2)))
  add(new THREE.ExtrudeGeometry(front, { depth: th, bevelEnabled: false }), P('#c9c2a6'), 0, 0, ZF)
  const sign = printed(T(1600, 170, (x, w, h) => {
    x.fillStyle = '#8d2c22'; x.fillRect(0, 0, w, h); x.fillStyle = '#e9dcb8'; x.fillRect(0, 0, w, 10); x.fillRect(0, h - 10, w, 10)
    x.font = 'bold 80px Georgia'; x.textAlign = 'center'; x.fillText('LONE STAR GAS & GROCERY', w / 2, 113)
  }))
  add(box(X * 2 + 0.4, 0.62, 0.08), [kraft, kraft, edge, kraft, sign, kraft], 0, 1.78, ZF + 0.2)

  // torn strip of roof still glued to the walls: white torn fibre under the printed sheet (shape y = -z)
  const tornRing = (o, amp, y, m) => {
    const sh = new THREE.Shape([[-X - 0.3, -ZF - 0.25], [X + 0.3, -ZF - 0.25], [X + 0.3, -ZB + 0.25], [-X - 0.3, -ZB + 0.25]].map(v2)), a = []
    const L = [[-X + o, -ZF + 0.02], [X - o, -ZF + 0.02], [X - o, -ZB - o * 0.4], [-X + o, -ZB - o * 0.4]]
    for (let i = 0; i < 4; i++) {
      const p = L[i], q = L[(i + 1) % 4], n = i % 2 ? 34 : 44, dx = [0, -1, 0, 1][i], dy = [0.35, 0, -1, 0][i]
      for (let j = 0; j < n; j++) { const t = j / n, r = (rnd() - 0.35) * amp * (rnd() > 0.85 ? 2.4 : 1); a.push(new THREE.Vector2(p[0] + (q[0] - p[0]) * t + dx * r, p[1] + (q[1] - p[1]) * t + dy * r)) }
    }
    sh.holes.push(new THREE.Path(a))
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.035, bevelEnabled: false }); g.rotateX(-Math.PI / 2)
    return add(g, m, 0, y, 0)
  }
  tornRing(0.24, 0.3, HH, P('#e8dfca')); tornRing(0.1, 0.24, HH + 0.04, P('#5d6660'))

  // the rest of the roof, curled up off the back wall like a tin lid
  const lid = (off, len, m) => {
    const nu = 90, nv = 60, g = new THREE.PlaneGeometry(1, 1, nu, nv), p = g.attributes.position, e = Array.from({ length: nu + 1 }, () => rnd())
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i), v = p.getY(i) + 0.5, l = len * (1 + 0.05 * Math.sin(u * 9)) + (e[Math.round((u + 0.5) * nu)] - 0.5) * 0.42
      const s = v * l, a0 = 1.05 + 0.12 * Math.sin(u * 5), n = 24
      let y = 0, z = 0, A = a0
      for (let j = 0; j < n; j++) { const q = s * (j + 0.5) / n; A = a0 + q * (0.12 + 0.30 * q / l); y += Math.sin(A) * s / n; z -= Math.cos(A) * s / n }
      p.setXYZ(i, u * (X * 2 + 0.6), HH + 0.06 + y + off * Math.cos(A), ZB - 0.1 + z + off * Math.sin(A) + Math.sin(u * 14 + v * 5) * 0.05)
    }
    g.computeVertexNormals()
    return add(g, m)
  }
  lid(0.05, 4.1, printed(T(1200, 800, (x, w, h) => {
    x.fillStyle = '#6e5238'; x.fillRect(0, 0, w, h)
    for (let i = 0; i < w; i += 13) { x.fillStyle = `rgba(70,44,22,${0.1 + rnd() * 0.14})`; x.fillRect(i, 0, 5, h) }
    for (let i = 0; i < 26; i++) { x.fillStyle = 'rgba(190,176,150,.4)'; x.beginPath(); x.ellipse(rnd() * w, rnd() * h, 20 + rnd() * 70, 8 + rnd() * 22, rnd() * 3, 0, 7); x.fill() }
  }), { side: THREE.DoubleSide }))
  lid(-0.03, 4.0, P('#59615c'))

  // ---- drink coolers: the one light that still works
  for (let i = 0; i < 5; i++) {
    const x = -2.95 + i * 1.18
    add(box(1.1, 1.95, 0.42), P('#58666b'), x, 0.98, ZB + 0.22)
    const t = T(220, 390, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#f2fff2'); g.addColorStop(1, '#a8d6c4'); c.fillStyle = g; c.fillRect(0, 0, w, h)
      const pal = ['#c23c2c', '#2f7f4e', '#d8a52c', '#2d5fa0', '#e8e2d0', '#7a3a8a']
      for (let r = 0; r < 5; r++) {
        for (let k = 0; k < 9; k++) { c.fillStyle = pal[Math.floor(rnd() * 6)]; c.fillRect(9 + k * 23, 18 + r * 75, 17, 48); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(11 + k * 23, 30 + r * 75, 13, 9) }
        c.fillStyle = '#5a6d6a'; c.fillRect(0, 68 + r * 75, w, 6)
      }
    })
    add(new THREE.PlaneGeometry(0.94, 1.72), new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: '#d8fff0', emissiveIntensity: 0.34, roughness: 0.35 }), x, 1.0, ZB + 0.436)
  }

  // ---- aisles and paper cans, some already on the floor
  const cols = ['#b8392b', '#2f7f4e', '#d29a2a', '#2d5fa0', '#d9d0b8', '#74408a', '#c8662a'].map((c) => new THREE.Color(c)), spots = []
  for (const sx of [-2.75, -1.45]) {
    for (let l = 0; l < 3; l++) {
      add(box(0.62, 0.05, 2.5), P('#8f8872'), sx, 0.32 + l * 0.42, -0.75)
      for (let j = 0; j < 15; j++) for (const q of [-0.17, 0.15]) if (rnd() > 0.12) spots.push([sx + q, 0.35 + l * 0.42, -1.9 + j * 0.165, rnd(), 0])
    }
    add(box(0.05, 1.3, 2.5), P('#766f5c'), sx, 0.65, -0.75)
  }
  for (let i = 0; i < 38; i++) spots.push([-3.2 + rnd() * 4.6, 0.085, -1.2 + rnd() * 3.3, rnd(), 1])
  const can = new THREE.CylinderGeometry(0.062, 0.062, 0.24, 14); can.translate(0, 0.12, 0)
  const cans = new THREE.InstancedMesh(can, new THREE.MeshStandardMaterial({ roughness: 0.7, bumpMap: bump, bumpScale: 0.5 }), spots.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion()
  spots.forEach((p, i) => {
    Q.setFromEuler(p[4] ? new THREE.Euler(Math.PI / 2, 0, p[3] * 6) : new THREE.Euler(0, p[3] * 3, (p[3] - 0.5) * 0.12))
    M.compose(v3(p.slice(0, 3)), Q, v3([1, 1, 1])); cans.setMatrixAt(i, M); cans.setColorAt(i, cols[Math.floor(p[3] * 6.99)])
  })
  cans.castShadow = cans.receiveShadow = true; S.add(cans)

  // ---- counter, register, the two men
  add(box(2.75, 0.78, 0.6), P('#7c5638'), 1.95, 0.39, 1.15); add(box(2.9, 0.07, 0.74), P('#c9b48a'), 1.95, 0.81, 1.15)
  const reg = new THREE.Group(); add(box(0.5, 0.2, 0.42), P('#4b4a48'), 0, 0.1, 0, reg)
  add(box(0.4, 0.28, 0.06), P('#3a3a3a'), 0, 0.36, -0.08, reg).rotation.x = -0.3
  reg.position.set(2.75, 0.84, 1.12); reg.rotation.y = -0.25; S.add(reg)
  for (let i = 0; i < 9; i++) add(box(0.11, 0.02, 0.2), P(['#d8b23a', '#c23c2c', '#3b7fb0'][i % 3]), 1.0 + i * 0.16, 0.86, 1.3).rotation.y = (rnd() - 0.5) * 0.5
  const dale = card(drawCashier, 1024, 1500, 2.15, bump); dale.position.set(0.62, 0.05, -0.1); dale.rotation.set(-0.42, 0.04, 0.035); S.add(dale)
  const man = card(drawHider, 700, 800, 1.2, bump); man.position.set(-0.72, 0.05, -0.12); man.rotation.set(-0.42, 0.1, 0); S.add(man)

  // ---- forecourt: the pump still running, the truck with its tail lights on
  const pump = new THREE.Group()
  add(box(0.5, 1.25, 0.36), P('#a83b2c'), 0, 0.62, 0, pump); add(box(0.56, 0.14, 0.42), P('#e6dcc0'), 0, 1.31, 0, pump)
  pump.position.set(-0.3, 0, 4.6); S.add(pump)
  const tr = new THREE.Group(), tb = P('#3d5c63')
  add(box(1.25, 0.42, 3), tb, 0, 0.5, 0, tr); add(box(1.15, 0.5, 1.05), tb, 0, 0.95, 0.35, tr)
  add(box(1.17, 0.3, 0.8), P('#131a1d', { roughness: 0.3 }), 0, 1.0, 0.35, tr); add(box(1.02, 0.06, 1.2), P('#20282b'), 0, 0.73, -0.85, tr)
  for (const a of [-0.6, 0.6]) for (const b of [-0.95, 0.95]) add(new THREE.CylinderGeometry(0.28, 0.28, 0.2, 20), P('#191716'), a, 0.28, b, tr).rotation.z = Math.PI / 2
  for (const a of [-0.5, 0.5]) add(box(0.2, 0.16, 0.05), new THREE.MeshStandardMaterial({ color: '#400', emissive: '#ff2410', emissiveIntensity: 7 }), a, 0.56, -1.52, tr)
  tr.position.set(-1.95, 0, 4.1); tr.scale.setScalar(0.82); tr.rotation.y = Math.PI - 0.1; S.add(tr)
  add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-0.5, 0.95, 4.7], [-0.75, 0.35, 5.0], [-1.1, 0.25, 4.85], [-1.38, 0.5, 4.7]].map(v3)), 30, 0.03, 8), P('#111'))


  // torn scraps of roof still falling
  for (let i = 0; i < 46; i++) {
    const g = new THREE.CircleGeometry(0.05 + rnd() * 0.13, 5), p = g.attributes.position
    for (let j = 1; j < p.count; j++) p.setXYZ(j, p.getX(j) * (0.5 + rnd()), p.getY(j) * (0.5 + rnd()), (rnd() - 0.5) * 0.05)
    g.computeVertexNormals()
    const sx = -3.3 + rnd() * 6.6, clear = (sx > -1.4 && sx < 1.3) || sx > 2.2 // keep both men unobstructed
    if (clear) continue
    add(g, P(rnd() > 0.45 ? '#e8dfca' : rnd() > 0.5 ? '#59615c' : '#a9825a'), sx, 0.9 + rnd() * 4.6, -2 + rnd() * 4.3).rotation.set(rnd() * 6, rnd() * 6, rnd() * 6)
  }

}
