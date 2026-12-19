// One entry per still: camera, light and fog.
import * as THREE from 'three'
import { makeStage, v3 } from './stage.js'
import { buildSet } from './set.js'
import { buildHand } from './hand.js'
import { buildCreature, HEAD } from './creature.js'
import { rnd } from './paper.js'

const off = (f, x, u) => HEAD.c.clone().addScaledVector(HEAD.f, f).addScaledVector(HEAD.x, x).addScaledVector(HEAD.u, u).toArray()
const CAMS = {
  hand: { fov: 39, eye: [0.5, 14.2, 14.2], at: [0.1, 2.25, -0.6], focus: [0.35, 1.9, 0.5], aperture: 0.21, exposure: 0.85 },
  creature: { fov: 48, eye: [0.6, 5.2, 32], at: [0, 11.2, -4], focus: [0.3, 13, 0], aperture: 0.16, exposure: 0.95 },
  face: { fov: 30, eye: off(9.5, 1.1, -0.9), at: off(0, 0, -0.1), focus: off(1.0, 0, 0), aperture: 0.1, exposure: 0.62 },
}

const shopLight = (st) => {
  st.spot('#ffe2ae', 24, [2.9, 2.4, 2.2], [-0.2, 0.5, -0.6], 1.0, 0.25)
  st.spot('#ff2a12', 22, [-1.85, 0.75, 5.5], [-1.75, 0, 6.8], 1.1, 0.2)
  const fill = new THREE.PointLight('#bfffe0', 8, 7, 1.4); fill.position.set(-0.6, 2.3, -0.9); st.S.add(fill)
  st.fog(-1.85, 0.5, 5.6, 2.4, '#ff2b14', 0.22)
}

function handShot(st, draft) {
  const { S, add, skin, spot, fog } = st, hb = buildHand(draft ? 0.045 : 0.03)
  add(hb.geo, skin)
  for (const g of hb.nails) add(g, new THREE.MeshPhysicalMaterial({ color: '#57492f', roughness: 0.35, clearcoat: 0.6, side: THREE.DoubleSide }))
  spot('#ffcf90', 15, [0.1, 0.3, 2.1], [0.1, 4.8, -1.0], 1.0, 0.3, 0.7, 0.9)
  spot('#a3bdd0', 120, [-6, 17, -11], [0, 4.5, -1.5], 0.6, 0.5, 0.8)
  S.add(new THREE.HemisphereLight('#34495c', '#1a120c', 0.75))
  // thick desert fog: banks behind and around the shop, some of it pouring in over the walls
  for (let i = 0; i < 46; i++) fog(-11 + rnd() * 22, 0.5 + rnd() * 5, -5 - rnd() * 8, 7 + rnd() * 7, '#5f7c8e', 0.2)
  for (let i = 0; i < 34; i++) fog(-7 + rnd() * 14, 0.3 + rnd() * 0.9, 3.3 + rnd() * 4, 3.5 + rnd() * 4, '#6a8291', 0.24)
  for (const s of [-1, 1]) for (let i = 0; i < 12; i++) fog(s * (4.4 + rnd() * 2), 0.5 + rnd() * 2.4, -4 + rnd() * 7, 3 + rnd() * 3, '#6a8291', 0.24)
  for (let i = 0; i < 12; i++) fog(-3 + rnd() * 6, 2.6 + rnd() * 1.7, -2.4 + rnd() * 3, 3 + rnd() * 2, '#ffcf95', 0.07)
  return hb.tris
}

function creatureShot(st, draft, shot, eye) {
  const { S, add, P, T, skin, headSkin, spot, fog } = st, { group, tris } = buildCreature({ skin, headSkin, draft })
  S.add(group)
  for (const e of group.userData.eyes) e.lookAt(v3(eye))
  // desert: more ground, torn-paper mesas, a paper moon
  const far = add(new THREE.PlaneGeometry(200, 120), P('#3a342c'), 0, -0.03, -30); far.rotation.x = -Math.PI / 2
  for (const [z, h, c] of [[-24, 3.2, '#2a2f33'], [-32, 6, '#343c42']]) for (const [dz, dy, col] of [[0, 0, c]]) {
    const s = new THREE.Shape(); s.moveTo(-45, -1)
    for (let x = -45; x <= 45; x += 0.5) s.lineTo(x, h * (0.45 + 0.55 * Math.min(1, Math.max(0, Math.sin(x * 0.21 + z) * 2.4))) + Math.sin(x * 7.3 + z) * 0.09 + dy)
    s.lineTo(45, -1); add(new THREE.ShapeGeometry(s), P(col), 0, 0, z + dz)
  }
  const moon = new THREE.Mesh(new THREE.CircleGeometry(10.5, 90), new THREE.MeshBasicMaterial({ fog: false, map: T(512, 512, (x, w) => {
    x.fillStyle = '#7d8c90'; x.fillRect(0, 0, w, w); for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(50,62,70,${rnd() * 0.16})`; x.beginPath(); x.arc(rnd() * w, rnd() * w, 10 + rnd() * 60, 0, 7); x.fill() }
  }) }))
  moon.position.set(1.6, 26.5, -38); S.add(moon)
  fog(1.4, 26, -37, 50, '#86a2b0', 0.2)

  spot('#dde2d2', 5, [-3.4, 2.7, 4.6], [0.2, 14, -5], 0.85, 0.5, 0.8, 0.5) // shop light climbing the body
  spot('#a9c4d6', 400, [-11, 25, -20], [0, 13, -6], 0.75, 0.6, 0.8)
  spot('#a9c4d6', 330, [12, 24, -18], [0, 12, -5], 0.75, 0.6, 0.8)
  S.add(new THREE.HemisphereLight('#41586b', '#2a1c10', 0.55))
  for (let i = 0; i < 44; i++) fog(-16 + rnd() * 32, 0.5 + rnd() * 5, -12 - rnd() * 12, 9 + rnd() * 9, '#5f7c8e', 0.3)
  for (let i = 0; i < 26; i++) fog(-9 + rnd() * 18, 0.4 + rnd() * 2, -8 + rnd() * 4, 6 + rnd() * 6, '#6a8291', 0.24)
  if (shot === 'creature') for (let i = 0; i < 24; i++) fog(-8 + rnd() * 16, 0.2 + rnd() * 0.8, 3.5 + rnd() * 6, 5 + rnd() * 5, '#6a8291', 0.2)
  return tris
}

window.renderStill = async ({ shot = 'hand', W = 1080, H = 1920, samples = 64, draft = false, cam = {} } = {}) => {
  const c = { ...CAMS[shot], ...cam }, st = makeStage({ W, H, samples, cam: c, density: { hand: 0.027, creature: 0.013, face: 0.012 }[shot] })
  buildSet(st); shopLight(st)
  const tris = shot === 'hand' ? handShot(st, draft) : creatureShot(st, draft, shot, c.eye)
  await st.finish()
  return { tris }
}
