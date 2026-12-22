// Renders single frames of a still composition: node scripts/covers.mjs <Composition> <outPrefix> <frame...>
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition} from '@remotion/renderer';
const [id, out, ...frames] = process.argv.slice(2), serveUrl = await bundle({entryPoint: 'src/index.tsx'}), chromiumOptions = {gl: 'angle'}, composition = await selectComposition({serveUrl, id, chromiumOptions, timeoutInMilliseconds: 240000});
for (const f of frames) await renderStill({serveUrl, composition, frame: Number(f), output: `${out}${f}.png`, chromiumOptions, timeoutInMilliseconds: 240000, overwrite: true, onBrowserLog: (l) => l.type === 'error' && console.log(l.text.slice(0, 500))});
