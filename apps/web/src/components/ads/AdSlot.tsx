import { adSelectionSchema, type AdSelection } from "@fact-lens/contracts";

import { getAd, type AdSlotId, type Lang } from "@/content";
import type { Dictionary } from "@/i18n";
import { apiBase, apiGet, apiLocale } from "@/lib/api/client";
import { cn } from "@/lib/utils";

export type AdSlotVariant = "top" | "band" | "inset" | "rail" | "inline";

type Tier = { media: string; size: string };

// One <source> per tier, widest first; the first match wins (spacing-layout-system.md
// 9.2). 21rem is 336px, 48rem 768px, 64rem 1024px, 80rem 1280px. The creative sizes come
// from the slot table in Section 9 and the sheet C-16; `fallback` is the phone size.
const tiers: Record<
  AdSlotVariant,
  { slot: AdSlotId; sources: Tier[]; fallback: string }
> = {
  top: {
    slot: "ad-top",
    sources: [
      { media: "(min-width: 64rem)", size: "970x250" },
      { media: "(min-width: 48rem)", size: "728x90" },
    ],
    fallback: "320x100",
  },
  band: {
    slot: "ad-band",
    sources: [
      { media: "(min-width: 64rem)", size: "970x250" },
      { media: "(min-width: 48rem)", size: "728x90" },
      { media: "(min-width: 21rem)", size: "336x280" },
    ],
    fallback: "300x250",
  },
  inset: {
    slot: "ad-inset",
    sources: [{ media: "(min-width: 80rem)", size: "728x90" }],
    fallback: "300x250",
  },
  rail: { slot: "ad-rail", sources: [], fallback: "300x600" },
  // Article pages (wild card): ad-inline has no sizes in the spec yet ("Later"), so it
  // is a 300×250 box in the reading column at every width and borrows the ad-inset mock
  // creative. UNRESOLVED_DESIGN_SYSTEM.
  inline: { slot: "ad-inset", sources: [], fallback: "300x250" },
};

// The row: top and band are full-width rows, inset is at wrapper width, rail is the rail
// box, shown whenever the rail is a column beside the wrapper: from 1024, as WithRail
// (LAY-05), on every page (tajmin, 4 Nov 2026; was from 1280, DR-245). `ad-row` and
// `ad-inset` come from layout.css.
export const rowClass: Record<AdSlotVariant, string> = {
  top: "ad-row",
  band: "ad-row",
  inset: "ad-inset",
  rail: "hidden lg:grid justify-items-center",
  inline: "ad-inset",
};

// The reserved creative box (LAY-10, LAY-19): sizes from the --ad-* tokens in px.
export const boxClass: Record<AdSlotVariant, string> = {
  top: "w-(--ad-top-w) max-w-full h-(--ad-top-h)",
  band: "w-full h-(--ad-band-h)",
  inset: "w-(--ad-inset-w) max-w-full h-(--ad-inset-h)",
  rail: "w-(--ad-rail-w) h-(--ad-rail-h) items-start",
  inline: "w-(--ad-inline-w) max-w-full h-(--ad-inline-h)",
};

type AdSlotProps = {
  variant: AdSlotVariant;
  lang: Lang;
  strings: Dictionary["ads"];
  /** The section the page is about, by key (for example `geopolitics`), so an ad aimed at a section can show there. */
  category?: string;
};

/**
 * AdSlot (C-16): one ad row. A surface-alt band with a 24px label line, then the
 * reserved creative box with the creative centered. No padding, margin or gutter
 * (LAY-09); the section around it owns space-module (LAY-12). Never sticky (LAY-11).
 * One <picture> with a <source> per tier, so the browser loads only the file for the
 * current tier. Only `top` loads at once; the others are lazy (9.1). Not a landmark: a
 * div with no aria-label; the visible label names the slot and is not hidden (DR-266).
 */
type Device = "desktop" | "mobile";

/**
 * The ad the API picks for this placement (ADR-070), or null. Any failure (no API, flag off, no live ad) gives null,
 * and the slot then shows what `empty` gives.
 */
async function liveAd(
  slot: AdSlotId,
  lang: Lang,
  device: Device,
  category: string | undefined,
): Promise<AdSelection["ad"]> {
  try {
    const query = new URLSearchParams({ locale: apiLocale(lang), device });
    if (category) query.set("category", category);
    const { ad } = await apiGet(`/public/ads/${slot}?${query}`, adSelectionSchema);
    return ad;
  } catch {
    return null;
  }
}

/** One live ad in its slot. `eager` loads the picture at once; only the top row does, and only when it is the one shown. */
function LiveAd({
  ad,
  variant,
  strings,
  eager,
}: {
  ad: NonNullable<AdSelection["ad"]>;
  variant: AdSlotVariant;
  strings: Dictionary["ads"];
  eager: boolean;
}) {
  const { slot } = tiers[variant];
  return (
    <div
      data-ad-slot={variant === "inline" ? "ad-inline" : slot}
      data-ad-live=""
      className={cn(rowClass[variant], "bg-surface-alt")}
    >
      <p className="flex min-h-(--ad-label) items-center font-ui text-xs leading-tight font-semibold text-ink-muted">
        {strings.label}
      </p>
      <div className={cn("flex justify-center", boxClass[variant])}>
        <a
          href={ad.clickUrl}
          target={ad.openInNewTab ? "_blank" : undefined}
          rel="sponsored noopener"
          className="flex max-h-full max-w-full items-center justify-center"
        >
          <img
            src={ad.imageUrl}
            alt={ad.title}
            loading={eager ? "eager" : "lazy"}
            decoding="async"
            className="block max-h-full max-w-full object-contain"
          />
        </a>
      </div>
    </div>
  );
}

/**
 * The page is built on the server and may be cached, so it cannot know the reader's device. It asks for the ad of
 * each device and shows the one that fits the width: from `md` (768) the desktop ad, below it the mobile ad. When both
 * are the same ad (the usual case, an ad for everyone) it is drawn once. A device with no live ad gets no slot.
 */
export async function AdSlot({ variant, lang, strings, category }: AdSlotProps) {
  const { slot } = tiers[variant];
  const [desktop, mobile] = await Promise.all([
    liveAd(slot, lang, "desktop", category),
    liveAd(slot, lang, "mobile", category),
  ]);
  // Readers never see the sample ad (ADR-084). It stands in where the site runs with no API, and in development, so
  // that the slots can be seen before an ad is booked.
  const sample = !apiBase() || process.env.NODE_ENV === "development";
  const empty = sample ? AdSlotPlaceholder({ variant, lang, strings }) : null;
  if (!desktop && !mobile) return empty;
  const eager = variant === "top";
  if (desktop && mobile && desktop.id === mobile.id) {
    return <LiveAd ad={desktop} variant={variant} strings={strings} eager={eager} />;
  }
  return (
    <>
      <div className="hidden md:contents">
        {desktop ? (
          <LiveAd ad={desktop} variant={variant} strings={strings} eager={false} />
        ) : (
          empty
        )}
      </div>
      <div className="contents md:hidden">
        {mobile ? (
          <LiveAd ad={mobile} variant={variant} strings={strings} eager={false} />
        ) : (
          empty
        )}
      </div>
    </>
  );
}

/**
 * The placeholder: the mock creative for the slot, sized by the tiers. Synchronous, so the page views can be rendered
 * in tests without the API; `AdSlot` falls back to it only there.
 */
export function AdSlotPlaceholder({ variant, lang, strings }: AdSlotProps) {
  const { slot, sources, fallback } = tiers[variant];
  const ad = getAd(slot, lang);
  const bySize = new Map(
    ad.creatives.map((c) => [`${c.width}x${c.height}`, c]),
  );
  const fallbackCreative = bySize.get(fallback);
  if (!fallbackCreative)
    throw new Error(`No ${fallback} mock creative for slot: ${slot}`);

  return (
    <div
      data-ad-slot={variant === "inline" ? "ad-inline" : slot}
      className={cn(rowClass[variant], "bg-surface-alt")}
    >
      <p className="flex min-h-(--ad-label) items-center font-ui text-xs leading-tight font-semibold text-ink-muted">
        {strings.label}
      </p>
      <div className={cn("flex justify-center", boxClass[variant])}>
        <a
          href={ad.link}
          target="_blank"
          rel="sponsored noopener"
          className="flex max-h-full max-w-full items-center justify-center"
        >
          <picture>
            {sources.map(({ media, size }) => {
              const creative = bySize.get(size);
              return creative ? (
                <source
                  key={size}
                  media={media}
                  srcSet={creative.src}
                  width={creative.width}
                  height={creative.height}
                />
              ) : null;
            })}
            <img
              src={fallbackCreative.src}
              width={fallbackCreative.width}
              height={fallbackCreative.height}
              alt={ad.alt}
              loading={variant === "top" ? "eager" : "lazy"}
              decoding="async"
              className="block max-h-full max-w-full object-contain"
            />
          </picture>
        </a>
      </div>
    </div>
  );
}
