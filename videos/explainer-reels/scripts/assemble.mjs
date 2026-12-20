// Builds the finished reel from its separate parts: node scripts/assemble.mjs <reel> [accent]
// Parts are kept in out/<reel>/stems: footage.mp4 (no text, no sound), captions.mov, voice.wav, effects.wav, music.wav.
// Delete one part and run again to redo only that part. Footage is never redrawn by this script.
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
const [reel, accent = '#ffb020'] = process.argv.slice(2), dir = `out/${reel}`, stems = `${dir}/stems`, film = `${dir}/film`;
const run = (cmd, args, io = 'pipe') => execFileSync(cmd, args, {stdio: ['ignore', io, io], maxBuffer: 1 << 28})?.toString() ?? '', ff = (...a) => run('ffmpeg', ['-v', 'error', '-y', ...a]);
const words = JSON.parse(fs.readFileSync(`public/${reel}/words.json`, 'utf8')), conf = `reels/${reel}/film.json`, {fps = 30, step = 1, tail = 1.4, limit = 90, smallest = 20000} = fs.existsSync(conf) ? JSON.parse(fs.readFileSync(conf, 'utf8')) : {}, total = words.at(-1).e + tail, frames = Math.round(total * fps);
if (total > limit) throw new Error(`${total.toFixed(1)} s is over the ${limit} s limit`);
fs.mkdirSync(stems, {recursive: true});
if (!fs.existsSync(`${stems}/footage.mp4`)) {
  const missing = []; for (let f = 0; f < frames; f += step) { const p = `${film}/${String(f).padStart(5, '0')}.png`; if (!fs.existsSync(p) || fs.statSync(p).size < smallest) missing.push(f); }
  if (missing.length) throw new Error(`${missing.length} pictures missing or blank, first: ${missing.slice(0, 12)}`);
  const look = `reels/${reel}/grade.txt`, grade = fs.existsSync(look) ? fs.readFileSync(look, 'utf8').trim() + ',' : ''; // optional ffmpeg colour filter
  if (step > 1) { const first = []; for (let f = 0; f < frames; f += step) first.push(`file 'film/${String(f).padStart(5, '0')}.png'`); fs.writeFileSync(`${dir}/pictures.txt`, first.map((l) => `${l}\nduration ${step / fps}`).join('\n') + `\n${first.at(-1)}\n`); }
  ff(...(step > 1 ? ['-f', 'concat', '-safe', '0', '-i', `${dir}/pictures.txt`] : ['-framerate', `${fps}`, '-i', `${film}/%05d.png`]), '-frames:v', `${frames}`, '-vf', `fps=${fps},${grade}fade=out:st=${(total - 1).toFixed(2)}:d=1,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p`, '-c:v', 'libx264', '-preset', 'medium', '-crf', '12', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', `${stems}/footage.mp4`);
}
if (!fs.existsSync(`${stems}/voice.wav`)) ff('-i', `public/${reel}/vo.mp3`, '-af', `apad,atrim=0:${total}`, '-ar', '44100', '-ac', '2', `${stems}/voice.wav`);
if (!fs.existsSync(`${stems}/effects.wav`) || !fs.existsSync(`${stems}/music.wav`)) run('py', ['-3.13', 'scripts/mix.py', reel]);
if (!fs.existsSync(`${stems}/captions.mov`)) run(process.execPath, ['node_modules/@remotion/cli/remotion-cli.js', 'render', 'src/index.tsx', 'Captions', `${stems}/captions.mov`, '--codec=prores', '--prores-profile=4444', '--image-format=png', '--pixel-format=yuva444p10le', '--color-space=bt709', '--concurrency=2', '--muted', `--props=${JSON.stringify({reel, accent, words: [], fps, tail})}`, '--log=error']);
// Picture with captions is kept too, so a sound change takes seconds
const age = (f) => fs.existsSync(f) ? fs.statSync(f).mtimeMs : 0, picture = `${stems}/picture.mp4`, small = `${stems}/picture-phone.mp4`, h264 = ['-c:v', 'libx264', '-preset', 'slow', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-an'];
const squeeze = (src, mb, out) => { const two = (n, o) => ff(...src, ...h264, '-b:v', `${Math.floor(mb * 8000 / total - 200)}k`, '-pass', `${n}`, '-passlogfile', `${stems}/pass`, ...o); two(1, ['-f', 'null', '-']); two(2, [out]); for (const f of fs.readdirSync(stems)) if (f.startsWith('pass')) fs.unlinkSync(`${stems}/${f}`); };
if (age(picture) < Math.max(age(`${stems}/footage.mp4`), age(`${stems}/captions.mov`))) {
  const both = ['-i', `${stems}/footage.mp4`, '-i', `${stems}/captions.mov`, '-filter_complex', '[0:v][1:v]overlay=format=auto,format=yuv420p[v]', '-map', '[v]', '-t', `${total}`];
  ff(...both, ...h264, '-crf', '16', picture); if (fs.statSync(picture).size > 92e6) squeeze(both, 92, picture); // JT's rule: every finished video is under 100 MB, sound included
}
if (age(small) < age(picture)) squeeze(['-i', picture], 28, small); // under the 30 MB phone limit
const target = 'loudnorm=I=-14:TP=-1.5:LRA=11', sound = ['-i', `${stems}/voice.wav`, '-i', `${stems}/effects.wav`, '-i', `${stems}/music.wav`];
// Two passes, so the level is set once for the whole film instead of pumping up and down
const m = JSON.parse(execFileSync('bash', ['-c', `ffmpeg -hide_banner -i ${stems}/voice.wav -i ${stems}/effects.wav -i ${stems}/music.wav -filter_complex "[0:a][1:a][2:a]amix=inputs=3:normalize=0,${target}:print_format=json" -f null - 2>&1`]).toString().match(/\{[\s\S]*\}/)[0]);
const level = `${target}:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true`;
ff(...sound, '-filter_complex', `[0:a][1:a][2:a]amix=inputs=3:normalize=0,${level}[a]`, '-map', '[a]', '-ar', '48000', '-c:a', 'aac', '-b:a', '192k', `${stems}/mix.m4a`);
for (const [v, out] of [[picture, reel], [small, `${reel}-phone`]]) ff('-i', v, '-i', `${stems}/mix.m4a`, '-map', '0:v', '-map', '1:a', '-c', 'copy', '-movflags', '+faststart', `${dir}/${out}.mp4`);
if (fs.statSync(`${dir}/${reel}.mp4`).size >= 100e6) throw new Error('the finished video is over 100 MB');
console.log(`done: ${dir}/${reel}.mp4 and -phone.mp4, ${total.toFixed(1)} s`);
