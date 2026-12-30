import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { doctor, sampleInput, captions, silence, loudness, scenes, timeline, motion } from '../src/index.js';

const SRT = `1\n00:00:00,000 --> 00:00:02,400\nأهلًا بكم 123\n\n2\n00:00:02,600 --> 00:00:05,200\nالحلقة الثانية\n`;
test('parseSRT cues', () => { const c = captions.parseSRT(SRT); assert.equal(c.length,2); assert.equal(c[0].endMs,2400); });
test('parseVTT cues', () => { const c = captions.parseVTT('WEBVTT\n\n00:00.000 --> 00:02.000\nسلام\n'); assert.equal(c[0].endMs,2000); });
test('parseCaptions auto-detects vtt', () => assert.equal(captions.parseCaptions('WEBVTT\n\n00:00.000 --> 00:01.500\nأ\n')[0].endMs,1500));
test('isolateNumbers wraps digits', () => assert.match(captions.isolateNumbers('الأبعاد 1701×1278'), /\u20661701×1278\u2069/));
test('splitArabicLines respects width', () => { const l = captions.splitArabicLines('كلمة '.repeat(20).trim(), 20); assert.ok(l.every(x=>[...x].length<=20)); assert.ok(l.length>2); });
test('readingSpeed computes cps', () => assert.equal(captions.readingSpeed({startMs:0,endMs:1000,text:'1234567890'}),10));
test('checkTimings flags overlap', () => assert.ok(captions.checkTimings([{startMs:0,endMs:2000,text:'أ'},{startMs:1500,endMs:3500,text:'ب'}]).some(i=>i.code==='OVERLAP')));
test('checkTimings flags fast', () => assert.ok(captions.checkTimings([{startMs:0,endMs:1000,text:'ك'.repeat(40)}]).some(i=>i.code==='TOO_FAST')));
test('checkTimings clean passes', () => assert.equal(captions.checkTimings(captions.parseSRT(SRT)).length,0));
test('dialect fixture covers Egyptian, Levantine and Gulf cues with clean timings', () => {
  const { cues, durationMs } = JSON.parse(readFileSync(new URL('../examples/dialect-captions.json', import.meta.url), 'utf8'));
  assert.deepEqual(cues.map(c => c.dialect), ['egyptian', 'egyptian', 'levantine', 'levantine', 'gulf', 'gulf']);
  assert.ok(cues.every(c => c.endMs <= durationMs));
  assert.deepEqual(captions.checkTimings(cues), []);
  for (const cue of cues) {
    const lines = captions.splitArabicLines(cue.text, 20);
    assert.ok(lines.every(line => [...line].length <= 20));
    assert.equal(lines.join(' '), cue.text);
  }
});
test('dialect fixture preserves text, cue times and isolates mixed-direction tokens in ASS', () => {
  const { cues } = JSON.parse(readFileSync(new URL('../examples/dialect-captions.json', import.meta.url), 'utf8'));
  const original = cues.map(c => ({ ...c }));
  const ass = captions.toASS(cues);
  assert.match(ass, /WrapStyle: 2/);
  const rows = ass.split('\n').filter(line => line.startsWith('Dialogue:'));
  assert.equal(rows.length, 6);
  assert.match(rows[0], /^Dialogue: 0,0:00:00\.00,0:00:02\.70,/);
  assert.match(rows[5], /^Dialogue: 0,0:00:14\.50,0:00:17\.20,/);
  assert.ok(rows[1].includes('\u206612:30\u2069'));
  assert.ok(rows[3].includes('\u20661080x1920\u2069'));
  assert.ok(rows[5].includes('\u206650%\u2069'));
  for (let i = 0; i < cues.length; i++) {
    const text = rows[i].split(',').slice(9).join(',').replace(/\\N/g, ' ').replace(/\\,/g, ',').replace(/[\u2066\u2069]/g, '');
    assert.equal(text, cues[i].text);
  }
  assert.deepEqual(cues, original);
});
test('toASS has WrapStyle 2 and dialogue', () => { const a = captions.toASS(captions.parseSRT(SRT)); assert.match(a,/WrapStyle: 2/); assert.match(a,/Dialogue:/); });
test('mergeSilences merges close', () => assert.equal(silence.mergeSilences([{startMs:0,endMs:1000},{startMs:1100,endMs:2000}]).length,1));
test('mergeSilences keeps far', () => assert.equal(silence.mergeSilences([{startMs:0,endMs:1000},{startMs:5000,endMs:6000}]).length,2));
test('trimPlan guard margins', () => { const p = silence.trimPlan({durationMs:60000,silences:[{startMs:10000,endMs:15000}]}); assert.equal(p.remove[0].startMs,10180); assert.equal(p.remove[0].endMs,14820); });
test('trimPlan ignores short silence', () => assert.equal(silence.trimPlan({durationMs:60000,silences:[{startMs:10000,endMs:10300}]}).savedMs,0));
test('trimPlan keep covers output', () => { const p=silence.trimPlan({durationMs:60000,silences:[{startMs:10000,endMs:15000}]}); assert.equal(p.keep.reduce((a,k)=>a+k.endMs-k.startMs,0),p.outputDurationMs); });
test('mapTimeThroughPlan shifts', () => { const p=silence.trimPlan({durationMs:60000,silences:[{startMs:10000,endMs:15000}]}); assert.equal(silence.mapTimeThroughPlan(p,20000),20000-p.savedMs); });
test('remapCues after trim', () => { const p=silence.trimPlan({durationMs:60000,silences:[{startMs:10000,endMs:15000}]}); assert.equal(silence.remapCues(p,[{startMs:20000,endMs:22000,text:'أ'}])[0].startMs,20000-p.savedMs); });
test('analyzeSamples sine-ish', () => { const s=Array.from({length:4800},(_,i)=>0.5*Math.sin(i/10)); const a=loudness.analyzeSamples(s); assert.ok(a.peakDb<0&&a.peakDb>-7); assert.equal(a.durationMs,100); });
test('analyzeSamples clipping', () => assert.equal(loudness.analyzeSamples([1,-1,0.5]).clippedSamples,2));
test('checkLoudness youtube ok', () => assert.equal(loudness.checkLoudness({integratedLufs:-14.2,truePeakDb:-1.5},'youtube').ok,true));
test('checkLoudness quiet + peak risk', () => { const r=loudness.checkLoudness({integratedLufs:-20,truePeakDb:-0.2},'podcast'); assert.ok(r.issues.some(i=>i.code==='TOO_QUIET')); assert.ok(r.issues.some(i=>i.code==='TRUE_PEAK_RISK')); });
test('normalizeGainDb respects peak', () => assert.ok(loudness.normalizeGainDb({approxLufs:-30,peakDb:-2},-14)<=1));
test('cutsToChapters', () => { const ch=scenes.cutsToChapters([20000,40000],60000,['أ','ب','ج']); assert.equal(ch.length,3); assert.equal(ch[2].endMs,60000); });
test('contactSheetPlan count+order', () => { const p=scenes.contactSheetPlan(60000,12); assert.equal(p.length,12); assert.ok(p[0]<p[11]); });
test('scoreFrame prefers sharp', () => assert.ok(scenes.scoreFrame({sharpness:1,contrast:1})>scenes.scoreFrame({sharpness:0,contrast:0})));
test('thumbnailCandidates spacing', () => { const f=[0,1000,20000,40000].map(t=>({timeMs:t,sharpness:1,contrast:1})); const p=scenes.thumbnailCandidates(f,{count:3}); assert.ok(p.every((x,i)=>i===0||x.timeMs-p[i-1].timeMs>=5000)); });
test('longestScene', () => assert.equal(scenes.longestScene([10000],60000).endMs,60000));
test('validateTimeline errors', () => assert.equal(timeline.validateTimeline({clips:[]}).ok,false));
test('ffmpegPlan never executes', () => { const p=timeline.ffmpegPlan({clips:[{input:'a.mp4',startMs:0,endMs:5000}],output:'out.mp4',loudnessTarget:-14}); assert.equal(p.executed,false); assert.match(p.commands.join('\n'),/loudnorm/); });
test('ffmpegPlan quotes spaces', () => assert.match(timeline.ffmpegPlan({clips:[{input:'my file.mp4',endMs:1000}]}).commands[0],/'my file\.mp4'/));
test('timelineDurationMs', () => assert.equal(timeline.timelineDurationMs({clips:[{endMs:5000},{startMs:1000,endMs:4000}]}),8000));
test('kinetic units are words', () => { const p=motion.kineticPreset('سلام يا عالم'); assert.equal(p.units.length,3); assert.equal(p.letterSplitting,false); });
test('kinetic stagger total', () => assert.equal(motion.kineticPreset('أ ب ج',{staggerMs:100,durationMs:400}).totalMs,600));
test('lowerThird rtl anchor', () => assert.equal(motion.lowerThirdPreset({name:'إسلام',role:'مقدم'}).anchor,'bottom-right'));
test('preset CSS reduced motion', () => assert.match(motion.presetToCSS(motion.kineticPreset('سلام عالم')),/prefers-reduced-motion/));
test('preset HTML escapes + dir', () => { const h=motion.presetToHTML(motion.kineticPreset('<b> سلام')); assert.match(h,/dir="rtl"/); assert.doesNotMatch(h,/<b>/); });
test('doctor sample scores high', () => { const r=doctor(sampleInput); assert.ok(r.score>=75); assert.equal(r.chapters.length,3); });
test('doctor flags problems ar+en', () => { const r=doctor({durationMs:60000,cues:[{startMs:0,endMs:1000,text:'ك'.repeat(50)}],integratedLufs:-25,truePeakDb:0}); assert.ok(r.issues.length>=2); assert.ok(r.issues.every(i=>i.messageAr)); assert.ok(r.score<100); });
test('doctor clean ready', () => assert.equal(doctor({durationMs:60000,cues:sampleInput.cues,integratedLufs:-14,truePeakDb:-2}).summary.en,'Ready to publish'));
