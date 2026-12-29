// The sizes and views of the Footer globe (component-system.md C-21, Globe). draw.ts makes the
// globe from them, for the still pictures and for the moving globe.

export const RAD = Math.PI / 180;
/** A land line, as a share of the space between two lines. */
export const DUTY = 0.62;
export const SEA_OPACITY = 0.4;
/** Bangladesh, the first view. */
export const HOME: View = { lon: 90.4, lat: 23.7 };

/** A place that the globe turns to the middle line. */
export type View = { lon: number; lat: number };

/** The region views (C-21, Motion). A region with no view here does not turn the globe. */
export const REGION_VIEWS: Readonly<Record<string, View | undefined>> = {
  americas: { lon: -92, lat: 18 },
  europe: { lon: 15, lat: 49 },
  russia: { lon: 92, lat: 61 },
  "middle-east": { lon: 45, lat: 27 },
  "south-asia": { lon: 78, lat: 21 },
  china: { lon: 104, lat: 34 },
  asia: { lon: 112, lat: 14 },
  oceania: { lon: 134, lat: -25 },
};

export type Sizes = {
  radius: number;
  /** Bangladesh, below the top of the globe. */
  depth: number;
  /** The base of the space between two lines (latitudes). */
  step: number;
};

// At 390, 1440 and 1600 (tajmin, 25 Dec 2026: "B: cap at 1600 and smaller"). The radius is
// also in components.css, --footer-globe-radius. The widest picture is drawn at 1440 and scales
// from there, so only the radius uses the 1600 stop.
const STOPS = {
  radius: [330, 780, 870],
  depth: [118, 224, 247],
  step: [6.5, 8, 8.2],
} as const;

/** The sizes at a Footer width; they grow evenly between the stops. */
export function sizesAt(width: number): Sizes {
  const at = ([a, b, c]: readonly [number, number, number]) => {
    if (width <= 390) return a;
    if (width <= 1440) return a + ((b - a) * (width - 390)) / 1050;
    return b + ((c - b) * (Math.min(width, 1600) - 1440)) / 160;
  };
  return {
    radius: at(STOPS.radius),
    depth: at(STOPS.depth),
    step: at(STOPS.step),
  };
}

export type Picture = {
  name: string;
  drawnAt: number;
  reach: number;
  drop: number;
};

/**
 * The still pictures, one per breakpoint tier: the space between the lines does not grow in
 * proportion to the radius, so one picture does not fit every width. The CSS scales a picture
 * by the radius.
 * drawnAt: the Footer width of the drawing. reach: half the picture width over the radius; it
 * covers the widest Footer of the tier. drop: the picture height over the radius; it covers
 * the narrowest.
 */
export const PICTURES: readonly Picture[] = [
  { name: "globe-base", drawnAt: 390, reach: 0.72, drop: 0.945 },
  { name: "globe-sm", drawnAt: 768, reach: 0.855, drop: 0.825 },
  { name: "globe-lg", drawnAt: 1152, reach: 0.905, drop: 0.69 },
  { name: "globe-xl", drawnAt: 1440, reach: 0.93, drop: 0.645 },
];

/** The picture width over the radius: --footer-globe-mask-ratio in components.css. */
export function pictureRatio({ drawnAt, reach }: Picture): number {
  const { radius } = sizesAt(drawnAt);
  return (2 * Math.ceil(radius * reach)) / radius;
}

/**
 * The tilt, in degrees, that puts a latitude `depth` below the top of the globe. From 0 to 50
 * south only: near a pole the lines of latitude look like rings.
 */
export function tiltFor(lat: number, { radius, depth }: Sizes): number {
  const tilt = lat - Math.asin((radius - depth) / radius) / RAD;
  return Math.max(-50, Math.min(0, tilt));
}

/** The degrees from one longitude to another, the short way: -180 to 180. */
export function shortWay(from: number, to: number): number {
  return ((((to - from + 180) % 360) + 360) % 360) - 180;
}

/** Ease in and out, for a progress of 0 to 1. */
export function easeInOut(k: number): number {
  return k < 0.5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2;
}

/**
 * The latitudes of the lines, in degrees, from north to south. A line belongs to the globe: it
 * keeps its latitude, and with it its pieces of land, at every tilt. One line goes through
 * Bangladesh, and there the space between two lines in the first view is
 * step x (0.42 + 0.58 x (1 - (v / radius)²)^¼).
 */
export function latitudes({ radius, depth, step }: Sizes): {
  lats: number[];
  /** The space between two lines. */
  every: number;
} {
  const v = radius - depth;
  const across = Math.sqrt(radius ** 2 - v ** 2);
  const gap = step * (0.42 + 0.58 * Math.sqrt(across / radius));
  const every = gap / across / RAD;
  const lats: number[] = [];
  const north = Math.floor((89 - HOME.lat) / every);
  for (let i = north; HOME.lat + i * every > -89; i--)
    lats.push(HOME.lat + i * every);
  return { lats, every };
}
