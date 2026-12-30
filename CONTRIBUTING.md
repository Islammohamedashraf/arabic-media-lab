# Contributing

Thanks for helping Arabic media tooling grow.

- Zero runtime dependencies is a hard rule; dev tooling must be justified.
- Every behaviour change needs a `node:test` case; run `npm test` before opening a PR.
- Arabic text rules: never split connected letters, bidi-isolate numbers/tokens, keep guard margins in silence plans.
- Plans, not mutations: new features should return reviewable data, not execute renders.
- Be honest about metrics (estimates labelled as estimates).
- English or Arabic issues/PRs are both welcome.
