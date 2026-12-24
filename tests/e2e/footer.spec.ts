import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { setTheme } from "./theme";

// The Footer (component-system.md C-21; spacing-layout-system.md 7.1 row 15, 13;
// DR-502 to DR-509; LAY-02, LAY-14, LAY-17, COL-03, COL-04, COL-06, COL-13, T-27).

const PAGES = [
  {
    path: "/",
    lang: "bn",
    prefix: "",
    groups: ["সব বিভাগ", "অঞ্চলসমূহ", "সাইটের তথ্য"],
    networks: ["ফেসবুক", "ইউটিউব", "এক্স", "ইনস্টাগ্রাম", "লিংকডইন"],
    logo: { phone: "40px", from600: "56px" },
    other: /[A-Za-z]/,
  },
  {
    path: "/en",
    lang: "en",
    prefix: "/en",
    groups: ["All sections", "Regions", "About the site"],
    networks: ["Facebook", "YouTube", "X", "Instagram", "LinkedIn"],
    logo: { phone: "44px", from600: "64px" },
    other: /[ঀ-৿]/,
  },
] as const;

const GROUP_PATHS = [
  [
    "/latest",
    "/analysis",
    "/opinion",
    "/regions",
    "/category/geopolitics",
    "/category/economy",
    "/category/security",
    "/category/technology",
    "/category/history",
  ],
  [
    "/regions/americas",
    "/regions/europe",
    "/regions/russia",
    "/regions/middle-east",
    "/regions/south-asia",
    "/regions/china",
    "/regions/asia",
    "/regions/oceania",
  ],
  [
    "/about",
    "/team",
    "/editorial-standards",
    "/corrections",
    "/contact",
    "/advertise",
    "/privacy",
    "/terms",
    "/accessibility",
  ],
];
// The logo, the 5 social links and the 26 page links.
const LINK_COUNT = 1 + 5 + GROUP_PATHS.flat().length;

const WIDTHS = [
  320, 360, 390, 600, 767, 768, 834, 1023, 1024, 1180, 1279, 1280, 1366, 1440,
  1536, 1600, 1728, 1920, 2560,
];

/** The C-21 layout table: the values of the tier. */
function tier(width: number) {
  if (width < 600) return { top: 48, toGroups: 32 };
  if (width < 1024) return { top: 56, toGroups: 40 };
  return { top: 72, toGroups: 48 };
}

/** A globe size: even growth between 390, 1440 and 1600 (tajmin, 25 Dec 2026). */
function sized(width: number, [a, b, c]: [number, number, number]) {
  if (width <= 390) return a;
  if (width <= 1440) return a + ((b - a) * (width - 390)) / 1050;
  return b + ((c - b) * (Math.min(width, 1600) - 1440)) / 160;
}

/** From the bottom of the copyright line to the top of the globe. */
function globeGap(width: number) {
  if (width < 1280) return 32;
  return -62 + (6 * (Math.min(Math.max(width, 1440), 1600) - 1440)) / 160;
}

const footer = (page: Page) => page.locator("[data-footer]");

async function box(locator: Locator) {
  const b = await locator.boundingBox();
  if (!b) throw new Error("element has no box");
  return b;
}

async function expectNoBlockingAxe(page: Page) {
  const results = await new AxeBuilder({ page }).analyze();
  const blocking = results.violations
    // The logo is exempt from contrast (WCAG 1.4.3; color-system.md Section 3).
    .map((v) =>
      v.id === "color-contrast"
        ? { ...v, nodes: v.nodes.filter((n) => !n.html.includes("data-logo")) }
        : v,
    )
    .filter((v) => v.nodes.length > 0)
    .filter((v) => v.impact === "serious" || v.impact === "critical");
  expect(blocking, JSON.stringify(blocking, null, 2)).toEqual([]);
}

for (const p of PAGES) {
  test.describe(`footer ${p.path}`, () => {
    for (const width of WIDTHS) {
      test(`layout at ${width}`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(p.path);

        // No horizontal scroll (LAY-02, Section 13).
        const scroll = await page.evaluate(
          () => document.documentElement.scrollWidth,
        );
        expect(scroll).toBeLessThanOrEqual(width);

        // A full-width row (7.1 row 15) after main, the last element of the page.
        const f = footer(page);
        const rowBox = await box(f);
        expect(Math.round(rowBox.x)).toBe(0);
        expect(Math.round(rowBox.width)).toBe(width);
        await expect(
          page.locator("main").locator("xpath=following-sibling::*[1]"),
        ).toHaveAttribute("data-footer");

        // The content is in the shell (LAY-03), with the space of the tier above the logo
        // and above the groups.
        const gutter = width < 600 ? 16 : 24;
        const shellWidth = Math.min(width - 2 * gutter, 1280);
        const shell = { x: (width - shellWidth) / 2, width: shellWidth };
        const shellBox = await box(f.locator(".shell"));
        expect(Math.round(shellBox.width)).toBe(Math.round(shell.width));
        expect(Math.abs(shellBox.x - shell.x)).toBeLessThanOrEqual(0.5);
        const near = (a: number, b: number, by = 1) =>
          expect(Math.abs(a - b), `${a} is near ${b}`).toBeLessThanOrEqual(by);
        const t = tier(width);
        const head = await box(f.locator(".shell > div").first());
        near(head.y - rowBox.y, t.top);
        const titles = await Promise.all(
          (await f.locator("h2").all()).map((h) => box(h)),
        );
        near(titles[0].y - (head.y + head.height), t.toGroups);
        near(titles[0].x, shell.x);

        // The social row: under the logo on phones, at the end from 600. The ink of the
        // outer icon is on the shell edge.
        const logo = await box(f.locator("[data-logo]"));
        const icons = await Promise.all(
          (await f.locator("[data-social] svg").all()).map((i) => box(i)),
        );
        near(logo.x, shell.x);
        if (width < 600) {
          near(icons[0].x, shell.x);
          expect(icons[0].y).toBeGreaterThan(logo.y + logo.height);
        } else {
          near(icons[4].x + icons[4].width, shell.x + shell.width);
        }

        // The groups: stacked, two halves with the third group below, one row from 1024.
        const copyright = await box(f.locator("[data-copyright]"));
        const site = await Promise.all(
          (await f.locator('[data-group="site"] a').all()).map((a) => box(a)),
        );
        const textStart = (selector: string) =>
          f.locator(selector).evaluate((el) => {
            const range = document.createRange();
            range.selectNodeContents(el);
            return range.getBoundingClientRect().x;
          });
        const copyrightStart = await textStart("[data-copyright]");
        if (width < 600) {
          expect(titles[1].y).toBeGreaterThan(titles[0].y);
          expect(titles[2].y).toBeGreaterThan(titles[1].y);
          near(site[5].y, site[0].y); // 5 and 4
        } else if (width < 1024) {
          near(titles[1].y, titles[0].y);
          expect(titles[2].y).toBeGreaterThan(titles[0].y);
          near(titles[2].x, shell.x);
          near(site[3].y, site[0].y); // 3, 3 and 3
          near(site[6].y, site[0].y);
          // The legal links and the copyright line are on the left edge of the regions.
          const regions = await textStart('[data-group="regions"] h2');
          near(site[6].x, regions);
          near(copyrightStart, regions);
          if (width >= 768) {
            // The first list is 148px in both rows, so the second lists line up.
            const categories = await box(
              f.locator('[data-group="sections"] ul').nth(1),
            );
            near(categories.x, shell.x + 148 + 24);
            near(site[3].x, categories.x);
          }
        } else {
          near(titles[1].y, titles[0].y);
          near(titles[2].y, titles[0].y);
          near(site[5].y, site[0].y);
          near(copyrightStart, titles[2].x);
        }

        // The globe: its height, its place under the copyright line, the page end.
        const globe = await box(f.locator("[data-footer-globe]"));
        near(globe.height, sized(width, [310, 480, 520]));
        near(globe.y - (copyright.y + copyright.height), globeGap(width));
        near(globe.y + globe.height, rowBox.y + rowBox.height);
        // It does not touch the text: every text box is outside the circle.
        const radius = sized(width, [330, 780, 870]);
        const drawn = await f.evaluate((el) => {
          const probe = document.createElement("div");
          probe.style.cssText =
            "position:absolute;width:var(--footer-globe-radius)";
          el.append(probe);
          const w = probe.getBoundingClientRect().width;
          probe.remove();
          return w;
        });
        near(drawn, radius);
        const clear = await f.evaluate(
          (el, { cx, cy, r }) => {
            let least = Infinity;
            const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
            while (walker.nextNode()) {
              const range = document.createRange();
              range.selectNodeContents(walker.currentNode);
              for (const b of range.getClientRects()) {
                const dx = Math.max(b.left - cx, cx - b.right, 0);
                const dy = Math.max(cy - b.bottom, 0);
                least = Math.min(least, Math.hypot(dx, dy) - r);
              }
            }
            return least;
          },
          { cx: width / 2, cy: globe.y + radius, r: radius },
        );
        expect(clear).toBeGreaterThan(8);

        // Every part stays inside the shell (LAY-02); the social row moves out 12px. Every
        // target is 44px or more (U-05).
        await expect(f.locator("a")).toHaveCount(LINK_COUNT);
        for (const a of await f.locator("a").all()) {
          const b = await box(a);
          const out = (await a.getAttribute("data-social")) ? 12 : 0;
          expect(b.x).toBeGreaterThanOrEqual(shell.x - out - 0.5);
          expect(b.x + b.width).toBeLessThanOrEqual(
            shell.x + shell.width + out + 0.5,
          );
          expect(b.height).toBeGreaterThanOrEqual(
            (await a.getAttribute("data-logo")) === null ? 44 : 40,
          );
        }

        // No text is clipped (LAY-17, TYP-09).
        const overflowing = await f.evaluate((el) =>
          [...el.querySelectorAll("a")]
            .filter(
              (n) =>
                n.scrollWidth > n.clientWidth + 1 ||
                getComputedStyle(n).textOverflow === "ellipsis",
            )
            .map((n) => n.textContent),
        );
        expect(overflowing).toEqual([]);
      });
    }

    test("links and names in the page language (7.4, T-27)", async ({
      page,
    }) => {
      await page.goto(p.path);
      const f = page.getByRole("contentinfo");
      await expect(f).toHaveAttribute("data-footer");

      const logo = f.locator("[data-logo]");
      await expect(logo).toHaveAttribute("href", p.prefix || "/");
      // Footer.logo: type-logo-lg, one step at 600 (DR-507).
      await page.setViewportSize({ width: 599, height: 900 });
      await expect(logo).toHaveCSS("font-size", p.logo.phone);
      await page.setViewportSize({ width: 600, height: 900 });
      await expect(logo).toHaveCSS("font-size", p.logo.from600);

      await expect(f.getByRole("navigation")).toHaveCount(3);
      for (const [i, name] of p.groups.entries()) {
        const nav = f.getByRole("navigation", { name, exact: true });
        await expect(nav.getByRole("heading", { level: 2 })).toHaveText(name);
        expect(
          await nav
            .getByRole("link")
            .evaluateAll((as) => as.map((a) => a.getAttribute("href"))),
        ).toEqual(GROUP_PATHS[i].map((path) => `${p.prefix}${path}`));
      }

      // Each social link has a text name for screen readers; the icon is hidden.
      const social = f.locator("[data-social]");
      await expect(social).toHaveCount(5);
      for (const [i, name] of p.networks.entries()) {
        await expect(social.nth(i)).toHaveAccessibleName(name);
        await expect(social.nth(i).locator("svg")).toHaveAttribute(
          "aria-hidden",
          "true",
        );
      }

      // No interface text from the other language.
      const text = await f.evaluate((el) =>
        [
          el.textContent ?? "",
          ...[...el.querySelectorAll("[aria-label]")].map(
            (n) => n.getAttribute("aria-label") ?? "",
          ),
        ].join(" "),
      );
      expect(text).not.toMatch(p.other);
    });

    for (const theme of ["light", "dark"] as const) {
      test(`colors, hover, press, focus and selection in ${theme} (DR-506, DR-507)`, async ({
        page,
      }) => {
        await page.emulateMedia({ reducedMotion: "reduce" }); // the still globe
        await setTheme(page, theme);
        await page.setViewportSize({ width: 1280, height: 900 });
        await page.goto(p.path);
        const f = footer(page);
        const probe = (name: string) =>
          f.evaluate((el, v) => {
            const s = document.createElement("span");
            s.style.color = `var(${v})`;
            el.append(s);
            const c = getComputedStyle(s).color;
            s.remove();
            return c;
          }, name);
        const light = theme === "light";
        const ground = await probe(light ? "--brand" : "--surface-elevated");
        const ink = await probe(light ? "--on-interactive" : "--ink");
        const muted = await probe(light ? "--accent-soft" : "--ink-muted");
        const hover = await probe(
          light ? "--accent-soft" : "--interactive-hover",
        );

        await expect(f).toHaveCSS("background-color", ground);
        await expect(f.locator("[data-footer-globe]")).toHaveCSS(
          "background-color",
          muted,
        );
        const colors = (selector: string) =>
          f
            .locator(selector)
            .evaluateAll((els) => [
              ...new Set(els.map((el) => getComputedStyle(el).color)),
            ]);
        expect(await colors("a")).toEqual([ink]);
        expect(await colors("h2, [data-copyright]")).toEqual([muted]);

        const selection = await f
          .locator("h2")
          .first()
          .evaluate((el) => {
            const s = getComputedStyle(el, "::selection");
            return [s.backgroundColor, s.color];
          });
        expect(selection).toEqual([ink, ground]);

        const link = f.locator("nav a").first();
        await link.focus();
        await page.keyboard.press("Shift+Tab");
        await page.keyboard.press("Tab");
        await expect(link).toHaveCSS("outline-color", ink);

        // mouse.down and mouse.up make a click; stop the link from leaving the page, or the
        // next target is read from the page that opens (R4-05, W4-11).
        await page.evaluate(() =>
          document.addEventListener("click", (e) => e.preventDefault(), true),
        );
        for (const target of [link, f.locator("[data-social]").first()]) {
          await target.hover();
          await expect(target).toHaveCSS("color", hover);
          await expect(target).toHaveCSS("text-decoration-line", "none");
          await page.mouse.down();
          await expect(target).toHaveCSS("color", hover); // pressed keeps hover
          await page.mouse.up();
        }
      });
    }

    test("the still globe is a mask that loads, one picture per tier", async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      for (const [width, name] of [
        [390, "globe-base"],
        [768, "globe-sm"],
        [1024, "globe-lg"],
        [1440, "globe-xl"],
      ] as const) {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(p.path);
        const globe = footer(page).locator("[data-footer-globe]");
        await expect(globe).toHaveAttribute("aria-hidden", "true");
        const mask = await globe.evaluate((el) => {
          const s = getComputedStyle(el);
          return { image: s.maskImage, width: parseFloat(s.maskSize) };
        });
        expect(mask.image).toContain(`/footer/${name}.svg`);
        // The picture covers the Footer from side to side.
        expect(mask.width).toBeGreaterThanOrEqual(width);
        const response = await page.request.get(`/footer/${name}.svg`);
        expect(response.ok()).toBe(true);
        // The width over the radius in the CSS is the one of the drawing.
        const [, w] = /width="(\d+)"/.exec(await response.text())!;
        const drawnAt = { 390: 390, 768: 768, 1024: 1152, 1440: 1440 }[width];
        const radius = sized(drawnAt, [330, 780, 870]);
        const ratio = mask.width / sized(width, [330, 780, 870]);
        expect(Math.abs(ratio - Number(w) / radius)).toBeLessThan(0.005);
      }
    });

    test("the region mark: 6px, 8px before the label, and the label stays", async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      for (const width of [320, 390, 768, 1280]) {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(p.path);
        const f = footer(page);
        const marks = f.locator("[data-region-mark]");
        await expect(marks).toHaveCount(8);
        await expect(marks.filter({ visible: true })).toHaveCount(0);
        for (const region of ["americas", "asia"]) {
          const link = f.locator(`[data-region="${region}"]`);
          const mark = link.locator("[data-region-mark]");
          await link.scrollIntoViewIfNeeded();
          const before = await box(link);
          const check = async () => {
            await expect(marks.filter({ visible: true })).toHaveCount(1);
            await expect(mark).toHaveCSS(
              "background-color",
              await f
                .locator("[data-logo]")
                .evaluate((el) => getComputedStyle(el).color),
            );
            const m = await box(mark);
            const now = await box(link);
            expect(now).toEqual(before);
            expect([m.width, m.height]).toEqual([6, 6]);
            expect(before.x - (m.x + m.width)).toBeCloseTo(8, 1);
            expect(m.x).toBeGreaterThanOrEqual(0);
            const middle = m.y + 3 - (before.y + before.height / 2);
            expect(Math.abs(middle)).toBeLessThanOrEqual(1);
          };
          await link.hover();
          await check();
          await page.mouse.move(0, 0);
          await expect(marks.filter({ visible: true })).toHaveCount(0);
          await link.focus();
          await page.keyboard.press("Shift+Tab");
          await page.keyboard.press("Tab");
          await check();
          await link.evaluate((el) => el.blur());
        }
      }
    });

    test("copyright line in the page language and digits", async ({ page }) => {
      await page.goto(p.path);
      const line = footer(page).locator("p");
      await expect(line).toHaveText(
        p.lang === "bn"
          ? /^© [০-৯]{4} ফ্যাক্ট লেন্স।/
          : /^© 20\d\d Fact Lens\./,
      );
      // The year is the current year in Dhaka time (C-21), in the page digits.
      const year = new Intl.DateTimeFormat(
        p.lang === "bn" ? "bn-BD-u-nu-beng" : "en-GB",
        { year: "numeric", timeZone: "Asia/Dhaka" },
      ).format(new Date());
      await expect(line).toContainText(`© ${year} `);
    });

    for (const theme of ["light", "dark"] as const) {
      test(`axe in ${theme} theme`, async ({ page }) => {
        await setTheme(page, theme);
        await page.goto(p.path);
        await expect(footer(page)).toBeVisible();
        await expectNoBlockingAxe(page);
      });
    }

    test("keyboard: every link is reachable in source order with the focus ring", async ({
      page,
    }) => {
      await page.setViewportSize({ width: 1280, height: 900 });
      await page.goto(p.path);
      const seen: string[] = [];
      await page.locator("body").focus();
      // The footer is last, so Shift+Tab from the start of the page reaches it first.
      for (let i = 0; i < LINK_COUNT + 2 && seen.length < LINK_COUNT; i++) {
        await page.keyboard.press("Shift+Tab");
        const info = await page.evaluate(() => {
          const el = document.activeElement as HTMLElement | null;
          if (!el?.closest("[data-footer]")) return null;
          return {
            name: el.getAttribute("href") ?? el.tagName,
            // The base outline (COL-13).
            ring: (() => {
              const s = getComputedStyle(el);
              return s.outlineStyle === "solid" && s.outlineWidth === "2px"
                ? "outline"
                : "none";
            })(),
          };
        });
        if (info) {
          expect(info.ring, info.name).toBe("outline"); // COL-13
          seen.push(info.name);
        }
      }
      expect(seen.reverse()).toEqual([
        p.prefix || "/",
        "https://www.facebook.com/",
        "https://www.youtube.com/",
        "https://x.com/",
        "https://www.instagram.com/",
        "https://www.linkedin.com/",
        ...GROUP_PATHS.flat().map((path) => `${p.prefix}${path}`),
      ]);
    });

    test("200% text size: the footer wraps and nothing leaves it", async ({
      page,
    }) => {
      // Page zoom at 200% of a 640px window is the 320 layout above (Section 13).
      // This checks text-only zoom: the root font size doubles at 320.
      await page.setViewportSize({ width: 320, height: 900 });
      await page.goto(p.path);
      await page.evaluate(() => {
        document.documentElement.style.fontSize = "200%";
      });
      const f = footer(page);
      const fBox = await box(f);
      expect(await f.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
        true,
      );
      for (const a of await f.locator("a").all()) {
        const b = await box(a);
        expect(b.x).toBeGreaterThanOrEqual(-0.5);
        expect(b.x + b.width).toBeLessThanOrEqual(fBox.width + 0.5);
      }
    });
  });
}

test("sparse content: the footer stays (7.3)", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 900 });
  await page.goto("/?content=sparse");
  await expect(footer(page)).toBeVisible();
  await expect(footer(page).locator("a")).toHaveCount(LINK_COUNT);
});
