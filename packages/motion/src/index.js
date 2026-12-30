// motion — RTL-safe Arabic kinetic typography & lower-third presets.
// Arabic letters connect: animation units are WORDS, never split letters.
export function animationUnits(text) {
  return String(text).trim().split(/\s+/).filter(Boolean);
}
export function kineticPreset(text, { staggerMs=120, durationMs=450, easing='cubic-bezier(.2,.8,.2,1)', direction='rtl' } = {}) {
  const units = animationUnits(text);
  return {
    type:'kinetic-typography', direction, unit:'word', letterSplitting:false,
    units: units.map((word,i)=>({ word, delayMs:i*staggerMs, durationMs, easing, from:{opacity:0, translateY:24}, to:{opacity:1, translateY:0} })),
    totalMs: units.length ? (units.length-1)*staggerMs + durationMs : 0,
  };
}
export function lowerThirdPreset({ name, role='', accent='#0f766e', direction='rtl' } = {}) {
  if (!name) throw new TypeError('name is required');
  return { type:'lower-third', direction, name, role, accent,
    anchor: direction==='rtl' ? 'bottom-right':'bottom-left',
    enter:{ durationMs:500, from:'translateX(24px)', to:'translateX(0)' }, holdMs:4000, exit:{ durationMs:350 } };
}
export function presetToCSS(preset, className='aml-kinetic') {
  if (preset.type !== 'kinetic-typography') throw new TypeError('presetToCSS supports kinetic presets');
  return `.${className}{direction:${preset.direction};display:flex;flex-wrap:wrap;gap:.35em}
.${className} .unit{display:inline-block;opacity:0;animation:aml-rise ${preset.units[0]?.durationMs||450}ms ${preset.units[0]?.easing||'ease'} forwards}
@keyframes aml-rise{from{opacity:0;transform:translateY(24px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion: reduce){.${className} .unit{animation:none;opacity:1}}`;
}
export function presetToHTML(preset, className='aml-kinetic') {
  const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const spans = preset.units.map(u=>`<span class="unit" style="animation-delay:${u.delayMs}ms">${esc(u.word)}</span>`).join(' ');
  return `<div class="${className}" dir="${preset.direction}" lang="ar">${spans}</div>`;
}
