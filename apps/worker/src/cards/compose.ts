import { join } from 'node:path';
import sharp from 'sharp';

export interface Rect { x: number; y: number; width: number; height: number }
export interface ComposeSpec {
  /** The opacities default to 0.8 at both ends; 0 at the start keeps that side of the photo clear. */
  gradient?: { from: string; to: string; direction?: 'vertical' | 'horizontal'; fromOpacity?: number; toOpacity?: number };
  frame?: { color: string; width: number };
  headlineRegion: Rect;
  bylineRegion?: Rect;
  fontSize?: number;
  bylineFontSize?: number;
  textColor?: string;
}
export interface ComposeInput {
  width: number; height: number; spec: ComposeSpec; photo: Buffer;
  crop: Rect; headline: string; byline?: string;
}

/** Return the source pixel rectangle after fitting the requested crop to the output ratio. */
export function calculateCrop(sourceWidth: number, sourceHeight: number, crop: Rect, outputWidth: number, outputHeight: number): Rect {
  let x = Math.round(crop.x * sourceWidth), y = Math.round(crop.y * sourceHeight);
  let width = Math.round(crop.width * sourceWidth), height = Math.round(crop.height * sourceHeight);
  const ratio = outputWidth / outputHeight;
  if (width / height > ratio) {
    const fittedWidth = Math.max(1, Math.round(height * ratio));
    x += Math.floor((width - fittedWidth) / 2); width = fittedWidth;
  } else if (width / height < ratio) {
    const fittedHeight = Math.max(1, Math.round(width / ratio));
    y += Math.floor((height - fittedHeight) / 2); height = fittedHeight;
  }
  return { x, y, width, height };
}

const escapeXml = (text: string) => text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c]!);
const color = (value: string) => {
  if (!/^#[\da-f]{3}(?:[\da-f]{3})?$/i.test(value)) throw new Error(`Invalid template color: ${value}`);
  return value;
};

const fontPath = (name: string) => join(__dirname, '../../assets/fonts', name);
const FONT_FAMILY = 'Noto Sans,Noto Sans Bengali';

/**
 * Loading a font file makes it known to the text renderer for the rest of the process. Both are loaded before any
 * text is drawn, so a headline that mixes Bangla and English finds each letter in a bundled font.
 */
let fontsLoaded: Promise<unknown> | undefined;
const loadFonts = () => (fontsLoaded ??= (async () => {
  for (const [family, file] of [['Noto Sans', 'NotoSans-Regular.ttf'], ['Noto Sans Bengali', 'NotoSansBengali-Regular.ttf']] as const) {
    await sharp({ text: { text: 'a', font: `${family} 12`, fontfile: fontPath(file) } }).raw().toBuffer();
  }
})());

/**
 * The text as a transparent image, wrapped to the region's width. The template's size is the largest used: a long
 * text is made smaller until all of it fits, and one that does not fit at under half that size is refused,
 * because a card with a cut-off headline must not be produced.
 */
export async function renderText(text: string, region: Rect, fontSize: number, fill: string): Promise<{ input: Buffer; width: number; height: number; fontSize: number }> {
  await loadFonts();
  const smallest = Math.max(10, Math.floor(fontSize * 0.45));
  for (let size = Math.max(smallest, Math.floor(fontSize)); size >= smallest; size = Math.floor(size * 0.93)) {
    const { data, info } = await sharp({
      text: {
        text: `<span foreground="${fill}">${escapeXml(text)}</span>`,
        font: `${FONT_FAMILY} ${size}`, width: region.width, wrap: 'word', rgba: true, dpi: 72,
      },
    }).png().toBuffer({ resolveWithObject: true });
    if (info.width <= region.width && info.height <= region.height) return { input: data, width: info.width, height: info.height, fontSize: size };
  }
  throw new Error('The text is too long for this template');
}

export async function composeCard(input: ComposeInput): Promise<Buffer> {
  const { width, height, crop, headline, spec } = input;
  if (!Number.isInteger(width) || !Number.isInteger(height) || width <= 0 || height <= 0) throw new Error('Output width and height must be positive integers');
  if (!crop || ![crop.x, crop.y, crop.width, crop.height].every(Number.isFinite) || crop.x < 0 || crop.y < 0 || crop.width <= 0 || crop.height <= 0 || crop.x + crop.width > 1 || crop.y + crop.height > 1) throw new Error('Crop must be a positive rectangle within 0 to 1');
  if (headline.length > 300) throw new Error('Headline must be 300 characters or fewer');
  if (!Buffer.isBuffer(input.photo) || input.photo.length === 0) throw new Error('Photo must be a decodable image');
  let metadata: sharp.Metadata;
  try { metadata = await sharp(input.photo, { failOn: 'error', limitInputPixels: 40_000_000 }).metadata(); }
  catch { throw new Error('Photo must be a decodable image'); }
  if (!metadata.width || !metadata.height) throw new Error('Photo must be a decodable image');

  const extract = calculateCrop(metadata.width, metadata.height, crop, width, height);
  const background = sharp(input.photo, { failOn: 'error', limitInputPixels: 40_000_000 }).extract({ left: extract.x, top: extract.y, width: extract.width, height: extract.height }).resize(width, height, { fit: 'fill' });
  const overlays: sharp.OverlayOptions[] = [];
  const gradient = spec.gradient;
  const svgParts: string[] = [];
  const texts: sharp.OverlayOptions[] = [];
  if (gradient) {
    const from = color(gradient.from), to = color(gradient.to);
    const horizontal = gradient.direction === 'horizontal';
    const opacity = (value = 0.8) => {
      if (!Number.isFinite(value) || value < 0 || value > 1) throw new Error('Gradient opacity must be from 0 to 1');
      return value;
    };
    svgParts.push(`<defs><linearGradient id="g" x1="0" y1="0" x2="${horizontal ? 1 : 0}" y2="${horizontal ? 0 : 1}"><stop offset="0" stop-color="${from}" stop-opacity="${opacity(gradient.fromOpacity)}"/><stop offset="1" stop-color="${to}" stop-opacity="${opacity(gradient.toOpacity)}"/></linearGradient></defs><rect width="${width}" height="${height}" fill="url(#g)"/>`);
  }
  const textColor = color(spec.textColor ?? '#ffffff');
  const addText = async (text: string, region: Rect | undefined, size: number) => {
    if (!region || !text) return;
    if (region.x < 0 || region.y < 0 || region.width <= 0 || region.height <= 0 || region.x + region.width > width || region.y + region.height > height) throw new Error('Text region must fit inside the output dimensions');
    const rendered = await renderText(text, region, size, textColor);
    texts.push({ input: rendered.input, left: region.x, top: region.y });
  };
  await addText(headline, spec.headlineRegion, spec.fontSize ?? 48);
  await addText(input.byline ?? '', spec.bylineRegion, spec.bylineFontSize ?? 24);
  // The gradient lies under the text and the frame over it.
  const layer = (parts: string[]) => {
    if (parts.length) overlays.push({ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${parts.join('')}</svg>`) });
  };
  layer(svgParts.splice(0));
  overlays.push(...texts);
  if (spec.frame) {
    const frameColor = color(spec.frame.color);
    if (!Number.isFinite(spec.frame.width) || spec.frame.width < 0) throw new Error('Frame width must be non-negative');
    if (spec.frame.width > 0) svgParts.push(`<rect x="${spec.frame.width / 2}" y="${spec.frame.width / 2}" width="${width - spec.frame.width}" height="${height - spec.frame.width}" fill="none" stroke="${frameColor}" stroke-width="${spec.frame.width}"/>`);
  }
  layer(svgParts);
  return background.composite(overlays).webp({ quality: 90, effort: 4 }).toBuffer();
}
