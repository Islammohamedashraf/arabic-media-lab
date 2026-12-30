import { doctor, sampleInput, captions, motion } from '../src/index.js';
console.log('Doctor:', doctor(sampleInput).score, doctor(sampleInput).summary);
console.log(captions.toASS(sampleInput.cues).split('\n').slice(-3).join('\n'));
console.log(motion.presetToHTML(motion.kineticPreset('المونتاج العربي أجمل')));
