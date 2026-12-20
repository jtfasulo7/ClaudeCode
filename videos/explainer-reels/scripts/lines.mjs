// Prints when each sentence is spoken: node scripts/lines.mjs <reel>
import fs from 'node:fs';
let l = [];
for (const x of JSON.parse(fs.readFileSync(`public/${process.argv[2]}/words.json`, 'utf8'))) { l.push(x); if (/[.?!]$/.test(x.w)) { console.log(`${l[0].s.toFixed(2)}-${x.e.toFixed(2)}  ${l.map((y) => y.w).join(' ')}`); l = []; } }
