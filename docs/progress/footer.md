# footer progress

Branch `task/footer` · Brief `docs/briefs/footer.md` · Issue none · Started 25 December 2026

This file is the memory of the work. How to keep it: `docs/progress/TEMPLATE.md`.

## Now

- State: Final checkpoint done and committed on tajmin's yes (25 Dec 2026). Not pushed
- Next step: on tajmin's word, push and open the pull request to `dev`
- Outside the repository, beside it: `../footer-source-2026-12-25/` (the reference pictures, was `docs/progress/footer-source/`) and `../footer-globe-webgl-2026-12-25/` (the WebGL version). tajmin approved to delete the WebGL copies after the merge, not before. The other folder waits for tajmin's word
- Raw-value hook: `type-logo-lg` added on tajmin's yes; not tested. tajmin denied the command that ran the check: do not run it again
- Open questions: none. F2 (U-64) and U-65 are decided: keep both as built

## Decisions

| Date | Decision | Source |
| --- | --- | --- |
| 24 Dec 2026 | The look and the layout at every width | "looks spectacular. this is final."; "approved" (tablet) |
| 24 Dec 2026 | The globe spins with no pause control | "No pause button needed. Remove that." |
| 25 Dec 2026 | Dark theme: `surface-elevated` ground, gray lines and small text | "For dark mode, i want the surface-elevated background."; "I prefer option B." |
| 25 Dec 2026 | The four color tokens, `type-logo-lg`, the focus, pressed and selected states | Decision card: "Approve all" |
| 25 Dec 2026 | Editorial team, Editorial standards, Advertise and Accessibility stay in the Footer | Decision card: "Keep all four" |
| 25 Dec 2026 | The globe grows until 1920 | Decision card: "B: grow until 1920" |
| 25 Dec 2026 | Specs committed before the build (3eaa9e5) | "ok. lets commit." |
| 25 Dec 2026 | Build the Footer now, before `/opinion`, author and search | "lets build it now." |
| 25 Dec 2026 | The brief is approved: build checkpoint 1 | Decision card: "Yes, start step 1" |
| 25 Dec 2026 | A smaller globe that stops growing at 1600. It replaces "The globe grows until 1920" (DR-509) | "I want to scale down the globe slightly. it looks enormous. Probably a cap around 1600 would look nice."; decision card: "B: cap at 1600 and smaller" |
| 25 Dec 2026 | The space between the globe lines stays as built (F6); the C-21 sheet gets the real spacing at the final checkpoint | Decision card: "Keep it" |
| 25 Dec 2026 | In a region turn the lines move with the land: each line is one latitude of the globe (demo version B). It changes DR-503 and the line spacing of C-21 | "B is better. I couldnt find any weird quirk with B." |
| 25 Dec 2026 | The globe is drawn in SVG, not WebGL. tajmin asked for the simpler way and was offered SVG if the phone ran well | "couldnt we use a svg and use a simpler apporach?"; "it runs smoothly on redmi 10c too. i didnt have issue with both opengl or svg" |
| 25 Dec 2026 | The globe in the real footer, SVG after the comparison with WebGL; the speed rule (24 draws a second, no visible stutter); a named token for the 900ms turn (F7); a tap opens the region page at once (F8); the region mark 2px from the screen edge on phones (F9); start checkpoint 4 | "Approved" |
| 25 Dec 2026 | `type-logo-lg` is an allowed class in `.claude/hooks/check-raw-values.mjs` (F4) | Decision card: "Yes, add it" |

## Log

### Checkpoint 1: the Footer with a still globe (25 Dec 2026)

Code:

- `src/components/footer/Footer.tsx`: rewritten from the C-21 sheet. Local parts `GroupTitle` and `LinkList`; prop `regions` (default `regionIds`), split in two halves, any number. The group about the site is one `ul` in reading order, which the grid cuts in 5 and 4, or in 3, 3 and 3 from 600 to 1023 (LAY-14). From 600 to 1023 the groups are one grid of three columns with subgrid, so the third list and the copyright line start on the left edge of the regions.
- `src/styles/components.css`: `--color-footer`, `--color-footer-ink`, `--color-footer-muted`, `--color-footer-hover` and the focus and selection rules (copied from component-system Section 6). New, not in the sheet by name (CPT-07): `--footer-globe-radius`, `--footer-globe-height`, `--space-footer-globe`, `--footer-globe-mask`, `--footer-globe-mask-ratio`; utilities `footer-globe` and `footer-globe-room`.
- `src/styles/typography.css`: `--type-logo-lg-size` and `type-logo-lg` (copied from typography 8.2).
- `src/i18n/bn.ts`, `en.ts`: new `footer.team`, `footer.standards`, `footer.advertise`, `footer.accessibility`. Group titles use `header.drawerNav`, `regionsSection.title`, `footer.siteNav`; links use `hero.latest`, `analysisOpinion`, `header.navRegions`, `categories`, `regions`.
- `public/footer/globe-base.svg`, `globe-sm.svg`, `globe-lg.svg`, `globe-xl.svg`: the still globe, one per breakpoint tier; a page loads one. Made by `scripts/footer-globe/still.mjs` from `globe/geometry.ts` and `globe/land.ts` (see checkpoint 2). Drawn at 390, 768, 1152 and 1440; the CSS scales by the radius.
- Tests: `footer.test.tsx` and `tests/e2e/footer.spec.ts` rewritten to the C-21 sheet. The 200% text test stays until IMP-134; the social row and the links wrap for it.

Tweak: globe size (25 Dec 2026). Changed values for the spec log; the C-21 globe table, the layout row "Top of the globe", layout 3.1 (the exception until 1920) and DR-509 follow at the final checkpoint. In `components.css`, `still.mjs` and `footer.spec.ts`:

| Value | 390 and narrower | 1440 | 1600 and wider |
| --- | --- | --- | --- |
| Radius | 330px | 780px | 870px |
| Height that shows | 310px | 480px | 520px |
| Bangladesh, below the top of the globe | 118px | 224px | 247px |
| Space between two lines, at the center | 6.5px | 8px | 8.2px |

From 1280 the globe top is 62px above the bottom of the copyright line; from 1440 to 1600 this goes evenly to 56px. Under 1280 it stays 32px below. Wider than 1600 the ground shows at both sides of the globe.

Open (flags, not decided):

- F1: "Two halves" from 600 to 1023. The approved picture has a right part as wide as the copyright line, not half. Built as the picture. The sheet needs the words (DOC).
- F2: English at 600 and 320: "Geopolitics and Diplomacy" and "Technology and Strategic Power" wrap to 2 lines (also "Editorial standards" at 320). All pictures are in Bangla. No text is cut (LAY-17).
- F3: DOC: C-21 names Simple Icons 13.21.0; `SocialIcon` uses 16.34.0, and 13.21.0 for LinkedIn only.
- F4 (decided, "Yes, add it"): the raw-value hook `.claude/hooks/check-raw-values.mjs` did not know `type-logo-lg`. `type-logo-lg` added on tajmin's yes; the hook was not tested; look at its output on the next edit of a footer file. Nothing else in the file changed.
- F5: the sheet has no names for the globe size tokens above (Section 6).
- F6 (decided, "Keep it"): between the widths of the drawings (390, 768, 1152, 1440) the space between two lines differs from the sheet: up to 24% wider at 599, 6% narrower at 1280, 9% wider from 1600. The still picture scales in its tier, and the moving globe takes the same lines, so that nothing jumps when it takes over.

### Checkpoint 2: the globe spins (25 Dec 2026)

Replaced: the WebGL parts of this entry are gone, see checkpoint 3b. The load, start and stop rules stay.

- `src/components/footer/globe/FooterGlobe.tsx` (client): the globe element. Loads `renderer.ts` when the globe is less than one screen away, starts and stops it (on the screen, tab shown), follows the size, the theme class and the reduced motion setting, and cleans up on unmount. `data-globe="live"` while the canvas shows; the still picture stays in every other case. A new canvas each time, because a canvas keeps a lost context.
- `globe/renderer.ts`: `createGlobe`, plain WebGL 1, one fragment shader, no dependency. 2 degrees a second, 30 frames a second, device pixel ratio 2 at most. Returns null with no WebGL, when the browser reports slow software drawing, or with no high precision.
- `globe/geometry.ts`: the sizes, the line formula, the tilt and the picture list, shared by the renderer and `scripts/footer-globe/still.mjs`. `globe/land.ts`: the land data (it replaces `scripts/footer-globe/land.txt`).
- `components.css`: `footer-globe` with `data-globe="live"` shows no picture and no background. No new token, no new string.
- The renderer takes the picture and the radius from the computed mask of the element, so the size has one source (the tokens).
- Tests: `tests/e2e/footer-globe.spec.ts` (new, 6 tests; they count WebGL calls, not pixels), `globe/geometry.test.ts` (new, 5 tests). `footer.spec.ts`: the color and still globe tests run with reduced motion.
- Measured on the Mac (M4), not on a low-cost phone: globe code 9.1 KB gzip (8.2 KB brotli), loaded near the Footer only; one frame 1.6ms at 390 @2x, 2.2ms at 1440 @2x; drawn in software with no graphics chip 5.4ms and 11.1ms; start-up 15ms, 19ms with the CPU slowed 6x. The CPU slowdown does not slow the graphics work.
- Compared with the still globe at 390, 599, 768, 1024, 1280, 1440 and 1920, light and dark, @2x: only the edge smoothing differs.
- Checks: `pnpm check` passes (404 unit tests; one lint warning, from `footer-source/globe_a3.js`, which is never committed). Chromium: `footer-globe`, `footer` and `motion` pass. WebKit: the 6 globe tests pass; 4 keyboard tests fail (2 in `footer.spec.ts`, 2 in `motion.spec.ts`) because WebKit skips links on Tab; the live site does the same. Not run: the full e2e.

### Checkpoint 3: a region link turns the globe (25 Dec 2026)

Replaced in part: `landField`, `regionTilt` and the `shift` uniform are gone, see checkpoint 3b. The turn, the pointer and focus rules and the mark stay.

- `globe/geometry.ts`: `View`, `REGION_VIEWS` (the 8 views of the C-21 sheet), `shortWay`, `easeInOut` (the curve of the approved draft, `globe_a3.js`).
- `globe/renderer.ts`: `Globe.face(view | null)`. A turn of 900ms from the view of that moment, the short way, then it holds and does not draw. `null` tilts back in 900ms at the same longitude, then the globe spins on from there. The lines stay in place and the land moves over them (see the tweak below). A new size of the Footer keeps the region.
- `globe/FooterGlobe.tsx`: listens on the `footer` for pointer and focus on `[data-region]`. The pointer goes before the focus; when it leaves, the globe turns back to the link with the focus. Only a visible focus (`:focus-visible`) counts, so a click does not hold the globe.
- `Footer.tsx`: `region` on the region links (`data-region`), and `Footer.regionMark` (`data-region-mark`): `size-1.5`, 8px before the label, outside the link box, so the label does not move. CSS only: it shows on hover, visible focus and press, also with reduced motion.
- No new token, string or dependency.
- Tests: `geometry.test.ts` +2, `footer.test.tsx` +1, `footer-globe.spec.ts` +5 (turn and hold, focus, quick moves, new size, reduced motion), `footer.spec.ts` +2 (the mark, bn and en).
- Checks: `pnpm check` passes (407 unit tests; the one lint warning is from `footer-source/globe_a3.js`). Chromium: `footer-globe` and `footer` 70 passed, `motion` 14 passed. Not run: the full e2e, WebKit, the raw-value hook (the files were changed from the shell, which does not start it).
- Looked at in Chromium: 1280 light bn China, 1280 dark en Americas, 1280 light en Russia, 1600 light en Oceania, 1600 dark bn Europe, 390 light bn Middle East. The globe faces the named region in each.
- Speed test: a production build with an on-screen counter, on the Wi-Fi address, port 3001. The counter is a helper outside the repository. On the Mac: 30 globe draws and 60 page frames a second. Xiaomi Redmi 10C, Brave (Chromium), measured by tajmin on 25 Dec 2026 before the tweak below: 30 s counted, globe draws average 30.0, lowest 29.5; page frames average 60.0, lowest 60.0; longest frame 17 ms. "Its ok on phone i guess. Didnt see stutter." The pass value is not approved.

Tweak from tajmin (25 Dec 2026): "on mac while hovering link the lines on the globe are a bit out of place initially".

- Reproduced on the Mac's graphics chip with a stepped clock, 1440 @1x and @2x and 1600 @2x, bn and en. Longitude, tilt and frame rate had no jump. Cause: the land has rows of half a degree and each line took the nearest row, so in a slow tilt the lines changed rows one by one: 2, 5, 11, then 26 of 70 lines in the first four frames. A coast broke up until all the lines had moved. The same on leave.
- Fix: `renderer.ts`: the line table has the rows of the first view and changes only with the size; the new uniform `shift` moves all lines by the same part of a row. `land.ts`: `landField` (new; it replaces `landPixels`), the distance to the coast, so that a coast slides from one row to the next and a small island shrinks and grows. `geometry.ts`: `regionTilt` (new): a region holds on a whole row, so the held coasts are exact. The held view can be up to half a degree of latitude from the sheet.
- The first view, the spin, the 900ms and the curve did not change.
- Tests: `geometry.test.ts` +2; `footer-globe.spec.ts` +1, "moves the land on all lines at the same time". It fails when the rows change in whole steps.
- `landField` takes 6 to 8 ms once on the Mac, when the globe loads. A frame of a turn no longer makes a new table.
- Checks after the tweak: `pnpm check` passes (409 unit tests, the same lint warning); Chromium `footer-globe` and `footer` 71 passed. The phone was not measured again.
- Frames: `footer-source/turn-before.png` and `turn-after.png` (before the hover, 67, 133 and 200ms).

### Checkpoint 3b: the lines move with the land, in SVG (25 Dec 2026)

Why: tajmin's recording showed coasts and small islands that changed in a quick move between region links. With lines that stay, a tilt makes the land jump from line to line. The recording had the first half of the row fix; the second half could not remove the jumps either.

- `globe/draw.ts` (new): `globeDrawing(sizes, frame)` gives two SVG paths, `sea(tilt)` and `land(lon, tilt)`. A line keeps its latitude and its land pieces at every tilt. The still pictures and the moving globe both use it.
- `globe/geometry.ts`: `latitudes` (new): even latitudes, one through Bangladesh, where the space between two lines in the first view is the one of the sheet. Removed: `lineHeights`, `regionTilt`. A region holds at the exact view of the sheet.
- `globe/renderer.ts`: rewritten, an SVG with two paths in `currentColor`. Same speed, 30 draws a second, turn and curve. The spin changes the land path only; a held globe draws nothing. `globe/land.ts`: `landField` removed.
- `globe/FooterGlobe.tsx`: an `svg` in place of the canvas; no theme observer and no lost context.
- `scripts/footer-globe/still.mjs` uses `draw.ts`; the 4 still pictures are made again. They stay files: inline, the picture adds 22 to 34 KB (7 to 11 KB gzip) to the HTML of every page, and a file loads once.
- Sizes: globe JavaScript 8.1 KB gzip (WebGL at checkpoint 2: 9.1 KB). Still pictures 21.8, 29.2, 30.9 and 33.2 KB (were 18.8, 27.1, 27.5 and 29.8 KB).
- Different from the approved picture: the lines get closer together to the top and side edges of the globe, in every view. tajmin saw this in the demo.
- The "6 of 440" line positions of the demo that changed: new lines that came in at the bottom edge of the picture, compared with the line next to them. Followed one by one: 0 of 434.
- Tests: `renderer.test.ts` (new, 5, with its own clock), `geometry.test.ts` (9; "keeps the land pieces of each line at every tilt" fails with lines that stay), `footer-globe.spec.ts` rewritten for the SVG.
- Checks: `pnpm check` passes (414 unit tests, the same lint warning); Chromium `footer-globe` and `footer` 70 passed. Not run: `motion`, the full e2e, WebKit.
- Looked at: 390, 768, 1280, 1440, 1600 and 1920, light and dark, bn and en, the first view and all 8 regions. The first moving frame is the still picture but for the edge smoothing (at most 0.72% of the pixels, at 1024 @1x).
- Phone: tajmin saw the demo run smoothly on the Redmi 10C, no numbers given. The real footer is at port 3001 with the counter; on the Mac 30 draws and 60 page frames a second.
- The WebGL version: `footer-source/webgl-globe-2026-12-25.tgz`, and unpacked in `../footer-globe-webgl-2026-12-25/` beside the repository. Delete both when tajmin agrees.

Decided on 25 Dec 2026 ("Approved"): F7, the turn gets the token `--duration-globe-turn`; F8, a tap opens the page at once; F9, the mark may be 2px from the edge.

### Checkpoint 4: final (25 Dec 2026)

- `--duration-globe-turn: 900ms` in `components.css`; `FooterGlobe` reads it and gives it to `createGlobe`. `tokens.test.ts` lists it beside `--duration-slide`.
- Specs: component-system 1.37, layout 2.43, agent-contract 2.34; the items are in `docs/spec-log/footer.md` (FO-01 to FO-12). F1, F3, F5 and F6 are closed there.
- Review fixes: the grids of the groups are the utilities `footer-groups` and `footer-site-list` (no arbitrary values; the same positions as before at 600, 768 and 1023, bn and en); the draw cap also holds on 100 and 165Hz screens; the observers read the last entry. `overflow-wrap: anywhere` stays, as U-65.
- Checks after the last code edit: `pnpm check` passes (420 unit tests, no warning); full Chromium e2e 1121 passed, 1 failed: "keeps the region at a new size of the Footer". The test read the size of the drawing before the resize reached it; the globe was right. Test fixed; its file then passed 5 times in a row. The full run was not repeated. Not run: WebKit.

## Handoff

Run the globe tests: `pnpm dev` in the background, then `pnpm exec playwright test --project=chromium --trace off tests/e2e/footer-globe.spec.ts tests/e2e/footer.spec.ts tests/e2e/motion.spec.ts`; unit tests with `pnpm exec vitest run src/components/footer`. Make the still pictures again with `node scripts/footer-globe/still.mjs` after a change in `globe/geometry.ts` or `globe/draw.ts`, and change the radius in `components.css` too.
