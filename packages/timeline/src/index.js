// timeline — JSON edit descriptions validated into FFmpeg command *plans*.
// This package never executes anything; a human reviews the plan first.
const q = s => `'${String(s).replace(/'/g, `'\\''`)}'`;
const sec = ms => (ms/1000).toFixed(3);
export function validateTimeline(tl) {
  const errors = [];
  if (!tl || !Array.isArray(tl.clips) || !tl.clips.length) errors.push('clips must be a non-empty array');
  (tl?.clips || []).forEach((c,i) => {
    if (!c.input) errors.push(`clips[${i}].input is required`);
    if (!(c.endMs > (c.startMs ?? 0))) errors.push(`clips[${i}] endMs must exceed startMs`);
  });
  if (tl?.output && !/\.(mp4|mov|mkv|webm)$/i.test(tl.output)) errors.push('output must end in mp4/mov/mkv/webm');
  return { ok: errors.length===0, errors };
}
export function ffmpegPlan(tl) {
  const v = validateTimeline(tl);
  if (!v.ok) throw new TypeError('Invalid timeline: ' + v.errors.join('; '));
  const commands = [];
  const parts = tl.clips.map((c,i) => `part-${i}.mp4`);
  tl.clips.forEach((c,i) => {
    commands.push(`ffmpeg -ss ${sec(c.startMs??0)} -to ${sec(c.endMs)} -i ${q(c.input)} -c:v libx264 -c:a aac ${q(parts[i])}`);
  });
  const list = parts.map(p => `file ${q(p)}`).join('\n');
  let filter = '';
  if (tl.loudnessTarget) filter += `loudnorm=I=${tl.loudnessTarget}:TP=-1:LRA=11`;
  if (tl.captionsAss) filter += `${filter?',':''}ass=${q(tl.captionsAss)}`;
  commands.push(`printf '%s\\n' ${parts.map(p=>q(`file '${p}'`)).join(' ')} > concat.txt`);
  commands.push(`ffmpeg -f concat -safe 0 -i concat.txt ${filter?`-af ${q(filter)} `:''}-c:v libx264 -c:a aac ${q(tl.output||'output.mp4')}`);
  return { commands, concatList:list, output: tl.output||'output.mp4', executed:false };
}
export function timelineDurationMs(tl) {
  return (tl.clips||[]).reduce((a,c)=>a+(c.endMs-(c.startMs??0)),0);
}
