# Architecture

Six zero-dependency ESM packages under `packages/`, composed by `src/index.js`:

- `captions-rtl` — subtitle parse/QA/ASS. Pure text in, issues/data out.
- `silence` — segment math; trim plans + time remapping for captions after cuts.
- `loudness` — sample-array analysis and target guidance (RMS estimate, labelled).
- `scenes` — cut lists to chapters/contact sheets/thumbnail candidates.
- `timeline` — validated JSON edits to FFmpeg command strings. Never executes.
- `motion` — word-unit RTL animation presets as JSON/CSS/HTML.

`doctor()` in the root composes caption, silence, loudness and scene checks into
one scored EN/AR pre-publish report. The CLI (`bin/medialab.js`) is a thin shell
over `doctor()` for demo/sample JSON. No package performs I/O except the CLI
reading its input file; rendering stays with the user's FFmpeg.
