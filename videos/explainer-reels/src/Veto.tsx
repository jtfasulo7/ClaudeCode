import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import data from '../public/veto/words.json';
import {Stage, type Label, type Shot, type World} from './engine/Stage';
import {clamp, mix, rimmed, rng, smooth, TAU} from './engine/surfaces';
import {beat, Build, copies, glowLine, put, type V3} from './engine/kit';
import {at, type Word} from './timing';

/** How a vetoed bill became law anyway (Epstein Files Transparency Act II, December 2026). Everyday-series look; no real
 * person is shown: the president is an empty chair at a desk. Sets, far apart, one on screen at a time: DESK (desk, clock,
 * ten day tiles, pen, veto stamp), CAPITOL, HOUSE (435 seats + a two-thirds meter), SENATE (100 seats + meter), DOJ
 * (who can sue, files held back) and COURT. One bill object moves between them. Times come from public/veto/words.json. */
const words: Word[] = data;
const w = (s: string, n = 0) => at(words, s, n);
const T = {
  midnight: w('midnight'), bill: w('bill'), law: w('law'), signing: w('signing'), vetoed: w('vetoed'), next: w('next'), anyway: w('anyway'), heres: w("here's"),
  bill2: w('bill', 1), two: w('two'), lets: w('lets'), survivors: w('survivors'), states: w('states'), congress: w('congress'), sue: w('sue'), justice: w('justice'), held: w('held'),
  every: w('every'), chambers: w('chambers'), house: w('house'), n419: w('419'), next2: w('next', 1), senate: w('senate'), objection: w('objection'),
  then: w('then', 1), president2: w('president', 1), clock: w('clock'), ten: w('ten'), sundays: w('sundays'), sign: w('sign'), veto: w('veto'), nothing: w('nothing'), own: w('own'),
  right: w('right'), deadline: w('deadline'), vetoed2: w('vetoed', 1), said: w('said'), expose: w('expose'), unconst: w('unconstitutional'),
  veto2: w('veto', 1), sends: w('sends'), overrule: w('overrule'), two2: w('two', 1), voting: w('voting'), chambers2: w('chambers', 1),
  next3: w('next', 2), house2: w('house', 1), n415: w('415'), senate2: w('senate', 1), n98: w('98'), signature: w('signature'), first: w('first', 1), y2021: w('2021'),
  justice2: w('justice', 1), court: w('court'), so: w('so'), moved: w('moved'), end: words[words.length - 1].e,
};
export const VETO = {total: T.end + 1.4};

const DESK: V3 = [0, 0, 0], CAP: V3 = [0, 0, -300], HOUSE: V3 = [-300, 0, 0], SEN: V3 = [300, 0, 0], DOJ: V3 = [0, 0, 300], COURT: V3 = [300, 0, 300];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const GOLD = '#ffd27a', ICE = '#8fe3ff', RED = '#ff5a5a', DIM = '#262b33';

const canvasTex = (w: number, h: number, draw: (x: CanvasRenderingContext2D) => void) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};
/** Seats in a half-circle, filled in sweep order (left to right, front to back), so a vote count reads as a sweep. */
const hemicycle = (n: number, r0: number, r1: number, rows: number) => {
  const per: number[] = [], len = Array.from({length: rows}, (_, i) => mix(r0, r1, i / (rows - 1)));
  const tot = len.reduce((a, b) => a + b, 0); let left = n;
  len.forEach((l, i) => { const k = i === rows - 1 ? left : Math.round((n * l) / tot); per.push(k); left -= k; });
  const seats: {x: number; z: number; a: number}[] = [];
  per.forEach((k, i) => { for (let j = 0; j < k; j++) { const a = Math.PI * (0.04 + 0.92 * (k === 1 ? 0.5 : j / (k - 1))); seats.push({x: -Math.cos(a) * len[i], z: -Math.sin(a) * len[i], a}); } });
  return seats.sort((p, q) => p.a - q.a);
};

const build = (): World => {
  const scene = new THREE.Scene(), r = rng(5);
  const sets = [DESK, CAP, HOUSE, SEN, DOJ, COURT].map((p) => { const g = new THREE.Group(); g.position.set(...p); scene.add(g); return g; });
  const [desk, cap, house, sen, doj, court] = sets;
  const sil = rimmed({color: '#15181d', roughness: 0.6}, '#3f6fa8', 2.2);
  const marble = new THREE.MeshPhysicalMaterial({color: '#d9dde2', roughness: 0.45, clearcoat: 0.3});
  const wood = new THREE.MeshPhysicalMaterial({color: '#3a2a20', roughness: 0.4, clearcoat: 0.6});
  const floorM = new THREE.MeshStandardMaterial({color: '#14171c', roughness: 0.9});
  const floor = (g: THREE.Group, s = 120) => { const f = new THREE.Mesh(new THREE.PlaneGeometry(s, s).rotateX(-Math.PI / 2), floorM); f.receiveShadow = true; g.add(f); };
  sets.forEach((g) => floor(g));

  // ---------- the bill: one sheet with a header, moved from set to set; a VETOED and a LAW imprint ----------
  const paperT = canvasTex(512, 680, (x) => { x.fillStyle = '#f4f1ea'; x.fillRect(0, 0, 512, 680); x.fillStyle = '#1b1e24'; x.font = 'bold 46px Arial'; x.textAlign = 'center'; x.fillText('H.R. 185', 256, 90);
    x.font = '22px Arial'; x.fillText('EPSTEIN FILES TRANSPARENCY ACT II', 256, 130); x.fillStyle = '#9aa0a8'; for (let i = 0; i < 16; i++) x.fillRect(60, 180 + i * 28, i % 5 === 4 ? 240 : 392, 8); });
  const stampT = (word: string, col: string) => canvasTex(512, 200, (x) => { x.strokeStyle = col; x.lineWidth = 12; x.strokeRect(14, 14, 484, 172); x.fillStyle = col; x.font = 'bold 120px Arial'; x.textAlign = 'center'; x.fillText(word, 256, 145); });
  const bill = new THREE.Group(), sheet = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.9), new THREE.MeshStandardMaterial({map: paperT, roughness: 0.8, side: THREE.DoubleSide, emissive: '#ffffff', emissiveMap: paperT, emissiveIntensity: 0.15}));
  const vetoMark = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.75), new THREE.MeshBasicMaterial({map: stampT('VETOED', '#e0362c'), transparent: true, depthWrite: false})); vetoMark.position.set(0, -0.3, 0.01); vetoMark.rotation.z = 0.18;
  const lawMark = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.75), new THREE.MeshBasicMaterial({map: stampT('LAW', '#d9a400'), transparent: true, depthWrite: false})); lawMark.position.set(0, -0.3, 0.012); lawMark.rotation.z = -0.12;
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 4.1), new THREE.MeshBasicMaterial({color: GOLD, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending})); halo.position.z = -0.02;
  bill.add(halo, sheet, vetoMark, lawMark); scene.add(bill);

  // ---------- DESK: a desk with an empty chair, a pen, a lamp; a clock and twelve day tiles on the wall; the stamp ----------
  const d = new Build(2); d.box(wood, 9, 0.35, 4.2, [0, 3, 0], [0, 0, 0], 0.08); d.box(wood, 0.4, 3, 3.8, [-4.1, 1.5, 0]); d.box(wood, 0.4, 3, 3.8, [4.1, 1.5, 0]); d.box(wood, 8, 2.2, 0.2, [0, 1.8, -1.8]);
  d.box(sil, 2.6, 0.3, 2.4, [0, 1.9, -3.4]); d.box(sil, 2.6, 3.4, 0.35, [0, 3.6, -4.6], [-0.08, 0, 0], 0.15); // the empty chair
  d.cyl(sil, 0.6, 0.1, [-3.4, 3.22, -1.2], 'y', 32); d.cyl(sil, 0.07, 1.8, [-3.4, 4.1, -1.2]); d.cyl(new THREE.MeshPhysicalMaterial({color: '#f3e2b8', emissive: '#ffcf80', emissiveIntensity: 0.8}), 0.9, 0.9, [-3.4, 5.2, -1.2], 'y', 32, 0.5);
  desk.add(d.done());
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(40, 20), new THREE.MeshStandardMaterial({color: '#1a1e25', roughness: 0.9})); wall.position.set(0, 10, -6); desk.add(wall);
  const pen = new THREE.Group(), penB = new Build(2); penB.cyl(new THREE.MeshPhysicalMaterial({color: '#0d0f12', roughness: 0.2, clearcoat: 1}), 0.07, 1.4, [0, 0, 0], 'x', 16); penB.cyl(new THREE.MeshPhysicalMaterial({color: '#d8b25a', metalness: 1, roughness: 0.2}), 0.075, 0.25, [0.75, 0, 0], 'x', 16);
  pen.add(penB.done()); pen.position.set(1.9, 3.25, 0.9); desk.add(pen);
  const stamp = new THREE.Group(), sb = new Build(2); sb.box(new THREE.MeshPhysicalMaterial({color: '#8c1a1a', roughness: 0.4}), 1.6, 0.4, 0.8, [0, 0.2, 0], [0, 0, 0], 0.06); sb.cyl(wood, 0.16, 1.1, [0, 0.95, 0]); sb.add(wood, new THREE.SphereGeometry(0.38, 24, 16), [0, 1.6, 0]);
  stamp.add(sb.done()); desk.add(stamp);
  const clock = new THREE.Group(), face = new THREE.Mesh(new THREE.CircleGeometry(1.5, 64), new THREE.MeshStandardMaterial({color: '#e8e6e0', roughness: 0.6})), hm = new THREE.MeshBasicMaterial({color: '#15181d'});
  const minute = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.25, 0.04).translate(0, 0.58, 0.04), hm), hour = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.8, 0.04).translate(0, 0.36, 0.05), hm);
  clock.add(face, minute, hour); for (let i = 0; i < 12; i++) { const tk = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.25, 0.03), hm); const a = (i / 12) * TAU; tk.position.set(Math.sin(a) * 1.28, Math.cos(a) * 1.28, 0.02); tk.rotation.z = -a; clock.add(tk); }
  clock.position.set(0, 10.6, -5.9); desk.add(clock);
  const DAYS = [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16], SUN = new Set([6, 13]); // presented 4 Dec; ten days, Sundays not counted, run out at midnight 16 Dec 2026 (a Wednesday)
  const tiles = DAYS.map((day, i) => { const m = new THREE.MeshStandardMaterial({map: canvasTex(160, 200, (x) => { x.fillStyle = SUN.has(day) ? '#3a3f47' : '#eceae4'; x.fillRect(0, 0, 160, 200); x.fillStyle = SUN.has(day) ? '#8a9098' : '#b3261e'; x.fillRect(0, 0, 160, 44);
      x.fillStyle = '#fff'; x.font = 'bold 30px Arial'; x.textAlign = 'center'; x.fillText(SUN.has(day) ? 'SUN' : 'DEC', 80, 33); x.fillStyle = SUN.has(day) ? '#8a9098' : '#1b1e24'; x.font = 'bold 96px Arial'; x.fillText(`${day}`, 80, 160); }), emissive: '#ffffff', emissiveIntensity: 0});
    m.emissiveMap = m.map; const t = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.375), m); t.position.set(-7.15 + i * 1.3, 7.4, -5.9); desk.add(t); return {t, m, day}; });

  // ---------- CAPITOL: wings, centre block, drum, ring of columns, dome and lantern ----------
  const c = new Build(2); c.box(marble, 44, 1.2, 14, [0, 0.6, 0]); c.box(marble, 16, 7, 10, [0, 4.7, 0]); c.box(marble, 12, 6, 9, [-14.5, 4.2, 0]); c.box(marble, 12, 6, 9, [14.5, 4.2, 0]);
  for (let i = 0; i < 8; i++) c.cyl(marble, 0.35, 6, [-5.6 + i * 1.6, 4.2, 5.4]); c.box(marble, 14, 0.8, 2, [0, 7.6, 5.4]); c.cyl(marble, 4.6, 1, [0, 8.7, 0], 'y', 64); c.cyl(marble, 4.2, 4, [0, 11.2, 0], 'y', 64);
  for (let i = 0; i < 28; i++) { const a = (i / 28) * TAU; c.cyl(marble, 0.18, 3.6, [Math.cos(a) * 4.45, 11.2, Math.sin(a) * 4.45]); }
  c.add(marble, new THREE.SphereGeometry(4.3, 64, 32, 0, TAU, 0, Math.PI / 2), [0, 13.2, 0]); c.cyl(marble, 0.9, 2, [0, 18.2, 0], 'y', 32); c.add(marble, new THREE.SphereGeometry(0.7, 24, 16), [0, 19.6, 0]);
  cap.add(c.done());

  // ---------- HOUSE and SENATE: seats in a half-circle and a two-thirds meter beside each ----------
  const seatG = new THREE.BoxGeometry(0.42, 0.3, 0.42), meter = (g: THREE.Group, x: number) => {
    const frame = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.6, 12, 1.6)), new THREE.LineBasicMaterial({color: '#9aa6b5', transparent: true, opacity: 0.5})); frame.position.set(x, 6, 0); g.add(frame);
    const fill = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1, 1.4).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({color: GOLD, emissive: GOLD, emissiveIntensity: 0.6})); fill.position.set(x, 0, 0); g.add(fill);
    const line = glowLine([[x - 1.6, 8, 0.9], [x + 1.6, 8, 0.9]], ICE, 3); g.add(line.line); return {fill, line, top: [x, 8, 0] as V3};
  };
  const chamber = (g: THREE.Group, n: number, r0: number, r1: number, rows: number, mx: number) => {
    const seats = hemicycle(n, r0, r1, rows), m = copies(seatG, new THREE.MeshStandardMaterial({color: '#ffffff', roughness: 0.5}), n, false); g.add(m);
    seats.forEach((s, i) => { const rr = Math.hypot(s.x, s.z); put(m, i, s.x, 0.15 + (rr - r0) * 0.12, s.z, 1, 0, -s.a + Math.PI / 2, 0); });
    const dais = new Build(2); dais.box(wood, 4, 1, 1.4, [0, 0.5, 1.6]); g.add(dais.done());
    const order = Array.from({length: n}, (_, i) => i).sort(() => r() - 0.5); // which seats vote no / sit out, fixed per chamber
    return {m, n, order, meter: meter(g, mx)};
  };
  const hs = chamber(house, 435, 5, 13, 14, 16.5), ss = chamber(sen, 100, 3.5, 7.5, 6, 10.5);
  const col = new THREE.Color(), paint = (ch: typeof hs, yes: number, no: number, k: number, noOn: number) => {
    const out = new Set(ch.order.slice(0, ch.n - yes - no)), nos = new Set(ch.order.slice(ch.n - yes - no, ch.n - yes)), shown = Math.round(k * yes); let y = 0;
    for (let i = 0; i < ch.n; i++) { let c2 = DIM; if (nos.has(i)) c2 = noOn > 0.5 ? RED : DIM; else if (!out.has(i)) { if (y < shown) c2 = GOLD; y++; } ch.m.setColorAt(i, col.set(c2)); }
    ch.m.instanceColor!.needsUpdate = true;
  };

  // ---------- DOJ: the Justice Department, boxes of files behind a gate; who can sue: survivors, states, Congress ----------
  const j = new Build(2); j.box(marble, 18, 8, 8, [0, 4, 0]); j.box(marble, 20, 1, 9, [0, 8.5, 0]); for (let i = 0; i < 6; i++) j.cyl(marble, 0.35, 7, [-5 + i * 2, 3.5, 4.3]);
  const boxM = new THREE.MeshStandardMaterial({color: '#c9a878', roughness: 0.9}); for (let i = 0; i < 18; i++) j.box(boxM, 1.3, 0.9, 1, [-3 + (i % 6) * 1.25, 0.45 + Math.floor(i / 6) * 0.92, 7.2], [0, (r() - 0.5) * 0.1, 0], 0.04);
  for (let i = 0; i < 14; i++) j.cyl(new THREE.MeshPhysicalMaterial({color: '#6c7480', metalness: 1, roughness: 0.3}), 0.06, 3.2, [-3.8 + i * 0.6, 1.6, 8]); j.box(new THREE.MeshPhysicalMaterial({color: '#6c7480', metalness: 1, roughness: 0.3}), 8.4, 0.12, 0.12, [0.1, 3.1, 8]);
  doj.add(j.done());
  const who = new Build(2), WHO: V3[] = [[-14, 0, 22], [0, 0, 26], [14, 0, 22]];
  [[-0.9, 0], [0, 0.4], [0.9, 0]].forEach(([dx, dz]) => { who.cyl(sil, 0.45, 2, [WHO[0][0] + dx, 1.1, WHO[0][2] + dz], 'y', 24, 0.32); who.add(sil, new THREE.SphereGeometry(0.42, 24, 16), [WHO[0][0] + dx, 2.6, WHO[0][2] + dz]); }); // survivors
  who.box(marble, 3, 2.6, 2.2, [WHO[1][0], 1.3, WHO[1][2]]); who.cyl(marble, 0.15, 1.4, [WHO[1][0], 3.3, WHO[1][2]]); // a state capitol: block and flagpole
  who.box(marble, 3.6, 1.6, 2, [WHO[2][0], 0.8, WHO[2][2]]); who.add(marble, new THREE.SphereGeometry(1, 32, 16, 0, TAU, 0, Math.PI / 2), [WHO[2][0], 1.6, WHO[2][2]]); // a small Capitol
  doj.add(who.done());
  const suits = WHO.map((p) => { const a: V3 = [p[0], 3.4, p[2]], b: V3 = [p[0] * 0.15, 3, 8.6], pts = Array.from({length: 40}, (_, i) => { const u = i / 39; return [mix(a[0], b[0], u), mix(a[1], b[1], u) + Math.sin(u * Math.PI) * 4, mix(a[2], b[2], u)] as V3; }); const g = glowLine(pts, ICE, 2.4); doj.add(g.line); return g; });

  // ---------- COURT: steps, eight columns, a pediment ----------
  const k2 = new Build(2); for (let i = 0; i < 3; i++) k2.box(marble, 22 - i * 1.2, 0.5, 12 - i * 1.2, [0, 0.25 + i * 0.5, 0]); for (let i = 0; i < 8; i++) k2.cyl(marble, 0.5, 7, [-8.4 + i * 2.4, 5, 4]);
  k2.box(marble, 18, 7, 6, [0, 5, -1]); k2.box(marble, 21, 1, 9, [0, 9, 0.5]); k2.box(marble, 19, 0.9, 8.4, [0, 9.95, 0.5]); k2.box(marble, 14, 0.8, 7.8, [0, 10.8, 0.5]); k2.box(marble, 8, 0.7, 7.2, [0, 11.55, 0.5]); // stepped roof in place of a pediment
  court.add(k2.done());

  // ---------- each frame ----------
  let labels: Label[] = [];
  const look = (from: V3, to: V3, fov = 26, extra: Partial<Shot> = {}): Shot => {
    const dd = [from[0] - to[0], from[1] - to[1], from[2] - to[2]], D = Math.hypot(...dd);
    return {at: to, dist: D, az: (Math.atan2(dd[0], dd[2]) * 180) / Math.PI, el: (Math.asin(dd[1] / D) * 180) / Math.PI, fov, fog: '#0e1013', haze: 0.02, env: 0.8, key: 0.9, ...extra};
  };
  const update = (t: number): Shot => {
    const k = (a: number, b: number) => smooth(a, b, t), L: Label[] = []; labels = L;
    const lab = (text: string, p: V3, dx: number, dy: number, a: number, b = 1e9, extra: Partial<Label> = {}) => { const o = k(a, a + 0.3) * (1 - k(b - 0.2, b)); if (o > 0) L.push({text, at: p, dx, dy, k: o, ...extra}); };
    const set = t < T.next - 0.1 ? 'desk' : t < T.lets - 0.1 ? 'cap' : t < T.every - 0.1 ? 'doj' : t < T.house - 0.3 ? 'cap' : t < T.next2 - 0.1 ? 'house' : t < T.then - 0.1 ? 'sen'
      : t < T.veto2 - 0.1 ? 'desk' : t < T.two2 - 0.1 ? 'cap' : t < T.voting ? 'house' : t < T.chambers2 - 0.2 ? 'sen' : t < T.next3 - 0.1 ? 'cap' : t < T.senate2 - 0.2 ? 'house' : t < T.signature - 0.1 ? 'sen' : t < T.justice2 - 0.1 ? 'cap' : 'court';
    desk.visible = set === 'desk'; cap.visible = set === 'cap'; house.visible = set === 'house'; sen.visible = set === 'sen'; doj.visible = set === 'doj'; court.visible = set === 'court';
    const D3 = (p: V3) => add(DESK, p), C3 = (p: V3) => add(CAP, p), H3 = (p: V3) => add(HOUSE, p), S3 = (p: V3) => add(SEN, p), J3 = (p: V3) => add(DOJ, p), K3 = (p: V3) => add(COURT, p);

    // the bill: where it is, which marks it carries
    const FLASH = 1.0, HIT = 0.12; // startling cold open: the veto stamp slams on frame 7, then the story starts at the clock
    const vetoOn = (t > HIT && t < FLASH) || (t > T.vetoed && t < T.next - 0.1) || (t > T.vetoed2 && t < T.signature), lawOn = t > T.signature + 0.2 || (t > T.anyway - 0.4 && t < T.heres + 0.6);
    const ghostLaw = t > T.nothing && t < T.right - 0.1; // "or he can do nothing": the what-if
    vetoMark.visible = vetoOn; lawMark.visible = lawOn || ghostLaw; (lawMark.material as THREE.MeshBasicMaterial).opacity = ghostLaw ? 0.55 * k(T.nothing + 0.3, T.own) : 1;
    vetoMark.scale.setScalar(t < FLASH ? 1 + 0.4 * (1 - k(HIT, HIT + 0.15)) : t > T.vetoed2 ? 1 + 0.4 * (1 - k(T.vetoed2, T.vetoed2 + 0.15)) : 1 + 0.4 * (1 - k(T.vetoed, T.vetoed + 0.15)));
    (halo.material as THREE.MeshBasicMaterial).opacity = (lawOn ? 0.35 : 0) + (ghostLaw ? 0.15 : 0);
    bill.visible = set !== 'doj' && set !== 'house' && set !== 'sen'; bill.rotation.set(0, 0, 0); bill.scale.setScalar(1);
    if (set === 'desk') { const drop = t > T.then ? 1 - k(T.then - 0.1, T.then + 0.8) : 0; bill.position.set(...D3([0.2, 3.2 + drop * 9, 0.5])); bill.rotation.set(-Math.PI / 2 + drop * 1.2, 0, 0.08); }
    else if (set === 'cap') { const back = t > T.veto2 - 0.2 && t < T.two2 ? 1 - k(T.veto2, T.sends + 0.9) : 0, spin = 0.15 * Math.sin(t * 1.3);
      bill.position.set(...C3([0, 7.4 + back * 22, 13 - back * 40])); bill.rotation.set(0, spin + back * 6, 0); bill.scale.setScalar(t < T.lets ? 1.6 : 1.4); }
    else if (set === 'house' || set === 'sen') { bill.position.set(...(set === 'house' ? H3([0, 5, 2.5]) : S3([0, 3.6, 1.6]))); bill.rotation.set(-0.35, 0.1 * Math.sin(t), 0); bill.scale.setScalar(set === 'house' ? 1.2 : 0.9); }
    else if (set === 'court') { const go = k(T.so, T.moved + 1); bill.position.set(...K3([mix(-4, 0, go), mix(9, 4.5, go), mix(14, 4.6, go)])); bill.rotation.set(0, 0.3 * (1 - go), 0); bill.scale.setScalar(mix(1.2, 0.5, go)); }

    // desk: clock at 11:40 at both deadlines, days run on; pen tempts; stamp slams twice
    const days = clamp((t - T.ten) / (T.deadline - T.ten)), spinMin = t > T.ten && t < T.deadline ? days * 11 * TAU : 0;
    minute.rotation.z = -(40 / 60) * TAU - spinMin; hour.rotation.z = -((11 + 40 / 60) / 12) * TAU - spinMin / 12;
    tiles.forEach(({m, day}, i) => { const lit = t > T.ten && i / DAYS.length < days + 0.02; m.emissiveIntensity = SUN.has(day) ? 0 : lit ? (i === DAYS.length - 1 ? 0.7 : 0.35) : 0.05; });
    const penUp = Math.sin(clamp((t - T.sign + 0.2) / 0.9) * Math.PI); pen.position.set(1.9 - penUp * 1.4, 3.25 + penUp * 1.2, 0.9 - penUp * 0.4); pen.rotation.set(0, 0.4 * penUp, -0.9 * penUp);
    const slam = (a: number) => (t < a - 0.6 ? 1 : t < a ? 1 - smooth(a - 0.6, a, t) * 0.2 : t < a + 0.12 ? smooth(a, a + 0.12, t) * 0 : smooth(a + 0.12, a + 0.8, t));
    const sY = t < FLASH ? slam(HIT) : t < T.then ? slam(T.vetoed) : t > T.right ? slam(T.vetoed2) : t > T.veto - 0.2 && t < T.nothing ? 0.45 + 0.05 * Math.sin(t * 9) : 1;
    stamp.position.set(0.25, 3.32 + sY * 5, 0.5); stamp.visible = sY < 0.99;

    // chambers: the first passage, then the override; meters fill to the share that voted yes
    const passH = k(T.n419 - 0.8, T.n419 + 0.5), passS = k(T.senate + 0.2, T.objection), ovH = k(T.n415 - 0.6, T.n415 + 0.5), ovS = k(T.n98 - 0.4, T.n98 + 0.4), demo = k(T.two2, T.voting);
    if (house.visible) { if (t > T.next3) paint(hs, 415, 5, ovH, k(T.n415 + 0.5, T.n415 + 0.8)); else if (t > T.two2) paint(hs, 0, 0, 0, 0); else paint(hs, 419, 4, passH, k(T.n419 + 0.6, T.n419 + 0.9)); }
    if (sen.visible) { if (t > T.next3) paint(ss, 98, 1, ovS, k(T.n98 + 0.4, T.n98 + 0.7)); else if (t > T.two2) paint(ss, 0, 0, 0, 0); else paint(ss, 100, 0, passS, 0); }
    const fillTo = (m: typeof hs.meter, f: number) => { m.fill.scale.y = Math.max(0.001, f * 12); m.line.show(0.95, 1); };
    fillTo(hs.meter, t > T.next3 ? ovH * (415 / 420) : t > T.two2 ? demo * (2 / 3) : passH * (419 / 423)); fillTo(ss.meter, t > T.next3 ? ovS * (98 / 99) : t > T.two2 ? demo * (2 / 3) : passS);

    // doj: one arc per group that can sue
    suits.forEach((g, i) => g.show(0.95, clamp((t - [T.survivors, T.states, T.congress][i] - 0.1) * 1.6)));

    // ---------- camera and labels ----------
    const cuts = (times: number[], shots: (() => Shot)[]) => { const b = beat(t, times); return {...shots[b.i](), punch: b.since}; };
    if (set === 'desk' && t < T.next) {
      lab('11:40 PM', D3([0, 9, -5.9]), -110, 60, FLASH + 0.1, T.bill, {color: GOLD});
      lab('DEADLINE: MIDNIGHT', D3([2.2, 8.4, -5.9]), 110, 110, T.midnight, T.bill);
      lab('UNSIGNED', D3([0.2, 3.3, 0.5]), 120, -60, T.law, T.vetoed - 0.1);
      return cuts([0, FLASH, T.bill - 0.1, T.signing - 0.2, T.vetoed - 0.3], [
        () => look(D3([1.2, 8.8 - 1.6 * k(0, FLASH), 6.2]), D3([0.2, 3.3, 0.5]), 26, {focus: 0.4}),
        () => look(D3([0.6, 10.2, 6 + 1.5 * k(0, T.bill)]), D3([0, 10.4, -5.9]), 26), () => look(D3([2.4, 12, 6.5]), D3([0.2, 3.2, 0.4]), 26, {focus: 0.4}),
        () => look(D3([-7, 9, 12]), D3([0, 3.6, -0.5]), 26), () => look(D3([2.2, 8.5, 5.8]), D3([0.2, 3.3, 0.5]), 26),
      ]);
    }
    if (set === 'desk') {
      lab('THE PRESIDENT', D3([0, 5.6, -4.6]), -120, -40, T.then, T.clock);
      lab('10 DAYS', D3([0, 8.2, -5.9]), 0, -70, T.ten, T.sign, {big: true, color: GOLD});
      lab('SUNDAYS SKIPPED', D3([-5.85, 7.4, -5.9]), -60, 80, T.sundays - 0.2, T.sign);
      lab('SIGN', D3([1.2, 3.8, 0.8]), 120, -50, T.sign, T.veto - 0.1, {color: GOLD});
      lab('VETO', D3([0.25, 5.8, 0.5]), -120, -40, T.veto, T.nothing - 0.1, {color: RED});
      lab('DO NOTHING', D3([0.2, 3.3, 0.5]), 120, -200, T.nothing, T.own - 0.2);
      lab('BECOMES LAW', D3([0.2, 3.3, 0.5]), -120, -200, T.own - 0.4, T.right, {color: GOLD});
      lab('DEC 16', D3([7.15, 7.4, -5.9]), 60, -80, T.deadline - 0.3, T.vetoed2, {color: GOLD});
      lab('HIS STATED REASONS', D3([0.2, 3.3, 0.5]), 0, -90, T.said, T.veto2 - 0.1);
      lab("VICTIMS' PRIVACY", D3([-0.6, 3.3, 0.2]), -110, 40, T.expose, T.veto2 - 0.1, {color: ICE});
      lab('UNCONSTITUTIONAL', D3([0.9, 3.3, 0.9]), 110, 70, T.unconst - 0.3, T.veto2 - 0.1, {color: ICE});
      return cuts([T.then - 0.2, T.clock - 0.1, T.ten - 0.1, T.sundays - 0.3, T.sign - 0.2, T.veto - 0.2, T.nothing - 0.2, T.right - 0.1, T.vetoed2 - 0.3, T.said - 0.1], [
        () => look(D3([6, 11, 20]), D3([0, 4.5, -2]), 26), () => look(D3([1, 10.3, 5.5]), D3([0, 10.1, -5.9]), 26), () => look(D3([0, 9.4, 12]), D3([0, 8.6, -5.9]), 26),
        () => look(D3([-4, 8, 4]), D3([-4.5, 7.4, -5.9]), 26), () => look(D3([3.5, 7, 5]), D3([0.8, 3.4, 0.5]), 26, {focus: 0.4}), () => look(D3([-2.5, 8, 6]), D3([0.2, 4.6, 0.4]), 26),
        () => look(D3([4, 8.2, 15]), D3([0, 3.9, -1.5]), 26), // calendar row above the caption band () => look(D3([5, 8.5, 2]), D3([6.5, 7.6, -5.9]), 26), () => look(D3([2.2, 8.5, 5.8]), D3([0.2, 3.3, 0.5]), 26),
        () => look(D3([0.3, 9.5, 3.2]), D3([0.2, 3.25, -0.4]), 26), // bill sits below the caption band
      ]);
    }
    if (set === 'doj') {
      lab('SURVIVORS', J3([-14, 3.6, 22]), -40, -90, T.survivors, T.justice);
      lab('STATES', J3([0, 4, 26]), 0, -90, T.states, T.justice);
      lab('CONGRESS', J3([14, 2.8, 22]), 40, -90, T.congress, T.justice);
      lab('JUSTICE DEPARTMENT', J3([0, 9, 4]), 0, -80, T.justice, 1e9, {color: ICE});
      lab('FILES HELD BACK', J3([0, 2.2, 8]), 110, 60, T.held - 0.2, 1e9, {color: GOLD});
      return cuts([T.lets - 0.2, T.survivors - 0.1, T.states - 0.1, T.congress - 0.1, T.sue - 0.1, T.justice - 0.1, T.held - 0.3], [
        () => look(J3([0, 40, 100]), J3([0, 3, 12]), 26), () => look(J3([-10, 7, 36]), J3([-14, 2, 22]), 26, {focus: 0.4}), () => look(J3([3, 7, 40]), J3([0, 2, 26]), 26, {focus: 0.4}),
        () => look(J3([18, 7, 36]), J3([14, 2, 22]), 26, {focus: 0.4}), () => look(J3([0, 30, 80]), J3([0, 3, 14]), 26), () => look(J3([6, 10, 40]), J3([0, 5, 4]), 26), () => look(J3([5, 4, 20]), J3([0, 1.5, 7.6]), 26, {focus: 0.5}),
      ]);
    }
    if (set === 'house' || set === 'sen') {
      const H = set === 'house', P = H ? H3 : S3, ch = H ? hs : ss;
      lab(H ? 'HOUSE: 435 SEATS' : 'SENATE: 100 SEATS', P([0, 1, -(H ? 13 : 7.5)]), 0, -150, t > T.next3 ? T.next3 : t > T.two2 ? T.two2 : H ? T.house - 0.3 : T.senate - 0.3, 1e9);
      if (t < T.two2) lab(H ? '419 YES · 4 NO' : 'NO OBJECTION', P([0, 2, 1]), 0, 170, H ? T.n419 : T.objection - 0.4, 1e9, {big: true, color: GOLD});
      else if (t > T.next3) lab(H ? '415 YES · 5 NO' : '98 YES · 1 NO', P([0, 2, 1]), 0, 170, H ? T.n415 : T.n98, 1e9, {big: true, color: GOLD});
      lab('2/3', add(P(ch.meter.top), [0, 0, 0]), -80, 0, t > T.next3 ? T.next3 : t > T.two2 ? T.two2 : 1e9, 1e9, {color: ICE});
      const mx = ch.meter.top[0], wide = (): Shot => look(P([H ? 6 : 4, H ? 72 : 44, H ? 66 : 40]), P([H ? 3 : 2, 0, -3]), 26), close = (): Shot => look(P([H ? -8 : -5, H ? 22 : 14, H ? 24 : 15]), P([H ? -6 : -3.5, 0, -6]), 26, {focus: 0.4});
      const meterShot = (): Shot => look(P([mx * 0.5, 30, 62]), P([mx * 0.5, 3, -2]), 26);
      if (t > T.two2 && t < T.next3) return cuts([T.two2 - 0.1], [meterShot]);
      return H ? cuts([t > T.next3 ? T.next3 - 0.1 : T.house - 0.3, t > T.next3 ? T.house2 : T.n419 - 0.2, t > T.next3 ? T.n415 + 0.3 : T.n419 + 0.6], [wide, close, meterShot])
        : cuts([t > T.next3 ? T.senate2 - 0.2 : T.next2 - 0.1, t > T.next3 ? T.n98 + 0.2 : T.objection - 0.5], [wide, meterShot]);
    }
    if (set === 'cap') {
      lab('H.R. 185', C3([0, 10.4, 13]), 120, -60, T.bill2, T.lets - 0.1, {color: GOLD});
      lab('BECAME LAW', C3([0, 8, 13]), -120, 60, T.anyway - 0.2, T.heres, {color: GOLD});
      lab('HOUSE', C3([-14.5, 7.5, 4.5]), -60, -70, T.every, T.house - 0.3); lab('SENATE', C3([14.5, 7.5, 4.5]), 60, -70, T.chambers - 0.4, T.house - 0.3);
      lab('BACK TO CONGRESS', C3([0, 9, 13]), 0, -100, T.sends, T.two2 - 0.1, {color: RED});
      lab('NEEDS 2/3 OF BOTH', C3([0, 20, 0]), 0, -60, T.overrule, T.two2 - 0.1, {color: ICE});
      lab('BOTH CHAMBERS', C3([0, 20, 0]), 0, -60, T.voting, T.next3 - 0.1, {color: ICE});
      lab('NO SIGNATURE NEEDED', C3([0, 7.6, 13]), 120, 70, T.signature, T.first - 0.1, {color: GOLD});
      lab('FIRST OVERRIDE SINCE 2021', C3([0, 20, 0]), 0, -60, T.first, T.justice2 - 0.1, {big: true, color: GOLD});
      return cuts([T.next - 0.1, T.anyway - 0.3, T.heres - 0.1, T.bill2 - 0.1, T.two - 0.4, T.every - 0.1, T.chambers - 0.4, T.veto2 - 0.1, T.overrule - 0.2, T.voting - 0.2, T.signature - 0.1, T.first - 0.2], [
        () => look(C3([30, 34, 130]), C3([0, 9, 0]), 26), () => look(C3([6, 12, 34]), C3([0, 9, 13]), 26, {focus: 0.4}), () => look(C3([-28, 26, 110 - 20 * k(T.heres, T.bill2)]), C3([0, 9, 2]), 26),
        () => look(C3([2.5, 10.5, 30]), C3([0, 9, 13]), 26, {focus: 0.5}), () => look(C3([-3, 10, 28]), C3([0, 8.6, 13]), 26, {focus: 0.5}), () => look(C3([0, 30, 120]), C3([0, 7, 0]), 26),
        () => look(C3([24, 16, 60]), C3([8, 6, 0]), 26), () => look(C3([10, 40, 120]), C3([0, 12, 0]), 26), () => look(C3([-20, 30, 110]), C3([0, 10, 0]), 26), () => look(C3([0, 24, 100]), C3([0, 10, 0]), 26),
        () => look(C3([4, 11, 30]), C3([0, 8.6, 13]), 26, {focus: 0.5}), () => look(C3([20, 28, 120]), C3([0, 11, 4]), 26),
      ]);
    }
    lab('THE COURTS', K3([0, 11.5, 0.5]), 0, -70, T.court - 0.3, 1e9, {big: true, color: ICE});
    return cuts([T.justice2 - 0.2, T.court - 0.3, T.so - 0.1], [
      () => look(K3([-14, 16, 90]), K3([0, 6, 2]), 26), () => look(K3([8, 11, 60]), K3([0, 7, 3]), 26), () => look(K3([0, 12 + 8 * k(T.so, T.end), 70 + 40 * k(T.so, T.end + 1)]), K3([0, 6, 2]), 26),
    ]);
  };
  return {scene, update, labels: () => labels, look: true, dof: true};
};

export const Veto: React.FC<{blur: number}> = ({blur}) => {
  const frame = useCurrentFrame(), {fps, width, height} = useVideoConfig();
  return <AbsoluteFill style={{background: '#000'}}><Stage t={frame / fps} fps={fps} width={width} height={height} build={build} blur={blur} /></AbsoluteFill>;
};
