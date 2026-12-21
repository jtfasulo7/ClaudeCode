// Fades the picture to black at `black` seconds and shows out/<reel>/endcard.png from `card` to the end: node scripts/endcard.mjs <reel> <black> <card>
// Writes out/<reel>/<reel>-final.mp4 (and -phone). Sound is copied untouched.
import {execFileSync} from 'node:child_process';
const [reel, black, card] = process.argv.slice(2), dir = `out/${reel}`;
for (const name of [reel, `${reel}-phone`]) {
  const kbps = name.endsWith('phone') ? '4200k' : '12000k';
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', `${dir}/${name}.mp4`, '-loop', '1', '-i', `${dir}/endcard.png`, '-filter_complex',
    `[0:v]fade=out:st=${black}:d=0.5[v];[1:v]format=rgba,fade=in:st=${card}:d=0.35:alpha=1[c];[c][v]scale2ref[c2][v2];[v2][c2]overlay=shortest=1:enable='gte(t,${card})',format=yuv420p[o]`,
    '-map', '[o]', '-map', '0:a', '-c:v', 'libx264', '-preset', 'slow', '-b:v', kbps, '-maxrate', kbps, '-bufsize', kbps, '-c:a', 'copy', '-movflags', '+faststart', `${dir}/${name}-final.mp4`], {stdio: 'inherit'});
}
console.log('done');
