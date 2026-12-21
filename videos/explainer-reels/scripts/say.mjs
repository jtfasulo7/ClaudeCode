// One spoken line, for films with characters: node scripts/say.mjs <out.mp3> <elevenlabs-voice-id> "<text>" [stability]
import fs from 'node:fs';
const [out, voice, text, stab = '0.45'] = process.argv.slice(2);
const key = process.env.ELEVENLABS_API_KEY ?? fs.readFileSync('../../tools/instagram-dashboard/.env', 'utf8').match(/^ELEVENLABS_API_KEY\s*=\s*["']?([^"'\s]+)/m)[1];
const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice}?output_format=mp3_44100_128`, {
  method: 'POST', headers: {'xi-api-key': key, 'Content-Type': 'application/json'},
  body: JSON.stringify({text, model_id: 'eleven_multilingual_v2', voice_settings: {stability: Number(stab), similarity_boost: 0.8, style: 0.3}}),
});
if (!r.ok) { console.error(out, r.status, (await r.text()).slice(0, 200)); process.exit(1); }
fs.writeFileSync(out, Buffer.from(await r.arrayBuffer())); console.log('saved', out);
