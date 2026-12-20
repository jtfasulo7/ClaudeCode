import React from 'react';
import {AbsoluteFill, staticFile, useCurrentFrame} from 'remotion';
import {Caption} from './Caption';
import type {Word} from './timing';

type Props = {reel: string; accent: string; words: Word[]};

/** Captions on a see-through background, laid over a finished Blender reel. */
export const Captions: React.FC<Props> = ({words, accent}) => (
  <AbsoluteFill><Caption words={words} t={useCurrentFrame() / 30} accent={accent} top={345} /></AbsoluteFill>
);

export const loadWords = async ({props}: {props: Props}) => {
  const words: Word[] = await (await fetch(staticFile(`${props.reel}/words.json`))).json();
  return {props: {...props, words}, durationInFrames: Math.round((words[words.length - 1].e + 1.4) * 30)};
};
