import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CategoryPageView } from "@/components/category/CategoryPageView";
import { categoryIds, getCategoryPage, type CategoryId } from "@/content";
import { getDictionary, isLang, langs, localizedPath, type Lang } from "@/i18n";
import { apiBase } from "@/lib/api/client";
import { ApiNotFound } from "@/lib/api/client";
import { categoryPageFromApi } from "@/lib/api/pages";
import { sectionsFromApi } from "@/lib/api/sections";

// One template for every category (spacing-layout-system.md 7B). With the API set, any section
// the newsroom has made is a page and the API says which exist; without it, only the mock
// list. An unknown id is a 404 either way (ADR-084).
export const dynamicParams = true;

function isCategory(value: string): value is CategoryId {
  return (categoryIds as readonly string[]).includes(value);
}

async function sectionName(id: string, lang: Lang): Promise<string | null> {
  if (!apiBase()) return isCategory(id) ? getDictionary(lang).categories[id] : null;
  try {
    return (await sectionsFromApi(lang)).find(({ key }) => key === id)?.name ?? null;
  } catch {
    return isCategory(id) ? getDictionary(lang).categories[id] : null;
  }
}

export function generateStaticParams() {
  return langs.flatMap((lang) => categoryIds.map((id) => ({ lang, id })));
}

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/category/[id]">): Promise<Metadata> {
  const { lang, id } = await params;
  if (!isLang(lang)) return {};
  const title = await sectionName(id, lang);
  if (title === null) return {};
  return {
    title,
    alternates: {
      languages: {
        bn: localizedPath("bn", `/category/${id}`),
        en: localizedPath("en", `/category/${id}`),
      },
    },
  };
}

export default async function CategoryRoute({
  params,
}: PageProps<"/[lang]/category/[id]">) {
  const { lang, id } = await params;
  if (!isLang(lang)) notFound();
  if (!apiBase() && !isCategory(id)) notFound();
  let page;
  try {
    page = apiBase() ? await categoryPageFromApi(id, lang) : getCategoryPage(id as CategoryId, lang);
  } catch (error) {
    if (error instanceof ApiNotFound) notFound();
    throw error;
  }
  return <CategoryPageView page={page} />;
}
