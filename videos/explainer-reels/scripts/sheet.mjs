// Contact sheet of chosen seconds, to judge real frames: node scripts/sheet.mjs <Composition> <out.jpg> 0.1 1.8 3 ...
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition, openBrowser} from '@remotion/renderer';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
const [id, out, ...secs] = process.argv.slice(2);
const serveUrl = await bundle({entryPoint: 'src/index.tsx'});
const chromiumOptions = {gl: 'angle'};
const browser = await openBrowser('chrome', {chromiumOptions});
const composition = await selectComposition({serveUrl, id, puppeteerInstance: browser});
const dir = fs.mkdtempSync('out/sheet-');
for (const [i, s] of secs.entries())
  await renderStill({serveUrl, composition, puppeteerInstance: browser, chromiumOptions, scale: Number(process.env.SCALE ?? 1 / 3), timeoutInMilliseconds: 240000, onBrowserLog: (l) => l.type === 'error' && console.log(l.text.slice(0, 600)), imageFormat: 'jpeg', frame: Math.min(composition.durationInFrames - 1, Math.round(s * composition.fps)), output: `${dir}/${String(i).padStart(3, '0')}.jpg`});
await browser.close({silent: true});
const cols = Math.min(6, secs.length);
execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', `${dir}/%03d.jpg`, '-vf', `tile=${cols}x${Math.ceil(secs.length / cols)}`, '-frames:v', '1', out]);
fs.rmSync(dir, {recursive: true});
