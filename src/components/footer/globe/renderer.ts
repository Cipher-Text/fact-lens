import { globeDrawing } from "./draw";
import {
  HOME,
  SEA_OPACITY,
  easeInOut,
  shortWay,
  sizesAt,
  tiltFor,
  type Picture,
  type View,
} from "./geometry";

// The moving globe of the Footer (component-system.md C-21, Motion): an SVG with two paths.
// FooterGlobe loads this file only when the Footer is near the screen.

/** West to east, degrees a second (DR-503). */
const SPEED = 2;
/** 30 draws a second at most; the 1ms is for a screen whose frames are not quite even. */
const FRAME = 1000 / 30 - 1;

export type GlobeLayout = {
  /** The still picture that shows now, and the radius it is drawn at, in CSS pixels. */
  picture: Picture;
  radius: number;
  width: number;
  height: number;
};

export type Globe = {
  resize(layout: GlobeLayout): void;
  /** Turns to a place and holds it there; null tilts back to the first view and spins again. */
  face(view: View | null): void;
  start(): void;
  stop(): void;
};

/**
 * Draws the globe in an empty svg element, in its currentColor. turnTime: the time of a turn to
 * a region and of the tilt back, in milliseconds (--duration-globe-turn).
 */
export function createGlobe(
  svg: SVGSVGElement,
  layout: GlobeLayout,
  turnTime: number,
): Globe {
  const path = () =>
    svg.appendChild(
      document.createElementNS("http://www.w3.org/2000/svg", "path"),
    );
  const sea = path();
  sea.setAttribute("fill", "none");
  sea.setAttribute("stroke", "currentColor");
  sea.setAttribute("stroke-opacity", String(SEA_OPACITY));
  const land = path();
  land.setAttribute("fill", "currentColor");

  // The view: the longitude in the middle, and the tilt, which follows from the latitude.
  let sizes = sizesAt(layout.picture.drawnAt);
  let lon = HOME.lon;
  let tilt = tiltFor(HOME.lat, sizes);
  let held: View | null = null;
  let turn: { lon: number; by: number; tilt: number; time: number } | null =
    null;
  let drawing = globeDrawing(sizes, { half: 0, height: 0 });
  let frame = 0;
  let last = 0;

  const targetTilt = () => tiltFor((held ?? HOME).lat, sizes);
  const drawSea = () => sea.setAttribute("d", drawing.sea(tilt));
  const drawLand = () => land.setAttribute("d", drawing.land(lon, tilt));

  const tick = (now: number) => {
    frame = requestAnimationFrame(tick);
    if (!last) last = now;
    const elapsed = now - last;
    if (elapsed < FRAME) return;
    last = now;
    // After a pause the globe goes on from where it was.
    const time = Math.min(elapsed, 200);
    if (turn) {
      turn.time += time;
      const done = Math.min(1, turn.time / turnTime);
      const share = easeInOut(done);
      lon = (turn.lon + turn.by * share + 360) % 360;
      tilt = turn.tilt + (targetTilt() - turn.tilt) * share;
      if (done === 1) turn = null;
      drawSea();
    } else if (held) {
      return; // nothing moves: no draw
    } else {
      lon = (lon - (SPEED * time) / 1000 + 360) % 360;
    }
    drawLand();
  };

  const globe: Globe = {
    resize({ picture, radius, width, height }) {
      sizes = sizesAt(picture.drawnAt);
      const unit = radius / sizes.radius; // CSS pixels in one unit of the picture
      const half = width / unit / 2;
      svg.setAttribute(
        "viewBox",
        `${-half} 0 ${width / unit} ${height / unit}`,
      );
      drawing = globeDrawing(sizes, { half, height: height / unit });
      // During a turn the next frame sets the tilt for the new size.
      if (!turn) tilt = targetTilt();
      drawSea();
      drawLand();
    },
    face(view) {
      if (view === held) return;
      held = view;
      turn = { lon, by: view ? shortWay(lon, view.lon) : 0, tilt, time: 0 };
    },
    start() {
      if (frame) return;
      last = 0;
      frame = requestAnimationFrame(tick);
    },
    stop() {
      cancelAnimationFrame(frame);
      frame = 0;
    },
  };
  globe.resize(layout);
  return globe;
}
