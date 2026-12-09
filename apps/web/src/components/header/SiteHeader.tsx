import Link from "next/link";
import { use } from "react";

import type { SocialLink } from "@/components/footer/socialLinks";
import { getTrendingTerms } from "@/content";
import { getDictionary, localizedPath, type Lang } from "@/i18n";

import { Drawer } from "./Drawer";
import { LanguageSwitch } from "./LanguageSwitch";
import { fetchNavigation } from "@/lib/navigation";
import { trendingFromApi } from "@/lib/api/search";

import { getApiNavItems, getNavItems } from "./navItems";
import { NavBar } from "./NavBar";
import { SearchDialog } from "./SearchDialog";
import { ThemeButton } from "./ThemeButton";
import { TopBar } from "./TopBar";

// The NavBar's `fit` (NavBar.tsx), run from the server HTML before hydration, so the items that
// do not fit are hidden before the first paint. Without it the centred row moves when React
// hides them after first paint (CLS on slow loads, DR-359, IMP-90). Keep it in step with `fit`.
const fitNavScript = [
  "(function(){",
  "var l=document.querySelector('[data-nav-row] ul');",
  "if(!l)return;",
  "var e=Array.prototype.slice.call(l.children);",
  "e.forEach(function(x){x.hidden=false});",
  "var f=e[0];",
  "if(!f||l.getClientRects().length===0)return;",
  "var t=f.offsetTop;",
  "e.forEach(function(x){x.hidden=x.offsetTop>t});",
  "})();",
].join("");

type Props = {
  lang: Lang;
  /** The current page path without the language prefix, for the language switch. */
  path?: string;
  /** The social links for the menu. The page passes the configured addresses. */
  social?: SocialLink[];
  /** Where the language switch goes when this page has no other-language version (DR-401). */
  switchFallback?: string;
};

/**
 * The page chrome (spacing-layout-system.md Section 6): the TopBar (C-17), then the NavBar
 * (C-18) from 1280. The Drawer (C-19) and the SearchDialog (C-20) open from the bar. The top
 * ad row goes below this, in the page (DR-295). The TopBar is the one header landmark and
 * the NavBar is a sibling nav landmark (DR-349).
 *
 * A fragment, not a wrapper (component-system §3). Both parts are sticky (LAY-15, DR-349):
 * the TopBar at the top, the NavBar just below it. Past the NavBar row the NavBar slides up
 * under the TopBar and is hidden, and the logo scales down (`nav-row-slide`, `logo-scale`).
 * The NavBar keeps its place in the flow, so the page does not move.
 *
 * Phones: menu | logo | En, ThemeButton. From 768px: menu, search | logo | English,
 * ThemeButton (one ThemeButton at every width, DR-349). No subscribe button (DR-188). The logo is a text stand-in in brand color until
 * the logo file exists (BRD-06, COL-04, U-08). The logo type is `type-logo` (DR-306).
 *
 * It reads the menu from the API (`lib/navigation.ts`), with the static menu as the fallback.
 */
export function SiteHeader({
  lang,
  path = "/",
  social,
  switchFallback,
}: Props) {
  const t = getDictionary(lang);
  // The menu comes from the API when FACTLENS_API_URL is set and answers; otherwise the static one.
  // `use` instead of `await` keeps this component synchronous, so the page views that contain it
  // still render in unit tests; with no API set there is no promise at all.
  const menu = process.env.FACTLENS_API_URL ? use(fetchNavigation(lang)) : null;
  const trendingTerms = process.env.FACTLENS_API_URL
    ? use(trendingFromApi(lang))
    : getTrendingTerms(lang);
  const items = menu
    ? getApiNavItems(menu, t, lang, path)
    : getNavItems(t, lang, path);
  const home = localizedPath(lang);

  return (
    <>
      <TopBar
        start={
          <>
            <Drawer
              items={items}
              lang={lang}
              strings={t.header}
              footerStrings={t.footer}
              siteName={t.site.name}
              homeHref={home}
              social={social}
            />
            <SearchDialog
              strings={t.header}
              lang={lang}
              trendingTerms={trendingTerms}
            />
          </>
        }
        logo={
          <Link
            href={home}
            aria-label={t.header.home}
            className="inline-block logo-scale type-logo whitespace-nowrap text-brand"
            data-logo
          >
            {t.site.name}
          </Link>
        }
        end={
          <>
            <LanguageSwitch lang={lang} path={path} fallback={switchFallback} />
            <ThemeButton strings={t.theme} />
          </>
        }
      />
      <NavBar items={items} label={t.header.mainNav} />
      <script dangerouslySetInnerHTML={{ __html: fitNavScript }} />
    </>
  );
}
