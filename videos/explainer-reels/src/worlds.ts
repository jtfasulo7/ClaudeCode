import * as THREE from 'three';
import {type Day, type Label, type Shot, type World} from './engine/Stage';
import {beat, type V3} from './engine/kit';
import {smooth} from './engine/surfaces';
import {GREEN, type Room} from './phone/time';

/** Plays separate daylight rooms as one film. `cuts`: [seconds, room name]. Rooms stand 400 apart and are built the first time they are seen. */
export const worlds = <N extends string>(rooms: Record<N, () => Room>, cuts: [number, N][]): World => {
  const scene = new THREE.Scene(), names = Object.keys(rooms) as N[], pos = (n: N): V3 => [names.indexOf(n) * 400, 0, 0], made = {} as Record<N, Room>;
  const room = (n: N) => { if (!made[n]) { const r = (made[n] = rooms[n]()); r.g.position.set(...pos(n)); scene.add(r.g); r.g.updateMatrixWorld(true); } return made[n]; };
  const which = (t: number) => cuts[beat(t, cuts.map((c) => c[0])).i][1], add = (n: N, p: V3): V3 => [p[0] + pos(n)[0], p[1], p[2]];
  let labels: Label[] = [];
  return {scene, labels: () => labels,
    day: (t): Day => { const n = which(t), r = room(n), d = typeof r.day === 'function' ? r.day(t) : r.day; return {steps: 14, ...d, key: n + (d.key ?? ''), centre: add(n, d.centre), probe: add(n, d.probe)}; },
    update: (t): Shot => {
      const n = which(t), r = room(n), L: Label[] = []; labels = L; for (const q of names) if (made[q]) made[q].g.visible = q === n;
      const fade = (a: number, b: number) => smooth(a, a + 0.2, t) * (1 - smooth(b - 0.15, b, t));
      const s = r.update(t, (text, at, dx, dy, a, b = 1e9, extra = {}) => { const k = fade(a, b); if (k > 0.01) L.push({text, at: add(n, at), dx, dy, k, ...extra}); }, (big, small, a, b = 1e9, color = GREEN, x = 0.45, y = 0.585) => { const k = fade(a, b); if (k > 0.01) L.push({text: big, screen: [x, y], k, big: true, color}, {text: small, screen: [x, y + 0.038], k}); });
      return {...s, at: add(n, s.at)};
    }};
};
