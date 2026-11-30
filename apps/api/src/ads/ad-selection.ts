/** One ad that is live in its campaign and placement, before the reader's device, locale and category are checked. */
export interface AdCandidate {
  id: string;
  mediaAssetId: string;
  title: string;
  openInNewTab: boolean;
  weight: number;
  deviceTarget: 'all' | 'desktop' | 'mobile';
  locale: string | null;
  categoryIds: string[];
}

/** What the public site tells the API about the reader. A missing value matches only ads that do not target it. */
export interface SelectionContext {
  device: 'desktop' | 'mobile' | null;
  locale: string | null;
  categoryId: string | null;
}

/**
 * Whether an ad may show to this reader. An ad with a target shows only where that target matches; a target the
 * reader does not give (no device, no locale, no category) excludes the ad (ADR-070).
 */
export function matches(ad: AdCandidate, ctx: SelectionContext): boolean {
  if (ad.deviceTarget !== 'all' && ad.deviceTarget !== ctx.device) return false;
  if (ad.locale !== null && ad.locale !== ctx.locale) return false;
  if (ad.categoryIds.length > 0 && (ctx.categoryId === null || !ad.categoryIds.includes(ctx.categoryId))) return false;
  return true;
}

/** A weighted choice among the ads that match. `random` returns a number in [0, 1). */
export function chooseAd(ads: AdCandidate[], ctx: SelectionContext, random: () => number = Math.random): AdCandidate | null {
  const eligible = ads.filter((ad) => matches(ad, ctx));
  const total = eligible.reduce((sum, ad) => sum + ad.weight, 0);
  if (total === 0) return null;
  let pick = random() * total;
  for (const ad of eligible) {
    pick -= ad.weight;
    if (pick < 0) return ad;
  }
  return eligible[eligible.length - 1] ?? null;
}
