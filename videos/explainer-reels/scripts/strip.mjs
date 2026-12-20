// Fast preview: one browser tab, every Nth frame. node scripts/strip.mjs <Composition> <out.jpg> <fromSec> <toSec> <everyNth>
import {bundle} from '@remotion/bundler';
import {renderFrames, selectComposition} from '@remotion/renderer';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
const [id, out, a, b, nth] = process.argv.slice(2);
const serveUrl = await bundle({entryPoint: 'src/index.tsx'}), chromiumOptions = {gl: 'angle'}, inputProps = {blur: Number(process.env.BLUR ?? 1)};
const composition = await selectComposition({serveUrl, id, inputProps, chromiumOptions, timeoutInMilliseconds: 240000});
const dir = fs.mkdtempSync('out/strip-'), last = composition.durationInFrames - 1, t0 = Date.now(); let first = 0, n = 0;
await renderFrames({serveUrl, composition, inputProps, chromiumOptions, concurrency: Number(process.env.TABS ?? 1), scale: Number(process.env.SCALE ?? 1 / 3), imageFormat: 'jpeg', jpegQuality: 88, frameRange: [Math.round(a * 30), Math.min(last, Math.round(b * 30))], everyNthFrame: Number(nth), outputDir: dir, timeoutInMilliseconds: 240000, muted: true,
  onStart: () => {}, onFrameUpdate: (k) => { n = k; if (k === 1) first = Date.now(); }, onBrowserLog: (l) => l.type === 'error' && console.log(l.text.slice(0, 700))});
console.log(`load ${((first - t0) / 1000).toFixed(0)}s, then ${((Date.now() - first) / 1000 / (n - 1)).toFixed(2)}s a frame, ${n} frames`);
const files = fs.readdirSync(dir).sort((x, y) => x.localeCompare(y, undefined, {numeric: true})); fs.writeFileSync(`${dir}/l.txt`, files.map((f) => `file '${f}'`).join('\n'));
const cols = Number(process.env.COLS ?? 8); execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-i', `${dir}/l.txt`, '-vf', `tile=${cols}x${Math.ceil(files.length / cols)}`, '-frames:v', '1', '-q:v', '3', out]);
fs.rmSync(dir, {recursive: true});
