// silence — Arabic-safe silence trimming plans. Plans only; never edits media.
export function mergeSilences(segments, gapMs = 120) {
  const sorted = [...segments].map(s => ({ startMs:+s.startMs, endMs:+s.endMs }))
    .filter(s => s.endMs > s.startMs).sort((a,b) => a.startMs - b.startMs);
  const out = [];
  for (const s of sorted) {
    const last = out[out.length-1];
    if (last && s.startMs - last.endMs <= gapMs) last.endMs = Math.max(last.endMs, s.endMs);
    else out.push({ ...s });
  }
  return out;
}
/**
 * Build a keep/remove plan. Guard margins protect soft Arabic consonants
 * (breathy onsets, final ه/ح) from being clipped by aggressive trimming.
 */
export function trimPlan({ durationMs, silences = [], guardMs = 180, minSilenceMs = 700, keepHeadMs = 250, keepTailMs = 400 } = {}) {
  if (!(durationMs > 0)) throw new TypeError('durationMs must be positive');
  const merged = mergeSilences(silences);
  const remove = [];
  for (const s of merged) {
    if (s.endMs - s.startMs < minSilenceMs) continue;
    const startMs = Math.max(keepHeadMs, s.startMs + guardMs);
    const endMs = Math.min(durationMs - keepTailMs, s.endMs - guardMs);
    if (endMs > startMs) remove.push({ startMs, endMs });
  }
  const keep = []; let cursor = 0;
  for (const r of remove) { if (r.startMs > cursor) keep.push({ startMs:cursor, endMs:r.startMs }); cursor = Math.max(cursor, r.endMs); }
  if (cursor < durationMs) keep.push({ startMs:cursor, endMs:durationMs });
  const savedMs = remove.reduce((a,r) => a + (r.endMs - r.startMs), 0);
  return { keep, remove, savedMs, savedRatio: +(savedMs/durationMs).toFixed(4), outputDurationMs: durationMs - savedMs };
}
export function mapTimeThroughPlan(plan, timeMs) {
  let shift = 0;
  for (const r of plan.remove) {
    if (timeMs >= r.endMs) shift += r.endMs - r.startMs;
    else if (timeMs > r.startMs) return r.startMs - shift; // inside removed silence -> cut point
    else break;
  }
  return timeMs - shift;
}
export function remapCues(plan, cues) {
  return cues.map(c => ({ ...c, startMs: mapTimeThroughPlan(plan, c.startMs), endMs: mapTimeThroughPlan(plan, c.endMs) }))
    .filter(c => c.endMs > c.startMs);
}
