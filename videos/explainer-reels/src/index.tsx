import React from 'react';
import {Composition, registerRoot} from 'remotion';
import {Mold, words} from './Mold';

const FPS = 30;
registerRoot(() => (
  <Composition id="Mold" component={Mold} width={1080} height={1920} fps={FPS} durationInFrames={Math.ceil((words[words.length - 1].e + 1.3) * FPS)} />
));
