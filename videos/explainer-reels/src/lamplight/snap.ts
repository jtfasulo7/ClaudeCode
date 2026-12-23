import {canvas, type C2, type Cam, H, type Layer, type Light, mix, plate, smooth, W} from './paint';
import {ease} from './tears';
import type {Kitchen, State, V3} from './kitchen';
/** Rest, then whip. Camera moves and cuts for the Lamplight style (STYLE-LOCK "Movement rules"). */
export type Via = 'cut' | 'left' | 'right' | 'up' | 'down' | 'in';
export type Pic = {from: number; via: Via; draw: (c: C2, t: number) => void};
const pads: Record<string, [HTMLCanvasElement, C2]> = {}, pad = (k: string) => { const p = (pads[k] ??= canvas()); p[1].setTransform(1, 0, 0, 1, 0, 0); p[1].globalAlpha = 1; p[1].globalCompositeOperation = 'source-over'; p[1].filter = 'none'; p[1].clearRect(0, 0, W, H); return p; };
/** Whip: about five frames across the change, a small overshoot, then rest. */
const PRE = 0.085, POST = 0.27, go = (u: number) => { if (u <= -PRE) return 0; if (u < 0.05) return 0.93 * ((u + PRE) / (PRE + 0.05)) ** 2.1; const k = (u - 0.05) / 0.2; return k >= 1 ? 1 : 1 - 0.07 * (1 - k) ** 2 * Math.cos(k * 4.4) + 0.02 * Math.sin(k * Math.PI); };
export const run = (out: C2, pics: Pic[], t: number) => {
  let i = 0; while (i < pics.length - 1 && t >= pics[i + 1].from) i++;
  const cur = pics[i], next = pics[i + 1], inn = next && next.via !== 'cut' && t >= next.from - PRE ? i + 1 : cur.via !== 'cut' && i > 0 && t < cur.from + POST ? i : -1;
  if (inn < 0) { cur.draw(out, t); if (cur.via === 'cut' && i > 0 && t < cur.from + 0.12) { const [k, p] = pad('punch'), z = 1 + 0.05 * (1 - (t - cur.from) / 0.12); p.drawImage(out.canvas, 0, 0); out.drawImage(k, W / 2 - (W * z) / 2, H / 2 - (H * z) / 2, W * z, H * z); } return; }
  const A = pics[inn - 1], B = pics[inn], u = t - B.from, [ak, a] = pad('A'), [bk, b] = pad('B'), n = Math.max(10, Math.min(40, Math.round(Math.abs(go(u + 0.014) - go(u - 0.014)) * 130))), p0 = go(u - 0.014), p1 = go(u + 0.014), moving = Math.abs(p1 - p0) > 0.002; if (p0 < 1) A.draw(a, t); B.draw(b, t);
  const m = moving ? n : 1; out.save(); for (let j = 0; j < m; j++) { const p = moving ? mix(p0, p1, j / (n - 1)) : p1; out.globalAlpha = 1 / (j + 1);
    if (B.via === 'in') { const first = p < 0.55, z = first ? 1 + 2.4 * p * p : 1 + 0.75 * Math.max(0, 1 - p); out.drawImage(first ? ak : bk, W / 2 - (W * z) / 2, H / 2 - (H * z) / 2, W * z, H * z); continue; }
    const dx = B.via === 'left' ? -1 : B.via === 'right' ? 1 : 0, dy = B.via === 'up' ? -1 : B.via === 'down' ? 1 : 0, ox = -dx * W * p, oy = -dy * H * p; if (p < 1) out.drawImage(ak, ox, oy); const over = Math.max(0, p - 1); out.drawImage(bk, ox + dx * W - over * W, oy + dy * H - over * H, W * (1 + 2 * over), H * (1 + 2 * over)); } // grows a touch while it overshoots, so its edge never shows
  out.restore();
};
/** Camera keys for the 3D set: [time, position, looking at, lens, roll]. Two keys close together make a snap; two far apart make a rest with a breath of drift. */
export type Key = [number, V3, V3, number?, number?];
export const fly = (keys: Key[]) => (t: number): {cam: V3; look: V3; fov: number; roll: number} => { const e = (f: (k: Key) => number) => ease(t, keys.map((k) => [k[0], f(k)])), three = (n: 1 | 2): V3 => [0, 1, 2].map((i) => e((k) => k[n][i])) as V3; return {cam: three(1), look: three(2), fov: e((k) => k[3] ?? 30), roll: e((k) => k[4] ?? 0)}; };
/** Draws the 3D set, with real motion blur when the camera or knife moves fast. */
export const shoot = (K: Kitchen, s: (t: number) => State) => (c: C2, t: number) => { const a = s(t - 0.016), b = s(t + 0.016), d = (p?: V3, q?: V3) => (p && q ? Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) : 0), dist = Math.max(0.3, d(b.cam, b.look)), m = Math.max(d(a.cam, b.cam), d(a.look, b.look), d(a.knife?.p, b.knife?.p), d(a.other?.p, b.other?.p), d(a.right?.p ?? a.right?.on, b.right?.p ?? b.right?.on), d(a.left?.p ?? a.left?.on, b.left?.p ?? b.left?.on), d(a.onion?.p, b.onion?.p)) / dist, n = m > 0.006 ? Math.min(18, 5 + Math.round(m * 130)) : 1; c.save(); if (n === 1) c.drawImage(K.draw(s(t), t), 0, 0); else { const [k, p] = pad('acc'); p.globalCompositeOperation = 'lighter'; p.globalAlpha = 1 / n; for (let i = 0; i < n; i++) { const q = t + ((i + 0.5) / n - 0.5) * 0.03; p.drawImage(K.draw(s(q), q), 0, 0); } c.drawImage(k, 0, 0); } c.restore(); K.draw(s(t), t); };
const STILL: Cam = {x: 0, y: 0, zoom: 1};
/** A 3D picture finished like the painted ones: pool of light, bloom, feathered edges. */
export const solidPic = (K: Kitchen, s: (t: number) => State, light: Light, over?: (c: C2, t: number) => void): Pic['draw'] => { const f = shoot(K, s), L: Layer[] = [{depth: 0, draw: f}]; if (over) L.push({depth: 0, draw: over}); return (c, t) => plate(c, t, STILL, L, light); };
export const painted = (layers: Layer[], light: Light, cam: (t: number) => Cam): Pic['draw'] => (c, t) => plate(c, t, cam(t), layers, light);
export const hit = (t: number, w: number, k = 0.3) => (t < w ? 0 : Math.exp(-(t - w) / k) * Math.sin((t - w) * 62)); // a jolt that dies away
export {smooth};
