import React from 'react';
import {loadFont} from '@remotion/google-fonts/Archivo';
import {AbsoluteFill, continueRender, delayRender, Img, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {Stage, type World} from './engine/Stage';
import {fbm} from './engine/surfaces';
import {box, cyl, mannequin, mesh, pl, plaster, rotary} from './props';

/** Cover concepts for @bedtimestim. `CoverPlate` renders the 3D parts to public/brand/plate-<frame>.png, `Cover` lays the titles on top.
 * Instagram's grid only shows y 240-1680 of a cover, and reels lose 110 px a side: all text stays inside that. */
const {fontFamily, waitUntilDone} = loadFont('normal', {weights: ['700', '900'], subsets: ['latin']});
const PICS = ['phone', 'rex', 'meteor'] as const, WALL = ['calls', 'rex', 'meteor'] as const;

// ---------- 3D plates: 0 profile head, 1 its mask, 2 mannequin and telephone on a one-colour set, 3-5 in bed watching the film ----------
const plate = (n: number, tex: THREE.Texture[]) => (): World => {
  const scene = new THREE.Scene(), m = mannequin('#5b8fd0');
  if (n < 2) {
    m.g.rotation.y = 0.62; scene.add(m.g);
    if (n === 1) m.g.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).material = new THREE.MeshBasicMaterial({color: o === m.head ? '#ffffff' : '#ff0000'}); });
    return {scene, look: n === 0, update: () => ({at: [0.03, 0.34, 0], dist: 24, az: 0, el: 2, fov: 11.4, fog: n ? '#000000' : '#0b1220', haze: 0, env: 0.9, key: 0.9})};
  }
  if (n === 2) {
    const Y = '#f5b21a', p = rotary(Y), g = new THREE.Group(); scene.add(g);
    mesh(g, new THREE.PlaneGeometry(60, 40), plaster([0.93, 0.6, 0.06]), [0, 4, -6]); mesh(g, box(40, 0.5, 9, 0.1), pl('#f0a812', 0.5), [0, -0.25, 0.4]);
    p.g.scale.setScalar(1.55); p.g.position.set(0, 0, 1.7); g.add(p.g); m.g.position.set(0, 5.35, -1.6); m.head.rotation.set(0.24, 0, 0.1); g.add(m.g);
    return {scene, day: {sun: [-0.6, 0.62, 0.66], centre: [0, 2, 0], span: 26, probe: [0, 4, 5], sky: '#ffe9bd', softness: 0.004, steps: 14}, update: () => ({at: [0, 4.55, 0], dist: 24, az: 0, el: 5, fov: 24.5})};
  }
  // bed: seen from behind the viewer, the film on the wall is the light
  const film = tex[n - 3], tint = ['#ffc98a', '#a9c7b8', '#ff9a4a'][n - 3], wall = new THREE.MeshBasicMaterial({map: film, toneMapped: false, color: new THREE.Color().setScalar([1, 2.4, 1.7][n - 3])});
  mesh(scene, new THREE.PlaneGeometry(10.9, 9.2), wall, [0, 1.15, -15.9]).castShadow = false;
  film.repeat.set(1, 0.4748); film.offset.set(0, [0.3, 0.5, 0.42][n - 3]); film.needsUpdate = true; mesh(scene, new THREE.PlaneGeometry(40, 40), pl(['#3d2a86', '#0f6b4c', '#a8371a'][n - 3], 0.95, {emissive: ['#3d2a86', '#0f6b4c', '#a8371a'][n - 3], emissiveIntensity: 0.55}), [0, 4, -16]);
  const cloth = pl('#6f86b8', 0.95), quilt = new THREE.PlaneGeometry(11, 15, 180, 220), p = quilt.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), leg = (c: number) => Math.exp(-((x - c) ** 2) / 0.55) * (y > 4.9 ? Math.max(0, 1 - (y - 4.9) / 0.9) : 1), foot = Math.exp(-((Math.abs(x) - 0.95) ** 2) / 0.4 - ((y - 4.7) ** 2) / 0.35); p.setZ(i, 0.75 * Math.max(leg(-0.95), leg(0.95)) + 0.8 * foot + 0.55 * fbm(x / 11 + 0.5, y / 15 + 0.5, 5, 5) - Math.max(0, Math.abs(x) - 4.2) ** 2 * 0.9); }
  quilt.computeVertexNormals(); mesh(scene, quilt, cloth, [0, -5.6, -6], [-Math.PI / 2, 0, 0]); mesh(scene, box(11.4, 1.1, 0.4, 0.2), pl('#5a3d2b', 0.5), [0, -5.6, -13.8]); for (const x of [-5.5, 5.5]) mesh(scene, cyl(0.24, 2.2, 30), pl('#5a3d2b', 0.5), [x, -5.2, -13.8]);
  m.g.rotation.y = Math.PI; m.head.rotation.x = -0.1; scene.add(m.g);
  const l = new THREE.PointLight(tint, 520, 0, 2); l.position.set(0, 3, -7); scene.add(l); for (const s of [-1, 1]) { const r = new THREE.PointLight('#4f8dff', 130, 0, 2); r.position.set(s * 6, 2, -3); scene.add(r); }
  return {scene, look: true, update: () => ({at: [0, 2.6, -4], dist: 19, az: 0, el: 6, fov: 38, fog: '#070b14', haze: 0, env: 0.12, key: 0.05})};
};
export const CoverPlate: React.FC = () => {
  const n = useCurrentFrame(), {fps, width, height} = useVideoConfig(), [tex, set] = React.useState<THREE.Texture[]>(), [h] = React.useState(() => delayRender('film stills'));
  React.useEffect(() => { Promise.all(WALL.map((p) => new THREE.TextureLoader().loadAsync(staticFile(`brand/${p}.jpg`)))).then((t) => { t.forEach((q) => { q.colorSpace = THREE.SRGBColorSpace; }); set(t); continueRender(h); }); }, [h]);
  const b = React.useMemo(() => tex && plate(n, tex), [n, tex]);
  return <AbsoluteFill style={{background: '#000'}}>{b ? <Stage key={n} t={0} fps={fps} width={width} height={height} build={b} blur={1} /> : null}</AbsoluteFill>;
};

// ---------- the covers ----------
const FILMS = [{t: ['WHO HAD', 'YOUR NUMBER?'], part: 0}, {t: ['TIME TRAVEL', 'GONE WRONG'], part: 3}, {t: ['SOMETHING', 'CAME DOWN'], part: 1}];
const fit = (s: string, w: number, max: number) => { const x = document.createElement('canvas').getContext('2d')!; x.font = `900 100px ${fontFamily}`; return Math.min(max, (w / (x.measureText(s).width * 0.985)) * 100); };
const Title: React.FC<{lines: string[]; w?: number; max?: number; color?: string; style?: React.CSSProperties; align?: 'left' | 'center'}> = ({lines, w = 850, max = 230, color = '#fff', style, align = 'left'}) => (
  <div style={{fontFamily, fontWeight: 900, letterSpacing: '-0.035em', lineHeight: 0.92, color, textAlign: align, ...style}}>{lines.map((s) => <div key={s} style={{fontSize: fit(s, w, max), wordSpacing: '0.07em', whiteSpace: 'nowrap'}}>{s}</div>)}</div>);
const pic = (s: string): string => staticFile(`brand/${s}`), at = (top: number, left = 115): React.CSSProperties => ({position: 'absolute', top, left, width: 850});
const Fill: React.FC<{src: string; style?: React.CSSProperties}> = ({src, style}) => <Img src={src} style={{position: 'absolute', width: '100%', height: '100%', objectFit: 'cover', ...style}} />;

/** 1: one flood of colour per series, black figure, white type. */
const Flood = (i: number) => { const f = i === 1 ? {...FILMS[1], part: 4} : FILMS[i], c = ['#f5b21a', '#19b36b', '#ff5a2b'][i];
  return <AbsoluteFill style={{background: c}}>{i ? <Fill src={pic(i === 1 ? 'roar.jpg' : 'meteor.jpg')} style={{filter: `grayscale(1) ${i === 1 ? 'contrast(1.7) brightness(1.75)' : 'contrast(1.5) brightness(2.6)'}`, mixBlendMode: 'multiply', transform: i === 1 ? 'translateY(14%) scale(1.3)' : 'translateY(17%) scale(1.02)', WebkitMaskImage: 'linear-gradient(transparent 14%, #000 26%)'}} /> : <Fill src={pic('plate-2.png')} />}
    <Title lines={f.t} color="#14161a" style={at(275)} />{f.part ? <div style={{...at(1430), fontFamily, fontWeight: 900, fontSize: 190, letterSpacing: '-0.04em', lineHeight: 1, color: '#fff'}}>PART {f.part}</div> : null}</AbsoluteFill>; };
/** 2: the diagram label from inside the reels, blown up, its line touching the thing the film is about. */
const Tag = (i: number) => { const f = FILMS[i], c = ['#6dffa8', '#ff6b6b', '#ffd27a'][i], p = [[345, 985], [690, 560], [385, 690]][i], top = 1170;
  return <AbsoluteFill style={{background: '#000'}}><Fill src={pic(['calls.jpg', 'rex.jpg', 'ball.jpg'][i])} style={{filter: ['none', 'brightness(1.5) contrast(1.15) saturate(1.5)', 'brightness(1.75) saturate(1.15)'][i]}} />
    <svg width={1080} height={1920} style={{position: 'absolute'}}><path d={`M${p[0]} ${p[1]}L${p[0]} ${top}`} stroke={c} strokeWidth={9} /><circle cx={p[0]} cy={p[1]} r={36} fill="none" stroke={c} strokeWidth={9} /><circle cx={p[0]} cy={p[1]} r={15} fill={c} /></svg>
    <div style={{position: 'absolute', top, left: 80, width: 920, boxSizing: 'border-box', background: '#0b0d11', borderRadius: 26, padding: '44px 45px 40px'}}><Title lines={f.t} w={820} max={200} />{f.part ? <div style={{fontFamily, fontWeight: 900, fontSize: 120, lineHeight: 1, letterSpacing: '-0.03em', color: c, marginTop: 14}}>PART {f.part}</div> : null}</div></AbsoluteFill>; };
/** 3: the profile-picture head, with tonight's film playing inside it. */
const Head = (i: number) => { const f = FILMS[i], mask = `url(${pic('mask.png')})`, k = ['scale(1.25) translate(17%, 3%)', 'scale(1) translate(-7%, 29%)', 'scale(1.05) translate(6%, 24%)'][i];
  return <AbsoluteFill style={{background: ['#1d56d8', '#0f9a63', '#e0481c'][i]}}>
    <div style={{position: 'absolute', inset: 0, WebkitMaskImage: mask, maskImage: mask, WebkitMaskSize: '100% 100%', overflow: 'hidden'}}><Fill src={pic(['calls.jpg', 'rex.jpg', 'meteor.jpg'][i])} style={{transform: k, filter: ['none', 'brightness(1.6) contrast(1.15) saturate(1.5)', 'brightness(1.7) saturate(1.2)'][i]}} /></div>
    <Fill src={pic('rim.png')} /><div style={{position: 'absolute', inset: 0, WebkitMaskImage: mask, maskImage: mask, WebkitMaskSize: '100% 100%', mixBlendMode: 'screen', opacity: 0.55}}><Fill src={pic('plate-0.png')} /></div>
    <Title lines={f.t} style={at(262)} align="center" />{f.part ? <div style={{...at(1490), textAlign: 'center', fontFamily, fontWeight: 900, fontSize: 170, letterSpacing: '-0.04em', lineHeight: 1, color: '#fff'}}>PART {f.part}</div> : null}</AbsoluteFill>; };
/** 4: in bed, the film fills the wall. */
const Bed = (i: number) => { const f = FILMS[i];
  return <AbsoluteFill><Fill src={pic(`plate-${3 + i}.png`)} /><Title lines={f.t} align="center" style={at(262)} />{f.part ? <div style={{position: 'absolute', top: 590, left: 80, background: '#ffd84a', borderRadius: 18, padding: '12px 30px', fontFamily, fontWeight: 900, fontSize: 92, letterSpacing: '-0.03em', lineHeight: 1, color: '#14161a'}}>PART {f.part}</div> : null}</AbsoluteFill>; };
/** Frames 0-11: concept (0-3) x film (0-2). */
export const Cover: React.FC = () => { const n = useCurrentFrame(), [ok, set] = React.useState(false), [h] = React.useState(() => delayRender('font')); React.useEffect(() => { waitUntilDone().then(() => { set(true); continueRender(h); }); }, [h]); return ok ? [Flood, Tag, Head, Bed][Math.floor(n / 3)](n % 3) : null; };

// ---------- Movie Night covers in the brand blue (JT, 2026-12-22): needs public/brand/room.png from scripts/cover_room.py. No viewer in the room: JT had the head taken out ----------
export const BLUE = '#123c9e', TAG = '#ffd84a';
/** `y`: which part of the still (0 top, 1 bottom) fills the screen. */
type Night = {id: string; t: string[]; part?: number; pic: string; y?: number; x?: number; zoom?: number; light?: string; views?: string};
/** Newest first, the order of the profile grid. The last one is not posted yet. */
export const NIGHTS: Night[] = [
  {id: 'cretaceous-3', t: ['TIME TRAVEL', 'GONE WRONG'], part: 3, pic: 'rex', y: 0.02, light: 'brightness(1.5) contrast(1.1) saturate(1.4)', views: '1,713'},
  {id: 'veto', t: ['VETOED.', 'STILL A LAW.'], pic: 'veto', y: 0.62, light: 'brightness(.95)', views: '1,633'},
  {id: 'voice', t: ['WHY YOU HATE', 'YOUR VOICE'], pic: 'voice', y: 0.235, light: 'brightness(1.35) saturate(1.2)', views: '1,756'},
  {id: 'cretaceous-2', t: ['TIME TRAVEL', 'GONE WRONG'], part: 2, pic: 'fire', y: 0.36, light: 'brightness(1.35)', views: '2,389'},
  {id: 'door-1', t: ["DON'T OPEN", 'THE DOOR'], part: 1, pic: 'door', y: 0.52, light: 'brightness(1.25)', views: '639'},
  {id: 'cretaceous-1', t: ['TIME TRAVEL', 'GONE WRONG'], part: 1, pic: 'ptero', y: 0.41, light: 'brightness(1.7) contrast(1.1) saturate(1.4)', views: '10K'},
  {id: 'trojan-horse', t: ['THE TROJAN', 'HORSE'], pic: 'horse', y: 0.1, light: 'brightness(1.1)', views: '235'},
  {id: 'nfl', t: ['TWO PLAYS', 'BROKEN DOWN'], pic: 'catch', y: 0.3, light: 'brightness(1.2)', views: '2,099'},
  {id: 'water', t: ["YOU'RE DRINKING", 'A RIVER'], pic: 'germs', y: 0.41, light: 'brightness(1.3) saturate(1.15)', views: '1,849'},
  {id: 'asteroid-1', t: ['SOMETHING', 'CAME DOWN'], part: 1, pic: 'ball', y: 0.292, light: 'brightness(1.6) saturate(1.1)'},
  {id: 'bluetooth', t: ['WHO WAS', 'BLUETOOTH?'], pic: 'king', y: 0.02, light: 'brightness(1)'},
  {id: 'charger', t: ['POWER WITH', 'NO WIRE'], pic: 'charger', y: 0.97, light: 'brightness(1)'},
  {id: 'shock', t: ['THE CAR DOOR', 'SHOCK'], pic: 'shock', y: 0.66, light: 'brightness(1)'},
  {id: 'lies', t: ['EVERY LIE MAKES', 'YOU TALLER'], pic: 'lies', y: 0.2, light: 'brightness(1)'},
  {id: 'phone', t: ['WHO HAD YOUR', 'NUMBER FIRST?'], pic: 'phone', y: 1, light: 'brightness(1)'},
  {id: 'onion', t: ['WHY ONIONS', 'MAKE YOU CRY'], pic: 'onion', y: 0.4, light: 'brightness(1.15)'},
];
const useFont = () => { const [ok, set] = React.useState(false), [h] = React.useState(() => delayRender('font')); React.useEffect(() => { waitUntilDone().then(() => { set(true); continueRender(h); }); }, [h]); return ok; };
const NightCover: React.FC<{n: Night}> = ({n}) => (
  <AbsoluteFill><Fill src={pic('room.png')} />
    <div style={{position: 'absolute', left: 34, top: 553, width: 1012, height: 960, overflow: 'hidden', clipPath: 'polygon(0 0, 100% 0, 98.7% 100%, 1.3% 100%)'}}><Img src={pic(`${n.pic}.jpg`)} style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: `50% ${(n.y ?? 0.4) * 100}%`, filter: n.light, transform: `scale(${n.zoom ?? 1})`}} /></div>
    <Title lines={n.t} align="center" style={at(n.t[1].length < 8 ? 258 : 268)} max={175} />
    {n.part ? <div style={{position: 'absolute', top: 586, left: 72, background: TAG, borderRadius: 18, padding: '12px 30px', fontFamily, fontWeight: 900, fontSize: 96, letterSpacing: '-0.03em', lineHeight: 1, color: '#14161a'}}>PART {n.part}</div> : null}
  </AbsoluteFill>);
/** One frame per cover, in NIGHTS order. */
export const MovieNight: React.FC = () => { const f = useCurrentFrame(); return useFont() ? <NightCover n={NIGHTS[f]} /> : null; };
/** The profile page as it would look: frame 0 what is posted now, frame 1 with the next post on top. */
export const ProfileMock: React.FC = () => { const f = useCurrentFrame(), list = f ? [NIGHTS[9], ...NIGHTS.slice(0, 8)] : NIGHTS.slice(0, 9); if (!useFont()) return null; const W = 1080 / 3, H = (W * 4) / 3, s = W / 1080;
  return <AbsoluteFill style={{background: '#0b0f14', color: '#fff', fontFamily}}>
    <div style={{position: 'absolute', top: 60, left: 44, fontWeight: 700, fontSize: 48}}>bedtimestim</div>
    <Img src={pic('pfp.jpg')} style={{position: 'absolute', top: 150, left: 44, width: 230, height: 230, borderRadius: 999}} />
    {[['9', 'posts'], ['122', 'followers']].map(([a, b], i) => <div key={b} style={{position: 'absolute', top: 205, left: 360 + i * 250}}><div style={{fontWeight: 700, fontSize: 52}}>{f && !i ? '10' : a}</div><div style={{fontSize: 36, color: '#b8c0cc'}}>{b}</div></div>)}
    {list.map((n, i) => <div key={n.id} style={{position: 'absolute', left: (i % 3) * W + 2, top: 470 + Math.floor(i / 3) * (H + 4), width: W - 4, height: H, overflow: 'hidden'}}><div style={{position: 'absolute', width: 1080, height: 1920, transformOrigin: '0 0', transform: `translateY(${-240 * s}px) scale(${s})`}}><NightCover n={n} /></div>
      {n.views ? <div style={{position: 'absolute', left: 12, bottom: 8, fontWeight: 700, fontSize: 26, textShadow: '0 1px 6px #000'}}>▷ {n.views}</div> : null}</div>)}
  </AbsoluteFill>; };
