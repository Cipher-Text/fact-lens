import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import {
  HOME,
  PICTURES,
  REGION_VIEWS,
  easeInOut,
  latitudes,
  pictureRatio,
  shortWay,
  sizesAt,
  tiltFor,
} from "./geometry";
import { globeDrawing } from "./draw";
import { landRows } from "./land";
import { regionIds } from "@/content";

describe("Footer globe geometry (component-system.md C-21, Globe)", () => {
  it("grows evenly between 390, 1440 and 1600 and stops there", () => {
    expect(sizesAt(320)).toEqual({ radius: 330, depth: 118, step: 6.5 });
    expect(sizesAt(915).radius).toBeCloseTo(555);
    expect(sizesAt(1440)).toEqual({ radius: 780, depth: 224, step: 8 });
    expect(sizesAt(1520).radius).toBeCloseTo(825);
    expect(sizesAt(1600)).toEqual(sizesAt(2560));
    expect(sizesAt(1920).radius).toBeCloseTo(870);
  });

  it("puts Bangladesh at its depth below the top, and keeps the tilt in 0 to 50 south", () => {
    const sizes = sizesAt(1440);
    const tilt = tiltFor(HOME.lat, sizes);
    const height = sizes.radius * Math.sin(((HOME.lat - tilt) * Math.PI) / 180);
    expect(sizes.radius - height).toBeCloseTo(sizes.depth);
    expect(tiltFor(80, sizes)).toBe(0);
    expect(tiltFor(-60, sizes)).toBe(-50);
  });

  it("has lines at even latitudes, one through Bangladesh, with the space of the sheet there", () => {
    const sizes = sizesAt(1440);
    const { lats, every } = latitudes(sizes);
    expect(Math.min(...lats.map((lat) => Math.abs(lat - HOME.lat)))).toBe(0);
    for (let i = 1; i < lats.length; i++)
      expect(lats[i - 1] - lats[i]).toBeCloseTo(every);
    const tilt = tiltFor(HOME.lat, sizes);
    const height = (lat: number) =>
      sizes.radius * Math.sin(((lat - tilt) * Math.PI) / 180);
    const v = sizes.radius - sizes.depth;
    const gap = 8 * (0.42 + 0.58 * (1 - (v / 780) ** 2) ** 0.25);
    expect(
      height(HOME.lat + every / 2) - height(HOME.lat - every / 2),
    ).toBeCloseTo(gap, 1);
  });

  it("keeps the land pieces of each line at every tilt", () => {
    const sizes = sizesAt(1440);
    const R = sizes.radius;
    const drawing = globeDrawing(sizes, { half: 720, height: 480 });
    // The pieces of a line, from the drawing: each one starts at its top left corner. Its place
    // on the globe follows from the point and the tilt.
    const pieces = (tilt: number) => {
      const t = (tilt * Math.PI) / 180;
      const lines = new Map<number, Set<number>>();
      for (const [, x, y] of drawing
        .land(110, tilt)
        .matchAll(/M(-?[\d.]+) (-?[\d.]+)/g)) {
        const [px, py] = [Number(x) / R, 1 - Number(y) / R];
        const pz = Math.sqrt(Math.max(0, 1 - px * px - py * py));
        const lat = Math.asin(py * Math.cos(t) + pz * Math.sin(t));
        const lon = Math.atan2(px, pz * Math.cos(t) - py * Math.sin(t));
        // Borneo, away from the edges of the globe and the picture.
        const [latitude, longitude] = [lat, lon].map(
          (a) => (a * 180) / Math.PI,
        );
        if (latitude < 0 || latitude > 7.5 || Math.abs(longitude) > 10)
          continue;
        const key = Math.round(latitude * 5) / 5;
        const line = [...lines.keys()].find((k) => Math.abs(k - key) < 0.3);
        const set = lines.get(line ?? key) ?? new Set();
        lines.set(line ?? key, set.add(Math.round(longitude * 4) / 4));
      }
      return [...lines.values()].map((set) => [...set].sort((a, b) => a - b));
    };
    const first = pieces(-50);
    expect(first.length).toBeGreaterThan(8);
    for (let tilt = -49.5; tilt <= -30; tilt += 0.5) {
      const now = pieces(tilt);
      expect(now.length).toBe(first.length);
      now.forEach((line, i) => {
        expect(line.length).toBe(first[i].length);
        line.forEach((lon, k) =>
          expect(Math.abs(lon - first[i][k])).toBeLessThanOrEqual(0.25),
        );
      });
    }
  });

  it("draws the first view of the still pictures", () => {
    for (const picture of PICTURES) {
      const sizes = sizesAt(picture.drawnAt);
      const file = readFileSync(`public/footer/${picture.name}.svg`, "utf8");
      const [, width] = /width="(\d+)"/.exec(file)!;
      const drawing = globeDrawing(sizes, {
        half: Number(width) / 2,
        height: Math.ceil(sizes.radius * picture.drop),
      });
      const tilt = tiltFor(HOME.lat, sizes);
      expect(file.includes(drawing.sea(tilt))).toBe(true);
      expect(file.includes(drawing.land(HOME.lon, tilt))).toBe(true);
    }
  });

  it("has the land of the first view: Bangladesh is land, the Bay of Bengal is sea", () => {
    const rows = landRows();
    expect(rows).toHaveLength(360);
    const isLand = (lon: number, lat: number) =>
      rows[Math.floor((90 - lat) * 2)].some(
        ([west, east]) => (lon + 180) * 4 >= west && (lon + 180) * 4 < east,
      );
    expect(isLand(90.4, 23.7)).toBe(true);
    expect(isLand(88, 15)).toBe(false);
  });

  it("has a view for each region, and turns the short way", () => {
    expect(Object.keys(REGION_VIEWS).sort()).toEqual([...regionIds].sort());
    expect(shortWay(90, 134)).toBe(44);
    expect(shortWay(350, 10)).toBe(20);
    expect(shortWay(134, -92)).toBe(134);
    expect(shortWay(-92, 134)).toBe(-134);
    for (let from = 0; from < 360; from += 7)
      for (const view of Object.values(REGION_VIEWS)) {
        const by = shortWay(from, view!.lon);
        expect(Math.abs(by)).toBeLessThanOrEqual(180);
        expect((((from + by - view!.lon) % 360) + 360) % 360).toBeCloseTo(0);
      }
  });

  it("eases a turn in and out", () => {
    expect([0, 0.5, 1].map(easeInOut)).toEqual([0, 0.5, 1]);
    expect(easeInOut(0.1)).toBeLessThan(0.1);
    expect(easeInOut(0.9)).toBeGreaterThan(0.9);
  });

  it("has the picture names and ratios of components.css", () => {
    const css = readFileSync("src/styles/components.css", "utf8");
    const masks = [
      ...css.matchAll(/globe-mask: url\("\/footer\/(.+)\.svg"\)/g),
    ];
    const ratios = [...css.matchAll(/globe-mask-ratio: ([\d.]+)/g)];
    expect(masks.map((m) => m[1])).toEqual(PICTURES.map((p) => p.name));
    ratios.forEach((m, i) =>
      expect(Number(m[1])).toBeCloseTo(pictureRatio(PICTURES[i]), 3),
    );
    expect(ratios).toHaveLength(PICTURES.length);
  });
});
