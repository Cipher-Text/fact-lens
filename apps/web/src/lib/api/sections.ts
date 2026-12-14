import { navigationSchema } from "@fact-lens/contracts";
import type { Lang } from "@/content/types";
import { apiGet, apiLocale } from "./client";

/** A section readers can open: its key (the address) and its name in the page's language. */
export interface Section {
  key: string;
  name: string;
}

/**
 * Every section the newsroom has made, in menu order: each parent, then its children
 * (GET /public/navigation/{locale}). The API decides which exist (ADR-084).
 */
export async function sectionsFromApi(lang: Lang): Promise<Section[]> {
  const items = await apiGet(`/public/navigation/${apiLocale(lang)}`, navigationSchema, { next: { revalidate: 60 } });
  const seen = new Set<string>();
  return items
    .flatMap((item) => [item, ...item.children])
    .flatMap(({ key, name }) => (seen.has(key) ? [] : (seen.add(key), [{ key, name }])));
}
