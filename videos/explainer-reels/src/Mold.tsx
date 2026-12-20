import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import React, {useLayoutEffect, useMemo} from 'react';
import {AbsoluteFill, Audio, random, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import data from '../public/mold/words.json';
import {Caption, fontFamily} from './Caption';
import {BLOCK, CAP, capProfile, capSection, cavityHalf, coreHalf, revolve, sprue, water} from './solids';
import {at, ease, go, track, type Word} from './timing';

export const words: Word[] = data;
const T = {
  cap: at(words, 'cap'), pennies: at(words, 'pennies'), steel: at(words, 'steel'), mold: at(words, 'mold'),
  twenty: at(words, 'twenty'), dollars: at(words, 'dollars'), why: at(words, 'so'), look: at(words, 'look'), inside: at(words, 'inside'),
  melted: at(words, 'melted'), forced: at(words, 'forced'), gap: at(words, 'gap'), shape: at(words, 'shape'),
  cold: at(words, 'cold'), freezes: at(words, 'freezes'), solid: at(words, 'solid'),
  opens: at(words, 'opens'), drops: at(words, 'drops'), then: at(words, 'then'), again: at(words, 'again'),
  hundred: at(words, 'hundred'), times: at(words, 'times'),
};
const HOT = '#ff7a1a';
const CAP_COLOR = '#0b4dff';
const {W, H, D} = BLOCK;
const FLOOR = -H - 0.25;

/** Fine machining marks, drawn once. `hatch` adds the diagonal lines engineers use for a cut face. */
const steelTexture = (hatch: boolean) => {
  const c = document.createElement('canvas');
  c.width = c.height = 1024;
  const x = c.getContext('2d')!;
  x.fillStyle = '#b4b4b4';
  x.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 2600; i++) {
    const v = 120 + random(`v${i}`) * 120;
    x.fillStyle = `rgba(${v},${v},${v},.22)`;
    x.fillRect(0, random(`y${i}`) * 1024, 1024, 1 + random(`h${i}`) * 1.5);
  }
  if (hatch) {
    x.strokeStyle = 'rgba(40,44,52,.5)';
    x.lineWidth = 3;
    for (let i = -1024; i < 1024; i += 32) {
      x.beginPath(); x.moveTo(i, 1024); x.lineTo(i + 1024, 0); x.stroke();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  t.repeat.set(hatch ? 0.5 : 1, hatch ? 0.5 : 1);
  return t;
};

const Studio: React.FC = () => {
  const {gl, scene} = useThree();
  useLayoutEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.03).texture;
    scene.environmentIntensity = 0.5;
  }, [gl, scene]);
  return null;
};

const Camera: React.FC<{pos: number[]; look: number[]; fov: number}> = ({pos, look, fov}) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  // Set during render: an effect would leave the camera one frame behind.
  camera.position.set(pos[0], pos[1], pos[2]);
  camera.fov = fov;
  camera.near = 0.1;
  camera.lookAt(look[0], look[1], look[2]);
  camera.updateProjectionMatrix();
  return null;
};

const ribs = (() => {
  const m: THREE.Matrix4[] = [];
  for (let i = 0; i < 72; i++) m.push(new THREE.Matrix4().makeRotationX((i / 72) * Math.PI * 2).multiply(new THREE.Matrix4().makeTranslation(-0.06, 0, CAP.R)));
  return m;
})();
const fullCap = revolve(capProfile(1));
const ribGeo = new THREE.CapsuleGeometry(0.025, 0.72, 4, 8).rotateZ(Math.PI / 2);

const Ribs: React.FC<{children: React.ReactNode}> = ({children}) => {
  const ref = React.useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    ribs.forEach((m, i) => ref.current!.setMatrixAt(i, m));
    ref.current!.instanceMatrix.needsUpdate = true;
  }, []);
  return <instancedMesh ref={ref} args={[ribGeo, undefined, ribs.length]} castShadow>{children}</instancedMesh>;
};
const Plastic = () => <meshPhysicalMaterial color={CAP_COLOR} roughness={0.32} clearcoat={0.6} clearcoatRoughness={0.25} side={THREE.DoubleSide} />;
const FullCap = () => <><mesh geometry={fullCap} castShadow receiveShadow><Plastic /></mesh><Ribs><Plastic /></Ribs></>;

const PILE = 900;
const pile = Array.from({length: PILE}, (_, i) => {
  const a = random(`a${i}`) * Math.PI * 2;
  const r = Math.sqrt(random(`r${i}`)) * (4.4 - 2.6 * (i / PILE));
  return {x: Math.cos(a) * r, z: 4.8 + Math.sin(a) * r * 0.75, y: FLOOR + 0.3 + (i / PILE) * 2.5 * (1 - r / 5.2), rot: [random(`p${i}`) * 6, random(`q${i}`) * 6, random(`s${i}`) * 6], delay: (i / PILE) * 1.55 + random(`d${i}`) * 0.12};
});
const pileGeo = revolve(capProfile(1), false, 36);
const Pile: React.FC<{t: number}> = ({t}) => {
  const ref = React.useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    pile.forEach((c, i) => {
      const s = t - (T.hundred - 0.25) - c.delay;
      const fall = Math.max(0, 3.4 - 15 * Math.max(s, 0) ** 2);
      o.position.set(c.x, c.y + fall, c.z);
      o.rotation.set(c.rot[0] + fall * 0.7, c.rot[1], c.rot[2] + fall * 0.5);
      o.scale.setScalar(s > 0 ? 0.42 * Math.min(1, s * 12) : 0.0001);
      o.updateMatrix();
      ref.current!.setMatrixAt(i, o.matrix);
    });
    ref.current!.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[pileGeo, undefined, PILE]} castShadow receiveShadow frustumCulled={false}><Plastic /></instancedMesh>;
};

/** Where the machine is in its cycle. The first pass follows the voice, then it repeats faster. */
const machine = (t: number) => {
  if (t < T.then - 0.15) {
    return {
      shot: go(t, T.melted + 0.05, T.forced - T.melted, ease.in),
      fill: go(t, T.forced, T.shape + 0.25 - T.forced, ease.inOut),
      cool: go(t, T.cold + 0.2, T.solid - T.cold - 0.2, ease.inOut),
      open: go(t, T.opens - 0.35, 0.85, ease.back),
      push: go(t, T.drops - 0.28, 0.28, ease.in),
      fall: Math.max(0, t - T.drops),
    };
  }
  const start = T.then - 0.15, period = 1.05;
  const n = Math.floor((t - start) / period), c = ((t - start) % period) / period;
  const open = c < 0.22 ? 1 - go(c, 0, 0.22) : go(c, 0.62, 0.2);
  return {n, open, shot: go(c, 0.15, 0.1), fill: go(c, 0.22, 0.2), cool: go(c, 0.42, 0.18), push: go(c, 0.8, 0.08), fall: Math.max(0, (c - 0.88) * period * 1.6)};
};

const Scene: React.FC<{t: number}> = ({t}) => {
  const tex = useMemo(() => ({plain: steelTexture(false), cut: steelTexture(true)}), []);
  const m = machine(t);
  const lid = go(t, T.look + 0.02, 0.85, ease.back);
  const shift = -2.7 * m.open;
  const hot = 1 - m.cool;
  const inMold = t > T.melted - 0.1;
  const filled = m.fill > 0.995;
  // A new Color every frame: react-three-fiber ignores a mutated object it has already seen.
  const plastic = new THREE.Color(CAP_COLOR).lerp(new THREE.Color('#3d0c00'), hot);
  // Dim the room while the plastic glows, so the eye goes to it.
  const keyLight = 1300 - 950 * go(t, T.look, 1) * (1 - go(t, T.freezes, T.solid - T.freezes + 0.4));

  const steel = <meshStandardMaterial map={tex.plain} roughnessMap={tex.plain} color="#c3cad6" metalness={0.85} roughness={0.55} side={THREE.DoubleSide} />;
  const cut = <meshStandardMaterial map={tex.cut} color="#6f7888" metalness={0.6} roughness={0.55} side={THREE.DoubleSide} />;
  const bore = <meshStandardMaterial color="#d5dae2" metalness={1} roughness={0.2} side={THREE.DoubleSide} />;
  const melt = <meshStandardMaterial color={plastic} emissive="#ff4a08" emissiveIntensity={hot * 1.5} roughness={0.35} side={THREE.DoubleSide} />;
  const half = useMemo(() => ({back: revolve(capProfile(m.fill), true), cut: capSection(m.fill), sprue: sprue(m.shot)}), [m.fill, m.shot]);

  // The hero cap: tumbles in, lands on "cap", then rolls off when we ask "why bother?"
  const land = Math.min(1, (t + 0.5) / (T.cap + 0.5));
  const bounce = t > T.cap ? Math.abs(Math.sin((t - T.cap) * 9)) * Math.exp(-(t - T.cap) * 5) * 0.5 : 0;
  const roll = go(t, T.why - 0.1, 1.3, ease.back);
  const heroZ = 4.4;
  const floorY = FLOOR + CAP.top;

  // Cap on the core while the mold opens, then pushed off and dropped.
  const onCore = {x: shift + m.push * 1.35, y: -8.5 * m.fall * m.fall, spin: -m.fall * 3.2};

  const bolts = [[-1.75, 1.85], [1.75, 1.85], [-1.75, -1.85], [1.75, -1.85]];
  const flow = t * 2.4;
  const wet = go(t, T.cold, 0.35);

  return (
    <>
      <Studio />
      <color attach="background" args={['#08090c']} />
      <fog attach="fog" args={['#08090c', 15, 34]} />
      <spotLight position={[-6, 9, 10]} intensity={keyLight} angle={0.42} penumbra={0.9} color="#fff1de" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.03} />
      <spotLight position={[8, 6, -7]} intensity={420} angle={0.5} penumbra={1} color="#7fb0ff" />
      <pointLight position={[0.5, 0, 1.2]} intensity={inMold ? 34 * hot * m.fill : 0} color={HOT} distance={7} />

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, FLOOR, 0]} receiveShadow>
        <planeGeometry args={[80, 80]} />
        <meshStandardMaterial color="#101216" roughness={0.6} metalness={0.35} />
      </mesh>

      {/* Nozzle half: holds the cavity */}
      <group>
        <mesh geometry={cavityHalf.section} receiveShadow>{cut}</mesh>
        <mesh geometry={cavityHalf.shell} castShadow receiveShadow>{steel}</mesh>
        <mesh geometry={cavityHalf.bore}>{bore}</mesh>
        <mesh position={[W + 0.12, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.75, 0.75, 0.24, 64, 1, false, 0, Math.PI * 2 * Math.max(0.5, 1 - lid)]} />{bore}</mesh>
        {[-1.95, 1.95].map((y) => <mesh key={y} position={[-0.2, y, -D * 0.55]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.17, 0.17, 5.2, 32]} />{bore}</mesh>)}
      </group>

      {/* Moving half: holds the core */}
      <group position={[shift, 0, 0]}>
        <mesh geometry={coreHalf.section} receiveShadow>{cut}</mesh>
        <mesh geometry={coreHalf.shell} castShadow receiveShadow>{steel}</mesh>
        <mesh geometry={coreHalf.bore} castShadow>{bore}</mesh>
      </group>

      {/* Water: streaks that run along each channel */}
      {wet > 0 && [water.channelY, -water.channelY, 0].map((y) => {
        const core = y === 0;
        const x0 = core ? -W : water.channelEnd, x1 = core ? water.coreEnd - 0.06 : W, r = core ? water.coreR : water.channelR;
        return (
          <group key={y} position={[core ? shift : 0, y, -0.01]}>
            <mesh position={[(x0 + x1) / 2, 0, 0]} scale={[wet, 1, 1]}><planeGeometry args={[x1 - x0, r * 1.9]} /><meshBasicMaterial color="#0d6fd0" transparent opacity={0.9 * wet} /></mesh>
            {Array.from({length: 9}, (_, i) => {
              const u = (((i / 9 + flow * (core ? 0.3 : -0.3) + random(`w${i}`) * 0.08) % 1) + 1) % 1;
              return <mesh key={i} position={[x0 + 0.15 + u * (x1 - x0 - 0.3), (random(`wy${i}${y}`) - 0.5) * r * 1.2, 0.012]}><planeGeometry args={[0.2 + random(`wl${i}`) * 0.15, 0.028]} /><meshBasicMaterial color="#c9ecff" transparent opacity={Math.sin(u * Math.PI) * wet} /></mesh>;
            })}
          </group>
        );
      })}

      {/* The plastic */}
      {inMold && (
        <>
          {m.open < 0.02 && <mesh geometry={half.sprue}>{melt}</mesh>}
          {m.fill > 0.01 && (
            <group position={[onCore.x, onCore.y, 0]} rotation={[0, 0, onCore.spin]}>
              {filled && m.open > 0.25 ? <FullCap /> : <><mesh geometry={half.back}>{melt}</mesh><mesh geometry={half.cut} position={[0, 0, 0.004]}>{melt}</mesh></>}
            </group>
          )}
        </>
      )}

      {/* Front of the block, lifted away on "look inside" */}
      {lid < 1 && (
        <group position={[0, lid * 9.5, lid * 1.4]} rotation={[lid * 0.35, 0, 0]}>
          {[[-W, CAP.rim - 0.012], [CAP.rim + 0.012, W]].map(([a, b]) => <mesh key={a} position={[(a + b) / 2, 0, D / 2 + 0.01]} castShadow receiveShadow><boxGeometry args={[b - a, 2 * H, D]} />{steel}</mesh>)}
          {bolts.map(([x, y]) => (
            <group key={`${x}${y}`} position={[x, y, D + 0.02]} rotation={[Math.PI / 2, 0, 0]}>
              <mesh castShadow><cylinderGeometry args={[0.2, 0.2, 0.16, 40]} /><meshStandardMaterial color="#3a3f48" metalness={1} roughness={0.35} /></mesh>
              <mesh position={[0, 0.081, 0]}><cylinderGeometry args={[0.1, 0.1, 0.01, 6]} /><meshBasicMaterial color="#050608" /></mesh>
            </group>
          ))}
        </group>
      )}

      {/* Hero cap */}
      {roll < 1 && (
        <group position={[-0.1 + roll * 7, floorY + bounce + (1 - land * land) * 2.1, heroZ]} rotation={[0, t * 0.55, 0]}>
          <group rotation={[(1 - land) * -1.5, 0, Math.PI / 2 + (1 - land) * 2.2 - roll * 5]}><FullCap /></group>
        </group>
      )}
      {t > T.hundred - 0.3 && <Pile t={t} />}
    </>
  );
};

const Tag: React.FC<{p: number; top: number; children: React.ReactNode; size?: number; color?: string}> = ({p, top, children, size = 150, color = '#fff'}) => (
  <div style={{position: 'absolute', top, left: 0, right: 0, textAlign: 'center', fontFamily, fontWeight: 700, fontSize: size, letterSpacing: '-.03em', color, fontVariantNumeric: 'tabular-nums', opacity: p, transform: `translateY(${(1 - p) * 50}px) scale(${0.92 + 0.08 * p})`, textShadow: '0 8px 50px rgba(0,0,0,.8)'}}>{children}</div>
);

export const Mold: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const t = frame / fps;
  const drift = Math.sin(t * 0.8) * 0.12;

  const k = (a: [number, number][]) => track(t, a);
  const a = T.steel - 0.35, b = T.mold + 0.45, c = T.look - 0.1, d = T.inside + 0.75;
  const z1 = T.forced, z2 = T.gap + 0.3, w1 = T.cold - 0.35, w2 = T.freezes, o1 = T.opens - 0.5, o2 = T.opens + 0.6, e1 = T.hundred - 0.35, e2 = T.times + 0.5;
  const pos = [
    k([[0, 0.9], [a, 0.5], [b, -6.5], [c, -4.4], [d, 1.2], [z1, 0.9], [z2, 0.35], [w1, -0.2], [w2, -0.9], [o1, -0.9], [o2, -2.2], [e1, -1.6], [e2, 0.6]]) + drift,
    k([[0, 0.1], [a, -0.6], [b, 2.9], [c, 2.2], [d, 0.9], [z1, 0.7], [z2, 0.35], [w1, 0.45], [w2, 0.7], [o1, 0.7], [o2, 0.5], [e1, 0.6], [e2, 4.2]]),
    k([[0, 12.4], [a, 13], [b, 23], [c, 19.5], [d, 14.5], [z1, 11.8], [z2, 8.6], [w1, 9.4], [w2, 12.8], [o1, 12.8], [o2, 20], [e1, 20], [e2, 25]]),
  ];
  const look = [
    k([[0, 0], [a, 0], [b, 0], [d, 0], [z1, 0.5], [z2, 0], [w2, 0], [o1, 0], [o2, -1], [e1, -1], [e2, 0]]),
    k([[0, -1.0], [a, -1.45], [b, -0.75], [c, -0.3], [d, 0.1], [z2, 0.1], [o2, -0.3], [e1, -0.3], [e2, -0.5]]),
    k([[0, 4.4], [a, 4.2], [b, 0], [e1, 0], [e2, 2.4]]),
  ];

  const price = Math.round(20000 * go(t, T.twenty - 0.1, T.dollars - T.twenty + 0.25, ease.out) / 50) * 50;
  const count = Math.round(100000 * go(t, T.hundred, T.times - T.hundred + 0.45, ease.inOut));
  const tag = (from: number, to: number) => go(t, from, 0.3, ease.out) * (1 - go(t, to, 0.25));

  return (
    <AbsoluteFill style={{background: '#08090c'}}>
      <ThreeCanvas width={width} height={height} shadows gl={{antialias: true, toneMapping: THREE.ACESFilmicToneMapping}}>
        <Camera pos={pos} look={look} fov={27} />
        <Scene t={t} />
      </ThreeCanvas>
      <AbsoluteFill style={{background: 'linear-gradient(#08090c 4%, rgba(8,9,12,.55) 19%, transparent 30%, transparent 78%, rgba(8,9,12,.8))'}} />
      <Tag p={tag(T.pennies - 0.05, T.steel - 0.1)} top={1500}>2¢</Tag>
      <Tag p={tag(T.twenty - 0.1, T.look - 0.2)} top={1610}>${price.toLocaleString('en-US')}</Tag>
      <Tag p={tag(T.hundred, 999)} top={1490} size={180}>{count.toLocaleString('en-US')}</Tag>
      <Tag p={tag(T.forced, T.cold - 0.2)} top={1530} size={64} color="#ffb27a">molten plastic</Tag>
      <Tag p={tag(T.cold + 0.1, T.opens - 0.4)} top={1530} size={64} color="#9ad4ff">cooling water</Tag>
      <Caption words={words} t={t} accent={HOT} />
      <div style={{position: 'absolute', left: 60, bottom: 120, fontFamily, fontWeight: 500, fontSize: 24, color: 'rgba(255,255,255,.4)'}}>Simplified illustration</div>
      <Audio src={staticFile('mold/vo.mp3')} />
      <Audio src={staticFile('mold/sfx.wav')} volume={0.8} />
    </AbsoluteFill>
  );
};
