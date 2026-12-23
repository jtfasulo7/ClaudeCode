import React, {useLayoutEffect, useRef} from 'react';
import {AbsoluteFill, Composition, registerRoot, useCurrentFrame} from 'remotion';
import {Caption, fontFamily} from '../Caption';
import {go, track, type Word} from '../timing';
import {inside, kitchen} from './onion';
import {air, H, plate, smooth, W} from './paint';

/** Five-second style test: an onion is cut, and we go into the cells it tore. No voice. Own entry point, so it never touches the main bundle. */
const w = (s: string): Word[] => s.split(' ').map((x) => { const [a, b] = x.split('@'); return {w: a.replace(/\*/g, ''), key: a.includes('*'), s: Number(b), e: Number(b) + 0.3}; });
const words = w("Cut@0.1 an@0.35 *onion,*@0.5 and@1.5 it@1.7 *fires*@1.9 back.@2.2 Every@3.0 torn@3.3 *cell*@3.55 makes@3.9 a@4.15 *gas.*@4.3");
const Test: React.FC = () => {
  const t = useCurrentFrame() / 30, ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const c = ref.current!.getContext('2d')!, into = smooth(2.15, 2.62, t);
    if (into < 1) plate(c, t, {x: track(t, [[0, -20], [1.4, 10], [2.7, 128]]), y: track(t, [[0, 0], [1.4, 40], [2.7, 60]]), zoom: track(t, [[0, 1.12], [1.5, 1.2], [2.75, 5.2]]), roll: track(t, [[0, -0.03], [2.7, 0.05]]), blur: 9 * smooth(2.1, 2.6, t)}, kitchen, {x: 430, y: 900, r: 1050, blinds: 0.34});
    if (into > 0) plate(c, t, {x: track(t, [[2.1, 40], [5, -30]]), y: track(t, [[2.1, 70], [5, 0]]), zoom: track(t, [[2.1, 0.62], [3.1, 1.02], [5, 1.12]]), blur: 8 * (1 - smooth(2.3, 2.9, t))}, inside, {x: 520, y: 1010, r: 1080, warm: '#fff0dc', ground: '#0d0a0e'}, into);
    air(c, t);
  }, [t]);
  const lab = go(t, 3.9, 0.4);
  return <AbsoluteFill style={{background: '#0b0d10'}}><canvas ref={ref} width={W} height={H} />
    <div style={{position: 'absolute', left: 660, top: 760, fontFamily, fontWeight: 700, fontSize: 30, letterSpacing: 5, color: '#ffe2ad', opacity: lab, textShadow: '0 2px 14px #000'}}>IRRITANT GAS<div style={{height: 3, width: 250 * lab, background: '#ffc861', marginTop: 10}} /></div>
    <Caption words={words} t={t} accent="#ffb84d" top={345} /></AbsoluteFill>;
};
registerRoot(() => <Composition id="Lamplight" component={Test} width={1080} height={1920} fps={30} durationInFrames={150} />);
