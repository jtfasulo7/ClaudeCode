import {loadFont} from '@remotion/google-fonts/Archivo';
import React from 'react';
import {ease, go, type Word} from './timing';

export const {fontFamily} = loadFont('normal', {weights: ['500', '700'], subsets: ['latin']});

const lines = (words: Word[]) => {
  const out: Word[][] = [[]];
  for (const w of words) {
    const now = out[out.length - 1];
    if ([...now, w].map((x) => x.w).join(' ').length > 20) out.push([]);
    out[out.length - 1].push(w);
    if (/[.,?!]$/.test(w.w)) out.push([]);
  }
  return out.filter((l) => l.length);
};

export const Caption: React.FC<{words: Word[]; t: number; accent: string; top?: number}> = ({words, t, accent, top = 265}) => {
  const all = lines(words);
  const line = [...all].reverse().find((l) => t >= l[0].s - 0.04);
  // a steady dark band behind the caption, so white words stay readable over bright close-ups (always on, so it never pops)
  const band = <div style={{position: 'absolute', left: 0, right: 0, top: top - 150, height: 390, background: 'linear-gradient(rgba(0,0,0,0), rgba(0,0,0,.5) 38%, rgba(0,0,0,.5) 62%, rgba(0,0,0,0))'}} />;
  if (!line || t > line[line.length - 1].e + 0.9) return band;
  return (<>{band}
    <div style={{position: 'absolute', top, left: 110, right: 110, display: 'flex', justifyContent: 'center', gap: 20, whiteSpace: 'nowrap', fontFamily, fontSize: 84, letterSpacing: -2, color: '#fff', textShadow: '0 4px 30px rgba(0,0,0,.75)'}}>
      {line.filter((w) => t >= w.s - 0.04).map((w, i) => {
        const p = go(t, w.s - 0.04, 0.16, ease.out);
        const next = line[i + 1];
        const dim = next && !w.key ? go(t, next.s, 0.15) : 0;
        return (
          <span key={i} style={{position: 'relative', fontWeight: 700, opacity: p * (1 - dim * 0.5), transform: `translateY(${(1 - p) * 22}px)`, filter: `blur(${(1 - p) * 8}px)`}}>
            {w.key && <span style={{position: 'absolute', left: -4, right: -4, bottom: -6, height: 10, borderRadius: 5, background: accent, transformOrigin: 'left', transform: `scaleX(${go(t, w.s + 0.06, 0.28, ease.out)})`}} />}
            <span style={{position: 'relative'}}>{w.w}</span>
          </span>
        );
      })}
    </div></>
  );
};
