import * as THREE from 'three';

export const TAU = Math.PI * 2;
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const smooth = (a: number, b: number, x: number) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
/** Seeded random: the same numbers in every render tab, so nothing flickers. */
export const rng = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let r = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
  return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
};

// ---------- noise ----------
const perm = Float32Array.from({length: 4096}, rng(11));
const lat = (x: number, y: number, z: number) => perm[(Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) & 4095];
const f = (t: number) => t * t * (3 - 2 * t);
export const md = (a: number, n: number) => ((a % n) + n) % n;
/** Value noise, 0..1, repeating every `per` cells so textures tile. */
const n2 = (x: number, y: number, per: number, s = 0) => {
  const X = Math.floor(x), Y = Math.floor(y), u = f(x - X), v = f(y - Y);
  const a = md(X, per), b = md(X + 1, per), c = md(Y, per), d = md(Y + 1, per);
  return mix(mix(lat(a, c, s), lat(b, c, s), u), mix(lat(a, d, s), lat(b, d, s), u), v);
};
export const fbm = (u: number, v: number, freq: number, oct = 5, s = 0) => {
  let a = 0.5, r = 0, q = freq, n = 0;
  for (let i = 0; i < oct; i++) { r += a * n2(u * q, v * q, q, s + i); n += a; a *= 0.5; q *= 2; }
  return r / n;
};
export const n3 = (x: number, y: number, z: number) => {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), u = f(x - X), v = f(y - Y), w = f(z - Z);
  const q = (k: number) => mix(mix(lat(X, Y, k), lat(X + 1, Y, k), u), mix(lat(X, Y + 1, k), lat(X + 1, Y + 1, k), u), v);
  return mix(q(Z), q(Z + 1), w);
};

// ---------- surfaces: colour, bumps and shine, all generated ----------
type Px = [number, number, number, number, number]; // r g b height roughness
export const surf = (size: number, bump: number, fn: (u: number, v: number, o: Px) => void) => {
  const col = new Uint8ClampedArray(size * size * 4), rou = new Uint8ClampedArray(size * size * 4), nor = new Uint8ClampedArray(size * size * 4), h = new Float32Array(size * size);
  const o: Px = [0, 0, 0, 0, 0];
  for (let y = 0, i = 0; y < size; y++) for (let x = 0; x < size; x++, i++) {
    fn(x / size, y / size, o);
    col[i * 4] = o[0] * 255; col[i * 4 + 1] = o[1] * 255; col[i * 4 + 2] = o[2] * 255; col[i * 4 + 3] = 255;
    h[i] = o[3]; rou[i * 4 + 1] = o[4] * 255; rou[i * 4 + 3] = 255;
  }
  for (let y = 0, i = 0; y < size; y++) for (let x = 0; x < size; x++, i++) {
    const dx = (h[y * size + md(x - 1, size)] - h[y * size + md(x + 1, size)]) * bump, dy = (h[md(y + 1, size) * size + x] - h[md(y - 1, size) * size + x]) * bump;
    const l = 1 / Math.hypot(dx, dy, 1);
    nor[i * 4] = (dx * l * 0.5 + 0.5) * 255; nor[i * 4 + 1] = (dy * l * 0.5 + 0.5) * 255; nor[i * 4 + 2] = (l * 0.5 + 0.5) * 255; nor[i * 4 + 3] = 255;
  }
  const tex = (d: Uint8ClampedArray, srgb = false) => {
    const c = document.createElement('canvas'); c.width = c.height = size;
    c.getContext('2d')!.putImageData(new ImageData(d as any, size, size), 0, 0);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  return {map: tex(col, true), normalMap: tex(nor), roughnessMap: tex(rou)};
};
export const memo = <T,>(fn: () => T) => { let v: T | undefined; return () => (v ??= fn()); };
export type MP = THREE.MeshPhysicalMaterialParameters;
const phys = (p: MP) => new THREE.MeshPhysicalMaterial({roughness: 1, ...p});

/** Painted metal: fine orange-peel, scuffs, and chips that show rust underneath. */
const painted = (c: string, wear: number, rough = 0.42) => () => {
  const q = new THREE.Color(c).convertLinearToSRGB(), {r, g, b} = q;
  return phys({...surf(1024, 5, (u, v, o) => {
    const big = fbm(u, v, 4, 6), fine = fbm(u, v, 64, 3, 9), chip = smooth(0.68 - wear, 0.71 - wear, big * 0.72 + fine * 0.28), k = 0.9 + 0.2 * (fbm(u, v, 3, 4, 20) - 0.5) + 0.05 * fine, ru = 0.5 + fine;
    o[0] = mix(r * k, 0.36 * ru, chip); o[1] = mix(g * k, 0.19 * ru, chip); o[2] = mix(b * k, 0.1 * ru, chip);
    o[3] = fine * 0.12 - chip * 0.35; o[4] = mix(rough + fine * 0.12, 0.9, chip);
  }), metalness: 0.15, clearcoat: 0.25, clearcoatRoughness: 0.35});
};
const stoneMap = (bump: number, lo: number, hi: number, ro: number, p: MP = {}) => () => phys({...surf(512, bump, (u, v, o) => {
  const a = fbm(u, v, 6, 6), b = fbm(u, v, 55, 3, 4); o[0] = o[1] = o[2] = lo + hi * a + 0.14 * b; o[3] = a + b * 0.45; o[4] = ro + 0.25 * b;
}), ...p});

export const M = {
  concrete: memo(() => phys(surf(1024, 5, (u, v, o) => {
    const big = fbm(u, v, 3, 6), fine = fbm(u, v, 48, 4, 5), pore = smooth(0.86, 0.95, n2(u * 190, v * 190, 190, 40)) * smooth(0.4, 0.6, big), board = Math.abs(((v * 4) % 1) - 0.5) > 0.492 ? 1 : 0;
    const hole = 1 - smooth(0.016, 0.024, Math.hypot(((u * 2) % 1) - 0.5, ((v * 2) % 1) - 0.5)), streak = fbm(u, 0.3, 24, 3, 60) * smooth(0.3, 1, fbm(u, v, 5, 3, 70) * 1.4);
    const k = 0.42 + 0.26 * big + 0.1 * fine - 0.16 * pore - 0.12 * board - 0.28 * hole - 0.12 * streak;
    o[0] = k * 1.02; o[1] = k; o[2] = k * 0.95; o[3] = fine * 0.4 + big * 0.5 - pore * 0.7 - board * 0.5 - hole * 2; o[4] = 0.78 + fine * 0.2;
  }))),
  steel: memo(() => phys({...surf(1024, 0.5, (u, v, o) => {
    const br = n2(u * 8, v * 512, 1024, 3) * 0.5 + n2(u * 16, v * 1024, 1024, 4) * 0.5, big = fbm(u, v, 4, 5), k = 0.72 + 0.05 * br + 0.1 * big;
    o[0] = k * 0.98; o[1] = k; o[2] = k * 1.02; o[3] = br * 0.3; o[4] = 0.26 + 0.07 * br + 0.16 * big;
  }), metalness: 1})),
  galv: memo(() => phys({...surf(1024, 2, (u, v, o) => {
    const c = Math.floor(fbm(u, v, 14, 2) * 9) / 9, big = fbm(u, v, 5, 5, 8), k = 0.5 + 0.16 * c + 0.1 * big; o[0] = k * 0.97; o[1] = k; o[2] = k * 1.03; o[3] = c * 0.3; o[4] = 0.38 + 0.25 * big;
  }), metalness: 0.9})),
  chrome: memo(() => phys({color: '#f2f4f7', metalness: 1, roughness: 0.06})),
  iron: memo(() => phys({...surf(1024, 8, (u, v, o) => {
    const a = fbm(u, v, 6, 6), b = fbm(u, v, 90, 3, 7), ru = smooth(0.5, 0.68, a), k = 0.7 + 0.6 * b; o[0] = mix(0.24, 0.42, ru) * k; o[1] = mix(0.25, 0.25, ru) * k; o[2] = mix(0.28, 0.15, ru) * k; o[3] = b * 0.7 + a * 0.4; o[4] = mix(0.5, 0.92, ru);
  }), metalness: 0.5})),
  copper: memo(() => phys({...surf(512, 2, (u, v, o) => {
    const a = fbm(u, v, 5, 5), b = n2(u * 300, v * 6, 512, 2), k = 0.75 + 0.3 * a; o[0] = 0.95 * k; o[1] = 0.58 * k; o[2] = 0.42 * k; o[3] = b * 0.2; o[4] = 0.22 + 0.25 * a;
  }), metalness: 1})),
  brass: memo(() => phys({color: '#b98d3e', metalness: 1, roughness: 0.28})),
  blue: memo(painted('#1f5f9e', 0.04)), grey: memo(painted('#8b98a3', 0.04)), white: memo(painted('#dfe6ea', 0.02, 0.35)), yellow: memo(painted('#e0a51c', 0.05)), red: memo(painted('#c0301f', 0.02)), green: memo(painted('#3c6b4d', 0.05)), dark: memo(painted('#2b3037', 0.02)), chlor: memo(painted('#d7c53a', 0.03)),
  wood: memo(() => phys(surf(1024, 1.4, (u, v, o) => {
    const w = fbm(u, v, 3, 4) * 0.35, ring = Math.abs(Math.sin((v + w * 0.22) * 70)), fib = n2(u * 10, v * 420, 1024, 5), knot = 1 - smooth(0.02, 0.06, Math.hypot(u - 0.37, (((v * 2) % 1) - 0.5) * 0.6)), k = 0.66 + 0.09 * ring + 0.1 * fib - 0.3 * knot;
    o[0] = 0.9 * k; o[1] = 0.72 * k; o[2] = 0.5 * k; o[3] = ring * 0.25 + fib * 0.4; o[4] = 0.7 + 0.2 * fib;
  }))),
  soil: memo(() => phys(surf(1024, 12, (u, v, o) => {
    const a = fbm(u, v, 4, 7), b = fbm(u, v, 40, 4, 6), st = smooth(0.86, 0.9, n2(u * 46, v * 46, 46, 30)), k = 0.45 + 0.75 * b;
    o[0] = mix((0.36 + 0.14 * a) * k, 0.48, st); o[1] = mix((0.28 + 0.11 * a) * k, 0.44, st); o[2] = mix((0.21 + 0.08 * a) * k, 0.39, st); o[3] = b + a * 0.7 + st * 0.5; o[4] = 0.95;
  }))),
  grass: memo(() => phys(surf(1024, 10, (u, v, o) => {
    const a = fbm(u, v, 5, 5), b = n2(u * 220, v * 60, 1024, 6) * 0.5 + n2(u * 70, v * 240, 1024, 7) * 0.5, k = 0.5 + 0.9 * b; o[0] = (0.22 + 0.16 * a) * k; o[1] = (0.28 + 0.1 * a) * k; o[2] = 0.13 * k; o[3] = b; o[4] = 0.95;
  }))),
  asphalt: memo(() => phys(surf(1024, 9, (u, v, o) => { const b = n2(u * 200, v * 200, 200, 4), a = fbm(u, v, 5, 5), k = 0.16 + 0.22 * b * b + 0.07 * a; o[0] = o[1] = k; o[2] = k * 1.06; o[3] = b; o[4] = 0.85; }))),
  sandbed: memo(() => phys(surf(1024, 9, (u, v, o) => {
    const b = n2(u * 260, v * 260, 260, 4), a = fbm(u, v, 5, 6), rip = Math.sin((u + fbm(u, v, 4, 3, 3) * 0.12) * TAU * 14) * 0.5 + 0.5, k = 0.6 + 0.25 * b + 0.3 * a; o[0] = 0.62 * k; o[1] = 0.53 * k; o[2] = 0.4 * k; o[3] = b * 0.5 + rip * 1.6 + a; o[4] = 0.95;
  }))),
  granite: memo(() => phys({...surf(1024, 0.6, (u, v, o) => {
    const a = fbm(u, v, 18, 5), b = n2(u * 150, v * 150, 150, 8), c = n2(u * 90, v * 90, 90, 12), k = 0.16 + 0.2 * a + (b > 0.82 ? 0.32 : 0) - (c > 0.82 ? 0.1 : 0); o[0] = k; o[1] = k * 1.01; o[2] = k * 1.04; o[3] = b * 0.1; o[4] = 0.16 + 0.1 * b;
  }), clearcoat: 0.7, clearcoatRoughness: 0.08})),
  ceramic: memo(() => phys({...surf(512, 1.2, (u, v, o) => { const a = fbm(u, v, 4, 4), k = 0.8 + 0.12 * a; o[0] = k * 0.9; o[1] = k * 0.97; o[2] = k; o[3] = a * 2; o[4] = 0.12; }), clearcoat: 1, clearcoatRoughness: 0.06})),
  drywall: memo(() => phys({color: '#b9b4a8', roughness: 0.95})),
  rubber: memo(() => phys({color: '#14161a', roughness: 0.75})),
  foam: memo(() => phys(surf(512, 3.5, (u, v, o) => { const a = fbm(u, v, 9, 6), k = 0.7 + 0.5 * a; o[0] = 0.96 * k; o[1] = 0.72 * k; o[2] = 0.7 * k; o[3] = a * 2; o[4] = 1; }))),
  stone: memo(stoneMap(5, 0.5, 0.36, 0.6)),
  quartz: memo(stoneMap(5, 0.6, 0.36, 0.35, {clearcoat: 0.4, clearcoatRoughness: 0.3})),
  coal: memo(stoneMap(6, 0.1, 0.14, 0.28, {clearcoat: 0.6, clearcoatRoughness: 0.2})),
};
export const ripple = memo(() => surf(512, 3, (u, v, o) => { o[0] = o[1] = o[2] = 1; o[3] = fbm(u, v, 6, 5) * 3; o[4] = 1; }).normalMap);

/** Soft round dot for silt and dust. */
export const dot = memo(() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!, g = x.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.5, 'rgba(255,255,255,.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); });

/** Adds a soft glow at the silhouette: makes cells and germs look translucent. */
export const rimmed = (p: MP, rim: string, power = 2.4) => {
  const m = new THREE.MeshPhysicalMaterial(p), c = new THREE.Color(rim);
  m.onBeforeCompile = (s) => { s.uniforms.rimC = {value: c}; s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform vec3 rimC;\nvoid main() {').replace('#include <opaque_fragment>', `outgoingLight += rimC * pow(1. - abs(dot(normalize(vViewPosition), normal)), ${power.toFixed(1)});\n#include <opaque_fragment>`); };
  m.customProgramCacheKey = () => `rim${power}`;
  return m;
};
