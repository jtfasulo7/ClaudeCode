import data from '../../public/bluetooth/words.json';
import {at, type Word} from '../timing';
export const words: Word[] = data;
const w = (s: string, n = 0) => at(words, s, n);
export const T = {
  dead: w('dead'), and: w('and'), temp: w('temporary'), y89: w('1989') - 0.1, get: w('get'), wire: w('wire'), two: w('two'), replaced: w('replaced'), tiny: w('tiny'),
  press: w('press'), chops: w('chops'), throws: w('throws'), earbuds: w('your', 1), catch: w('catch'), back: w('back'), but: w('but'), wifi: w('wifi'), neigh: w("neighbor's"), never: w('never'),
  splits: w('it', 1), n79: w('79'), jumps: w('jumps'), n1600: w('1600'), look: w('look'), but2: w('but', 1), same: w('same', 1), step: w('step'), crowd: w('and', 7), channel: w('channel'), skip: w('skip'),
  y96: w('1996') - 0.2, work: w('work'), intel: w('intel'), eric: w('ericsson', 1), nokia: w('nokia'), needed: w('needed'), code: w('code'), harald: w('someone'), king: w('king', 1), united: w('united'), because: w('because'), unite: w('unite'), phones: w('phones'), market: w('marketing'), better: w('better'), ran: w('ran') - 0.5, time: w('time'), logo: w('logo') - 0.6, kings: w("king's"), initials: w('initials'),
  end: words[words.length - 1].e,
};
