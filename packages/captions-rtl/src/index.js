// captions-rtl — Arabic-first subtitle parsing, QA and ASS export. Zero dependencies.
const LRI = '\u2066', PDI = '\u2069';
export function isolateNumbers(text) {
  return String(text).replace(/(?<![\u2066])(\d+(?:[.,:×x/-]\d+)*%?)/g, `${LRI}$1${PDI}`);
}
function tsToMs(ts) {
  const m = String(ts).trim().replace(',', '.').match(/(?:(\d+):)?(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?/);
  if (!m) return NaN;
  return ((+ (m[1]||0))*3600 + (+m[2])*60 + (+m[3]))*1000 + (+((m[4]||'0').padEnd(3,'0')));
}
export function parseSRT(text) {
  const cues = [];
  for (const block of String(text).replace(/\r\n/g,'\n').split(/\n\n+/)) {
    const lines = block.trim().split('\n').filter(Boolean);
    const ti = lines.findIndex(l => l.includes('-->'));
    if (ti < 0) continue;
    const [a,b] = lines[ti].split('-->');
    cues.push({ startMs: tsToMs(a), endMs: tsToMs(b), text: lines.slice(ti+1).join('\n') });
  }
  return cues;
}
export function parseVTT(text) {
  const body = String(text).replace(/\r\n/g,'\n').replace(/^WEBVTT[^\n]*\n/, '');
  return parseSRT(body.replace(/(\d{2}:\d{2})\.(\d{3})/g, '00:$1.$2'));
}
export function parseCaptions(text, format) {
  const f = format || (/^\s*WEBVTT/.test(text) ? 'vtt' : 'srt');
  return f === 'vtt' ? parseVTT(text) : parseSRT(text);
}
export function splitArabicLines(text, maxChars = 42) {
  const words = String(text).replace(/\s+/g,' ').trim().split(' ').filter(Boolean);
  const lines = []; let cur = '';
  for (const w of words) {
    if (!cur) cur = w;
    else if ([...cur].length + 1 + [...w].length <= maxChars) cur += ' ' + w;
    else { lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  return lines;
}
export function readingSpeed(cue) {
  const secs = (cue.endMs - cue.startMs) / 1000;
  const chars = [...String(cue.text).replace(/\s/g,'')].length;
  return secs > 0 ? chars / secs : Infinity;
}
export function checkTimings(cues, { minGapMs = 80, maxCps = 20, minDurationMs = 800, maxLines = 2, maxCharsPerLine = 42 } = {}) {
  const issues = [];
  const sorted = [...cues].sort((a,b) => a.startMs - b.startMs);
  sorted.forEach((cue, i) => {
    if (!(cue.endMs > cue.startMs)) issues.push({ code:'BAD_RANGE', index:i, message:'Cue end must be after start' });
    if (cue.endMs - cue.startMs < minDurationMs) issues.push({ code:'TOO_SHORT', index:i, message:`Cue shorter than ${minDurationMs}ms` });
    const cps = readingSpeed(cue);
    if (cps > maxCps) issues.push({ code:'TOO_FAST', index:i, cps:+cps.toFixed(1), message:`Reading speed ${cps.toFixed(1)} cps exceeds ${maxCps}` });
    const lines = splitArabicLines(cue.text, maxCharsPerLine);
    if (lines.length > maxLines) issues.push({ code:'TOO_MANY_LINES', index:i, lines:lines.length, message:`Needs ${lines.length} lines (max ${maxLines})` });
    const next = sorted[i+1];
    if (next) {
      if (next.startMs < cue.endMs) issues.push({ code:'OVERLAP', index:i, message:'Cue overlaps the next cue' });
      else if (next.startMs - cue.endMs < minGapMs) issues.push({ code:'GAP_TOO_SMALL', index:i, gapMs:next.startMs-cue.endMs, message:`Gap below ${minGapMs}ms` });
    }
  });
  return issues;
}
function assTime(ms) {
  const cs = Math.round(ms/10), h = Math.floor(cs/360000), m = Math.floor(cs%360000/6000), s = Math.floor(cs%6000/100), c = cs%100;
  return `${h}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}.${String(c).padStart(2,'0')}`;
}
export function toASS(cues, { font='Noto Sans Arabic', fontSize=48, playResX=1920, playResY=1080, maxCharsPerLine=42 } = {}) {
  const head = `[Script Info]\nTitle: Arabic Media Lab captions\nScriptType: v4.00+\nWrapStyle: 2\nPlayResX: ${playResX}\nPlayResY: ${playResY}\n\n[V4+ Styles]\nFormat: Name, Fontname, Fontsize, PrimaryColour, OutlineColour, BackColour, Bold, Alignment, MarginL, MarginR, MarginV, Encoding\nStyle: Default,${font},${fontSize},&H00FFFFFF,&H00000000,&H64000000,0,2,60,60,48,1\n\n[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n`;
  const rows = cues.map(c => {
    const text = splitArabicLines(isolateNumbers(c.text), maxCharsPerLine).join('\\N').replace(/,/g,'\\,');
    return `Dialogue: 0,${assTime(c.startMs)},${assTime(c.endMs)},Default,,0,0,0,,${text}`;
  });
  return head + rows.join('\n') + '\n';
}
