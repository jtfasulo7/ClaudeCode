import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {Stage, type Shot, type World} from './engine/Stage';
import {mix, rimmed, smooth} from './engine/surfaces';
import {Build} from './engine/kit';

/** @bedtimestim headshots of the exact mannequin from the voice (ear) reel: same head, neck, shoulders and material.
 * 1080x1080, one angle per frame: 0 profile, 1 three-quarter, 2 near front, 3 profile from slightly below. */
const SHOTS: Shot[] = ([
  {at: [0.2, -1.8, 0], dist: 40, az: 0, el: 3, fov: 24},
  {at: [0.4, -1.8, 0], dist: 40, az: 38, el: 4, fov: 24},
  {at: [0.6, -1.8, 0], dist: 40, az: 68, el: 5, fov: 24},
  {at: [0.2, -1.2, 0], dist: 40, az: 8, el: -9, fov: 24},
] as Shot[]).map((s) => ({...s, fog: '#0e1013', haze: 0.02, env: 0.8, key: 0.9}));

const build = (v: number) => (): World => {
  const scene = new THREE.Scene(), sil = rimmed({color: '#15181d', roughness: 0.6}, '#3f6fa8', 2.2);
  const headG = new THREE.SphereGeometry(1, 128, 96), hp = headG.attributes.position, q = new THREE.Vector3();
  for (let i = 0; i < hp.count; i++) { // copied from Voice.tsx so the face is the same one
    q.fromBufferAttribute(hp, i); const low = smooth(0.1, -0.7, q.y), side = q.z * q.z;
    let x = q.x * 4.3 + low * Math.max(0, q.x) * 0.6 - low * Math.max(0, -q.x) * 1.6; const y = q.y * 5.4 + 0.6, z = q.z * 3.9 * mix(1, 0.8, low);
    x += 0.95 * Math.exp(-((q.y + 0.12) ** 2) / 0.012 - side / 0.008) * smooth(0.6, 0.95, q.x) + 0.35 * Math.exp(-((q.y - 0.28) ** 2) / 0.01 - side / 0.06) * smooth(0.5, 0.9, q.x) + 0.3 * Math.exp(-((q.y + 0.47) ** 2) / 0.004 - side / 0.03) * smooth(0.6, 0.95, q.x) + 0.35 * Math.exp(-((q.y + 0.78) ** 2) / 0.01 - side / 0.05) * smooth(0.4, 0.9, q.x);
    hp.setXYZ(i, x, y, z);
  }
  headG.computeVertexNormals();
  const nk = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 2.3, 4.5, 40), sil), sh = new Build(2); nk.position.set(-0.3, -6.4, 0); sh.box(sil, 8.5, 7, 14, [-0.8, -11.5, 0], [0, 0, 0.12], 3);
  scene.add(new THREE.Mesh(headG, sil), nk, sh.done());
  return {scene, look: true, update: () => SHOTS[v]};
};

export const Avatar: React.FC = () => {
  const frame = useCurrentFrame(), {fps, width, height} = useVideoConfig(), b = React.useMemo(() => build(frame), [frame]);
  return <AbsoluteFill style={{background: '#000'}}><Stage key={frame} t={0} fps={fps} width={width} height={height} build={b} blur={1} /></AbsoluteFill>;
};
