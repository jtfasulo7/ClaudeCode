import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import data from '../public/octane/words.json';
import {Stage, type Label, type Shot, type World} from './engine/Stage';
import {clamp, mix, rimmed, rng, smooth, TAU} from './engine/surfaces';
import {beat, Build, copies, glowLine, put, type V3} from './engine/kit';
import {at, type Word} from './timing';

/** What the octane number at the pump means. Everyday-series look (dark diagram finish, gold accent). Sets, far apart, one on
 * screen at a time: ENG (a cut-open cylinder: piston, rod, crank, valves, spark plug, the fuel-air charge, the flame front and
 * the end gas that knocks), PUMP (three grade buttons and a finger), LAB (the 1928-style single-cylinder test engine, two
 * reference fuels and the 87 blend) and DYNO (a car on rollers, the AAA comparison, the $2.1 billion pile).
 * Times come from public/octane/words.json. The first second plays the knock itself (startling cold open). */
const words: Word[] = data;
const w = (s: string, n = 0) => at(words, s, n);
const T = {
  power: w('power'), set: w('set'), at2: w('at', 1), b87: w('87'), b89: w('89'), b93: w('93', 1), each: w('each'), squeezed: w('squeezed'), explodes: w('explodes'),
  inside: w('inside'), crushes: w('crushes'), tiny: w('tiny'), spark: w('spark'), flame: w('flame'), across: w('across'), but: w('but'), hot: w('hot'),
  ahead: w('ahead'), wait: w('wait'), goes: w('goes'), once: w('once'), knock: w('knock'), pressure: w('pressure'), spike: w('spike'), hammers: w('hammers'), ping: w('ping'),
  number2: w('number', 1), y1928: w('1928'), still: w('still'), iso: w('isooctane'), barely: w('barely'), n100: w('100'), heptane: w('heptane'), right: w('right'), n0: w('0'),
  regular: w('regular'), mix: w('mix'), engines: w('engines'), turbos: w('turbos'), most: w('most'), y2016: w('2016'), aaa: w('aaa'), no: w('no'), better: w('better'),
  american: w('american'), b21: w('21'), so2: w('so', 2), patient: w('patient'), unless: w('unless'), paying: w('paying'), end: words[words.length - 1].e,
};
export const OCTANE = {total: T.end + 1.4};

const ENG: V3 = [0, 0, 0], PUMP: V3 = [0, 0, -300], LAB: V3 = [-300, 0, 0], DYNO: V3 = [300, 0, 0];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const GOLD = '#ffd27a', ICE = '#8fe3ff', RED = '#ff5a5a', FIRE = '#ff8a2a';
const canvasTex = (w: number, h: number, draw: (x: CanvasRenderingContext2D) => void) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};
const glowM = (color: string, k = 1) => new THREE.MeshPhysicalMaterial({color: '#050505', emissive: color, emissiveIntensity: k, roughness: 0.5, transparent: true});

// crank geometry: piston height from crank angle (0 = top dead centre)
const CR = 2.2, ROD = 6, YC = -5;
const pistonY = (a: number) => YC + CR * Math.cos(a) + Math.sqrt(ROD * ROD - (CR * Math.sin(a)) ** 2);
const HEAD = 5.6; // underside of the cylinder head

const build = (): World => {
  const scene = new THREE.Scene(), r = rng(9);
  const sets = [ENG, PUMP, LAB, DYNO].map((p) => { const g = new THREE.Group(); g.position.set(...p); scene.add(g); return g; });
  const [eng, pump, lab, dyno] = sets;
  const steel = new THREE.MeshPhysicalMaterial({color: '#9aa3ad', metalness: 0.85, roughness: 0.32, clearcoat: 0.4});
  const iron = new THREE.MeshPhysicalMaterial({color: '#4a5058', metalness: 0.7, roughness: 0.55});
  const cutM = new THREE.MeshPhysicalMaterial({color: '#c9ced4', metalness: 0.6, roughness: 0.25}); // the bright cut face
  const dark = new THREE.MeshPhysicalMaterial({color: '#1a1d22', roughness: 0.6});
  const sil = rimmed({color: '#15181d', roughness: 0.6}, '#3f6fa8', 2.2);
  const floorM = new THREE.MeshStandardMaterial({color: '#14171c', roughness: 0.9});
  sets.forEach((g) => { const f = new THREE.Mesh(new THREE.PlaneGeometry(160, 160).rotateX(-Math.PI / 2), floorM); f.position.y = -9; f.receiveShadow = true; g.add(f); });

  // ---------- ENG: cut-open cylinder ----------
  const blk = new Build(2);
  for (const s of [-1, 1]) { blk.box(iron, 1.4, 9, 7, [s * 3.7, 1, -0.2]); blk.box(cutM, 1.4, 9, 0.06, [s * 3.7, 1, 3.33], [0, 0, 0], 0.01); } // walls, with a bright cut face
  blk.box(iron, 8.8, 9, 0.6, [0, 1, -3.4]); // back wall
  blk.box(iron, 9.6, 2.2, 7.4, [0, HEAD + 1.1, -0.2]); blk.box(cutM, 9.6, 2.2, 0.06, [0, HEAD + 1.1, 3.53], [0, 0, 0], 0.01);
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) blk.box(iron, 1.1, 0.25, 7.2, [s * 4.95, -2.6 + i * 1.6, -0.3], [0, 0, 0], 0.05); // cooling fins, outside the walls only
  for (const s of [-1, 1]) blk.bolt(steel, 0.32, [s * 4.2, HEAD + 2.2, 1.8]);
  eng.add(blk.done());
  const plug = new Build(2); plug.cyl(new THREE.MeshPhysicalMaterial({color: '#f2efe8', roughness: 0.3, clearcoat: 1}), 0.42, 2.6, [0, HEAD + 2.6, 0.8]); plug.cyl(steel, 0.55, 0.9, [0, HEAD + 1.3, 0.8], 'y', 6); plug.cyl(steel, 0.08, 0.5, [0, HEAD - 0.15, 0.8]);
  eng.add(plug.done());
  const valves = [-1.9, 1.9].map((x) => { const v = new Build(2); v.cyl(steel, 0.12, 2.6, [0, 1.3, 0]); v.cyl(steel, 0.85, 0.16, [0, 0, 0], 'y', 32, 0.4); const g = v.done(); g.position.set(x, HEAD - 0.1, 0.3); eng.add(g); return g; });
  const piston = new THREE.Group(); { const p = new Build(2); p.cyl(steel, 2.92, 2.5, [0, 0, 0]); for (let i = 0; i < 3; i++) p.ring(dark, 2.7, 2.94, 0.14, [0, 0.8 - i * 0.38, 0]); p.cyl(steel, 0.45, 5.6, [0, -0.6, 0], 'z'); piston.add(p.done()); } eng.add(piston);
  const rod = new Build(2); rod.box(steel, 0.8, ROD, 0.7, [0, -ROD / 2, 0]); rod.ring(steel, 0.5, 0.95, 0.75, [0, -ROD, 0], 'z'); const rodG = rod.done(); eng.add(rodG);
  const crank = new THREE.Group(); { const c = new Build(2); c.cyl(iron, 3.2, 0.9, [0, 0, -1.2], 'z'); c.cyl(iron, 3.2, 0.9, [0, 0, 1.2], 'z'); c.box(iron, 4, 2.2, 3.3, [0, -2.2, 0]); c.cyl(steel, 0.55, 3.4, [0, CR, 0], 'z'); c.cyl(steel, 0.7, 6, [0, 0, 0], 'z'); crank.add(c.done()); }
  crank.position.set(0, YC, 0); eng.add(crank);
  // the charge: fuel and air between piston and head; the flame front; the end-gas pocket; the spark
  const gasM = new THREE.MeshPhysicalMaterial({color: '#000', emissive: ICE, emissiveIntensity: 0.35, transparent: true, opacity: 0.35, depthWrite: false, roughness: 1});
  const gas = new THREE.Mesh(new THREE.BoxGeometry(5.8, 1, 5.8), gasM); eng.add(gas);
  const flameM = glowM(FIRE, 2.2); flameM.opacity = 0.85; flameM.depthWrite = false;
  const flame = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 20, 0, TAU, 0, Math.PI / 2).rotateX(Math.PI), flameM); flame.position.set(0, HEAD, 0.8); eng.add(flame);
  const endM = glowM('#fff1b0', 3); endM.depthWrite = false; const endGas = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), endM); endGas.position.set(2.1, 0, 0.6); eng.add(endGas);
  const sparkM = glowM('#e8f6ff', 6); const spark = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 8), sparkM); spark.position.set(0, HEAD - 0.35, 0.8); eng.add(spark);
  const pings = [0, 1, 2].map(() => { const pts: V3[] = Array.from({length: 49}, (_, i) => [Math.cos((i / 48) * TAU), Math.sin((i / 48) * TAU), 0]); const g = glowLine(pts, GOLD, 2.2); g.line.position.set(2.1, 2, 3.6); eng.add(g.line); return g; });
  // pressure trace below the engine: a smooth hump, then the knock spike with its ringing
  const smoothP: V3[] = [], knockP: V3[] = [];
  for (let i = 0; i <= 80; i++) { const u = i / 80, x = -4 + u * 8, hump = Math.exp(-(((u - 0.45) / 0.16) ** 2)); smoothP.push([x, -7.6 + hump * 2.2, 4]); const s = u > 0.5 ? Math.exp(-(u - 0.5) * 14) : 0; knockP.push([x, -7.6 + hump * 2.2 + (u > 0.5 ? 2.2 * s + 0.9 * s * Math.sin((u - 0.5) * 120) : 0), 4.05]); }
  const trace = glowLine(smoothP, ICE, 2.2), spike = glowLine(knockP, RED, 2.6); eng.add(trace.line, spike.line);
  // turbo: a snail housing fed into the head
  const turbo = new THREE.Group(); { const tb = new Build(2); tb.add(steel, new THREE.TorusGeometry(1.5, 0.75, 16, 40), [0, 0, 0]); tb.cyl(steel, 0.9, 1.4, [0, 0, 0], 'z'); tb.cyl(iron, 0.5, 3.4, [-2.4, 0.6, 0], 'x'); turbo.add(tb.done()); }
  const wheelT = new THREE.Group(); { const wb = new Build(2); for (let i = 0; i < 8; i++) wb.box(cutM, 0.12, 1.1, 0.5, [Math.cos((i / 8) * TAU) * 0.5, Math.sin((i / 8) * TAU) * 0.5, 0.75], [0, 0, (i / 8) * TAU]); wheelT.add(wb.done()); } turbo.add(wheelT);
  turbo.position.set(7.6, HEAD + 0.6, 0.6); eng.add(turbo);

  // ---------- PUMP ----------
  const pb = new Build(2); pb.box(dark, 6, 14, 3, [0, -2, 0], [0, 0, 0], 0.3); pb.box(iron, 6.4, 0.6, 3.4, [0, 5.3, 0]); pb.box(iron, 6.6, 1.2, 3.6, [0, -9, 0]);
  pb.box(new THREE.MeshPhysicalMaterial({color: '#0a0c10', roughness: 0.15, clearcoat: 1}), 4.4, 2.6, 0.2, [0, 3, 1.55], [0, 0, 0], 0.1);
  pb.box(iron, 1, 2.4, 1, [3.4, -1, 0.4]); pump.add(pb.done()); // holster
  const screenT = canvasTex(440, 260, (x) => { x.fillStyle = '#0a1a12'; x.fillRect(0, 0, 440, 260); const g = x.createLinearGradient(0, 0, 0, 260); g.addColorStop(0, '#12382a'); g.addColorStop(1, '#06140e'); x.fillStyle = g; x.fillRect(12, 12, 416, 236); }); // no digits: the screen sits in the caption band
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(4, 2.3), new THREE.MeshBasicMaterial({map: screenT})); screen.position.set(0, 3, 1.67); pump.add(screen);
  const btn = ['87', '89', '93'].map((n, i) => {
    const tex = canvasTex(256, 256, (x) => { x.fillStyle = '#ffffff'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#111'; x.font = 'bold 150px Arial'; x.textAlign = 'center'; x.fillText(n, 128, 180); });
    const m = new THREE.MeshPhysicalMaterial({color: '#2a2d33', emissive: '#ffffff', emissiveMap: tex, map: tex, emissiveIntensity: 0.2, roughness: 0.3, clearcoat: 1});
    const b = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.5, 0.35), [dark, dark, dark, dark, m, dark]); b.position.set(-1.8 + i * 1.8, -0.6, 1.6); pump.add(b); return {b, m};
  });
  const hose = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[3.4, 0.2, 0.6], [4.6, -3, 1.2], [4.2, -7.5, 1.5], [2.5, -8.4, 2.4]].map((p) => new THREE.Vector3(...(p as V3)))), 40, 0.25, 10), dark); pump.add(hose);
  const nozzle = new Build(2); nozzle.box(iron, 0.7, 1.6, 0.8, [3.4, 0.4, 0.6]); nozzle.cyl(steel, 0.18, 1.6, [3.4, -0.6, 1.2], 'z'); pump.add(nozzle.done());
  const finger = new THREE.Group(); { const f = new Build(2); f.add(sil, new THREE.CapsuleGeometry(0.42, 2.6, 8, 16), [0, 0, 0], [Math.PI / 2, 0, 0]); f.add(sil, new THREE.CapsuleGeometry(0.6, 1.2, 8, 16), [0.5, -0.8, 3.6], [Math.PI / 2, 0, 0.2]); finger.add(f.done()); }
  pump.add(finger);
  const bars = [7, 9, 13].map((h, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1, 1.1).translate(0, 0.5, 0), glowM(i === 2 ? GOLD : '#c9b27a', 1.2)); m.position.set(6.5 + i * 1.6, -8.4, 0.5); m.userData.h = h; pump.add(m); return m; });

  // ---------- LAB: single-cylinder test engine, reference fuels, the blend ----------
  const lb = new Build(2); lb.box(iron, 12, 1.2, 6, [0, -8.4, 0]); lb.box(dark, 4.4, 6, 4.4, [0, -4.8, 0], [0, 0, 0], 0.2); lb.box(iron, 3.6, 4, 3.6, [0, 0.2, 0]);
  for (let i = 0; i < 6; i++) lb.box(iron, 4.6, 0.25, 4.6, [0, -1.5 + i * 0.7, 0], [0, 0, 0], 0.05);
  lb.box(steel, 4, 1.2, 4, [0, 2.8, 0]); lb.cyl(steel, 0.3, 3, [0, 4.6, 0]); lb.box(iron, 1, 7, 1, [-5, -4.3, -1]);
  lab.add(lb.done());
  const fly = new THREE.Group(); { const fb = new Build(2); fb.ring(iron, 3, 3.6, 0.8, [0, 0, 0], 'z'); fb.cyl(steel, 0.6, 1.2, [0, 0, 0], 'z'); for (let i = 0; i < 5; i++) fb.box(iron, 0.35, 3, 0.4, [Math.cos((i / 5) * TAU) * 1.6, Math.sin((i / 5) * TAU) * 1.6, 0], [0, 0, (i / 5) * TAU + Math.PI / 2]); fly.add(fb.done()); }
  fly.position.set(-5, -1.2, 1.2); lab.add(fly);
  const dialT = canvasTex(256, 256, (x) => { x.fillStyle = '#efece4'; x.beginPath(); x.arc(128, 128, 124, 0, TAU); x.fill(); x.strokeStyle = '#222'; x.lineWidth = 4; for (let i = 0; i <= 10; i++) { const a = Math.PI * (0.8 + (i / 10) * 1.4); x.beginPath(); x.moveTo(128 + Math.cos(a) * 100, 128 + Math.sin(a) * 100); x.lineTo(128 + Math.cos(a) * 118, 128 + Math.sin(a) * 118); x.stroke(); }
    x.fillStyle = '#c22'; x.fillRect(196, 150, 30, 10); });
  const dial = new THREE.Mesh(new THREE.CircleGeometry(1.8, 48), new THREE.MeshBasicMaterial({map: dialT})); dial.position.set(4.2, 1.5, 2.3); lab.add(dial);
  const dialBox = new Build(2); dialBox.cyl(iron, 2, 0.6, [4.2, 1.5, 2], 'z'); dialBox.box(iron, 0.5, 4, 0.5, [4.2, -1.6, 1.6]); lab.add(dialBox.done());
  const needle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.5, 0.05).translate(0, 0.7, 0), new THREE.MeshBasicMaterial({color: '#c22'})); needle.position.set(4.2, 1.5, 2.36); lab.add(needle);
  const glassM = new THREE.MeshPhysicalMaterial({color: '#ffffff', roughness: 0.05, transmission: 0.9, thickness: 0.3, transparent: true, opacity: 0.35, depthWrite: false});
  const flask = (x: number, col: string) => { const g = new THREE.Group(), liq = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 1, 40).translate(0, 0.5, 0), glowM(col, 0.9)); liq.material.opacity = 0.9;
    g.add(liq, new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 3.4, 40, 1, true).translate(0, 1.7, 0), glassM)); g.position.set(x, -7.8, 4.5); lab.add(g); return {g, liq}; };
  const isoF = flask(-3.4, GOLD), hepF = flask(3.4, RED), mixF = flask(0, GOLD), mixRed = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 1, 40).translate(0, 0.5, 0), glowM(RED, 0.9)); mixF.g.add(mixRed);

  // ---------- DYNO: a car on rollers, bars for power and mileage, a pile of money ----------
  const carM = rimmed({color: '#20252c', roughness: 0.35, clearcoat: 1}, '#3f6fa8', 2.4);
  const car = new Build(2); car.box(carM, 11, 2, 4.6, [0, -5.4, 0], [0, 0, 0], 0.6); car.box(carM, 6, 1.8, 4.2, [-0.6, -3.6, 0], [0, 0, 0], 0.7); car.box(new THREE.MeshPhysicalMaterial({color: '#0a0d12', roughness: 0.1, clearcoat: 1}), 5.6, 1.4, 4.3, [-0.6, -3.5, 0], [0, 0, 0], 0.5);
  dyno.add(car.done());
  const wheels = [-3.6, 3.6].map((x) => { const g = new THREE.Group(), wb = new Build(2); wb.cyl(dark, 1.35, 1, [0, 0, 0], 'z'); wb.cyl(steel, 0.7, 1.05, [0, 0, 0], 'z'); for (let i = 0; i < 5; i++) wb.box(iron, 0.2, 1.2, 0.2, [Math.cos((i / 5) * TAU) * 0.4, Math.sin((i / 5) * TAU) * 0.4, 0.55], [0, 0, (i / 5) * TAU]); g.add(wb.done()); g.position.set(x, -6.6, 2.3); dyno.add(g); return g; });
  const rollers = [-3.6, 3.6].map((x) => { const g = new THREE.Group(), rb = new Build(2); rb.cyl(steel, 0.6, 2.4, [-0.75, 0, 0], 'z'); rb.cyl(steel, 0.6, 2.4, [0.75, 0, 0], 'z'); g.add(rb.done()); g.position.set(x, -8.5, 2.3); dyno.add(g); return g; });
  const dbase = new Build(2); dbase.box(iron, 14, 0.6, 7, [0, -9, 0]); dyno.add(dbase.done());
  const meter = (x: number, col: string) => { const m = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1, 1.2).translate(0, 0.5, 0), glowM(col, 1.3)); m.position.set(x, -8.7, -3.5); dyno.add(m); return m; };
  const powB = [meter(-2.5, GOLD), meter(-1.1, ICE)], mpgB = [meter(1.1, GOLD), meter(2.5, ICE)];
  const NB = 140, billM = new THREE.MeshPhysicalMaterial({color: '#3d6b45', roughness: 0.7, emissive: '#1d3a22', emissiveIntensity: 0.5});
  const bills = copies(new THREE.BoxGeometry(1.4, 0.08, 0.65), billM, NB); dyno.add(bills);
  const billP = Array.from({length: NB}, (_, i) => [(r() - 0.5) * 4.5, i, (r() - 0.5) * 2.4, r() * TAU, r()]);

  // ---------- each frame ----------
  let labels: Label[] = [];
  const look = (from: V3, to: V3, fov = 26, extra: Partial<Shot> = {}): Shot => {
    const dd = [from[0] - to[0], from[1] - to[1], from[2] - to[2]], D = Math.hypot(...dd);
    return {at: to, dist: D, az: (Math.atan2(dd[0], dd[2]) * 180) / Math.PI, el: (Math.asin(dd[1] / D) * 180) / Math.PI, fov, fog: '#0e1013', haze: 0.02, env: 0.8, key: 0.9, ...extra};
  };
  const update = (t0: number): Shot => {
    const cold = t0 < 1.0, t = cold ? T.goes - 0.1 + t0 * 1.6 : t0; // startling cold open: the first second plays the knock itself
    const k = (a: number, b: number) => smooth(a, b, t), L: Label[] = []; labels = L;
    const lab2 = (text: string, p: V3, dx: number, dy: number, a: number, b = 1e9, extra: Partial<Label> = {}) => { const o = k(a, a + 0.3) * (1 - k(b - 0.2, b)); if (o > 0) L.push({text, at: p, dx, dy, k: o, ...extra}); };
    const cuts = (times: number[], shots: (() => Shot)[]) => { const b = beat(t, times); return {...shots[b.i](), punch: b.since}; };
    const set = cold ? 'eng' : t < T.inside - 0.2 ? 'pump' : t < T.number2 - 0.2 ? 'eng' : t < T.engines - 0.2 ? 'lab' : t < T.y2016 - 0.2 ? 'eng' : t < T.so2 - 0.2 ? 'dyno' : 'pump';
    eng.visible = set === 'eng'; pump.visible = set === 'pump'; lab.visible = set === 'lab'; dyno.visible = set === 'dyno';
    const e3 = (p: V3) => add(ENG, p), p3 = (p: V3) => add(PUMP, p), l3 = (p: V3) => add(LAB, p), d3 = (p: V3) => add(DYNO, p);

    // engine: the piston comes up on "crushes" and sits at the top; in the turbo beat the crank keeps turning
    const turboOn = t > T.engines - 0.3 && t < T.y2016, spin = turboOn ? (t - T.engines) * 9 : 0;
    const ang = turboOn ? Math.PI + spin : Math.PI * (1 - k(T.crushes - 0.2, T.tiny + 0.2)) + (t > T.hammers && t < T.ping + 0.4 ? 0.06 * Math.sin(t * 90) * (1 - k(T.hammers, T.ping + 0.4)) : 0);
    const py = pistonY(ang); piston.position.set(0, py, 0.3);
    const pin: V3 = [CR * Math.sin(ang), YC + CR * Math.cos(ang), 0]; crank.rotation.z = -ang;
    rodG.position.set(0, py - 0.6, 0.3); rodG.rotation.z = Math.atan2(pin[0], py - 0.6 - pin[1]);
    const top = py + 1.25, ch = Math.max(0.05, HEAD - top); gas.scale.set(1, ch, 1); gas.position.set(0, top + ch / 2, 0.3);
    const heat = k(T.but + 0.2, T.hot + 0.2); (gasM.emissive as THREE.Color).set(new THREE.Color(ICE).lerp(new THREE.Color(FIRE), heat * 0.75)); gasM.emissiveIntensity = 0.35 + heat * 0.5;
    const fl = k(T.flame - 0.1, T.across + 0.6) * 0.55 + k(T.ahead, T.goes) * 0.1, lit = t > T.spark - 0.05 && !turboOn && t < T.number2;
    flame.visible = lit && fl > 0.01; flame.scale.set(mix(0.3, 2.95, fl), Math.min(ch, mix(0.3, 4.5, fl)), mix(0.3, 2.95, fl)); flame.position.set(0, HEAD, 0.3);
    spark.visible = t > T.spark - 0.05 && t < T.spark + 0.35 && Math.sin(t * 80) > -0.3;
    const pocket = k(T.ahead - 0.1, T.ahead + 0.5) * (t < T.number2 ? 1 : 0), boom = k(T.goes - 0.05, T.goes + 0.15), fade = k(T.once + 0.3, T.knock + 0.9);
    endGas.visible = pocket > 0.01; endGas.position.set(2.0, top + ch * 0.5, 0.6); endGas.scale.setScalar(Math.min(ch * 0.55, 0.6 + boom * 1.2) * (1 - fade * 0.4)); endM.emissiveIntensity = mix(0.8, 6, boom) * (1 - fade * 0.6); (endM.emissive as THREE.Color).set(boom > 0.05 ? '#fff1b0' : '#ffb347');
    pings.forEach((g, i) => { const u = clamp((t - T.ping + 0.1 - i * 0.18) / 0.9); g.show(0.9 * (1 - u) * (u > 0 ? 1 : 0), 1); g.line.scale.setScalar(0.5 + u * 5); });
    if (cold) pings.forEach((g, i) => { const u = clamp((t0 - 0.12 - i * 0.15) / 0.7); g.show(0.9 * (1 - u) * (u > 0 ? 1 : 0), 1); g.line.scale.setScalar(0.5 + u * 5); });
    trace.show(0.85 * k(T.pressure - 0.3, T.pressure) * (t < T.number2 - 0.2 ? 1 : 0), k(T.pressure - 0.3, T.spike + 0.3)); spike.show(0.95 * k(T.spike, T.spike + 0.2) * (t < T.number2 - 0.2 ? 1 : 0), k(T.spike, T.hammers + 0.3));
    valves.forEach((v, i) => { v.position.y = HEAD - 0.1 - (turboOn ? 0.5 * Math.max(0, Math.sin(spin * 0.5 + i * Math.PI)) : 0); });
    turbo.visible = turboOn; turbo.scale.setScalar(k(T.engines - 0.2, T.turbos) * (1 - k(T.most, T.most + 0.5)) + 0.001); wheelT.rotation.z = t * 40;

    // pump: buttons light up as they are named; the squeeze bars rise; at the end 93 dims and the finger presses 87
    const litB = [t > T.b87 - 0.1 && t < T.each, t > T.b89 - 0.1 && t < T.each, t < T.at2 || (t > T.b93 - 0.1 && t < T.each)];
    btn.forEach((b, i) => { const endK = t > T.so2 ? (i === 0 ? 0.25 + 0.6 * k(T.paying - 0.6, T.paying) : 0.15 * (1 - k(T.so2, T.patient))) : 0; b.m.emissiveIntensity = 0.12 + (litB[i] ? 0.55 : 0) + endK; });
    const press = k(T.paying - 0.8, T.paying - 0.2) * (1 - k(T.paying + 0.4, T.end)); finger.position.set(-1.8 + 0.2, -0.6 + 0.2, 1.6 + 0.35 + 3 - press * 3 + 6 * (1 - k(T.unless - 0.4, T.unless + 0.6))); finger.visible = t > T.unless - 0.5;
    bars.forEach((b, i) => { const g = k(T.squeezed - 0.2 + i * 0.25, T.explodes + 0.3 + i * 0.25); b.scale.set(1, Math.max(0.01, b.userData.h * g), 1); b.visible = t > T.each - 0.2 && t < T.inside; });

    // lab: flywheel turns; needle low for iso-octane, swings for heptane; the blend fills 87 / 13
    fly.rotation.z = -t * 3; const isoK = k(T.iso - 0.2, T.iso + 0.4), hepK = k(T.heptane - 0.2, T.heptane + 0.4), mixK = k(T.mix - 0.3, T.regular + 1.4);
    const knockAmt = t > T.right - 0.3 && t < T.regular - 0.3 ? 0.85 + 0.04 * Math.sin(t * 8) : t > T.regular - 0.3 ? 0.42 : 0.12;
    needle.rotation.z = -mix(-1.25, 1.25, knockAmt) + Math.PI * 0.05;
    isoF.liq.scale.y = Math.max(0.01, isoK * 2.6); hepF.liq.scale.y = Math.max(0.01, hepK * 2.6); isoF.g.visible = t > T.iso - 0.4; hepF.g.visible = t > T.heptane - 0.4; mixF.g.visible = t > T.regular - 0.5;
    mixF.liq.scale.y = Math.max(0.01, mixK * 2.6 * 0.87); mixRed.scale.y = Math.max(0.01, mixK * 2.6 * 0.13); mixRed.position.y = mixK * 2.6 * 0.87;

    // dyno: wheels turn on the rollers; two equal pairs of bars; the money falls into a pile
    wheels.forEach((g) => (g.rotation.z = -t * 6)); rollers.forEach((g) => (g.rotation.z = t * 13));
    const pw = k(T.no - 0.2, T.no + 0.6), mp = k(T.better - 0.2, T.better + 0.6); powB.forEach((b) => b.scale.set(1, Math.max(0.01, pw * 9), 1)); mpgB.forEach((b) => b.scale.set(1, Math.max(0.01, mp * 8), 1)); // equal pairs: 87 and 93 gave the same
    const fall = t - T.american + 0.2;
    billP.forEach(([x, i, z, rot, j], n) => { const t1 = fall - (i as number) * 0.02; const y = t1 < 0 ? 40 : Math.max(-8.6 + ((n * 0.06) % 3.4) * (1 - Math.abs(x as number) / 5), 14 - t1 * t1 * 22); put(bills, n, (x as number) * 0.9, t1 < 0 ? 999 : y, (z as number) + 7.5, 1, 0.1 * (j as number), rot as number, 0.06 * Math.sin(n)); });
    bills.visible = t > T.american - 0.3;

    // ---------- camera and labels, phrase by phrase ----------
    if (set === 'eng' && t < T.number2) {
      if (cold) return {...look(e3([3.4, 5, 19 - 2 * t0]), e3([1.0, 3.4, 0]), 26, {focus: 0.4}), punch: t0};
      lab2('FUEL + AIR', e3([-1.4, top + ch * 0.5, 2.8]), -120, 30, T.inside + 0.3, T.spark);
      lab2('SPARK', e3([0, HEAD - 0.35, 0.8]), -110, -40, T.spark, T.flame + 0.3, {color: ICE});
      lab2('FLAME FRONT', e3([-1.2, HEAD - 0.8, 2.6]), -110, 50, T.flame, T.but);
      lab2('HOT', e3([1.8, top + ch * 0.5, 2.8]), 110, 30, T.hot - 0.1, T.ahead, {color: FIRE});
      lab2('FUEL AHEAD OF THE FLAME', e3([2.0, top + ch * 0.5, 1.4]), 110, 60, T.ahead + 0.2, T.goes);
      lab2('KNOCK', e3([2.0, top + ch * 0.5, 1.4]), 100, -50, T.knock - 0.1, T.ping + 0.6, {big: true, color: RED});
      lab2('PRESSURE', e3([-3.6, -7.2, 4]), -80, 40, T.pressure, T.number2 - 0.3, {color: ICE});
      return cuts([T.inside - 0.2, T.crushes - 0.2, T.spark - 0.2, T.but - 0.1, T.ahead - 0.2, T.goes - 0.1, T.knock - 0.1, T.pressure - 0.2], [
        () => look(e3([12, 8, 42]), e3([0, -0.5, 0]), 26),
        () => look(e3([6, 5, 30 - 3 * k(T.crushes, T.tiny)]), e3([0, 1.2, 0]), 26),
        () => look(e3([3, 7, 19]), e3([0, HEAD - 1.2, 0.6]), 26, {focus: 0.4}),
        () => look(e3([-4, 6, 21]), e3([0, HEAD - 1.4, 0.4]), 26),
        () => look(e3([7, 6, 19]), e3([1.2, HEAD - 1.4, 0.4]), 26, {focus: 0.5}),
        () => look(e3([3, 6, 18 - 2 * k(T.goes, T.once)]), e3([1.0, HEAD - 1.4, 0.4]), 26),
        () => look(e3([0, 5, 27]), e3([0.4, 2.0, 0]), 26),
        () => look(e3([0, 1, 36]), e3([0, -2.6, 0]), 26),
      ]);
    }
    if (set === 'eng') {
      lab2('TURBO', e3([7.6, HEAD + 0.6, 0.6]), 90, 60, T.turbos - 0.1, T.most, {color: GOLD});
      lab2('SQUEEZES HARDER', e3([0, HEAD - 0.6, 2.4]), -110, 70, T.engines + 0.4, T.most);
      lab2('MOST ENGINES', e3([0, 0, 3]), -110, 50, T.most, T.y2016);
      return cuts([T.engines - 0.2, T.most - 0.1], [() => look(e3([8, 6, 44]), e3([2.6, 1, 0]), 26), () => look(e3([-5, 5, 38]), e3([0, 0, 0]), 26)]);
    }
    if (set === 'pump' && t < T.inside) {
      lab2('NOT POWER', p3([2.6, -1.4, 1.8]), 110, 120, T.power - 0.1, T.set - 0.3, {color: RED});
      lab2('HARDER TO SET OFF', p3([2.6, -1.4, 1.8]), 110, 120, T.set - 0.2, T.at2 - 0.2, {color: GOLD});
      lab2('SQUEEZE BEFORE IT GOES OFF', p3([8.1, 0, 0.5]), -60, 120, T.squeezed, T.inside - 0.1, {color: GOLD});
      return cuts([0, T.at2 - 0.2, T.b87 - 0.2, T.each - 0.2], [
        () => look(p3([2.6, 0.6, 13 - 1.5 * k(0, T.at2)]), p3([1.8, -0.6, 1.6]), 26, {focus: 0.5}),
        () => look(p3([4, 3, 40]), p3([0, -1.5, 0]), 26),
        () => look(p3([0.6, 0.8, 17]), p3([0, -0.8, 1.6]), 26),
        () => look(p3([10, 3, 46]), p3([4.6, -2.5, 0]), 26),
      ]);
    }
    if (set === 'lab') {
      lab2('TEST ENGINE, 1928', l3([0, 2.8, 2]), -110, -60, T.y1928 - 0.2, T.iso - 0.3, {color: GOLD});
      lab2('STILL USED TODAY', l3([4.2, 1.5, 2.4]), 100, -50, T.still, T.iso - 0.3);
      lab2('ISO-OCTANE', l3([-3.4, -6, 4.5]), -90, -40, T.iso, T.mix);
      lab2('100', l3([-3.4, -4.6, 4.5]), -60, -90, T.n100 - 0.1, T.mix, {big: true, color: GOLD});
      lab2('HEPTANE', l3([3.4, -6, 4.5]), 90, -40, T.heptane, T.mix);
      lab2('0', l3([3.4, -4.6, 4.5]), 60, -90, T.n0 - 0.1, T.mix, {big: true, color: RED});
      lab2('87', l3([0, -4.6, 4.5]), 0, -110, T.mix + 0.2, T.engines, {big: true, color: GOLD});
      lab2('87% ISO-OCTANE', l3([0, -7.4, 5.6]), 40, 140, T.mix + 0.6, T.engines);
      return cuts([T.number2 - 0.2, T.still - 0.2, T.iso - 0.3, T.heptane - 0.3, T.regular - 0.3], [
        () => look(l3([-12, 6, 46]), l3([0, -2.5, 0]), 26),
        () => look(l3([8, 3, 30]), l3([2.4, -0.5, 1]), 26),
        () => look(l3([-5, 0, 28]), l3([-2, -5.5, 3]), 26, {focus: 0.5}),
        () => look(l3([6, 0, 28]), l3([2.2, -5.5, 3]), 26, {focus: 0.5}),
        () => look(l3([0, 1, 34]), l3([0, -5, 3]), 26),
      ]);
    }
    if (set === 'dyno') {
      lab2('AAA TEST, 2016', d3([0, -2.8, 0]), 0, -80, T.y2016, T.no - 0.3, {color: GOLD});
      lab2('87', d3([-2.5, 0.3, -3.5]), -90, -40, T.no, T.american - 0.3, {color: GOLD}); lab2('93', d3([-1.1, 0.3, -3.5]), 90, -40, T.no, T.american - 0.3, {color: ICE});
      lab2('POWER', d3([-1.8, -1.5, -3.5]), -110, 30, T.no + 0.2, T.american - 0.3);
      lab2('MILEAGE', d3([1.8, -1.5, -3.5]), 110, 30, T.better, T.american - 0.3);
      lab2('$2.1 BILLION', d3([0, -6, 7.5]), 0, -110, T.b21 - 0.1, T.so2, {big: true, color: GOLD});
      return cuts([T.y2016 - 0.2, T.no - 0.3, T.american - 0.3], [
        () => look(d3([-24, 6, 40]), d3([0, -5, 0]), 26),
        () => look(d3([0, 2, 34]), d3([0, -4, 0]), 26),
        () => look(d3([4, 4, 32]), d3([0, -6.5, 7]), 26),
      ]);
    }
    lab2('NOT STRONGER', p3([1.8, -1.5, 1.8]), 110, 130, T.so2 + 0.4, T.patient - 0.1, {color: RED});
    lab2('PATIENT', p3([-1.8, -1.5, 1.8]), -110, 130, T.patient, T.unless, {color: GOLD});
    return cuts([T.so2 - 0.2, T.unless - 0.3], [
      () => look(p3([2, 1.5, 34 - 4 * k(T.so2, T.unless)]), p3([0, -0.8, 0]), 26),
      () => look(p3([-3, 1.5, 23]), p3([-1.4, -1, 1.6]), 26, {focus: 0.5}),
    ]);
  };
  return {scene, update, labels: () => labels, look: true, dof: true};
};

export const Octane: React.FC<{blur: number}> = ({blur}) => {
  const frame = useCurrentFrame(), {fps, width, height} = useVideoConfig();
  return <AbsoluteFill style={{background: '#000'}}><Stage t={frame / fps} fps={fps} width={width} height={height} build={build} blur={blur} /></AbsoluteFill>;
};
