import React, {useEffect, useLayoutEffect, useRef, useState} from 'react';
import {AbsoluteFill, Composition, continueRender, delayRender, registerRoot, useCurrentFrame} from 'remotion';
import words from '../../public/onion/words.json';
import {Caption, fontFamily} from '../Caption';
import {makeFilm, TAGS} from './film';
import {loadKitchen} from './kitchen';
import {air, H, smooth, W} from './paint';
import {type Pic, run} from './snap';

/** Why onions make you cry. Footage has no captions; pass {"captions":true} for a preview with them. */
const Reel: React.FC<{captions: boolean}> = ({captions}) => {
  const t = useCurrentFrame() / 30, ref = useRef<HTMLCanvasElement>(null), [pics, setPics] = useState<Pic[] | null>(null), [h] = useState(() => delayRender('kitchen', {timeoutInMilliseconds: 200000}));
  useEffect(() => { loadKitchen().then((k) => setPics(makeFilm(k))); }, []);
  useLayoutEffect(() => { if (!pics) return; const c = ref.current!.getContext('2d')!; c.clearRect(0, 0, W, H); run(c, pics, t); air(c, t, 30); continueRender(h); }, [t, pics, h]);
  return <AbsoluteFill style={{background: '#0b0d10'}}><canvas ref={ref} width={W} height={H} />
    {TAGS.map((g) => { const k = smooth(g.from, g.from + 0.12, t) * (1 - smooth(g.to - 0.1, g.to, t)), size = g.size ?? 46; if (k <= 0) return null; const n = g.s === '90 MPH' ? `${Math.round(90 * smooth(21.35, 21.85, t))} MPH` : g.s; return <div key={g.s} style={{position: 'absolute', left: g.x, top: g.y, fontFamily, fontWeight: 800, fontSize: size, letterSpacing: size * 0.09, whiteSpace: 'nowrap', color: g.amber ? '#ffd48a' : '#fff4e2', opacity: k, transform: `translateY(${(1 - k) * 14}px)`, textShadow: '0 2px 5px #000, 0 0 26px #000, 0 0 50px #000'}}>{n}
      {g.gone ? <div style={{position: 'absolute', left: -14, top: '52%', height: 8, borderRadius: 4, background: '#ff6a5c', width: `calc(${100 * smooth(g.gone, g.gone + 0.15, t)}% + 10px)`}} /> : size < 60 ? <div style={{height: 4, width: `${100 * k}%`, background: '#ffb84d', marginTop: 8}} /> : null}</div>; })}
    {captions ? <Caption words={words} t={t} accent="#ffb84d" top={345} /> : null}</AbsoluteFill>;
};
registerRoot(() => <Composition id="OnionReel" component={Reel} width={1080} height={1920} fps={30} durationInFrames={Math.round((words[words.length - 1].e + 1.4) * 30)} defaultProps={{captions: false}} />);
