import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {Stage, type Day, type Label, type Shot, type World} from './engine/Stage';
import {beat, type V3} from './engine/kit';
import {smooth} from './engine/surfaces';
import {desk} from './phone/desk';
import {town} from './phone/town';
import {blocks, file, map, shop, sim} from './phone/rooms';
import {GREEN, T, type Room} from './phone/time';

/** What a phone number is, in daylight: a few worlds, each built around one or two objects with many real parts.
 * Times come from public/phone/words.json. Frame 0 is the phone already ringing. */
export const PHONE = {total: T.end + 1.4};
const ROOMS = {desk, town, map, sim, file, shop, blocks} as const;
type Name = keyof typeof ROOMS;
const G = 0.2, CUTS: [number, Name][] = [[0, 'desk'], [T.first - G, 'map'], [T.next - G, 'town'], [T.y1947 - G, 'map'], [T.phones - G, 'desk'], [T.fast - 0.15, 'map'], [T.then - G, 'sim'], [T.network - G, 'file'], [T.where - G, 'sim'], [T.n800 - G, 'map'], [T.looked - G, 'file'], [T.ordinary - 0.15, 'shop'], [T.blocks0 - G, 'blocks'], [T.thats - G, 'town'], [T.give - G, 'desk']];

const build = (): World => {
  const scene = new THREE.Scene(), names = Object.keys(ROOMS) as Name[], pos = (n: Name): V3 => [names.indexOf(n) * 400, 0, 0], made = {} as Record<Name, Room>;
  const room = (n: Name) => { if (!made[n]) { const r = (made[n] = ROOMS[n]()); r.g.position.set(...pos(n)); scene.add(r.g); r.g.updateMatrixWorld(true); } return made[n]; }; // built the first time it is seen
  const which = (t: number) => CUTS[beat(t, CUTS.map((c) => c[0])).i][1], add = (n: Name, p: V3): V3 => [p[0] + pos(n)[0], p[1], p[2]];
  let labels: Label[] = [];
  return {scene, labels: () => labels,
    day: (t): Day => { const n = which(t), r = room(n), d = typeof r.day === 'function' ? r.day(t) : r.day; return {steps: 14, ...d, key: n, centre: add(n, d.centre), probe: add(n, d.probe)}; },
    update: (t): Shot => {
      const n = which(t), r = room(n), L: Label[] = []; labels = L; for (const q of names) if (made[q]) made[q].g.visible = q === n;
      const fade = (a: number, b: number) => smooth(a, a + 0.2, t) * (1 - smooth(b - 0.15, b, t));
      const s = r.update(t, (text, at, dx, dy, a, b = 1e9, extra = {}) => { const k = fade(a, b); if (k > 0.01) L.push({text, at: add(n, at), dx, dy, k, ...extra}); }, (big, small, a, b = 1e9, color = GREEN, x = 0.45, y = 0.585) => { const k = fade(a, b); if (k > 0.01) L.push({text: big, screen: [x, y], k, big: true, color}, {text: small, screen: [x, y + 0.038], k}); });
      return {...s, at: add(n, s.at)};
    }};
};
export const Phone: React.FC<{blur?: number}> = ({blur = 1}) => { const f = useCurrentFrame(), {fps, width, height} = useVideoConfig(); return <AbsoluteFill><Stage t={f / fps} fps={fps} width={width} height={height} build={build} blur={blur} /></AbsoluteFill>; };
