// Makes the still globe of the Footer (component-system.md C-21, Globe): one SVG file for each
// of the PICTURES, in public/footer/, used as a CSS mask by the footer-globe utility
// (components.css). The moving globe has the same drawing (globe/draw.ts).
// Run: node scripts/footer-globe/still.mjs (Node 22.18 or later: it reads TypeScript files).
import { writeFileSync } from "node:fs";
import { registerHooks } from "node:module";

// The files of the globe import each other with no ".ts", which Node does not find by itself.
registerHooks({
  resolve: (name, context, next) =>
    next(/^\.\/\w+$/.test(name) ? `${name}.ts` : name, context),
});
const { globeDrawing } =
  await import("../../src/components/footer/globe/draw.ts");
const { HOME, PICTURES, SEA_OPACITY, pictureRatio, sizesAt, tiltFor } =
  await import("../../src/components/footer/globe/geometry.ts");

for (const picture of PICTURES) {
  const sizes = sizesAt(picture.drawnAt);
  const height = Math.ceil(sizes.radius * picture.drop);
  const width = Math.round(sizes.radius * pictureRatio(picture));
  const drawing = globeDrawing(sizes, { half: width / 2, height });
  const tilt = tiltFor(HOME.lat, sizes);
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${-width / 2} 0 ${width} ${height}">` +
    `<path fill="none" stroke="#000" stroke-opacity="${SEA_OPACITY}" d="${drawing.sea(tilt)}"/><path d="${drawing.land(HOME.lon, tilt)}"/></svg>\n`;
  writeFileSync(
    new URL(`../../public/footer/${picture.name}.svg`, import.meta.url),
    svg,
  );
  console.log(
    `${picture.name}.svg: ${(svg.length / 1024).toFixed(1)} KB, width / radius ${pictureRatio(picture).toFixed(4)}`,
  );
}
