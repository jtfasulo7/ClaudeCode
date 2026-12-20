// Render, then bring the sound up to social-media loudness: node scripts/render.mjs <Composition>
import {execSync} from 'node:child_process';
const id = process.argv[2];
execSync(`npx remotion render src/index.tsx ${id} out/raw.mp4`, {stdio: 'inherit'});
execSync(`ffmpeg -v error -y -i out/raw.mp4 -c:v copy -af loudnorm=I=-14:TP=-1.5:LRA=7 -ar 48000 -c:a aac -b:a 192k -movflags +faststart out/${id.toLowerCase()}.mp4`, {stdio: 'inherit'});
