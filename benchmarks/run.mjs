import { readFileSync } from 'node:fs';
import { captions, silence, loudness } from '../src/index.js';
const f = JSON.parse(readFileSync(new URL('./fixtures.json', import.meta.url)));
const cues = Array.from({length:f.cueCount},(_,i)=>({startMs:i*1800,endMs:i*1800+1500,text:'ترجمة عربية للقياس 123'}));
const sils = Array.from({length:f.silenceCount},(_,i)=>({startMs:i*7000,endMs:i*7000+2000}));
const samples = Array.from({length:f.sampleCount},(_,i)=>0.4*Math.sin(i/20));
for (const [name, fn] of [
  ['checkTimings', () => captions.checkTimings(cues)],
  ['trimPlan', () => silence.trimPlan({durationMs:f.durationMs, silences:sils})],
  ['analyzeSamples', () => loudness.analyzeSamples(samples)],
]) { const t=performance.now(); fn(); console.log(name, (performance.now()-t).toFixed(1)+'ms'); }
