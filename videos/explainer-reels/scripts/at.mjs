// Chosen moments at a bigger size: node at.mjs <Comp> <out.jpg> <cols> <sec> <sec> ...
import {bundle} from '@remotion/bundler';import {renderFrames,selectComposition} from '@remotion/renderer';import {execFileSync} from 'node:child_process';import fs from 'node:fs';
const [id,out,cols,...s]=process.argv.slice(2),chromiumOptions={gl:'angle'},inputProps={blur:Number(process.env.BLUR??1)};
const serveUrl=await bundle({entryPoint:'src/index.tsx'}),composition=await selectComposition({serveUrl,id,inputProps,chromiumOptions,timeoutInMilliseconds:240000}),dir=fs.mkdtempSync('out/at-');
const {openBrowser}=await import('@remotion/renderer'),b=await openBrowser('chrome',{chromiumOptions});let n=0;const {renderStill}=await import('@remotion/renderer');
for(const x of s) await renderStill({serveUrl,composition,inputProps,chromiumOptions,puppeteerInstance:b,frame:Math.round(+x*30),scale:Number(process.env.SCALE??.4),imageFormat:'jpeg',jpegQuality:90,output:`${dir}/${String(n++).padStart(3,'0')}.jpg`,timeoutInMilliseconds:240000});
await b.close({silent:true});execFileSync('ffmpeg',['-v','error','-y','-i',`${dir}/%03d.jpg`,'-vf',`tile=${cols}x${Math.ceil(n/cols)}`,'-frames:v','1','-q:v','3',out]);fs.rmSync(dir,{recursive:true});
