import { captions } from '../src/index.js';

// One duration per whole word, in centiseconds. Keep words in reading order.
const cues = [
  { startMs: 0, endMs: 2400, text: 'أهلًا بكم اليوم', durations: [60, 80, 100] },
  { startMs: 2600, endMs: 4700, text: 'الحلقة رقم 123', durations: [90, 50, 70] },
];

// The last style field is Encoding. Use libass's automatic base direction
// so that adding timing tags doesn't lay the Arabic words out left to right.
let ass = captions.toASS(cues).replace(/^(Style: .+,)1$/m, '$1-1');
for (const cue of cues) {
  // These short, distinct lines each fit in one event. Add tags *after*
  // export so number isolation affects "123" but not the timing commands.
  const plain = captions.isolateNumbers(cue.text);
  const timed = plain.split(' ').map((word, i) => `{\\k${cue.durations[i]}}${word}`);
  ass = ass.replace(plain, '{\\2c&H888888&}' + timed.join(' '));
}
process.stdout.write(ass);
