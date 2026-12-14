import { mostReadSchema, publicNewsListSchema, publicRegionListSchema } from "@fact-lens/contracts";
import type { AnalysisOpinionSection, CategoryBlock, FeaturedSection, Homepage, Lang, RegionBlock, RegionPage, RegionsPage, Story } from "@/content/types";
import { storyFromListItem } from "./adapters";
import { apiGet, apiLocale } from "./client";
import { sectionsFromApi } from "./sections";

async function newsList(path: string, lang: Lang, region?: string): Promise<Story[]> {
  const result = await apiGet(path, publicNewsListSchema);
  return result.items.flatMap((item) => {
    const story = storyFromListItem(item, lang);
    return story ? [{ ...story, ...(region ? { regions: [region] } : {}) }] : [];
  });
}

/** One block for every region the API has that has news, in the API's order (ADR-084). */
async function blocksOf(regions: Array<{ key: string; name: string }>, lang: Lang, limit: number): Promise<RegionBlock[]> {
  const blocks = await Promise.all(regions.map(async ({ key, name }): Promise<RegionBlock> => ({
    region: key,
    name,
    stories: await newsList(`/public/news/${apiLocale(lang)}?region=${encodeURIComponent(key)}&excludeFormat=opinion&limit=${limit}`, lang, key),
  })));
  return blocks.filter((block) => block.stories.length > 0);
}

/** `{ name }` of the entry with this key, or nothing, so a missing one keeps the dictionary label. */
function nameOf(list: Array<{ key: string; name: string }>, key: string): { name?: string } {
  const found = list.find((entry) => entry.key === key);
  return found ? { name: found.name } : {};
}

function featured(source: FeaturedSection["source"], stories: Story[]): FeaturedSection | null {
  return stories.length ? { source, feature: stories[0], rail: stories.slice(1, 4) } : null;
}

function nonEmpty<T>(items: T[]): T[] | null {
  return items.length ? items : null;
}

export async function homepageFromApi(lang: Lang): Promise<Homepage> {
  const query = (params: string) => `/public/news/${apiLocale(lang)}?${params}`;
  const sections = await sectionsFromApi(lang);
  const [news, analysis, opinion, southAsia, geopolitics, categories, mostRead, regions] = await Promise.all([
    newsList(query("format=news&limit=50"), lang),
    newsList(query("format=analysis&limit=3"), lang),
    newsList(query("format=opinion&limit=3"), lang),
    newsList(query("region=asia&excludeFormat=opinion&limit=4"), lang, "asia"),
    newsList(query("category=geopolitics&excludeFormat=opinion&limit=4"), lang),
    Promise.all(sections.map(async ({ key, name }) => ({ category: key, name, stories: await newsList(query(`category=${encodeURIComponent(key)}&format=news&limit=3`), lang) }))),
    apiGet(`/public/most-read/${apiLocale(lang)}?limit=5`, mostReadSchema),
    apiGet(`/public/regions/${apiLocale(lang)}`, publicRegionListSchema),
  ]);
  const leadIndex = news.findIndex((story) => story.image !== undefined);
  const heroStories = leadIndex < 0 ? [] : [news[leadIndex], ...news.filter((_, index) => index !== leadIndex)];
  const mostReadStories = mostRead.items.flatMap((item) => {
    const story = storyFromListItem(item, lang);
    return story ? [{ ...story, rank: item.rank }] : [];
  });
  const regionBlocks = await blocksOf(regions, lang, 3);
  const categoryBlocks: CategoryBlock[] = categories.filter((block) => block.stories.length > 0);
  const analysisOpinion: AnalysisOpinionSection | null = analysis.length || opinion.length ? { analysis, opinion } : null;
  return {
    lang,
    hero: heroStories.length ? { lead: heroStories[0], top: heroStories.slice(1, 3), latest: heroStories.slice(3, 8) } : null,
    analysisOpinion,
    featured: {
      southAsia: featured({ kind: "region", id: "asia", ...nameOf(regions, "asia") }, southAsia),
      geopolitics: featured({ kind: "category", id: "geopolitics", ...nameOf(sections, "geopolitics") }, geopolitics),
    },
    grouped: categoryBlocks.length ? { categories: categoryBlocks, poll: null } : null,
    mostRead: nonEmpty(mostReadStories),
    regions: nonEmpty(regionBlocks),
  };
}

export async function regionsPageFromApi(lang: Lang): Promise<RegionsPage> {
  const [all, regions] = await Promise.all([
    newsList(`/public/news/${apiLocale(lang)}?excludeFormat=opinion&limit=50`, lang),
    apiGet(`/public/regions/${apiLocale(lang)}`, publicRegionListSchema),
  ]);
  const cover = all.find((story) => story.image !== undefined) ?? null;
  const latest = all.filter((story) => story !== cover).slice(0, 5);
  const blocks = await blocksOf(regions, lang, 3);
  return { lang, cover, latest, regions: blocks };
}

export async function regionPageFromApi(lang: Lang, slug: string): Promise<RegionPage | undefined> {
  const regions = await apiGet(`/public/regions/${apiLocale(lang)}`, publicRegionListSchema);
  const found = regions.find(({ key }) => key === slug);
  if (!found) return undefined;
  const stories = await newsList(`/public/news/${apiLocale(lang)}?region=${encodeURIComponent(found.key)}&excludeFormat=opinion&limit=20`, lang, found.key);
  return { lang, region: found.key, name: found.name, stories: stories.slice(0, 10) };
}
