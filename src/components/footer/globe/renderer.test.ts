import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { globeDrawing } from "./draw";
import {
  HOME,
  PICTURES,
  REGION_VIEWS,
  easeInOut,
  shortWay,
  sizesAt,
  tiltFor,
} from "./geometry";
import { createGlobe, type Globe } from "./renderer";

const picture = PICTURES[3];
const sizes = sizesAt(1440);
const layout = { picture, radius: 780, width: 1440, height: 480 };
const drawing = globeDrawing(sizes, { half: 720, height: 480 });
const home = tiltFor(HOME.lat, sizes);
const tiltOf = (region: string) => tiltFor(REGION_VIEWS[region]!.lat, sizes);

describe("the moving globe (component-system.md C-21, Motion)", () => {
  let callback: FrameRequestCallback | null;
  let now: number;
  let globe: Globe;
  let sea: SVGPathElement;
  let land: SVGPathElement;

  /** Runs the globe with a frame each 40ms, so that each frame draws. */
  const run = (ms: number) => {
    for (let t = 0; t < ms; t += 40) {
      now += 40;
      callback?.(now);
    }
  };
  const expectView = (lon: number, tilt: number) => {
    expect(land.getAttribute("d")).toBe(drawing.land(lon, tilt));
    expect(sea.getAttribute("d")).toBe(drawing.sea(tilt));
  };

  beforeEach(() => {
    now = 1000;
    callback = null;
    vi.stubGlobal("requestAnimationFrame", (f: FrameRequestCallback) => {
      callback = f;
      return 1;
    });
    vi.stubGlobal("cancelAnimationFrame", () => (callback = null));
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    globe = createGlobe(svg, layout, 900);
    [sea, land] = svg.querySelectorAll("path");
    globe.start();
    callback!(now);
  });
  afterEach(() => vi.unstubAllGlobals());

  it("starts on the first view and spins 2 degrees a second, west to east", () => {
    expectView(HOME.lon, home);
    const lines = vi.spyOn(sea, "setAttribute");
    run(1000);
    expectView(HOME.lon - 2, home);
    expect(lines).not.toHaveBeenCalled(); // only the land changes in the spin
  });

  it.each([60, 90, 100, 120, 144, 165, 240])(
    "draws 24 to 31 times a second on a %iHz screen",
    (rate) => {
      const draws = vi.spyOn(land, "setAttribute");
      for (let i = 0; i < rate * 2; i++) callback!((now += 1000 / rate));
      expect(draws.mock.calls.length / 2).toBeGreaterThanOrEqual(24);
      expect(draws.mock.calls.length / 2).toBeLessThanOrEqual(31);
    },
  );

  it("turns to a region in 900ms, holds it, tilts back and spins again", () => {
    const { lon } = REGION_VIEWS.oceania!;
    globe.face(REGION_VIEWS.oceania!);
    run(440);
    const share = easeInOut(440 / 900);
    expectView(
      HOME.lon + shortWay(HOME.lon, lon) * share,
      home + (tiltOf("oceania") - home) * share,
    );
    run(440);
    expect(land.getAttribute("d")).not.toBe(
      drawing.land(lon, tiltOf("oceania")),
    );
    run(40);
    expectView(lon, tiltOf("oceania"));
    const draws = vi.spyOn(land, "setAttribute");
    run(2000);
    expect(draws).not.toHaveBeenCalled();

    globe.face(null);
    run(920);
    expectView(lon, home);
    run(1000);
    expectView(lon - 2, home);
  });

  it("turns on from where it is when the region changes", () => {
    globe.face(REGION_VIEWS.americas!);
    run(320);
    const before = land.getAttribute("d");
    globe.face(REGION_VIEWS.asia!);
    expect(land.getAttribute("d")).toBe(before);
    const share = easeInOut(320 / 900);
    const at = HOME.lon + shortWay(HOME.lon, -92) * share;
    const tilt = home + (tiltOf("americas") - home) * share;
    run(40);
    const first = easeInOut(40 / 900);
    expectView(
      (at + shortWay(at, 112) * first + 360) % 360,
      tilt + (tiltOf("asia") - tilt) * first,
    );
    run(880);
    expectView(112, tiltOf("asia"));
  });

  it("stops, and goes on from where it was", () => {
    run(1000);
    globe.stop();
    expect(callback).toBeNull();
    now += 60_000;
    globe.start();
    run(40);
    expectView(HOME.lon - 2, home);
  });
});
