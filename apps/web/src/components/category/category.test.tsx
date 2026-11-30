import { render, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

// AdSlot reads the live ad on the server; these view tests render synchronously, so they show the placeholder.
// AdSlot's own tests cover the live path.
vi.mock("@/components/ads/AdSlot", async (importOriginal) => {
  const mod = await importOriginal<typeof import("@/components/ads/AdSlot")>();
  return { ...mod, AdSlot: mod.AdSlotPlaceholder };
});

import { getCategoryPage } from "@/content";
import { getDictionary } from "@/i18n";

import { CategoryFormatsSection } from "./CategoryFormatsSection";
import { CategoryPageView } from "./CategoryPageView";

// MissingTranslationNote reads the query string; a plain category link has none.
vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(),
}));

// The analysis and opinion row of the category page (DR-415, layout 7B.1).
function renderRow(
  category: "economy" | "security",
  lang: "bn" | "en",
  drop: "none" | "analysis" | "opinion" | "both" = "none",
) {
  const page = getCategoryPage(category, lang);
  const analysis = drop === "analysis" || drop === "both" ? [] : page.analysis;
  const opinion = drop === "opinion" || drop === "both" ? [] : page.opinion;
  return render(
    <CategoryFormatsSection
      lang={lang}
      analysis={analysis}
      opinion={opinion}
      t={getDictionary(lang)}
    />,
  );
}

const blocks = (container: HTMLElement) =>
  [...container.querySelectorAll("[data-category-block]")].map((el) =>
    el.getAttribute("data-category-block"),
  );

describe("CategoryFormatsSection", () => {
  for (const lang of ["bn", "en"] as const) {
    const t = getDictionary(lang);

    it(`${lang}: Analysis at the start, Opinion at the end, each with its heading and hub link`, () => {
      const { container } = renderRow("economy", lang);
      expect(blocks(container)).toEqual(["analysis", "opinion"]);
      const prefix = lang === "en" ? "/en" : "";
      for (const format of ["analysis", "opinion"] as const) {
        const block = container.querySelector<HTMLElement>(
          `[data-category-block="${format}"]`,
        )!;
        expect(
          within(block).getByRole("heading", { level: 2 }).textContent,
        ).toBe(t.analysisOpinion[format]);
        const links = within(block)
          .getAllByRole("link")
          .map((a) => a.getAttribute("href"));
        expect(links.at(-1)).toBe(`${prefix}/${format}`);
      }
    });

    it(`${lang}: Opinion uses the quote rows, no image; Analysis keeps the feature card`, () => {
      const { container } = renderRow("economy", lang);
      const opinion = container.querySelector<HTMLElement>(
        '[data-category-block="opinion"]',
      )!;
      expect(opinion.querySelectorAll("li")).toHaveLength(
        getCategoryPage("economy", lang).opinion.length,
      );
      expect(opinion.querySelectorAll(".story-media")).toHaveLength(0);
      expect(opinion.querySelectorAll("[data-author]").length).toBeGreaterThan(
        0,
      );
      const analysis = container.querySelector<HTMLElement>(
        '[data-category-block="analysis"]',
      )!;
      expect(analysis.querySelectorAll(".story-media")).toHaveLength(1);
    });
  }

  it("sparse (7.3): an empty block is not shown; both empty removes the row", () => {
    // Security has no opinion in the mock data: Analysis only.
    expect(blocks(renderRow("security", "en").container)).toEqual(["analysis"]);
    expect(blocks(renderRow("economy", "en", "analysis").container)).toEqual([
      "opinion",
    ]);
    expect(renderRow("economy", "en", "both").container.innerHTML).toBe("");
  });
});

describe("CategoryPageView spacing (LAY-12)", () => {
  const moreClass = (page: ReturnType<typeof getCategoryPage>) =>
    render(<CategoryPageView page={page} />)
      .container.querySelector('[data-section="category-more"]')!
      .getAttribute("class") ?? "";

  it("More stories takes space-module after an ad row only", () => {
    const page = getCategoryPage("economy", "en");
    // Most read and its ad row before More stories.
    expect(moreClass(page)).toContain("pt-(--space-module)");
    // No Most read: the formats row, a section, comes before More stories.
    expect(moreClass({ ...page, mostRead: [] })).not.toContain(
      "pt-(--space-module)",
    );
    // No Most read and no formats row: the cover ad row comes before More stories.
    expect(
      moreClass({ ...page, mostRead: [], analysis: [], opinion: [] }),
    ).toContain("pt-(--space-module)");
  });
});

describe("CategoryCoverSection hidden name (DR-469)", () => {
  it.each([
    ["en", "Main story"],
    ["bn", "প্রধান খবর"],
  ] as const)("%s: the cover heading is %s", (lang, name) => {
    const { container } = render(
      <CategoryPageView page={getCategoryPage("economy", lang)} />,
    );
    expect(container.querySelector("#category-cover-title")).toHaveTextContent(
      name,
    );
  });
});
