# footer spec log

Branch `task/footer` · Brief `docs/briefs/footer.md` · Issue none · Started 25 Dec 2026

This log keeps what the work changes in the specs, made from the progress file at the final checkpoint. Open code items are rows in `docs/ISSUES.md`. After the merge, the log stays as the record of what the work changed in the specs; the brief and the progress file are deleted (`AGENTS.md` Section 9, step 6).

## Kinds

| Kind | Use when |
| --- | --- |
| Reuse | An existing rule, token or component is used in a new place. Name it |
| New token | A tweak has no token step. Give the name, the value and the scale it joins (`CPT-07`) |
| New component | A part that no sheet in `component-system.md` §7 covers. Give the name per `N-01` to `N-05` |
| New rule | A behavior that no rule covers |
| Changed rule | The page needs an existing rule to change. Always a flag |

## Items

| ID | Kind | What | Code (`file:line`) | Rule or token IDs | Source | Reviewer |
| --- | --- | --- | --- | --- | --- | --- |
| FO-01 | Changed rule | The globe is smaller and stops growing at 1600, not at 1920: radius 330 / 780 / 870px, height 310 / 480 / 520px at 390 / 1440 / 1600. Its top is 62px above the bottom of the copyright line from 1280, evenly to 56px at 1600 | `src/styles/components.css:789`, `src/components/footer/globe/geometry.ts:37` | C-21, layout 3.1, LAY-02 | tajmin, 25 Dec 2026: "I want to scale down the globe slightly. it looks enormous. Probably a cap around 1600 would look nice."; "B: cap at 1600 and smaller" | Green |
| FO-02 | Changed rule | In a region turn the lines move with the land: each line is one latitude, at equal angles, one through Bangladesh. The lines are closer together near the edge of the globe. The formula for the space at height v is gone | `src/components/footer/globe/geometry.ts:110`, `src/components/footer/globe/draw.ts:19` | C-21 | tajmin, 25 Dec 2026: "B is better. I couldnt find any weird quirk with B."; "Approved" | Green |
| FO-03 | Changed rule | The moving globe is SVG, at most 30 draws a second; it was WebGL. The still picture and the moving globe come from the same drawing code | `src/components/footer/globe/renderer.ts:41`, `src/components/footer/globe/FooterGlobe.tsx:21` | C-21 | tajmin, 25 Dec 2026: "couldnt we use a svg and use a simpler apporach?"; "Approved" | Green after the fix (cap on every screen rate) |
| FO-04 | New rule | Speed on a low-cost phone: at least 24 globe draws a second, and no visible stutter when the page scrolls | `src/components/footer/globe/renderer.ts:19` | C-21 | tajmin, 25 Dec 2026: "Approved" | Green |
| FO-05 | New token | `--duration-globe-turn`: 900ms, the turn of the globe to a region and the tilt back. For the globe only. It joins the `--duration-*` tokens; the curve (cubic ease in and out) is in code | `src/styles/components.css:824`, `src/components/footer/globe/FooterGlobe.tsx:151` | C-21, CPT-07 | tajmin, 25 Dec 2026: "Approved" | Green |
| FO-06 | New rule | On a touch screen, a tap on a region link opens the page at once and does not wait for the turn | `src/components/footer/Footer.tsx:215` | C-21 | tajmin, 25 Dec 2026: "Approved" | Green |
| FO-07 | New rule | Under 600, the 6px region mark of the first list is in the page gutter, 2px from the screen edge | `src/components/footer/Footer.tsx:222` | C-21 | tajmin, 25 Dec 2026: "Approved" | Green |
| FO-08 | Changed rule | The space between two lines is given as built: 6 / 7.2 / 8.1px at Bangladesh; one drawing for each width tier, which scales with the radius | `src/components/footer/globe/geometry.ts:72` | C-21 | tajmin, 25 Dec 2026: "Keep it" | Green |
| FO-09 | New token | `--footer-globe-radius`, `--footer-globe-height`, `--space-footer-globe`, `--footer-globe-mask`, `--footer-globe-mask-ratio`, and the utilities `footer-globe` and `footer-globe-room`. The sheet had the values, but no names | `src/styles/components.css:789`, `src/styles/components.css:831` | C-21, CPT-07 | CPT-07; the values are from the C-21 sheet and FO-01 | Green |
| FO-10 | Changed rule | From 600 to 1023 the groups are two parts, not two halves: the right part is as wide as its widest content. Utilities `footer-groups` and `footer-site-list` | `src/styles/components.css:745`, `src/styles/components.css:757` | C-21, LAY-14 | tajmin, 24 Dec 2026, the approved tablet picture: "approved" | Green after the fix (named utilities) |
| FO-11 | Changed rule | Icon versions: Simple Icons 16.34.0; LinkedIn from 13.21.0, the last release that has it | `src/components/footer/SocialIcon.tsx:6` | C-21 | The code has these versions; the words in the sheet were wrong | Green |
| FO-12 | Reuse | The four `--color-footer*` tokens, `type-logo-lg`, and the focus and selection colors, built from the specs with no change | `src/styles/components.css:19`, `src/styles/typography.css:291` | COL-04, COL-06, COL-13, TYP-04 | tajmin, 25 Dec 2026: "Approve all" | Green |

## Flags

The changed rules have tajmin's decision in the Source column. The design-reviewer marked 10 of 12 items green and FO-03 and FO-10 red (25 Dec 2026); both were fixed after the review and not reviewed again. None open. tajmin decided both flags on 25 Dec 2026 ("yes"): U-64, long English names wrap to 2 lines (written into C-21); U-65, `overflow-wrap: anywhere` stays on the links until IMP-134.
