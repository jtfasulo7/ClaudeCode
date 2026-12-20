// Builds the finished reel from its separate parts: node scripts/assemble.mjs <reel> [accent]
// Parts are kept in out/<reel>/stems: footage.mp4 (no text, no sound), captions.mov, voice.wav, effects.wav, music.wav.
// Delete one part and run again to redo only that part. Footage is never redrawn by this script.
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
const [reel, accent = '#ffb020'] = process.argv.slice(2), dir = `out/${reel}`, stems = `${dir}/stems`, film = `${dir}/film`;
const run = (cmd, args, io = 'pipe') => execFileSync(cmd, args, {stdio: ['ignore', io, io], maxBuffer: 1 << 28})?.toString() ?? '', ff = (...a) => run('ffmpeg', ['-v', 'error', '-y', ...a]);
const words = JSON.parse(fs.readFileSync(`public/${reel}/words.json`, 'utf8')), total = words.at(-1).e + 1.4, frames = Math.round(total * 30);
if (total > 90) throw new Error(`${total.toFixed(1)} s is over the 90 s limit`);
fs.mkdirSync(stems, {recursive: true});
if (!fs.existsSync(`${stems}/footage.mp4`)) {
  const missing = []; for (let f = 0; f < frames; f++) { const p = `${film}/${String(f).padStart(5, '0')}.png`; if (!fs.existsSync(p) || fs.statSync(p).size < 20000) missing.push(f); }
  if (missing.length) throw new Error(`${missing.length} pictures missing or blank, first: ${missing.slice(0, 12)}`);
  ff('-framerate', '30', '-i', `${film}/%05d.png`, '-frames:v', `${frames}`, '-vf', `fade=out:st=${(total - 1).toFixed(2)}:d=1,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p`, '-c:v', 'libx264', '-preset', 'medium', '-crf', '12', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', `${stems}/footage.mp4`);
}
if (!fs.existsSync(`${stems}/voice.wav`)) ff('-i', `public/${reel}/vo.mp3`, '-af', `apad,atrim=0:${total}`, '-ar', '44100', '-ac', '2', `${stems}/voice.wav`);
if (!fs.existsSync(`${stems}/effects.wav`) || !fs.existsSync(`${stems}/music.wav`)) run('py', ['-3.13', 'scripts/mix.py', reel]);
if (!fs.existsSync(`${stems}/captions.mov`)) run(process.execPath, ['node_modules/@remotion/cli/remotion-cli.js', 'render', 'src/index.tsx', 'Captions', `${stems}/captions.mov`, '--codec=prores', '--prores-profile=4444', '--image-format=png', '--pixel-format=yuva444p10le', '--color-space=bt709', '--concurrency=2', '--muted', `--props=${JSON.stringify({reel, accent, words: []})}`, '--log=error']);
const mix = '[2:a][3:a][4:a]amix=inputs=3:normalize=0,', target = 'loudnorm=I=-14:TP=-1.5:LRA=11', sound = ['-i', `${stems}/voice.wav`, '-i', `${stems}/effects.wav`, '-i', `${stems}/music.wav`];
// Two passes, so the level is set once for the whole film instead of pumping up and down
const m = JSON.parse(execFileSync('bash', ['-c', `ffmpeg -hide_banner -i ${stems}/voice.wav -i ${stems}/effects.wav -i ${stems}/music.wav -filter_complex "[0:a][1:a][2:a]amix=inputs=3:normalize=0,${target}:print_format=json" -f null - 2>&1`]).toString().match(/\{[\s\S]*\}/)[0]);
const level = `${target}:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true`;
ff('-i', `${stems}/footage.mp4`, '-i', `${stems}/captions.mov`, ...sound, '-filter_complex', `[0:v][1:v]overlay=format=auto,format=yuv420p[v];${mix}${level}[a]`, '-map', '[v]', '-map', '[a]', '-t', `${total}`, '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-ar', '48000', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', `${dir}/${reel}.mp4`);
const size = fs.statSync(`${dir}/${reel}.mp4`).size / 2 ** 20;
if (size > 28) { const rate = `${Math.floor(27 * 8192 / total - 160)}k`, two = (n, ...o) => ff('-i', `${dir}/${reel}.mp4`, '-c:v', 'libx264', '-preset', 'slow', '-b:v', rate, '-pass', `${n}`, '-passlogfile', `${stems}/pass`, ...o); two(1, '-an', '-f', 'null', '-'); two(2, '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', `${dir}/${reel}-phone.mp4`); }
console.log(`done: ${dir}/${reel}.mp4, ${total.toFixed(1)} s, ${size.toFixed(0)} MB${size > 28 ? `; phone copy ${dir}/${reel}-phone.mp4` : ''}`);
