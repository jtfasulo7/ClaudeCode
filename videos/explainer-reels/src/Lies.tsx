import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {Stage} from './engine/Stage';
import {heights, rally, street} from './lies/big';
import {doorstep, ear, mountain} from './lies/sets';
import {climb, nursery, thumb, yard} from './lies/small';
import {T} from './lies/time';
import {worlds} from './worlds';

/** "Every lie makes you taller": a story in painted wooden toys. Times come from public/lies/words.json. Frame 0 is the first lie going through the awning. */
export const LIES = {total: T.end + 1.4};
const build = () => worlds({street, thumb, mountain, yard, doorstep, nursery, heights, rally, ear, climb}, [[0, 'street'], [T.born - 0.12, 'thumb'], [T.notm - 0.12, 'mountain'], [T.sales - 0.12, 'street'], [T.priests - 0.1, 'yard'], [T.step - 0.12, 'doorstep'], [T.night - 0.12, 'nursery'], [T.told - 0.1, 'yard'], [T.mid - 0.1, 'street'], [T.heights - 0.12, 'heights'], [T.ran - 0.12, 'rally'], [T.that - 0.15, 'mountain'], [T.then - 0.12, 'ear'], [T.climb - 0.1, 'climb'], [T.had - 0.12, 'ear'], [T.people - 0.12, 'mountain'], [T.shes - 0.1, 'ear'], [T.so - 0.12, 'mountain'], [T.itsme - 0.1, 'ear']]);
export const Lies: React.FC<{blur?: number}> = ({blur = 1}) => { const f = useCurrentFrame(), {fps, width, height} = useVideoConfig(); return <AbsoluteFill><Stage t={f / fps} fps={fps} width={width} height={height} build={build} blur={blur} /></AbsoluteFill>; };
