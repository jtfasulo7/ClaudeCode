import data from '../../public/shock/words.json';
import {at, type Word} from '../timing';
export const words: Word[] = data;
const w = (s: string, n = 0) => at(words, s, n);
export const T = {
  volts: w("you're"), got: w('you'), every: w('every'), sit: w('sit'), press: w('press'), slide: w('slide'), trade: w('trade'), keeps: w('the', 0), half: w('half'), stand: w('stand'), other: w('other'),
  lab: w('so'), put: w('put'), getout: w('get', 1), measured: w('measured'), real: w('real'), n18: w('18000'), feel: w('feel'), nowhere: w('nowhere'), shoes: w('shoes'), rubber: w('rubber'), battery: w('battery'), legs: w('legs'),
  then: w('then'), door0: w('door', 1), reach: w('reach'), just: w('just'), jumps: w('jumps'), notcar: w("that's"), bolt: w("that's", 1), came: w('came'),
  deadly: w('so', 1), huge: w('huge'), almost: w('almost'), elec: w('electricity'), over: w('over'), blink: w('blink'),
  winter: w('and', w0('and', 'why')), damp: w('damp'), leak: w('leak'), cold: w('cold'), dry: w('dry'), all: w('all'),
  place: w("there's"), pump: w('pump'), little: w('little'), fumes: w('fumes'), dont: w('so', 3), back: w('back'), filling: w('filling'),
  door: w('and', w0('and', 'the')), hold: w('hold'), frame: w('frame'), slide2: w('slide', 1), holding: w('holding'), standing: w('standing'), drains: w('drains'), nospark: w('no', 1), car: w('your', 3), thank: w('thank'), end: words[words.length - 1].e,
};
/** Which "`a`" comes right before "`b`". */
function w0(a: string, b: string) { const k = (x: Word) => x.w.toLowerCase().replace(/[^a-z0-9']/g, ''); let n = -1; for (let i = 0; i < words.length - 1; i++) if (k(words[i]) === a) { n++; if (k(words[i + 1]) === b) return n; } throw new Error(`"${a} ${b}" is not in the voiceover`); }
