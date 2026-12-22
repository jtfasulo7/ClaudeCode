// Draws the film's shots one after another, all night: node scripts/film.mjs <reel>
// Reads out/<reel>/queue.txt (shot [scale] [samples] [vulkan|opengl], in order) and ends when it is empty. Waits for free memory before each shot. Finished pictures are kept. Lines starting with ? are tests from blender/test.sh.
import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
const reel = process.argv[2], root = process.cwd().replaceAll('\\', '/'), dir = `${root}/out/${reel}`, log = (s) => { const l = `${new Date().toLocaleTimeString()}  ${s}`; console.log(l); fs.appendFileSync(`${dir}/render.log`, l + '\n'); };
const tries = {}; fs.mkdirSync(`${dir}/film`, {recursive: true});
for (;;) {
  const lines = fs.existsSync(`${dir}/queue.txt`) ? fs.readFileSync(`${dir}/queue.txt`, 'utf8').split(/\r?\n/).map((x) => x.trim()).filter(Boolean) : [];
  const [line] = lines;
  if (!line) break;
  if (os.freemem() < (+process.env.MIN_FREE || 4.5e9)) { await new Promise((r) => setTimeout(r, 5000)); continue; }
  if (line[0] === '?') {  // a test asked for by test.sh: runs between shots so only one Blender is ever open
    spawnSync('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', 'blender/run.ps1', '-Job', line.slice(2), '-Limit', '1500'], {stdio: 'ignore'});
    if (!fs.existsSync(`${line.slice(2)}.done`)) fs.writeFileSync(`${line.slice(2)}.done`, '{"error": "Blender stopped"}');
    const q = fs.readFileSync(`${dir}/queue.txt`, 'utf8').split(/\r?\n/).filter(Boolean), i = q.indexOf(line); if (i >= 0) q.splice(i, 1); fs.writeFileSync(`${dir}/queue.txt`, q.join('\n') + '\n'); continue;
  }
  const [shot, scale = '100', samples = '10', gpu = tries[line.split(/\s+/)[0]] ? 'opengl' : 'vulkan'] = line.split(/\s+/), job = `${dir}/job-${shot}.json`, t = Date.now();
  fs.writeFileSync(job, JSON.stringify({shot, frames: 'all', scale: +scale, samples: +samples, dir: `${dir}/film`, cache: `${dir}/cache`, words: `${root}/public/${reel}/words.json`, resume: true, gpu, min_gb: +(process.env.MIN_GB || 1.5), shots: reel === 'chernobyl' ? 'shots' : `shots_${reel}`}));
  spawnSync('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', 'blender/run.ps1', '-Job', job], {stdio: 'ignore'});
  const r = fs.existsSync(`${job}.done`) ? JSON.parse(fs.readFileSync(`${job}.done`, 'utf8')) : {error: 'Blender stopped'}, s = r.frame_s ?? [];
  log(`${shot}: ${s.length} drawn, ${((Date.now() - t) / 60000).toFixed(1)} min, ${(s.reduce((a, b) => a + b, 0) / (s.length || 1)).toFixed(1)}s a frame, least free ${r.least_gb} GB${r.error ? '  ERROR ' + r.error.slice(-400) : ''}`);
  if (r.error) await new Promise((r) => setTimeout(r, 15000));
  tries[shot] = r.error?.includes('LOW MEMORY') ? (tries[shot] ?? 0) : r.error ? (tries[shot] ?? 0) + 1 : 0;
  const now = fs.readFileSync(`${dir}/queue.txt`, 'utf8').split(/\r?\n/).filter(Boolean), i = now.indexOf(line);
  if (i >= 0 && (!r.error || tries[shot] > 2)) { now.splice(i, 1); fs.writeFileSync(`${dir}/queue.txt`, now.join('\n') + '\n'); }
}
