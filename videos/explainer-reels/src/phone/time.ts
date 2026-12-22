import data from '../../public/phone/words.json';
import {at, type Word} from '../timing';
import {curve, type Day, type Label, type Shot} from '../engine/Stage';
import type {V3} from '../engine/kit';
import type * as THREE from 'three';
export const words: Word[] = data;
const w = (s: string, n = 0) => at(words, s, n);
export const T = {
  someone: w('someone'), take: w('take'), a: w('212'), b: w('555'), c: w('0134'), first: w('first', 1), region: w('region'), next: w('next'), building: w('building'), full: w('full'), switches: w('switches'), last: w('last'), wire: w('wire'),
  y1947: w('1947') - 0.2, n86: w('86'), phones: w('phones'), low: w('low'), spun: w('spun'), york: w('new'), fast: w('fast'), busiest: w('busiest'),
  then: w('then'), keeping: w('keeping'), switched: w('switched'), now: w('so', 1), network: w('network'), database: w('database'), where: w('where'), lives: w('lives'), really: w('really'),
  n800: w('800') - 0.15, tied: w('tied'), looked: w('looked'), sent: w('sent'), ordinary: w('ordinary'), biz: w('business') - 0.2, pays: w('pays'), call: w('call', 1), blocks0: w('new', 1), handed: w('handed'), blocks: w('blocks'), thousand: w('thousand'),
  one: w('one', 1), million: w('eight'), runs: w('runs'), adds: w('adds'), top: w('top'), thats: w("that's"), neigh: w("neighbor's"), diff: w('different'),
  give: w('give') - 0.35, up: w('up', 1), rests: w('rests'), n45: w('45'), goes: w('goes'), stranger: w('stranger'), so: w('so', 2), calls: w('calls'), dave: w('dave'), daves: w("dave's"), old: w('old', 1), end: words[words.length - 1].e,
};
export const GREEN = '#6dffa8', RED = '#ff6b6b', GOLD = '#ffd27a', BLUE = '#8fc7ff';
/** One world: its group, its daylight, and what the camera and the parts do at `t`. Everything in the group's own space. */
export type Lab = (text: string, at: V3, dx: number, dy: number, from: number, to?: number, extra?: Partial<Label>) => void;
export type Pin = (big: string, small: string, from: number, to?: number, color?: string, x?: number, y?: number) => void;
export type Room = {g: THREE.Group; day: Day | ((t: number) => Day); update: (t: number, lab: Lab, pin: Pin) => Shot};
/** A smooth camera path: [seconds, target x, y, z, distance, turn, height angle]. */
export const fly = (keys: [number, number, number, number, number, number, number][], extra: Partial<Shot> = {}) => { const c = [1, 2, 3, 4, 5, 6].map((i) => curve(keys.map((k) => [k[0], i === 4 ? Math.log(k[i]) : k[i]] as [number, number]))); return (t: number): Shot => ({at: [c[0](t), c[1](t), c[2](t)], dist: Math.exp(c[3](t)), az: c[4](t), el: c[5](t), fov: 27, focus: 0.5, env: 1.3, ...extra}); };
