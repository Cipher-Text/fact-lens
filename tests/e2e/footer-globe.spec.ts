import { expect, test, type Page } from "@playwright/test";

import { globeDrawing } from "../../src/components/footer/globe/draw";
import {
  HOME,
  REGION_VIEWS,
  sizesAt,
  tiltFor,
} from "../../src/components/footer/globe/geometry";

// The moving globe of the Footer (component-system.md C-21, Motion; DR-503). The checks read the
// paths of the SVG. The times and the speed are in renderer.test.ts, with a clock of its own.

type GlobeWindow = Window & {
  /** How often the land and the lines of latitude changed. */
  globeDraws: { land: number; sea: number };
  tabHidden: boolean;
};

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as GlobeWindow;
    w.globeDraws = { land: 0, sea: 0 };
    w.tabHidden = false;
    Object.defineProperty(document, "hidden", { get: () => w.tabHidden });
    new MutationObserver((changes) => {
      for (const { target } of changes) {
        if (!(target as Element).closest("[data-footer-globe]")) continue;
        const sea = (target as Element).hasAttribute("stroke");
        w.globeDraws[sea ? "sea" : "land"]++;
      }
    }).observe(document, { subtree: true, attributeFilter: ["d"] });
  });
});

const globe = (page: Page) => page.locator("[data-footer-globe]");
const calls = async (page: Page) => {
  const { land, sea } = await page.evaluate(
    () => (window as unknown as GlobeWindow).globeDraws,
  );
  return { draws: land, sea };
};
const toEnd = (page: Page) =>
  page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));

async function expectLive(page: Page) {
  await expect(globe(page)).toHaveAttribute("data-globe", "live");
  await expect(globe(page).locator("svg")).toHaveCount(1);
  await expect(globe(page)).toHaveCSS("mask-image", "none");
}
async function expectStill(page: Page) {
  await expect(globe(page)).not.toHaveAttribute("data-globe");
  await expect(globe(page).locator("svg")).toHaveCount(0);
  await expect(globe(page)).toHaveCSS("mask-image", /globe-\w+\.svg/);
}
async function expectNoDraws(page: Page) {
  await page.waitForTimeout(150); // a frame that is on its way
  const before = (await calls(page)).draws;
  await page.waitForTimeout(500);
  expect((await calls(page)).draws).toBe(before);
}
async function expectDraws(page: Page) {
  const before = (await calls(page)).draws;
  await expect
    .poll(async () => (await calls(page)).draws)
    .toBeGreaterThan(before + 3);
}

test("the globe spins on the screen, west to east, and stops off it", async ({
  page,
}) => {
  await page.goto("/");
  // Far from the Footer nothing loads.
  await expectStill(page);

  const height = await page.evaluate(() => document.body.scrollHeight);
  await toEnd(page);
  await expectLive(page);
  await expectDraws(page);
  await expect(globe(page)).toHaveAttribute("aria-hidden", "true");
  await expect(globe(page)).toHaveCSS("pointer-events", "none");
  // No layout shift.
  expect(await page.evaluate(() => document.body.scrollHeight)).toBe(height);

  // In the spin the lines of latitude stay, and the land has 30 draws a second at most.
  const before = await calls(page);
  const start = Date.now();
  await page.waitForTimeout(1500);
  const after = await calls(page);
  const seconds = (Date.now() - start) / 1000;
  expect(after.sea).toBe(before.sea);
  expect(after.draws - before.draws).toBeLessThanOrEqual(31 * seconds + 2);

  await page.evaluate(() => window.scrollTo(0, 0));
  await expectNoDraws(page);
  await toEnd(page);
  await expectDraws(page);
});

test("the globe does not draw in a hidden tab", async ({ page }) => {
  await page.goto("/latest");
  await toEnd(page);
  await expectLive(page);
  await expectDraws(page);
  const hide = (hidden: boolean) =>
    page.evaluate((value) => {
      (window as unknown as GlobeWindow).tabHidden = value;
      document.dispatchEvent(new Event("visibilitychange"));
    }, hidden);
  await hide(true);
  await expectNoDraws(page);
  await hide(false);
  await expectDraws(page);
});

test("reduced motion keeps the still globe, also when it changes on the page", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/latest");
  await toEnd(page);
  await page.waitForTimeout(500);
  await expectStill(page);
  expect((await calls(page)).draws).toBe(0);

  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expectLive(page);
  await expectDraws(page);

  await page.emulateMedia({ reducedMotion: "reduce" });
  await expectStill(page);
  await expectNoDraws(page);
});

test("the still globe shows with no JavaScript", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/latest");
  await expectStill(page);
  await context.close();
});

test("the globe follows the theme and the size of the Footer", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/latest");
  await toEnd(page);
  await expectLive(page);
  const color = () =>
    globe(page).evaluate((el) => {
      const land = getComputedStyle(el.querySelector("path:last-child")!).fill;
      const probe = document.createElement("i");
      probe.style.color = "var(--color-footer-muted)";
      el.parentElement!.append(probe);
      const muted = getComputedStyle(probe).color;
      probe.remove();
      return { land, muted };
    });
  const light = await color();
  expect(light.land).toBe(light.muted);
  await page.evaluate(() => document.documentElement.classList.add("dark"));
  const dark = await color();
  expect(dark.land).toBe(dark.muted);
  expect(dark.land).not.toBe(light.land);

  for (const width of [1440, 768, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await expect
      .poll(() =>
        globe(page).evaluate((el) => {
          const svg = el.querySelector("svg")!;
          const box = svg.getBoundingClientRect();
          // The width of the sizes at 1440, 768 and 390 is the one of the drawing.
          return [box.width, Math.round(svg.viewBox.baseVal.width)];
        }),
      )
      .toEqual([width, width]);
  }
});

test("a client navigation leaves no loop behind", async ({ page }) => {
  await page.goto("/latest");
  await page.evaluate(() => {
    (window as unknown as { sameDocument: boolean }).sameDocument = true;
  });
  for (const path of ["/analysis", "/regions", "/latest", "/analysis"]) {
    await toEnd(page);
    await expectLive(page);
    await page.locator(`[data-footer] nav a[href="${path}"]`).click();
    await page.waitForURL(`**${path}`);
    // The new page is there and at its top, before the next scroll.
    await expect(page.locator("h1")).toBeInViewport();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
    await expectStill(page);
  }
  expect(
    await page.evaluate(
      () => (window as unknown as { sameDocument?: boolean }).sameDocument,
    ),
  ).toBe(true);
  await page.evaluate(() => window.scrollTo(0, 0));
  await expectNoDraws(page);
  await toEnd(page);
  await expectLive(page);
  await expectDraws(page);
});

const link = (page: Page, region: string) =>
  page.locator(`[data-footer] [data-region="${region}"]`);

/** The globe is on the region, and holds: no more draws. */
async function expectFaces(page: Page, region: string, width = 1440) {
  const { lon, lat } = REGION_VIEWS[region]!;
  const sizes = sizesAt(width);
  const tilt = tiltFor(lat, sizes);
  // The size and the paths are read together: after a resize the drawing follows a little later.
  await expect
    .poll(() =>
      globe(page)
        .evaluate((el) => {
          const { width, height } = el.querySelector("svg")!.viewBox.baseVal;
          const [sea, land] = [...el.querySelectorAll("path")].map((path) =>
            path.getAttribute("d"),
          );
          return { half: width / 2, height, sea, land };
        })
        .then(({ half, height, sea, land }) => {
          const drawing = globeDrawing(sizes, { half, height });
          return sea === drawing.sea(tilt) && land === drawing.land(lon, tilt);
        }),
    )
    .toBe(true);
  await expectNoDraws(page);
}

test.describe("a region link turns the globe", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/en/latest");
    await toEnd(page);
    await expectLive(page);
    await expectDraws(page);
  });

  test("on pointer, holds it, then tilts back and spins again", async ({
    page,
  }) => {
    await link(page, "oceania").hover();
    await expectFaces(page, "oceania");
    await page.mouse.move(5, 5);
    const sizes = sizesAt(1440);
    const first = globeDrawing(sizes, { half: 720, height: 480 });
    await expect(globe(page).locator("path").first()).toHaveAttribute(
      "d",
      first.sea(tiltFor(HOME.lat, sizes)),
    );
    await expectDraws(page);
  });

  test("on the keyboard focus, which holds it after the pointer leaves", async ({
    page,
  }) => {
    await link(page, "americas").focus();
    await page.keyboard.press("Tab");
    await expect(link(page, "europe")).toBeFocused();
    await expectFaces(page, "europe");
    await link(page, "asia").hover();
    await expectFaces(page, "asia");
    await page.mouse.move(5, 5);
    await expectFaces(page, "europe");
    await page.evaluate(() => (document.activeElement as HTMLElement).blur());
    await expectDraws(page);
  });

  test("goes quickly from region to region", async ({ page }) => {
    for (const region of ["americas", "europe", "russia", "middle-east"]) {
      await link(page, region).hover();
      await page.waitForTimeout(200);
    }
    await expectFaces(page, "middle-east");
  });

  test("keeps the region at a new size of the Footer", async ({ page }) => {
    await link(page, "oceania").focus();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    await expectFaces(page, "oceania");
    await page.setViewportSize({ width: 1024, height: 900 });
    await expect
      .poll(() =>
        globe(page).evaluate(
          (el) => el.querySelector("svg")!.getBoundingClientRect().width,
        ),
      )
      .toBe(1024);
    await expectFaces(page, "oceania", 1152);
  });
});

test("reduced motion: a region link shows its mark, and the globe does not turn", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/latest");
  await toEnd(page);
  await link(page, "americas").hover();
  await expect(
    link(page, "americas").locator("[data-region-mark]"),
  ).toBeVisible();
  await page.waitForTimeout(500);
  await expectStill(page);
  expect((await calls(page)).draws).toBe(0);
});
