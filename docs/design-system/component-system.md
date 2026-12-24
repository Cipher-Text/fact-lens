# Fact Lens Component System

Version 1.37 · 25 December 2026 · Footer as built (spec log footer FO-01 to FO-12): C-21 globe sizes and line spaces, SVG, turn, tablet columns, icon versions; Section 6 globe tokens, `--duration-globe-turn` and the globe CSS; Section 8. Before: 1.36 · 25 December 2026 · Footer (DR-502 to DR-509): the C-21 sheet is final; Section 6 four `--color-footer*` tokens and the Footer focus and selection CSS; Section 3, Section 8 and C-43 follow. Before: 1.35 · 6 November 2026 · DOC-61 (regions spec log RG-09; tajmin, 6 Nov 2026): the homepage regions slider is P-6 Regions; P-3b is removed (Section 3, the C-15 sheet). Docs only. Before: 1.34 · 6 November 2026 · Featured card and rules (spec log featured-card-text-room FC-01 to FC-12): C-24 `side` stacks below 1024 and is text 2 / 5, image 3 / 5 from 1024; P-2 the rules between the feature card and the rail; C-22 the dotted pattern (2px marks, 4px gap), the dotted column rule, Divider.section 1px, Divider.rule `tone` and its places (IMP-100); C-17, C-18, C-19 and the article lines use Divider.rule; Section 6 `--story-side-media-share`, `divider-item-rail`, `divider-column-dotted`, `--divider-dots` (FC-11); KeyPoints uses the Divider.item pattern (FC-12, IMP-129). Before: Version 1.33 · 5 November 2026 · Region page (spec log region RE-03 to RE-05): Section 3 region page sections and `RegionPageView`; `MoreStoriesSection` on the region page; C-18 and C-19 the current item on a region page; Section 8 region pages are built. Before: 1.32 · 5 November 2026 · Region hub (spec log regions RG-03 to RG-08): Section 3 region hub sections and `RegionsPageView`, `RegionsCoverSection`, `RegionsGroupedSection`; C-03 and C-23 option `eyebrowMode`; C-23 on the region hub; C-18 and C-19 Regions is current on the region hub; Section 8 the region hub is built. Before: 1.31 · 5 November 2026 · IMP-125 follow-up (spec log imp-125-followup FU-01 to FU-07; DR-464 to DR-470): C-24 `side` and the P-2 feature story: the image column is 2 / 3 of the whole card width, no minimum and no maximum (DR-464), and the title wraps pretty, also with `large`, no `text-balance` (DR-468); Section 6 `--story-side-media-min` removed and `story-side` updated; the C-24 places table: `top` adds the category page analysis block and names the P-6 region first story at every width; Section 3 the category cover hidden name is প্রধান খবর / Main story (DR-469). N-06 stays as written (DR-466). Version 1.30 covered IMP-125 spec log IM-01 to IM-11. Before: 1.30 · 5 November 2026 · Story roles and card variants (IMP-125 spec log IM-01 to IM-10; DR-450, DR-451, DR-453): N-06 story role names (lead, cover, top stories, feature); Section 3 `CategoryCoverSection`, `AnalysisCoverSection`, the P-2 rail as 3 text rows; Section 6 the `--space-story-*`, `--space-panel-large*`, `--space-inset-large-*`, `--space-overlap(-large)` names, `.overlap-large`, `--story-side-media-min` and `--story-side-media-share` replace the feature and analysis-lead media tokens, `story-side` replaces `story-split-lead`; C-02 option `large`; C-24 one `variant` prop (`top`, `thumbnail`, `side`, `dated`) with the title size per variant and `large`, every image 3:2; P-2 the `side` feature (1 : 2, no cap) and the text rail. Before: 1.29 · 4 November 2026 · Analysis hub (spec log analysis AN-03 to AN-06, AN-08 to AN-10, AN-15): Section 3 analysis hub sections and `AnalysisPageView`, `AnalysisHeroSection`, `AnalysisTopSection`; Section 6 `--story-analysis-lead-media-share`, `--story-analysis-lead-media-max`, `--space-analysis-top-row-gap` and `story-split-lead`; C-02 the analysis mosaic; C-24 size `lead` and the analysis hero; C-22 the first column-full place and its CSS; C-19 the current child link. Then, approved by tajmin (4 Nov 2026: "Add the spec changes"): C-16 the rail variant shows whenever the rail is a column, from 1024, on every page (AN-11, amends DR-245), C-18 and C-19 the one Analysis item (AN-16), C-43 `PageTitle.description` (AN-12), `story-split-lead` title wrap (AN-07). Before: 1.28 · 30 October 2026 · XC fixes (spec log xc-fixes XF-01 to XF-09): Section 6 `--color-page-title-band`, `--quote-mark-width`, `--divider-column-inset`, `--rd-anchor-size` rows, `--space-eyebrow-separator` retired; CPT-07 helper variables; CPT-10 the separator takes the text color of its line; C-08 the CPT-10 separator, `format` in the hero and the region columns (category on news, DR-433 as amended), More stories; C-43 names the band token; C-25 `eyebrowMode`; DR-133 and DR-135 only on C-14 (C-12, C-23). Before: 1.27 · 30 October 2026 · Topic page (Topic spec log TP-03 to TP-05): Section 3 topic page sections and `TopicPageView`; C-24 `dated`: the format label only on a row with no Eyebrow; C-34 and Section 8: the topic page is built. Before: 1.26 · 29 October 2026 · Docs cleanup (`task/docs-cleanup`): the spec text names a spec log by its page and item IDs, not by its file path (Sections 3, 6 and 7: Latest, category formats, most read, article page). No rule changes. Before: 1.25 · 28 October 2026 · Latest page (spec log `latest.md` LT-02, LT-03, LT-05): Section 3 `LatestPageView`, and `CategoryMoreStoriesSection`, `CategoryMoreStoriesList` renamed `MoreStoriesSection`, `MoreStoriesList` (LT-02); Section 6 load more motion (`story-added`, `story-image-fade`); C-24 `imageFadeIn`. Before: 1.24 · 28 October 2026 · Category formats (DR-415, spec log `category-formats.md` CF-01 to CF-08): Section 3 `CategoryFormatsSection`; C-43 PageTitle is a `surface` band with Divider.section and `--space-page-title-band` (24 / 32 / 40px) in Section 6; C-23 takes its heading, name and link from the page, and a body; C-06 `OpinionRows`; C-24 `dated` shows the format Eyebrow on an analysis story. Before: Version 1.23 · 28 October 2026 · URL format build (spec log `url-format.md` UF-04, UF-05): `--space-eyebrow-separator` (8px) in Section 6 and C-08; `.rd-category` replaces `.rd-kicker`; the 8 region labels in C-15 and Section 8. Before: Version 1.22 · URL format (IMP-97, `docs/tasks/url-format.md`): C-08 `format` mode and the article two-part Eyebrow; ArticleHeader.category is text links, not a button; C-34 Tags becomes Topics (`/topic/<slug>`); C-18 targets; South Asia replaces Bangladesh. Before: Homepage most read (IMP-99, spec log `home-most-read.md` HM-01 to HM-03, HM-05): C-07 RankedList has one layout, the rank chip, on the homepage and the category page; `@utility rank-list` in Section 6; DR-299 no longer covers RankedList

This document is the single source for the homepage and article page components: their names, parts, variants, sizes per width, content rules, accessibility and checks. It is for designers, developers and AI agents.

The component values use the tokens of `color-system.md`, `typography-system.md` and `spacing-layout-system.md`, plus the component tokens in Section 6. The section layouts (wrapper, rail, columns per width) are in `spacing-layout-system.md` Section 7.

This file is the only home of the component specs (DR-372, DR-377). To change it, write the change in the page spec log (`docs/spec-log/<page>.md`); at the final checkpoint the coding agent writes the green items into this file on the page branch, so they go in the same pull request (DR-392).

## Contents

1. [How to use this document](#1-how-to-use-this-document)
2. [Status](#2-status)
3. [Names](#3-names)
4. [Rules](#4-rules)
5. [Container sizes](#5-container-sizes)
6. [Component tokens](#6-component-tokens)
7. [Components](#7-components)
8. [Open items](#8-open-items)

## 1. How to use this document

- Find the component for a homepage part in the **name table** (Section 3). Use these names in code, tests, briefs and chat (`N-05`).
- Follow the **rules** (Section 4). Each rule has a stable ID, for example `CPT-05`. Use the ID in reviews, prompts and commit messages.
- Build each component from its **sheet** (Section 7). The sheet gives the parts, the values per width and the checks.
- Values in the sheets are the result. Build them with the tokens and the Tailwind 4px scale classes. Do not type a hex value or an arbitrary size in a component (`CPT-07`). A value that only one component uses is a scale class in that component, for example `min-h-13` for a 52px row (`LAY-21`). Add a component token in `src/styles/components.css` only for a value that two or more components share or that is not a scale step.
- "Phone" is a page under 600px, "tablet" is 600 to 1023px and "desktop" is 1024px and up, unless a sheet gives other widths.

## 2. Status

| ID | Component | Group | Status | Decisions |
| --- | --- | --- | --- | --- |
| C-01 | `LeadStory` | Story units | Approved | DR-86, DR-87, DR-325 |
| C-02 | `OverlapCard` | Story units (shared cards) | Approved | DR-91, DR-93, DR-97, DR-98, DR-99, DR-105, DR-106, DR-109, DR-325 |
| C-03 | `StoryList` | Story units (shared cards) | Approved | DR-93, DR-96, DR-98, DR-101, DR-102, DR-124, DR-125, DR-300, DR-350 |
| C-24 | `StoryCard` | Story units (shared cards) | Approved | DR-93, DR-108, DR-126, DR-152, DR-153, DR-267, DR-283, DR-300, DR-308, DR-325; layout dated (27 Oct 2026); variants DR-451, DR-453 (5 Nov 2026) |
| C-25 | `StoryListItem` | Story units (shared cards) | Approved | DR-93, DR-101, DR-102, DR-126, DR-153 |
| P-2 | `FeaturedCategorySection` | Sections | Approved | DR-93, DR-101, DR-103, DR-108, DR-110, DR-122, DR-123, DR-300, DR-451 |
| P-4 | `AnalysisSection` | Sections | Approved | DR-52, DR-76, DR-93, DR-101, DR-108, DR-110, DR-111, DR-205, DR-224, DR-264, DR-268, DR-300, DR-351 |
| C-06 | `OpinionList` | Section components | Approved | DR-52, DR-76, DR-101, DR-110, DR-112, DR-113, DR-299, DR-300, DR-301, DR-351 |
| C-23 | `CategoryBlock` | Section components | Approved | DR-53, DR-93, DR-101, DR-103, DR-110, DR-122, DR-123, DR-126, DR-127, DR-128, DR-134, DR-138, DR-139, DR-152, DR-239, DR-240, DR-245, DR-351 |
| C-07 | `RankedList` | Section components | Approved | DR-44, DR-148, DR-290, DR-300, DR-403, DR-404; one layout on the homepage and the category page (IMP-99) |
| C-15 | `RegionSlider` | Section parts | Approved | DR-19, DR-140, DR-141, DR-142, DR-143, DR-151, DR-227, DR-236, DR-284, DR-291, DR-318 |
| C-16 | `AdSlot` | Section parts | Approved | DR-127, DR-163, DR-197, DR-206, DR-207, DR-233, DR-240, DR-241, DR-242, DR-245, ad proposal (approved 5 Oct), DR-315, DR-387 |
| C-14 | `NewsletterSignup` | Section parts | Deferred | DR-128, DR-129, DR-130, DR-131, DR-132, DR-133, DR-134, DR-135, DR-137, DR-224, DR-229, DR-230, DR-231, DR-238, DR-239 |
| C-26 | `DailyPoll` | Section parts | Approved | DR-134, DR-138, DR-139, DR-149, DR-236, DR-239, DR-273, DR-277, DR-287, DR-295, DR-298 |
| C-22 | `Divider` | Small parts | Approved | DR-87, DR-102, DR-103, DR-262, DR-299, DR-350, DR-351; Divider.rule (tajmin, 27 Oct 2026) |
| C-13 | `SectionHeading` | Small parts | Approved | DR-103, DR-122, DR-159, DR-163, DR-262 |
| C-43 | `PageTitle` | Small parts | Approved | Category page spec log CL-14 (tajmin, 27 Oct 2026) |
| C-10 | `MoreLink` | Small parts | Approved | DR-110, DR-123, DR-136, DR-160, DR-163, DR-350 |
| C-08 | `Eyebrow` | Small parts | Approved | DR-112, DR-153, DR-163 |
| C-09 | `MetaLine` | Small parts | Approved | DR-96, DR-98, DR-100, DR-101, DR-166 |
| C-11 | `Chip` | Small parts | Approved | DR-112, DR-140, DR-163, DR-222, DR-279 |
| C-12 | `Button` | Small parts | Approved | DR-138, DR-140, DR-163, DR-165, DR-167, DR-168, DR-169, DR-208, DR-225, DR-227, DR-235, DR-237, DR-303, DR-349 |
| C-17 | `TopBar` | Page chrome | Approved | DR-21, DR-41, DR-42, DR-43, DR-165, DR-167, DR-170, DR-171, DR-174, DR-176, DR-177, DR-179, DR-180, DR-234, DR-265, DR-269, DR-287, DR-294, DR-295, DR-306, DR-349 |
| C-18 | `NavBar` | Page chrome | Approved | DR-41, DR-157, DR-223, DR-287, DR-295, DR-349 |
| C-19 | `Drawer` | Page chrome | Approved | DR-21, DR-41, DR-56, DR-170, DR-181, DR-182, DR-185, DR-188, DR-223, DR-226, DR-227, DR-228, DR-280, DR-295, DR-302, DR-306, DR-331, DR-349 |
| C-20 | `SearchDialog` | Page chrome | Approved | DR-21, DR-186, DR-187, DR-189, DR-190, DR-191, DR-192, DR-227, DR-228, DR-231, DR-280, DR-349 |
| C-21 | `Footer` | Page chrome | Approved | DR-59, DR-184, DR-278, DR-301, DR-314, DR-332, DR-502 to DR-509 |
| C-27 | `ArticleHeader` | Article page | Approved | DR-386, DR-388, DR-389, DR-390 |
| C-28 | `Byline` | Article page | Approved | DR-386, DR-390 |
| C-29 | `LeadMedia` | Article page | Approved | DR-386, DR-390 |
| C-30 | `KeyPoints` | Article page | Approved | DR-386, DR-388, DR-390 |
| C-31 | `ContextCard` | Article page | Approved | DR-383, DR-386, DR-388, DR-390 |
| C-32 | `PreferredSourceAlert` | Article page | Approved | DR-386, DR-389, DR-390 |
| C-33 | `ArticleBody` | Article page | Approved | DR-386, DR-387, DR-388, DR-390 |
| C-34 | `Topics` | Article page | Approved | DR-390, DR-410 |
| C-35 | `ReadingTools` | Article page | Approved | DR-386, DR-390 |
| C-36 | `ProgressButton` | Article page | Approved | DR-390 |
| C-37 | `TextSize` | Article page | Approved | DR-388, DR-390 |
| C-38 | `ShareDialog` | Article page | Approved | DR-389, DR-390 |
| C-39 | `CopyLinkButton`, `SaveButton` | Article page | Approved | DR-390 |
| C-40 | `Popover` | Article page | Approved | DR-390 |
| C-41 | `SelectionShare` | Article page | Approved | DR-386, DR-390 |
| C-42 | `Toaster` | Article page | Approved | DR-386, DR-390 |

**Approved**: build as written. **Provisional**: build as written; the design can grow later. **Draft**: not decided; use the values that the sheets of the other components give.

## 3. Names

### 3.1 Page sections

In page order. The pattern ID links to `spacing-layout-system.md` Section 7.2.

| Pattern | Section | Label (Bangla / English) | Item | Component | What |
| --- | --- | --- | --- | --- | --- |
| — | `TopBar, NavBar` | – | – | TopBar (C-17) | Sticky bar: menu, search, logo, language, theme |
|  |  |  | – | NavBar (C-18) | Category links from 1280px; sticky with the TopBar, hides past its row (DR-349) |
|  |  |  | – | Drawer (C-19), SearchDialog (C-20) | Opened from TopBar |
| — | `AdSlot variant="top"` | – | – | AdSlot | Top ad below the NavBar (below the TopBar under 1280), above HeroSection (DR-295): 274px from 1024 (250 creative + 24px label line), 124 on phones, 114 at 768 |
| P-1 | `HeroSection` | শীর্ষ খবর (hidden) / Top stories (hidden) | `HeroSection.leadStory` | LeadStory (C-01) | The lead story of the site. Only here |
|  |  |  | `HeroSection.topStories` | 2 × OverlapCard (C-02) | The two top stories under the lead |
|  |  |  | `HeroSection.latest` | SectionHeading + StoryList (5 × StoryListItem) | সর্বশেষ / Latest, in the rail. 2 columns at 768 to 1023px. আরও দেখুন to the Latest page (DR-350) |
| — | `AdSlot variant="band"` | – | – | AdSlot | After every section except where layout §7.1 says no |
| P-4 | `AnalysisSection` | বিশ্লেষণ ও মতামত / Analysis and opinion | `AnalysisSection.analysis` | FeatureStory (OverlapCard) + StoryList (2 × StoryCard `thumbnail`) + MoreLink | Start column. Eyebrow shows the story category |
|  |  |  | `AnalysisSection.opinion` | Chip মতামত + OpinionList (5 items) + MoreLink | End column |
| P-2 | `FeaturedCategorySection` | Category or region name, for example দক্ষিণ এশিয়া, ভূরাজনীতি ও কূটনীতি / South Asia, Geopolitics and Diplomacy | `FeaturedCategorySection.featureStory` | StoryCard (`side`, summary) | The feature story in the wrapper |
|  |  |  | `FeaturedCategorySection.rail` | StoryList (3 × StoryListItem) | Three text items, no image story (IMP-125 spec log IM-10) |
|  |  |  | `FeaturedCategorySection.more` | MoreLink | আরও দেখুন, section end |
| P-3 | `GroupedCategoriesSection` | None (each block has its own label) / None | `GroupedCategoriesSection.blocks` | 4 × CategoryBlock (C-23), 2 per row from 600 | One block per category |
|  |  |  | `GroupedCategoriesSection.adInset` | AdSlot variant="inset" | Between the two rows of blocks, wrapper width |
|  |  |  | `GroupedCategoriesSection.rail` | DailyPoll (C-26) in prototype run 2; NewsletterSignup (C-14) above it after run 2 (DR-239) | নিউজলেটার / Newsletter, আজকের জরিপ / Daily poll (DR-346) |
|  |  |  | `GroupedCategoriesSection.adRail` | AdSlot variant="rail" | Below the poll in the rail, from 1024, when the rail is a column (DR-240; Analysis spec log AN-11; tajmin, 4 Nov 2026) |
| P-5 | `MostReadSection` | সর্বাধিক পঠিত / Most read | `MostReadSection.list` | RankedList (C-07, 5 items) | Numbered list: from 1024 the middle and end of three columns (1 to 3, then 4 and 5), the start column empty; 2 list columns from 600; 1 on phones (C-07). No MoreLink |
| P-6 | `RegionsSection` | অঞ্চলসমূহ / Regions | `RegionsSection.slider` | RegionSlider (C-15) | Slider from 600px, tabs (Chip) on phones |
|  |  |  | `RegionsSection.more` | MoreLink | আরও দেখুন / See more, like every section |
| — | `Footer` | – | – | Footer (C-21) | Logo, social links, three groups of page links, copyright line, globe |

Category page sections (`spacing-layout-system.md` 7B, DR-402). In page order, between the top ad and the footer.

| Section | Label (Bangla / English) | Item | Component | What |
| --- | --- | --- | --- | --- |
| `CategoryPageView` | – | – | – | The page template for every category |
| `PageTitle` (C-43) | Category name | – | – | The page `h1` |
| `CategoryCoverSection` | – (hidden `h2` প্রধান খবর / Main story, `categoryPage.cover`; DR-469) | `CategoryCoverSection.coverStory` | OverlapCard (C-02, `large`, no eyebrow) | The cover story in the wrapper |
|  |  | `CategoryCoverSection.cards` | `CategoryCardList`: 3 × StoryCard (C-24, `thumbnail`, summary) | Card rows under the cover story, 1 per row at every width |
|  | সর্বশেষ / Latest | `CategoryCoverSection.latest` | SectionHeading + StoryList (5 × StoryListItem) | In the rail |
| `CategoryFormatsSection` | বিশ্লেষণ / Analysis, মতামত / Opinion (block headings) | `CategoryFormatsSection.blocks` | 2 × CategoryBlock (C-23): Analysis (featureStory StoryCard + StoryList), Opinion (`OpinionRows`, the C-06 quote rows) | Directly above Most read, up to 5 stories per block; 1 block per row on phones, 2 from 600 (DR-415) |
| `MostReadSection` | সর্বাধিক পঠিত / Most read | `MostReadSection.list` | RankedList (C-07) | The top 5 of the category |
| `MoreStoriesSection` | আরও পড়ুন / More stories | `MoreStoriesSection.list` | `MoreStoriesList`: StoryCard (C-24, `dated`), 10 at a time | 1 per row; Divider.rule and the load more Button (C-12). On the category page: news and analysis, never opinion (DR-415). Shared with the Latest and topic pages (`src/components/more-stories/`) |

Latest page sections (`spacing-layout-system.md` 7D, Latest spec log LT-05). In page order, between the top ad and the footer.

| Section | Label (Bangla / English) | Item | Component | What |
| --- | --- | --- | --- | --- |
| `LatestPageView` | – | – | – | The Latest page template |
| `PageTitle` (C-43) | সর্বশেষ / Latest | – | – | The page `h1`; it names the list |
| `MoreStoriesSection` | – (named by the `h1`) | `MoreStoriesSection.list` | `MoreStoriesList`, as on the category page: StoryCard (C-24, `dated`, the C-08 `category` Eyebrow, `h2` titles), 10 at a time | News of every category, newest first (Latest spec log LT-02, renamed from `CategoryMoreStoriesSection`, `CategoryMoreStoriesList`: tajmin, 28 Oct 2026) |

Topic page sections (`spacing-layout-system.md` 7E, Topic spec log TP-03, TP-05). In page order, between the top ad and the footer.

| Section | Label (Bangla / English) | Item | Component | What |
| --- | --- | --- | --- | --- |
| `TopicPageView` | – | – | – | The topic page template, one for every topic |
| `PageTitle` (C-43) | The topic label | – | – | The page `h1`; it names the list. No label above it |
| `MoreStoriesSection` | – (named by the `h1`) | `MoreStoriesSection.list` | `MoreStoriesList`, as on the Latest page: StoryCard (C-24, `dated`, the C-08 `format` Eyebrow, `h2` titles), 10 at a time | News and analysis of the topic, newest first, never opinion (tajmin, 29 and 30 Oct 2026) |

Analysis hub sections (`spacing-layout-system.md` 7F, Analysis spec log AN-03). In page order, between the top ad and the footer. Not the homepage `AnalysisSection` (P-4).

| Section | Label (Bangla / English) | Item | Component | What |
| --- | --- | --- | --- | --- |
| `AnalysisPageView` | – | – | – | The analysis hub template |
| `PageTitle` (C-43) | বিশ্লেষণ / Analysis | – | – | The page `h1`, with `PageTitle.description` below it |
| `AnalysisCoverSection` | – (hidden `h2` প্রধান বিশ্লেষণ / Main analysis (tajmin, 4 Nov 2026, PR 25 review), `analysisPage.cover`; `data-section="analysis-cover"`) | – | StoryCard (C-24, `side`, `large`, the C-08 `category` Eyebrow) | The newest analysis story, across the shell, no rail |
| `AnalysisTopSection` | – (hidden `h2` শীর্ষ বিশ্লেষণ / Top analysis; `data-section="analysis-top"`) | – | OverlapCard (C-02, the C-08 `category` Eyebrow) in a PeerRow, 2 x 2; the Rail with AdSlot `rail` | The next 4 analysis stories, in the wrapper of `WithRail`; Divider.column-full between the wrapper and the rail from 1024 |
| `MoreStoriesSection` | আরও পড়ুন / More stories | `MoreStoriesSection.list` | `MoreStoriesList`, as on the category page: StoryCard (C-24, `dated`, the C-08 `category` Eyebrow, `h3` titles), 10 at a time | The rest of the analysis stories, newest first |

Region hub sections (`spacing-layout-system.md` 7G, regions spec log RG-03). In page order, between the top ad and the footer. Not the homepage `RegionsSection`.

| Section | Label (Bangla / English) | Item | Component | What |
| --- | --- | --- | --- | --- |
| `RegionsPageView` | – | – | – | The region hub template |
| `PageTitle` (C-43) | অঞ্চলসমূহ / Regions | – | – | The page `h1`, with `PageTitle.description` below it |
| `RegionsCoverSection` | – (hidden `h2` প্রধান খবর / Main story, `regionsPage.cover`; `data-section="regions-cover"`) | `RegionsCoverSection.latest` | OverlapCard (C-02, `large`, the C-08 `format` Eyebrow); the rail: SectionHeading সর্বশেষ / Latest and StoryList (C-03, 5 items, no MoreLink) | The cover and the Latest rail, laid out as `CategoryCoverSection` without the card rows |
| `AdSlot variant="band"` | – | – | AdSlot | Before each `RegionsGroupedSection` |
| `RegionsGroupedSection` | None (each block has its region name) / None (`data-section="regions-grouped"`) | `RegionsGroupedSection.blocks` | Up to 4 × CategoryBlock (C-23, `eyebrowMode` `format`), 2 per row from 600 | One group of regions; one block per region with stories |
|  |  | `RegionsGroupedSection.adRail` | AdSlot variant="rail" | In the group rail, from 1024, when the rail is a column; no poll |

Region page sections (`spacing-layout-system.md` 7H, region spec log RE-03, RE-04). In page order, between the top ad and the footer.

| Section | Label (Bangla / English) | Item | Component | What |
| --- | --- | --- | --- | --- |
| `RegionPageView` | – | – | – | The region page template, one for every region |
| `PageTitle` (C-43) | The region name (the nav label) | – | – | The page `h1`; it names the list. No label, no description |
| `MoreStoriesSection` | – (named by the `h1`; `data-section="region"`) | `MoreStoriesSection.list` | `MoreStoriesList`, as on the topic page: StoryCard (C-24, `dated`, the C-08 `format` Eyebrow, `h2` titles), 10 at a time | News and analysis of the region, newest first, never opinion (tajmin, 5 Nov 2026) |

Helper parts. They are not sections or numbered components; use these names in code (DR-286).

| Name | What |
| --- | --- |
| SiteHeader | A fragment, not a wrapper: TopBar (C-17, the header landmark) and NavBar (C-18, a sibling nav landmark), so the bar stays sticky for the whole page (LAY-15, DR-346) |
| PeerRow | A row of peer story cards (layout §8 Peer rows) |
| PeerCard | One card in a PeerRow |
| StoryImage | The image part of the story units (ratio, sizes, square corners). No-image placeholder (DR-338): when a story has no image or the image does not load, the same slot shows a flat surface-alt fill at the slot ratio (3:2 or 16:9), square corners, no border, no shadow, no mark, no text. Decorative: aria-hidden; the image link keeps tabindex -1. skeleton is for loading only |
| QuoteMark | The quote mark drawing in OpinionList (C-06) |
| WithRail | Layout wrapper: main column and the 304px rail from 1024 |

Code names to change: the code uses the approved names above, and the folder names follow them (DR-286).

| Code name now | Approved name |
| --- | --- |
| Hero | HeroSection |
| AnalysisOpinion | AnalysisSection |
| Featured | FeaturedCategorySection |
| Grouped | GroupedCategoriesSection |
| MostRead | MostReadSection |
| Regions | RegionsSection |
| SiteFooter | Footer |
| Most read list inline in MostRead.tsx | RankedList (C-07), its own component |

### 3.2 Words

| Word | Meaning |
| --- | --- |
| Section | One full row of the homepage between two ad bands, with its own heading. Example: MostReadSection. |
| Wrapper | The wide column of a section, at the start side. It holds the main stories. |
| Rail | The 304px column at the end side of a section, from 1024px. Below 1024px it stacks under the wrapper. |
| Column | One of two equal halves of AnalysisSection. Not the rail. |
| Block | One category inside GroupedCategoriesSection (CategoryBlock). |
| Card | One story with an image: LeadStory, OverlapCard or StoryCard. |
| List | Stories in a row stack: StoryList and OpinionList with rules between them, RankedList with --rank-list-gap. |
| Item | One story in a list: StoryListItem, OpinionList.item, RankedList.item. |
| Lead story | LeadStory: the one lead story of the whole site, in HeroSection only. |
| Feature story | FeatureStory: the first and largest story of a section, a CategoryBlock or a region panel. It is a role, not a card: StoryCard or OverlapCard draws it. Never call it the lead. |
| Top stories | The two OverlapCards under LeadStory in HeroSection. |
| Heading | SectionHeading: the divider bar and the h2 label of a section or block. |
| Band | A full-width ad row between sections (AdSlot variant band). |
| Panel band | A full-width surface-elevated row with its content in the shell: AnalysisSection (DR-264). Not an ad band. |
| WithRail | Layout part: the Wrapper and the Rail of a section in one grid. Used by HeroSection, FeaturedCategorySection and GroupedCategoriesSection. No rail content: the Wrapper spans the shell (DR-271). |

### 3.3 Labels

Interface labels come from `src/i18n/bn.ts` and `src/i18n/en.ts`. English labels are working labels. The article page labels are under `reader` in the same files (DR-390).

| Bangla | English | Where |
| --- | --- | --- |
| শীর্ষ খবর | Top stories | HeroSection, hidden h2 |
| সর্বশেষ | Latest | HeroSection.latest |
| বিশ্লেষণ ও মতামত | Analysis and opinion | AnalysisSection |
| মতামত | Opinion | Chip in AnalysisSection.opinion; Drawer item; Eyebrow `format` (opinion articles) |
| বিশ্লেষণ | Analysis | Drawer item; Eyebrow `format` (DR-414, DR-417) |
| দক্ষিণ এশিয়া | South Asia | NavBar and Drawer item, P-2 featured region (DR-412) |
| সর্বাধিক পঠিত | Most read | MostReadSection |
| অঞ্চলসমূহ | Regions | RegionsSection heading; NavBar and Drawer item (DR-345) |
| নিউজলেটার | Newsletter | NewsletterSignup |
| আজকের জরিপ | Daily poll | DailyPoll (DR-346) |
| ভোট দিন | Vote | DailyPoll.vote |
| আরও দেখুন | See more | MoreLink, every section and block |
| আগের অঞ্চল / পরের অঞ্চল | Previous region / Next region | RegionSlider.prev / .next (button names) |
| বিজ্ঞাপন | Advertisement | AdSlot.label |
| মূল খবরে যান | Skip to main content | SkipLink (TopBar sheet) |

## 4. Rules

### CPT-01 Name a component by what it is

Name components by what they are, not by where they sit. Use StoryCard, not HeroRightCard. Bangla section names are content, never component names. (DR-84)

### CPT-02 Give a variant as a prop

Give a variant as a prop with a closed list of values, for example variant="overlap" | "plain". Do not make a new component for a size change. (DR-84)

### CPT-03 Name a part Component.part

Name a part with the component name and the part name, for example LeadStory.panel. (DR-84)

### CPT-04 Make a component react to its container

Make a component react to the width of its container, not the viewport. Use the container sizes below. The page layout keeps the viewport breakpoints. (DR-84, DR-86)

### CPT-05 Do not round corners

Do not use rounded corners on images, panels, cards, buttons, inputs or dialogs. Set border-radius to 0. There is no exception (the ThemeToggle switch is removed, DR-349). (DR-87, DR-168, DR-295, DR-349)

### CPT-06 Do not put a border around a card

Do not put a border around a card. Use space, rules and the brand bar to separate content. (DR-87)

### CPT-07 Use tokens and scale classes only

Use only the tokens of the color, typography and layout specs, the component tokens below and the Tailwind 4px scale classes (LAY-21). A value that one component uses is a scale class in that component (gap-7, min-h-13); a token only for a value that two or more components share or that is not a scale step. Do not use arbitrary values (p-[22px]). (LAY-01, LAY-21, DR-223)

A variable that only computes from named tokens is a helper; it needs a code comment naming its sources, not a spec row (DR-437). Examples: `--list-ink-start`, `--divider-item-start`, `--logo-stuck-scale`.

### CPT-08 Do not cut a news title

Do not cut a news title with "…". Let it wrap. (Method)

### CPT-09 Scale insets and overlaps with the container

Give insets and overlaps that follow an image as a share of the container width (cqi) with a minimum and a maximum: clamp(min, n cqi, max). Keep bar thickness, padding and type in fixed tokens. (DR-89)

### CPT-10 Draw the metadata separator

Separate items in a metadata line with a drawn separator: 4px square (no radius), centered on the line, 10px space each side, aria-hidden. The separator takes the text color of its line. Do not type the dot as a character (it sits differently in Bangla and English fonts). No vertical lines or pipes. (DR-98, DR-166)

### CPT-11 Keep the story text hierarchy

Keep the story text hierarchy: title > summary > metadata (> eyebrow is a label, colored, not ranked by size). Each lower level is weaker in at least two of size, weight and color, and is never heavier than the level above. Metadata: weight 400, --color-meta, smaller than the summary. (DR-96)

### CPT-12 Use one metadata size per language

Use one metadata size per language on the whole page: Bangla 15px, English 14px (type-metadata). Do not change the metadata size by component or container size. (DR-101)

### CPT-13 Do not make a section heading a link

Do not make a section heading a link. The heading is plain text (h2). The section link is the আরও দেখুন MoreLink. (DR-122)

### CPT-14 Put one MoreLink at the end of each section

Place one আরও দেখুন MoreLink per section, at the end of the whole section and its end edge. It links to the category page, not to the rail. (DR-123)

### CPT-15 Align a standalone link to the end edge

Align a standalone link (a link on its own line, such as আরও দেখুন or গোপনীয়তা নীতি) to the end edge of its block (text-align: end). Links inside a sentence and title links stay in the text flow. A spec can name an exception. (DR-136)

### CPT-16 Restyle a shadcn component when you add it

Restyle a shadcn/ui component when you add it. After shadcn add, change the file to the Fact Lens sheet before use: remove radius, shadow, dark: classes, opacity modifiers (/50), ring-3, leading-none, text-sm and text-xs, size-4 icons and the active translate. Give the parts the typography roles (typography §7.3) and the color tokens. Keep the behavior (focus, keys, aria). Use Button, Input, Drawer (SearchDialog, from the top), Sheet (Drawer), Collapsible (Drawer.accordion), Tabs (phone region chips), RadioGroup (DailyPoll), Switch (theme controls), Alert (PreferredSourceAlert), Badge (Topics), Card (ContextCard) and Dialog (ShareDialog) (DR-390). Do not use Carousel, NavigationMenu or Separator. Keep the shadcn base-nova preset (Base UI). (DR-236)

### N-01 Name each section with Section at the end

Give each homepage section one component name that ends in Section, for example HeroSection. Its ID is the pattern ID (P-1 to P-5). (DR-162)

### N-02 Name a section by what it holds

Name a section by what it holds, not by its Bangla label or its place on the page. The label is content and can change. (DR-162)

### N-03 Name a one-component part Parent.part

Give a part that only one component uses the name Parent.part, for example OpinionList.item. Write the part in camelCase. (DR-162)

### N-04 Make a shared part its own component

Make a part that two or more components use its own component, with its own C-ID, for example StoryCard. (DR-162)

### N-05 Use the approved names and words

Use the names and words of Section 3 of this document in specs, briefs, canvas boards, code and chat. (DR-162, DR-259)

### N-06 Name a story by its role

A story on a page has one of four roles. Name a section, a part or an option by the role, not by the page or the place.

- Lead: the main story of the homepage, the LeadStory (C-01) of HeroSection (P-1).
- Cover: the main story of any other page, for example `CategoryCoverSection` and `AnalysisCoverSection`. Its card takes the option `large` (OverlapCard C-02, StoryCard C-24).
- Top stories: the next stories after the lead or the cover, for example the hero top stories and `AnalysisTopSection`.
- Feature: the bigger story in a homepage section, for example `FeaturedCategorySection.featureStory` and the CategoryBlock first story.

A card names its look by a variant (StoryCard `top`, `thumbnail`, `side`, `dated`) and a size option (`large`), never by a role. (DR-450, DR-451, DR-453; IMP-125 spec log IM-01)

## 5. Container sizes

A component sets `container-type: inline-size` on its root and reacts to its own width (`CPT-04`). The narrow style is the base. `@container (width >= 600px)` is medium. `@container (width >= 880px)` is wide. The page layout keeps the viewport breakpoints. Some sheets switch at a page breakpoint; the sheet says so.

| Size | Container width | Examples |
| --- | --- | --- |
| narrow | Less than 600px | Phone column, the 304px rail, hero top stories (464px at 1366) |
| medium | 600px to 879px | Tablet lead (720px), lead beside the rail at 1024px (648px) |
| wide | 880px and more | Lead beside the rail from 1280px (904px, 952px) |

## 6. Component tokens

These tokens add to the tokens of the three foundation documents. Put them in `src/styles/components.css` and import it as `spacing-layout-system.md` Section 12.5 lists (DR-339).

| Token | Narrow | Medium | Wide | Use | Decision |
| --- | --- | --- | --- | --- | --- |
| `--bar-brand` | 6px | 8px | 10px | Thickness of the brand bar on LeadStory | DR-86 |
| `--color-bar` | brand (light) / interactive (dark) |  |  | Color of the brand bar | DR-86 |
| `--color-page-title-band` | surface (light) / surface (dark) |  |  | C-43 PageTitle band background. Class `bg-(--color-page-title-band)`, as `--color-bar`; no `@theme` utility (tajmin, 30 Oct 2026) | DR-424, DR-425 |
| `--color-footer` | brand (light) / surface-elevated (dark) |  |  | C-21 ground. Class `bg-(--color-footer)`; the other three work the same | DR-506, DR-507 |
| `--color-footer-ink` | on-interactive (light) / ink (dark) |  |  | C-21 logo, links, social icons, focus outline | DR-507 |
| `--color-footer-muted` | accent-soft (light) / ink-muted (dark) |  |  | C-21 group titles, copyright line, globe lines | DR-507 |
| `--color-footer-hover` | accent-soft (light) / interactive-hover (dark) |  |  | C-21 links and social icons, hover and pressed | DR-507 |
| `--footer-globe-radius` | 330px | grows with the Footer width | 780px at 1440, 870px from 1600 | C-21 globe radius. Widths of the Footer, not of a card | C-21 |
| `--footer-globe-height` | 310px | grows with the Footer width | 480px at 1440, 520px from 1600 | C-21 height of the globe that shows | C-21 |
| `--space-footer-globe` | 2rem (32px) | same | From 1280: -62px, evenly to -56px from 1440 to 1600 | C-21: from the bottom of the copyright line to the top of the globe | C-21 |
| `--footer-globe-mask`, `--footer-globe-mask-ratio` | `globe-base.svg`, 1.4424 | From 600: `globe-sm.svg`, 1.7114 | From 1024: `globe-lg.svg`, 1.8124. From 1280: `globe-xl.svg`, 1.8615 | C-21 still picture in `public/footer/`, and its width divided by the radius. `scripts/footer-globe/still.mjs` makes the pictures and prints the ratios | C-21 |
| `--duration-globe-turn` | 900ms | same | same | C-21: the turn of the globe to a region, and the tilt back. For the globe only; every other slide uses `--duration-slide` | C-21 |
| `--space-inset-large` | start 0, end 2rem (32px) | clamp(2rem, 4.2cqi, 2.5rem) | same (40px at 952) | Image edge to the large panel edge, each side. Scales with the card width, 32 to 40px | DR-86, DR-89, DR-453 |
| `--space-panel-large` | 1rem top and end, 0 at the start | 1.5rem (24px) | 2rem (32px) | Padding inside the large panel (LeadStory, OverlapCard `large`) | DR-86, DR-453 |
| `--space-overlap-large` | 2rem (32px) | clamp(4rem, 10cqi, 6rem) | same (95px at 952) | How far the large panel covers the image. Scales with the card width, 64 to 96px (65 at 648, 72 at 720) | DR-86, DR-89, DR-453 |
| `--space-story-eyebrow-title` | 0.5rem (8px) | same | same | Every story unit: eyebrow to title | DR-92, DR-453 |
| `--space-story-summary-meta` | 1rem (16px) | same | same | LeadStory, OverlapCard, StoryCard: summary to meta | DR-92, DR-453 |
| `--space-page-title-band` | 1.5rem (24px) | 2rem (32px) | 2.5rem (40px) | C-43 PageTitle band: the block inset above and below the content. Not the LAY-20 panel band values (tajmin, 28 Oct 2026; spec log category-formats CF-06) | DR-415 |
| `--color-meta` | #6E6862 (light, 5.2:1 on background, 4.8:1 on surface-alt) | #A3A3A3 (dark, unchanged) |  | Metadata text and its separator. Same value as ink-muted: #6E6862 is the light ink-muted value for all muted text (captions, labels, ad label), replacing #4F4B48 | DR-100 |
| `--bar-section` | 2.5rem x 0.5rem (40 x 8px) | 2.5rem x 0.5rem (40 x 8px) | 3rem x 0.5rem (48 x 8px) | Section divider bar, width x height (DR-262). Columns: phone / 600-1023 / 1024 and up (page breakpoints). 48 x 6 under 1024  | DR-103 |
| `--space-overlap` | clamp(2.5rem, 10cqi, 4rem): 40px at 328 | same (DR-109: every width) | same (46px at 464, 58px at 584) | How far a story card text block covers its image: 10% of the card width, 40 to 64px. Same percent rule as the lead (DR-89) | DR-105, DR-109, DR-453 |
| `--space-card-notch` | clamp(2.5rem, 10cqi, 4rem): 40px at 328 | same | same (46px at 464, 58px at 584) | Image left visible at the end side of an overlap card: 10% of the card width, 40 to 64px | DR-105, DR-109 |
| `--button-height` | 3rem (48px) | same | same | Button height at every width | DR-208 |
| `--button-padding` | 1.25rem (20px) | same | same | Button side padding | DR-208 |
| `--icon-button-size` | 2.75rem (44px) | same | same | IconButton filled size (slider buttons) and the 44px caret and social link taps. Article page: `ProgressButton`, `TextSize` steps, share dialog icons (DR-390) | DR-208, DR-349, DR-390 |
| `--icon-button-size-ghost` | 2rem (32px) | 2.25rem (36px) from 768 | same | IconButton ghost size: TopBar (menu, search, theme), Drawer and SearchDialog close (DR-349; was --icon-button-size-bar, phones only). Article page: `ReadingTools` icon buttons (DR-390) | DR-208, DR-209, DR-349, DR-390 |
| `--icon-size` | 1.25rem (20px) | same | same | Icon size in buttons and icon buttons, every width | DR-208 |
| `--button-icon-gap` | 0.5rem (8px) | same | same | Space between a button label and its icon | DR-208 |
| `--top-bar-inset` | 0.625rem (10px) | 1.125rem (18px) at 600; 1rem (16px) from 768 |  | TopBar side padding = page gutter minus the controls inner space (C-17): (32 - 20) / 2 = 6 under 768, (36 - 20) / 2 = 8 from 768 (DR-349). Columns: phone / 600 and 768 up | DR-294, DR-349 |
| `--space-panel-large-start` | 0 | var(--space-panel-large) | same | Large panel padding at the start side (container width 600 and up) | DR-297, DR-453 |
| `--story-side-media-share` | calc(3 / 5) | same | same | StoryCard `side` from 1024: image share of the whole card width, no minimum and no maximum; the text takes the rest minus one column gap (2 / 5) (featured-card-text-room FC-01) | DR-451, DR-464; IMP-125 spec log IM-08, imp-125-followup FU-01 |
| `--space-analysis-top-row-gap` | var(--grid-row-gap) | same | 2rem (32px) from 1280 | The analysis hub mosaic: the gap between the two card rows | Analysis spec log AN-09 |
| `--rank-chip-size` | 2.25rem (36px) | same | 2.75rem (44px) from 1024 | RankedList: the square rank chip | category spec log CL-10 |
| `--rank-chip-digit-size` | 1.5rem (24px) | same | 2rem (32px) from 1024 | RankedList: the chip digits | category spec log CL-10 |
| `--rank-chip-digit-weight` | 700 | same | 600 from 1024 | RankedList: the chip digits | category spec log CL-10 |
| `--rank-list-gap` | 1.5rem (24px) | 1.75rem (28px) from 600 | 2rem (32px) from 1280 | RankedList: the space between items, which have no rule | category spec log CL-12 |
| `--divider-rule` | 1px | same | same | Rule weight of Divider.item, Divider.rule and Divider.column (C-22) | DR-262, DR-351, DR-405 |
| `--divider-dots` | var(--color-border) 0 2px, transparent 2px 6px | same | same | The one dotted rule pattern (C-22): the color stops of `repeating-linear-gradient(<direction>, var(--divider-dots))`, 2px marks with a 4px gap. Every dotted rule uses it: Divider.item, `divider-item-rail`, `divider-column-dotted`, the article Key points (C-22, KeyPoints). Do not write the stops out again | FC-04; featured-card-text-room FC-11 |
| `--divider-column-inset` | 1rem (16px) | same | same | Divider.column-inset (C-22): the rule distance from the top and the bottom of the column | DR-351 |
| `--quote-mark-width` | 1.75rem (28px) | 2.25rem (36px) from 600 | 2.75rem (44px) from 1024 | OpinionList (C-06): the quote mark width; it also sets where the item rule starts (`--divider-item-start`, a helper) | DR-351 |
| `--rd-anchor-size` | max(1.3em, 1.5rem) | same | same | Article page `SectionAnchor` button size (C-27 to C-42), scoped on `.rd-anchor` in `reader.css` | DR-391 |

In CSS, `--bar-section` is the pair `--bar-section-width` and `--bar-section-height`, and `--space-inset-large` is the pair `--space-inset-large-start` and `--space-inset-large-end`.

```css
:root {
  --bar-brand: 0.375rem;
  --bar-section-width: 2.5rem;
  --bar-section-height: 0.5rem;
  --space-inset-large-start: 0;
  --space-inset-large-end: 2rem;
  --space-panel-large: 1rem;
  --space-overlap-large: 2rem;
  --space-story-eyebrow-title: 0.5rem;
  --space-story-summary-meta: 1rem;
  --space-overlap: clamp(2.5rem, 10cqi, 4rem);
  --space-card-notch: clamp(2.5rem, 10cqi, 4rem);
  --color-bar: var(--brand);
  --color-meta: var(--ink-muted);
  --color-page-title-band: var(--surface);
  --color-footer: var(--brand);
  --color-footer-ink: var(--on-interactive);
  --color-footer-muted: var(--accent-soft);
  --color-footer-hover: var(--accent-soft);
  --button-height: 3rem;
  --button-padding: 1.25rem;
  --icon-button-size: 2.75rem;
  --icon-button-size-ghost: 2rem;
  --icon-size: 1.25rem;
  --button-icon-gap: 0.5rem;
  --top-bar-inset: 0.625rem;
  --space-panel-large-start: 0;
  --space-page-title-band: 1.5rem;
  --story-side-media-share: calc(3 / 5);
  --space-analysis-top-row-gap: var(--grid-row-gap);
  --divider-rule: 1px;
  --divider-dots: var(--color-border) 0 2px, transparent 2px 6px;
  --divider-column-inset: 1rem;
  --quote-mark-width: 1.75rem;
  --rank-chip-size: 2.25rem;
  --rank-chip-digit-size: 1.5rem;
  --rank-chip-digit-weight: 700;
  --rank-list-gap: 1.5rem;
}

.dark {
  --color-bar: var(--interactive);
  --color-page-title-band: var(--surface);
  --color-footer: var(--surface-elevated);
  --color-footer-ink: var(--ink);
  --color-footer-muted: var(--ink-muted);
  --color-footer-hover: var(--interactive-hover);
}

/* Footer (C-21, DR-507): focus and selection on its own ground */
[data-footer] :focus-visible {
  outline-color: var(--color-footer-ink);
}
[data-footer] ::selection {
  background: var(--color-footer-ink);
  color: var(--color-footer);
}

@media (min-width: 37.5rem) {
  :root { --top-bar-inset: 1.125rem; --rank-list-gap: 1.75rem; --space-page-title-band: 2rem; --quote-mark-width: 2.25rem; }
}

@media (min-width: 48rem) {
  :root { --top-bar-inset: 1rem; --icon-button-size-ghost: 2.25rem; }
}

@media (min-width: 64rem) {
  :root {
    --bar-section-width: 3rem;
    --bar-section-height: 0.5rem;
    --rank-chip-size: 2.75rem;
    --rank-chip-digit-size: 2rem;
    --rank-chip-digit-weight: 600;
    --space-page-title-band: 2.5rem;
    --quote-mark-width: 2.75rem;
  }
}

@media (min-width: 80rem) {
  :root { --rank-list-gap: 2rem; --space-analysis-top-row-gap: 2rem; }
}

/* LeadStory root: container-type: inline-size. .overlap-large is the OverlapCard
   large body (C-02): the card is its container */
@container (width >= 600px) {
  .lead-story,
  .overlap-large {
    --bar-brand: 0.5rem;
    --space-inset-large-start: clamp(2rem, 4.2cqi, 2.5rem);
    --space-inset-large-end: clamp(2rem, 4.2cqi, 2.5rem);
    --space-panel-large: 1.5rem;
    --space-panel-large-start: var(--space-panel-large);
    --space-overlap-large: clamp(4rem, 10cqi, 6rem);
  }
}

@container (width >= 880px) {
  .lead-story,
  .overlap-large {
    --bar-brand: 0.625rem;
    --space-panel-large: 2rem;
    --space-panel-large-start: var(--space-panel-large);
  }
}

/* StoryCard side (C-24): from 1024 (lg:story-side) the image column is 3 / 5 of the whole
   card width, no minimum and no maximum; the text takes the rest minus the gap (DR-464 as
   amended, featured-card-text-room FC-01). The title wraps pretty,
   not balance, also with large, so its lines fill up to the gap before the image (TYP-13
   exception, Analysis spec log AN-07, DR-468). Stacks under 17.5rem. */
@utility story-side {
  grid-template-areas: "body media";
  grid-template-columns: minmax(0, 1fr) calc(100% * var(--story-side-media-share));
  column-gap: var(--grid-column-gap);
  row-gap: 0;
  & :is(h2, h3, h4) {
    text-wrap: pretty;
  }
  @container (width < 17.5rem) {
    grid-template-areas: "media" "body";
    grid-template-columns: minmax(0, 1fr);
    column-gap: 0;
    row-gap: var(--space-story-media-text);
  }
}

/* Divider.column-full (C-22): add divider-column-full to divider-column-rail and the rule
   between the wrapper and the rail runs the full height, from 1024: the analysis hub mosaic
   (Analysis spec log AN-10). divider-column-rail reads the helper --divider-column-block
   for its inset-block, falling back to --divider-column-inset (column-inset); this sets it to 0. */
@utility divider-column-full {
  --divider-column-block: 0;
}

/* Divider.column dotted (C-22, featured-card-text-room FC-03): add divider-column-dotted to
   divider-column-rail and the rule is drawn with the Divider.item pattern, running down.
   divider-column-rail paints the helper --divider-column-paint, falling back to the border
   color: background: var(--divider-column-paint, var(--color-border)). Its one place: P-2,
   between the feature card and the rail from 1024, inset. */
@utility divider-column-dotted {
  --divider-column-paint: repeating-linear-gradient(
    to bottom,
    var(--divider-dots)
  );
}

/* Divider.item between the wrapper and the rail below 1024, where the rail is under the
   wrapper (P-2, featured-card-text-room FC-02). Put it on the WithRail grid and a list-ink
   utility on the Rail. space-list-item on each side, measured to the ink (DR-350): the row
   gap is 0, the wrapper ends at the ink of its meta line, the rail takes --list-ink-start
   off its padding. From 1024 the rail is beside the wrapper: no rule. */
@utility divider-item-rail {
  @media (width < 64rem) {
    &.with-rail {
      row-gap: 0;
    }
    & > :first-child [data-meta-line] {
      margin-block-end: calc(-1 * var(--text-xs-ink-end));
    }
    & > :nth-child(2) {
      position: relative;
      margin-block-start: var(--space-list-item);
      padding-block-start: calc(
        var(--space-list-item) + var(--divider-rule) - var(--list-ink-start, 0rem)
      );
      &::before {
        content: "";
        position: absolute;
        inset-inline: 0;
        top: 0;
        height: var(--divider-rule);
        background-image: repeating-linear-gradient(
          to right,
          var(--divider-dots)
        );
      }
    }
  }
}

/* Named utilities instead of arbitrary variants (DR-287) */
@custom-variant bar-stuck (html[data-bar-stuck] &);
@utility stack-cell {
  display: grid;
  & > * { grid-column: 1; grid-row: 1; }
}

/* RankedList (C-07): the rank chip and the title per item. Put the class on the <ol>; the
   rank span (aria-hidden, DR-290) is the first child of each <li>, with one inner span */
@utility rank-list {
  list-style: none;
  & > li { display: grid; grid-template-columns: var(--rank-chip-size) minmax(0, 1fr); column-gap: --spacing(4); align-items: center; }
  & > li > [aria-hidden="true"]:first-child {
    display: grid;
    place-items: center;
    inline-size: var(--rank-chip-size);
    aspect-ratio: 1;
    background-color: var(--color-bar);
    color: var(--on-interactive);
    font-family: var(--font-editorial-active);
    font-size: var(--rank-chip-digit-size);
    font-weight: var(--rank-chip-digit-weight);
    line-height: 1;
    font-variant-numeric: tabular-nums;
  }
  & > li > [aria-hidden="true"]:first-child > span {
    margin-block: calc(-1 * var(--rank-chip-ink-start)) calc(-1 * var(--rank-chip-ink-end));
  }
}

/* The columns of the Footer groups from 600 to 1023 (C-21, Layout): the first list, the second
   list, and the right part, which is as wide as its widest content. From 768 the first list is
   148px in both rows. From 1024 the groups are a flex row. */
@utility footer-groups {
  @media (min-width: 37.5rem) {
    grid-template-columns: max-content 1fr auto;
  }
  @media (min-width: 48rem) {
    grid-template-columns: --spacing(37) 1fr auto;
  }
}

/* The list of the site pages, one ul in reading order that the grid cuts (LAY-14): 5 and 4;
   3, 3 and 3 on the columns of footer-groups from 600 to 1023, the third list with the inset of
   the right part; 5 and 4 again from 1024. */
@utility footer-site-list {
  display: grid;
  grid-auto-flow: column;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  grid-template-rows: repeat(5, auto);
  @media (min-width: 37.5rem) and (width < 64rem) {
    grid-template-columns: subgrid;
    grid-template-rows: repeat(3, auto);
    & > li:nth-child(n + 7) {
      padding-inline-start: --spacing(2);
    }
  }
  @media (min-width: 48rem) and (width < 64rem) {
    & > li:nth-child(n + 7) {
      padding-inline-start: --spacing(6);
    }
  }
  @media (min-width: 64rem) {
    grid-template-columns: auto auto;
  }
}

/* The Footer globe (C-21; sizes tajmin, 25 Dec 2026: "B: cap at 1600 and smaller"). The sizes
   are set at 390, 1440 and 1600 and grow evenly between them with the width of the Footer, so
   100cqi is the Footer (the @container). Radius 330px, 780px, 870px; the height that shows
   310px, 480px, 520px. The second clamp is the growth from 1440 to 1600.
   --space-footer-globe: from the bottom of the copyright line to the top of the globe, 32px.
   From 1280 the globe goes up between the groups: -62px until 1440, then evenly to -56px at
   1600.
   --footer-globe-mask and --footer-globe-mask-ratio: the still picture of the tier and its
   width over the radius, as scripts/footer-globe/still.mjs prints it. */
:root {
  --footer-globe-radius: calc(
    clamp(20.625rem, 10.1786rem + 42.8571cqi, 48.75rem) +
      clamp(0rem, 56.25cqi - 50.625rem, 5.625rem)
  );
  --footer-globe-height: calc(
    clamp(19.375rem, 15.4286rem + 16.1905cqi, 30rem) +
      clamp(0rem, 25cqi - 22.5rem, 2.5rem)
  );
  --space-footer-globe: 2rem;
  --footer-globe-mask: url("/footer/globe-base.svg");
  --footer-globe-mask-ratio: 1.4424;
}
@media (min-width: 37.5rem) {
  :root {
    --footer-globe-mask: url("/footer/globe-sm.svg");
    --footer-globe-mask-ratio: 1.7114;
  }
}
@media (min-width: 64rem) {
  :root {
    --footer-globe-mask: url("/footer/globe-lg.svg");
    --footer-globe-mask-ratio: 1.8124;
  }
}
@media (min-width: 80rem) {
  :root {
    --space-footer-globe: clamp(-3.875rem, 3.75cqi - 7.25rem, -3.5rem);
    --footer-globe-mask: url("/footer/globe-xl.svg");
    --footer-globe-mask-ratio: 1.8615;
  }
}

/* The turn of the globe to a region, and the tilt back (C-21, Motion; tajmin, 25 Dec 2026). It
   is longer than --duration-slide, for the globe only. */
:root {
  --duration-globe-turn: 900ms;
}

/* The still globe: the picture is a mask, so its color is --color-footer-muted in both themes
   (COL-03) and it shows with no JavaScript. While the moving globe shows, FooterGlobe sets
   data-globe="live": the picture goes, but its size stays, because FooterGlobe reads the radius
   from it. */
@utility footer-globe {
  height: var(--footer-globe-height);
  background: var(--color-footer-muted);
  mask: var(--footer-globe-mask) top /
    calc(var(--footer-globe-radius) * var(--footer-globe-mask-ratio)) auto
    no-repeat;
  &[data-globe="live"] {
    mask-image: none;
    background: none;
  }
}

/* The room for the globe below the copyright line, so that nothing moves when it loads. */
@utility footer-globe-room {
  padding-bottom: calc(var(--footer-globe-height) + var(--space-footer-globe));
}
```

The container rule sets the lead tokens on `.lead-story`, so the `@container` is the parent of `.lead-story`, not the card itself (DR-297). The StoryCard variant utilities `story-top`, `story-thumbnail` and `story-dated` (C-24) and the poll utility `poll-layout` are in `components.css` (DR-297, DR-298).

`--color-bar`, `--color-page-title-band` and the four `--color-footer*` tokens are the allowed component color tokens (color §2.9, DR-294, DR-349, DR-425, DR-507); each only points at a color token. The NewsletterSignup colors (after prototype run 2, DR-239) are in `color-system.md` Section 2.9.

Article page tokens (`--rd-*`, `--ad-inline-w`, `--ad-inline-h`) are in `src/styles/reader.css`, scoped under `.rd`. `spacing-layout-system.md` Section 7A lists them (DR-386). The shadcn `Dialog` motion is the `dialog-panel` utility in `components.css` (DR-390).

Load more motion (`spacing-layout-system.md` 7B.2, Latest spec log LT-03): the rows a press adds fade in, and the story image of an added row fades in when it has loaded. Opacity only, the one motion duration (DR-346, DR-284); the base rule removes it with reduced motion (DR-227). In `components.css`:

```css
@keyframes story-added {
  from {
    opacity: 0;
  }
}

@utility story-added {
  animation: story-added var(--duration-slide) var(--ease-slide);
}

@utility story-image-fade {
  opacity: 0;
  transition: opacity var(--duration-slide) var(--ease-slide);
  &[data-loaded] {
    opacity: 1;
  }
}
```

## 7. Components

### Story units

#### C-01 LeadStory

**Status:** Approved · **Decisions:** DR-86, DR-87, DR-325

The one lead story of the whole site, in the homepage hero (P-1) only (DR-155). It is the largest story on the page.

**Variants.** None.

| Part | Spec |
| --- | --- |
| `LeadStory.media` | Image, 16:9, square corners |
| `LeadStory.panel` | Text panel. Background = page color (background). No border |
| `LeadStory.bar` | Brand bar: --bar-brand, --color-bar |
| `LeadStory.eyebrow` | Category: type-eyebrow, interactive (link) |
| `LeadStory.title` | type-story-lead, ink, text-wrap balance, max measure-article-title. News link: hover ink-muted, no pressed color, no underline (COL-06, DR-199) |
| `LeadStory.summary` | Optional. type-summary at weight 500 (DR-97), ink-secondary, max measure-deck |
| `LeadStory.meta` | type-metadata at weight 400 (DR-96), --color-meta |
| Spacing | Eyebrow to title --space-story-eyebrow-title (8px); title to summary space-story-title-summary (8px); summary to meta --space-story-summary-meta (16px) |

| Part | Phone or narrow | Tablet or medium | Desktop or wide |
| --- | --- | --- | --- |
| Image | Full width | Full width | Full width |
| Brand bar | 6px, top of the panel | 8px, top of the panel | 10px, top of the panel |
| Panel | Covers the image by 32px. Starts at the image start edge (left in Bangla and English); 32px of image shows at the end side. Padding 16px top and end, 0 at the start, so text lines up with the image edge | Covers the image by --space-overlap-large (10% of the card width, min 64px). Inset --space-inset-large each side (centered, 32px). Padding 24px | Covers the image by --space-overlap-large (95px at 952). Inset --space-inset-large (4.2%, max 40px). Padding 32px |
| Title | type-story-lead | Same | Same, capped by measure-article-title |
| Summary, meta | Shown | Shown | Shown |

**Content.**

- Title, eyebrow and meta are required. The summary is optional.
- Image loads eagerly and is preloaded (fetchPriority high): it is the page LCP (DR-325).
- Editors add an image to every hero story (DR-91). If it is missing or does not load, StoryImage shows the no-image placeholder (DR-338).
- Long title: the panel grows down. Do not reduce the type size.

**Accessibility.**

- Title is an h2 with one link to the story. The image link has tabindex -1 and aria-hidden, so the story has one tab stop.
- The eyebrow links to its category page (separate tab stop).
- Text sits on the page color, never on the photo.

**Checks.**

- No border and border-radius 0 at every size.
- Bar thickness and panel padding are fixed per size (they do not scale). Bar is 6px at 360px, 8px at 768px, 10px at 1366px page width; dark theme bar = interactive.
- At 768px and 1366px the panel space to the image edge is equal on both sides (32px, 40px); it never goes under 32px or over 40px.
- Panel covers the image by about 95px at 1366px (952px card) and 72px at 768px (720px card); 32px at 360px, where the panel starts at the image left edge and leaves 32px at the right.
- Panel background equals the page background in both themes.
- One tab stop for the story, one for the eyebrow.

### Story units (shared cards)

#### C-02 OverlapCard

**Status:** Approved · **Decisions:** DR-91, DR-93, DR-97, DR-98, DR-99, DR-105, DR-106, DR-109, DR-325; `large` (was `feature`, DR-407, DR-451, DR-453) and `eyebrow` (DR-407)

The image-led story card with the text block over the image bottom. Used for the two stories under the lead in the hero (P-1), the first story of the analysis column (P-4) the cover story of the category page (`CategoryCoverSection`, `large`) and the 2 x 2 mosaic of the analysis hub (`AnalysisTopSection`, not `large`, the C-08 `category` Eyebrow; Analysis spec log AN-08). First shared card of the DR-93 merge (DR-106).

**Variants.** surface: background (hero) | elevated (P-4). Sets the text block color to the section background (DR-283). large: the cover story of a page (N-06; category page): the cover title (`font-editorial text-4xl font-semibold text-balance`), and the body ends with --space-panel-large, which steps with the card width as in LeadStory (the `.overlap-large` container rule, Section 6). eyebrow: false drops the Eyebrow when the page title names the category (DR-153).

| Part | Spec |
| --- | --- |
| `OverlapCard.media` | Image, 16:9, square corners (StoryImage). No image: the no-image placeholder (DR-338) |
| `OverlapCard.body` | Text block in the background color of its section (page color in the hero, surface-elevated in P-4), no border. Covers the image bottom by --space-overlap from the start edge, stops --space-card-notch short of the end edge |
| `OverlapCard.eyebrow` | Category: type-eyebrow, interactive (link) |
| `OverlapCard.title` | Card title `font-editorial text-2xl font-semibold` (large: the cover title `text-4xl`), ink, h3. News link: hover ink-muted, no pressed color, no underline (COL-06, DR-199) |
| `OverlapCard.summary` | Optional. type-summary at weight 500 (DR-97), ink-secondary |
| `OverlapCard.meta` | type-metadata at weight 400 (DR-96), --color-meta |
| Spacing | Same gaps as LeadStory: 8 / 8 / 16px (DR-92) |

| Part | Phone or narrow | Tablet or medium | Desktop or wide |
| --- | --- | --- | --- |
| Body | Same look as every width: overlap and notch 40px at 328 (DR-109, replaces DR-94) | Covers the image by --space-overlap (10% of card width, 46px at 464); --space-card-notch (10%) of image shows at the end side; padding 16px top and end, 0 at the start (DR-105) | Same |
| Title | type-story-title | Same | Same |
| Place | Phone: stacked under the lead. 768: pair, 348px each. 1024: pair, 312px. 1366: pair, 464px. Category page: one `large` card, the wrapper width |  |  |

**Content.**

- Editors add an image (DR-91). If it is missing or does not load, StoryImage shows the no-image placeholder (DR-338).
- In the hero, both top-story images load eagerly (DR-325).
- Long title: the body grows down.
- In the pair, each card flows on its own: no shared rows (no subgrid) for title, summary or meta; the cards are top-aligned and may end at different heights (DR-99). This replaces layout L-14 / LAY-08 peer rows for the hero pair.

**Accessibility.**

- Title is an h3 with one link. Image link has tabindex -1 and aria-hidden.

**Checks.**

- No border and border-radius 0.
- Body covers the image by --space-overlap and leaves --space-card-notch of image at the end side (46px each on a 464px card, 40px on a 328px card).

#### C-03 StoryList

**Status:** Approved · **Decisions:** DR-93, DR-96, DR-98, DR-101, DR-102, DR-124, DR-125, DR-300, DR-350

Shared list (DR-162, was LatestList): a ul of story items with 16px padding and a 1px rule between rows, no rule after the last. Option columns 1 | 2 (column-first). Option `eyebrowMode`: the C-08 Eyebrow on every row (StoryListItem, C-25), in that mode; unset, no Eyebrow (regions spec log RG-07). This sheet gives its first use, HeroSection.latest: the সর্বশেষ (Latest) list in the hero rail (P-1), 5 newest stories as StoryListItem rows. Also used in P-2, P-4, CategoryBlock and RegionSlider.panel.

**Variants.** None.

| Part | Spec |
| --- | --- |
| HeroSection.latest heading | Section divider (C-22: 2px rule with the bar on it, 48 x 8px from 1024, 40 x 8px under 1024, DR-262), then the label সর্বশেষ: type-section-title (serif 22px, 600), h2 |
| HeroSection.latest MoreLink | MoreLink (C-10) আরও দেখুন / See more below the list at the end edge, to /latest (/en/latest). The Latest page is built in M2 (DR-350, amends DR-102) |
| `StoryList.item` | One story row. No image. 1px border rule between rows, 16px padding top and bottom |
| `StoryListItem.title` | type-story-title-sm (serif 18 to 20px, 600), ink, h3 with one link. News link: hover ink-muted, no pressed color, no underline (COL-06, DR-199) |
| `StoryListItem.meta` | category, dot (CPT-10), time: type-metadata at weight 400, ink-muted; same size as every other metadata line (CPT-12) |

| Part | Phone or narrow | Tablet or medium | Desktop or wide |
| --- | --- | --- | --- |
| Items | 5 | 5 | 5 |
| Columns | Phone and 600 to 767: 1 column, rows stack | 768 to 1023: under the hero, full width, 2 columns, column-first (1 to 3, then 4 and 5), --grid-column-gap (24px, DR-300), rules within a column only (DR-125). Built with CSS columns and a column break before item 4, so each column keeps its own row heights. Divider.column-inset between the two columns, centered in the gap (DR-355) | Rail 304px from 1024: 1 column, rows stack |
| Title | type-story-title-sm (18 to 20px) | Same | Same |

**Content.**

- Always 5 stories, newest first (DR-102).
- Title has no line clamp: long titles wrap.
- Meta shows category and relative time only.
- One আরও দেখুন link below the list, to the Latest page (DR-350).

**Accessibility.**

- Heading is an h2; each title is an h3 with one link.
- The dot is aria-hidden.

**Checks.**

- No border-radius. Rules are 1px border color.
- Rail width 304px fixed (LAY).
- One column, except 768 to 1023: 2 columns, column-first (DR-125).
- One MoreLink at the end edge (DR-350).

#### C-24 StoryCard

**Status:** Approved · **Decisions:** DR-93, DR-108, DR-118, DR-119, DR-121, DR-126, DR-152, DR-153, DR-267, DR-283, DR-300, DR-308, DR-325; layout dated: DR-406; variants: DR-451, DR-453 (IMP-125 spec log IM-05 to IM-07)

Shared card from the merge (DR-93): one story with an image and text. Draws every image story that is not a LeadStory or an OverlapCard. Takes over the working name StoryRow (DR-121). Merge approved (DR-153): no approved look changes.

**Variants.** One prop, `variant` (the section sets it; a variant changes only the grid and the title, never the markup order, DR-283). The variant sets the title size, not the card width (DR-459, amends DR-451):

| Variant | Grid (utility) | Title |
| --- | --- | --- |
| `top` (default) | Image above the text (`story-top`) | Card title `font-editorial text-2xl font-semibold` |
| `thumbnail` | Text at the start, image at the end, 2fr 1fr (`story-thumbnail`, DR-108) | List title `font-editorial text-lg font-semibold` |
| `side` | Under 1024: as `top`. From 1024: text at the start, image at the end; the image column is 3 / 5 of the whole card width, no minimum and no maximum; the text takes the rest minus the gap, 2 / 5 (`lg:story-side`, `--story-side-media-share`, DR-464 as amended, featured-card-text-room FC-01); the title wraps `pretty`, also with `large` (AN-07, DR-468) | Card title; with `large`, the cover title `font-editorial text-4xl font-semibold` (no `text-balance`, DR-468) |
| `dated` | The date column, the text, the image (`story-dated`, DR-406) | Card title |

Option `large`, on `side` only: the cover story of a page (N-06; the analysis hub cover). Every row uses --grid-column-gap between text and image (DR-300). Every StoryCard image is 3:2 (DR-453); there is no ratio prop. eyebrow and summary optional.

| Part | Spec |
| --- | --- |
| `StoryCard.media` | Image 3:2 (`aspect-3/2`), square corners, grid area media. Link with tabindex -1 and aria-hidden |
| `StoryCard.body` | Grid area body. Markup order follows LAY-14: `top` has media then body; a row has media then body in the DOM and the grid places the image at the end (DR-267). Eyebrow (optional), title h3, summary (optional, 500), meta. Title: News link: hover ink-muted, no pressed color, no underline (COL-06, DR-199) |
| Spacing | `top`: media, 16px, body. Eyebrow to title 8px; title to summary 8px; summary to meta 16px; title to meta 8px when no summary |
| `StoryCard.date` | dated only: the meta line in its own grid area, the time only (no reading time). Under 600px: media, space-story-media-text, body, --space-story-summary-meta, date. From 600px: three columns, date (8rem) \| body \| media, body : media = 2 : 1, --grid-column-gap between them, all three top-aligned. Stacks as under 600px when the card is narrower than 17.5rem (DR-308) |

| Part | Phone or narrow | Tablet or medium | Desktop or wide |
| --- | --- | --- | --- |
| top | CategoryBlock featureStory (summary, DR-152); the category page analysis block (`CategoryFormatsSection`, CategoryBlock first story); RegionSlider.panel first story (P-6; card title, DR-459); article related stories | Same | Same |
| thumbnail | P-4 AnalysisSection compact rows (eyebrow, no summary); category page cards (`CategoryCardList`, summary; list title, DR-459) | Same | Same |
| side | P-2 featureStory and the analysis hub cover (`large`): stacked | Stacked under 1024 | From 1024: text 2 / 5 at the start, the image 3 / 5 at the end (FC-01) |
| dated | Category page More stories, stacked (summary, no eyebrow; an analysis story shows the C-08 `format` Eyebrow above the title, `formatLabel`, DR-415). With the Eyebrow on (Latest: `category`; topic page: `format`), the row shows that one Eyebrow and no second format label (Topic spec log TP-04) | Same, three columns from 600 | Same |

**Content.**

- Editors add an image. If it is missing or does not load, StoryImage shows the no-image placeholder (DR-338).
- Long titles wrap; no clamp.

**Accessibility.**

- Each story is an article with an h3 title link; one tab stop per story.
- Markup order = reading order (LAY-14, DR-267): the image comes before the text in the markup in every variant; in a row the grid areas place the image at the end (no order property).

**Checks.**

- No radius, no card border.
- Every row variant (`thumbnail`, `side`, `dated`) stacks (image on top, text below) when its container is narrower than 17.5rem (@container, rem-based): at 200% text the rows below 1280 stack; at normal text no row stacks. Check the value in the build (A11Y-18, DR-308).
- Image loads lazily, except the hero cards (DR-325).
- `imageFadeIn` (off by default): the image stays transparent over the `surface-alt` slot fill until it has loaded, then fades in (`story-image-fade`). Only the rows a load more press adds use it (spacing-layout 7B.2, Latest spec log LT-03).
- The list around the card draws rules and padding, not the card.
- Each place matches its approved board.

#### C-25 StoryListItem

**Status:** Approved · **Decisions:** DR-93, DR-101, DR-102, DR-126, DR-153, DR-433

Shared card from the merge (DR-93): one story as a text row, title + meta, no image.

`eyebrowMode` (optional): the C-08 Eyebrow in that mode above the title, `--space-story-eyebrow-title` to the title; none when unset. The homepage region columns set `format` (DR-433, amended 30 Oct 2026); every other list leaves it unset.

**Variants.** None. The meta content changes by place (category and time in Latest; time and read time elsewhere).

| Part | Spec |
| --- | --- |
| `StoryListItem.title` | type-story-title-sm (18 to 20px, 600), ink, h3 with one link. News link: hover ink-muted, no pressed color, no underline (COL-06, DR-199) |
| `StoryListItem.meta` | type-metadata, 400, --color-meta, 8px below the title (CPT-10, CPT-12) |
| List | The parent list (ul / ol) gives 16px padding top and bottom and the 1px rule between rows (C-22 item); no rule after the last row |

| Part | Phone or narrow | Tablet or medium | Desktop or wide |
| --- | --- | --- | --- |
| Used in | HeroSection.latest, P-2 rail | C-23 CategoryBlock | RegionSlider.panel |

**Content.**

- Long titles wrap; no clamp.

**Accessibility.**

- Title is an h3 with one link. The dot is aria-hidden.

**Checks.**

- No radius, no border. Same look in every list.

### Sections

#### P-2 FeaturedCategorySection

**Status:** Approved · **Decisions:** DR-93, DR-101, DR-103, DR-108, DR-110, DR-122, DR-123, DR-300, DR-451 (amends DR-118, DR-119, DR-121)

The featured section (P-2: the region দক্ষিণ এশিয়া, the category ভূরাজনীতি; DR-412): a FeatureStory in the wrapper and a rail with 3 text rows, no image story (DR-451; IMP-125 spec log IM-10). Was the C-04 sheet CategoryLead (DR-162).

**Variants.** None. Each card is one CSS grid with named areas (body, media). The page breakpoint switches the columns and areas; the markup does not change.

| Part | Spec |
| --- | --- |
| Heading | Section divider (C-22) + category name, h2, plain text, not a link (DR-122) |
| featureStory (StoryCard `side`) | Grid, areas body + media, top aligned, gap --grid-column-gap (16px under 768, 24px from 768, 32px from 1280, DR-300). From 1024: text at the start, image at the end; the image column is 3 / 5 of the whole card width, no minimum and no maximum; the text takes the rest minus the gap: minmax(0, 1fr) calc(100% * 3 / 5) (DR-451, DR-464 as amended, IMP-125 spec log IM-09, featured-card-text-room FC-01; replaces the DR-118, DR-119 clamp). Under 1024: one column, image on top, 16px, text below (no overlap). Image 3:2. Card title (`text-2xl`, 20 to 24px), wraps `pretty`, summary (500), meta. No eyebrow. Not an OverlapCard |
| rail StoryList (3 × StoryListItem) | The first 3 rail stories, no image: list title (`text-lg`) + meta, 16px padding, rule between rows (StoryList, IMP-125 spec log IM-10; replaces the DR-121 rail image story) |
| Rules | Under 1024 (the rail under the card): Divider.item between the feature story and the rail, 16px to the ink on each side (`divider-item-rail` on the WithRail grid, FC-02). From 1024 (the rail beside the card): Divider.column-inset, dotted, centered in the gap, 16px from the top and the bottom (`divider-column-rail divider-column-dotted`, FC-03) |
| MoreLink | আরও দেখুন links to the category page: one per section, below the feature story and the rail, at the section end edge (DR-110, DR-123) |

| Part | Phone or narrow | Tablet or medium | Desktop or wide |
| --- | --- | --- | --- |
| featureStory | One column, image then text | 768 to 1023: one column, image then text (FC-01) | 1024 and up: text 2 / 5, then the image 3 / 5 of the card width (DR-464 as amended) |
| featureStory title | Card title, 20 to 24px | Same | Same |
| Rail | Below the feature story, stacked | Below the feature story, full width, stacked | 304px rail beside the wrapper from 1024 |

**Content.**

- Feature story: editors add an image. If it is missing or does not load, StoryImage shows the no-image placeholder (DR-338).
- Long titles wrap; no clamp.
- No rail stories: the wrapper spans the shell (layout P-2).

**Accessibility.**

- Section h2 is plain text; the MoreLink is the category link. Each story is an article with an h3 link.
- The image comes before the text in the markup at every width (C-24, DR-267, DR-348); grid areas move the image. The image link has tabindex -1 and aria-hidden.

**Checks.**

- No radius, no card borders.
- Rail 304px fixed from 1024.
- Grid tracks use minmax(0, Nfr) so long words do not widen a column.
- No order property and no duplicate markup per width.

#### P-4 AnalysisSection

**Status:** Approved · **Decisions:** DR-52, DR-76, DR-93, DR-101, DR-108, DR-110, DR-111, DR-205, DR-224, DR-264, DR-268, DR-300, DR-351

The analysis column (left) of বিশ্লেষণ ও মতামত (P-4): one FeatureStory, then 2 compact stories.

**Variants.** Uses OverlapCard (C-02) for the first story, then compact rows (text + thumbnail at the end).

| Part | Spec |
| --- | --- |
| Section background | Panel band (layout §5.3, DR-264): surface-elevated across the full viewport width; the content stays in the shell (page gutter, 1280px max). Block inset from panel-inset only: 40px under 600px, 48px from 600px; no inline inset. space-module outside as margin (DR-205) |
| Column rule | From 768 (columns side by side): Divider.column-inset between analysis and opinion, 1px solid, border color, 16px from the top and the bottom, centered in the gap. The gap is --space-analysis-gap: 32px at 768 to 1023, 48px at 1024 to 1279, 64px from 1280, a stated exception to --grid-column-gap (layout §3.1, DR-356) |
| featureStory (OverlapCard) | OverlapCard (C-02): image 16:9, text block covers the image bottom by --space-overlap (10% of card width), notch --space-card-notch (10%) at the end side; text block background = section background (surface-elevated). Eyebrow, title, summary (500), meta |
| StoryList (2 × StoryCard row) | Grid: text at the start, 16:9 image at the end, text : image = 2 : 1 (grid 2fr 1fr) at every width, gap --grid-column-gap (16px under 768, 24px from 768, 32px from 1280, DR-300). At 200% browser text size the rows stack: image on top, text below, no sideways scroll (DR-81). Eyebrow, title type-story-title-sm (18 to 20px, 600), meta. No summary. Divider.item (C-22) between the rows, the same as every list (DR-268) |
| Eyebrow | The story category (not the word বিশ্লেষণ on every item) |
| MoreLink | আরও দেখুন below the column, aligned to the column end (right) edge, with a right caret (DR-110, C-10) |

| Part | Phone or narrow | Tablet or medium | Desktop or wide |
| --- | --- | --- | --- |
| featureStory body | Overlap and notch, 40px minimum (DR-109) | Overlap and notch, 40px minimum (348px column at 768) | Overlap and notch 10% of card width (48px at 476, 62px at 624) |
| featureStory title | 22px | 22px | 24px |
| Compact image | 1/3 of the row after the gap: 104px at 328 | 108px at 348 | 150px at 476, 197px at 624 (DR-300) |

**Content.**

- Analysis stories: editors add an image. If it is missing or does not load, StoryImage shows the no-image placeholder (DR-338).
- Long titles wrap; no clamp.

**Accessibility.**

- Each story is an article with an h3 title link; the image link has the title as its name.

**Checks.**

- No radius. No card border.
- Divider.item (1px dotted, space-list-item each side) between the analysis rows (DR-262, DR-268).
- At 200% browser text size the compact rows stack and nothing scrolls sideways (DR-81).

### Section components

#### C-06 OpinionList

**Status:** Approved · **Decisions:** DR-52, DR-76, DR-101, DR-110, DR-112, DR-113, DR-299, DR-300, DR-301, DR-351

The opinion column (right) of বিশ্লেষণ ও মতামত (P-4): a মতামত chip, then 5 opinion pieces as quote rows. The quote rows are the part `OpinionRows`; the category page Opinion block (C-23, DR-415) uses them under its own heading, without the chip.

**Variants.** None.

| Part | Spec |
| --- | --- |
| Chip | মতামত: brand fill (light), interactive fill (dark), on-interactive text, type-eyebrow, padding 2px 8px, square corners. Not a link. Replaces the spec accent-subtle chip (DR-112, issue CLR-09) |
| `OpinionList.item` | Grid: quote mark column, gap --grid-column-gap (16px under 768, 24px from 768, 32px from 1280, DR-300), text. No image. Divider.item between items (space-list-item each side, DR-299); the rule spans the text column only, not the quote mark column (DR-351). Chip to the first item: space-section-title-after (20 / 24 / 24, DR-351) |
| Quote mark | Drawn SVG in code (QuoteMark), no icon package (DR-301): viewBox 0 0 44 36, fill currentColor (--color-bar: brand light, interactive dark), paths M0 36V20C0 9 6 2 17 0v6C11 8 9 12 9 17h8v19z and M24 36V20C24 9 30 2 41 0v6c-6 2-8 6-8 11h8v19z. aria-hidden, top aligned with the title. Width 44 / 36 / 28px, height follows |
| Title | type-story-title-sm (serif 18 to 20px, 600), ink, h3 with one link. News link: hover ink-muted, no pressed color, no underline (COL-06, DR-199) |
| Author | Own line: type-metadata at weight 600, ink-secondary, plain text, not a link (DR-112) |
| Time | Own line: type-metadata, weight 400, ink-muted |
| MoreLink | আরও দেখুন at the column end edge (DR-110) |

| Part | Phone or narrow | Tablet or medium | Desktop or wide |
| --- | --- | --- | --- |
| Quote mark | 28 x 23px (phone) | 36 x 29px (tablet 600 to 1023) | 44 x 36px (desktop 1024 and up) |
| Items | 5 | 5 | 5 |

**Content.**

- Always 5 opinion pieces, newest first.
- Long titles wrap; no clamp.

**Accessibility.**

- Chip is a label (p or the column h3), not a link.
- Quote mark is aria-hidden.
- Each item is an article: h3 title link; the author is plain text.

**Checks.**

- No radius on the chip.
- Divider.item between items, no rule after the last (DR-299).
- The item rule starts at the text column (DR-351).

#### C-23 CategoryBlock

**Status:** Approved · **Decisions:** DR-53, DR-93, DR-101, DR-103, DR-110, DR-122, DR-123, DR-126, DR-127, DR-128, DR-134, DR-138, DR-139, DR-152, DR-239, DR-240, DR-245, DR-351; category page use: DR-415 (category formats spec log CF-03)

One category inside the grouped categories section (P-3): heading, a feature story with image, 2 text rows and আরও দেখুন. Rows of two blocks, an ad-inset between rows, a rail with DailyPoll (C-26). NewsletterSignup (C-14) joins the rail after prototype run 2 (DR-239).

**Variants.** None. The section grid switches columns at the page breakpoints: 2 blocks per row from 600, 1 on phones.

**Option `eyebrowMode`** (regions spec log RG-07). Unset, no Eyebrow: the heading names the category (DR-114), as on the homepage and the category page. Set, the C-08 Eyebrow in that mode shows on the feature story and on every row (StoryList `eyebrowMode`, C-03).

**On the region hub** (`RegionsGroupedSection`, layout 7G). The page gives each block the region name, the name `region-<id>` and the region page `/regions/<id>`. Blocks come in groups of up to 4 with a rail ad per group and an `ad-band` before each group; no `ad-inset`, no poll. Each block shows 4 stories: the feature story and a StoryList of 3, with the C-08 `format` Eyebrow on every story (news the category, analysis বিশ্লেষণ / Analysis; regions spec log RG-06).

**On the category page** (`CategoryFormatsSection`, DR-415). The page gives each block its heading, its name (the `category-<name>` id) and its MoreLink target; on the homepage these are the category name, the category id and the category page, so P-3 does not change (DR-370). Two blocks in one row: বিশ্লেষণ / Analysis at the start, মতামত / Opinion at the end, up to 5 stories each. The Analysis block has the featureStory and the rows; the Opinion block replaces them with the `OpinionRows` of C-06 (no image). No ad-inset and no rail content: the blocks are in the wrapper, the rail column is empty. An empty block is not shown and the other keeps its size (layout 7.3).

| Part | Spec |
| --- | --- |
| Heading | Section divider (C-22) + category name, h2, plain text, not a link (DR-122) |
| featureStory (StoryCard) | Image 3:2 on top, 16px, title type-story-title (22 to 26px with the page, DR-152), 8px, summary (17px, 500), 16px, meta. Rule below |
| Rows | Two text rows: title type-story-title-sm + meta, 16px padding, rule between (StoryList, as in P-2 and the hero). 3 stories per category (DR-126) |
| MoreLink | আরও দেখুন links to the category page, at the block end edge, pinned to the block bottom so both blocks in a row line up (DR-110, DR-123). In `CategoryFormatsSection` it links to the format hub, `/analysis` or `/opinion` |
| ad-inset | Between the two rows of blocks, wrapper width, surface-alt, label বিজ্ঞাপন on a 24px line. 728 x 90 from 1280, 300 x 250 below, phones too. Never after the last row. Space-module above and below belongs to the section |
| Rail | Daily poll in prototype run 2 (DR-239), then from 1024 (the rail is a column) the ad-rail slot space-module below it: 300×600 or 300×250, reserve 600 (DR-240 to DR-244; Analysis spec log AN-11; tajmin, 4 Nov 2026). No section divider: plain h2 (DR-128), type-section-title 22px (DR-215). At the top of the 304px rail beside the wrapper from 1024; a full row below the blocks under 1024. After run 2 the newsletter sits above the poll, 64px apart beside the wrapper, 48px when the rail stacks (DR-150) |
| Column rule | From 1024 (rail beside the wrapper): Divider.column-inset between the wrapper and the rail only, 1px solid, 16px from the top and the bottom, centered in the existing --grid-column-gap. No rule between category blocks (DR-351) |

| Part | Phone or narrow | Tablet or medium | Desktop or wide |
| --- | --- | --- | --- |
| Blocks | Phone: 1 column, A, B, ad, C, D, then the poll | 600 to 1023: 2 per row (264px at 600, 348px at 768), rail below: the poll as a full row (DR-134, DR-239) | 1024 and up: 2 per row (312px at 1024, 440px at 1280), rail 304 beside |
| ad-inset | 300 x 250 | 300 x 250 | 300 x 250 at 1024 to 1279, 728 x 90 from 1280 |

**Content.**

- 4 categories in wireframe V2 (অর্থনীতি ও বাণিজ্য, নিরাপত্তা ও সংঘাত, প্রযুক্তি, ইতিহাস ও প্রেক্ষাপট). Odd count: the last block keeps its size (layout §7.3).
- Lead story: editors add an image. If it is missing or does not load, StoryImage shows the no-image placeholder (DR-338).
- Long titles wrap; no clamp.

**Accessibility.**

- h2 per category; each story is an article with an h3 link. Poll: radiogroup, vote button, results in role=status.

**Checks.**

- No radius on cards, fields or buttons. No card borders.
- The poll never uses the ad label or ad colors.
- Poll: square marker, no round radio dots (DR-138).
- Spacing between blocks: see L-62 (check in run 2).

#### C-07 RankedList

**Status:** Approved · **Decisions:** DR-44, DR-148, DR-290, DR-300, DR-403, DR-404 (category spec log CL-18, CL-21, CL-22); one layout on the homepage and the category page (IMP-99, most read spec log HM-01 to HM-03; amends DR-51, DR-145, DR-299, DR-144, DR-146, DR-147)

Most read (P-5): the 5 most read stories as a numbered list. RankedList.item = rank chip + title (DR-162, was RankItem). One layout on the homepage and the category page (the former `columns` variant; the `grid` layout is removed).

| Part | Spec |
| --- | --- |
| Heading | Section divider (C-22) + সর্বাধিক পঠিত / Most read, h2, not a link, SectionHeading across the shell. No section link (no page behind it) |
| List | ol, 5 items, column-first in CSS columns: items 1 to 3 in the first list column, 4 and 5 in the second, which starts with a column break and no space above, so the column tops line up. Column gap --grid-column-gap (16px under 768, 24px from 768, 32px from 1280, DR-300). No Divider.item: the items are --rank-list-gap apart (amends DR-299) |
| Rank | A square chip, --rank-chip-size, in --color-bar with on-interactive digits, as the label Chip (C-11). Serif digits in both languages (Source Serif 4, Noto Serif Bengali), --rank-chip-digit-size at --rank-chip-digit-weight. The inner span takes off --rank-chip-ink-start and --rank-chip-ink-end, so the chip centers the ink of the digits. 16px to the title. The chip and the whole title center on each other. The rank comes from the data (backend query): React writes it in a span with aria-hidden="true", digits in the page language (১ on Bangla pages, 1 on English pages). No CSS counter (DR-290). CSS: `@utility rank-list` (Section 6). Replaces `type-rank` (amends DR-144, DR-146, DR-147) |
| Title | h3 link, type-story-title-sm 600, ink. No image, no meta. News link: hover ink-muted, no pressed color, no underline (COL-06, DR-199) |

| Part | Phone or narrow | Tablet or medium | Desktop or wide |
| --- | --- | --- | --- |
| Columns | Phone: 1 | 600 to 1023: 2 list columns across the shell | From 1024: a 3-column grid (--grid-column-gap); the start column stays empty, the list spans the middle and end columns |

**Content.**

- Always 5 stories.
- Long titles wrap; no clamp.
- An ad band follows the section.

**Accessibility.**

- The list order gives the rank; the chip is hidden from screen readers.

**Checks.**

- The tops of the two list columns line up.
- The chip digits are centered in the chip.
- No rule between items, no radius, no card borders.
- At 200% browser text size the list stacks and nothing scrolls sideways (DR-81).

### Section parts

#### C-15 RegionSlider

**Status:** Approved · **Decisions:** DR-19, DR-140, DR-141, DR-142, DR-143, DR-151, DR-227, DR-236, DR-284, DR-291, DR-318, DR-433 (amended 30 Oct 2026)

The regions section (P-6): one column per region in a row that slides, previous / next buttons at the heading end; chips (tabs) on phones.

**Variants.** Slider (600 and up) and chips with one panel (phones).

| Part | Spec |
| --- | --- |
| Heading | Section divider (C-22) + অঞ্চলসমূহ, h2, not a link (DR-159) |
| Buttons | Previous / next at the end of the heading line, 44px squares, interactive fill, on-interactive chevron. Shown whenever more regions exist than are in view (DR-140); CSS hides them when every region fits, no script count (DR-318). At an end: aria-disabled, surface-alt fill, ink-disabled chevron |
| `RegionSlider.panel` | Region name h3 type-story-title-sm, 3:2 image, 3 stories (C-08 Eyebrow in `format` mode, title type-story-title-sm + meta), rules between. The Eyebrow: the category on news, বিশ্লেষণ / Analysis on analysis (DR-433, amended by tajmin 30 Oct 2026). No আরও দেখুন per column |
| Section link | আরও দেখুন at the section end, end edge, every width; links to the regions page (DR-142, DR-160) |
| Chips | Phones only: shadcn Tabs (CPT-16): Tabs, TabsList and TabsTab only; the panels are the slider columns, not Tabs.Panel, which hides them from 600 (DR-348), tabs 44px, as wide as the label, 8px gap, outline (1px border-interactive, no fill); selected = interactive fill; no white chips (DR-140). One panel, h3 visually hidden |

| Part | Phone or narrow | Tablet or medium | Desktop or wide |
| --- | --- | --- | --- |
| In view | Phone: chips, 1 region | 600 to 1023: 2 (DR-141) | 3 at 1024 to 1279 (DR-141), 4 from 1280 (DR-140) |

**Content.**

- Working list of 8 regions (DR-411; see Section 8). Labels approved by tajmin, 28 Oct 2026; the backend owns the list and the order. A region with no stories does not show.
- Long titles wrap; no clamp.

**Accessibility.**

- Buttons are real buttons with aria-label (আগের অঞ্চল / পরের অঞ্চল); focus stays on a disabled-at-end button.
- Phones: tablist, tab, tabpanel.

**Checks.**

- Own slider code, not the shadcn Carousel (CPT-16): its disabled ends and motion differ from DR-140 and DR-151.
- The row is a scroll-snap container (@utility region-row, layout §12.3). One press moves one region: the buttons animate the scroll position one column over --duration-slide (450ms) with ease-slide (cubic-bezier(0.22, 1, 0.36, 1), DR-227, DR-284); no transform. Swipe and keyboard focus scroll the row natively. Button colors fade 200ms (theme default). Phones: a chip press fades the current tab panel out and the new panel in, each --duration-slide (450ms), ease-slide, opacity only (DR-284, DR-346: one motion duration). No motion with prefers-reduced-motion (DR-151). No loop, no autoplay; scrollbar hidden.
- No radius on buttons or chips.
- The slider is the exception to LAY-07 (4 columns from 1280, layout P-6).

#### C-16 AdSlot

**Status:** Approved · **Decisions:** DR-127, DR-163, DR-197, DR-206, DR-207, DR-233, DR-240, DR-241, DR-242, DR-245, ad proposal (approved 5 Oct), DR-315

One ad row: surface-alt band, 24px label line, creative centered. No padding, margin or gutter (ad proposal). A rail variant for any rail: it shows whenever the rail is a column beside the wrapper, from 1024 (`WithRail`, LAY-05), on every page (Analysis spec log AN-11; tajmin, 4 Nov 2026); was the homepage P-3 rail from 1280 only (DR-245). 300×600 or 300×250, reserve 600, space-module below the poll on the homepage (DR-241, DR-242).

**Variants.** variant="top" | "band" | "inset" | "rail" | "inline" (DR-162 names, DR-197, DR-387). Layout §9 slots: ad-top, ad-band, ad-inset, ad-rail, ad-inline. The rail variant has no tier prop: it follows the rail column (from 1024).

| Part | Spec |
| --- | --- |
| `AdSlot.label` | বিজ্ঞাপন (EN Advertisement, IA-06): type-eyebrow 600, ink-muted, centered, line 24px |
| `AdSlot.creative` | Reserved box, centered. top: 320 x 100 under 768, 728 x 90 768 to 1023, 970 x 250 from 1024. band: 336 x 280 under 768 when the viewport is 336px or wider, else 300 x 250 (DR-206), 728 x 90 768 to 1023 (reserve 90, DR-315), 970 x 250 from 1024. inset: 300 x 250 below 1280, 728 x 90 from 1280. rail: 300 x 600 or 300 x 250 from 1024, whenever the rail is a column (Analysis spec log AN-11), the 300 x 250 at the top of the 600 reserve; row = rail width 304, surface-alt, label on top; creative box 300 x 600 centered, no padding: w-(--ad-rail-w) h-(--ad-rail-h) (DR-241, DR-245, DR-296). Sizes from the px tokens --ad-*-w and --ad-*-h (layout §12.2, LAY-19): w-(--ad-inset-w) h-(--ad-inset-h) |
| AdSlot band width | top and band: full viewport width. inset: wrapper width; full screen width when the viewport is under 332px (DR-207) |
| AdSlot inline | Article body only, between two paragraphs (layout `LAY-22`). Creative box 300 x 250 at every width, `max-width: 100%`, centered in the reading column: w-(--ad-inline-w) h-(--ad-inline-h). Reserve 274 (label + creative). `data-ad-slot="ad-inline"`. Phase 1 mock: the ad-inset creative (DR-387) |

| Part | Phone or narrow | Tablet or medium | Desktop or wide |
| --- | --- | --- | --- |
| Reserve (label + creative) | top 124, band 304, inset 274 | top 114, band 274, inset 274 | top 274, band 274, inset 114 (from 1280), rail 624 (from 1280) |

**Content.**

- Never sticky. top: Phase 1 leaves the band out when no campaign is booked (DR-250); a booked top never collapses; the Phase 2 house ad is ADS-09. band and inset collapse only when unfilled before they near the viewport.

**Accessibility.**

- Not a landmark: a div, no section element and no aria-label. The visible label বিজ্ঞাপন names the slot and is not aria-hidden (DR-266).

**Checks.**

- No padding or gutter.
- Height reserved before load (no layout shift).

#### C-14 NewsletterSignup

**Status:** Deferred · **Decisions:** DR-128, DR-129, DR-130, DR-131, DR-132, DR-133, DR-134, DR-135, DR-137, DR-224, DR-229, DR-230, DR-231, DR-238, DR-239

Paused for prototype run 2: not built or shown; it comes in a phase after run 2 (DR-239). The approved look below stays the spec for that phase. Newsletter invitation in the P-3 rail (304px) or as a full row under 1024. Own solid surface; never the news look or the ad look.

**Variants.** layout rail | row (600 to 1023: heading on top, line left, form right, DR-135).

| Part | Spec |
| --- | --- |
| `NewsletterSignup.panel` | accent-soft in both themes (light #EDCEC4, dark #3A201A, DR-229). panel-inset (LAY-20): 40 / 32px in a container under 600px (rail, phones), 48 / 40px from 600px (row) (DR-224) |
| `NewsletterSignup.heading` | নিউজলেটার, h2, type-section-title 22px (DR-215), ink. No section divider (DR-128) |
| `NewsletterSignup.line` | গুরুত্বপূর্ণ খবর সবার আগে, প্রতিদিন, বিনা মূল্যে আপনার ইনবক্সে। 16px 500 (DR-130), ink-secondary. 12px below the heading |
| `NewsletterSignup.form` | 48px (h-12) email field with the arrow IconButton filled attached (interactive fill, on-interactive arrow, DR-208 F4); hidden label. Field background, 1px border-interactive, ink text, ink-muted placeholder (DR-229, DR-231). 32px below the line |
| `NewsletterSignup.privacy` | গোপনীয়তা নীতি link at the end edge (CPT-15). UI link: hover interactive-hover, pressed interactive-pressed, no underline (COL-06, DR-199) |

| Part | Phone or narrow | Tablet or medium | Desktop or wide |
| --- | --- | --- | --- |
| Layout | Phone: stacked rail look | 600 to 1023: full row (DR-134, DR-135) | 304 rail from 1024 |

**Content.**

- Error (DR-230): on aria-invalid the field gets a 2px error border, no ring tint; one short message below, linked by aria-describedby, type-ui-sm, ink, with a 20px error icon (COL-09). Done: one line replaces the form (role status).

**Accessibility.**

- Label kept for screen readers. Button aria-label সাবস্ক্রাইব করুন.

**Checks.**

- No radius, no border, no shadow.
- Not surface-alt (ad look).
- Light border-interactive on accent-soft is 3.14:1 (color §3, DR-238).

#### C-26 DailyPoll

**Status:** Approved · **Decisions:** DR-134, DR-138, DR-139, DR-149, DR-236, DR-239, DR-273, DR-277, DR-287, DR-295, DR-298

Daily poll in the P-3 rail: at the top of the rail from 1024 (the only rail module in prototype run 2, DR-239; NewsletterSignup sits above it after run 2); full row under 1024.

**Variants.** state choose | results. layout rail | row.

| Part | Spec |
| --- | --- |
| `DailyPoll.section` | No panel: no background, padding, border, radius or shadow. The poll sits on background like every section. No section divider, no brand bar, no rule (DR-128, DR-273) |
| `DailyPoll.heading` | আজকের জরিপ (Daily poll), h2, type-section-title 22px, ink (DR-215). 16px to the question |
| `DailyPoll.question` | fieldset (border 0, padding 0, margin 0, min-width 0) with the question as legend: type-story-title-sm 20px, ink. 24px to the first option or the first result row (DR-149) |
| `DailyPoll.options` | Choose state. shadcn RadioGroup (CPT-16). 2 to 4 label rows; the whole row is the tap target: flex, align center, gap 12px, min-height 48px, 4px apart. Label type-ui, ink; long labels wrap. No option selected at first. 24px to the button |
| `DailyPoll.marker` | 20px square, no radius, 2px border, aria-hidden. Not selected: border-interactive, no fill. Selected: interactive border with a 12px interactive square inside, inset 2px (padding 2px). Not a full fill (DR-273) |
| `DailyPoll.vote` | Button primary, full width, 48px, no radius: ভোট দিন (Vote) (DR-208). Hover interactive-hover, pressed interactive-pressed. Enabled with no option selected; a press with no choice does nothing and focus stays where it is (DR-348) |
| `DailyPoll.results` | Results state, in role status; replaces the choose state in place, no page reload. No radio and no marker. Per option: label line (type-ui, ink; the own vote adds " · আপনার ভোট" / " · Your vote" in the same style), 8px, then the bar. 16px between rows |
| `DailyPoll.bar` | 32px high, full width, no radius, aria-hidden. Track: border token. Fill from the start edge, width = the rounded percent: own vote interactive, others fill-neutral (#7E7E7E) in both themes (color token, DR-295; 2.72:1 / 2.68:1 on the track, accepted because the percent carries the value) (DR-273) |
| `DailyPoll.percent` | Inside the track at the end edge, 8px in, vertically centered: type-ui-sm, tabular-nums, digits in the page language (৪৬%). Color ink; it switches to the background color when the fill reaches the start of the number (fill end >= track width - 8px - number width; near 85% in the 304 rail, so measure, do not hard-code 85). Switch the whole number, not part of it. Hard to read over the grey fill is accepted (DR-273) |
| `DailyPoll.total` | Vote count, for example ১,২৪৮ জন ভোট দিয়েছেন / 1,248 votes: type-ui-sm, ink-muted, tabular-nums. 16px below the last bar |

| Part | Phone or narrow | Tablet or medium | Desktop or wide |
| --- | --- | --- | --- |
| Layout | Container under 600px: one column (phones, the 304 rail) | Container 600px or wider (@utility poll-layout): two equal columns with --grid-column-gap; heading and question in the start column, options or results and the button in the end column (DR-298) | 304 rail from 1024: one column |

**Content.**

- 2 to 4 options; long options wrap.

**Accessibility.**

- The shadcn RadioGroup sits in a fieldset; the question is its legend and names the group (no aria-labelledby, DR-273, DR-298).
- Keys: Tab enters the group, arrow keys move the choice, Space selects, Tab reaches the vote button.
- Focus: the base 2px ring outline with 2px offset (COL-13, DR-225); no focus classes, no ring utilities.
- After a vote the vote button is gone: focus moves to the poll heading h2 (tabindex -1, DR-346). Results in role status, so the change is announced. Markers and bars are aria-hidden; the text gives the label, the own-vote tag and the percent.

**Checks.**

- No panel, no radius, no helper lines (DR-138, DR-273).
- The choose and results states share one grid cell, so the height does not jump (DR-287, DR-348). Before the vote a hidden copy of the results (inert, aria-hidden, invisible) holds the cell height.
- One vote per browser, kept in local storage (key fl-poll:<id>, DR-277). A vote cannot be changed. A return visit with a stored vote for the poll shows the results.
- Percents by largest remainder, so the sum is 100 (CMP-29, DR-277). Mock data until M3.

### Small parts

#### C-22 Divider

**Status:** Approved · **Decisions:** DR-87, DR-102, DR-103, DR-262, DR-299, DR-350, DR-351; Divider.rule: DR-405

A thin rule that separates list rows, sections, modules and (option) columns. Dividers and space show grouping; no card borders or surfaces for that (DR-87).

**Variants.** section, item, rule (option `tone`: border or soft), column-inset (option dotted), column-full (DR-262; rule: tajmin, 27 Oct 2026; tone and dotted: featured-card-text-room FC-03, FC-08). DR-351 sets where column-inset is used (Divider.column); column-full is not used on the homepage: its one place is the analysis hub mosaic (Analysis spec log AN-10). The canvas drawings are stale until the CMP-34 redraw.

| Part | Spec |
| --- | --- |
| `Divider.item` | 1px dotted rule, border color: 2px marks with a 4px gap in every browser (featured-card-text-room FC-04; was square 1 x 1px dots with a 2px gap, DR-351). Draw it with a repeating gradient, not border-style dotted (browsers differ): background-image: repeating-linear-gradient(to right, var(--divider-dots)); height 1px. `--divider-dots` (Section 6) is the one source of the pattern (featured-card-text-room FC-11). Full width of the list, except OpinionList: the text column only (DR-351). 16px space each side (space-list-item), measured to the text ink, not the line box (DR-350): the list takes the ink inset of its roles off its padding (typography §3.1, DR-355). Check: per list, the median space is 16px ±1; each rule is 16px ±3 (the ink depends on the letters, DR-355). Between rows only; no rule after the last row |
| `Divider.section` | 1px solid rule (--divider-rule), border color (featured-card-text-room FC-07; was 2px). A bar sits on the rule at the start and shares its bottom edge (the rule runs along the bar bottom). Bar color: brand (light), interactive (dark). Bar size: --bar-section. 12px from the rule to the heading (space-section-rule-title) |
| `Divider.rule` | 1px solid horizontal rule, border color (--divider-rule), the full width of its container. The shared part wherever one plain 1px rule is needed: not between list rows (Divider.item) and not under a section heading (Divider.section). The space on each side belongs to the caller and is the same on both sides. A component, `<Divider variant="rule" />`, aria-hidden. Option `tone`: `border` (default) or `soft` (`border-soft`, FC-08). Places (IMP-100, FC-08, FC-09): the category page above load more (`spacing-layout-system.md` 7B); the NavBar bottom line (`border`, the full band width, C-18); with `soft`: the Drawer row lines (C-19), the stuck TopBar line (C-17), and on the article the line above the byline, the rule above the Topics (C-34) and the reading dock's top edge |
| `Divider.column` | 1px solid vertical rule, border color, centered in the column gap. Two versions: column-inset (16px from the top and bottom) and column-full (full height). Placed (DR-351, DR-355): column-inset in P-4 between analysis and opinion (from 768), in P-3 between the wrapper and the rail (from 1024), and between the two HeroSection.latest columns (768 to 1023). Dotted column-inset (the Divider.item pattern running down, `divider-column-dotted`, Section 6; FC-03): in P-2 between the feature card and the rail (from 1024). Always centered in the gap; no pixel split. column-full is not used on the homepage; it is placed between the wrapper and the rail of the analysis hub mosaic (from 1024, `divider-column-rail divider-column-full`, Section 6; Analysis spec log AN-10) |

| Part | Phone or narrow | Tablet or medium | Desktop or wide |
| --- | --- | --- | --- |
| Item | Same | Same | Same |
| Section bar | 40 x 8px (under 600) | 40 x 8px (600 to 1023) | 48 x 8px (1024 and up) |
| Column | Not shown: columns stack | Where a section sheet places it, when columns sit side by side | Same |

**Content.**

- One color (border), and `border-soft` for Divider.rule `tone="soft"`. Section rule 1px solid; item rule 1px dotted (2px marks, 4px gap); rule 1px solid; column rule 1px solid, or dotted in P-2. No other dashed or double rules.
- Do not draw a 1px horizontal rule by hand (a border or a 1px div): use Divider.rule.
- General rule (DR-299): a group of items of the same kind stacked in a column gets Divider.item between the items (StoryList, OpinionList, the AnalysisSection rows, RegionSlider.panel). In a multi-column list the rule runs within a column only (DR-300). RankedList has no rule: its items are --rank-list-gap apart (C-07, IMP-99).

**Accessibility.**

- Decorative: aria-hidden or CSS border. Lists keep ul/li semantics; do not use hr between list items.

**Checks.**

- No other border color or width.
- No rule after the last list item.

#### C-13 SectionHeading

**Status:** Approved · **Decisions:** DR-103, DR-122, DR-159, DR-163, DR-262

The heading of every news and category section: the section divider (C-22) with the bar on the rule, then the section name as plain text (h2). Optional actions slot at the end edge (slider buttons, C-15). Rail modules (NewsletterSignup, DailyPoll) do not use it (DR-128).

**Variants.** actions: none | slot (end edge, 8px gap between controls, row min height 44px).

| Part | Spec |
| --- | --- |
| `SectionHeading.rule` | Divider.section (C-22): 1px border rule (FC-07), bar on it (--bar-section 40 x 8px under 1024, 48 x 8px from 1024, DR-262), bar brand (light) / interactive (dark). aria-hidden |
| `SectionHeading.title` | h2, plain text, never a link (CPT-13). Serif 600, 22px at every width (Noto Serif Bengali / Source Serif 4), ink, line 1.3. 12px below the rule (space-section-rule-title) |
| `SectionHeading.actions` | Optional. At the end edge, centered on the title line. IconButton filled (C-12) for the slider |

| Part | Phone or narrow | Tablet or medium | Desktop or wide |
| --- | --- | --- | --- |
| Bar | 40 x 8px (page under 1024, DR-262) | 40 x 8px | 48 x 8px (1024 and up) |
| Title | 22px | Same | Same |

**Content.**

- The label is content and can change (N-02). Long labels wrap; no clamp.

**Accessibility.**

- One h2 per section. The section element is labelled by the h2 (aria-labelledby).
- The rule and bar are decorative.

**Checks.**

- Heading is not a link.
- Bar and rule share the bottom edge.
- No other heading size inside the component.

#### C-43 PageTitle

**Status:** Approved · **Decisions:** DR-405 (category page spec log CL-14), DR-415 (category-formats spec log CF-06), DR-424, DR-425 (xc-fixes spec log XF-01)

The title of a page that is not the homepage or an article: the page `h1` in a band. The category page uses it with the category name (`spacing-layout-system.md` 7B). Code: `src/components/layout/PageTitle.tsx`.

**Variants.** None. Every page that has a PageTitle shows the band.

| Part | Spec |
| --- | --- |
| `PageTitle.band` | A `header`. The background is `--color-page-title-band` (`surface` in light and dark, `color-system.md` 2.9), class `bg-(--color-page-title-band)`; it spans the full width; the content sits in the `Shell`, so it lines up with the page. Block inset `--space-page-title-band` (24px narrow, 32px from 600px, 40px from 1024px), no inline inset (tajmin, 28 Oct 2026). It is the first row of `main`, right under the `ad-top` row, in place of space-page-start |
| `PageTitle.note` | Optional slot above the divider, in the band: the category page MissingTranslationNote |
| `PageTitle.divider` | Divider.section (C-22, the bar on the rule), space-section-rule-title to the title, as in SectionHeading |
| `PageTitle.title` | `h1`, `type-page-title`, ink. No link |
| `PageTitle.description` | Optional, below the title, in the band: a `p`, `type-deck`, `ink-secondary`, 12px (`mt-3`) after the title. No measure (`max-inline-none`, TYP-12 exception): it runs the shell width and wraps only when the shell is narrower; never clamped (TYP-09, LAY-17). The analysis hub (Analysis spec log AN-12) |

Space after the band: space-module, set by the page.

**Checks.**

- One `h1` on the page.
- The band is `--color-page-title-band` (`surface`), not the page background and not `surface-elevated` (the P-4 panel band, and the Footer in the dark theme).
- The band reaches both edges of the viewport; the title lines up with the page content.
- No radius, no border, no shadow.

#### C-10 MoreLink

**Status:** Approved · **Decisions:** DR-110, DR-123, DR-136, DR-160, DR-163, DR-350

The আরও দেখুন link: one per section, at the end of the section and its end edge, to the category page (CPT-14, CPT-15).

**Variants.** None. The label is a prop (default আরও দেখুন; English working label See more, IA-06).

| Part | Spec |
| --- | --- |
| `MoreLink.label` | type-ui-sm weight 600 (BN 15px, EN 14px), sentence case, interactive (DR-216) |
| `MoreLink.icon` | 16px chevron, 2px stroke, square caps, currentColor, 4px after the label, aria-hidden |
| States | hover: interactive-hover. pressed: interactive-pressed. No underline (COL-06, DR-199). focus: 2px ring, 2px offset (COL-13) |

| Part | Phone or narrow | Tablet or medium | Desktop or wide |
| --- | --- | --- | --- |
| Whole link | 44px tap height, end edge | Same | Same |

**Content.**

- One per section (CPT-14). Also under the hero Latest list, to the Latest page (DR-350). Not under RankedList.

**Accessibility.**

- Accessible name gives the target when the label is short: aria-label "আরও দেখুন: দক্ষিণ এশিয়া" (draft).

**Checks.**

- text-align: end.
- Tap height 44px.
- Chevron mirrors in RTL (none planned).

#### C-08 Eyebrow

**Status:** Approved · **Decisions:** DR-112, DR-153, DR-163, DR-416, DR-417, DR-418, DR-433 (amended 30 Oct 2026), DR-435

The label above a story title. A link to the category page, or to the format hub. Off when the section heading already names the category (DR-153, CMP-19).

**Variants.** No Breaking label in this slot (DR-279).

- `category` (default): the story's category, a link to `/category/<slug>`.
- `format`: on an analysis story বিশ্লেষণ / Analysis, a link to `/analysis`; on any other story its category. Mixed lists use it on every story: the homepage hero (lead and top stories, DR-417), the homepage region columns (the image card and the text rows; news shows its category, tajmin 30 Oct 2026, amends the news part of DR-433) and the topic page. More stories on the category page shows it on analysis rows only; news rows have no Eyebrow, the page title names the category (DR-153, category formats spec log CF-07; tajmin 30 Oct 2026). Inside an analysis section or the `/analysis` hub, use `category` (DR-417).
- `two-part` (article pages only, DR-416, amended by DR-418): on analysis and opinion articles, the format link, a separator, then the category link, for example বিশ্লেষণ · অর্থনীতি ও বাণিজ্য. The format links to `/analysis` or `/opinion`. News articles show `category` only. Cards and list items never use `two-part`.

News cards use `category`. Opinion rows (OpinionList.item) have no Eyebrow.

| Part | Spec |
| --- | --- |
| Eyebrow | type-eyebrow: BN 15px 600; EN 14px 700 uppercase, 0.06em. interactive. UI link: hover interactive-hover, pressed interactive-pressed, no underline (COL-06, DR-199); focus ring |
| `Eyebrow.separator` | `two-part` only. The CPT-10 separator: a drawn 4px square, no radius, 10px on each side, vertically centered, `aria-hidden="true"`, in the Eyebrow color (`interactive`). It sits outside the links: it keeps its color on hover and press (DR-435) |
| Wrap | `two-part`: each part wraps as a whole unit; the separator stays with the first part |

| Part | Phone or narrow | Tablet or medium | Desktop or wide |
| --- | --- | --- | --- |
| Eyebrow | Same size at every width | Same | Same |

**Content.**

- `category`: the story's own primary category, never the section name and never Fact Check (DR-18).
- `format`: the format label from `bn.ts` / `en.ts`, never a free text.

**Accessibility.**

- A link with its own name. Before the title in the DOM.

**Checks.**

- Not bold above 600 in Bangla.
- No background, no border.

#### C-09 MetaLine

**Status:** Approved · **Decisions:** DR-96, DR-98, DR-100, DR-101, DR-166

The metadata line under a title: time, read time, category or author, joined by the drawn dot.

**Variants.** items: 1 to 3, set by the parent.

| Part | Spec |
| --- | --- |
| `MetaLine.item` | type-metadata at weight 400, --color-meta. BN 15px, EN 14px (CPT-12). Plain text, no links |
| `MetaLine.separator` | 4px square, no radius, --color-meta, 10px each side, centered, aria-hidden (CPT-10, DR-166) |

| Part | Phone or narrow | Tablet or medium | Desktop or wide |
| --- | --- | --- | --- |
| Line | Same at every width; wraps between items | Same | Same |

**Content.**

- Times use the page language numerals.

**Accessibility.**

- time element with datetime for times.

**Checks.**

- No pipes, typed dots or round dots.
- One size per language on the page.

#### C-11 Chip

**Status:** Approved · **Decisions:** DR-112, DR-140, DR-163, DR-222, DR-279

A short square label or a filter button. Three variants.

**Variants.** variant="label" | "filter". No live variant (DR-279).

| Part | Spec |
| --- | --- |
| label | Opinion chip মতামত: brand fill (light) / interactive (dark), on-interactive text, type-eyebrow, padding 2px 8px (py-0.5 px-2). Not a link |
| filter | Region tabs on phones: button 44px, padding 0 16px, type-ui-sm 15px 500. Outline 1px border-interactive, ink text; selected = interactive fill, on-interactive; no hover color and no pressed color (DR-222); focus ring |

| Part | Phone or narrow | Tablet or medium | Desktop or wide |
| --- | --- | --- | --- |
| filter | Phones only (DR-140) | Not used | Not used |

**Content.**

- One or two words.

**Accessibility.**

- filter chips are tabs (role tab, aria-selected) in a tablist.
- label is text, not a control.

**Checks.**

- border-radius 0.
- No white chips (DR-140).

#### C-12 Button

**Status:** Approved · **Decisions:** DR-138, DR-140, DR-163, DR-165, DR-167, DR-168, DR-169, DR-208, DR-225, DR-227, DR-235, DR-237, DR-303, DR-349

Button (text) and IconButton (icon only). Square, no border, no shadow.

**Variants.** Button variant="primary" | "text"; fullWidth. One size: 48px (no size prop). IconButton variant="filled" | "ghost"; ghost: --icon-button-size-ghost, 32 under 768, 36 from 768 (DR-349); filled: size 44 (default) | "field" (fills the inner height of its field). ThemeButton at every width (DR-349). No outline or secondary button: a second action is a MoreLink. One filled button per block.

| Part | Spec |
| --- | --- |
| Button primary | interactive fill, on-interactive label. Height --button-height 48px, padding 0 --button-padding (20px). Label type-button 600 (BN 15px, EN 14px), one line, no wrap. Width = label + padding, or fullWidth = the column. hover interactive-hover; pressed interactive-pressed; focus: the 2px outline with 2px offset from the base rule (COL-13, DR-225); pointer cursor (base rule, DR-235); disabled surface-alt + ink-disabled, aria-disabled |
| Button text | Search clear button মুছুন / Clear. No fill, ink-secondary label, type-button 600, padding 0 14px (px-3.5), height = its slot (44px or more). hover interactive-hover; pressed interactive-pressed; no underline (DR-199) |
| Button + icon | Icon 20px after the label, gap --button-icon-gap 8px. Not used on the homepage; for later pages |
| Busy | While a form sends (NewsletterSignup, after prototype run 2, DR-239): the fill stays, the label or icon is hidden (width does not change), three 4px squares (CPT-10 shape) show in the center, aria-busy true, a second press does nothing |
| Motion | Colors change over 200ms on every button (theme default transition, DR-227); no transition with reduced motion |
| IconButton filled | Slider buttons (44 x 44): interactive fill, on-interactive icon; at an end surface-alt + ink-disabled (DR-140). Attached submit (size field): square, fills the field inner height (46 in a 48 field: Drawer search, NewsletterSignup after run 2; 54 in the 56 SearchDialog field), same states |
| IconButton ghost | TopBar (menu, search, theme) and the Drawer and SearchDialog close buttons: 32 x 32 under 768 (size bar), 36 x 36 from 768 (size-9), 20px icon, no fill, no wash. Icon ink in both themes; hover interactive-hover, pressed interactive-pressed; focus ring (base rule). The tap area is the button (WCAG 2.5.8, 24 minimum) (DR-349) |
| Icon | --icon-size 20px at every width, Lucide shapes, 2px stroke, square caps, miter joins (BRD-03; base rule svg.lucide, DR-235), currentColor, aria-hidden. 16px only for the MoreLink chevron. Every TopBar icon is 20px (DR-295) |
| PhoneBarButtons | Phone TopBar: the menu IconButton and the ThemeButton are both 32 x 32 (36 from 768, DR-349). Icons are Lucide at 20px, like every TopBar icon (DR-295, DR-301); check the optical center in the build. Language label text 1px lower (padding-top 2px) so its cap height centers on the bar like the icons (DR-177, DR-178) |
| ThemeButton | Every width (DR-349): IconButton ghost, 32 x 32 under 768, 36 x 36 from 768. 20px icon for the theme the press switches to: Lucide MoonStar in light, Sun in dark (DR-253, DR-349). Icon ink in both themes; hover interactive-hover, pressed interactive-pressed; focus ring. role switch, aria-checked = dark, name ডার্ক থিম (DR-167, DR-171). Light first on every device; dark only when the reader turns it on, then remembered; no system theme (DR-201, DR-165). Phone bar: the menu lines start on the 16px gutter and the icon ends on it (DR-176, DR-253) |

| Part | Phone or narrow | Tablet or medium | Desktop or wide |
| --- | --- | --- | --- |
| Button | 48px | Same | Same |
| IconButton | Ghost 32 x 32; filled 44 x 44 | Ghost 36 x 36; filled 44 x 44 | Same |
| Label | type-button BN 15 / EN 14 | Same | Same |
| Icon | 20px | Same | Same |

**Content.**

- Verb labels, one line: ভোট দিন, মুছুন.

**Accessibility.**

- IconButton has aria-label.
- Disabled uses aria-disabled so focus stays (DR-140).

**Checks.**

- border-radius 0, no shadow.
- Tap area 44px or more, except IconButton ghost: 32 under 768, 36 from 768 (DR-349).

### Page chrome

#### C-17 TopBar

**Status:** Approved · **Decisions:** DR-21, DR-41, DR-42, DR-43, DR-165, DR-167, DR-170, DR-171, DR-174, DR-176, DR-177, DR-179, DR-180, DR-234, DR-265, DR-269, DR-287, DR-294, DR-295, DR-306, DR-349

The sticky bar at the top of every page. The top ad band is below the NavBar (below the TopBar under 1280), not above the TopBar (DR-295). Full page width with the page gutter (not the shell). Three groups: menu (and search from 768) at the start, logo in the center, language and theme at the end (DR-170).

**Variants.** None. Contents change at the page breakpoints 768 and 1024.

| Part | Spec |
| --- | --- |
| `TopBar.menu` | IconButton ghost, menu icon, opens the Drawer. All widths |
| `TopBar.search` | IconButton ghost, from 768. Opens the SearchDialog |
| `TopBar.logo` | Center column of a 1fr auto 1fr grid. Text stand-in until BRD-06: type-logo (serif 700, DR-306). At the page top: 32px from 1024, 28px at 768, 20px on phones. When the bar is stuck: 24px (20px phones). The bar height does not change; the logo scales down with a transform (zoom out), --duration-slide (450ms) ease-slide, so the page does not move (DR-295, DR-349). No motion with reduced motion |
| `TopBar.language` | Text link, type-ui-sm weight 600 (typography §7; the size follows the link lang, DR-359), ink, 32px tall under 768, 36px from 768, the same as the icon buttons (DR-349). Bangla pages: En on phones (under 768), English from 768; English pages: বাংলা (T-27, DR-174). UI link: hover interactive-hover, pressed interactive-pressed, no underline (COL-06, DR-349) |
| `TopBar.theme` | ThemeButton (one icon button) at every width (C-12, DR-349) |
| Layout | Flex row, full page width, padding --top-bar-inset (page gutter minus the controls inner space, DR-294). Start and end groups flex: 1 1 0, logo group auto, so the logo stays centered. The gap between menu and search is the same as the gap between language and theme (DR-295). End group gap 4px (EN padding 4px on phones) |
| Surface | background (page color), 1px rule at the bottom when the bar is stuck, both themes, every width (DR-295): Divider.rule `tone="soft"`, transparent until stuck, so the bar does not move (FC-08). Under 1280 the NavBar is hidden, so the bar is stuck once the page scrolls (DR-348), no shadow. Height --bar-height 56px, 64px from 1024. The site header (TopBar and, from 1280, the NavBar) is sticky at every width: sticky top-0 z-(--z-bar) (DR-234, DR-265, DR-349). Stuck state: past the NavBar the html gets data-bar-stuck; the NavBar slides up under the TopBar and the logo scales (C-18, DR-349); the TopBar shows its rule through the bar-stuck variant in components.css (DR-287) |
| SkipLink | The first focusable element of the page, before the top ad band. Hidden until it gets focus, then shown at the page start with the base focus outline. Text মূল খবরে যান / Skip to main content. Target <main id="main" tabindex="-1"> (the hero; tabindex so Safari moves focus). scroll-padding-top keeps the sticky bar off the target (DR-269) |

| Part | Phone or narrow | Tablet or medium | Desktop or wide |
| --- | --- | --- | --- |
| Contents | menu \| logo \| En, ThemeButton | 768 to 1023: menu, search \| logo \| English, ThemeButton; 56px | from 1024: same, 64px |

**Content.**

- Never shows story content or ads.

**Accessibility.**

- header landmark. Every icon button has an aria-label. ThemeButton is role switch.

**Checks.**

- Logo stays centered at every width.
- No shadow, no radius.
- At 200% browser text size the bar wraps to two lines (row 1 menu and logo, row 2 the controls at the end), stays sticky and never scrolls sideways (DR-81, DR-265).

#### C-18 NavBar

**Status:** Approved · **Decisions:** DR-41, DR-157, DR-223, DR-287, DR-295, DR-349

The row of section links under the TopBar, from 1280 only. Sticky with the TopBar; hides past its row (DR-349, DR-357).

**Variants.** None.

| Part | Spec |
| --- | --- |
| `NavBar.item` | type-nav (typography §7.4, DR-346): Bangla 16px weight 600 (DR-295), English 14px weight 600. The role changes by :lang; no lang-bn variant. Ink, 28px apart (gap-7), centered in the shell (DR-170), row min-h-11 (44px, --nav-row-height; LAY-17, DR-349). The 44px row does not include the 1px bottom rule: 45px in total (DR-349). UI link: hover interactive-hover, pressed interactive-pressed, no underline (COL-06, DR-199) |
| `NavBar.rules` | No rule between TopBar and NavBar: the TopBar drops its bottom rule while the NavBar shows below it; the NavBar keeps a 1px rule at its bottom. When only the TopBar shows, its 1px bottom rule returns (DR-173). Hide (DR-349): the NavBar is part of the sticky site header. When the page scrolls past it, html gets data-bar-stuck and the NavBar slides up under the TopBar (transform, --duration-slide (450ms) ease-slide, DR-346) and is hidden (inert, not in the tab order); it shows again only at the page top. No motion with reduced motion (the NavBar hides at once). The TopBar reads data-bar-stuck (DR-287) |
| `NavBar.current` | interactive text + 3px line (border-b-3, --color-bar) at the row bottom, aria-current page (aria-[current=page]:text-interactive). Home is current on the homepage; a category item is current on its category page; বিশ্লেষণ / Analysis on the analysis hub (AN-16); অঞ্চলসমূহ / Regions on the region hub, not on a region page (regions spec log RG-08); দক্ষিণ এশিয়া / South Asia on its region page `/regions/south-asia` (region spec log RE-05) |
| `NavBar.item` link | A category item links to its category page, `/category/<id>` (`/en/category/<id>`). দক্ষিণ এশিয়া / South Asia (in the place of the old Bangladesh item) links to `/regions/south-asia`. Regions links to `/regions`, each region to `/regions/<slug>`. The last item is বিশ্লেষণ / Analysis, one item with no sub-items: it links to the analysis hub `/analysis` and is current there. Opinion is on hold: no Opinion item until its hub. This replaces the parent বিশ্লেষণ ও মতামত with its homepage # link and its two children (DR-331, DR-414; Analysis spec log AN-16). No nav item is a # link. See `spacing-layout-system.md` Section 7C |
| Surface | Band full width in the page color; the items are in the shell (DR-357). The 1px rule at the bottom is Divider.rule in the border color, the full width of the band, after the shell (featured-card-text-room FC-09, FC-10). The item list is one row tall (max-height --nav-row-height, overflow hidden), so the page does not move when the items that do not fit are hidden (LAY-17 exception, DR-359) |

| Part | Phone or narrow | Tablet or medium | Desktop or wide |
| --- | --- | --- | --- |
| Shown | No | No | From 1280 only; only the items that fit, no More item |

**Content.**

- One label per category, the same in the NavBar, the section heading and the Drawer, from the IA label table (U-01, DR-282). Until that table is approved, use the working labels as built (bn.ts). No ফ্যাক্টচেক (DR-18), no চীন (DR-19).

**Accessibility.**

- nav landmark with a label; a list of links.

**Checks.**

- Sticky with the TopBar; hidden past the page top, shown at the page top (DR-349).
- No hidden overflow menu.

#### C-19 Drawer

**Status:** Approved · **Decisions:** DR-21, DR-41, DR-56, DR-170, DR-181, DR-182, DR-185, DR-188, DR-223, DR-226, DR-227, DR-228, DR-280, DR-295, DR-302, DR-306, DR-331, DR-349

Modal menu from the start edge with every section. Opens from TopBar.menu at every width.

**Variants.** None. Phones add the search field first. The pinned social band ends the panel at every width; no সাবস্ক্রাইব (DR-188).

| Part | Spec |
| --- | --- |
| `Drawer.panel` | shadcn Sheet side left, restyled (CPT-16, DR-228). surface-elevated, --drawer-width (320px, or viewport minus 48), full height, no shadow, overlay backdrop behind, z-(--z-overlay). Opens and closes with a --duration-slide (450ms) ease-slide slide from the start edge, the one motion duration (DR-280, DR-346). Panel inset 20px (px-5, LAY-21, DR-223) on the panel content wrapper (the shell); rows, links and dividers do not set their own side padding (DR-295) |
| `Drawer.head` | 56px: logo at the start (type-logo-sm, 24px, DR-306), close IconButton ghost at the end, no rule below (DR-181). Phones (under 768): close button 32 x 32, from 768: 36 x 36; its 20px icon on the 20px panel inset like the logo (DR-209, DR-349) |
| `Drawer.search` | Phones only, first: 44px (h-11) search field, background, 1px border; text at the start; 20px search icon inside the field at the end, ink-muted, aria-hidden (DR-349); no attached button, Enter runs the search (DR-295). On focus-within the border and the icon fade to interactive over 200ms; the base focus outline stays (DR-225). No motion with reduced motion. SearchDialog.field is unchanged |
| `Drawer.item` | type-ui 600 16px, ink, rows min-h-13 (52px; LAY-17, DR-223), 1px rule under every category row: Divider.rule `tone="soft"` (FC-08), inside the shell (not the full panel width) (DR-181, DR-295). For a row with children the rule sits under the parent row; the open child group follows it (DR-295). UI link: hover interactive-hover, pressed interactive-pressed, no underline (COL-06, DR-199). Current page: interactive text, aria-current page (aria-[current=page]:text-interactive), no line (DR-226). A category row links to its category page and is the current page there. The অঞ্চলসমূহ / Regions row is the current page on the region hub (regions spec log RG-08). On a region page the region's child link is current and the Regions group opens; on `/regions/south-asia` the দক্ষিণ এশিয়া / South Asia row is current too, so that page has two current links, the same page in two places (region spec log RE-05) |
| `Drawer.accordion` | shadcn Collapsible (CPT-16). The child group opens and closes with a height animation and the caret turns, --duration-slide (450ms) ease-slide (DR-346, DR-349); no motion with reduced motion. Category with children: the label links to the category page; a 44px caret IconButton at the end (20px caret, down when closed, up and interactive color when open; aria-expanded, aria-controls) opens the child list below the row. Child group on a tint (page surface) inside the shell, the same width as the rules (amends DR-185, DR-295), padding 8px top and bottom; children indented 16px, 15px 500, ink-secondary, 44px rows, no rules between children (DR-185). All closed when the Drawer opens; the current category opens (DR-181). A child link to the open page is the current item: aria-current page, interactive text (`aria-[current=page]:text-interactive`), and its group opens (Analysis spec log AN-15) |
| `Drawer.social` | Pinned to the panel bottom (stays in view while the list scrolls): surface-alt band, padding 12px 20px, social links centered, 44px taps, 8px apart, ink icons; UI link states: icon interactive-hover, pressed interactive-pressed, no wash (DR-220). Same 5 links as the Footer (DR-182, DR-184) |

| Part | Phone or narrow | Tablet or medium | Desktop or wide |
| --- | --- | --- | --- |
| Contents | search, items \| social band | items \| social band | items \| social band |

**Content.**

- Sub-items: only the regions under অঞ্চলসমূহ (DR-345), in an accordion (Drawer.accordion). বিশ্লেষণ / Analysis is one item to `/analysis`, with no sub-items; no Opinion item while Opinion is on hold (Analysis spec log AN-16). No অপ-এড item (DR-302). No item is a # link.

**Accessibility.**

- Modal dialog, page inert (aria-hidden on the page plus the focus trap counts as inert, DR-348). Focus to the drawer panel itself (tabindex -1, DR-249); back to the menu button on close. Escape, close button, backdrop press close it (DR-228). No slide with reduced motion.

**Checks.**

- No shadow, no radius.

#### C-20 SearchDialog

**Status:** Approved · **Decisions:** DR-21, DR-186, DR-187, DR-189, DR-190, DR-191, DR-192, DR-227, DR-228, DR-231, DR-280, DR-349

Search panel from TopBar.search, from 768. Phones search inside the Drawer.

**Variants.** None.

| Part | Spec |
| --- | --- |
| `SearchDialog.panel` | shadcn Drawer from the top, restyled (CPT-16, DR-280); opens and closes with a --duration-slide (450ms) ease-slide slide from the top, the one motion duration (DR-346; the Footer globe has its own, C-21). surface-elevated, full width at the top, overlay backdrop behind, z-(--z-overlay); padding 96px top, 56px bottom (the height sets the field group apart from the close icon); contents in the shell (DR-190) |
| `SearchDialog.trending` | Below the field, 24px gap, one wrapping line: label ট্রেন্ডিং (Trending on English pages; 15px 600, ink-muted, h2, 24px before the first term), then up to 6 term links that run a search: plain text, type-ui-sm 600 (DR-216), link color (interactive), no underline (hover interactive-hover, pressed interactive-pressed; COL-06, DR-199), 44px tall targets, one wrapping row split by the 4px square separator (DR-166) with 16px each side. Editorial or analytics list, later (DR-190..192) |
| `SearchDialog.field` | 56px (h-14, DR-231), 1px border-interactive, input type="text" with enterKeyHint="search" inside a role="search" form (DR-246: one Escape closes the dialog), hidden label, square submit button attached (interactive fill) |
| `SearchDialog.close` | IconButton ghost, 36 x 36 (DR-349), in the panel top right corner, 12px from the top, glyph on the page gutter (same edge as the TopBar controls), apart from the field group. The field starts below it (DR-186, DR-189). In the source the close button comes after the field group, so one Tab from the panel reaches the field; its corner place is set by position (DR-348) |
| `SearchDialog.clear` | Button variant text (C-12, DR-208): মুছুন (Clear on English pages), type-button 600, ink-secondary, 14px side padding (px-3.5), full field height; shows inside the field while it holds text, before the submit button. It empties the field and keeps focus (DR-186, DR-187) |

| Part | Phone or narrow | Tablet or medium | Desktop or wide |
| --- | --- | --- | --- |
| Shown | No (Drawer) | From 768 | Same |

**Content.**

- Placeholder খুঁজুন. Results page is IA-10, later.

**Accessibility.**

- Modal, page inert (aria-hidden plus focus trap, DR-348). Focus to the panel itself (tabindex -1, no visible ring), as in the Drawer (DR-249, DR-280); one Tab reaches the field. Escape, the close button and a backdrop press close it, focus back to the search button. No slide with reduced motion.

**Checks.**

- No radius.

#### C-21 Footer

**Status:** Approved · **Decisions:** DR-59, DR-184, DR-278, DR-301, DR-314, DR-332, DR-502 to DR-509

The last row of every page, after the last ad band: the logo, the social links, three groups of page links, the copyright line, and a globe that the page end cuts off.

**Variants.** None. The colors change with the theme: `brand` ground in light, `surface-elevated` ground in dark.

| Part | Spec |
| --- | --- |
| `Footer.ground` | Full viewport width, `--color-footer`. Content in the Shell. It is not a panel band: it has its own block inset (exception to LAY-20, DR-504) |
| `Footer.logo` | Text stand-in, as TopBar.logo, until BRD-06: type-logo-lg, `--color-footer-ink`, at the start. Link to the homepage |
| `Footer.social` | 5 links 44 x 44, 4px apart, in this order: Facebook, YouTube, X, Instagram, LinkedIn. Filled brand marks (Simple Icons 16.34.0, CC0; LinkedIn from 13.21.0, the last release that has it), drawn in code (SocialIcon), no icon package (DR-301, DR-314), 20px, `--color-footer-ink`, each with a text name for screen readers (DR-184). The row moves out 12px, so that the ink of the outer icon is on the shell edge. Placeholder targets: each network front page until the real account URLs are known (DR-278) |
| `Footer.groupTitle` | `h2`, UI small at weight 600, `--color-footer-muted`, 8px above its lists. Plain text, not a link (CPT-13) |
| `Footer.links` | UI at weight 600, `--color-footer-ink`, rows of 44px or more with no gap. No underline. Hover `--color-footer-hover`; the pressed link keeps the hover color (DR-507) |
| `Footer.regionMark` | A 6px square in `--color-footer-ink`, 8px before a region label. Under 600, the square of the first list is in the page gutter, 2px from the screen edge. It shows only while the pointer or the focus is on that link. `aria-hidden` |
| `Footer.copyright` | Metadata, `--color-footer-muted`, under the group about the site, on its left edge. The year is in Dhaka time (DR-332) |
| `Footer.globe` | Lines of latitude in `--color-footer-muted`, behind the text. `aria-hidden` |

**Groups.** Each group is a `nav` with the group title as its name.

| Group | First list | Second list |
| --- | --- | --- |
| সব বিভাগ / All sections | সর্বশেষ / Latest `/latest`, বিশ্লেষণ / Analysis `/analysis`, মতামত / Opinion `/opinion`, অঞ্চলসমূহ / Regions `/regions` | The 5 categories, in this order: `geopolitics`, `economy`, `security`, `technology`, `history` |
| অঞ্চলসমূহ / Regions | The first half of the region list (DR-411): `americas`, `europe`, `russia`, `middle-east` | The second half: `south-asia`, `china`, `asia`, `oceania` |
| সাইটের তথ্য / About the site | আমাদের সম্পর্কে / About `/about`, সম্পাদকীয় দল / Editorial team `/team`, সম্পাদকীয় নীতিমালা / Editorial standards `/editorial-standards`, সংশোধনী / Corrections `/corrections`, যোগাযোগ / Contact `/contact` | বিজ্ঞাপন দিন / Advertise `/advertise`, গোপনীয়তা নীতি / Privacy `/privacy`, শর্তাবলি / Terms `/terms`, প্রবেশগম্যতা / Accessibility `/accessibility` |

The paths are the same under `/en`. A page that is not built gives a 404 (DR-278, DR-508).

**Layout.** The tiers are viewport tiers, because the Footer is always in the Shell.

| Part | Under 600 | 600 to 1023 | 1024 to 1279 | From 1280 |
| --- | --- | --- | --- | --- |
| Space above the logo | 48px | 56px | 72px | 72px |
| Logo and social links | Stacked, 16px apart | One row, social links at the end | One row | One row |
| Space to the groups | 32px | 40px | 48px | 48px |
| Groups | Stacked, 32px apart | Two parts, 32px between the rows. Row 1: all sections, regions. Row 2: about the site | One row, spread over the Shell | One row, spread over the Shell |
| Space between the two lists | All sections 40px. The other groups: two equal columns, 16px | All sections 24px; regions 24px, 48px from 768 | 32px | All sections 56px; the other groups 48px |
| Copyright line | 32px below the last group | 24px below the legal links | 24px below the group | 24px below the group |
| Top of the globe | 32px below the copyright line | 32px below the copyright line | 32px below the copyright line | 62px above the bottom of the copyright line, between the groups. From 1440 to 1600 this goes evenly to 56px. It must not touch the text |

From 600 to 1023, the group about the site has three lists of three: about, team, standards; corrections, contact, advertise; privacy, terms, accessibility. The third list and the copyright line are in the right part, on the left edge of the regions group. The right part is as wide as its widest content, usually the copyright line, and ends at the end edge of the Shell. The left part takes the rest. The space between the two parts is 32px, and 48px from 768. From 768 the first list is 148px wide in both rows, so that the lists line up.

**Globe.**

| Value | 390 and narrower | 1440 | 1600 and wider |
| --- | --- | --- | --- |
| Radius | 330px | 780px | 870px |
| Height that shows | 310px | 480px | 520px |
| Bangladesh, below the top of the globe | 118px | 224px | 250px |
| Space between two lines, at Bangladesh in the first view | 6px | 7.2px | 8.1px |

- Between these widths the radius and the height grow evenly with the width of the Footer. Read the width from the container (CPT-04), not with `vw` (LAY-02). Wider than 1600px, the globe does not grow and the ground shows at both sides.
- There is one drawing for each width tier: under 600, 600 to 1023, 1024 to 1279 and from 1280. The drawings are for the widths 390, 768, 1152 and 1440. In a tier, the drawing scales with the radius. Thus Bangladesh and the lines scale too, and the space between two lines at Bangladesh is 5.5px to 8.1px.
- The globe is centered in the Footer. The page end and the page sides cut it off.
- Each line is one latitude of the globe. The lines are at equal angles: 1.37, 1.03, 0.85 and 0.76 degrees apart in the four drawings. One line goes through Bangladesh. The lines look closer together near the edge of the globe.
- Land: thick lines, 62% of the angle between two lines. Sea: lines at 40% opacity, 1px at the width of the drawing. Each has one flat weight.
- No country borders, no rings, no marker, no shading and no color for the sea.
- Land data: Natural Earth 1:50m land (public domain), in rows of half a degree.
- First view: Bangladesh (90.4 E, 23.7 N) on the middle line. The view tilts from 0 to 50 degrees south only, because lines of latitude look like rings near a pole.

**Motion** (DR-503; exception to DR-346 for the Footer only, DR-504).

- The globe spins all the time, west to east, 2 degrees a second: one turn in 3 minutes. In the spin, the lines do not move and the land moves along them.
- A region link turns the globe to its region in `--duration-globe-turn` (900ms, ease in and out: cubic), on pointer or focus, and holds it there. When the pointer or the focus leaves, the globe tilts back in the same time and spins again. In a turn, the lines move with the land: each line keeps its latitude and its land.
- On a touch screen, a tap opens the region page at once. The page does not wait for the turn.
- Region views (longitude, latitude): `americas` -92, 18; `europe` 15, 49; `russia` 92, 61; `middle-east` 45, 27; `south-asia` 78, 21; `china` 104, 34; `asia` 112, 14; `oceania` 134, -25. A region with no view here does not turn the globe.
- There is no pause control. This does not meet WCAG 2.2.2; tajmin accepts it (DR-503).
- Draw the moving globe in SVG, at most 30 draws a second. On a low-cost phone it must make at least 24 draws a second, and the page must scroll with no visible stutter. Run it only while the Footer is on the screen and the tab shows.
- Show a still picture of the first view before the globe starts, with reduced motion, and with no JavaScript. The still globe and the moving globe come from the same drawing code. The still globe does not turn to a region.

**Content.**

- Labels in the page language. A long label wraps to 2 lines on a small screen.

**Accessibility.**

- footer landmark; the links are in lists.
- The globe has no content: every region is a text link.
- Focus outline `--color-footer-ink`, and selected text in inverted colors (Section 6, DR-507).

**Checks.**

- Light ground `brand`, dark ground `surface-elevated`; no `dark:` class in the component (COL-03).
- At 600, 768, 1023, 1024, 1280, 1440 and 1920, in both languages: the globe does not touch the text, and nothing is wider than the page.
- With reduced motion, nothing moves.
- The globe does not draw while the Footer is off the screen.

### Article page

These sheets come from the accepted article page spec log, checkpoint 1 (DR-385, DR-390). The code is in `src/components/reader/` and `src/styles/reader.css`. Layout, widths and spacing are in `spacing-layout-system.md` Section 7A. Colors are in `color-system.md` Section 2.9.

#### C-27 ArticleHeader

**Status:** Approved · **Decisions:** DR-386, DR-388, DR-389, DR-390

The article heading: the category, the title, the deck and the metadata line. The text is in the reading column, centered, left-aligned.

| Part | Spec |
| --- | --- |
| `ArticleHeader.category` | The Eyebrow row: C-08 Eyebrow as text links, no filled button (DR-416, replaces the DR-389 button). News: `category`. Analysis and opinion: `two-part`, format · category. The row is `.rd-category` in the CSS (SL-22 done; spec log url-format UF-05) |
| `ArticleHeader.title` | `h1`, `type-article-title`, `ink`, `text-wrap: pretty` |
| `ArticleHeader.deck` | `type-deck`, `ink-secondary`, `measure-deck` |
| `ArticleHeader.meta` | Published, updated (when there is one) and reading time in one line, `type-metadata`, `--color-meta`, in a `dl`. The `CPT-10` separator (4px square, 10px on each side, `--color-meta`) comes before each item; a line never starts with a square when it wraps |

Gaps: layout Section 7A.3 (12px, 12px, `space-list-item`, `space-module`).

**Checks.**

- No border, no background on the heading.
- The reading time label is visually hidden; the value shows.

#### C-28 Byline

**Status:** Approved · **Decisions:** DR-386, DR-390

The author under the lead image, in the reading column, after Divider.rule `tone="soft"` (C-22, FC-08) and 16px (space-list-item).

| Part | Spec |
| --- | --- |
| `Byline.avatar` | 48px square, `--color-bar` fill, initials in `type-button`, `on-interactive`. `aria-hidden` |
| `Byline.name` | "By" in `ink-muted`, the name in `ink`; `type-ui` |
| `Byline.role` | `type-metadata`, `ink-muted`, 2px below the name |

The avatar and the text are 14px apart.

#### C-29 LeadMedia

**Status:** Approved · **Decisions:** DR-386, DR-390

The lead image with its caption and credit. The lead image is required.

| Part | Spec |
| --- | --- |
| `LeadMedia.image` | Own ratio, centered in `--rd-wide`, up to `--rd-lead-media-max` (32rem) tall; never cropped or stretched (layout Section 7A.5). Loaded first (`preload`, high fetch priority) |
| `LeadMedia.caption` | `type-caption`, `ink-muted`, in the reading column, `space-media-caption` below the image. No caption bar |
| `LeadMedia.credit` | After the caption on the same line, `ink-secondary`, no wrap |

The alt text is the image alt, else the caption.

#### C-30 KeyPoints

**Status:** Approved · **Decisions:** DR-386, DR-388, DR-390

A numbered summary panel at the top of the body.

| Part | Spec |
| --- | --- |
| Panel | `surface-elevated`, `--rd-panel-inset`, no border (`CPT-06`) |
| `KeyPoints.title` | `h2`, `type-article-h3` × reader scale, `ink`, with a 20px `--color-bar` icon |
| `KeyPoints.note` | `type-metadata`, `ink-muted`, at the end of the title row |
| `KeyPoints.item` | Number (two digits in the page language, `type-article-body`, `--color-bar`, `aria-hidden`) in a 40px column, 12px gap, then the text (`type-article-body`, `ink-secondary`). The Divider.item dotted rule (`--divider-dots`, 1px, Section 6) under the text only, 8px on each side; not border-style dotted (featured-card-text-room FC-12, IMP-129) |

The list is an `ol`, so the numbers are read once.

#### C-31 ContextCard

**Status:** Approved · **Decisions:** DR-386, DR-388, DR-390

Background to the story, inside the body. A shadcn `Card` (`CPT-16`).

| Part | Spec |
| --- | --- |
| Card | `surface-elevated`, `--rd-panel-inset`, no border and no top bar. Body text `ink-secondary` |
| `ContextCard.icon` | 40px square tile, `--color-bar`, 20px icon in `accent-subtle`. `aria-hidden` |
| `ContextCard.title` | `h2`, `type-article-h3` × reader scale, `ink`. Fixed label প্রেক্ষাপট / Context (DR-383) |
| `ContextCard.teaser` | `type-metadata`, `ink-muted` |
| `ContextCard.part` | Label `h3` in `type-eyebrow`, no uppercase, `--color-bar`, 8px above the text; text `type-article-body` × reader scale. Parts: why, and background when there is one. `--grid-row-gap` between parts |

`space-module` above and below; the anchor target `#context` clears the top bar.

#### C-32 PreferredSourceAlert

**Status:** Approved · **Decisions:** DR-386, DR-389, DR-390

A standing prompt to add Fact Lens as a preferred source on Google. A shadcn `Alert` with `role="note"` (not urgent).

| Part | Spec |
| --- | --- |
| Panel | `surface-alt`, `--rd-panel-inset`, no icon column |
| Title, text | `type-ui` 600 `ink`; `type-ui-sm` `ink-secondary` |
| Button | Outline link: 1px `--color-bar` border and text; hover and pressed fill `--color-bar` with `on-interactive` text. Min height 44px. The Google mark in the text color (no brand colors), the label, an arrow icon. Opens in a new tab (`noopener noreferrer`) |

The button is below the text under 600px and beside it from 600px.

#### C-33 ArticleBody

**Status:** Approved · **Decisions:** DR-386, DR-387, DR-388, DR-390

The article text: paragraphs, `h2` headings, figures, lists, `ContextCard` and `ad-inline` slots.

| Part | Spec |
| --- | --- |
| Paragraph | `type-article-body` × reader scale, floor `--type-body-min`, `ink-secondary`, gap 1.1em, `text-wrap: pretty` |
| `h2` | `type-article-h2` × reader scale, `ink`; `space-module` before, `space-section-title-after` after; clears the top bar as an anchor target |
| `SectionAnchor` | A button after each `h2` that copies the link to the heading. Shows on heading hover or focus; 60% visible on touch screens. `ink-muted` icon; on hover an `accent-subtle` fill and an `interactive` icon (stated exception, DR-391) |
| List | `ul` with a filled square bullet in the text color (0.35em, the shape of the `CPT-10` separator), centered on the first line; 0.55em between items |
| Figure | Full column width, own ratio, `space-module` above and below |
| `ad-inline` | `AdSlot variant="inline"` between two paragraphs only (`LAY-22`) |

#### C-34 Topics

**Status:** Approved · **Decisions:** DR-390, DR-410

The story topics after the body. Do not use the word "tag" (DR-410), below Divider.rule `tone="soft"` (C-22, FC-08) with `space-module` on each side.

| Part | Spec |
| --- | --- |
| Label | `type-eyebrow`, `ink-muted` |
| `Topics.item` | A shadcn `Badge` link, variant outline: 1px `border`, `type-eyebrow` no uppercase, `ink`; hover `interactive-hover`, pressed `interactive-pressed`. 8px gap. Links to `/topic/<slug>`, the topic page (`spacing-layout-system.md` 7E). The label is the topic's bn or en label |

#### C-35 ReadingTools

**Status:** Approved · **Decisions:** DR-386, DR-390

The reading tools: progress and back to top, minutes left, text size, share, copy link and save. One component with `layout="rail" | "dock"` (`CPT-02`).

| Part | Spec |
| --- | --- |
| Rail (from 1280) | In the start column of the body grid, sticky (layout Section 7A.6). `Toc`, then three groups, each with a `type-eyebrow` `ink-muted` title: reading (`ProgressButton`, percent read, minutes left), text size (the `TextSize` steps inline), share (`ShareDialog` button, `CopyLinkButton`, `SaveButton`). 36px after `Toc`, 28px between groups |
| `Toc` | Contents of the `h2` headings, a `nav`. Links `type-nav`, `ink-muted`, `ink` on hover and when current (`aria-current`). A 2px `border` track on the start side with a `--color-bar` read part and a 10px square marker that glide to the current item |
| Percent read and minutes left (rail) | Percent `type-ui-sm` `ink`; minutes left `type-metadata` `ink-muted` |
| Dock (below 1280) | Fixed bar at the bottom edge, `surface-elevated`, Divider.rule `tone="soft"` on its top edge (C-22, FC-08), opaque, no blur. Slides in after the reader starts. `ProgressButton`, minutes left (`type-ui-sm`, `aria-hidden`), a 1px separator, then `TextSize` (in a `Popover`), the `ShareDialog` button and `SaveButton` |
| Icon buttons | `--icon-button-size-ghost`, icon `--icon-size`, `ink`; hover `interactive-hover`, pressed `interactive-pressed`, no wash. Open state (`aria-expanded`): `ink` fill, `background` icon |

#### C-36 ProgressButton

**Status:** Approved · **Decisions:** DR-390

A square frame that fills clockwise from the top start corner as the reader scrolls, with the percent read. A press goes back to the top.

| Part | Spec |
| --- | --- |
| Button | `--icon-button-size`, `surface-elevated`, `ink`. The name says "back to top" and the percent read |
| Frame | SVG, 3px stroke: track `border`, fill `--color-bar` |
| Percent | `type-ui-sm`, tabular digits in the page language. On hover or focus it fades out and an up arrow fades in |
| Done (100%) | `--color-bar` fill, `on-interactive` tick |

#### C-37 TextSize

**Status:** Approved · **Decisions:** DR-388, DR-390

The reader size control: three steps A, A+, A++ (`typography-system.md` Section 4). A radio group; arrow keys move between the steps. The setting is kept on the device.

| Part | Spec |
| --- | --- |
| Step | `--icon-button-size` square, 1px `border`, glyph `type-button` `ink`. Selected: `ink` fill and border, `background` glyph. Hover on a step that is not selected: `surface-alt`, `ink` border |
| `Popover` | In the dock, the steps open from an icon button; in the rail they show inline. Panel `surface-elevated`, 1px `border-soft`, 8px padding, min width 248px; label `type-eyebrow` `ink-muted`. Opens above or below its button. Escape and an outside press close it |

#### C-38 ShareDialog

**Status:** Approved · **Decisions:** DR-389, DR-390

A shadcn `Dialog` (`CPT-16`) to share the article: a network grid and a copy field.

| Part | Spec |
| --- | --- |
| Panel | `surface-elevated` over the scrim, no radius, shadow, ring or blur. Phones: at the bottom edge, full width, slides up. From 600: centered, rises 16px and fades in (`dialog-panel` utility, `--duration-slide`) |
| Network grid | WhatsApp, Facebook, X, LinkedIn, Telegram: 3 per row, 4 from 600. Each option: icon in a `--icon-button-size` box, `ink`; on hover the option fills `surface-alt` and the icon turns `interactive-hover`. No network colors |
| Copy field | 48px tall, 1px `border-interactive`; the URL field and a copy button |

#### C-39 CopyLinkButton and SaveButton

**Status:** Approved · **Decisions:** DR-390

Two icon buttons of `ReadingTools`, with the `ReadingTools` icon button look.

| Part | Spec |
| --- | --- |
| `CopyLinkButton` | Copies the article link and shows a toast |
| `SaveButton` | Saves the article on the device (local storage). `aria-pressed` shows the state; the icon changes when saved; shows a toast |

#### C-40 Popover

**Status:** Approved · **Decisions:** DR-390

The small panel that opens from an icon button (`TextSize` in the dock, `C-37`). Its own component, so later tools can share it (`N-04`). Layer `--z-popover`.

#### C-41 SelectionShare

**Status:** Approved · **Decisions:** DR-386, DR-390

A bar over selected article text to copy the quote or share it on X or WhatsApp. `role="toolbar"`.

| Part | Spec |
| --- | --- |
| Bar | Fixed above the selection (layout Section 7A.6), `ink` fill, `background` text, 4px padding, a 12px pointer below. Fades in |
| Button | 38px tall, 12px inline padding, `type-ui-sm` with the button weight, 20px icon; hover `interactive` fill, `on-interactive` text |

#### C-42 Toaster

**Status:** Approved · **Decisions:** DR-386, DR-390

A short confirmation (link copied, saved). `role="status"`, `aria-live="polite"`.

| Part | Spec |
| --- | --- |
| Toast | Fixed, bottom center, 100px above the bottom edge. `ink` fill, `background` text, `type-ui-sm`, a 20px `--color-bar` icon. Fades in and rises 16px |

## 8. Open items

| Item | What to do now |
| --- | --- |
| Footer (C-21) | The account URLs of the social links are not known: use the front page of each network (DR-278). |
| SearchDialog Trending terms | The term source (editorial or analytics) is not decided. Use mock terms. |
| RegionSlider region list | The backend owns the regions and their order (DR-411). Use the working list of 8: americas, europe, russia, middle-east, south-asia, china, asia, oceania. Labels (tajmin, 28 Oct 2026): আমেরিকা / Americas, ইউরোপ / Europe, রাশিয়া / Russia, মধ্যপ্রাচ্য / Middle East, দক্ষিণ এশিয়া / South Asia, চীন / China, এশিয়া / Asia, ওশেনিয়া / Oceania. The code works with any number of regions. |
| English labels | Working labels until IA-06. |
| Logo | Text stand-in until the logo file exists (BRD-06). |
| Region and hub pages | `/opinion` is not built and leads to a 404 page for now (IMP-18). `/latest`, `/topic/<slug>`, `/analysis`, `/regions` and `/regions/<slug>` are built (`spacing-layout-system.md` 7D, 7E, 7F, 7G, 7H). |
