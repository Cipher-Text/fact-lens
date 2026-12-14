import Image from "next/image";

import { AdSlot } from "@/components/ads/AdSlot";
import { Footer } from "@/components/footer/Footer";
import { SiteHeader } from "@/components/header/SiteHeader";
import { SkipLink } from "@/components/header/SkipLink";
import { Divider } from "@/components/layout/Divider";
import { Eyebrow } from "@/components/story/Eyebrow";
import { storyPath } from "@/components/story/links";
import { articleLangsOf } from "@/content";
import { otherLang } from "@/i18n";
import { StoryTime } from "@/components/story/StoryTime";

import type { Article, ReadNextItem } from "@/content";
import { formatNumber } from "@/lib/format";
import { siteOrigin } from "@/lib/site-url";
import { getDictionary, localizedPath, type Lang } from "@/i18n";

import {
  ArticleBody,
  KeyPoints,
  PreferredSourceAlert,
  ReadNext,
  Topics,
} from "./ArticleParts";
import { ReadingTools, Toc } from "./Reading";
import { ReaderRoot } from "./ReaderRoot";
import { SelectionShare } from "./SelectionShare";
import { Toaster } from "./Toaster";

type Props = {
  lang: Lang;
  article: Article;
  readNext: ReadNextItem[];
};

/**
 * The wild card article page: a free design that follows the design system on corners
 * (CPT-05) and uses restyled shadcn parts for the context and the share dialog (CPT-16).
 */
export function ReaderPage({ lang, article, readNext }: Props) {
  const site = getDictionary(lang);
  const t = site.reader;
  const { story } = article;
  const path = localizedPath(lang, storyPath(story));
  // An article missing in the other language: the switch goes to its category page (DR-401).
  const switchFallback = articleLangsOf(story.slug).includes(otherLang(lang))
    ? undefined
    : `/category/${story.category}`;
  const share = { path, origin: siteOrigin() ?? "", title: story.title, summary: article.summary, t };
  const toc = article.body.flatMap((block) =>
    block.type === "h2" ? [{ id: block.id, text: block.text }] : [],
  );

  return (
    <ReaderRoot minutes={article.readingMinutes} category={story.category}>
      <SkipLink label={site.header.skipLink} />
      <SiteHeader
        lang={lang}
        path={storyPath(story)}
        switchFallback={switchFallback}
      />
      {/* The top ad row is below the header, full width (DR-295). */}
      <AdSlot variant="top" lang={lang} strings={site.ads} category={story.category} />

      <main id="main">
        <article className="rd-article" data-format={story.format}>
          <header className="rd-hero rd-wrap">
            <div className="rd-hero__text">
              <Eyebrow
                story={story}
                strings={site}
                mode="two-part"
                className="rd-category"
              />

              <h1 className="rd-title" data-reader-title>
                {story.title}
              </h1>
              <p className="rd-summary">{article.summary}</p>
              {/* Published, updated and reading time, one line under the deck (tajmin,
                  23 Oct 2026). */}
              <div className="rd-deckmeta">
                <dl className="rd-deckmeta__list">
                  <div className="rd-stamp">
                    <dt>{t.published}</dt>
                    <dd>
                      <StoryTime story={story} />
                    </dd>
                  </div>
                  {article.updatedAt ? (
                    <div className="rd-stamp">
                      <dt>{t.updated}</dt>
                      <dd>
                        <StoryTime
                          story={{ publishedAt: article.updatedAt, lang }}
                        />
                      </dd>
                    </div>
                  ) : null}
                  <div className="rd-stamp">
                    <dt className="sr-only">{t.readingTimeLabel}</dt>
                    <dd>
                      {t.readTime.replace(
                        "{n}",
                        formatNumber(article.readingMinutes, lang),
                      )}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>
          </header>

          {/* The lead image is required (tajmin, 24 Oct 2026) for every article except imported ones with no
              picture (ADR-051), which show no hero. It keeps its own ratio, centered, up to --rd-lead-media-max tall. */}
          {story.image ? (
            <figure className="rd-hero-figure">
              <Image
                src={story.image.src}
                // The caption says what the image shows, so with no alt text of its own the
                // image is decorative here rather than read twice.
                alt={story.image.alt}
                width={story.image.width}
                height={story.image.height}
                preload
                fetchPriority="high"
                className="rd-hero-img"
              />
              <figcaption className="rd-caption rd-caption--hero">
                <span>
                  {article.caption}{" "}
                  <span className="rd-credit">{article.credit}</span>
                </span>
              </figcaption>
            </figure>
          ) : (
            // No picture (an imported article, ADR-051): the same slot in the layout, a flat surface-alt fill,
            // as the no-image placeholder of the cards (DR-338). Decorative, so hidden from assistive tech.
            <div className="rd-hero-figure rd-hero-placeholder" aria-hidden="true" />
          )}

          <div className="rd-byrow rd-wrap">
            <div className="rd-hero__text">
              <div className="rd-meta">
                <Divider
                  variant="rule"
                  tone="soft"
                  className="mb-(--space-list-item)"
                />
                <div className="rd-byline">
                  <span className="rd-avatar" aria-hidden="true">
                    {article.author.initials}
                  </span>
                  <div>
                    <p className="rd-byline__name">
                      <span className="rd-byline__by">{t.by}</span>{" "}
                      {article.author.name}
                    </p>
                    <p className="rd-byline__role">{article.author.role}</p>
                  </div>
                </div>
              </div>

              <div className="rd-actions">
                <PreferredSourceAlert t={t} origin={share.origin} />
              </div>
            </div>
          </div>

          {/* The body stays in the centered reading column. From 1280 the rail
              (contents, progress, text size) sits in the free space on its left. */}
          <div className="rd-layout rd-wrap">
            <aside className="rd-rail" aria-label={t.readingTools}>
              <div className="rd-rail__sticky">
                <Toc items={toc} label={t.contents} />
                <ReadingTools
                  {...share}
                  layout="rail"
                  lang={lang}
                  storyId={story.id}
                  storySlug={story.slug}
                />
              </div>
            </aside>

            <div className="rd-main" id="article-body" tabIndex={-1}>
              {article.keyPoints ? (
                <KeyPoints points={article.keyPoints} t={t} lang={lang} />
              ) : null}
              <ArticleBody
                blocks={article.body}
                context={article.context}
                ad={<AdSlot variant="inline" lang={lang} strings={site.ads} category={story.category} />}
                t={t}
              />

              <div className="rd-after">
                <Divider variant="rule" tone="soft" />
                <Topics topics={article.topics} t={t} lang={lang} />
              </div>
            </div>
          </div>
        </article>

        {/* After the article: one full-width ad-band row (LAY-09). */}
        <AdSlot variant="band" lang={lang} strings={site.ads} category={story.category} />

        <ReadNext items={readNext} t={t} strings={site} />
      </main>

      <Footer lang={lang} />
      <ReadingTools
        {...share}
        layout="dock"
        lang={lang}
        storyId={story.id}
        storySlug={story.slug}
      />
      <SelectionShare title={story.title} t={t} />
      <Toaster />
    </ReaderRoot>
  );
}
