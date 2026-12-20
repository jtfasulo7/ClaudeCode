// 4K master plus a 1080p copy at social-media loudness: node scripts/render.mjs <Composition>
// Renders in parts. After a crash, RESUME=1 keeps the finished parts; don't use it after changing the film.
// Caption or sound-effect edits: node scripts/render.mjs <Composition> text   reuses the saved footage and never redraws it.
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import {blanks} from './blank.mjs';
const id = process.argv[2], name = id.toLowerCase(), dir = `out/${name}-parts`, STEP = 120, tabs = process.env.TABS ?? '1';
const layered = id !== 'Mold'; // Mold has its captions in the picture; newer reels put them on afterwards
const textOnly = process.argv[3] === 'text';
if (textOnly && !layered) throw new Error(`${id} has its captions in the picture, so it needs a full render.`);
const run = (cmd, args) => execFileSync(cmd, args, {stdio: ['ignore', 'pipe', 'inherit'], maxBuffer: 1 << 28}).toString();
const remotion = (...args) => run(process.execPath, ['node_modules/@remotion/cli/remotion-cli.js', ...args]);
if (!process.env.RESUME && !textOnly) fs.rmSync(dir, {recursive: true, force: true});
fs.mkdirSync(dir, {recursive: true});
remotion('bundle', 'src/index.tsx', `--out-dir=${dir}/site`);
const frames = Number(remotion('compositions', `${dir}/site`).match(new RegExp(`^${id}\\s.*?(\\d+) \\(`, 'm'))[1]), parts = [];
for (let a = 0; a < frames; a += STEP) {
  const file = `${dir}/${String(a).padStart(5, '0')}.mp4`, t0 = Date.now(); parts.push(file);
  if (fs.existsSync(file)) continue;
  if (textOnly) throw new Error(`No saved footage for ${file}. Run the full render first.`);
  for (let go = 1, bad = [0]; bad.length; go++) {
  if (go > 3) throw new Error(`Blank frames in ${file} three times running. Free some memory and run again with RESUME=1.`);
  try { remotion('render', `${dir}/site`, id, `${dir}/part.mp4`, `--frames=${a}-${Math.min(frames, a + STEP) - 1}`, '--scale=2', '--muted', '--crf=15', '--x264-preset=veryfast', '--disallow-parallel-encoding', // drawing and encoding at once runs a 16 GB PC out of memory
    '--jpeg-quality=95', '--color-space=bt709', `--concurrency=${tabs}`, '--timeout=300000', `--props=${JSON.stringify({blur: 3, layer: 'film'})}`, '--log=error'); bad = blanks(`${dir}/part.mp4`); } catch (e) { console.log(`part ${a} failed: ${String(e.message).slice(0, 200)}`); }
  if (bad.length) console.log(`part ${a}: redoing, ${bad.length} blank frames`);
  }
  fs.renameSync(`${dir}/part.mp4`, file); console.log(`${Math.min(frames, a + STEP)}/${frames} frames, ${((Date.now() - t0) / 60000).toFixed(1)} min`);
}
fs.writeFileSync(`${dir}/list.txt`, parts.map((p) => `file '${p.split('/').pop()}'`).join('\n'));
const audio = ['-af', 'loudnorm=I=-14:TP=-1.5:LRA=7', '-ar', '48000', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart'], input = ['-v', 'error', '-y', '-f', 'concat', '-i', `${dir}/list.txt`, '-i', `${dir}/sound.wav`, '-map', '0:v', '-map', '1:a'];
if (layered) { // the caption layer carries the sound too
  remotion('render', `${dir}/site`, id, `${dir}/text.mov`, '--scale=2', '--codec=prores', '--prores-profile=4444', '--image-format=png', '--pixel-format=yuva444p10le', '--color-space=bt709', '--concurrency=4', `--props=${JSON.stringify({blur: 1, layer: 'text'})}`, '--log=error');
  run('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-i', `${dir}/list.txt`, '-i', `${dir}/text.mov`, '-filter_complex', '[0:v][1:v]overlay=format=auto,format=yuv420p[v]', '-map', '[v]', '-map', '1:a', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '15', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', ...audio, `out/${name}-4k.mp4`]);
  fs.rmSync(`${dir}/text.mov`); // about 10 GB
} else {
  remotion('render', `${dir}/site`, id, `${dir}/sound.wav`, '--codec=wav', '--log=error');
  run('ffmpeg', [...input, '-c:v', 'copy', ...audio, `out/${name}-4k.mp4`]);
}
const rate = Math.floor(90 * 8000 / Number(run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', `out/${name}-4k.mp4`])) - 200); // JT's rule: the finished 1080p video is under 100 MB
run('ffmpeg', ['-v', 'error', '-y', '-i', `out/${name}-4k.mp4`, '-vf', 'scale=1080:1920:flags=lanczos', '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-maxrate', `${rate}k`, '-bufsize', `${rate}k`, '-pix_fmt', 'yuv420p', '-c:a', 'copy', '-movflags', '+faststart', `out/${name}.mp4`]);
if (fs.statSync(`out/${name}.mp4`).size >= 100e6) throw new Error('the finished video is over 100 MB');
console.log(`done: out/${name}.mp4 and out/${name}-4k.mp4`);
