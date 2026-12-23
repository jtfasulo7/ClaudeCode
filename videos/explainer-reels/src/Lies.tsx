import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {Stage} from './engine/Stage';
import {doorstep, ear, mountain} from './lies/sets';
import {worlds} from './worlds';

/** "Every lie makes you taller", painted wooden toys. So far: three look tests, 4 s each. */
const build = () => worlds({mountain, doorstep, ear}, [[0, 'mountain'], [4, 'doorstep'], [8, 'ear']]);
export const Lies: React.FC<{blur?: number}> = ({blur = 1}) => { const f = useCurrentFrame(), {fps, width, height} = useVideoConfig(); return <AbsoluteFill><Stage t={f / fps} fps={fps} width={width} height={height} build={build} blur={blur} /></AbsoluteFill>; };
