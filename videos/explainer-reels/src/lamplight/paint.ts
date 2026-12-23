/** Lamplight: painted layers in a pool of warm light on near-black. World units are pixels of the 1080 x 1920 frame. See reels/lamplight/STYLE-LOCK.md. */
export type C2 = CanvasRenderingContext2D;
export const W = 1080, H = 1920;
export const rng = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let x = Math.imul(seed ^ (seed >>> 15), 1 | seed); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const smooth = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
export const canvas = (w = W, h = H): [HTMLCanvasElement, C2] => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!]; };

/** Grey cloud-and-speck texture, centred on mid grey so 'overlay' keeps the base colour. Stretch it for wood, skin fibres or brushed steel. */
const cache = new Map<string, HTMLCanvasElement>();
export const texture = (seed: number, sizes = [6, 18, 54, 160, 512]) => {
  const key = seed + ':' + sizes; const old = cache.get(key); if (old) return old;
  const [out, o] = canvas(1024, 1024), R = rng(seed); o.fillStyle = '#808080'; o.fillRect(0, 0, 1024, 1024); o.imageSmoothingQuality = 'high';
  sizes.forEach((n, i) => { const [s, c] = canvas(n, n), d = c.createImageData(n, n); for (let k = 0; k < n * n; k++) { const v = R() * 255; d.data.set([v, v, v, 255], k * 4); } c.putImageData(d, 0, 0); o.globalAlpha = i ? 0.42 : 0.7; o.drawImage(s, 0, 0, 1024, 1024); });
  cache.set(key, out); return out;
};
export type Look = {base: string; hi: string; lo: string; from: [number, number]; reach: number; tex?: HTMLCanvasElement; amount?: number; stretch?: [number, number]; edge?: number; rim?: string};
/** One painted solid: light falling off from `from`, a texture inside, darker edges and a thin lit rim. This is what makes a flat shape look round. */
export const solid = (c: C2, path: Path2D, l: Look) => {
  c.save(); const g = c.createRadialGradient(l.from[0], l.from[1], 0, l.from[0], l.from[1], l.reach); g.addColorStop(0, l.hi); g.addColorStop(0.45, l.base); g.addColorStop(1, l.lo); c.fillStyle = g; c.fill(path); c.clip(path);
  if (l.tex) { c.save(); c.globalCompositeOperation = 'overlay'; c.globalAlpha = l.amount ?? 0.6; const [sx, sy] = l.stretch ?? [1, 1]; c.scale(sx, sy); const p = c.createPattern(l.tex, 'repeat')!; c.fillStyle = p; c.fillRect(-4000, -4000, 8000 / Math.min(1, sx), 8000 / Math.min(1, sy)); c.restore(); }
  const e = l.edge ?? 40; c.filter = `blur(${e * 0.45}px)`; c.lineWidth = e; c.strokeStyle = 'rgba(8,4,6,.62)'; c.stroke(path);
  if (l.rim) { c.filter = 'blur(2.5px)'; c.lineWidth = 7; c.strokeStyle = l.rim; c.globalCompositeOperation = 'screen'; c.stroke(path); }
  c.restore();
};
export const shadow = (c: C2, x: number, y: number, rx: number, ry: number, a = 0.7, blur = 26) => { c.save(); c.filter = `blur(${blur}px)`; c.fillStyle = `rgba(0,0,0,${a})`; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill(); c.restore(); };

/** depth 1 moves with the subject, below 1 is further away, above 1 is nearer. */
export type Layer = {depth: number; blur?: number; draw: (c: C2, t: number) => void};
export type Cam = {x: number; y: number; zoom: number; roll?: number; blur?: number};
export type Light = {x: number; y: number; r: number; warm?: string; ground?: string; mid?: string; blinds?: number; top?: number; bottom?: number};
const scratch: Record<string, [HTMLCanvasElement, C2]> = {};
const pad = (k: string, w = W, h = H) => { const p = (scratch[k] ??= canvas(w, h)); p[1].setTransform(1, 0, 0, 1, 0, 0); p[1].filter = 'none'; p[1].globalAlpha = 1; p[1].globalCompositeOperation = 'source-over'; p[1].clearRect(0, 0, w, h); return p; };
/** Draws one set: layers, pool of light, shadow stripes, bloom, feathered edges. */
export const plate = (out: C2, t: number, cam: Cam, layers: Layer[], l: Light, alpha = 1) => {
  const ground = l.ground ?? '#0b0d10', [pc, p] = pad('plate'); p.fillStyle = ground; p.fillRect(0, 0, W, H);
  for (const y of layers) {
    const [lc, c] = pad('layer'), z = cam.zoom ** y.depth; c.translate(W / 2, H / 2); c.rotate(cam.roll ?? 0); c.scale(z, z); c.translate(-W / 2 - cam.x * y.depth, -H / 2 - cam.y * y.depth); y.draw(c, t);
    const b = (y.blur ?? 0) * Math.sqrt(z) + (cam.blur ?? 0); p.filter = b > 0.3 ? `blur(${b}px)` : 'none'; p.drawImage(lc, 0, 0); p.filter = 'none';
  }
  p.globalCompositeOperation = 'multiply'; const g = p.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.r); g.addColorStop(0, l.warm ?? '#fff1d8'); g.addColorStop(0.42, l.mid ?? '#c9ad8c'); g.addColorStop(0.78, '#4a4240'); g.addColorStop(1, '#14161b'); p.fillStyle = g; p.fillRect(0, 0, W, H);
  if (l.blinds) { p.save(); p.filter = 'blur(9px)'; p.globalAlpha = l.blinds; p.translate(W / 2, H / 2); p.rotate(-0.16); p.fillStyle = '#23242c'; for (let i = -14; i < 15; i++) p.fillRect(-1400, i * 118 + t * 7, 2800, 52); p.restore(); }
  p.globalCompositeOperation = 'source-over';
  const [bc, b] = pad('bloom', 270, 480); b.filter = 'blur(9px) brightness(.85) contrast(1.5)'; b.drawImage(pc, 0, 0, 270, 480); p.globalCompositeOperation = 'screen'; p.globalAlpha = 0.26; p.drawImage(bc, 0, 0, W, H); p.globalAlpha = 1; p.globalCompositeOperation = 'source-over';
  const fade = (y0: number, y1: number) => { const f = p.createLinearGradient(0, y0, 0, y1), rgb = [1, 3, 5].map((i) => parseInt(ground.slice(i, i + 2), 16)).join(); f.addColorStop(0, `rgba(${rgb},1)`); f.addColorStop(0.45, `rgba(${rgb},.8)`); f.addColorStop(1, `rgba(${rgb},0)`); p.fillStyle = f; p.fillRect(0, Math.min(0, y0, y1), W, 0); p.fillRect(0, y0 < y1 ? 0 : y1, W, y0 < y1 ? y1 : H - y1); };
  fade(l.top ?? 120, (l.top ?? 120) + 520); fade(H - (l.bottom ?? 60), H - (l.bottom ?? 60) - 420);
  out.globalAlpha = alpha; out.drawImage(pc, 0, 0); out.globalAlpha = 1;
};
/** Dust in the light and a little film grain, over everything. */
export const air = (c: C2, t: number, n = 46) => { const R = rng(9); c.save(); for (let i = 0; i < n; i++) { const x = (R() * W + t * (R() - 0.5) * 60 + W) % W, y = (R() * H - t * R() * 34 + H * 2) % H, s = 1.2 + R() * 3.2; c.globalAlpha = 0.1 + 0.3 * R(); c.fillStyle = '#ffe9c8'; c.filter = `blur(${s * 0.5}px)`; c.beginPath(); c.arc(x, y, s, 0, 7); c.fill(); } c.filter = 'none'; c.globalAlpha = 0.07; c.globalCompositeOperation = 'overlay'; const k = Math.floor(t * 30); c.drawImage(texture(3, [512, 1024]), -((k * 97) % 400), -((k * 53) % 300), 1600, 2400); c.restore(); };
