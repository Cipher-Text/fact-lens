import { Fragment } from "react";

import { AdSlot } from "@/components/ads/AdSlot";
import { dividerColumn } from "@/components/layout/Divider";
import { Rail } from "@/components/layout/Rail";
import { Shell } from "@/components/layout/Shell";
import { WithRail } from "@/components/layout/WithRail";
import { Wrapper } from "@/components/layout/Wrapper";
import type { CategoryBlock as CategoryBlockData, Lang, Poll } from "@/content";
import { categoryLabel } from "@/lib/category-label";
import { localizedPath, type Dictionary } from "@/i18n";

import { CategoryBlock } from "./CategoryBlock";
import { DailyPoll } from "./DailyPoll";

/** One row of CategoryBlocks: 1 per row on phones, 2 from 600 (LAY-07). The category page uses it too. */
export const groupedRow =
  "grid grid-cols-1 gap-x-(--grid-column-gap) gap-y-(--grid-row-gap) sm:grid-cols-2";

/** The homepage has 3 ad-inset slots or fewer (spacing-layout-system.md Section 9). */
export const MAX_INSETS = 3;

type GroupedCategoriesSectionProps = {
  lang: Lang;
  categories: CategoryBlockData[];
  poll: Poll | null;
  t: Dictionary;
  className?: string;
};

/**
 * The server sets which rows have an ad-inset before them (DR-276): none after a row
 * with only text stories, and 3 or fewer in all. No run-time height check.
 */
export function insetBefore(rows: CategoryBlockData[][]): boolean[] {
  let count = 0;
  return rows.map((_, index) => {
    const previous = rows[index - 1];
    const show =
      !!previous &&
      count < MAX_INSETS &&
      previous.some((block) => block.stories.some((story) => story.image));
    if (show) count += 1;
    return show;
  });
}

function pairs<T>(items: T[]): T[][] {
  const rows: T[][] = [];
  for (let i = 0; i < items.length; i += 2) rows.push(items.slice(i, i + 2));
  return rows;
}

/**
 * P-3 Grouped categories (spacing-layout-system.md 7.2 to 7.4 and 9). The wrapper has
 * rows of two categories (one per row on phones, LAY-07) with an ad-inset between rows,
 * at wrapper width; 3 or fewer, none after a text-only row (DR-276). An odd last category keeps
 * its size and the other half of its row stays empty (7.3). The rail has the daily poll
 * (DR-239) and, from 1024px, when the rail is a column, the ad-rail space-module below it
 * (DR-240, DR-242; tajmin, 4 Nov 2026, was from 1280); below 1024px the rail is under the
 * wrapper, with no rail ad (LAY-05). The source order is the phone reading
 * order: A, B, ad, C, D, poll (LAY-14).
 */
export function GroupedCategoriesSection({
  lang,
  categories,
  poll,
  t,
  className,
}: GroupedCategoriesSectionProps) {
  const rows = pairs(categories);
  const insets = insetBefore(rows);
  return (
    <Shell as="div" data-section="grouped" className={className}>
      <WithRail className={dividerColumn.rail}>
        <Wrapper data-grouped-wrapper className="grid gap-y-(--space-module)">
          {rows.map((row, index) => (
            <Fragment key={row[0].category}>
              {insets[index] ? (
                <AdSlot variant="inset" lang={lang} strings={t.ads} />
              ) : null}
              <div data-grouped-row className={groupedRow}>
                {row.map((block) => (
                  <CategoryBlock
                    key={block.category}
                    name={block.category}
                    heading={categoryLabel(t.categories, block.category, block.name)}
                    href={localizedPath(lang, `/category/${block.category}`)}
                    stories={block.stories}
                    t={t}
                  />
                ))}
              </div>
            </Fragment>
          ))}
        </Wrapper>
        <Rail
          data-grouped-rail
          className="flex flex-col gap-y-(--space-module)"
        >
          {poll ? <DailyPoll poll={poll} strings={t.poll} /> : null}
          <AdSlot variant="rail" lang={lang} strings={t.ads} />
        </Rail>
      </WithRail>
    </Shell>
  );
}
