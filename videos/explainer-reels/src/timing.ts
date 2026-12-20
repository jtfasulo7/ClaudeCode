import {Easing, interpolate} from 'remotion';

export type Word = {w: string; key: boolean; s: number; e: number};

/** Start time (seconds) of the nth spoken `text`. Throws, so a script edit can't silently unsync a scene. */
export const at = (words: Word[], text: string, nth = 0) => {
  const hit = words.filter((x) => x.w.toLowerCase().replace(/[^a-z0-9']/g, '') === text)[nth];
  if (!hit) throw new Error(`"${text}" (#${nth}) is not in the voiceover`);
  return hit.s;
};

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
export const ease = {
  inOut: Easing.bezier(0.65, 0, 0.2, 1),
  out: Easing.bezier(0.16, 1, 0.3, 1),
  in: Easing.bezier(0.6, 0, 0.9, 0.4),
  back: Easing.bezier(0.5, -0.35, 0.2, 1), // pulls back a little before it goes
};

/** 0 to 1 over `dur` seconds from `start`. */
export const go = (t: number, start: number, dur: number, easing = ease.inOut) =>
  interpolate(t, [start, start + dur], [0, 1], {...clamp, easing});

/** Eased keyframes: [[seconds, value], ...]. */
export const track = (t: number, keys: [number, number][], easing = ease.inOut) =>
  interpolate(t, keys.map((k) => k[0]), keys.map((k) => k[1]), {...clamp, easing});
