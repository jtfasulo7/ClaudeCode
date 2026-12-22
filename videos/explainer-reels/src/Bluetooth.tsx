import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {Stage} from './engine/Stage';
import {king} from './bluetooth/king';
import {air, channels, lab, table} from './bluetooth/rooms';
import {T} from './bluetooth/time';
import {worlds} from './worlds';

/** What Bluetooth is, in daylight. Times come from public/bluetooth/words.json. Frame 0 is the king's dead tooth. */
export const BLUETOOTH = {total: T.end + 1.4};
const G = 0.2, build = () => worlds({king, lab, air, channels, table}, [[0, 'king'], [T.y89 - 0.1, 'lab'], [T.press - G, 'air'], [T.never - 0.75, 'channels'], [T.y96, 'table'], [T.harald - G, 'king'], [T.because - G, 'table'], [T.logo - 0.1, 'king']]);
export const Bluetooth: React.FC<{blur?: number}> = ({blur = 1}) => { const f = useCurrentFrame(), {fps, width, height} = useVideoConfig(); return <AbsoluteFill><Stage t={f / fps} fps={fps} width={width} height={height} build={build} blur={blur} /></AbsoluteFill>; };
