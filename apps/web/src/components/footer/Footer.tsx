import Link from "next/link";

import { Shell } from "@/components/layout/Shell";
import { regionIds, type CategoryId, type RegionId } from "@/content";
import { getDictionary, localizedPath, type Lang } from "@/i18n";
import { dhakaYear, fill, formatYear } from "@/lib/format";
import { cn } from "@/lib/utils";

import { FooterGlobe } from "./globe/FooterGlobe";
import { SocialIcon } from "./SocialIcon";
import { socialLinks, type SocialLink } from "./socialLinks";

type FooterLink = {
  href: string;
  label: string;
  /** On a region link: the globe turns to it, and it has the region mark. */
  region?: RegionId;
};

// The categories in the order of the NavBar (C-18, C-21), not the order of categoryIds.
const categoryOrder: readonly CategoryId[] = [
  "geopolitics",
  "economy",
  "security",
  "technology",
  "history",
];

type Props = {
  lang: Lang;
  /** The social links to show. The page passes the newsroom's addresses; the default is the placeholder list. */
  social?: SocialLink[];
  /** The region list. The tests give it other lengths; the backend will own it (DR-411). */
  regions?: readonly RegionId[];
};

/**
 * C-21 Footer (DR-502 to DR-509): the last row of every page. The logo and the social links,
 * three groups of page links (all sections, regions, about the site), the copyright line under
 * the third group, and a globe that the page end cuts off. The ground is --color-footer: brand
 * in light, surface-elevated in dark. Not a panel band: it has its own block inset (DR-504).
 *
 * From 600 to 1023 the groups are on one grid of three columns: the two lists of the left half
 * and the right half. The group about the site is one list in reading order at every width
 * (LAY-14); the grid cuts it in 5 and 4, or in 3, 3 and 3.
 *
 * The site pages, /opinion included, do not exist yet: 404 (DR-278, DR-508).
 */
export function Footer({ lang, social = socialLinks, regions = regionIds }: Props) {
  const t = getDictionary(lang);
  const strings = t.footer;
  const link = (path: string, label: string): FooterLink => ({
    href: localizedPath(lang, path),
    label,
  });

  const hubs = [
    link("/latest", t.hero.latest),
    link("/analysis", t.analysisOpinion.analysis),
    link("/opinion", t.analysisOpinion.opinion),
    link("/regions", t.header.navRegions),
  ];
  const categories = categoryOrder.map((id) =>
    link(`/category/${id}`, t.categories[id]),
  );
  const regionLinks = regions.map((id) => ({
    ...link(`/regions/${id}`, t.regions[id]),
    region: id,
  }));
  const half = Math.ceil(regionLinks.length / 2);
  const sitePages = [
    link("/about", strings.about),
    link("/team", strings.team),
    link("/editorial-standards", strings.standards),
    link("/corrections", strings.corrections),
    link("/contact", strings.contact),
    link("/advertise", strings.advertise),
    link("/privacy", strings.privacy),
    link("/terms", strings.terms),
    link("/accessibility", strings.accessibility),
  ];

  return (
    <footer
      className="@container relative overflow-hidden bg-(--color-footer)"
      data-footer
    >
      <FooterGlobe />
      <Shell className="relative pt-12 footer-globe-room sm:pt-14 lg:pt-18">
        <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
          <Link
            href={localizedPath(lang)}
            aria-label={t.header.home}
            className="type-logo-lg text-(--color-footer-ink)"
            data-logo
          >
            {t.site.name}
          </Link>
          <ul
            aria-label={strings.social}
            className="-ms-3 flex flex-wrap gap-1 sm:ms-0 sm:-me-3"
          >
            {social.map(({ network, href }) => (
              <li key={network}>
                <a
                  href={href}
                  aria-label={strings[network]}
                  className="inline-flex size-(--icon-button-size) items-center justify-center text-(--color-footer-ink) hover:text-(--color-footer-hover)"
                  data-social={network}
                >
                  <SocialIcon network={network} className="size-5" />
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-8 flex footer-groups flex-col gap-8 sm:mt-10 sm:grid sm:gap-x-6 lg:mt-12 lg:flex lg:flex-row lg:justify-between">
          <nav
            aria-labelledby="footer-sections"
            className="sm:col-span-2"
            data-group="sections"
          >
            <GroupTitle id="footer-sections">{t.header.drawerNav}</GroupTitle>
            <div className="flex gap-10 sm:gap-6 lg:gap-8 xl:gap-14">
              <LinkList links={hubs} className="shrink-0 md:w-37 lg:w-auto" />
              <LinkList links={categories} />
            </div>
          </nav>

          <nav
            aria-labelledby="footer-regions"
            className="sm:ps-2 md:ps-6 lg:ps-0"
            data-group="regions"
          >
            <GroupTitle id="footer-regions">
              {t.regionsSection.title}
            </GroupTitle>
            <div className="grid grid-cols-2 gap-4 sm:flex sm:gap-6 md:gap-12 lg:gap-8 xl:gap-12">
              <LinkList links={regionLinks.slice(0, half)} />
              {regionLinks.length > 1 && (
                <LinkList links={regionLinks.slice(half)} />
              )}
            </div>
          </nav>

          <div className="sm:col-span-3 sm:grid sm:grid-cols-subgrid lg:block">
            <nav
              aria-labelledby="footer-site"
              className="sm:col-span-3 sm:grid sm:grid-cols-subgrid lg:block"
              data-group="site"
            >
              <GroupTitle id="footer-site" className="sm:col-span-3">
                {strings.siteNav}
              </GroupTitle>
              <LinkList
                links={sitePages}
                className="footer-site-list gap-x-4 sm:col-span-3 sm:gap-x-6 lg:gap-x-8 xl:gap-x-12"
              />
            </nav>
            <p
              data-copyright
              className="mt-8 font-ui text-xs font-normal text-(--color-footer-muted) sm:col-start-3 sm:mt-6 sm:ps-2 md:ps-6 lg:ps-0"
            >
              {fill(strings.copyright, {
                year: formatYear(dhakaYear(), lang),
                name: t.site.name,
              })}
            </p>
          </div>
        </div>
      </Shell>
    </footer>
  );
}

function GroupTitle({
  id,
  className,
  children,
}: {
  id: string;
  className?: string;
  children: string;
}) {
  return (
    <h2
      id={id}
      className={cn(
        "mb-2 font-ui text-xs font-semibold text-(--color-footer-muted)",
        className,
      )}
    >
      {children}
    </h2>
  );
}

function LinkList({
  links,
  className,
}: {
  links: FooterLink[];
  className?: string;
}) {
  return (
    <ul className={className}>
      {links.map(({ href, label, region }) => (
        <li key={href}>
          <Link
            href={href}
            className={cn(
              // wrap-anywhere: at 200% text a long word must also let its column shrink (IMP-134).
              "inline-flex min-h-11 items-center font-ui text-sm font-semibold wrap-anywhere text-(--color-footer-ink) hover:text-(--color-footer-hover)",
              region && "group relative",
            )}
            data-region={region}
          >
            {region && (
              // Footer.regionMark: outside the link box, so that the label does not move.
              <span
                aria-hidden="true"
                className="absolute end-full me-2 hidden size-1.5 bg-(--color-footer-ink) group-hover:block group-focus-visible:block group-active:block"
                data-region-mark
              />
            )}
            {label}
          </Link>
        </li>
      ))}
    </ul>
  );
}
