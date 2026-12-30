// Arabic Media Lab — integration layer: one pre-publish doctor over all packages.
import * as captions from '../packages/captions-rtl/src/index.js';
import * as silence from '../packages/silence/src/index.js';
import * as loudness from '../packages/loudness/src/index.js';
import * as scenes from '../packages/scenes/src/index.js';
import * as timeline from '../packages/timeline/src/index.js';
import * as motion from '../packages/motion/src/index.js';
export { captions, silence, loudness, scenes, timeline, motion };

const AR = {
  OVERLAP:'ترجمة متداخلة مع اللي بعدها', TOO_FAST:'سرعة قراءة الترجمة عالية',
  TOO_SHORT:'مدة الترجمة قصيرة', GAP_TOO_SMALL:'الفجوة بين الترجمات صغيرة',
  TOO_MANY_LINES:'الترجمة تحتاج أسطرًا أكثر من المسموح', BAD_RANGE:'توقيت ترجمة غير صالح',
  TOO_LOUD:'الصوت أعلى من الهدف', TOO_QUIET:'الصوت أهدأ من الهدف',
  TRUE_PEAK_RISK:'قمة الصوت قد تتشوه بعد ضغط المنصة',
  LONG_SILENCE:'صمت طويل قابل للقص الآمن', NO_CHAPTERS:'لا فصول — فكّر في علامات فصول',
};
/**
 * doctor({ cues, durationMs, silences, integratedLufs, truePeakDb, cutsMs, target })
 * Returns a scored EN/AR pre-publish report. Pure function; edits nothing.
 */
export function doctor(input = {}) {
  const issues = [];
  const cues = input.cues || (input.captionText ? captions.parseCaptions(input.captionText, input.captionFormat) : []);
  if (cues.length) issues.push(...captions.checkTimings(cues, input.captionOptions).map(i => ({ area:'captions', ...i })));
  let trim = null;
  if (input.durationMs && input.silences?.length) {
    trim = silence.trimPlan({ durationMs: input.durationMs, silences: input.silences, ...(input.silenceOptions||{}) });
    if (trim.savedMs >= 3000) issues.push({ area:'silence', code:'LONG_SILENCE', savedMs:trim.savedMs, message:`${(trim.savedMs/1000).toFixed(1)}s of silence can be trimmed safely` });
  }
  let loud = null;
  if (input.integratedLufs !== undefined) {
    loud = loudness.checkLoudness({ integratedLufs: input.integratedLufs, truePeakDb: input.truePeakDb ?? -3 }, input.target ?? 'youtube');
    issues.push(...loud.issues.map(i => ({ area:'loudness', ...i })));
  }
  let chapters = [];
  if (input.durationMs) {
    chapters = scenes.cutsToChapters(input.cutsMs || [], input.durationMs, input.chapterTitles || []);
    if (input.durationMs > 300000 && chapters.length < 2) issues.push({ area:'scenes', code:'NO_CHAPTERS', message:'Long video without chapters' });
  }
  const penalty = issues.reduce((a,i) => a + (i.code==='OVERLAP'||i.code==='TRUE_PEAK_RISK' ? 12 : 6), 0);
  const score = Math.max(0, 100 - penalty);
  return {
    score, grade: score>=90?'A':score>=75?'B':score>=60?'C':'D', ok: score>=75,
    issues: issues.map(i => ({ ...i, messageAr: AR[i.code] || i.message })),
    summary: { en: issues.length ? `${issues.length} issue(s) before publishing` : 'Ready to publish',
               ar: issues.length ? `${issues.length} ملحوظة قبل النشر` : 'جاهز للنشر' },
    trim, loudness: loud, chapters,
  };
}
export const sampleInput = {
  durationMs: 60000,
  cues: [
    { startMs:0, endMs:2400, text:'أهلًا بكم في حلقة اليوم عن المونتاج' },
    { startMs:2600, endMs:5200, text:'سنتكلم عن الصوت والترجمة العربية' },
  ],
  silences: [{ startMs:10000, endMs:15000 }],
  integratedLufs: -14.2, truePeakDb: -1.5,
  cutsMs: [20000, 40000], chapterTitles: ['المقدمة','الصوت','الترجمة'],
};
