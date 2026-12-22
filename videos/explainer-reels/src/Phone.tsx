import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import data from '../public/phone/words.json';
import {Stage, type Label, type Shot, type World} from './engine/Stage';
import {clamp, mix, rimmed, rng, smooth, TAU} from './engine/surfaces';
import {beat, Build, copies, glowLine, put, type V3} from './engine/kit';
import {at, type Word} from './timing';

/** What a phone number is. Everyday-series look, green accent; red = the number's old owner. Sets far apart, one on screen at a time:
 * HOOK (the phone rings in the mannequin's hand; the old owner stands right behind), NUM (the number in three tiles),
 * MAP (region; the 86 codes of 1947; an 800 number floats above it), BLD (the switch building and the wire to a house),
 * DIAL (rotary phones), CITY, SWI (one number moves between two carriers), DB (the database row), SHOP (the business pays),
 * BLK (blocks of 1,000; the 7,920 blocks in an area code; the new code on top), HOU (two neighbours), REST (45 days, then a stranger).
 * Times come from public/phone/words.json. Frame 0 is the phone already ringing. */
const words: Word[] = data;
const w = (s: string, n = 0) => at(words, s, n);
const T = {
  someone: w('someone'), take: w('take'), a: w('212'), b: w('555'), c: w('0134'), first: w('first', 1), region: w('region'), next: w('next'), building: w('building'), switches: w('switches'), last: w('last'), wire: w('wire'),
  y1947: w('1947') - 0.2, n86: w('86'), phones: w('phones'), dials: w('dials'), low: w('low'), spun: w('spun'), york: w('new'), n212: w('212', 1), fast: w('fast'), city: w('busiest'),
  then: w('then'), keeping: w('keeping'), switched: w('switched'), now: w('so', 1), call: w('call'), network: w('network'), database: w('database'), where: w('where'), lives: w('lives'),
  n800: w('800') - 0.15, tied: w('tied'), looked: w('looked'), sent: w('sent'), ordinary: w('ordinary'), biz: w('business') - 0.2, pays: w('pays'), blocks0: w('new', 1), handed: w('handed'), blocks: w('blocks'), thousand: w('thousand'),
  one: w('one', 1), holds: w('holds'), million: w('eight'), runs: w('runs'), adds: w('adds'), top: w('top'), thats: w("that's"), neigh: w("neighbor's"), diff: w('different'),
  give: w('give') - 0.35, up: w('up', 1), rests: w('rests'), n45: w('45'), goes: w('goes'), stranger: w('stranger'), so: w('so', 2), calls: w('calls'), dave: w('dave'), daves: w("dave's"), end: words[words.length - 1].e,
};
export const PHONE = {total: T.end + 1.4};

const GREEN = '#6dffa8', RED = '#ff5a5a', GOLD = '#ffd27a', BLUE = '#8fc7ff';
const NAMES = ['hook', 'num', 'map', 'bld', 'dial', 'city', 'swi', 'db', 'shop', 'blk', 'hou', 'rest'] as const;
type Name = (typeof NAMES)[number];
const POS = Object.fromEntries(NAMES.map((n, i) => [n, [(i % 4) * 500, 0, Math.floor(i / 4) * 500] as V3])) as Record<Name, V3>;
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const v3 = (p: V3) => new THREE.Vector3(...p);
const glowM = (color: string, k = 1) => new THREE.MeshPhysicalMaterial({color: '#050505', emissive: color, emissiveIntensity: k, roughness: 0.5});
const lerp = (a: V3, b: V3, k: number): V3 => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];

/** [lon, lat] outlines, traced roughly. */
const US = [[-124.7, 48.4], [-123, 49], [-95, 49], [-89.5, 48], [-88, 47.4], [-84.5, 46.5], [-82.5, 45.3], [-82.5, 43], [-83, 42], [-79, 42.8], [-79, 43.3], [-76.5, 43.6], [-75, 45], [-71.5, 45], [-70, 46.5], [-69, 47.4], [-67.8, 47], [-67, 44.8], [-70.5, 43.3], [-70.8, 42], [-70, 41.7], [-74, 40.5], [-74.5, 39.3], [-75.5, 38], [-76, 37], [-75.6, 35.3], [-78, 33.9], [-81, 31.8], [-81.4, 30.3], [-80.1, 27], [-80.5, 25.2], [-81.8, 26], [-82.8, 28], [-84, 30], [-86, 30.4], [-89.5, 30.2], [-89.3, 29.1], [-91.5, 29.4], [-94.5, 29.5], [-97, 28], [-97.3, 25.9], [-99.2, 26.5], [-101.5, 29.8], [-103.2, 29], [-104.7, 30], [-106.5, 31.8], [-108.2, 31.8], [-111, 31.3], [-114.8, 32.5], [-117.1, 32.5], [-118.4, 34], [-120.6, 34.6], [-121.9, 36.6], [-123.8, 39.3], [-124.3, 40.4], [-124, 46.2]];
const CA = [[-129, 52], [-123, 49.3], [-95, 49.3], [-89.5, 48.4], [-84.5, 46.9], [-81.5, 45.6], [-81.8, 43.2], [-79.2, 43.6], [-76.3, 44.2], [-74.8, 45.3], [-71, 45.4], [-69, 47.7], [-66, 45], [-61, 45.5], [-60, 47], [-65, 49], [-60, 50.5], [-66, 54], [-78, 54.5], [-82, 53], [-92, 55], [-129, 55]];
const inside = (poly: number[][], x: number, y: number) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; };
const onMap = (lon: number, lat: number, y = 0): V3 => [(lon + 96) * 0.8, y, -(lat - 38)];
const NYC = onMap(-74, 40.8);

const build = (): World => {
  const scene = new THREE.Scene(), r = rng(12);
  const S = Object.fromEntries(NAMES.map((n) => { const g = new THREE.Group(); g.position.set(...POS[n]); scene.add(g); return [n, g]; })) as Record<Name, THREE.Group>;
  const dark = new THREE.MeshPhysicalMaterial({color: '#1a1d22', roughness: 0.55}), black = new THREE.MeshPhysicalMaterial({color: '#0c0d10', roughness: 0.18, clearcoat: 1}), steel = new THREE.MeshPhysicalMaterial({color: '#9aa3ad', metalness: 0.85, roughness: 0.32});
  const brick = new THREE.MeshPhysicalMaterial({color: '#7a4436', roughness: 0.9}), stone = new THREE.MeshPhysicalMaterial({color: '#b9b2a5', roughness: 0.8}), wood = new THREE.MeshPhysicalMaterial({color: '#5a3d28', roughness: 0.85}), wallM = new THREE.MeshPhysicalMaterial({color: '#d8d4ca', roughness: 0.8}), roofM = new THREE.MeshPhysicalMaterial({color: '#4a5058', roughness: 0.8}), warm = glowM('#ffcf8a', 0.9);
  const floorM = new THREE.MeshStandardMaterial({color: '#23262b', roughness: 0.85});
  const FLOOR: Partial<Record<Name, number>> = {hook: -53.4, rest: -53.4};
  for (const n of NAMES) { if (n === 'num') continue; const f = new THREE.Mesh(new THREE.PlaneGeometry(460, 460).rotateX(-Math.PI / 2), floorM); f.position.y = FLOOR[n] ?? 0; f.receiveShadow = true; S[n].add(f); }

  // ---------- number tiles: a dark slab with glowing digits ----------
  const tile = (text: string, W: number, H: number, color = GREEN, sub = '') => {
    const c = document.createElement('canvas'), q = 1024 / W; c.width = 1024; c.height = Math.round(H * q); const x = c.getContext('2d')!; x.fillStyle = '#07090c'; x.fillRect(0, 0, c.width, c.height);
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = color; let px = c.height * (sub ? 0.5 : 0.72); const font = (p: number) => `600 ${p}px "JetBrains Mono", Consolas, monospace`; x.font = font(px); const tw = x.measureText(text).width; if (tw > 920) { px *= 920 / tw; x.font = font(px); }
    x.fillText(text, 512, c.height * (sub ? 0.36 : 0.53)); if (sub) { x.fillStyle = '#dfe5ec'; x.font = `600 ${c.height * 0.2}px "Segoe UI", Arial`; x.fillText(sub, 512, c.height * 0.77); }
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const g = new THREE.Group(), b = new Build(2); b.box(dark, W + 0.06 * H, H * 1.06, H * 0.16, [0, 0, 0], [0, 0, 0], H * 0.07); g.add(b.done());
    const m = new THREE.MeshPhysicalMaterial({color: '#050505', emissiveMap: tex, emissive: '#ffffff', emissiveIntensity: 1.1, roughness: 0.3, clearcoat: 0.6}), p = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.97, H * 0.94), m); p.position.z = H * 0.082; g.add(p);
    return {g, m};
  };

  // ---------- the mannequin (series look), facing +z; two-bone arms that really reach their target ----------
  const headG = new THREE.SphereGeometry(1, 96, 72), hp = headG.attributes.position, q = new THREE.Vector3();
  for (let i = 0; i < hp.count; i++) { // the same profile as the voice reel: brow, nose, lips, chin
    q.fromBufferAttribute(hp, i); const low = smooth(0.1, -0.7, q.y), side = q.z * q.z;
    let x = q.x * 4.3 + low * Math.max(0, q.x) * 0.6 - low * Math.max(0, -q.x) * 1.6; const y = q.y * 5.4 + 0.6, z = q.z * 3.9 * mix(1, 0.8, low);
    x += 0.95 * Math.exp(-((q.y + 0.12) ** 2) / 0.012 - side / 0.008) * smooth(0.6, 0.95, q.x) + 0.35 * Math.exp(-((q.y - 0.28) ** 2) / 0.01 - side / 0.06) * smooth(0.5, 0.9, q.x) + 0.3 * Math.exp(-((q.y + 0.47) ** 2) / 0.004 - side / 0.03) * smooth(0.6, 0.95, q.x) + 0.35 * Math.exp(-((q.y + 0.78) ** 2) / 0.01 - side / 0.05) * smooth(0.4, 0.9, q.x);
    hp.setXYZ(i, x, y, z);
  }
  headG.computeVertexNormals();
  const UP = new THREE.Vector3(0, 1, 0), L1 = 11.5;
  const mannequin = (rim: string, rimSkin: string) => {
    const sil = rimmed({color: '#15181d', roughness: 0.6}, rim, 2.2), skin = rimmed({color: '#1b1f25', roughness: 0.55}, rimSkin, 2.0), g = new THREE.Group(), core = new THREE.Group(), b = new Build(2);
    b.cyl(sil, 1.9, 4.5, [-0.3, -6.4, 0], 'y', 40, 2.3); b.box(sil, 8.5, 14, 13, [-0.8, -15, 0], [0, 0, 0], 3); b.box(sil, 8, 4, 12, [-0.8, -23, 0], [0, 0, 0], 2);
    for (const s of [-1, 1]) { b.cyl(sil, 2.3, 16, [-0.8, -32, s * 3], 'y', 24, 1.8); b.cyl(sil, 1.8, 12, [-0.8, -45, s * 3], 'y', 24, 1.4); b.box(sil, 6.5, 2.2, 3.4, [1.2, -52, s * 3], [0, 0, 0], 1); }
    const head = new THREE.Mesh(headG, sil); core.add(head, b.done()); core.rotation.y = -Math.PI / 2; g.add(core);
    const arm = (s: 1 | -1) => {
      const parts = [new THREE.Mesh(new THREE.CapsuleGeometry(1.45, L1, 6, 20), sil), new THREE.Mesh(new THREE.CapsuleGeometry(1.15, L1, 6, 20), skin)], fb = new Build(2); fb.box(skin, 3.0, 3.2, 2.8, [0, 0, 0], [0, 0, 0], 1.25); const fist = fb.done(); g.add(...parts, fist);
      const sh = new THREE.Vector3(s * 6.6, -10.6, -0.5);
      return (p: V3) => {
        const P = v3(p), d = P.clone().sub(sh), len = Math.min(d.length(), L1 * 1.98); d.normalize(); P.copy(sh).addScaledVector(d, len);
        const pole = new THREE.Vector3(s * 0.6, -1, -0.3); pole.addScaledVector(d, -pole.dot(d)).normalize(); const e = sh.clone().addScaledVector(d, len / 2).addScaledVector(pole, Math.sqrt(Math.max(0, L1 * L1 - (len / 2) ** 2)));
        [[sh, e], [e, P]].forEach(([a, c], i) => { parts[i].position.copy(a).add(c).multiplyScalar(0.5); parts[i].quaternion.setFromUnitVectors(UP, c.clone().sub(a).normalize()); }); fist.position.copy(P);
      };
    };
    const R = arm(-1), Lft = arm(1); R([-7.6, -32, 1.5]); Lft([7.6, -32, 1.5]);
    return {g, R, L: Lft, head};
  };

  // ---------- smartphone with swappable screens; 3.6 x 7.6 ----------
  const NUMBER = '212-555-0134';
  const screen = (draw: (x: CanvasRenderingContext2D) => void) => { const c = document.createElement('canvas'); c.width = 540; c.height = 1140; const x = c.getContext('2d')!; x.fillStyle = '#07090c'; x.fillRect(0, 0, 540, 1140); x.textAlign = 'center'; draw(x); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return new THREE.MeshPhysicalMaterial({color: '#050505', emissiveMap: t, emissive: '#ffffff', emissiveIntensity: 1, roughness: 0.08, clearcoat: 1}); };
  const txt = (x: CanvasRenderingContext2D, s: string, y: number, px: number, color = '#ffffff', wt = 600) => { x.font = `${wt} ${px}px "Segoe UI", Arial`; x.fillStyle = color; x.fillText(s, 270, y); };
  const buttons = (x: CanvasRenderingContext2D) => { for (const [cx, c] of [[140, '#ff3b30'], [400, '#34c759']] as const) { x.fillStyle = c; x.beginPath(); x.arc(cx, 950, 66, 0, TAU); x.fill(); x.save(); x.translate(cx, 950); x.rotate(c === '#ff3b30' ? 2.36 : 0); x.strokeStyle = '#fff'; x.lineWidth = 15; x.lineCap = 'round'; x.beginPath(); x.arc(20, -20, 44, Math.PI * 0.55, Math.PI * 0.95); x.stroke(); x.lineWidth = 24; x.beginPath(); x.moveTo(-23, -8); x.lineTo(-22, -12); x.moveTo(8, 23); x.lineTo(12, 22); x.stroke(); x.restore(); } };
  const scrYou = screen((x) => { txt(x, 'YOUR NUMBER', 330, 40, '#9fb0c0'); txt(x, NUMBER, 440, 72, GREEN); txt(x, 'incoming call', 560, 44, '#cfd6de', 400); buttons(x); });
  const scrMine = screen((x) => { txt(x, 'MY NUMBER', 440, 46, '#9fb0c0'); txt(x, NUMBER, 570, 78, GREEN); });
  const scrOld = screen((x) => { txt(x, 'MY NUMBER', 400, 44, '#ffb0b0'); txt(x, NUMBER, 520, 72, RED); });
  const scrDave = screen((x) => { txt(x, 'Unknown caller', 300, 50, '#cfd6de', 400); x.fillStyle = '#2b3138'; x.beginPath(); x.roundRect(50, 420, 440, 190, 44); x.fill(); txt(x, 'Is this Dave?', 535, 62); buttons(x); });
  const phone = (m: THREE.Material) => { const g = new THREE.Group(), b = new Build(2); b.box(new THREE.MeshPhysicalMaterial({color: '#2a2d33', roughness: 0.25, metalness: 0.85}), 3.6, 7.6, 0.4, [0, 0, 0], [0, 0, 0], 0.5); g.add(b.done()); const s = new THREE.Mesh(new THREE.PlaneGeometry(3.35, 7.25), m); s.position.z = 0.205; g.add(s); return {g, s}; };

  // ---------- HOOK ----------
  const me = mannequin('#3f6fa8', '#5a86c0'), old = mannequin('#b03434', '#d05050'); S.hook.add(me.g, old.g); old.g.position.set(10, 1.5, -13);
  const pMe = phone(scrYou), pOld = phone(scrOld); S.hook.add(pMe.g); old.g.add(pOld.g);
  const HAND: V3 = [-3, -7, 12], HAND2: V3 = [2.2, -9, 11];
  const link = glowLine(Array.from({length: 41}, (_, i) => { const u = i / 40, a: V3 = [HAND[0] + 1.9, HAND[1] + 1, HAND[2]], b: V3 = [10 + HAND2[0] - 1.9, 1.5 + HAND2[1] + 1, -13 + HAND2[2]]; const p = lerp(a, b, u); return [p[0], p[1] - 3 * Math.sin(u * Math.PI), p[2]] as V3; }), RED, 3); S.hook.add(link.line);

  // ---------- NUM: three tiles, stacked ----------
  const nums = (['212', '555', '0134'] as const).map((s, i) => { const o = tile(s, 12, 4.6, [GREEN, GOLD, BLUE][i]); S.num.add(o.g); return o; });

  // ---------- MAP: dotted US and southern Canada ----------
  const dots: [V3, boolean][] = []; for (let x = -26; x < 30; x += 0.72) for (let z = -17; z < 14; z += 0.72) { const lon = x / 0.8 - 96, lat = 38 - z, us = inside(US, lon, lat) && !(lon > -87.7 && lon < -86.2 && lat > 41.7 && lat < 45.8), ca = !us && inside(CA, lon, lat); if (us || ca) dots.push([[x, 0.1, z], us]); }
  const dotI = copies(new THREE.CylinderGeometry(0.25, 0.25, 0.14, 12), new THREE.MeshPhysicalMaterial({color: '#ffffff', emissive: '#4a6a80', emissiveIntensity: 0.25, roughness: 0.6}), dots.length, false); S.map.add(dotI);
  dots.forEach(([p, us], i) => { put(dotI, i, ...p); dotI.setColorAt(i, new THREE.Color(us ? '#6f8597' : '#3f4c58')); });
  const pins: V3[] = [NYC], far = (p: V3, d: number) => pins.every((o) => Math.hypot(o[0] - p[0], o[2] - p[2]) > d);
  for (let n = 0; pins.length < 77 && n < 60000; n++) { const lon = -125 + r() * 58, lat = 25 + r() * 24, p = onMap(lon, lat); if (inside(US, lon, lat) && far(p, 2.1)) pins.push(p); } // 77 in the US and 9 in Canada; places are illustrative
  for (let n = 0; pins.length < 86 && n < 60000; n++) { const lon = -128 + r() * 68, lat = 43 + r() * 12, p = onMap(lon, lat); if (inside(CA, lon, lat) && far(p, 3.2)) pins.push(p); }
  if (pins.length !== 86) throw new Error(`${pins.length} pins, not 86`);
  const pinI = copies(new THREE.CylinderGeometry(0.16, 0.16, 1, 10).translate(0, 0.5, 0), glowM(GREEN, 1.4), 86, false), capI = copies(new THREE.SphereGeometry(0.42, 14, 10), glowM(GREEN, 1.6), 86, false); S.map.add(pinI, capI);
  const t212 = tile('212', 7, 2.8); S.map.add(t212.g); const region = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.2, 48), new THREE.MeshBasicMaterial({color: GREEN, transparent: true, opacity: 0.3, depthWrite: false})); region.position.set(NYC[0], 0.25, NYC[2]); S.map.add(region);
  const beam = glowLine([[NYC[0], 0.2, NYC[2]], [NYC[0], 6.4, NYC[2]]], GREEN, 4); S.map.add(beam.line);
  const t800 = tile('800', 11, 4.4, GOLD); S.map.add(t800.g); const T8: V3 = [0, 11, -2], FROM: V3 = onMap(-112, 34, 0.3), TO: V3 = [7, 1.6, 8];
  const hop = (a: V3, b: V3, h: number, n = 40) => Array.from({length: n + 1}, (_, i) => { const u = i / n, p = lerp(a, b, u); return [p[0], p[1] + h * 4 * u * (1 - u), p[2]] as V3; });
  const up1 = hop(FROM, [T8[0], T8[1] - 2.4, T8[2]], 1), dn1 = hop([T8[0], T8[1] - 2.4, T8[2]], TO, 1.5), upL = glowLine(up1, GOLD, 4), dnL = glowLine(dn1, GOLD, 4); S.map.add(upL.line, dnL.line);
  const pulse = (g: THREE.Group, color: string, R = 0.45) => { const m = new THREE.Mesh(new THREE.SphereGeometry(R, 16, 12), new THREE.MeshBasicMaterial({color})); g.add(m); return (path: V3[], u: number) => { m.visible = u > 0 && u < 1; const k = clamp(u) * (path.length - 1), i = Math.min(path.length - 2, Math.floor(k)); m.position.set(...lerp(path[i], path[i + 1], k - i)); }; };
  const mapDot = pulse(S.map, '#fff2c8', 0.6);

  // ---------- a rotary phone. Holes run 1-9, 0 anticlockwise from one o'clock; the wheel turns clockwise to the stop, then springs back ----------
  const STOP = -22, holeA = (i: number) => 58 + 28 * i, sweepOf = (i: number) => ((holeA(i) - STOP) * Math.PI) / 180, rad = Math.PI / 180;
  const face = (() => { const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d')!; x.fillStyle = '#e9e4d6'; x.fillRect(0, 0, 1024, 1024); x.fillStyle = '#15171b'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 104px "Segoe UI", Arial'; for (let i = 0; i < 10; i++) x.fillText(String((i + 1) % 10), 512 + Math.cos(holeA(i) * rad) * 348, 512 - Math.sin(holeA(i) * rad) * 348 + 6); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return new THREE.MeshPhysicalMaterial({map: t, roughness: 0.5}); })();
  const wheelG = (() => { const s = new THREE.Shape(); s.absarc(0, 0, 4.35, 0, TAU, false); for (let i = 0; i < 10; i++) { const h = new THREE.Path(); h.absarc(Math.cos(holeA(i) * rad) * 3.06, Math.sin(holeA(i) * rad) * 3.06, 0.66, 0, TAU, true); s.holes.push(h); } return new THREE.ExtrudeGeometry(s, {depth: 0.22, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, curveSegments: 48}); })();
  const rotary = () => {
    const g = new THREE.Group(), b = new Build(2); b.box(black, 11, 11.5, 3, [0, 0, -1.7], [0, 0, 0], 1.3); b.cyl(steel, 4.75, 0.3, [0, -0.4, -0.12], 'z', 64); b.box(black, 2, 1.6, 2.6, [-3.6, 6, -1.7], [0, 0, 0], 0.4); b.box(black, 2, 1.6, 2.6, [3.6, 6, -1.7], [0, 0, 0], 0.4);
    b.cyl(black, 0.95, 11, [0, 7.6, -1.6], 'x', 32); for (const s of [-1, 1]) b.cyl(black, 1.75, 2, [s * 5.9, 7.1, -1.6], 'y', 36, 1.35); g.add(b.done());
    const f = new THREE.Mesh(new THREE.CircleGeometry(4.5, 64), face); f.position.set(0, -0.4, 0.06); g.add(f);
    const wheel = new THREE.Mesh(wheelG, steel); wheel.castShadow = true; wheel.position.set(0, -0.4, 0.3); g.add(wheel); const hub = new Build(2); hub.cyl(stone, 1.7, 0.3, [0, -0.4, 0.62], 'z', 48); const a = STOP * rad; hub.box(steel, 1.7, 0.34, 0.3, [Math.cos(a) * 4.05, -0.4 + Math.sin(a) * 4.05, 0.72], [0, 0, a], 0.1); g.add(hub.done());
    return {g, wheel};
  };
  const finger = () => { const sk = rimmed({color: '#1b1f25', roughness: 0.55}, '#5a86c0', 2.0), g = new THREE.Group(), a = new THREE.Mesh(new THREE.CapsuleGeometry(0.44, 2.4, 6, 18), sk), b = new Build(2); a.rotation.x = Math.PI / 2 - 0.35; a.position.set(0, -0.5, 1.4); b.box(sk, 2.4, 2.6, 2.6, [0.2, -1.6, 3.6], [0, 0, 0], 1.1); g.add(a, b.done()); const f = new THREE.Mesh(new THREE.CapsuleGeometry(1.05, 14, 6, 20), sk); f.position.set(1.6, -7.6, 8.2); f.quaternion.setFromUnitVectors(UP, new THREE.Vector3(-0.22, 1, -0.72).normalize()); g.add(f); return g; };
  const RET = 0.16; // seconds per radian on the way back, the same for every digit, so 9 takes longer than 2 (slowed so it can be seen)
  /** Wheel angle for a list of [start, digit, forward seconds, seconds per radian back]; also moves the finger. */
  const dial = (p: ReturnType<typeof rotary>, fin: THREE.Group | null, t: number, seq: [number, number, number, number, number?][]) => {
    let rot = 0, i = 0; while (i + 1 < seq.length && t >= seq[i + 1][0]) i++;
    const [s, d, f, back, hold = 0] = seq[i], n = (d + 9) % 10, W = sweepOf(n), go = smooth(s, s + f, t), rel = s + f + hold; rot = W * go * (1 - clamp((t - rel) / (W * back)));
    p.wheel.rotation.z = -rot;
    if (fin) { const away = smooth(rel, rel + 0.12, t) * (1 - (i + 1 < seq.length ? smooth(seq[i + 1][0] - 0.12, seq[i + 1][0], t) : 0)), a = holeA(n) * rad - W * go, nx = i + 1 < seq.length ? holeA((seq[i + 1][1] + 9) % 10) * rad : a, aa = mix(a, nx, smooth(rel, rel + 0.25, t)); fin.position.set(p.g.position.x + Math.cos(aa) * 3.06, p.g.position.y - 0.4 + Math.sin(aa) * 3.06, 0.5 + away * 1.6); }
  };
  const d1 = rotary(), d2 = rotary(), d0 = rotary(), f0 = finger(), f1 = finger(), f2 = finger(); d1.g.position.set(-7, 9, 0); d2.g.position.set(7, 9, 0); d0.g.position.set(0, 9, 0); S.dial.add(d1.g, d2.g, d0.g, f0, f1, f2);

  const mapDesk = rotary(); mapDesk.g.scale.setScalar(0.34); mapDesk.g.rotation.x = -0.5; mapDesk.g.position.set(TO[0], 2.2, TO[2]); S.map.add(mapDesk.g);

  // ---------- windows: one lit-window texture for every tower ----------
  const winTex = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 512; const x = c.getContext('2d')!; x.fillStyle = '#000'; x.fillRect(0, 0, 256, 512); const q2 = rng(3); for (let i = 0; i < 10; i++) for (let j = 0; j < 26; j++) if (q2() < 0.55) { x.fillStyle = q2() < 0.75 ? '#ffd79a' : '#cfe4ff'; x.globalAlpha = 0.35 + q2() * 0.65; x.fillRect(8 + i * 25, 8 + j * 19.4, 14, 10); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })();
  const towerM = new THREE.MeshPhysicalMaterial({color: '#262b33', roughness: 0.6, emissiveMap: winTex, emissive: '#ffffff', emissiveIntensity: 0.9});

  // ---------- CITY ----------
  const cubeG = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), towers: V3[] = []; for (let i = -6; i <= 6; i++) for (let j = -9; j <= 5; j++) if (i || j) towers.push([i * 4.6 + (r() - 0.5), 4 + r() * r() * 22 * Math.exp(-Math.hypot(i, j + 2) / 7) + r() * 4, j * 5.2 + (r() - 0.5)]);
  const cityI = copies(cubeG, towerM, towers.length); towers.forEach(([x, h, z], i) => put(cityI, i, x, 0, z, [3.2, h, 3.4])); S.city.add(cityI);
  for (const [sx, y, h] of [[4.4, 0, 16], [3.2, 16, 7], [2, 23, 4]] as const) { const m = new THREE.Mesh(cubeG, towerM); m.position.y = y; m.scale.set(sx, h, sx); m.castShadow = true; S.city.add(m); } { const b = new Build(2); b.cyl(steel, 0.35, 6, [0, 30, 0], 'y', 16, 0.05); S.city.add(b.done()); } // a stepped tower with a spire
  const tNY = tile('212', 9, 3.6); tNY.g.position.set(0, 13, 33); S.city.add(tNY.g);
  const cityArcs = Array.from({length: 16}, () => { const a = towers[Math.floor(r() * towers.length)], b = towers[Math.floor(r() * towers.length)], p = hop([a[0], a[1], a[2]], [b[0], b[1], b[2]], 5 + r() * 6), g = glowLine(p, GREEN, 2.4); S.city.add(g.line); return {g, u: r()}; });

  // ---------- BLD: the switch building, poles, and one wire to a house ----------
  const bb = new Build(2); bb.box(brick, 0.7, 17, 9, [-7, 8.5, 0]); bb.box(brick, 0.7, 17, 9, [7, 8.5, 0]); bb.box(brick, 14, 17, 0.7, [0, 8.5, -4.3]); bb.box(stone, 15.6, 0.9, 10, [0, 17.4, 0], [0, 0, 0], 0.15); for (const y of [0.2, 5.8, 11.4]) bb.box(stone, 13.6, 0.4, 8.6, [0, y, 0]);
  const slots: V3[] = []; for (const y of [0.4, 6, 11.6]) for (let i = 0; i < 6; i++) { const x = -5.2 + i * 2.08; bb.box(dark, 1.6, 4.4, 1.8, [x, y + 2.3, -1.6], [0, 0, 0], 0.06); for (let a = 0; a < 5; a++) for (let c = 0; c < 9; c++) slots.push([x - 0.56 + a * 0.28, y + 0.6 + c * 0.42, -0.66]); }
  const HOME: V3 = [13, 0, 26], pole = (x: number, z: number) => { bb.cyl(wood, 0.28, 11, [x, 5.5, z], 'y', 14, 0.2); bb.box(wood, 3.2, 0.3, 0.3, [x, 10.2, z]); }; pole(10, 6); pole(12, 16); S.bld.add(bb.done());
  const ledG = new THREE.BoxGeometry(0.16, 0.2, 0.08), ledI = copies(ledG, new THREE.MeshBasicMaterial({color: '#ffffff'}), slots.length, false); slots.forEach((p, i) => { put(ledI, i, ...p); ledI.setColorAt(i, new THREE.Color('#333')); }); S.bld.add(ledI); const ledR = slots.map(() => [r(), 3 + r() * 9]);
  const house = (g: THREE.Group, at: V3, lit = warm) => { const b = new Build(2), [x, , z] = at; b.box(wallM, 8, 5.4, 7, [x, 2.7, z]); b.add(roofM, new THREE.CylinderGeometry(0.01, 6.4, 3.6, 4).rotateY(Math.PI / 4), [x, 7.2, z], [0, 0, 0], [1, 1, 0.88]); b.box(wood, 1.5, 3, 0.2, [x, 1.5, z + 3.55]); for (const s of [-1, 1]) b.box(lit, 1.5, 1.5, 0.14, [x + s * 2.5, 3, z + 3.55]); g.add(b.done()); };
  house(S.bld, HOME); const t555 = tile('555', 7, 2.8, GOLD), t0134 = tile('0134', 7, 2.6, BLUE); t555.g.position.set(0, 1.9, 6.5); t0134.g.position.set(13, 11.6, 26); S.bld.add(t555.g, t0134.g);
  const wireP: V3[] = [], WP: V3[] = [[5.2, 13.5, -0.6], [7.3, 13.5, 1.5], [10, 10.5, 6], [12, 10.5, 16], [11, 5.6, 23]]; WP.slice(1).forEach((b, i) => { for (let k = 0; k <= 14; k++) { const u = k / 14, p = lerp(WP[i], b, u); wireP.push([p[0], p[1] - 4 * u * (1 - u) * 0.8, p[2]]); } });
  const wireL = glowLine(wireP, BLUE, 5), wireDot = pulse(S.bld, '#ffffff', 0.4); S.bld.add(wireL.line);

  // ---------- SWI: one phone, one number, two carriers ----------
  const mast = (x: number, color: string) => { const b = new Build(2), H = 14; for (const [a, c] of [[-1, -1], [1, -1], [0, 1.2]] as const) { b.add(steel, new THREE.CylinderGeometry(0.1, 0.16, H, 8), [x + a * 0.9, H / 2, c * 0.9 - 3]); } for (let i = 0; i < 9; i++) for (const s of [-1, 1]) b.add(steel, new THREE.CylinderGeometry(0.06, 0.06, 2.6, 6), [x, 1 + i * 1.8, -3.9], [0, 0, s * 0.8]); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; b.box(wallM, 0.7, 2.6, 0.35, [x + Math.cos(a) * 1.7, H - 1, -3 + Math.sin(a) * 1.7], [0, -a + Math.PI / 2, 0], 0.08); } b.cyl(steel, 1.8, 0.2, [x, H - 2.2, -3], 'y', 24); b.box(dark, 5, 2.4, 3, [x, 1.2, -3], [0, 0, 0], 0.15); S.swi.add(b.done()); const m = glowM(color, 1.6), s = new THREE.Mesh(new THREE.SphereGeometry(0.45, 16, 12), m); s.position.set(x, H + 1.2, -3); S.swi.add(s); return m; };
  const mA = mast(-7, RED), mB = mast(7, GREEN); const swP = phone(scrMine); S.swi.add(swP.g);
  const waves = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 8, 48), new THREE.MeshBasicMaterial({color: GREEN, transparent: true, opacity: 0, depthWrite: false})); m.rotation.x = Math.PI / 2; S.swi.add(m); return m; });
  const live = glowLine(hop([7, 15, -3], [6, 9.6, 6], 1.5), GREEN, 4); S.swi.add(live.line);

  // ---------- DB: server aisle, one row lights up ----------
  const db = new Build(2), leds: V3[] = []; for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const z = 6 - i * 5; db.box(dark, 4, 15, 4.4, [s * 8.2, 7.5, z], [0, 0, 0], 0.1); for (let c = 0; c < 22; c++) { db.box(steel, 0.08, 0.05, 4, [s * 6.17, 1 + c * 0.62, z]); for (let a = 0; a < 6; a++) leds.push([s * 6.14, 1.3 + c * 0.62, z - 1.6 + a * 0.36]); } } S.db.add(db.done());
  const dbI = copies(new THREE.BoxGeometry(0.06, 0.16, 0.18), new THREE.MeshBasicMaterial({color: '#ffffff'}), leds.length, false); leds.forEach((p, i) => { put(dbI, i, ...p); dbI.setColorAt(i, new THREE.Color('#333')); }); S.db.add(dbI); const dbR = leds.map(() => [r(), 2 + r() * 8]);
  const row1 = tile(NUMBER, 9.6, 3.2, GREEN, 'lives at CARRIER B'), rows = ['212-555-0133', '212-555-0135'].map((s) => tile(s, 9.6, 1.5, '#6d7884')); S.db.add(row1.g, ...rows.map((x) => x.g)); const dbDot = pulse(S.db, '#ffffff', 0.35);

  // ---------- SHOP: the desk phone rings, the business pays ----------
  const sb = new Build(2); sb.box(brick, 15, 13, 0.6, [0, 6.5, -5]); sb.box(brick, 0.6, 13, 8, [-7.4, 6.5, -1]); sb.box(brick, 0.6, 13, 8, [7.4, 6.5, -1]); sb.box(stone, 16, 0.8, 9, [0, 13.2, -1]); sb.box(wood, 11, 3.6, 2.4, [0, 1.8, 0.4], [0, 0, 0], 0.1); sb.box(stone, 11.6, 0.35, 3, [0, 3.75, 0.4], [0, 0, 0], 0.08);
  for (const y of [7, 9.4]) { sb.box(wood, 12, 0.25, 1.6, [0, y, -4]); for (let i = 0; i < 9; i++) sb.cyl([stone, steel, brick, wallM][i % 4], 0.4, 1.2 + (i % 3) * 0.3, [-5 + i * 1.25, y + 0.75 + (i % 3) * 0.15, -4], 'y', 20); }
  for (let i = 0; i < 10; i++) sb.box(i % 2 ? wallM : new THREE.MeshPhysicalMaterial({color: '#2f8a5b', roughness: 0.7}), 1.56, 0.16, 3.6, [-7.02 + i * 1.56, 11.6, 4.2], [0.5, 0, 0], 0.03);
  sb.box(dark, 3.2, 1.6, 2.2, [3.4, 4.7, 0.5], [0, 0, 0], 0.15); sb.box(steel, 2.8, 0.5, 2.3, [3.4, 4.4, 0.62], [0, 0, 0], 0.05); S.shop.add(sb.done());
  const desk = rotary(); desk.g.scale.setScalar(0.3); desk.g.rotation.x = -0.35; desk.g.position.set(-3, 5.6, 0.8); S.shop.add(desk.g); const keeper = mannequin('#3f6fa8', '#5a86c0'); keeper.g.scale.setScalar(0.2); keeper.g.position.set(0.2, 10.5, -2.4); S.shop.add(keeper.g);
  const coinI = copies(new THREE.CylinderGeometry(0.42, 0.42, 0.1, 28), new THREE.MeshPhysicalMaterial({color: '#e7b14a', metalness: 0.9, roughness: 0.25, emissive: '#7a4e08', emissiveIntensity: 0.5}), 26, true); S.shop.add(coinI); const coinP = hop([3.4, 5, 1.8], [-3, 7, 2.4], 1.3);

  // ---------- BLK ----------
  const smallG = new THREE.BoxGeometry(0.5, 0.5, 0.5), kI = copies(smallG, new THREE.MeshPhysicalMaterial({color: '#0d2b1c', emissive: GREEN, emissiveIntensity: 0.55, roughness: 0.4}), 1000, true); S.blk.add(kI); // 10 x 10 x 10
  const coys = [-8, 0, 8].map((x, i) => { const g = new THREE.Group(), m = new THREE.Mesh(cubeG, towerM), b = new Build(2); m.scale.set(5, 7 + (i % 2) * 2, 5); b.box(stone, 5.6, 0.5, 5.6, [0, 7.2 + (i % 2) * 2, 0]); g.add(m, b.done()); g.position.set(x, 0, -30); S.blk.add(g); const bl = new THREE.Mesh(new THREE.BoxGeometry(3, 3, 3), new THREE.MeshPhysicalMaterial({color: '#0d2b1c', emissive: GREEN, emissiveIntensity: 0.7, roughness: 0.4})); S.blk.add(bl); return {g, bl, x, y: 9 + (i % 2) * 2}; });
  const COLS = 72, ROWS = 110, N = COLS * ROWS, FZ = 120; // 7,920 blocks of 1,000
  const field = copies(new THREE.BoxGeometry(0.42, 0.42, 0.42), new THREE.MeshBasicMaterial({color: '#ffffff'}), N, false), field2 = copies(new THREE.BoxGeometry(0.42, 0.42, 0.42), new THREE.MeshBasicMaterial({color: '#ffffff'}), N, false);
  const fR = Array.from({length: N}, () => r()), cc = new THREE.Color(), cOn = new THREE.Color('#37c077'), cOff = new THREE.Color('#1c2126'), cNew = new THREE.Color('#d9a441');
  for (let i = 0; i < N; i++) { const x = ((i % COLS) - (COLS - 1) / 2) * 0.55, z = (Math.floor(i / COLS) - (ROWS - 1) / 2) * 0.55, j = 0.75 + 0.35 * fR[i]; put(field, i, x, 0.3, z); put(field2, i, x, 0, z); field.setColorAt(i, cOn); field2.setColorAt(i, cc.copy(cNew).multiplyScalar(j)); }
  field.position.z = field2.position.z = FZ; S.blk.add(field, field2);

  // ---------- HOU ----------
  house(S.hou, [-6, 0, 0]); house(S.hou, [6, 0, 0]); const hT = [tile('212', 6, 2.4), tile('646', 6, 2.4, GOLD)]; hT.forEach((o, i) => { o.g.position.set(i ? 6 : -6, 12, 0.5); S.hou.add(o.g); });
  const nb = [-1, 1].map((s) => { const m = mannequin(s < 0 ? '#3f6fa8' : '#b58a3a', s < 0 ? '#5a86c0' : '#d8ab58'); m.g.scale.setScalar(0.105); m.g.position.set(s * 3.6, 5.6, 6.5); S.hou.add(m.g); const p = phone(scrYou); p.s.material = glowM(s < 0 ? GREEN : GOLD, 1.2); m.g.add(p.g); p.g.position.set(3, -5, 11); p.g.rotation.y = 0.3; m.L([3, -7.4, 10.4]); return m; });

  // ---------- REST: a number on a plinth for 45 days ----------
  const giver = mannequin('#3f6fa8', '#5a86c0'), stranger = mannequin('#b03434', '#d05050'); giver.g.position.set(-13, 0, -7); giver.g.rotation.y = 0.75; stranger.g.position.set(14, 0, -7); stranger.g.rotation.y = -0.75; S.rest.add(giver.g, stranger.g);
  const pl = new Build(2); pl.box(stone, 11, 1, 6, [0, -14.6, 3], [0, 0, 0], 0.2); pl.box(stone, 9.4, 38, 5, [0, -34, 3], [0, 0, 0], 0.2); S.rest.add(pl.done()); const rT = tile(NUMBER, 11.5, 3); S.rest.add(rT.g);
  const ring = Array.from({length: 45}, (_, i) => { const a = Math.PI / 2 - (i / 45) * TAU; const m = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.1, 0.2), new THREE.MeshBasicMaterial({color: '#2a3038'})); m.position.set(Math.cos(a) * 6.6, Math.sin(a) * 6.6, 0); m.rotation.z = a - Math.PI / 2; return m; }), ringG = new THREE.Group(); ringG.add(...ring); ringG.position.set(0, -11.7, 1); S.rest.add(ringG);

  // ---------- each frame ----------
  let labels: Label[] = [];
  const look = (from: V3, to: V3, fov = 26, extra: Partial<Shot> = {}): Shot => { const d = [from[0] - to[0], from[1] - to[1], from[2] - to[2]], D = Math.hypot(...d); return {at: to, dist: D, az: (Math.atan2(d[0], d[2]) * 180) / Math.PI, el: (Math.asin(d[1] / D) * 180) / Math.PI, fov, fog: '#0e1013', haze: 0.02, env: 0.8, key: 0.9, ...extra}; };
  const G = 0.2, starts: [number, Name][] = [[0, 'hook'], [T.take - G, 'num'], [T.first - G, 'map'], [T.next - G, 'bld'], [T.y1947 - G, 'map'], [T.phones - G, 'dial'], [T.fast - 0.1, 'city'], [T.then - G, 'swi'], [T.network - G, 'db'], [T.where - G, 'swi'], [T.n800 - G, 'map'], [T.biz - G, 'shop'], [T.blocks0 - G, 'blk'], [T.thats - G, 'hou'], [T.give - G, 'rest'], [T.so - G, 'hook']];
  const u2ring = (t: number) => (t > T.ordinary - 0.1 ? Math.sin(t * 90) * 0.06 : 0);
  const update = (t: number): Shot => {
    const k = (a: number, b: number) => smooth(a, b, t), L: Label[] = []; labels = L;
    const seg = beat(t, starts.map((s) => s[0])).i, set = starts[seg][1]; for (const n of NAMES) S[n].visible = n === set;
    const P = (p: V3) => add(POS[set], p);
    const lab = (text: string, p: V3, dx: number, dy: number, a: number, b = 1e9, extra: Partial<Label> = {}) => { const o = k(a, a + 0.25) * (1 - k(b - 0.2, b)); if (o > 0.01) L.push({text, at: P(p), dx, dy, k: o, ...extra}); };
    const pin = (big: string, small: string, a: number, b = 1e9, color = GREEN, x = 0.45, y = 0.585) => { const o = k(a, a + 0.25) * (1 - k(b - 0.2, b)); if (o > 0.01) L.push({text: big, screen: [x, y], k: o, big: true, color}, {text: small, screen: [x, y + 0.035], k: o}); };
    const cuts = (times: number[], shots: (() => Shot)[]) => { const b = beat(t, times); return {...shots[b.i](), punch: b.since}; };
    const cam = (from: V3, to: V3, extra: Partial<Shot> = {}, fov = 26) => look(P(from), P(to), fov, extra);

    if (set === 'hook') { // frame 0: the phone is already ringing in the hand, pushed at the lens
      const end = seg > 0, u = end ? t - T.so : t, buzz = (Math.sin(u * 5.2) > -0.35 ? 1 : 0.15) * 0.13, bx = Math.sin(t * 190) * buzz, br = Math.sin(t * 163) * buzz * 0.25;
      const p: V3 = [HAND[0] + bx, HAND[1] + 2.2, HAND[2]]; pMe.g.position.set(...p); pMe.g.rotation.set(-0.06, 0, br); pMe.s.material = end ? scrDave : scrYou; (pMe.s.material as THREE.MeshPhysicalMaterial).emissiveIntensity = 1 + 0.25 * Math.sin(t * 16); me.R([HAND[0] + bx, HAND[1] - 1.8, HAND[2] - 0.6]);
      pOld.g.position.set(HAND2[0], HAND2[1] + 2.2, HAND2[2]); old.L([HAND2[0], HAND2[1] - 1.8, HAND2[2] - 0.6]);
      me.head.rotation.z = -0.18; me.head.rotation.y = end ? 0.35 * k(T.daves - 0.2, T.daves + 0.4) : 0.35 * k(T.someone + 0.1, T.someone + 0.6); // eyes on the screen, then a glance back
      old.g.visible = end ? t > T.calls : t > T.someone - 0.12;
      link.show(end ? k(T.daves, T.daves + 0.4) : k(T.someone, T.someone + 0.35));
      if (!end) return cuts([0, T.someone - 0.12], [
        () => cam([-3 + 6 * k(0, 1.6), -3, 12 + mix(19, 34, 1 - Math.pow(1 - clamp(t / 0.45), 3))], [-2.8, -4.2, 11], {focus: 0.5}),
        () => cam([10 - 3 * k(T.someone, T.take), 0, 104 - 6 * k(T.someone, T.take)], [4, -7, -2]),
      ]);
      lab('DAVE', [10, -17, -5], 0, 0, T.dave, 1e9, {color: RED});
      return cuts([T.so - G, T.dave - 0.25], [
        () => cam([-1 - 3 * k(T.so, T.dave), -3, 48], [-2.8, -4.4, 11], {focus: 0.5}),
        () => cam([9 - 5 * k(T.dave, T.end + 1), 0, 106 - 8 * k(T.dave, T.end + 1)], [4, -7, -2]),
      ]);
    }
    if (set === 'num') {
      const tt = [T.a, T.b, T.c]; nums.forEach((o, i) => { const u = k(tt[i] - 0.12, tt[i] + 0.1); o.g.visible = u > 0; o.g.position.set(0, 4.2 - i * 5.1, 30 * (1 - u)); o.g.rotation.set(-0.5 * (1 - u), 0.16 * Math.sin(t * 0.9 + i), 0); });
      return cuts([T.take - G, T.b - 0.1, T.c - 0.1], [() => cam([6, 6, 72], [0, 2.2, 0]), () => cam([-8, 3, 86], [0, -0.4, 0]), () => cam([7 - 5 * k(T.c, T.first), 0, 96], [0, -1.6, 0])]);
    }
    if (set === 'map') {
      const mode = seg === 2 ? 0 : seg === 4 ? 1 : 2, old47 = mode === 1;
      const on = (i: number) => mode === 0 ? (i ? 0 : 1) : old47 ? k(T.y1947 + 0.1 + (i / 86) * (T.n86 - T.y1947), T.y1947 + 0.35 + (i / 86) * (T.n86 - T.y1947)) : 0.4;
      pins.forEach((p, i) => { const u = on(i), h = (mode === 0 ? 0.01 : 1.6 + (i % 5) * 0.2) * u + 0.001; put(pinI, i, p[0], 0.1, p[2], [1, h, 1]); put(capI, i, p[0], 0.1 + h, p[2], mode === 0 ? 0.001 : u); });
      t212.g.visible = mode === 0; region.visible = mode === 0; region.scale.setScalar(mix(0.2, 1, k(T.region - 0.3, T.region + 0.2)) * (1 + 0.05 * Math.sin(t * 7))); region.scale.y = 1; beam.show(mode === 0 ? 1 : 0);
      t212.g.position.set(NYC[0] - 2.4, 6.5, NYC[2]); t212.g.rotation.set(-0.45, 0, 0);
      mapDesk.g.visible = mode === 2 && t > T.sent - 0.1; mapDesk.g.rotation.z = u2ring(t);
      t800.g.visible = mode === 2; t800.g.position.set(T8[0], T8[1] + 0.5 * Math.sin(t * 2), T8[2]); t800.g.rotation.set(-0.45, 0.1 * Math.sin(t * 1.3), 0);
      const u1 = clamp((t - T.looked + 0.35) / 0.6), u2 = clamp((t - T.sent + 0.1) / 0.75); upL.show(mode === 2 ? 0.9 : 0, u1); dnL.show(mode === 2 ? 0.9 : 0, u2); mapDot(u2 > 0 ? dn1 : up1, mode === 2 ? (u2 > 0 ? u2 : u1) : 0);
      if (mode === 0) { lab('NEW YORK CITY', [NYC[0], 0.3, NYC[2]], 16, 150, T.region - 0.2, 1e9, {color: GREEN}); return cam([10 + 3 * k(T.first, T.next), 44, 42], [15, 4, -0.5], {punch: t - (T.first - G)}); }
      if (old47) { pin(String(Math.round(86 * clamp((t - T.y1947 - 0.1) / (T.n86 - T.y1947)))), 'AREA CODES, 1947', T.y1947); return cuts([T.y1947 - G, T.n86 - 0.3], [() => cam([-10 + 6 * k(T.y1947, T.n86), 100, 104], [1, 0, 6]), () => cam([6, 146 - 8 * k(T.n86, T.phones), 140], [1, 0, 10])]); }
      lab('NO PLACE', [T8[0], T8[1] - 2.2, T8[2]], -100, 60, T.tied - 0.1, T.looked - 0.2, {color: GOLD}); lab('YOU CALL', FROM, 0, 130, T.looked - 0.35, 1e9); lab('LOOKED UP', [T8[0] + 5, T8[1] - 2.2, T8[2]], 60, 70, T.looked - 0.1, T.sent, {color: GOLD}); lab('ORDINARY LINE', [TO[0], 0.5, TO[2] + 2], 0, 150, T.ordinary - 0.2, 1e9);
      return cuts([T.n800 - G, T.looked - 0.3, T.sent - 0.1], [() => cam([10 - 8 * k(T.n800, T.looked), 40, 88], [0, 6.5, -1]), () => cam([-14, 58, 116], [-2, 3, 3]), () => cam([14 - 6 * k(T.sent, T.biz), 60, 118], [1.5, 2.5, 4])]);
    }
    if (set === 'bld') {
      slots.forEach((_, i) => { const [a, f] = ledR[i], on = Math.sin(t * f + a * 40) > 0.2; ledI.setColorAt(i, cc.set(on ? (a < 0.7 ? '#ffd27a' : '#6dffa8') : '#2a2620')); }); ledI.instanceColor!.needsUpdate = true;
      const run = k(T.last + 0.1, T.wire + 0.35); wireL.show(t > T.last - 0.1 ? 1 : 0.15, t > T.last - 0.1 ? Math.max(0.02, run) : 1); wireDot(wireP, t > T.wire ? ((t - T.wire) * 1.1) % 1 : 0);
      t555.g.visible = t > T.building - 0.15 && t < T.last - G; t0134.g.visible = t > T.last; t0134.g.scale.setScalar(mix(0.6, 1, k(T.last, T.last + 0.2))); lab('SWITCHES', [-2.9, 11.6, 0.2], 0, 0, T.switches - 0.2, T.last - 0.2, {color: GOLD}); lab('YOUR WIRE', [10.4, 9.3, 9], -16, 330, T.wire - 0.1, 1e9, {color: BLUE});
      return cuts([T.next - G, T.switches - 0.5, T.last - G], [() => cam([-16 + 5 * k(T.next, T.switches), 14, 84], [0, 8.4, 0]), () => cam([10, 13, 52], [0, 8, -1], {focus: 0.4}), () => cam([-26 + 8 * k(T.last, T.y1947), 24, 132], [8, 6, 12])]);
    }
    if (set === 'dial') {
      const race = t > T.low - G && t < T.york - G; d0.g.visible = f0.visible = !race; d1.g.visible = d2.g.visible = f1.visible = f2.visible = race;
      if (!race) {
        if (t < T.low) dial(d0, f0, t, [[T.phones - 0.15, 5, 0.55, 0.12]]);
        else { const s = T.york + 0.05, st = (T.fast - 0.1 - s) / 3; dial(d0, f0, t, [[s, 2, 0.24, 0.12], [s + st, 1, 0.2, 0.12], [s + 2 * st, 2, 0.24, 0.12]]); ['2', '1', '2'].forEach((c, i) => { const o = k(s + i * st, s + i * st + 0.15); if (o > 0.01) L.push({text: c, screen: [0.33 + i * 0.12, 0.6], k: o, big: true, color: GREEN}); }); }
        return cuts([T.phones - G, T.york - G], [() => cam([14 - 8 * k(T.phones, T.low), 12, 64], [0, 7.2, 0], {focus: 0.4}), () => cam([-12 + 6 * k(T.york, T.fast), 11, 72], [0, 5.6, 0], {focus: 0.4})]);
      }
      const rel = T.spun - 0.05; dial(d1, f1, t, [[T.low - G, 2, rel - T.low + G - 0.05, RET, 0.05]]); dial(d2, f2, t, [[T.low - G, 9, rel - T.low + G - 0.05, RET, 0.05]]);
      lab('2', [-7, 0.4, 1], 0, 50, T.low - 0.1, 1e9, {big: true, color: GREEN}); lab('9', [7, 0.4, 1], 0, 50, T.low - 0.1, 1e9, {big: true, color: RED}); lab('DONE', [-7, 0.4, 1], 0, 105, rel + sweepOf(1) * RET, 1e9, {color: GREEN});
      return {...cam([4 - 6 * k(T.low, T.york), 10, 128], [0, 4.6, 0]), punch: t - (T.low - G)};
    }
    if (set === 'city') { cityArcs.forEach(({g, u}) => { const a = ((t - T.fast) * 0.9 + u) % 1; g.show(a < 0.7 ? 0.9 : 0.9 * (1 - (a - 0.7) / 0.3), clamp(a / 0.6)); }); const from: V3 = [-34 + 26 * k(T.fast - 0.3, T.then), 44, 78], tp = lerp([0, 8, 0], from, 0.42); tNY.g.position.set(tp[0] - 0.8, tp[1] - 1.5, tp[2]); tNY.g.scale.setScalar(0.62); tNY.g.rotation.set(-0.35, Math.atan2(from[0], from[2]) + 0.06 * Math.sin(t * 2), 0); return {...cam(from, [0, 8, 0], {key: 0.5, env: 0.5}), punch: t - (T.fast - 0.1)}; }
    if (set === 'swi') {
      const ending = seg === 9, u = ending ? 1 : k(T.switched - 0.25, T.switched + 0.45), x = mix(-6, 6, u), y = 5 + 3.4 * Math.sin(u * Math.PI); swP.g.position.set(x, y, 6); swP.g.rotation.set(-0.1, 0.25 * Math.sin(u * Math.PI * 2), 0); swP.g.scale.setScalar(1.25);
      mA.emissiveIntensity = 1.8 * (1 - u) + 0.1; mB.emissiveIntensity = 0.1 + 1.8 * u * (0.8 + 0.2 * Math.sin(t * 8)); live.show(ending ? 1 : 0, ending ? k(T.where - G, T.where + 0.3) : 1);
      waves.forEach((m, i) => { const a = (t * 0.8 + i / 3) % 1; m.position.set(u < 0.5 ? -7 : 7, 13, -3); m.scale.setScalar(2 + a * 5); (m.material as THREE.MeshBasicMaterial).opacity = 0.55 * (1 - a); (m.material as THREE.MeshBasicMaterial).color.set(u < 0.5 ? RED : GREEN); });
      lab('CARRIER A', [-7, 0, 9], 0, 40, T.then, ending ? 0 : T.now, {color: RED}); lab('CARRIER B', [7, 0, 9], 0, 40, T.then, ending ? 0 : T.now, {color: GREEN});
      if (ending) lab('LIVES HERE', [5, 10, 6], -110, -40, T.lives - 0.2, 1e9, {color: GREEN});
      if (ending) return {...cam([16 - 6 * k(T.where, T.n800), 12, 88], [2.4, 7, 0]), punch: t - (T.where - G)};
      const c0 = t > T.now - 0.1; if (c0) lab('SOMEONE CALLS', [6, 9, 6], -110, -60, T.call - 0.2, 1e9);
      return cuts([T.then - G, T.switched - 0.3, T.now - 0.1], [() => cam([-14 + 4 * k(T.then, T.switched), 12, 128], [0, 5.6, 0]), () => cam([10, 12, 124], [0, 5.6, 0]), () => cam([14, 11, 80 - 5 * k(T.now, T.network)], [2.6, 6.6, 3])]);
    }
    if (set === 'db') {
      leds.forEach((_, i) => { const [a, f] = dbR[i]; dbI.setColorAt(i, cc.set(Math.sin(t * f + a * 40) > 0.1 ? (a < 0.8 ? '#4fd98c' : '#8fc7ff') : '#14201a')); }); dbI.instanceColor!.needsUpdate = true;
      const f = k(T.database - 0.25, T.database + 0.1); row1.g.position.set(0, 6, 4 + 3 * f); row1.g.scale.setScalar(mix(0.8, 1.02, f)); row1.m.emissiveIntensity = mix(0.25, 1.2, f); rows.forEach((o, i) => { o.g.position.set(0, 6 + [3.1, -3.1, -4.9][i], 2); o.m.emissiveIntensity = mix(0.9, 0.35, f); });
      dbDot(hop([0, 1, 26], [0, 6, 7.4], 2), clamp((t - T.network + 0.1) / Math.max(0.2, T.database - T.network - 0.1)));
      { const o = k(T.database - 0.1, T.database + 0.15); if (o > 0.01) L.push({text: 'DATABASE', screen: [0.45, 0.605], k: o, color: GREEN}); }
      return cuts([T.network - G, T.database - 0.2], [() => cam([4, 9, 82 - 8 * k(T.network, T.database)], [0, 4.4, 0]), () => cam([-3, 7, 74 - 3 * k(T.database, T.where)], [0, 4.3, 3], {focus: 0.3})]);
    }
    if (set === 'shop') {
      const ringing = t < T.pays - 0.2 ? 1 : 0.4; desk.g.rotation.z = Math.sin(t * 95) * 0.035 * ringing; keeper.g.rotation.y = -0.25 * k(T.biz, T.biz + 0.5); keeper.R([-9, -17, 11]); // the shopkeeper leans to the phone
      for (let i = 0; i < 26; i++) { const a = t - T.pays + 0.15 - i * 0.09, u = clamp(a / 0.6); if (a <= 0 || u >= 1) { put(coinI, i, 0, -9, 0, 0.001); continue; } const f = u * 40, j = Math.min(39, Math.floor(f)), p = lerp(coinP[j], coinP[j + 1], f - j); put(coinI, i, p[0], p[1], p[2], 1, 1.2 + u * 9, i, 0); }
      lab('YOU DIAL 800', [-3, 7.8, 1.4], -40, -130, T.biz, T.pays - 0.1); lab('THE BUSINESS PAYS', [3.4, 4.4, 1.8], 0, 160, T.pays - 0.1, 1e9, {color: GOLD});
      return cuts([T.biz - G, T.pays - 0.2], [() => cam([-12 + 5 * k(T.biz, T.pays), 11, 78], [0, 6.2, 0]), () => cam([5, 9, 52 - 4 * k(T.pays, T.blocks0)], [0, 5, 0.5], {focus: 0.3})]);
    }
    if (set === 'blk') {
      if (t < T.one - G) {
        const wide = t < T.blocks - 0.2; field.visible = field2.visible = false; kI.visible = !wide;
        coys.forEach((c, i) => { const s = T.handed - 0.35 + i * 0.28, a = clamp((t - s) / 0.35); c.bl.visible = wide; c.g.visible = wide; c.bl.position.set(c.x, mix(24, c.y, a * a), -30); c.bl.rotation.y = (1 - a) * 1.2; });
        if (wide) { lab('PHONE COMPANIES', [0, 0, -26], 0, 60, T.handed - 0.2, 1e9); return {...cam([12 - 8 * k(T.blocks0, T.blocks), 18, 100], [0, 5, -30]), punch: t - (T.blocks0 - G)}; }
        const spread = 1 + 0.9 * (1 - k(T.blocks - 0.2, T.thousand + 0.15)); for (let i = 0; i < 1000; i++) { const a = i % 10, b = Math.floor(i / 10) % 10, c = Math.floor(i / 100); put(kI, i, (a - 4.5) * 0.62 * spread, 0.4 + b * 0.62 * spread + 2, (c - 4.5) * 0.62 * spread); }
        pin('1,000', 'NUMBERS IN A BLOCK', T.thousand - 0.15);
        return {...cam([18 - 16 * k(T.blocks, T.one), 16, 58], [0, 1.6, 0]), punch: t - (T.blocks - 0.2)};
      }
      field.visible = true; kI.visible = false; coys.forEach((c) => (c.bl.visible = c.g.visible = false)); const grow = 0.06 + 0.94 * k(T.one - 0.1, T.million + 0.1), used = 0.97 * k(T.runs - 0.35, T.adds - 0.1), down = k(T.adds - 0.1, T.top + 0.25);
      for (let i = 0; i < N; i++) { const row = Math.floor(i / COLS) / ROWS, gone = fR[i] * 0.35 + row * 0.65 < used; field.setColorAt(i, row > grow * 1.02 ? cc.set('#0f1215') : gone ? cOff : cc.copy(cOn).multiplyScalar(0.75 + 0.35 * fR[i])); } field.instanceColor!.needsUpdate = true;
      field2.visible = t > T.adds - 0.15; field2.position.y = mix(46, 4.2, down);
      if (t < T.runs - 0.3) { pin((Math.round((7920 * grow) / 10) * 10000).toLocaleString('en-US'), 'NUMBERS IN ONE AREA CODE', T.holds - 0.2); }
      lab('RUNNING OUT', [-3, 0, FZ + 34], 0, 60, T.runs - 0.1, T.adds - 0.1, {color: RED}); lab('NEW CODE', [-3, 4.6, FZ + 2], 0, 0, T.top - 0.1, 1e9, {color: '#ffffff'}); lab('OLD CODE', [-3, 0, FZ + 34], 0, 40, T.top, 1e9, {color: GREEN});
      return cuts([T.one - G, T.runs - 0.35, T.adds - 0.2], [() => cam([mix(6, -8, grow), mix(50, 142, grow), FZ + mix(70, 180, grow)], [0, 0, FZ + mix(-8, 26, grow)]), () => cam([-10, 132, FZ + 184], [0, 0, FZ + 21]), () => cam([-30 + 6 * k(T.adds, T.thats), 84, FZ + 190], [0, 3, FZ + 18])]);
    }
    if (set === 'hou') {
      hT[0].g.position.y = 11.6 + 0.25 * Math.sin(t * 2.2); hT[1].g.position.y = 11.6 + 0.25 * Math.sin(t * 2.2 + 2); hT[1].g.scale.setScalar(mix(0.01, 1, k(T.neigh - 0.15, T.neigh + 0.15)) * (1 + 0.08 * Math.sin(t * 9) * k(T.diff, T.diff + 0.2))); nb[1].g.rotation.y = -0.5 * k(T.neigh, T.neigh + 0.4); nb[0].g.rotation.y = 0.5 * k(T.diff - 0.2, T.diff + 0.2);
      lab('YOU', [-4, 0, 7], 0, 50, T.thats, 1e9, {color: GREEN}); lab('NEIGHBOR', [4, 0, 7], 0, 50, T.neigh, 1e9, {color: GOLD});
      return {...cam([-10 + 14 * k(T.thats, T.give), 9, 102], [0, 4.7, 0]), punch: t - (T.thats - G)};
    }
    // REST: set down, 45 marks light one by one, then the stranger's hand takes it
    const put1 = k(T.give - 0.3, T.up + 0.1), days = clamp((t - T.rests) / (T.n45 + 0.85 - T.rests)), take = k(T.stranger - 0.25, T.stranger + 0.15), away = k(T.stranger + 0.2, T.so + 0.2);
    const pos: V3 = add(lerp([-6, -7, 7], [0, -12.4, 4], put1), [5 * away, 3.4 * away, 2 * away]); rT.g.position.set(...pos); rT.m.emissiveIntensity = mix(mix(1.1, 0.22, k(T.up, T.up + 0.3)), 1.2, take); rT.g.rotation.x = -0.1;
    const toLocal = (g: THREE.Group, p: V3): V3 => { g.updateMatrixWorld(); const l = g.worldToLocal(v3(add(POS.rest, p))); return [l.x, l.y, l.z]; };
    const let1 = k(T.up + 0.1, T.up + 0.5); giver.L(lerp(toLocal(giver.g, [pos[0] - 6.7, pos[1] - 0.6, pos[2]]), [7.6, -32, 1.5], let1)); giver.g.rotation.y = 0.75 - 1.6 * k(T.up + 0.2, T.rests + 0.5); giver.g.position.x = -13 - 9 * k(T.up + 0.3, T.rests + 0.9);
    stranger.g.position.x = mix(30, 14, k(T.goes - 0.5, T.stranger)); stranger.g.visible = t > T.goes - 0.6; stranger.R(lerp([-7.6, -30, 1.5], toLocal(stranger.g, [pos[0] + 6.7, pos[1] - 0.6, pos[2]]), k(T.goes, T.stranger - 0.05)));
    ringG.visible = t > T.rests - 0.2; ring.forEach((m, i) => (m.material as THREE.MeshBasicMaterial).color.set(i < Math.round(days * 45) ? GOLD : '#2a3038'));
    lab(`${Math.round(days * 45)}`, [0, -7.6, 1], 0, 0, T.rests - 0.1, T.stranger - 0.2, {big: true, color: GOLD}); lab('DAYS OF REST', [0, -9.7, 1], 0, 0, T.rests, T.stranger - 0.2); lab('A STRANGER', [19.5, -20, -2], 0, 0, T.stranger - 0.1, 1e9, {color: RED});
    return cuts([T.give - G, T.rests - 0.2, T.goes - 0.3], [() => cam([10 - 4 * k(T.give, T.rests), -2, 96], [-4.5, -10, 0]), () => cam([-4 + 4 * k(T.rests, T.goes), -9, 72], [0, -12.2, 2]), () => cam([-8, -3, 104 - 6 * k(T.goes, T.so)], [5, -8, 0])]);
  };
  return {scene, update, labels: () => labels, look: true, dof: true};
};

export const Phone: React.FC<{blur: number}> = ({blur}) => {
  const frame = useCurrentFrame(), {fps, width, height} = useVideoConfig();
  return <AbsoluteFill style={{background: '#000'}}><Stage t={frame / fps} fps={fps} width={width} height={height} build={build} blur={blur} /></AbsoluteFill>;
};
