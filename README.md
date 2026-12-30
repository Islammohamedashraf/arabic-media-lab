# Arabic Media Lab 🎬

![CI](https://github.com/Islammohamedashraf/arabic-media-lab/actions/workflows/ci.yml/badge.svg)
![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)
![Zero dependencies](https://img.shields.io/badge/dependencies-0-blue.svg)
![Node >=18](https://img.shields.io/badge/node-%3E%3D18-brightgreen.svg)

**Arabic-first media intelligence for audio, video, motion and editing — the pre-publish QA layer Arabic creators were missing.**

Not another video editor. Arabic Media Lab checks and plans the things generic tools get wrong for Arabic: RTL captions that break, numbers that flip, silence trims that clip soft consonants, loudness that fails platform targets, and kinetic typography that splits connected letters.

## Quick start

```bash
npm test
node bin/medialab.js demo
node bin/medialab.js doctor examples/sample.json
```

```js
import { doctor } from './src/index.js';
const report = doctor({
  durationMs: 60000,
  cues: [{ startMs: 0, endMs: 2400, text: 'أهلًا بكم في حلقة اليوم' }],
  silences: [{ startMs: 10000, endMs: 15000 }],
  integratedLufs: -14.2, truePeakDb: -1.5,
  cutsMs: [20000, 40000],
});
console.log(report.score, report.summary); // scored EN/AR report
```

## Packages

| Package | What it does |
|---|---|
| `captions-rtl` | SRT/VTT parse, Arabic line splitting, bidi number isolation, overlap/gap/reading-speed checks, ASS export with WrapStyle 2 |
| `silence` | Silence merging and Arabic-safe trim plans with guard margins; cue remapping after cuts |
| `loudness` | RMS/peak analysis from sample arrays, -14/-16/-23 LUFS target checks, true-peak warnings |
| `scenes` | Scene cuts → chapters, contact-sheet timestamp plans, thumbnail candidate scoring |
| `timeline` | JSON edit description → validated FFmpeg command **plans** (never executes) |
| `motion` | RTL kinetic typography & lower-third presets; animation units are words, never split letters |

## Design principles

- **Zero dependencies**, ESM, Node ≥ 18. FFmpeg is planned around, never bundled.
- **Plans, not mutations**: trim/timeline outputs are reviewable data; a human runs the render.
- **Arabic correctness first**: connected letters are never split, numbers are bidi-isolated, guard margins protect soft consonants.
- **Honest metrics**: loudness here is an RMS-based estimate, not certified BS.1770 gating — labelled as such.

## العربية

**مختبر الوسائط العربية** — طبقة فحص ما قبل النشر للمحتوى العربي: ترجمة RTL سليمة، قص صمت آمن لا يأكل الحروف الخفيفة، فحص مستوى الصوت لأهداف المنصات، فصول وصور مصغرة من قطع المشاهد، خطط مونتاج FFmpeg قابلة للمراجعة، وموشن عربي يحترم اتصال الحروف. صفر تبعيات، وتقارير عربية/إنجليزية بدرجة جاهزية للنشر.

## Roadmap

See [docs/roadmap.md](docs/roadmap.md). Starter tasks: [docs/good-first-issues.md](docs/good-first-issues.md).

## License

MIT © Islam Shaaban
