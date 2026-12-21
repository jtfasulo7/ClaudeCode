import React from 'react';
import {Composition, registerRoot} from 'remotion';
import {Captions, loadWords} from './Captions';
import {Mold, words} from './Mold';
import {Water} from './Water';
import {Door} from './Door';
import {words as water} from './water/times';

const FPS = 30, size = {width: 1080, height: 1920, fps: FPS}, frames = (w: typeof words, tail: number) => Math.ceil((w[w.length - 1].e + tail) * FPS);
registerRoot(() => (
  <>
    <Composition id="Mold" component={Mold} {...size} durationInFrames={frames(words, 1.3)} />
    <Composition id="Water" component={Water} {...size} durationInFrames={frames(water, 1.3)} defaultProps={{blur: 1, layer: 'all' as const}} />
    <Composition id="Door" component={Door} {...size} durationInFrames={FPS * 8} defaultProps={{blur: 1}} />
    <Composition id="Captions" component={Captions} {...size} durationInFrames={1} calculateMetadata={loadWords} defaultProps={{reel: 'chernobyl', accent: '#ffb020', words: []}} />
  </>
));
