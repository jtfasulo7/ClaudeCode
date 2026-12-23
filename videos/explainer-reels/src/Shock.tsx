import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {Stage} from './engine/Stage';
import {gas, lab, tower, weather} from './shock/places';
import {street} from './shock/street';
import {T} from './shock/time';
import {worlds} from './worlds';

/** Why the car door shocks you, in the Bluetooth look. Times come from public/shock/words.json. Frame 0 is the spark itself. */
export const SHOCK = {total: T.end + 1.5};
const build = () => worlds({street, lab, tower, weather, gas}, [[0, 'street'], [T.lab - 0.08, 'lab'], [T.feel - 0.35, 'street'], [T.deadly - 0.1, 'tower'], [T.winter - 0.12, 'weather'], [T.place - 0.12, 'gas'], [T.door - 0.15, 'street']]);
export const Shock: React.FC<{blur?: number}> = ({blur = 1}) => { const f = useCurrentFrame(), {fps, width, height} = useVideoConfig(); return <AbsoluteFill><Stage t={f / fps} fps={fps} width={width} height={height} build={build} blur={blur} /></AbsoluteFill>; };
