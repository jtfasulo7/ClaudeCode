import React from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {Caption} from './Caption';
import {curve, Stage, type Shot, type World} from './engine/Stage';
import {U} from './engine/fluid';
import {Build, copies, put} from './engine/kit';
import {clamp, M, mix, rng, smooth, TAU} from './engine/surfaces';
import {house, kitchen, pump, street, TAP, tower} from './water/deliver';
import {mixer, river, specks} from './water/intake';
import {chlorine, DIVE, filter, KILL, main} from './water/purify';
import {paddles, settling} from './water/settle';
import {S, T, words, type Station} from './water/times';

/** Dusk sky with drifting cloud, so the tower has something to stand against. */
const sky = new THREE.Mesh(new THREE.SphereGeometry(150, 48, 32), new THREE.ShaderMaterial({side: THREE.BackSide, depthWrite: false, uniforms: {t: U.t}, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform float t;varying vec3 p;
  float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5);}float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  void main(){float y=p.y;vec3 c=mix(vec3(.30,.20,.13),vec3(.10,.15,.21),smoothstep(-.02,.16,y));c=mix(c,vec3(.018,.035,.07),smoothstep(.1,.6,y));vec2 q=vec2(atan(p.x,-p.z)*5.,y*16.)+vec2(t*.05,0.);float f=n(q)*.5+n(q*2.1)*.26+n(q*4.3)*.14+n(q*8.9)*.1;c+=vec3(.16,.12,.10)*smoothstep(.5,.8,f)*smoothstep(-.02,.1,y)*smoothstep(.7,.2,y);gl_FragColor=vec4(c,1.);}`}));

/** Ground the whole route is dug into, plus a treeline behind it. */
const land = (): Station => {
  const group = new THREE.Group(), b = new Build(4), so = M.soil(), gr = M.grass(), r = rng(3);
  const earth = (x0: number, x1: number, top: number) => { b.box(so, x1 - x0, top + 14, 9, [(x0 + x1) / 2, (top - 14) / 2, -4.6], [0, 0, 0], 0.01); if (top === 0) b.box(gr, x1 - x0, 0.14, 9.2, [(x0 + x1) / 2, -0.03, -4.6], [0, 0, 0], 0.04); };
  earth(-18, 4.4, -6.1); earth(4.4, 11.2, -6.2); earth(11.2, S.mix - 0.5, 0); earth(S.mix - 0.5, S.mix + 5.5, -5.9); earth(S.mix + 5.5, S.floc - 0.5, 0); earth(S.floc - 0.5, S.floc + 15.5, -6); earth(S.floc + 15.5, S.sed - 0.5, 0); earth(S.sed - 0.5, S.sed + 23.5, -6); earth(S.sed + 23.5, S.filter - 0.5, 0); earth(S.filter - 0.5, S.filter + 8.9, -7.4); earth(S.filter + 8.9, S.chlor - 0.5, 0); earth(S.chlor - 0.5, S.chlor + 10.5, -6); earth(S.chlor + 10.5, S.street - 0.5, 0); earth(S.street - 0.5, S.street + 10.5, -0.37); earth(S.street + 10.5, S.house - 1, 0); earth(S.house - 1, S.kitchen + 14, -0.7);
  b.box(gr, 220, 0.2, 50, [80, -0.08, -34], [0, 0, 0], 0.01); group.add(b.done());
  const tree = new Build(2), leaf = new THREE.MeshPhysicalMaterial({color: '#2f4a33', roughness: 0.9}), q = rng(5); for (let k = 0; k < 620; k++) { const h = Math.pow(q(), 0.8), a = q() * TAU, R = (1 - h) * 1.5 + 0.08; tree.add(leaf, new THREE.ConeGeometry(0.13, 0.75 * (1 - h * 0.5), 5).rotateX(Math.PI / 2 + 0.35).translate(0, 0, 0.2), [Math.sin(a) * R * 0.75, 0.7 + h * 4.6, Math.cos(a) * R * 0.75], [0, a, 0]); } tree.cyl(M.wood(), 0.14, 5, [0, 2.5, 0], 'y', 10, 0.03);
  tree.done().children.forEach((c) => { const m = c as THREE.Mesh, t = copies(m.geometry, m.material as THREE.Material, 70, false), rr = rng(19); for (let i = 0; i < 70; i++) put(t, i, -22 + i * 2.9 + rr() * 2, 0, -15 - rr() * 16, 1.1 + rr() * 1.3, 0, rr() * 6); group.add(t); });
  sky.renderOrder = -1; group.add(sky);
  return {group, from: T.river - 0.1, to: T.walls + 0.6};
};

type Key = [t: number, x: number, y: number, z: number, dist: number, az: number, el: number];
/** Camera path, in separate takes. Within a take it never cuts; distance is eased on a log scale so a dive feels even. */
const K = S.kitchen, GLASS = [TAP[0], 3.95, TAP[2]] as const;
const takes: Key[][] = [
  [[-0.2, GLASS[0], 4.15, GLASS[2], 5.6, 16, 9], [1.0, GLASS[0], 3.95, GLASS[2], 4.6, 12, 8], [T.river - 0.02, GLASS[0], 3.7, GLASS[2], 0.75, 6, 2]],
  [[T.river - 0.02, -5, -2.4, -3, 2.2, -14, 2], [T.mud + 0.1, -4.4, -2.6, -2.3, 8.5, -20, 5], [T.germs - 0.1, -4, -2.7, -2, 0.42, 4, 4], [T.so - 0.05, -4, -2.7, -2, 0.36, 12, 2], [T.drink - 0.35, 0.5, -1.2, -3, 17, -24, 13], [T.first + 0.2, 1, -1.5, -3, 14.5, -34, 12], [T.bars + 0.1, 2, -2.7, -4, 6.6, -62, 8], [T.here, 2.2, -2.9, -4, 5.2, -57, 4], [T.slips + 0.2, 3.2, -3, -3.4, 2.6, -44, 2], [T.through + 0.28, 6.15, -3, -3, 1.0, -22, 3], [T.specks - 0.05, 6.2, -3, -3, 0.5, -8, 2], [T.days + 0.3, 6.2, -3, -3, 0.4, 14, -3]],
  [[T.adds - 0.65, S.mix + 1.9, -0.4, -1.8, 8, -16, 14], [T.adds + 0.35, S.mix + 2.2, -1.9, -1.7, 5.6, -8, 8], [T.chemical + 0.1, S.mix + 2.5, -2.7, -1.6, 0.5, 4, 2], [T.sticky + 0.1, S.mix + 2.5, -2.7, -1.6, 0.36, 14, -2], [T.slow - 0.3, S.mix + 2.5, -2.7, -1.6, 0.33, 18, -2]],
  [[T.slow - 0.3, S.floc + 4.4, -2.2, -3, 15.5, -26, 14], [T.slow + 0.9, S.floc + 6.2, -2.6, -2.8, 12, -18, 8], [T.clump, S.floc + 8.6, -2.8, -1.6, 4.6, -10, 3], [T.snow + 0.2, S.floc + 9.1, -2.9, -1, 3.5, 2, 0], [T.now - 0.1, S.floc + 11.5, -2.6, -1.6, 5.5, 6, 2], [T.now + 0.55, S.sed + 5.2, -2.9, -2, 9.5, -8, 3], [T.sink + 0.4, S.sed + 7.2, -3.4, -2, 8.6, -12, 1], [T.bottom + 0.1, S.sed + 9, -4.3, -1.8, 5.4, -10, 8], [T.spills - 0.1, S.sed + 14.6, -1.1, -1.8, 6.6, -24, 30], [T.top + 0.1, S.sed + 16.2, -1.1, -1.9, 3.9, -30, 33], [T.but2, S.sed + 17.8, -0.9, -1.9, 4.6, -22, 27], [T.next + 0.1, S.filter + 4.2, -2.1, -1.5, 13.5, -14, 9], [T.coal, S.filter + 4.2, -2.9, -0.6, 4.6, -9, 4], [T.sand + 0.1, S.filter + 4.2, -3.9, -0.5, 3.6, -5, 2], [T.gravel + 0.25, S.filter + 4.2, -4.8, -0.5, 3.8, -3, 2], [T.every + 0.45, S.filter + DIVE[0], DIVE[1] + 0.04, DIVE[2], 0.82, 2, 2], [T.some, S.filter + DIVE[0], DIVE[1] + 0.02, DIVE[2], 0.6, 7, 0], [T.slip + 0.5, S.filter + DIVE[0], DIVE[1] - 0.06, DIVE[2], 0.64, 10, -2]],
  [[T.dose - 0.35, S.chlor + 4.4, -0.2, -2.8, 12, -20, 12], [T.dose + 0.45, S.chlor + 4.9, -1.7, -2.4, 6.2, -8, 6], [T.chlorine + 0.3, ...KILL, 0.62, 2, 3], [T.finishes + 0.1, ...KILL, 0.36, 6, 2], [T.law - 0.2, ...KILL, 0.3, 14, -2], [T.percent - 0.3, ...KILL, 1.5, 10, 2], [T.viruses, ...KILL, 1.32, 2, 0], [T.killed + 0.2, KILL[0], KILL[1], KILL[2] + 0.2, 0.62, -6, 0], [T.stays - 0.05, KILL[0], KILL[1], KILL[2] + 0.24, 0.2, -10, 0]],
  [[T.stays - 0.05, S.main + 4, -3, -3, 2.6, -84, 1], [T.guarding + 0.2, S.main + 11, -3.04, -3, 2.6, -93, -2], [T.giant - 0.2, S.main + 22, -3, -3, 2.6, -88, 1]],
  [[T.giant - 0.2, S.pump + 0.2, 2, -0.9, 13.5, -38, 14], [T.pumps + 0.1, S.pump + 0.3, 2.1, -0.7, 7.2, -20, 7], [T.up, S.pump + 2.2, 3.6, -0.6, 9.5, -14, 5], [T.up + 0.4, S.tower - 5, 10, 0, 28, -14, 3], [T.tower + 0.15, S.tower, 16, 0, 62, -14, -4], [T.now2 - 0.1, S.tower, 20.5, 0, 44, -9, -1], [T.gravity + 0.2, S.tower, 24.5, 0, 25, -4, 6], [T.weight + 0.1, S.tower, 22, 0, 24, 3, 4], [T.weight + 0.8, S.tower + 0.4, 10, 0, 19, 2, 2], [T.pushes + 0.2, S.tower + 2.5, -0.3, 0, 15, -8, 7], [T.street - 0.1, S.street + 6.5, -0.5, -0.5, 17, -12, 11], [T.street + 0.45, S.street + 14.5, -0.6, -0.5, 14, -12, 8], [T.walls - 0.45, S.house + 1, 0.2, -0.5, 10.5, -10, 4], [T.walls + 0.15, S.house + 3, 4.1, -0.4, 8.2, -6, 2], [T.out - 0.05, K - 0.2, 5, -0.6, 7.5, 2, 2], [T.tap - 0.05, GLASS[0], 4.5, GLASS[2], 6.2, 10, 6], [T.ready, GLASS[0], 4.05, GLASS[2], 4.9, 15, 8], [T.end + 1.3, GLASS[0], 4.1, GLASS[2], 5.3, 17, 9]],
];

const paths = takes.map((k) => ({from: k[0][0], to: k[k.length - 1][0], c: [1, 2, 3, 4, 5, 6].map((i) => curve(k.map((q) => [q[0], i === 4 ? Math.log(q[4]) : q[i]] as [number, number])))}));
const band = (t: number, a: number, b: number, f = 0.3) => smooth(a - f, a, t) * smooth(b + f, b, t);
const tone = (cols: [string, number][]) => { const c = new THREE.Color('#0a0e15'); for (const [s, k] of cols) c.lerp(new THREE.Color(s), clamp(k)); return c; };

const build = (): World => {
  const scene = new THREE.Scene(), all = [land(), kitchen(), river(), specks(), mixer(), paddles(), settling(), filter(), chlorine(), main(), pump(), tower(), street(), house()]; all.forEach((s) => scene.add(s.group));
  const update = (t: number): Shot => {
    const cutIn = t > T.river - 0.02 && t < T.walls + 0.1; // the kitchen only exists at the two ends
    for (const s of all) { s.group.visible = t >= s.from && t <= s.to && !(s === all[1] && cutIn); if (s.group.visible) s.update?.(t); }
    const p = [...paths].reverse().find((q) => t >= q.from) ?? paths[0], [x, y, z, d, az, el] = p.c.map((f) => f(t)), D = Math.exp(d), hand = D * 0.006; sky.position.set(x, 0, 0); sky.visible = D > 2.8;
    const under = band(t, T.river, T.germs + 0.6, 0.15) + band(t, T.bars, T.days + 0.8, 0.5), tank = band(t, T.chemical, T.slow - 0.4, 0.3), small = band(t, T.chlorine + 0.35, T.stays - 0.1, 0.25), pipe = band(t, T.stays, T.giant - 0.2, 0.03), grain = band(t, T.every + 0.4, T.slip + 0.4, 0.3);
    return {
      at: [x + hand * Math.sin(t * 0.9), y + hand * Math.sin(t * 1.15 + 1), z], dist: D, az: az + 0.5 * Math.sin(t * 0.7), el: el + 0.4 * Math.sin(t * 0.83 + 2), fov: pipe > 0.5 ? 62 : 30,
      speed: 300 + 2200 * band(t, T.giant - 0.1, T.up + 0.2, 0.1) + 1700 * band(t, T.chemical, T.sticky + 0.5, 0.2) + 500 * band(t, T.every, T.killed, 0.3) + 1200 * pipe + 1200 * band(t, T.adds - 0.6, T.chemical, 0.2),
      fog: tone([['#2c2a1c', under], ['#33270f', tank], ['#0c2b36', small], ['#061c26', pipe], ['#0d2630', grain]]), haze: 0.12 + under * 0.3 + tank * 0.55 + small * 0.32 + pipe * 0.02 + grain * 0.1,
      key: (1 - pipe) * (t < T.river || t > T.walls + 0.6 ? 1.35 : 1), lamp: pipe * 1.5 + under * 0.8 + small * 0.4, env: (1 - pipe * 0.75) * (t < T.river || t > T.walls + 0.4 ? 1.75 : 1),
    };
  };
  return {scene, update};
};

/** The footage and the captions render separately, so moving a caption doesn't mean redrawing the film. */
export const Water: React.FC<{blur: number; layer: 'all' | 'film' | 'text'}> = ({blur, layer}) => {
  const frame = useCurrentFrame(), {fps, width, height} = useVideoConfig(), t = frame / fps;
  const dive = smooth(T.river - 0.35, T.river - 0.04, t) * (1 - smooth(T.river, T.river + 0.35, t)); // the glass turns to river: hide the cut inside the brown water
  return (
    <AbsoluteFill>
      {layer !== 'text' && <AbsoluteFill style={{background: '#0a0e15'}}>
        <Stage t={t} fps={fps} width={width} height={height} build={build} blur={blur} />
        <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 55%, #6b5230, #3a2c17)', opacity: dive}} />
      </AbsoluteFill>}
      {layer !== 'film' && <AbsoluteFill style={{background: 'linear-gradient(rgba(6,9,14,.62) 6%, rgba(6,9,14,.4) 22%, transparent 33%, transparent 76%, rgba(6,9,14,.5))'}}>
        <Caption words={words} t={t} accent="#2f9bff" top={345} />
      </AbsoluteFill>}
      <Audio src={staticFile('water/vo.mp3')} />
      <Audio src={staticFile('water/sfx.wav')} volume={0.85} />
    </AbsoluteFill>
  );
};
