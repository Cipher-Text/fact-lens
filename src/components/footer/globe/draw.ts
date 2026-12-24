// Draws the Footer globe (component-system.md C-21, Globe) as two SVG paths. The still pictures
// (scripts/footer-globe/still.mjs) and the moving globe (renderer.ts) both use it, so that the
// moving globe starts exactly on the still one.
import { DUTY, RAD, latitudes, type Sizes } from "./geometry";
import { landRows } from "./land";

/** What shows of the globe, in units of the picture: from the middle to a side, and down. */
export type Frame = { half: number; height: number };

type Line = { lat: number; land: readonly (readonly [number, number])[] };

const round = (n: number) => String(Math.round(n * 10) / 10);

/**
 * A drawing of one size. The top of the globe is at 0,0. sea: the lines of latitude, which
 * change with the tilt only. land: the thick parts of the lines. lon is in degrees, and tilt is
 * the one of tiltFor.
 */
export function globeDrawing(sizes: Sizes, { half, height }: Frame) {
  const { radius: R } = sizes;
  const { lats, every } = latitudes(sizes);
  const rows = landRows();
  const thick = (every * RAD * DUTY) / 2;
  const lines: Line[] = lats.map((lat) => ({
    lat: lat * RAD,
    land: rows[Math.floor((90 - lat) * 2)].map(([west, east]) => [
      west / 4 - 180,
      east / 4 - 180,
    ]),
  }));

  const at = (tilt: number) => {
    const sin = Math.sin(tilt * RAD);
    const cos = Math.cos(tilt * RAD);
    // How far a line runs from the middle before it goes behind the globe.
    const limb = (lat: number) => {
      const q = (-Math.tan(lat) * sin) / cos;
      return q <= -1 ? Math.PI : q >= 1 ? 0 : Math.acos(q);
    };
    const x = (lat: number, d: number) => R * Math.cos(lat) * Math.sin(d);
    const y = (lat: number, d: number) =>
      R - R * (Math.sin(lat) * cos - Math.cos(lat) * sin * Math.cos(d));
    const point = (lat: number, d: number) =>
      `${round(x(lat, d))} ${round(y(lat, d))}`;
    // A line of latitude is an ellipse here, so a part of it is one arc.
    const arc = (lat: number, from: number, to: number) => {
      const rx = R * Math.cos(lat);
      const large = Math.abs(to - from) > Math.PI ? 1 : 0;
      return `A${round(rx)} ${round(rx * Math.abs(sin))} 0 ${large} ${to > from ? 1 : 0} ${point(lat, to)}`;
    };
    // The ends of a line hang lower than its middle, so a line that shows does so in the middle.
    const shown = lines.filter(
      ({ lat }) =>
        limb(lat) > 0 && y(lat, 0) < height + R * thick && lat - tilt * RAD > 0,
    );
    return { limb, x, y, point, arc, shown };
  };

  return {
    sea(tilt: number): string {
      const { limb, point, arc, shown } = at(tilt);
      return shown
        .map(({ lat }) => {
          const end = limb(lat);
          return `M${point(lat, -end)}${arc(lat, -end, end)}`;
        })
        .join("");
    },
    land(lon: number, tilt: number): string {
      const { limb, x, y, point, arc, shown } = at(tilt);
      let path = "";
      for (const { lat, land } of shown) {
        const [top, bottom] = [lat + thick, lat - thick];
        const [end, topEnd, bottomEnd] = [limb(lat), limb(top), limb(bottom)];
        for (const [west, east] of land) {
          const start = ((((west - lon) % 360) + 540) % 360) - 180;
          for (const turn of [0, -360]) {
            const from = (start + turn) * RAD;
            const to = (start + turn + east - west) * RAD;
            const clip = (d: number, by: number) =>
              Math.max(-by, Math.min(by, d));
            const [a, b] = [clip(from, end), clip(to, end)];
            // Behind the globe, below the picture, or past its sides.
            if (b - a < 0.002) continue;
            if (from * to > 0 && Math.min(y(lat, a), y(lat, b)) > height + 10)
              continue;
            if (
              Math.abs(a) < Math.PI / 2 &&
              Math.abs(b) < Math.PI / 2 &&
              (x(lat, b) < -half || x(lat, a) > half)
            )
              continue;
            const [ta, tb] = [clip(from, topEnd), clip(to, topEnd)];
            const [ba, bb] = [clip(from, bottomEnd), clip(to, bottomEnd)];
            path += `M${point(top, ta)}${arc(top, ta, tb)}L${point(bottom, bb)}${arc(bottom, bb, ba)}Z`;
          }
        }
      }
      return path;
    },
  };
}
