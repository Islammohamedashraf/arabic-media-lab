// loudness — sample-array level analysis and publish-target guidance.
// Note: RMS-based estimate, not a certified BS.1770 gated LUFS measurement.
const toDb = x => x > 0 ? 20*Math.log10(x) : -Infinity;
export function analyzeSamples(samples, { sampleRate = 48000 } = {}) {
  const data = Array.from(samples, Number);
  if (!data.length) throw new TypeError('samples must be non-empty');
  let sumSq = 0, peak = 0, clipped = 0;
  for (const v of data) { const a = Math.abs(v); sumSq += v*v; if (a > peak) peak = a; if (a >= 0.999) clipped++; }
  const rms = Math.sqrt(sumSq/data.length);
  const rmsDb = toDb(rms), peakDb = toDb(peak);
  return {
    samples: data.length, durationMs: Math.round(data.length/sampleRate*1000),
    rmsDb:+rmsDb.toFixed(2), peakDb:+peakDb.toFixed(2),
    crestDb:+(peakDb-rmsDb).toFixed(2),
    approxLufs:+(rmsDb - 0.691).toFixed(2),
    clippedSamples: clipped,
  };
}
export const TARGETS = { youtube:-14, podcast:-16, broadcast:-23, social:-14 };
export function checkLoudness({ integratedLufs, truePeakDb }, target = -14) {
  const t = typeof target === 'string' ? TARGETS[target] : target;
  if (t === undefined) throw new TypeError(`Unknown target: ${target}`);
  const issues = [];
  const delta = +(integratedLufs - t).toFixed(2);
  if (Math.abs(delta) > 1) issues.push({ code: delta > 0 ? 'TOO_LOUD':'TOO_QUIET', deltaDb:delta, message:`${Math.abs(delta)} LU ${delta>0?'above':'below'} target ${t} LUFS` });
  if (truePeakDb > -1) issues.push({ code:'TRUE_PEAK_RISK', truePeakDb, message:'True peak above -1 dBTP may clip after platform encoding' });
  return { targetLufs:t, deltaDb:delta, gainDb:-delta, ok:issues.length===0, issues };
}
export function normalizeGainDb(analysis, target = -14) {
  const t = typeof target === 'string' ? TARGETS[target] : target;
  const gain = t - analysis.approxLufs;
  const headroom = -1 - analysis.peakDb;
  return +Math.min(gain, headroom).toFixed(2); // never push peak past -1 dB
}
