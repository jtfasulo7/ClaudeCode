// Finds frames the graphics chip failed to draw. Prints their numbers: node scripts/blank.mjs <video>
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
export const blanks = (file) => {
  const log = execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-an', '-vf', 'crop=iw*0.83:ih*0.36:iw*0.08:ih*0.25,scale=48:40:flags=area,format=yuv444p,signalstats,metadata=print:file=-', '-f', 'null', '-'], {maxBuffer: 1 << 28}).toString();
  const pick = (k) => [...log.matchAll(new RegExp(`signalstats\\.${k}=(\\d+)`, 'g'))].map((m) => Number(m[1])), hi = pick('YMAX'), lo = pick('YMIN');
  if (!hi.length) throw new Error(`no frames read from ${file}`);
  return hi.flatMap((h, i) => (h - lo[i] < 5 && h < 45 ? [i] : []));
};
if (import.meta.url === pathToFileURL(process.argv[1]).href) console.log(blanks(process.argv[2]).join(' ') || 'none');
