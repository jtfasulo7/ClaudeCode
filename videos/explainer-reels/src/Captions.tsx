import React from 'react';
import {AbsoluteFill, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Caption} from './Caption';
import type {Word} from './timing';

type Props = {reel: string; accent: string; words: Word[]; fps?: number; tail?: number};

/** Captions on a see-through background, laid over a finished Blender reel. */
export const Captions: React.FC<Props> = ({words, accent}) => (
  <AbsoluteFill><Caption words={words} t={useCurrentFrame() / useVideoConfig().fps} accent={accent} top={345} /></AbsoluteFill>
);

export const loadWords = async ({props}: {props: Props}) => {
  const words: Word[] = await (await fetch(staticFile(`${props.reel}/words.json`))).json();
  const {fps = 30, tail = 1.4} = props;
  return {props: {...props, words}, fps, durationInFrames: Math.round((words[words.length - 1].e + tail) * fps)};
};
