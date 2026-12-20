import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {flowing} from '../engine/fluid';
import {Build, circle, copies, cutPipe, lump, put, route, soft, sweep, type V3} from '../engine/kit';
import {clamp, M, mix, rimmed, rng, smooth, TAU} from '../engine/surfaces';
import {go} from '../timing';
import {S, T, type Station} from './times';

const PX = S.pump, TX = S.tower, MAIN = -3.1, RUN = 4.6, TANK = 25;
/** Spiral casing: the gap widens around the wheel so fast water can slow down and build pressure. */
const spiral = (k: number, R0: number) => Array.from({length: 90}, (_, i) => { const u = i / 89, a = u * TAU, R = R0 + 0.62 * u * k; return new THREE.Vector2(Math.cos(a) * R, Math.sin(a) * R); });

export const pump = (): Station => {
  const group = new THREE.Group(), st = M.steel(), bl = M.blue(), b = new Build(2.5); group.position.x = PX;
  const CY = 1.95, wall = 0.17;
  const casing = (grow: number) => { const s = new THREE.Shape(spiral(1, 1.5 + grow)); return s; };
  const outer = casing(wall), hole = new THREE.Path(spiral(1, 1.5).reverse()); outer.holes.push(hole);
  b.add(bl, new THREE.ExtrudeGeometry(outer, {depth: 1, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, curveSegments: 40}), [0, CY, -1.05]).add(bl, new THREE.ExtrudeGeometry(casing(wall), {depth: 0.14, bevelEnabled: false}), [0, CY, -1.2]);
  spiral(1, 1.5 + wall * 0.5).forEach((p, i) => { if (i % 5 === 2) b.bolt(st, 0.05, [p.x, CY + p.y, -0.02], 'z'); });
  b.flange(bl, st, 0.5, [1.75, RUN - 0.9, -0.55], 'y', 10);
  // Bearing frame, shaft, coupling, guard and finned motor on one bolted base
  b.cyl(bl, 0.62, 0.5, [0, CY, -1.4], 'z', 48, 0.42).cyl(bl, 0.4, 1.3, [0, CY, -2.2], 'z', 48).cyl(st, 0.16, 5, [0, CY, -2.6], 'z', 32); for (let i = 0; i < 8; i++) b.box(bl, 0.06, 0.95, 1.2, [0, CY, -2.2], [0, 0, (i / 8) * Math.PI], 0.02);
  for (const z of [-3.15, -3.55]) { b.cyl(st, 0.38, 0.26, [0, CY, z], 'z', 48); for (let i = 0; i < 8; i++) b.bolt(st, 0.035, [Math.cos((i / 8) * TAU) * 0.28, CY + Math.sin((i / 8) * TAU) * 0.28, z + 0.13], 'z'); }
  for (let i = 0; i < 15; i++) b.add(M.yellow(), new THREE.TorusGeometry(0.55, 0.018, 8, 40), [0, CY, -2.95 - i * 0.06]); for (let i = 0; i < 12; i++) b.box(M.yellow(), 0.03, 0.03, 0.9, [Math.cos((i / 12) * TAU) * 0.55, CY + Math.sin((i / 12) * TAU) * 0.55, -3.37]);
  b.cyl(M.grey(), 0.95, 2.7, [0, CY, -5.3], 'z', 64).cyl(M.grey(), 1.05, 0.2, [0, CY, -3.95], 'z', 64).cyl(M.dark(), 1.0, 0.45, [0, CY, -6.85], 'z', 64, 0.85); for (let i = 0; i < 52; i++) { const a = (i / 52) * TAU; b.box(M.grey(), 0.2, 0.028, 2.35, [Math.cos(a) * 1.02, CY + Math.sin(a) * 1.02, -5.25], [0, 0, a], 0.008); }
  b.box(M.grey(), 0.55, 0.6, 0.8, [1.2, CY + 0.35, -5.2]).cyl(M.rubber(), 0.1, 0.5, [1.2, CY - 0.2, -5.2], 'y', 20); for (const y of [0.15, 0.55]) for (const z of [-4.9, -5.5]) b.bolt(st, 0.025, [1.48, CY + y, z], 'x');
  b.box(M.dark(), 3.2, 0.28, 8, [0, 0.16, -3.4]).box(M.concrete(), 4.2, 0.5, 9, [0, -0.2, -3.4]); for (const x of [-0.9, 0.9]) for (const z of [-4.4, -6.2]) b.box(M.grey(), 0.5, 0.8, 0.4, [x, 0.7, z]).bolt(st, 0.06, [x, 1.1, z]); b.box(bl, 0.5, 1, 0.3, [-0.9, 0.5, -0.8]).box(bl, 0.5, 1, 0.3, [0.9, 0.5, -0.8]).box(bl, 0.4, 1.4, 0.3, [0, 0.8, -2.4]); for (const x of [-1.4, 1.4]) for (const z of [0.2, -2.4, -5, -7]) b.bolt(st, 0.07, [x, 0.3, z]);
  // Pressure gauge
  b.cyl(M.brass(), 0.05, 0.5, [2.6, RUN - 1.6, -0.55], 'x', 14).cyl(M.chrome(), 0.34, 0.14, [2.95, RUN - 1.45, -0.5], 'z', 56).cyl(M.white(), 0.3, 0.02, [2.95, RUN - 1.45, -0.42], 'z', 56); for (let i = 0; i <= 20; i++) { const a = -0.8 + (i / 20) * (Math.PI + 1.6); b.box(M.rubber(), i % 5 ? 0.03 : 0.07, 0.01, 0.006, [2.95 + Math.cos(a) * 0.25, RUN - 1.45 + Math.sin(a) * 0.25, -0.405], [0, 0, a], 0.002); }
  // Pipe supports out to the tower
  for (let x = 4; x < TX - PX - 1; x += 3.2) { b.box(M.concrete(), 0.9, 0.5, 0.9, [x, 0, -0.55]).cyl(M.galv(), 0.12, RUN - 1, [x, (RUN - 0.6) / 2, -0.55]).box(M.galv(), 0.6, 0.06, 0.6, [x, 0.28, -0.55]).box(M.galv(), 0.8, 0.1, 0.5, [x, RUN - 0.66, -0.55]); for (const p of [-0.22, 0.22]) for (const q of [-0.22, 0.22]) b.bolt(st, 0.035, [x + p, 0.31, -0.55 + q]); b.flange(bl, st, 0.56, [x + 1.5, RUN, -0.55], 'x', 14); }
  group.add(b.done());
  const needle = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.018, 0.01).translate(0.09, 0, 0), new THREE.MeshStandardMaterial({color: '#c0301f'})); needle.position.set(2.95, RUN - 1.45, -0.395); group.add(needle);
  // Impeller: swept-back blades on a back plate
  const im = new Build(1.5), vane = new THREE.Shape(), inn: THREE.Vector2[] = [], out: THREE.Vector2[] = []; for (let i = 0; i <= 26; i++) { const u = i / 26, R = mix(0.42, 1.38, u), a = -1.25 * Math.pow(u, 0.85), w = 0.05; inn.push(new THREE.Vector2(Math.cos(a) * R, Math.sin(a) * R)); out.push(new THREE.Vector2(Math.cos(a + w / R) * R, Math.sin(a + w / R) * R)); } vane.setFromPoints([...inn, ...out.reverse()]);
  const vg = soft(new THREE.ExtrudeGeometry(vane, {depth: 0.6, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012}), 0.5); for (let i = 0; i < 7; i++) im.add(M.brass(), vg, [0, 0, -0.75], [0, 0, (i / 7) * TAU]); im.cyl(M.brass(), 1.4, 0.08, [0, 0, -0.8], 'z', 90).cyl(M.brass(), 0.36, 0.6, [0, 0, -0.5], 'z', 48, 0.2).cyl(st, 0.15, 0.16, [0, 0, -0.14], 'z', 6); const imp = im.done(); imp.position.y = CY; group.add(imp);
  const swirl = new THREE.Mesh(new THREE.RingGeometry(0.3, 1, 120, 10), flowing('#2b96df', 1, 1, 0.42)); { const p = swirl.geometry.attributes.position, u = swirl.geometry.attributes.uv; for (let i = 0; i < p.count; i++) { const a = (Math.atan2(p.getY(i), p.getX(i)) + TAU) % TAU, k = (Math.hypot(p.getX(i), p.getY(i)) - 0.3) / 0.7, R = mix(0.35, 1.5 + (0.62 * a) / TAU, k); p.setXYZ(i, Math.cos(a) * R, Math.sin(a) * R, 0); u.setXY(i, (a / TAU) * 8 * Math.round(1), k); } } swirl.position.set(0, CY, -0.1); swirl.renderOrder = 3; group.add(swirl);
  const ND = 420, r = rng(31), drops = copies(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshPhysicalMaterial({color: '#c9ecff', roughness: 0.03, transparent: true, opacity: 0.8, envMapIntensity: 2}), ND, false), q = Array.from({length: ND}, () => [r(), r(), r()]); group.add(drops);
  const water = flowing('#1b7fb8', 5, 0.7), pipe = cutPipe(route([[1.75, CY + 0.3, -0.55], [1.75, RUN, -0.55], [TX - PX, RUN, -0.55]], 0.75, 0.25), 0.5, bl, water); group.add(pipe);
  return {
    group, from: T.house + 0.3, to: T.weight + 1.6,
    update: (t) => {
      const a = t * 4.2; imp.rotation.z = a; needle.rotation.z = Math.PI + 0.8 - go(t, T.giant, 1.6) * 3 + 0.03 * Math.sin(t * 40);
      for (let i = 0; i < ND; i++) { const [u0, c, d] = q[i], k = (t * (1.1 + c * 0.3) + u0) % 1, R = mix(0.35, 1.55 + d * 0.4, Math.pow(k, 0.8)), an = d * TAU + k * 4.4 + u0 * 9; put(drops, i, Math.cos(an) * R, CY + Math.sin(an) * R, -0.12 - c * 0.4, (0.006 + d * d * 0.015) * Math.sin(k * Math.PI)); }
    },
  };
};

/** Elevated tank on braced legs, with the front cut open to show the level. */
export const tower = (): Station => {
  const group = new THREE.Group(), wh = M.white(), st = M.galv(), b = new Build(4), R = 5.2; group.position.x = TX;
  const ell: [number, number][] = []; for (let i = 0; i <= 20; i++) { const a = -Math.PI / 2 + (i / 20) * (Math.PI / 2); ell.push([Math.cos(a) * R, TANK - 2 + Math.sin(a) * 2.6]); } const inside = [...ell, [R, TANK + 3]] as [number, number][], roof = [[R + 0.15, TANK + 3], [R * 0.55, TANK + 4.6], [0.5, TANK + 5.4], [0.01, TANK + 5.45]] as [number, number][];
  const open = 0.95, lathe = (p: [number, number][], k = 0) => new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(Math.max(0.001, x + k), y)), 120, open, TAU - open * 2);
  const thick = [...inside.map(([x, y]) => [x + 0.14, y - (x < R * 0.7 ? 0.1 : 0)] as [number, number]), ...[...inside].reverse()]; b.add(wh, soft(lathe(thick), 0.5)).add(wh, soft(new THREE.LatheGeometry([...roof, ...[...roof].reverse().map(([x, y]) => [x, y - 0.1] as [number, number])].map(([x, y]) => new THREE.Vector2(x, y)), 120), 0.4));
  const faces = new THREE.Shape(thick.map(([x, y]) => new THREE.Vector2(x, y))), fg = new THREE.ShapeGeometry(faces); for (const a of [open, -open]) b.add(M.steel(), fg, [0, 0, 0], [0, a - Math.PI / 2, 0]);
  // Weld seams, stiffener rings, balcony, ladder, roof vent
  for (const y of [-2, -0.4, 1.3, 2.95]) b.add(wh, sweep(Array.from({length: 121}, (_, i) => { const a = mix(open, TAU - open, i / 120); return new THREE.Vector3(Math.sin(a) * (R + 0.16), TANK + y, Math.cos(a) * (R + 0.16)); }), circle(0.045, 10), 0));
  const seg = 72; for (let i = 0; i < seg; i++) { const a = (i / seg) * TAU, q = Math.abs(((a + Math.PI) % TAU) - Math.PI); if (q < open + 0.04) continue; const s = Math.sin(a), c = Math.cos(a); b.box(st, 0.52, 0.06, 0.95, [s * (R + 0.65), TANK - 2, c * (R + 0.65)], [0, a, 0], 0.01); for (const h of [0.55, 1.1]) b.box(st, 0.55, 0.05, 0.05, [s * (R + 1.08), TANK - 2 + h, c * (R + 1.08)], [0, a, 0], 0.02); if (i % 3 === 0) b.box(st, 0.05, 1.1, 0.05, [s * (R + 1.08), TANK - 1.45, c * (R + 1.08)], [0, a, 0], 0.01).box(st, 0.07, 0.5, 0.9, [s * (R + 0.6), TANK - 2.28, c * (R + 0.6)], [0, a, 0], 0.01); }
  b.cyl(wh, 0.5, 0.5, [0, TANK + 5.6, 0]).cyl(wh, 0.75, 0.12, [0, TANK + 5.95, 0]).cyl(st, 0.04, 1.4, [0.6, TANK + 5.8, 0]).cyl(M.red(), 0.12, 0.25, [0.6, TANK + 6.55, 0]);
  const legs = 6, top = (a: number): V3 => [Math.sin(a) * R * 0.98, TANK - 1.9, Math.cos(a) * R * 0.98], foot = (a: number): V3 => [Math.sin(a) * R * 1.32, 0.3, Math.cos(a) * R * 1.32], rod = (m: THREE.Material, p: V3, q: V3, r: number) => b.add(m, sweep([new THREE.Vector3(...p), new THREE.Vector3(...q)], circle(r, 18), 0));
  const lerp = (p: V3, q: V3, k: number) => p.map((v, i) => mix(v, q[i], k)) as V3; for (let i = 0; i < legs; i++) { const a = ((i + 0.5) / legs) * TAU, a2 = ((i + 1.5) / legs) * TAU; rod(wh, foot(a), top(a), 0.3); b.box(M.concrete(), 1.9, 0.9, 1.9, [foot(a)[0], -0.1, foot(a)[2]], [0, a, 0]).cyl(wh, 0.55, 0.1, [foot(a)[0], 0.4, foot(a)[2]]); for (let k = 0; k < 8; k++) b.bolt(st, 0.05, [foot(a)[0] + Math.cos((k / 8) * TAU) * 0.45, 0.45, foot(a)[2] + Math.sin((k / 8) * TAU) * 0.45]); for (const k of [0.33, 0.66, 0.97]) rod(wh, lerp(foot(a), top(a), k), lerp(foot(a2), top(a2), k), 0.13); for (const [p, q] of [[0.02, 0.33], [0.33, 0.66], [0.66, 0.97]]) { const A = lerp(foot(a), top(a), p), B = lerp(foot(a2), top(a2), q), C = lerp(foot(a2), top(a2), p), E = lerp(foot(a), top(a), q); rod(st, A, B, 0.04); rod(st, C, E, 0.04); const m = lerp(A, B, 0.5); b.cyl(st, 0.16, 0.06, m, 'z', 24); } }
  { const a = (0.5 / legs) * TAU + Math.PI, p = foot(a), q = top(a); for (let i = 0; i < 46; i++) { const c = lerp(p, q, i / 46); b.box(st, 0.5, 0.03, 0.03, [c[0] - 0.4, c[1], c[2] - 0.3], [0, 0, 0], 0.01); } }
  group.add(b.done());
  const wm = flowing('#1c79ab', 0.5, 0.35), riseW = flowing('#1b7fb8', -4, 0.7); group.add(cutPipe(route([[0, MAIN + 0.001, 0], [0, TANK - 4.5, 0]], 0.5, 0.5), 0.62, M.blue(), riseW));
  const body = new THREE.Mesh(new THREE.BufferGeometry(), wm), skin = new THREE.Mesh(new THREE.CircleGeometry(1, 100, 0, TAU).rotateX(-Math.PI / 2), flowing('#6cc4f2', 0.7, 0.8)); group.add(body, skin); const cuts = [open, -open].map(() => { const m = new THREE.Mesh(new THREE.BufferGeometry(), wm); group.add(m); return m; });
  const jet = copies(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshPhysicalMaterial({color: '#d8f1ff', roughness: 0.02, transparent: true, opacity: 0.7}), 260, false), r = rng(6), q = Array.from({length: 260}, () => [r(), r(), r()]); group.add(jet);
  return {
    group, from: T.giant + 0.3, to: T.street + 0.3,
    update: (t) => {
      const fill = mix(TANK - 3.2, TANK + 2.3, go(t, T.up - 0.2, T.now2 - T.up + 0.2)) - 0.5 * go(t, T.weight, 2.4); (riseW.uniforms.s.value as number) = t < T.now2 ? 4 : -4;
      const pts: THREE.Vector2[] = []; for (const [x, y] of inside) { if (y >= fill) { const k = pts.length ? inside[pts.length - 1] : inside[0], u = clamp((fill - k[1]) / (y - k[1] || 1)); pts.push(new THREE.Vector2(mix(k[0], x, u) - 0.02, fill)); break; } pts.push(new THREE.Vector2(Math.max(0.001, x - 0.02), y + 0.01)); }
      body.geometry.dispose(); body.geometry = new THREE.LatheGeometry(pts, 100, open, TAU - open * 2); { const u = body.geometry.attributes.uv; for (let k = 0; k < u.count; k++) u.setXY(k, u.getX(k) * 16, 0.5 + u.getY(k) * 0.5); } const RR = pts[pts.length - 1].x; skin.position.y = fill; skin.scale.set(RR, 1, RR); skin.geometry.dispose(); skin.geometry = new THREE.CircleGeometry(1, 100, open - Math.PI / 2, TAU - open * 2).rotateX(-Math.PI / 2);
      cuts.forEach((m, i) => { const s = new THREE.Shape([...pts, new THREE.Vector2(0, fill), new THREE.Vector2(0, pts[0].y)]), g = new THREE.ShapeGeometry(s), p = g.attributes.position, u = g.attributes.uv, n = g.attributes.normal; for (let k = 0; k < p.count; k++) { u.setXY(k, p.getY(k) * 0.5, p.getX(k) * (i ? -0.08 : 0.08)); if (i) n.setXYZ(k, 0, 0, 1); } g.rotateY((i ? -open : open) - Math.PI / 2); for (let k = 0; k < n.count; k++) n.setXYZ(k, i ? 0.5 : -0.5, 0.1, 0.85); m.geometry.dispose(); m.geometry = g; (wm as any).side = THREE.DoubleSide; });
      for (let i = 0; i < 260; i++) { const [a, c, d] = q[i], k = (t * 0.8 + a) % 1, on = 1 - smooth(T.now2 - 0.2, T.now2 + 0.3, t), y = TANK - 4.4 + k * (fill - TANK + 4.4); put(jet, i, Math.cos(d * TAU) * (0.2 + k * 1.6 * c), y, Math.sin(d * TAU) * (0.2 + k * 1.2 * c) + 0.3, (0.04 + c * 0.07) * on * Math.sin(k * 3.14)); }
    },
  };
};

/** Cross-section of a street: road, curb, lawn, and everything buried under it. */
export const street = (): Station => {
  const group = new THREE.Group(), b = new Build(3), st = M.steel(), r = rng(55), o = S.street, con = M.concrete();
  b.box(M.asphalt(), 10, 0.22, 16, [o + 5, -0.06, -8], [0, 0, 0], 0.02).box(con, 10, 0.2, 16, [o + 5, -0.27, -8], [0, 0, 0], 0.01);
  for (const [x, s] of [[o - 0.25, 1], [o + 10.25, -1]] as const) b.box(con, 0.5, 0.6, 16, [x, -0.1, -8], [0, 0, 0], 0.06).box(con, 1, 0.16, 16, [x + s * 0.72, 0.0, -8], [0, 0, 0], 0.03); for (let i = 0; i < 6; i++) b.box(con, 2.4, 0.16, 2.6, [o + 12.1, 0.12, -1.35 - i * 2.66], [0, 0, 0], 0.04);
  const paint = new THREE.MeshPhysicalMaterial({color: '#d9b23a', roughness: 0.7}); for (const q of [-0.14, 0.14]) b.box(paint, 0.12, 0.012, 16, [o + 5 + q, 0.055, -8], [0, 0, 0], 0.004);
  // Storm drain of real brick, buried conduits, gas line
  const brick = M.soil().clone(); brick.color.set('#d06a48'); for (let k = 0; k < 2; k++) for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU, R = 0.86 + k * 0.2; for (let z = 0; z < 4; z++) b.box(brick, 0.17, R * 0.215, 0.42, [o + 7.6 + Math.cos(a) * R, -5 + Math.sin(a) * R, -0.25 - z * 0.45 + (k % 2) * 0.1], [0, 0, a], 0.02); }
  for (const [x, y, rr, m] of [[o + 2, -1.5, 0.16, M.yellow()], [o + 3, -1.4, 0.1, M.red()], [o + 3.26, -1.42, 0.1, M.red()], [o + 3.13, -1.2, 0.1, M.red()]] as const) b.ring(m, rr * 0.8, rr, 16, [x, y, -7.9], 'z', 28);
  // Hydrant on its own riser
  const hx = o + 14.4; b.cyl(M.red(), 0.3, 0.12, [hx, 0.2, -1.2]).cyl(M.red(), 0.22, 1, [hx, 0.7, -1.2]).cyl(M.red(), 0.29, 0.12, [hx, 1.2, -1.2]).add(M.red(), new THREE.SphereGeometry(0.25, 32, 16, 0, TAU, 0, Math.PI / 2), [hx, 1.26, -1.2]).cyl(M.red(), 0.06, 0.12, [hx, 1.56, -1.2], 'y', 5); for (const s of [-1, 1]) b.cyl(M.red(), 0.11, 0.3, [hx + s * 0.28, 0.85, -1.2], 'x').cyl(M.red(), 0.14, 0.09, [hx + s * 0.42, 0.85, -1.2], 'x', 24).cyl(M.red(), 0.045, 0.08, [hx + s * 0.5, 0.85, -1.2], 'x', 5); b.cyl(M.red(), 0.16, 0.3, [hx, 0.8, -0.95], 'z').cyl(M.red(), 0.19, 0.08, [hx, 0.8, -0.79], 'z', 24); for (let i = 0; i < 8; i++) b.bolt(st, 0.03, [hx + Math.cos((i / 8) * TAU) * 0.25, 0.26, -1.2 + Math.sin((i / 8) * TAU) * 0.25]); b.cyl(M.iron(), 0.17, 3.1, [hx, -1.45, -1.2]);
  b.cyl(M.dark(), 0.09, 6, [o - 1.6, 3, -2.5], 'y', 20, 0.06).cyl(M.dark(), 0.2, 0.5, [o - 1.6, 0.3, -2.5]).box(M.dark(), 1.5, 0.08, 0.08, [o - 0.9, 6, -2.5]).box(M.dark(), 0.7, 0.12, 0.3, [o - 0.1, 5.95, -2.5]);
  for (let x = TX + 5.5; x < S.house - 2; x += 5.5) b.ring(M.iron(), 0.6, 0.86, 0.5, [x, MAIN, 0], 'x', 60).flange(M.iron(), st, 0.62, [x - 0.3, MAIN, 0], 'x', 14);
  group.add(b.done());
  // Stones and roots showing in the cut earth
  for (let k = 0; k < 4; k++) { const m = copies(lump(300 + k, 6, 0.45), M.stone(), 210), c = ['#8b8074', '#6e655c', '#a08f79', '#5f5a55'].map((q) => new THREE.Color(q)); for (let i = 0; i < 210; i++) { const x = TX - 8 + r() * 42, y = -0.9 - r() * 8, s = 0.05 + Math.pow(r(), 4) * 0.36, near = Math.abs(y - MAIN) < 0.9 || Math.hypot(x - o - 7.6, y + 5) < 1.5 || Math.abs(x - TX) < 1.1; put(m, i, x, y, -0.02, near ? 0 : s, r() * 6, r() * 6, r() * 6); m.setColorAt(i, c[i % 4]); } group.add(m); }
  const root = new Build(1), bark = M.wood().clone(); bark.color.set('#6a4f38'); for (let i = 0; i < 24; i++) { const x = o + 15 + r() * 5, pts = [new THREE.Vector3(x, 0, 0)]; for (let k = 1; k < 14; k++) pts.push(pts[k - 1].clone().add(new THREE.Vector3((r() - 0.5) * 0.3, -0.05 - r() * 0.13, (r() - 0.4) * 0.04))); root.add(bark, sweep(pts, circle(0.01 + r() * 0.022, 8), 0)); } group.add(root.done());
  const tuft = new THREE.PlaneGeometry(0.05, 0.34, 1, 4).translate(0, 0.17, 0); { const p = tuft.attributes.position; for (let i = 0; i < p.count; i++) { const h = p.getY(i) / 0.34; p.setXYZ(i, p.getX(i) * (1 - h), p.getY(i), h * h * 0.12); } tuft.computeVertexNormals(); } const gm = new THREE.MeshPhysicalMaterial({color: '#ffffff', roughness: 0.8, side: THREE.DoubleSide}), lawn = copies(tuft, gm, 7000); for (let i = 0; i < 7000; i++) { const a = i % 2, x = a ? o + 13.4 + r() * 8.3 : o - 0.6 - r() * 9, z = -r() * r() * 9; put(lawn, i, x, 0.02, z, 0.6 + r() * 0.7, 0, r() * 6, (r() - 0.5) * 0.5); lawn.setColorAt(i, new THREE.Color().setHSL(0.24 + r() * 0.06, 0.45, 0.2 + r() * 0.16)); } group.add(lawn);
  const flow = flowing('#1b7fb8', 4.5, 0.6); const run = cutPipe(route([[TX, MAIN, 0], [S.house - 1.4, MAIN, 0]], 0.4, 0.5), 0.6, M.iron(), flow); group.add(run);
  return {group, from: T.now2 + 0.5, to: T.walls + 0.8};
};

/** The house wall opened up: studs, insulation, wiring, and the copper line climbing through them. */
export const house = (): Station => {
  const group = new THREE.Group(), b = new Build(2), w = M.wood(), st = M.steel(), o = S.house, r = rng(88), H = 9.2, K = S.kitchen;
  b.box(M.concrete(), 14.5, 1.1, 4.5, [o + 6.3, -0.2, -2.3]).box(M.concrete(), 1, 3.2, 4.5, [o - 0.4, -1.6, -2.3]);
  for (const y of [0.5, 0.66, H, H + 0.16]) b.box(w, 13, 0.15, 0.95, [o + 5.6, y, -0.75], [0, 0, 0], 0.02); for (let i = 0; i < 9; i++) { const x = o - 0.7 + i * 1.55; b.box(w, 0.2, H - 0.8, 0.95, [x, (H + 0.7) / 2, -0.75], [0, 0, 0], 0.02); for (const z of [-0.4, -0.9]) b.cyl(st, 0.03, 0.02, [x, 0.75, z], 'x', 10); }
  b.box(M.drywall(), 13, H, 0.1, [o + 5.6, H / 2 + 0.4, -1.32]);
  for (let i = 0; i < 16; i++) b.box(M.white(), 0.1, 0.62, 5, [o - 1.0, 0.75 + i * 0.56, -2.4], [0, 0, 0.1], 0.02); b.box(w, 0.1, H, 5, [o - 0.85, H / 2 + 0.4, -2.4]);
  // Romex, junction box, staples, pipe straps
  const cable = new THREE.MeshPhysicalMaterial({color: '#e9e3c4', roughness: 0.5}); for (const dy of [0, 0.22]) b.add(cable, sweep(route([[o - 0.6, 6.6 + dy, -0.42], [o + 3, 6.55 + dy, -0.4], [o + 6.5, 6.66 + dy, -0.42], [o + 12, 6.6 + dy, -0.4]], 0.6, 0.3), [[0.035, 0], [0.025, 0.05], [0, 0.07], [-0.025, 0.05], [-0.035, 0], [-0.025, -0.05], [0, -0.07], [0.025, -0.05]], 0.9)); b.box(M.blue(), 0.6, 0.9, 0.4, [o + 5.9, 4.6, -0.45]); b.add(cable, sweep(route([[o + 5.9, 6.5, -0.42], [o + 5.9, 5, -0.42]], 0.2, 0.2), circle(0.06, 12)));
  group.add(b.done());
  // Insulation batts, one puffy block per bay
  for (let i = 0; i < 8; i++) { const g = new RoundedBoxGeometry(1.33, H - 1.1, 0.72, 8, 0.12), p = g.attributes.position; for (let k = 0; k < p.count; k++) if (p.getZ(k) > 0.2) p.setZ(k, p.getZ(k) - 0.03 + 0.06 * Math.sin(p.getY(k) * 5 + i) * Math.sin(p.getX(k) * 4)); g.computeVertexNormals(); const uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, p.getX(k) / 1.4 + r() * 0, p.getY(k) / 1.4 + i * 0.3); const m = new THREE.Mesh(g, M.foam()); m.position.set(o + 0.08 + i * 1.55, (H + 0.75) / 2, -0.92); m.receiveShadow = m.castShadow = true; group.add(m); }
  // Service line: from the main, up through the slab, along the studs, to the tap
  const water = flowing('#1f8cc4', 3.6, 1.3), up = route([[o - 1.4, MAIN, 0], [o - 1.4, MAIN + 1.1, 0], [o + 2.35, MAIN + 1.1, 0], [o + 2.35, 5.6, -0.18], [K + 1.5, 5.6, -0.18]], 0.45, 0.3); group.add(cutPipe(up, 0.2, M.copper(), water, 0.035));
  const f = new Build(1); for (const y of [1.4, 3, 4.6]) { f.ring(M.copper(), 0.2, 0.27, 0.34, [o + 2.35, y, -0.15], 'y', 40); f.box(st, 0.7, 0.1, 0.06, [o + 2.35, y + 0.5, -0.43]); for (const s of [-0.3, 0.3]) f.bolt(st, 0.025, [o + 2.35 + s, y + 0.5, -0.4], 'z'); } for (let i = 0; i < 6; i++) f.ring(M.copper(), 0.2, 0.27, 0.3, [o + 3.6 + i * 1.55, 5.6, -0.18], 'x', 40); f.ring(M.brass(), 0.24, 0.42, 0.5, [o - 1.4, MAIN + 0.62, 0], 'y', 6); f.cyl(M.brass(), 0.16, 0.3, [o + 2.35, 0.95, 0.1], 'z', 20).wheel(M.red(), 0.22, [o + 2.35, 0.95, 0.35], 'z'); group.add(f.done());
  return {group, from: T.pushes, to: T.out + 0.5};
};

export const TAP: V3 = [S.kitchen + 6.5, 4.35, -1.1];
/** The glass at the kitchen sink: the first and last thing in the film. */
export const kitchen = (): Station => {
  const group = new THREE.Group(), o = S.kitchen, b = new Build(2), st = M.steel(), gr = M.granite(), CT = 3, r = rng(64), [gx, , gz] = TAP;
  b.box(gr, 3.6, 0.22, 4, [o + 2.3, CT - 0.11, -1.4], [0, 0, 0], 0.05).box(gr, 3.6, 0.22, 4, [o + 10.7, CT - 0.11, -1.4], [0, 0, 0], 0.05).box(gr, 5, 0.22, 0.75, [o + 6.5, CT - 0.11, 0.22], [0, 0, 0], 0.05).box(gr, 5, 0.22, 0.95, [o + 6.5, CT - 0.11, -2.9], [0, 0, 0], 0.05);
  b.box(st, 4.8, 0.05, 2.3, [o + 6.5, CT - 1.5, -1.28]).box(st, 0.05, 1.4, 2.3, [o + 4.07, CT - 0.85, -1.28]).box(st, 0.05, 1.4, 2.3, [o + 8.93, CT - 0.85, -1.28]).box(st, 4.8, 1.4, 0.05, [o + 6.5, CT - 0.85, -2.42]).box(st, 4.8, 1.4, 0.05, [o + 6.5, CT - 0.85, -0.14]).ring(M.chrome(), 0.1, 0.28, 0.04, [o + 6.5, CT - 1.46, -1.28]);
  // Roll-up rack across the sink, where the glass stands
  for (let i = 0; i < 19; i++) b.cyl(M.chrome(), 0.045, 2.75, [o + 4.7 + i * 0.2, CT + 0.05, -1.28], 'z', 18); for (const z of [-2.62, 0.06]) b.box(M.rubber(), 3.8, 0.12, 0.16, [o + 6.5, CT + 0.05, z], [0, 0, 0], 0.05);
  const cab = M.dark(); for (let i = 0; i < 5; i++) { const x = o + 1.6 + i * 2.5; b.box(cab, 2.42, 2.5, 0.12, [x, 1.5, 0.5]).box(cab, 1.8, 1.9, 0.05, [x, 1.5, 0.58]).cyl(M.brass(), 0.04, 0.9, [x + 0.95, 2.2, 0.72], 'y', 16); }
  // Faucet
  const ch = M.chrome(), fx = gx + 1.15, spout = route([[fx, CT + 0.1, -2.9], [fx, 6.5, -2.9], [gx, 6.5, gz], [gx, 5.62, gz]], 0.85, 0.06); b.add(ch, sweep(spout, circle(0.11, 40), 0)).cyl(ch, 0.24, 0.1, [fx, CT + 0.05, -2.9], 'y', 60).cyl(ch, 0.17, 0.8, [fx, CT + 0.5, -2.9], 'y', 60, 0.14).cyl(ch, 0.145, 0.3, [gx, 5.6, gz], 'y', 60, 0.125).ring(st, 0.07, 0.12, 0.03, [gx, 5.44, gz], 'y', 40);
  b.cyl(ch, 0.1, 0.34, [fx + 0.24, CT + 0.62, -2.9], 'x', 40);
  // Soap pump, board, herb pot
  b.cyl(M.copper(), 0.28, 0.9, [o + 9.6, CT + 0.45, -2.5], 'y', 48, 0.26).cyl(M.copper(), 0.07, 0.35, [o + 9.6, CT + 1.05, -2.5]).box(M.copper(), 0.45, 0.07, 0.1, [o + 9.45, CT + 1.25, -2.5]).box(M.wood(), 1.9, 2.4, 0.14, [o + 2.9, CT + 1.18, -3.05], [-0.12, 0, 0], 0.07).cyl(M.ceramic(), 0.36, 0.75, [o + 3.7, CT + 0.38, -2.2], 'y', 48, 0.46);
  group.add(b.done());
  const lever = new Build(1); lever.box(ch, 0.1, 0.75, 0.06, [0, 0.36, 0], [0, 0, 0], 0.03); const lv = lever.done(); lv.position.set(fx + 0.42, CT + 0.62, -2.9); group.add(lv);
  const leaf = new THREE.SphereGeometry(1, 16, 10).scale(0.5, 0.06, 0.3).translate(0.5, 0, 0), herb = copies(leaf, new THREE.MeshPhysicalMaterial({color: '#4f8a37', roughness: 0.45, clearcoat: 0.3}), 130); for (let i = 0; i < 130; i++) { const a = r() * TAU, h = r(); put(herb, i, o + 3.7 + Math.cos(a) * 0.25 * r(), CT + 0.8 + h * 0.85, -2.2 + Math.sin(a) * 0.25 * r(), 0.28 + r() * 0.2, 0, -a, 0.6 - r() * 0.8); } group.add(herb);
  const tile = copies(new RoundedBoxGeometry(1.16, 0.56, 0.12, 4, 0.035), M.ceramic(), 200); let n = 0; for (let y = 0; y < 11; y++) for (let x = 0; x < 13; x++) { put(tile, n, o - 1.4 + x * 1.2 + (y % 2) * 0.6, CT + 0.3 + y * 0.6, -3.42 + (r() - 0.5) * 0.008, 1, (r() - 0.5) * 0.008, (r() - 0.5) * 0.008); tile.setColorAt(n++, new THREE.Color().setHSL(0.52, 0.3, 0.17 + r() * 0.06)); } group.add(tile); const grout = new THREE.Mesh(new THREE.PlaneGeometry(18, 8), M.drywall()); grout.position.set(o + 6, CT + 3.4, -3.44); group.add(grout);

  // Tumbler: thick base, thin lip. The water inside bends whatever is behind it.
  const base = CT + 0.1, H = 1.75, Ri = 0.47, Ro = 0.53, gl = new THREE.MeshPhysicalMaterial({color: '#06100f', roughness: 0.015, transparent: true, opacity: 0.1, side: THREE.DoubleSide, envMapIntensity: 1.5, specularIntensity: 1, depthWrite: false}), pr = [[0, 0], [0.4, 0], [0.45, 0.03], [0.46, 0.08], [Ro, H - 0.04], [Ro - 0.015, H], [Ri + 0.02, H - 0.03], [0.4, 0.2], [0.34, 0.15], [0, 0.15]].map(([x, y]) => new THREE.Vector2(x, y)); const glass = new THREE.Mesh(soft(new THREE.LatheGeometry(pr, 120), 0.5), gl); glass.position.set(gx, base, gz); glass.renderOrder = 9; group.add(glass);
  const wat = new THREE.MeshPhysicalMaterial({color: '#ffffff', roughness: 0.02, transmission: 1, ior: 1.33, thickness: 0.9, attenuationColor: new THREE.Color('#bfe6f5'), attenuationDistance: 3, envMapIntensity: 1.5}), body = new THREE.Mesh(new THREE.BufferGeometry(), wat); body.position.copy(glass.position); group.add(body); const stream = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshPhysicalMaterial({color: '#3f6f80', roughness: 0.03, transparent: true, opacity: 0.4, envMapIntensity: 2.4})); stream.renderOrder = 7; stream.position.set(gx, 0, gz); group.add(stream);
  const NB = 420, bub = copies(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshPhysicalMaterial({color: '#20343c', roughness: 0.02, transparent: true, opacity: 0.3, envMapIntensity: 1.4}), NB, false), q = Array.from({length: NB}, () => [r(), r(), r(), r()]); bub.renderOrder = 8; group.add(bub);
  const NS = 260, spl = copies(new THREE.SphereGeometry(1, 12, 8), bub.material as THREE.Material, NS, false); group.add(spl); const dew = copies(new THREE.SphereGeometry(1, 12, 8), bub.material as THREE.Material, 150, false); for (let i = 0; i < 150; i++) { const a = r() * TAU, h = 0.15 + r() * 1.45, R = mix(0.46, Ro, h / H) + 0.004; put(dew, i, gx + Math.cos(a) * R, base + h, gz + Math.sin(a) * R, i % 3 ? 0 : [0.006 + r() * 0.006, 0.008 + r() * 0.01, 0.006]); } group.add(dew);
  const NM = 900, mud = copies(lump(2, 1, 0.6), new THREE.MeshPhysicalMaterial({color: '#6b4a26', roughness: 0.9}), NM, false), mq = Array.from({length: NM}, () => [r(), r(), r(), r()]); group.add(mud);
  return {
    group, from: -1, to: 999,
    update: (t) => {
      const first = t < 20, dirty = first ? smooth(T.river - 0.75, T.river - 0.1, t) : 0, pour = first ? 1 : smooth(T.out - 0.1, T.out + 0.15, t) * (1 - smooth(T.ready + 0.15, T.ready + 0.4, t)), lvl = first ? mix(0.72, 1.12, clamp((t + 0.3) / 2.3)) : mix(0.2, 1.5, go(t, T.out + 0.25, T.ready + 0.3 - T.out - 0.2, (x) => x)), rip = pour > 0 ? 0.016 : 0.016 * Math.exp(-(t - T.ready) * 2);
      lv.rotation.z = -0.1 - 0.85 * (first ? 1 : smooth(T.out - 0.35, T.out, t) * (1 - smooth(T.ready, T.ready + 0.3, t)));
      const RW = (y: number) => mix(0.395, Ri, clamp((y - 0.15) / (H - 0.15))) - 0.002, pts: THREE.Vector2[] = [new THREE.Vector2(0, 0.155), new THREE.Vector2(0.33, 0.158)]; for (let i = 0; i <= 12; i++) { const y = mix(0.2, lvl, i / 12); pts.push(new THREE.Vector2(RW(y), y)); } for (let i = 1; i <= 44; i++) { const R = RW(lvl) * (1 - i / 44); pts.push(new THREE.Vector2(Math.max(R, 0.0001), lvl - 0.012 * smooth(0.06, 0, RW(lvl) - R) * -1 - 0.006 + rip * Math.sin(R * 34 - t * 22) * Math.exp(-R * 3.2))); }
      body.geometry.dispose(); body.geometry = new THREE.LatheGeometry(pts, 120); wat.attenuationColor = new THREE.Color('#bfe6f5').lerp(new THREE.Color('#5e3d16'), dirty); wat.attenuationDistance = mix(3, 0.22, dirty); wat.roughness = mix(0.02, 0.3, dirty); wat.transmission = 1 - 0.93 * smooth(0.1, 0.95, dirty); wat.color = new THREE.Color('#ffffff').lerp(new THREE.Color('#7a5a30'), dirty);
      // Falling water speeds up, so the stream gets thinner on the way down
      const yT = 5.43, yB = base + lvl, v0 = 2.2, sp: THREE.Vector2[] = [], drop = first ? 1 : clamp(((t - T.out) / 0.4) ** 2), tail = first ? 0 : clamp(((t - T.ready - 0.15) / 0.45) ** 2); if (pour > 0.01 || (tail > 0 && tail < 1)) for (let i = 0; i <= 60; i++) { const y = mix(yT - (yT - yB) * tail, yT - (yT - yB) * drop, i / 60), v = Math.sqrt(v0 * v0 + 19.6 * (yT - y)), s = 1 + 0.07 * Math.sin(y * 13 + t * 34) * smooth(yT, yB, y) + 0.035 * Math.sin(y * 29 + t * 55); sp.push(new THREE.Vector2(0.068 * Math.sqrt(v0 / v) * s * 1.18 * (1 + 0.8 * smooth(0.12, 0, y - yB)), y)); }
      stream.geometry.dispose(); stream.geometry = sp.length ? new THREE.LatheGeometry(sp.reverse(), 40) : new THREE.BufferGeometry(); stream.visible = sp.length > 0;
      for (let i = 0; i < NB; i++) { const [a, c, d, e] = q[i], life = 0.75 + e * 0.6, u = ((t + a * life) % life) / life, deep = (0.2 + c * 0.75) * Math.min(1, lvl), y = lvl - deep * Math.sin(Math.min(1, u * 1.25) * Math.PI) ** 0.8, R = (0.05 + d * 0.32) * Math.sqrt(u), an = a * TAU * 7 + 0.5 * Math.sin(u * 18 + i), on = pour > 0.4 && y > 0.19 ? 1 - dirty : 0; put(bub, i, gx + Math.cos(an) * R, base + y, gz + Math.sin(an) * R, (0.006 + e * e * 0.018) * on); }
      for (let i = 0; i < NS; i++) { const [a, c, d, e] = q[i], u = (t * 2.6 + a) % 1, k = u * 0.38, vy = 0.7 + c * 1.1, y = lvl + vy * k - 4.9 * k * k, R = 0.07 + (0.15 + d * 0.5) * k * 1.6; put(spl, i, gx + Math.cos(e * TAU + i) * R, base + y, gz + Math.sin(e * TAU + i) * R, y > lvl && pour > 0.4 && R < Ri ? (0.005 + c * 0.008) : 0); }
      for (let i = 0; i < NM; i++) { const [a, c, d, e] = mq[i], an = a * TAU + t * (1.5 + c), R = Math.sqrt(d) * 0.38; put(mud, i, gx + Math.cos(an) * R, base + 0.2 + c * (lvl - 0.22) + 0.03 * Math.sin(t * 4 + i), gz + Math.sin(an) * R, (0.002 + e * e * 0.006) * smooth(c * 0.5, c * 0.5 + 0.4, dirty)); }
    },
  };
};
