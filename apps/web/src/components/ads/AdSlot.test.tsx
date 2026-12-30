import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bn } from "@/i18n/bn";
import { en } from "@/i18n/en";

import { AdSlot, type AdSlotVariant } from "./AdSlot";

// The API is not reachable in these tests, so every slot shows its placeholder unless a test sets a live ad.
const apiGet = vi.hoisted(() => vi.fn());
vi.mock("@/lib/api/client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api/client")>()),
  apiGet,
}));

/** Renders the async server component, as the page would. */
async function renderSlot(props: { variant: AdSlotVariant; lang: "en" | "bn"; strings: typeof en.ads; category?: string }) {
  return render(await AdSlot(props));
}

// C-16 AdSlot and spacing-layout-system.md Section 9.
const variants: { variant: AdSlotVariant; slot: string; box: string }[] = [
  { variant: "top", slot: "ad-top", box: "h-(--ad-top-h)" },
  { variant: "band", slot: "ad-band", box: "h-(--ad-band-h)" },
  { variant: "inset", slot: "ad-inset", box: "h-(--ad-inset-h)" },
  { variant: "rail", slot: "ad-rail", box: "h-(--ad-rail-h)" },
];

beforeEach(() => {
  apiGet.mockReset();
  apiGet.mockRejectedValue(new Error("no API in this test"));
});

afterEach(() => {
  cleanup();
});

describe("AdSlot", () => {
  for (const { variant, slot, box } of variants) {
    it(`${variant} reserves its height token and has no spacing (LAY-09, LAY-10, LAY-19)`, async () => {
      const { container } = await renderSlot({ variant, lang: "en", strings: en.ads });
      const row = container.firstElementChild as HTMLElement;
      expect(row).toHaveAttribute("data-ad-slot", slot);
      expect(row).toHaveClass("bg-surface-alt");
      expect(row.className).not.toMatch(/\b-?[pm][xytblrse]?-/);
      expect(row.className).not.toMatch(/\b(sticky|fixed)\b/);
      expect(row.innerHTML).toContain(box);
    });
  }

  it("is not a landmark; the visible label is in the page language (C-16, DR-266)", async () => {
    const { container } = await renderSlot({ variant: "band", lang: "bn", strings: bn.ads });
    const row = container.firstElementChild as HTMLElement;
    expect(row.tagName).toBe("DIV");
    expect(row).not.toHaveAttribute("aria-label");
    expect(screen.queryByRole("region")).toBeNull();
    expect(screen.getByText("বিজ্ঞাপন")).toBeVisible();
    expect(screen.getByText("বিজ্ঞাপন")).not.toHaveAttribute("aria-hidden");
    expect(screen.queryByText("Advertisement")).toBeNull();
  });

  it("uses one picture with a source per tier and a phone fallback (9.2)", async () => {
    const { container } = await renderSlot({ variant: "band", lang: "en", strings: en.ads });
    const sources = [...container.querySelectorAll("source")].map((s) => [
      s.getAttribute("media"),
      s.getAttribute("srcset"),
    ]);
    expect(sources).toEqual([
      ["(min-width: 64rem)", "/mock/ad-970x250.svg"],
      ["(min-width: 48rem)", "/mock/ad-728x90.svg"],
      ["(min-width: 21rem)", "/mock/ad-336x280.svg"],
    ]);
    const img = container.querySelector("img")!;
    expect(img).toHaveAttribute("src", "/mock/ad-300x250.svg");
    expect(img).toHaveAttribute("width", "300");
    expect(img).toHaveAttribute("height", "250");
  });

  it("links to the advertiser as sponsored, with alt text that names it (9.2)", async () => {
    const { container } = await renderSlot({ variant: "top", lang: "en", strings: en.ads });
    const link = container.querySelector("a")!;
    expect(link).toHaveAttribute("rel", "sponsored noopener");
    expect(link).toHaveAttribute("target", "_blank");
    expect(screen.getByRole("img")).toHaveAccessibleName(/Sample Advertiser/);
  });

  it("loads the top ad at once and lazy-loads the others (9.1)", async () => {
    for (const { variant } of variants) {
      const { container, unmount } = await renderSlot({ variant, lang: "en", strings: en.ads });
      expect(container.querySelector("img")).toHaveAttribute(
        "loading",
        variant === "top" ? "eager" : "lazy",
      );
      unmount();
    }
  });

  it("hides the rail under 1024 and shows its 300x600 creative whenever the rail is a column, from 1024", async () => {
    const { container } = await renderSlot({ variant: "rail", lang: "en", strings: en.ads });
    const row = container.firstElementChild as HTMLElement;
    expect(row).toHaveClass("hidden", "lg:grid");
    expect(row).not.toHaveClass("xl:grid");
    expect(container.querySelector("img")).toHaveAttribute("src", "/mock/ad-300x600.svg");
  });

  it("shows the live ad from the API when there is one (ADR-070)", async () => {
    apiGet.mockResolvedValue({
      ad: {
        id: "00000000-0000-4000-8000-000000000001",
        title: "Spring offer",
        imageUrl: "/public/media/m1/card",
        clickUrl: "/api/ads/go?t=abc.def",
        openInNewTab: true,
      },
    });
    const { container } = await renderSlot({ variant: "top", lang: "en", strings: en.ads });
    expect(container.firstElementChild).toHaveAttribute("data-ad-live");
    const link = container.querySelector("a")!;
    expect(link).toHaveAttribute("href", "/api/ads/go?t=abc.def");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "sponsored noopener");
    expect(screen.getByRole("img")).toHaveAttribute("src", "/public/media/m1/card");
    expect(screen.getByRole("img")).toHaveAccessibleName("Spring offer");
  });

  it("falls back to the placeholder when the API has no live ad", async () => {
    apiGet.mockResolvedValue({ ad: null });
    const { container } = await renderSlot({ variant: "top", lang: "en", strings: en.ads });
    expect(container.firstElementChild).not.toHaveAttribute("data-ad-live");
    expect(container.querySelector("img")).toHaveAttribute("src", "/mock/ad-320x100.svg");
  });

  it("asks for the ad of each device, with the language and the section", async () => {
    apiGet.mockResolvedValue({ ad: null });
    await renderSlot({ variant: "top", lang: "bn", strings: bn.ads, category: "geopolitics" });
    const urls = apiGet.mock.calls.map((c) => String(c[0])).sort();
    expect(urls).toEqual([
      "/public/ads/ad-top?locale=bn-BD&device=desktop&category=geopolitics",
      "/public/ads/ad-top?locale=bn-BD&device=mobile&category=geopolitics",
    ]);
  });

  it("draws one ad when both devices get the same ad, and one per width when they differ", async () => {
    const ad = (id: string, title: string) => ({
      ad: { id, title, imageUrl: `/public/media/${id}/hero`, clickUrl: `/api/ads/go?t=${id}`, openInNewTab: false },
    });
    apiGet.mockImplementation(async (path: string) =>
      path.includes("device=desktop") ? ad("00000000-0000-4000-8000-0000000000d1", "Desktop offer") : ad("00000000-0000-4000-8000-0000000000e1", "Mobile offer"),
    );
    const { container } = await renderSlot({ variant: "band", lang: "en", strings: en.ads });
    const shown = [...container.querySelectorAll("[data-ad-live] img")].map((i) => i.getAttribute("alt"));
    expect(shown).toEqual(["Desktop offer", "Mobile offer"]);
    expect(container.querySelector(".hidden.md\\:contents [data-ad-live]")).not.toBeNull();   // desktop: from md up
    expect(container.querySelector(".md\\:hidden [data-ad-live]")).not.toBeNull();            // mobile: below md
    for (const img of container.querySelectorAll("img")) expect(img).toHaveAttribute("loading", "lazy");
  });

  it("shows the placeholder for a device that has no live ad, and the live ad for the other", async () => {
    apiGet.mockImplementation(async (path: string) =>
      path.includes("device=desktop")
        ? { ad: { id: "00000000-0000-4000-8000-0000000000d1", title: "Desktop offer", imageUrl: "/public/media/x/hero", clickUrl: "/api/ads/go?t=x", openInNewTab: false } }
        : { ad: null },
    );
    const { container } = await renderSlot({ variant: "top", lang: "en", strings: en.ads });
    expect(container.querySelectorAll("[data-ad-live]")).toHaveLength(1);
    expect(container.querySelectorAll("[data-ad-slot]")).toHaveLength(2);
  });

  it("never shows the sample ad where the site has an API (ADR-084)", async () => {
    vi.stubEnv("FACTLENS_API_URL", "http://api.test");
    apiGet.mockResolvedValue({ ad: null });
    const { container } = await renderSlot({ variant: "top", lang: "en", strings: en.ads });
    expect(container).toBeEmptyDOMElement();
    vi.unstubAllEnvs();
  });

  it("shows the sample ad in development, so the slots can be seen", async () => {
    vi.stubEnv("FACTLENS_API_URL", "http://api.test");
    vi.stubEnv("NODE_ENV", "development");
    apiGet.mockResolvedValue({ ad: null });
    const { container } = await renderSlot({ variant: "top", lang: "en", strings: en.ads });
    expect(container.querySelector("img")).toHaveAttribute("src", "/mock/ad-320x100.svg");
    vi.unstubAllEnvs();
  });
});
