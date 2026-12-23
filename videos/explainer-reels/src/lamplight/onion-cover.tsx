import React, {useLayoutEffect, useRef} from 'react';
import {Composition, registerRoot} from 'remotion';
import {H, plate, W} from './paint';
import {coverArt} from './tears';

/** Picture for the onion reel's cover: the knife through the onion, gas and spray, no face. */
const Art: React.FC = () => { const ref = useRef<HTMLCanvasElement>(null); useLayoutEffect(() => { plate(ref.current!.getContext('2d')!, 0.9, {x: 0, y: 40, zoom: 1, roll: 0, blur: 0}, coverArt, {x: 480, y: 940, r: 1500, blinds: 0.12, top: -400}); }, []); return <canvas ref={ref} width={W} height={H} />; };
registerRoot(() => <Composition id="OnionCover" component={Art} width={1080} height={1920} fps={30} durationInFrames={1} />);
