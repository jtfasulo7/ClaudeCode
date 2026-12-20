// Realistic sound effects and music from ElevenLabs, one file each: node scripts/fx.mjs <reel>   (reads reels/<reel>/fx.json, skips files that exist)
import fs from 'node:fs';
const reel = process.argv[2], dir = `public/${reel}/fx`, key = process.env.ELEVENLABS_API_KEY ?? fs.readFileSync('../../tools/instagram-dashboard/.env', 'utf8').match(/^ELEVENLABS_API_KEY\s*=\s*["']?([^"'\s]+)/m)[1];
fs.mkdirSync(dir, {recursive: true});
for (const [name, seconds, text, loop = false] of JSON.parse(fs.readFileSync(`reels/${reel}/fx.json`, 'utf8'))) {
  const file = `${dir}/${name}.mp3`;
  if (fs.existsSync(file)) continue;
  const r = await fetch('https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_128', {method: 'POST', headers: {'xi-api-key': key, 'Content-Type': 'application/json'}, body: JSON.stringify({text, duration_seconds: seconds, prompt_influence: 0.45, loop, model_id: 'eleven_text_to_sound_v2'})});
  if (!r.ok) { console.log(name, r.status, (await r.text()).slice(0, 200)); process.exitCode = 1; if (r.status === 401 || r.status === 402) break; continue; }
  fs.writeFileSync(file, Buffer.from(await r.arrayBuffer())); console.log(name, 'ok');
}
