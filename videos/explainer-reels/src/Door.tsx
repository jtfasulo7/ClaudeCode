import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {Stage, type World} from './engine/Stage';
import {smooth} from './engine/surfaces';
import {blizzard, CABIN, outside} from './door/cabin';

/** Don't Open the Door, part 1. Simple 3D cartoon, told in the second person. */
const build = (): World => {
  const scene = new THREE.Scene(), snow = blizzard();
  scene.add(outside(), snow.pts);
  const update = (t: number) => {
    const k = smooth(0, 7, t), [wx, wy] = CABIN.window; // slow push toward the one lit window
    const at: [number, number, number] = [wx * 0.4 * k + 0.3, 1.6 + 0.2 * k, 0];
    snow.move(t, [at[0], 3, 10]);
    return {at, dist: 26 - 9 * k, az: -14 + 6 * k, el: 13 - 5 * k, fov: 32, fog: '#141c33', haze: 0.9, key: 0.06, env: 0.25 + 0 * wy};
  };
  return {scene, update};
};

export const Door: React.FC<{blur: number}> = ({blur}) => {
  const frame = useCurrentFrame(), {fps, width, height} = useVideoConfig();
  return (
    <AbsoluteFill style={{background: '#141c33'}}>
      <Stage t={frame / fps} fps={fps} width={width} height={height} build={build} blur={blur} />
    </AbsoluteFill>
  );
};
