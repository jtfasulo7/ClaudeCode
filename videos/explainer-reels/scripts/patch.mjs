// Redraw single glitched frames (the graphics chip sometimes leaves a black block): node scripts/patch.mjs <Composition> <reel> 46 51 ...
// Writes out/<reel>/patch/<frame>.png. Put them into the footage with scripts/patch.py.
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition, openBrowser} from '@remotion/renderer';
import fs from 'node:fs';
const [id, reel, ...frames] = process.argv.slice(2), inputProps = {blur: 3}, chromiumOptions = {gl: 'angle'}, dir = `out/${reel}/patch`;
fs.mkdirSync(dir, {recursive: true});
const serveUrl = await bundle({entryPoint: 'src/index.tsx'}), puppeteerInstance = await openBrowser('chrome', {chromiumOptions});
const composition = await selectComposition({serveUrl, id, inputProps, puppeteerInstance});
for (const f of frames) await renderStill({serveUrl, composition, inputProps, puppeteerInstance, chromiumOptions, timeoutInMilliseconds: 240000, imageFormat: 'png', frame: Number(f), output: `${dir}/${f}.png`});
await puppeteerInstance.close({silent: true});
