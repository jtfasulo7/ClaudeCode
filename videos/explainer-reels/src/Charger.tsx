import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {Stage} from './engine/Stage';
import {bar, faraday, house, kitchen} from './charger/places';
import {bed, lesson} from './charger/rooms';
import {T} from './charger/time';
import {worlds} from './worlds';

/** How a wireless charger works, in the Bluetooth look. Times come from public/charger/words.json. Frame 0 is a hand passing through the empty gap. */
export const CHARGER = {total: T.end + 1.5};
const build = () => worlds({bed, lesson, faraday, kitchen, house, bar}, [[0, 'bed'], [T.power - 0.15, 'lesson'], [T.far - 0.12, 'faraday'], [T.but - 0.1, 'kitchen'], [T.answers - 0.15, 'house'], [T.also - 0.15, 'kitchen'], [T.catch - 0.15, 'bar'], [T.tonight + 0.02, 'bed']]);
export const Charger: React.FC<{blur?: number}> = ({blur = 1}) => { const f = useCurrentFrame(), {fps, width, height} = useVideoConfig(); return <AbsoluteFill><Stage t={f / fps} fps={fps} width={width} height={height} build={build} blur={blur} /></AbsoluteFill>; };
