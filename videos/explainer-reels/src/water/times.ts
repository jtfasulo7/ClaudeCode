import type * as THREE from 'three';
import data from '../../public/water/words.json';
import {at, type Word} from '../timing';

export const words: Word[] = data;
const w = (s: string, n = 0) => at(words, s, n);
/** Every moment in the film, read from the narration. */
export const T = {
  river: w('river'), mud: w('mud'), germs: w('germs'), so: w('so'), drink: w('drink'), first: w('first'), pulls: w('pulls'), bars: w('bars'), sticks: w('sticks'), here: w('here'), slips: w('slips'), through: w('through', 1),
  specks: w('specks'), tiny: w('tiny'), days: w('days'), adds: w('adds'), chemical: w('chemical'), sticky: w('sticky'), slow: w('slow'), clump: w('clump'), flakes: w('flakes'), snow: w('snow'), now: w('now'), sink: w('sink'), bottom: w('bottom'), spills: w('spills'), top: w('top'), but2: w('but', 1),
  next: w('next'), trickles: w('trickles'), coal: w('coal'), sand: w('sand'), gravel: w('gravel'), every: w('every'), traps: w('traps'), some: w('some'), slip: w('slip'), dose: w('dose'), chlorine: w('chlorine'), finishes: w('finishes'), law: w('law'), percent: w('percent'), viruses: w('viruses'), killed: w('killed'),
  stays: w('stays'), guarding: w('guarding'), house: w('house'), giant: w('giant'), pumps: w('pumps'), up: w('up'), tower: w('tower'), now2: w('now', 1), gravity: w('gravity'), weight: w('weight'), pushes: w('pushes'), street: w('street'), walls: w('walls'), out: w('out'), tap: w('tap'), ready: w('ready'), end: words[words.length - 1].e,
};
/** Where each part of the route sits, left to right, in one continuous world. */
export const S = {river: 0, mix: 14, floc: 22, sed: 40, filter: 68, chlor: 82, main: 94, pump: 110, tower: 124, street: 134, house: 156, kitchen: 168};
export type Station = {group: THREE.Object3D; from: number; to: number; update?: (t: number) => void};
