// scenes — chapters, contact sheets and thumbnail candidates from cut lists.
export function cutsToChapters(cutsMs, durationMs, titles = []) {
  const points = [0, ...cutsMs.filter(c => c > 0 && c < durationMs)].sort((a,b)=>a-b);
  const unique = [...new Set(points)];
  return unique.map((startMs,i) => ({
    index:i, startMs, endMs: unique[i+1] ?? durationMs,
    title: titles[i] || `Chapter ${i+1}`,
  }));
}
export function contactSheetPlan(durationMs, count = 12, { marginRatio = 0.02 } = {}) {
  if (!(durationMs > 0) || count < 1) throw new TypeError('durationMs>0 and count>=1 required');
  const margin = durationMs * marginRatio, span = durationMs - margin*2;
  return Array.from({length:count}, (_,i) => Math.round(margin + span*(count===1?0.5:i/(count-1))));
}
export function scoreFrame({ sharpness=0, brightness=0.5, contrast=0, faces=0 } = {}) {
  const brightScore = 1 - Math.min(1, Math.abs(brightness-0.55)/0.55);
  return +(sharpness*0.45 + brightScore*0.25 + contrast*0.2 + Math.min(faces,2)/2*0.1).toFixed(4);
}
export function thumbnailCandidates(frames, { count=3, minSpacingMs=5000 } = {}) {
  const scored = frames.map(f => ({ ...f, score: scoreFrame(f) })).sort((a,b)=>b.score-a.score);
  const picked = [];
  for (const f of scored) {
    if (picked.every(p => Math.abs(p.timeMs - f.timeMs) >= minSpacingMs)) picked.push(f);
    if (picked.length >= count) break;
  }
  return picked.sort((a,b)=>a.timeMs-b.timeMs);
}
export function longestScene(cutsMs, durationMs) {
  const ch = cutsToChapters(cutsMs, durationMs);
  return ch.reduce((best,c) => (c.endMs-c.startMs) > (best.endMs-best.startMs) ? c : best, ch[0]);
}
