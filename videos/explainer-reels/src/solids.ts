import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// Everything is revolved around the x axis. A profile is a list of [x, radius].
type P = [number, number];

// Dimensions, in cap radii.
export const CAP = {R: 1, r: 0.87, rim: -0.55, floor: 0.42, top: 0.55};
export const BLOCK = {W: 2.5, H: 2.3, D: 1.9};
const SPRUE = 0.1;
const CH = {y: 1.52, r: 0.14, end: -0.1}; // cooling channel in the cavity half
const CORE_CH = {r: 0.2, end: 0.12}; // cooling channel up the middle of the core

/** One lathe per edge, so corners stay crisp instead of being smoothed. */
export const revolve = (pts: P[], back = false, segments = 128) => {
  const parts = pts.slice(1).map((p, i) => {
    const a = pts[i];
    const g = new THREE.LatheGeometry([new THREE.Vector2(a[1], a[0]), new THREE.Vector2(p[1], p[0])], back ? segments / 2 : segments, back ? Math.PI / 2 : 0, back ? Math.PI : Math.PI * 2);
    return g.rotateZ(-Math.PI / 2);
  });
  return mergeGeometries(parts)!;
};

const poly = (pts: P[]) => new THREE.Shape(pts.map((p) => new THREE.Vector2(p[0], p[1])));
const face = (shapes: THREE.Shape[]) => new THREE.ShapeGeometry(shapes, 24);
const mirror = (pts: P[]): P[] => pts.map(([x, y]): P => [x, -y]).reverse();

/** The plastic, filled 0 to 1 from the centre outwards and then down the wall. */
export const capProfile = (fill: number): P[] => {
  const {R, r, rim, floor, top} = CAP;
  const l = fill * (R + top - rim);
  if (l <= r) return [[floor, 0], [floor, Math.max(l, 0.02)], [top, Math.max(l, 0.02)], [top, 0]];
  const x = Math.max(rim, top - (l - r) * 1.0);
  return [[floor, 0], [floor, r], [Math.min(x, floor), r], [Math.min(x, floor), R], [top - 0.07, R], [top, R - 0.07], [top, 0]];
};
export const capSection = (fill: number) => {
  const p = capProfile(fill);
  return face([poly([...p, ...mirror(p)])]);
};

const {W, H, D} = BLOCK;
const chUpper: P[] = [[W, CH.y - CH.r], [CH.end, CH.y - CH.r], [CH.end, CH.y + CH.r], [W, CH.y + CH.r]];
const cavityUpper: P[] = [[CAP.rim, CAP.R], [CAP.top - 0.07, CAP.R], [CAP.top, CAP.R - 0.07], [CAP.top, SPRUE], [W, SPRUE * 1.7], ...chUpper, [W, H], [CAP.rim, H]];
const coreOutline: P[] = [
  [-W, H], [-W, CORE_CH.r], [CORE_CH.end, CORE_CH.r], [CORE_CH.end, -CORE_CH.r], [-W, -CORE_CH.r],
  [-W, -H], [CAP.rim, -H], [CAP.rim, -CAP.r], [CAP.floor, -CAP.r], [CAP.floor, CAP.r], [CAP.rim, CAP.r], [CAP.rim, H],
];

/** The box behind the cut, without the face that the section drawing replaces. */
const shell = (x0: number, x1: number) => {
  const box = (w: number, h: number, d: number, x: number, y: number, z: number) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
  const t = 0.02, cx = (x0 + x1) / 2, w = x1 - x0;
  return mergeGeometries([box(w, t, D, cx, H - t / 2, -D / 2), box(w, t, D, cx, -H + t / 2, -D / 2), box(w, 2 * H, t, cx, 0, -D)])!;
};
const side = (x: number, hole: number) => {
  const s = poly([[-H, -D], [H, -D], [H, 0], [-H, 0]]);
  if (hole) {
    s.curves = [];
    s.setFromPoints([[-H, -D], [H, -D], [H, 0], [hole, 0]].map((p) => new THREE.Vector2(p[0], p[1])));
    s.absarc(0, 0, hole, 0, -Math.PI, true);
    s.lineTo(-H, 0);
  }
  // shape is (y, z): turn it to face along x
  return new THREE.ShapeGeometry(s, 48).applyMatrix4(new THREE.Matrix4().set(0, 0, 1, x, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1));
};
const channel = (y: number) => revolve([[CH.end, 0], [CH.end, CH.r], [W, CH.r]], true).translate(0, y, 0);

export const cavityHalf = {
  section: face([poly(cavityUpper), poly(mirror(cavityUpper))]),
  shell: mergeGeometries([shell(CAP.rim, W), side(CAP.rim, CAP.R), side(W, SPRUE * 1.7)])!,
  bore: mergeGeometries([revolve([[CAP.rim, CAP.R], [CAP.top - 0.07, CAP.R], [CAP.top, CAP.R - 0.07], [CAP.top, SPRUE], [W, SPRUE * 1.7]], true), channel(CH.y), channel(-CH.y)])!,
};
export const coreHalf = {
  section: face([poly(coreOutline)]),
  shell: mergeGeometries([shell(-W, CAP.rim), side(CAP.rim, CAP.r), side(-W, CORE_CH.r)])!,
  bore: mergeGeometries([revolve([[CAP.rim, CAP.r], [CAP.floor, CAP.r], [CAP.floor, 0]], true), revolve([[-W, CORE_CH.r], [CORE_CH.end, CORE_CH.r], [CORE_CH.end, 0]], true)])!,
};
export const sprue = (fill: number) => {
  const x = W + (CAP.top - W) * Math.max(fill, 0.01);
  const r = (v: number) => SPRUE * (1 + (0.7 * (v - CAP.top)) / (W - CAP.top)) * 0.98;
  const p: P[] = [[W, 0], [W, r(W)], [x, r(x)], [x, 0]];
  return mergeGeometries([revolve(p, true), face([poly([...p, ...mirror(p)])])])!;
};
export const water = {channelY: CH.y, channelR: CH.r, channelEnd: CH.end, coreR: CORE_CH.r, coreEnd: CORE_CH.end};
