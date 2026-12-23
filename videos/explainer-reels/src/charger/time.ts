import data from '../../public/charger/words.json';
import {at, type Word} from '../timing';
export const words: Word[] = data;
const w = (s: string, n = 0) => at(words, s, n);
export const T = {
  so: w('so'), cut: w('cut'), open: w('open'), flat: w('flat'), wire: w('wire'), your: w('your', 1), right: w('right'), glass: w('glass'), two: w('two'), touch: w('touch'),
  power: w('power'), runs: w('runs'), flip: w('flipping'), n100: w('100000'), makes: w('makes'), field: w('field'), keeps: w('keeps'), when: w('when'), passes: w('passes'), pushes: w('pushes'), elec: w('electricity', 1),
  far: w('michael'), y1831: w('1831'), coils: w('coils'), iron: w('iron'), but: w('but'), pad: w('pad', 1), has: w('has', 1), idea: w('idea'), put: w('put'), sends: w('sends'), pulse: w('pulse'), waits: w('waits'), nothing: w('nothing'), shuts: w('shuts'),
  answers: w('your', 2), tug: w('tugging'), feels: w('feels'), more: w('more', 1), less: w('less'), stop: w('stop'), full: w('full'),
  also: w("it's"), keys: w('keys'), sent: w('sends', 1), got: w('says'), something: w('something'), cuts: w('cuts'),
  catch: w('catch') - 0.02, waste: w('waste'), test: w('test'), used: w('used'), n47: w('47'), cable: w('cable'), set: w('set'), crooked: w('crooked'), n80: w('80'),
  tonight: w('tonight') - 0.6, line: w('line'), up2: w('up', 1), leave: w('leave'), talk: w('talk'), end: words[words.length - 1].e,
};
