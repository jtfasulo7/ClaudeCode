import * as THREE from 'three';
import {Build, put, type V3} from '../engine/kit';
import {type Shot} from '../engine/Stage';
import {M, mix, rng, smooth, TAU} from '../engine/surfaces';
import {lerp} from '../bluetooth/rooms';
import {mesh, pl, tiled, TOWARD_US} from '../props';
import {BLUE, fly, type Room} from '../phone/time';
import {along, BLUEB, HANDLE, loc, makeCar, marbles, onVest, ORANGE, person, PILLAR, spark, STAND, tree, YAW, type Person} from './parts';
import {FIST_L} from '../charger/parts';
import {T} from './time';

/** Straight cuts inside one set: each entry is [start, camera keys]. */
export const cams = (list: [number, Parameters<typeof fly>[0], Partial<Shot>?][]) => { const c = list.map(([a, k, x]) => [a, fly(k, {env: 0.85, ...x})] as const); return (t: number) => { let i = 0; while (i + 1 < c.length && t >= c[i + 1][0]) i++; return c[i][1](t); }; };
const HANG = (s: number) => new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI, (s * Math.PI) / 2, 0));
export const hang = (m: Person, s: 1 | -1, t = 0) => { const a = s > 0 ? m.L : m.R; a.curl([0.2, 0.25, 0.28, 0.3, 0.32]); return a.set([s * 2.35, -7.75 + 0.03 * Math.sin(t * 1.7), 0.35], HANG(s), [s * 0.7, -0.5, -0.6], 0.5); };
export const out = (m: Person, p: V3): V3 => { m.g.updateMatrix(); const v = new THREE.Vector3(...p).applyMatrix4(m.g.matrix); return [v.x, v.y, v.z]; };
/** Getting out of the driver's seat: 0 sitting at the wheel, 1 turned with both feet on the ground, 2 standing clear of the door. */
export const exit = (m: Person, u: number, [ex, ez, sx, tw] = [0.6, 10.6, 2.4, 0.25]) => {
  const a = smooth(0, 1, u), b = smooth(1, 2, u), th = mix(mix(-Math.PI / 2, tw, a), 0.9, b), p = lerp(lerp([2.9, 12.35, 3.75], [sx, 12.3, 5.9], a), [ex, STAND, ez], b); p[1] = mix(12.32, STAND, smooth(1.25, 2, u)); m.g.position.set(...p); m.g.rotation.y = th;
  ([-1, 1] as const).forEach((s, i) => { const f = smooth(0.1 + 0.2 * (1 - i), 0.8 + 0.2 * (1 - i), u), q = smooth(1.05 + 0.4 * i, 1.6 + 0.4 * i, u), sit: V3 = [-2.7, 3.9, 3.75 + s * 0.8], gr: V3 = [sx + s * 0.95, 0.75, 10.1], st: V3 = [ex + Math.cos(0.9) * s * 0.85, 0.75, ez - Math.sin(0.9) * s * 0.85], w = lerp(lerp(sit, gr, f), st, q); w[1] += 1.7 * Math.sin(f * Math.PI) + 0.7 * Math.sin(q * Math.PI); m.legs[i](loc(m, w)); });
};

export const street = (): Room => {
  const g = new THREE.Group(), R = rng(3), car = makeCar('#d9483b'), me = person(); g.add(car.g, me.g);
  { const b = new Build(3), conc = pl('#cfc9bd', 0.95), snow = pl('#f7faff', 0.9), hedge = pl('#4e7a4c', 0.95), wood = tiled(M.wood(), 1.2, 0.6, '#f0e4cc'), br = pl('#b5674a', 0.9);
    mesh(g, new THREE.PlaneGeometry(260, 220), pl('#9fb483', 0.98), [0, -0.12, 0], [-Math.PI / 2, 0, 0]); for (let i = -2; i < 3; i++) for (let j = 0; j < 4; j++) b.box(conc, 15.7, 0.3, 11.7, [i * 16, -0.15, -12 + j * 12], [0, 0, 0], 0.08);
    for (let i = 0; i < 46; i++) { const a = R() * TAU, r = 40 + R() * 40, s = 2 + R() * 5; b.add(snow, new THREE.SphereGeometry(1, 20, 12), [Math.cos(a) * r - 10, -0.1, Math.sin(a) * r * 0.8], [0, R() * 3, 0], [s * 1.7, 0.45, s]); }
    // hedge and picket fence along the end of the drive (toward -x), and behind it
    for (const [x, z, ry, n] of [[-44, -30, Math.PI / 2, 13], [-40, -22, 0, 4]] as const) for (let i = 0; i < n; i++) { const p: V3 = ry ? [x, 3.2, z + i * 6] : [x + i * 6, 3.2, z]; if (ry && p[2] > -14 && p[2] < 40) continue; b.box(hedge, 6.2, 6.4, 4, p, [0, ry, 0], 1.1); b.box(snow, 6.1, 0.8, 3.9, [p[0], 6.5, p[2]], [0, ry, 0], 0.38); for (let q = 0; q < 16; q++) b.add(hedge, new THREE.SphereGeometry(0.75, 10, 8), [p[0] + (ry ? 1.9 : (R() - 0.5) * 6), 0.8 + R() * 5, p[2] + (ry ? (R() - 0.5) * 6 : 1.9)]); }
    for (let i = 0; i < 42; i++) { const z = -34 + i * 1.9; if (z > -12 && z < 36) continue; b.box(wood, 0.3, 5, 1.2, [-39, 2.5, z], [0, 0, 0], 0.08); b.add(wood, new THREE.ConeGeometry(0.62, 0.8, 4), [-39, 5.35, z], [0, Math.PI / 4, 0], [0.4, 1, 1]); } for (const y of [1.4, 3.8]) for (const [z, l] of [[-23.5, 23], [40.2, 8.6]]) b.box(wood, 0.3, 0.5, l, [-39.3, y, z]); b.box(conc, 40, 0.3, 29, [-57, -0.16, 3], [0, 0, 0], 0.08);
    // the house behind the car
    const wall = pl('#f1c88a', 0.95), trim = pl('#fbf6ea', 0.7), roof = pl('#7d4a3c', 0.9), win = pl('#a9d2ea', 0.12, {emissive: '#8fc3e6', emissiveIntensity: 0.25}); b.box(wall, 78, 27, 6, [6, 13.5, -29]); for (let i = 0; i < 15; i++) b.box(pl('#eabf7f', 0.95), 78, 0.14, 0.2, [6, 1.4 + i * 1.8, -25.95], [0, 0, 0], 0.04); for (let i = 0; i < 7; i++) for (let j = 0; j < 27; j++) b.box(roof, 2.9, 0.5, 2.6, [-33 + j * 3 + (i % 2) * 1.2, 27.4 + i * 1.3, -25 - i * 1.9], [0.6, 0, 0], 0.12); b.box(snow, 80, 0.9, 4, [6, 28.2, -24.6], [0.5, 0, 0], 0.4);
    b.box(trim, 26, 18.6, 0.6, [22, 9.3, -25.8]); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { b.box(pl('#3f7f95', 0.6), 5.6, 3.9, 0.5, [13.2 + i * 5.87, 2.3 + j * 4.3, -25.4], [0, 0, 0], 0.15); b.box(pl('#366f83', 0.6), 4.4, 2.7, 0.3, [13.2 + i * 5.87, 2.3 + j * 4.3, -25.1], [0, 0, 0], 0.1); }
    for (const x of [-20, -4]) { b.box(trim, 9.4, 10.4, 0.6, [x, 14, -25.8]); b.box(win, 8, 9, 0.7, [x, 14, -25.7]); b.box(trim, 0.4, 9, 0.9, [x, 14, -25.6]); b.box(trim, 8, 0.4, 0.9, [x, 14, -25.6]); b.box(trim, 10.4, 0.7, 1.8, [x, 8.6, -25.2]); b.box(snow, 10, 0.5, 1.6, [x, 9.1, -25.1], [0, 0, 0], 0.22); for (const s of [-1, 1]) b.box(pl('#3f7f95', 0.7), 2.4, 10.2, 0.4, [x + s * 6.2, 14, -25.7], [0, 0, 0], 0.08); }
    b.box(br, 5, 12, 5, [-24, 38, -34]); // the neighbour's house, far side of the hedge
    b.box(pl('#9cc4c9', 0.95), 14, 26, 60, [-74, 13, 6]); for (let i = 0; i < 6; i++) b.box(roof, 2.6, 0.6, 62, [-66.6 - i * 1.7, 26.6 + i * 1.3, 6], [0, 0, -0.65], 0.12); b.box(snow, 2.6, 0.7, 62, [-66.4, 27.2, 6], [0, 0, -0.65], 0.3); for (const z of [-14, 4, 22]) { b.box(trim, 0.7, 11, 9, [-66.9, 13, z]); b.box(win, 0.8, 9.6, 7.6, [-66.8, 13, z]); b.box(trim, 1, 0.4, 7.6, [-66.6, 13, z]); b.box(trim, 1, 9.6, 0.4, [-66.6, 13, z]); }
    // letterbox, bin, shovel
    g.add(b.done()); tree(g, [-33, 0, -14], 30, 5); tree(g, [-60, 0, 46], 34, 8); tree(g, [-52, 0, -8], 30, 11); }
  // charge: orange on you, blue left in the seat
  const N = 46, mine = marbles(N, ORANGE, 0.17), theirs = marbles(N, BLUEB, 0.17), rest = onVest(N), grid: V3[] = Array.from({length: N}, (_, i) => { const c = i % 8, r = Math.floor(i / 8); return [-0.1 + c * 0.56 + 0.12 * R(), 5.82, 1.6 + r * 0.82 + 0.12 * R()]; }); g.add(mine, theirs); const sp = spark(g, 0.055), sp2 = spark(g, 0.035);
  // the battery costume
  const bat = new THREE.Group(); { const b = new Build(1), k = pl('#1d2026', 0.3, {clearcoat: 1}); b.cyl(k, 2.28, 4.0, [0, -5.3, -0.1], 'y', 64); b.cyl(pl('#d9803a', 0.3, {metalness: 0.5}), 2.28, 2.1, [0, -2.3, -0.1], 'y', 64); b.ring(M.chrome(), 0.8, 2.3, 0.25, [0, -1.2, -0.1], 'y', 64); b.ring(M.chrome(), 0.5, 2.3, 0.25, [0, -7.35, -0.1], 'y', 64); bat.add(b.done()); const gold = pl('#ffc247', 0.35); for (const [w, h] of [[2.0, 0.6], [0.6, 2.0]] as const) mesh(bat, new THREE.CylinderGeometry(2.33, 2.33, h, 40, 1, true, -w / 4.66, w / 2.33), gold, [0, -5.3, -0.1]); } me.g.add(bat);

  const S: V3 = [2.8, STAND, 14.5], tipAt: V3 = [HANDLE[0], HANDLE[1], HANDLE[2] + 0.17];
  const cam = cams([
    [0, [[0, 3.8, 8.7, 9.7, 12.5, 66, 6], [0.45, 3.7, 9.2, 10.4, 18, 64, 6], [1.8, 3.6, 9.6, 10.7, 21, 60, 6]]],
    [T.volts - 0.06, [[1.6, 3.2, 14.0, 13.9, 26, 96, 2], [2.6, 3.2, 13.8, 13.9, 22, 102, 0], [3.6, 3.2, 13.8, 13.9, 20.5, 106, 0]]],
    [T.got - 0.08, [[3.4, 0.9, 10.2, 4, 44, 16, 6], [5.2, 0.9, 10.2, 4, 38, 10, 5]]],
    [T.press - 0.45, [[6.0, 1.4, 6.8, 5.4, 17, 14, 12], [8.0, 1.4, 6.6, 5.4, 14, 8, 15]]],
    [T.slide - 0.04, [[7.9, 1.6, 7.6, 6.2, 25, 4, 18], [9.2, 1.9, 8.2, 6.4, 27, -6, 20], [10.5, 1.9, 8.2, 6.4, 26, -10, 21]]],
    [T.keeps, [[10.3, 1.8, 6.6, 4.0, 18, -6, 26], [11.8, 1.8, 6.4, 4.0, 14.5, 4, 28]]],
    [T.stand - 0.06, [[11.7, 0.9, 10.4, 9.6, 46, 24, 4], [13.6, 0.9, 10.8, 10.2, 40, 30, 3]]],
    [T.lab, [[T.feel - 0.4, 2.8, 10.4, 14, 50, 14, 3], [T.nowhere + 0.6, 2.8, 9.9, 14, 46, 6, 4]]],
    [T.shoes - 0.2, [[T.shoes - 0.2, 2.8, 1.1, 14.9, 15, 24, 8], [T.battery, 2.8, 0.9, 14.9, 13, 16, 7]]],
    [T.battery - 0.08, [[25.2, 2.8, 10.4, 14, 50, 8, 3], [26.7, 2.8, 10.2, 14, 46, -4, 2]]],
    [T.then - 0.08, [[26.6, 3.2, 11.8, 14.3, 47, 74, 4], [28.4, 3.4, 11.5, 13.4, 41, 69, 5]]],
    [T.just - 0.05, [[28.2, 3.9, 8.8, 10.9, 16, 74, 8], [29.7, 3.95, 8.6, 10.1, 12, 66, 9], [31.1, 3.95, 9.0, 10.4, 15, 60, 8]]],
    [T.notcar - 0.1, [[30.9, -16, 7.6, 0.6, 40, -72, 7], [32.6, -16.5, 7.2, 0.3, 36, -78, 6]], {fov: 44}],
    [T.bolt - 0.08, [[32.4, 3.9, 8.7, 9.7, 12, 60, 6], [34.3, 3.9, 8.8, 9.9, 13, 70, 6]]],
    [T.came - 0.1, [[34.1, 3.4, 11.6, 12.5, 34, 74, 4], [35.4, 3.2, 11.8, 12.6, 36, 82, 3]]],
    [T.door - 0.3, [[53.9, 2.3, 10.4, 6.4, 30, 6, 5], [55.4, 2.9, 10.9, 6.8, 26, 12, 5], [56.0, 2.8, 10.9, 7.4, 28, 16, 5], [57.8, 2.0, 11.6, 9.2, 37, 22, 4]]],
    [T.drains - 0.5, [[58.0, 2.1, 12.8, 9, 40, 18, 5], [60.9, 2.0, 12.6, 9, 38, 12, 4]]],
    [T.nospark - 0.1, [[60.7, 3.7, 8.7, 10.2, 12.5, 66, 6], [61.8, 3.7, 8.9, 10.4, 13.5, 62, 6]]],
    [T.car - 0.12, [[61.7, -14, 9.4, 5.6, 50, -62, 7], [62.6, -15.5, 9, 5.4, 46, -67, 6], [64.5, -15.8, 8.8, 5.2, 44, -70, 6]], {fov: 46}]]);
  const day = {sun: [-0.35, 0.62, 0.7] as V3, centre: [-4, 6, 4] as V3, span: 62, probe: [3, 12, 24] as V3, sky: '#cfe3f0', softness: 0.004};
  return {g, day, update: (t, lb) => { const k = (a: number, b: number) => smooth(a, b, t), late = t > 40;
    const seated = (t >= T.got - 0.08 && t < T.lab) || (late && t < T.nospark - 0.1); car.door(seated ? 1.22 : 0); car.lamps(0); car.plate(late ? (t >= T.thank - 0.05 ? 'THANKS' : 'BRR 18K') : t >= T.notcar - 0.1 && t < T.bolt ? 'NOT ME' : 'BRR 18K'); bat.visible = false; me.g.visible = true; me.head.rotation.set(0, 0, 0); sp.set([0, 0, 0], [0, 0, 1], 0, 0); sp2.set([0, 0, 0], [0, 0, 1], 0, 0);
    const hide = (m: THREE.InstancedMesh) => { for (let i = 0; i < N; i++) put(m, i, 0, -50, 0, 0); }; hide(theirs);
    const onMe = (i: number, a = 0): V3 => { const p = rest[i], j = 1 + a * Math.abs(Math.sin(t * 5 + i * 1.7)); return [p[0] * j, p[1] + 0.05 * Math.sin(t * 6 + i), p[2] * j]; };
    if (seated && !late) {
      const drop = 1 - k(T.sit - 0.1, T.sit + 0.22), u = k(T.slide - 0.1, T.slide + 1.5) + k(T.stand - 0.25, T.other - 0.1), bob = t < T.slide ? 0.5 * drop - 0.13 * Math.exp(-Math.max(0, t - T.sit - 0.2) * 5) * Math.sin(Math.max(0, t - T.sit - 0.2) * 14) : 0; exit(me, t < T.stand - 0.3 ? Math.min(u, 1) : u); me.g.position.y += bob; me.g.visible = !(t > T.keeps && t < T.stand - 0.06); me.hair(0.55 * k(T.trade, T.half), t);
      const w = k(T.slide - 0.1, T.slide + 0.5); for (const s of [-1, 1] as const) { const a = s > 0 ? me.L : me.R; if (w < 0.99) { a.set(lerp(loc(me, [-1.75, 9.35, 3.75 + s * 1.6]), [s * 1.15, -5.95, 3.7], w), TOWARD_US, [s * 0.6, -1, 0], 0.6); a.curl([0.5, 0.75, 0.75, 0.78, 0.8].map((q) => q * (1 - 0.6 * w))); } else if (t < T.stand) { a.set([s * 1.15, -5.95, 3.7], TOWARD_US, [s * 0.6, -1, 0], 0.6); a.curl([0.2, 0.3, 0.3, 0.32, 0.35]); } else hang(me, s, t); }
      me.head.rotation.set(0.05 + 0.03 * Math.sin(t * 2), (t < T.slide ? 0.55 * k(T.got, T.got + 0.6) * (1 - k(T.press - 0.4, T.press)) : 0) + 0.06 * Math.sin(t * 1.3), 0.04 * Math.sin(t * 1.7));
      const pop = k(T.press - 0.1, T.press + 0.5); for (let i = 0; i < N; i++) { const h = grid[i], a = T.trade - 0.15 + (i % 11) * 0.07, v = smooth(a, a + 0.55, t), wob = 0.04 * Math.sin(t * 9 + i); put(theirs, i, h[0] - 0.13, h[1] + wob, h[2], pop); const from: V3 = [h[0] + 0.16, h[1] + wob, h[2]], q = lerp(from, out(me, onMe(i, 0.05)), v); q[1] += 1.4 * Math.sin(v * Math.PI); put(mine, i, ...q, me.g.visible || v < 0.99 ? pop : 0); }
      lb("THE SEAT'S HALF", [0.3, 5.2, 6.4], 20, 90, T.half - 0.35, T.stand - 0.1, {color: BLUE}); lb('YOUR HALF', [1.6, 9.4, 12.2], 60, 190, T.stand + 0.55, T.lab - 0.15, {color: '#ffb56b'}); return {...cam(t), speed: 300}; }
    if (seated) {
      const u = 1 + k(T.slide2 - 0.05, T.standing + 0.15); exit(me, u, [-0.3, 11.3, 0.5, 0.95]); const gone = (i: number) => smooth(T.drains + i * 0.035, T.drains + 0.55 + i * 0.035, t); me.hair(1 - k(T.drains + 0.4, T.nospark - 0.4), t); const grip = k(T.hold - 0.45, T.hold + 0.1), bar: V3 = [PILLAR[0] - 0.02, PILLAR[1] + 1.3, PILLAR[2] + 0.12], lb0 = loc(me, bar), sh: V3 = [1.72, -2.6, -0.1], ang = Math.atan2(lb0[0] - sh[0], lb0[2] - sh[2]), wr: V3 = [lb0[0] - Math.sin(ang) * 0.8, lb0[1], lb0[2] - Math.cos(ang) * 0.8];
      const ch = me.L.set(lerp([1.15, -5.95, 3.7], wr, grip), grip > 0.35 ? YAW(ang).multiply(FIST_L) : TOWARD_US, [0.5, -1, 0], 0.75); me.L.curl(lerp([0.2, 0.3, 0.3], [0.75, 0.85, 0.88], grip).concat([0.3 + 0.6 * grip, 0.3 + 0.62 * grip])); if (u < 1.5) { me.R.set(lerp([-1.15, -5.95, 3.7], [-2.35, -7.6, 0.5], smooth(1.1, 1.5, u)), u < 1.3 ? TOWARD_US : HANG(-1), [-0.35, -0.5, -1], 0.7); me.R.curl([0.2, 0.3, 0.3, 0.32, 0.35]); } else hang(me, -1, t);
      me.head.rotation.set(0.04 * Math.sin(t * 2), 0.5 * k(T.hold - 0.3, T.hold + 0.2) * (1 - k(T.slide2, T.slide2 + 0.6)) + 0.45 * k(T.standing, T.drains) + 0.04 * Math.sin(t * 1.4), 0.03 * Math.sin(t * 1.7));
      for (let i = 0; i < N; i++) { const v = gone(i), a = onMe(i, 0.05), q = v < 0.001 ? out(me, a) : v < 0.62 ? out(me, along([a, ...ch!.slice(0, 3)], v / 0.62)) : along([bar, [6.0, 9.1, 7.9], [6.6, 5.4, 8.6], [8.6, 3.2, 8.7], [11.8, 0.3, 8.6]], (v - 0.62) / 0.38); if (v > 0.12 && v < 0.97) { q[0] += 0.42 * Math.cos(i * 2.4); q[1] += 0.42 * Math.sin(i * 2.4); q[2] += 0.25; } put(mine, i, ...q, v > 0.995 ? 0 : 1); }
      return {...cam(t), speed: 300}; }
    // outside, facing the door or facing us
    const face = t > T.lab && t < T.then - 0.08 && t < T.deadly, talk = face; me.g.position.set(...S); me.g.rotation.y = talk ? 0.22 : Math.PI; me.stand(); const L = hang(me, 1, t); void L;
    if (talk) { const isB = t > T.battery + 0.05, step = isB ? Math.sin((t - T.battery) * 9) : 0; hang(me, -1, t); me.hair(1, t); bat.visible = isB; const pp = isB ? 1 + 0.14 * Math.exp(-(t - T.battery) * 6) * Math.cos((t - T.battery) * 22) : 1; bat.scale.set(pp, 1 / pp, pp); if (isB) { me.legs[0]([-0.8, -13.55 + 0.9 * Math.max(0, step), 0.5 * Math.max(0, step)]); me.legs[1]([0.8, -13.55 + 0.9 * Math.max(0, -step), 0.5 * Math.max(0, -step)]); me.g.position.y += 0.12 * Math.abs(step); me.g.rotation.z = 0.04 * step; } else me.g.rotation.z = 0;
      me.head.rotation.set(0.35 * k(T.shoes - 0.5, T.shoes) * (1 - k(T.battery - 0.2, T.battery)) + 0.03 * Math.sin(t * 2), 0.12 * Math.sin(t * 1.6), 0.05 * Math.sin(t * 2.1)); const low = k(T.nowhere - 0.3, T.nowhere + 0.5);
      for (let i = 0; i < N; i++) { const s = i % 2 ? 1 : -1; let p = onMe(i, 0.14); if (i < 22) { const hop = Math.abs(Math.sin(t * 6.5 + i * 0.9)), a = (i / 22) * TAU; p = along([p, [s * 0.95, -6.4, 0.7], [s * 1.35, -10, 0.55], [s * 0.8 + 0.62 * Math.cos(a), -13.4, 0.5 + 1.0 * Math.sin(a)]], low); p[1] += low * 0.75 * hop; } put(mine, i, ...out(me, p), isB ? 0 : 1); }
      lb('RUBBER', [3.9, 0.12, 15.9], 60, -120, T.rubber - 0.1, T.battery - 0.12, {color: '#ffb56b'}); return {...cam(t), speed: 400}; }
    // reaching for the handle: at the very start, before the jump, and at the very end
    me.g.rotation.z = 0; const endT = late, first = t < T.got - 0.08; let gap: number, jerk = 0, on = 1;
    if (first) { jerk = smooth(0.1, 0.42, t); gap = 0.62 + 1.7 * jerk - 0.3 * smooth(0.42, 0.8, t); }
    else if (endT) gap = mix(1.6, 0.0, k(T.nospark - 0.1, T.nospark + 0.25));
    else { const j = k(T.jumps + 0.42, T.jumps + 0.75) * (1 - k(T.notcar, T.notcar + 0.3)); gap = mix(mix(3.4, 2.0, k(T.then, T.door0)), 0.95, k(T.just, T.jumps - 0.2)) + 1.3 * j; }
    const lift = endT ? 0 : first ? 1.2 * jerk : 1.2 * k(T.jumps + 0.42, T.jumps + 0.75) * (1 - k(T.notcar, T.notcar + 0.3)), w: V3 = [tipAt[0] - 0.42, tipAt[1] + 0.35 + lift, tipAt[2] + gap + 1.78]; if (!first || t < T.volts - 0.06) me.g.position.z = w[2] + 3.75;
    me.R.curl([0.55, 0.06, 0.75, 0.8, 0.82]); const ch = me.R.set(loc(me, w), TOWARD_US, [-0.5, -1, 0], 0.55)!, tip = out(me, ch[3]); on = endT ? 0 : 1; me.hair(on * (first ? k(0.02, 0.5) * 0.7 + 0.3 * k(T.volts, T.volts + 0.5) : 1), t);
    const look = first ? k(T.volts - 0.2, T.volts + 0.35) : 0, came = k(T.came - 0.1, T.came + 0.3) * (late ? 0 : 1); me.head.rotation.set(0.18 * (1 - look) + 0.03 * Math.sin(t * 2.3), -1.15 * Math.max(look, came) + 0.05 * Math.sin(t * 1.5), 0.06 * Math.sin(t * 1.9)); if (first && t >= T.volts - 0.06) me.g.position.z += 0.35 * jerk; if (first && t >= T.volts - 0.06) for (const q of [1, -1] as const) { const a = q > 0 ? me.L : me.R; a.set([q * (2.9 + 0.05 * Math.sin(t * 31 + q)), -7.3, 0.5], HANG(q), [q * 0.7, -0.5, -0.6], 0.4); a.curl([0.05, 0.02, 0.02, 0.02, 0.04]); }
    const hot = first ? 1 - k(0.16, 0.26) : t >= T.jumps - 0.02 && t < T.jumps + 0.42 ? 1 : t >= T.bolt - 0.05 && t < T.deadly ? 1 : 0; sp.set(tip, HANDLE, t * 15 + 3, hot); if (!first && !late && t > T.bolt) sp2.set(tip, [HANDLE[0] + 0.7, HANDLE[1], HANDLE[2]], t * 13 + 40, hot);
    for (let i = 0; i < N; i++) { let p = out(me, onMe(i, 0.1)), s = on; const to = [onMe(i), ...ch] as V3[]; if (!first && !late) { const gather = i < 16 ? k(T.just - 0.4 + i * 0.06, T.just + 0.5 + i * 0.06) : 0, flow = t >= T.bolt - 0.1 ? ((t * 0.75 + i / N) % 1) : -1; if (flow >= 0) { p = out(me, along(to, flow)); if (flow > 0.12 && flow < 0.85) { p[0] += 0.4; p[1] += 0.42 * Math.sin(i * 2.4); p[2] += 0.42 * Math.cos(i * 2.4); } s = 1 - smooth(0.97, 1, flow); } else if (gather > 0) { p = out(me, along(to, gather * (0.99 - (i % 8) * 0.02))); const a = i * 2.4; p[0] += Math.cos(a) * 0.2 * gather; p[1] += Math.sin(a) * 0.2 * gather; s = mix(1, 0.8, gather) * (1 - k(T.jumps, T.jumps + 0.2)); } } put(mine, i, ...p, s); }
    if (late && t >= T.car - 0.12) { me.g.position.set(-13, STAND, 11.6); me.g.rotation.y = -1.25; hang(me, -1, t); me.head.rotation.set(0.12 * Math.sin((t - T.thank) * 6) * k(T.thank, T.thank + 0.2), -0.2, 0); const f = (a: number) => k(a, a + 0.06) * (1 - k(a + 0.2, a + 0.3)); car.lamps(f(T.car + 0.05) + f(T.thank - 0.02) + k(T.thank + 0.32, T.thank + 0.4)); car.g.rotation.z = 0.012 * Math.sin((t - T.car) * 14) * Math.exp(-(t - T.car) * 1.5); } else car.g.rotation.z = 0;
    return {...cam(t), speed: 400}; }};
};

