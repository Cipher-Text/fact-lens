import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { regionIds } from "@/content";

import { Footer } from "./Footer";

const CASES = [
  {
    lang: "bn",
    prefix: "",
    social: "সামাজিক মাধ্যমে ফ্যাক্ট লেন্স",
    groups: [
      {
        title: "সব বিভাগ",
        links: [
          "সর্বশেষ",
          "বিশ্লেষণ",
          "মতামত",
          "অঞ্চলসমূহ",
          "ভূরাজনীতি ও কূটনীতি",
          "অর্থনীতি ও বাণিজ্য",
          "নিরাপত্তা ও সংঘাত",
          "প্রযুক্তি ও কৌশলগত শক্তি",
          "ইতিহাস ও প্রেক্ষাপট",
        ],
      },
      {
        title: "অঞ্চলসমূহ",
        links: [
          "আমেরিকা",
          "ইউরোপ",
          "রাশিয়া",
          "মধ্যপ্রাচ্য",
          "দক্ষিণ এশিয়া",
          "চীন",
          "এশিয়া",
          "ওশেনিয়া",
        ],
      },
      {
        title: "সাইটের তথ্য",
        links: [
          "আমাদের সম্পর্কে",
          "সম্পাদকীয় দল",
          "সম্পাদকীয় নীতিমালা",
          "সংশোধনী",
          "যোগাযোগ",
          "বিজ্ঞাপন দিন",
          "গোপনীয়তা নীতি",
          "শর্তাবলি",
          "প্রবেশগম্যতা",
        ],
      },
    ],
    copyright: /^© [০-৯]{4} ফ্যাক্ট লেন্স। সর্বস্বত্ব সংরক্ষিত।$/,
    networks: ["ফেসবুক", "ইউটিউব", "এক্স", "ইনস্টাগ্রাম", "লিংকডইন"],
  },
  {
    lang: "en",
    prefix: "/en",
    social: "Fact Lens on social media",
    groups: [
      {
        title: "All sections",
        links: [
          "Latest",
          "Analysis",
          "Opinion",
          "Regions",
          "Geopolitics and Diplomacy",
          "Economy and Trade",
          "Security and Conflict",
          "Technology and Strategic Power",
          "History and Context",
        ],
      },
      {
        title: "Regions",
        links: [
          "Americas",
          "Europe",
          "Russia",
          "Middle East",
          "South Asia",
          "China",
          "Asia",
          "Oceania",
        ],
      },
      {
        title: "About the site",
        links: [
          "About",
          "Editorial team",
          "Editorial standards",
          "Corrections",
          "Contact",
          "Advertise",
          "Privacy",
          "Terms",
          "Accessibility",
        ],
      },
    ],
    copyright: /^© 20\d\d Fact Lens\. All rights reserved\.$/,
    networks: ["Facebook", "YouTube", "X", "Instagram", "LinkedIn"],
  },
] as const;

const PATHS = [
  [
    "/latest",
    "/analysis",
    "/opinion",
    "/regions",
    "/category/geopolitics",
    "/category/economy",
    "/category/security",
    "/category/technology",
    "/category/history",
  ],
  [
    "/regions/americas",
    "/regions/europe",
    "/regions/russia",
    "/regions/middle-east",
    "/regions/south-asia",
    "/regions/china",
    "/regions/asia",
    "/regions/oceania",
  ],
  [
    "/about",
    "/team",
    "/editorial-standards",
    "/corrections",
    "/contact",
    "/advertise",
    "/privacy",
    "/terms",
    "/accessibility",
  ],
];

describe("Footer (component-system.md C-21, DR-502 to DR-509)", () => {
  for (const c of CASES) {
    describe(c.lang, () => {
      it("is the contentinfo landmark with the logo linking home", () => {
        render(<Footer lang={c.lang} />);
        const footer = screen.getByRole("contentinfo");
        const logo = footer.querySelector("[data-logo]");
        expect(logo).toHaveAttribute("href", c.prefix || "/");
        expect(logo).toHaveClass("type-logo-lg", "text-(--color-footer-ink)");
      });

      it("has three navs named by their h2, with the links in reading order (LAY-14)", () => {
        render(<Footer lang={c.lang} />);
        const footer = within(screen.getByRole("contentinfo"));
        expect(footer.getAllByRole("navigation")).toHaveLength(3);
        for (const [i, group] of c.groups.entries()) {
          const nav = footer.getByRole("navigation", { name: group.title });
          const title = within(nav).getByRole("heading", { level: 2 });
          expect(title).toHaveTextContent(group.title);
          expect(title.querySelector("a")).toBeNull(); // CPT-13
          expect(title).toHaveClass(
            "font-ui",
            "text-xs",
            "font-semibold",
            "text-(--color-footer-muted)",
          );
          const links = within(nav).getAllByRole("link");
          expect(links.map((l) => l.textContent)).toEqual([...group.links]);
          expect(links.map((l) => l.getAttribute("href"))).toEqual(
            PATHS[i].map((p) => `${c.prefix}${p}`),
          );
          for (const link of links) {
            expect(link.closest("li")).not.toBeNull();
            expect(link).toHaveClass(
              "font-ui",
              "text-sm",
              "font-semibold",
              "min-h-11",
              "text-(--color-footer-ink)",
              "hover:text-(--color-footer-hover)",
            );
            expect(link.className).not.toMatch(/active:/); // pressed keeps hover (DR-507)
            expect(link.className).not.toMatch(/underline/); // COL-06
            expect(link.className).not.toMatch(/\bring/); // COL-13: the base outline
          }
        }
      });

      it("has its own ground and inset, with the content in the shell (DR-504)", () => {
        const { container } = render(<Footer lang={c.lang} />);
        const footer = screen.getByRole("contentinfo");
        expect(footer).toHaveClass("bg-(--color-footer)");
        expect(footer.querySelector(".shell")).toHaveClass(
          "pt-12",
          "sm:pt-14",
          "lg:pt-18",
        );
        expect(container.innerHTML).not.toMatch(/panel-inset|surface-/);
        expect(container.innerHTML).not.toMatch(/dark:/); // COL-03
      });

      it("shows the copyright line in metadata size and the muted Footer color", () => {
        render(<Footer lang={c.lang} />);
        const line = screen
          .getByRole("contentinfo")
          .querySelector("p[data-copyright]");
        expect(line).toHaveClass(
          "font-ui",
          "text-xs",
          "font-normal",
          "text-(--color-footer-muted)",
        );
        expect(line?.textContent).toMatch(c.copyright);
      });

      it("gives each social link a text name for screen readers and hides the icon", () => {
        render(<Footer lang={c.lang} />);
        const list = screen.getByRole("list", { name: c.social });
        const links = within(list).getAllByRole("link");
        expect(links.map((l) => l.getAttribute("aria-label"))).toEqual([
          ...c.networks,
        ]);
        for (const link of links) {
          expect(link).toHaveAccessibleName();
          expect(link.getAttribute("href")).toMatch(/^https:\/\//);
          const svg = link.querySelector("svg");
          expect(svg).toHaveAttribute("aria-hidden", "true");
          expect(svg).toHaveAttribute("fill", "currentColor");
          expect(link).toHaveClass("text-(--color-footer-ink)");
        }
      });
    });
  }

  it("hides the globe from screen readers, before the text in the source so it is behind", () => {
    render(<Footer lang="bn" />);
    const footer = screen.getByRole("contentinfo");
    const globe = footer.querySelector("[data-footer-globe]");
    expect(globe).toHaveAttribute("aria-hidden", "true");
    expect(globe).toBeEmptyDOMElement();
    expect(footer.firstElementChild).toBe(globe);
  });

  it("gives each region link, and no other link, its region and a hidden mark", () => {
    render(<Footer lang="en" />);
    const footer = screen.getByRole("contentinfo");
    const links = [...footer.querySelectorAll<HTMLElement>("[data-region]")];
    expect(links.map((l) => l.dataset.region)).toEqual([...regionIds]);
    expect(footer.querySelectorAll("[data-region-mark]")).toHaveLength(
      regionIds.length,
    );
    for (const link of links) {
      expect(link).toHaveAttribute(
        "href",
        `/en/regions/${link.dataset.region}`,
      );
      expect(link.querySelector("[data-region-mark]")).toHaveAttribute(
        "aria-hidden",
        "true",
      );
    }
  });

  it.each([1, 2, 5, 7, 8])("splits %i regions in two halves", (count) => {
    render(<Footer lang="en" regions={regionIds.slice(0, count)} />);
    const nav = screen.getByRole("navigation", { name: "Regions" });
    const lists = [...nav.querySelectorAll("ul")].map(
      (ul) => ul.querySelectorAll("li").length,
    );
    const first = Math.ceil(count / 2);
    expect(lists).toEqual(count === 1 ? [1] : [first, count - first]);
  });

  it("shows no interface text from the other language (T-27)", () => {
    const { container } = render(<Footer lang="bn" />);
    const text = [
      container.textContent ?? "",
      ...Array.from(container.querySelectorAll("[aria-label]")).map(
        (el) => el.getAttribute("aria-label") ?? "",
      ),
    ].join(" ");
    expect(text).not.toMatch(/[A-Za-z]/);
  });
});
