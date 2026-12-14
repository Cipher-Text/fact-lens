import type { MetadataRoute } from "next";
import { publicNewsListSchema, publicRegionListSchema } from "@fact-lens/contracts";
import { categoryIds, regionIds } from "@/content/types";
import { langs, localizedPath } from "@/i18n/config";
import { apiGet, apiLocale } from "@/lib/api/client";
import { sectionsFromApi } from "@/lib/api/sections";

export async function sitemapEntries(origin: string): Promise<MetadataRoute.Sitemap> {
  // Every section the API has, or the mock list while it is unreachable.
  const sections: Partial<Record<(typeof langs)[number], string[]>> = {};
  const regions: Partial<Record<(typeof langs)[number], string[]>> = {};
  for (const lang of langs) {
    try {
      sections[lang] = (await sectionsFromApi(lang)).map(({ key }) => key);
      regions[lang] = (await apiGet(`/public/regions/${apiLocale(lang)}`, publicRegionListSchema)).map(({ key }) => key);
    } catch {
      // Keep the static sitemap useful while the public API is unavailable.
    }
  }
  const paths = langs.flatMap((lang) => [
    localizedPath(lang),
    localizedPath(lang, "/analysis"),
    localizedPath(lang, "/regions"),
    localizedPath(lang, "/latest"),
    ...(sections[lang] ?? categoryIds).map((id) => localizedPath(lang, `/category/${id}`)),
    ...(regions[lang] ?? regionIds).map((id) => localizedPath(lang, `/regions/${id}`)),
  ]);
  const entries: MetadataRoute.Sitemap = paths.map((path) => ({ url: `${origin}${path}` }));

  for (const lang of langs) {
    let cursor: string | undefined;
    let count = 0;
    try {
      do {
        const query = new URLSearchParams({ limit: "50" });
        if (cursor) query.set("cursor", cursor);
        const page = await apiGet(`/public/news/${apiLocale(lang)}?${query}`, publicNewsListSchema);
        for (const item of page.items) {
          if (count >= 5000) break;
          entries.push({
            url: `${origin}${localizedPath(lang, `/story/${item.slug}-${item.shortId}`)}`,
            lastModified: new Date(item.publishedAt),
          });
          count += 1;
        }
        cursor = count >= 5000 ? undefined : page.nextCursor ?? undefined;
      } while (cursor);
    } catch {
      // Keep the static sitemap useful while the public API is unavailable.
    }
  }
  return entries;
}
