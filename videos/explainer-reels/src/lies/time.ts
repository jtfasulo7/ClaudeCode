import data from '../../public/lies/words.json';
import {at, type Word} from '../timing';
import type {Shot} from '../engine/Stage';
import {beat} from '../engine/kit';
export const words: Word[] = data;
const w = (s: string, n = 0) => at(words, s, n);
export const T = {
  lie: w('every'), taller: w('taller'), born: w("everyone's"), thumb: w('thumb'), notm: w("that's"), pres: w('president'), sales: w('salesmen'), indoors: w('indoors'),
  priests: w('priests'), nuns: w('and'), four: w('four'), raised: w('i'), step: w('i', 1), baby: w('baby'), night: w('every', 1), isq: w('is'), back: w('back'), anyone: w('anyone'), yes: w('yes'), she: w('she'), dont: w("don't"),
  told: w('so'), friday: w("she's"), fri: w('friday'), grew: w('and', 1), inch: w('inch'), week: w('every', 2), fri2: w('friday', 1), ten: w('by'), through: w('through'), roof: w('roof'), but: w('but'), law: w("that's", 2), sent: w('so', 1), mid: w('middling'), five: w('five'), away: w('away'),
  asked: w('they', 1), said: w('said', 2), fine: w("i'm"), outgrew: w('and', 2), too: w('too'), heights: w('that'), noroofs: w('no'), lawyers: w('lawyers'), sales2: w('salesmen', 1), pols: w('politicians'), there: w('there'), career: w("it's"),
  ran: w('so', 2), promised: w('i', 10), everything: w('everything'), clouds: w('and', 4), knees: w('knees'), that: w('that', 1), me: w("that's", 3), tallest: w('tallest'), high: w('and', 5), voice: w('voice'),
  then: w('then'), tug: w('tugged'), it: w('it'), eighty: w('eightyone'), still: w('still'), climb: w("she'd"), had: w('had'), wasmy: w('was', 3), could: w('she', 1), looked: w('she', 2), eye: w('eye'), no: w('no', 1), but2: w('but', 1), did: w('did'),
  people: w('people'), shes: w("she's", 1), so: w('so', 4), light: w('light'), itsme: w("that's", 5), agnes: w('and', 6), telling: w('telling'), end: words[words.length - 1].e,
};
/** The camera of whichever shot is on. Each shot owns the time from its start to the next one's. */
export const shots = (t: number, list: [number, (t: number) => Shot][]): Shot => list[beat(t, list.map((s) => s[0])).i][1](t);
/** A springy step at each time, for growing: [[seconds, new size], ...]. */
export const stages = (t: number, from: number, list: [number, number][], stiff = 1) => { let v = from; for (const [t0, to] of list) { const k = (t - t0) * stiff; if (k > 0) v += (to - v) * (1 - Math.exp(-k * 17) * Math.cos(k * 21)); } return v; };
export const wob = (t: number, seed: number) => Math.sin(t * 1.7 + seed * 5.3) * 0.6 + Math.sin(t * 2.9 + seed * 2.1) * 0.4;
/** Mouth open and shut while someone speaks between a and b. */
export const talk = (t: number, a: number, b: number) => (t < a || t > b ? 0 : 0.25 + 0.6 * Math.abs(Math.sin((t - a) * 13)));
