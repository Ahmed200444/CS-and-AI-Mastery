# Main Version v5.94.0

Build date: 2026-12-12

## Recruiter polish v7 (visual layer)

Baseline: v5.93.0 (production deploy of commit 294c9ca). Visual and motion changes only; no course, lesson, route, id, script order of earlier layers or stored progress key was changed.

### Added
- `assets/recruiter-polish-v7.css` and `assets/recruiter-polish-v7.js`, loaded once on the home page and every course page, after pro-polish-v6.
- `scripts/inject-recruiter-polish-v7.cjs` (idempotent) and `tests/recruiter-polish-v7-contract.test.cjs`, wired into the Netlify build and `npm test`.

### Changed (visual)
- Dashboard hero: soft grid and slow-moving colour glow behind the title; the duplicate "PYTHON READY" badge that covered line 1 of the code card is hidden; typing caret and pulsing "ready" dot on the code card; gentle tilt on hover (fine pointers only).
- Dashboard cards: cursor spotlight, accent border on hover, animated accent line on stat tiles, icon lift, gradient primary buttons, brand rule under section titles.
- Quick-tools dock: gradient Tutor button, quieter GitHub status (hidden on phones; the GitHub link stays).
- Course pages: fade-in, accent rail on the active lesson in Course contents, small icon and pill motion, pressed state on buttons.
- Balanced headings, tabular numbers, themed scrollbars and selection colour.
- All motion uses transform/opacity and stops under prefers-reduced-motion.
