# footer brief

Branch `task/footer` (from `dev` 6b4bddb; the specs are in commit 3eaa9e5) · Component C-21 · Started 25 December 2026

**Goal.** Build the final Footer in place of the provisional one: three link groups, the large logo, the social links, the copyright line and the globe.

**Where.** Every page. `src/components/footer/`, `src/styles/typography.css`, `src/styles/components.css`, `src/i18n/bn.ts`, `src/i18n/en.ts`.

**Source of the values.** The C-21 sheet in `component-system.md` and nothing else. The pictures and the first drawing code are outside the repository.

**Rules.** COL-03, COL-04, COL-06, COL-13 (Footer exceptions), TYP-04, CPT-04, CPT-07, CPT-13, LAY-02, LAY-14, LAY-17, LAY-20, LAY-21; DR-278, DR-332, DR-502 to DR-509.

**Checkpoints.**

1. The Footer without motion: tokens, `type-logo-lg`, the three groups, the copyright line and a still globe, at every width, in both themes and both languages.
2. The globe spins: SVG (first built in WebGL; tajmin chose SVG on 25 December 2026), only while the Footer is on the screen, still with reduced motion and with no JavaScript.
3. A region link turns the globe to its region. Speed test on tajmin's phone.
4. Final (`/checkpoint`): checks, spec log, reviewer, STATUS, ISSUES.

**Notes for the globe.**

- No new dependency: plain SVG.
- The still globe is a static file used as a CSS mask, so that its color comes from `--color-footer-muted` in both themes. It also shows with no JavaScript.
- The size comes from the width of the Footer (container units), not from `vw` (LAY-02).
- Load the globe code only when the Footer is near the screen.

**Test files.** Change: `src/components/footer/footer.test.tsx`, `tests/e2e/footer.spec.ts`. Existing cover: `tests/e2e/motion.spec.ts`, `tests/e2e/header.spec.ts`, `tests/e2e/page.spec.ts`, `tests/e2e/smoke.spec.ts`. The token CSS and the string tables change, so the final checkpoint runs the full Chromium e2e.
