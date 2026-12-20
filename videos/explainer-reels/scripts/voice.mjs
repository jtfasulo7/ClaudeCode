// script.txt -> public/<reel>/vo.mp3 + words.json (start/end of every spoken word). *word* marks a key word.
// Usage: node scripts/voice.mjs <reel> [elevenlabs-voice-id]   SPEED=1.0 for a slower read
import fs from 'node:fs';
const [reel, voice = 'JBFqnCBsd6RMkjVDRZzb'] = process.argv.slice(2);
const key = process.env.ELEVENLABS_API_KEY ??
  fs.readFileSync('../../tools/instagram-dashboard/.env', 'utf8').match(/^ELEVENLABS_API_KEY\s*=\s*["']?([^"'\s]+)/m)[1];
const marked = fs.readFileSync(`reels/${reel}/script.txt`, 'utf8').trim().split(/\s+/);
const text = marked.join(' ').replaceAll('*', '');
const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice}/with-timestamps?output_format=mp3_44100_128`, {
  method: 'POST', headers: {'xi-api-key': key, 'Content-Type': 'application/json'},
  body: JSON.stringify({text, model_id: 'eleven_multilingual_v2', voice_settings: {stability: 0.4, similarity_boost: 0.8, style: 0.25, speed: Number(process.env.SPEED ?? 1.1)}}),
});
if (!r.ok) throw new Error(`ElevenLabs ${r.status}: ${await r.text()}`);
const {audio_base64, alignment: a} = await r.json();
const words = [];
let i = 0;
for (const m of marked) {
  const w = m.replaceAll('*', '');
  while (a.characters[i] === ' ') i++;
  if (a.characters.slice(i, i + w.length).join('') !== w) throw new Error(`timing mismatch at "${w}"`);
  words.push({w, key: m.includes('*'), s: a.character_start_times_seconds[i], e: a.character_end_times_seconds[i + w.length - 1]});
  i += w.length;
}
fs.mkdirSync(`public/${reel}`, {recursive: true});
fs.writeFileSync(`public/${reel}/vo.mp3`, Buffer.from(audio_base64, 'base64'));
fs.writeFileSync(`public/${reel}/words.json`, JSON.stringify(words));
console.log(words.map((x) => `${x.s.toFixed(2)} ${x.w}`).join('\n'));
