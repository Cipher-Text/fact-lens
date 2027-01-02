import Link from 'next/link';
import { notFound } from 'next/navigation';
import { z } from 'zod';
import {
  assignmentSchema, attachedSourceSchema, categorySchema, commentSchema, taxonomyRegionSchema, contributorSchema, deskSchema, localeSchema,
  newsDetailSchema, newsPerformanceDetailSchema, scheduleListSchema, timelineEntrySchema, generatedCardListItemSchema,
} from '@fact-lens/contracts';
import { RichBody } from '@/components/RichBody';
import { ScheduleControls } from '@/components/ScheduleControls';
import { CommentBox, CorrectionForm, MetaForm, NewPersonForm, ReviseForm, ResolveButton, NewsRegionPicker, NewsTagPicker, TransitionPanel, TranslationEditor } from '@/components';
import { SourceParts } from '@/components/SourceParts';
import { LeadImagePicker } from '@/components/LeadImagePicker';
import { AssignmentParts } from '@/components/AssignmentParts';
import { RelatedPicker } from '@/components/RelatedParts';
import { StickyHeader } from '@/components/StickyHeader';
import { Tabs } from '@/components/Tabs';
import { Badge, Empty, Panel, StatusBadge, WorkflowSteps } from '@/components/ui';
import { ApiError, api, getPrincipal, staffNamer } from '@/lib/current';
import { formatDateTime, pickTitle } from '@/lib/format';
import { editorNote } from '@/lib/history';
import { can } from '@/lib/nav';
import type { RelatedPick } from '@/lib/related';

/** A Latin-letter slug already used by another language of this news, so a new one can match it. */
const latinSlugOf = (translations: Array<{ locale: string; slug: string }>, locale: string) =>
  translations.find((t) => t.locale !== locale && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(t.slug))?.slug ?? null;

export async function generateMetadata() {
  return { title: 'News item' };
}

async function load<T>(promise: Promise<T>): Promise<T> {
  try {
    return await promise;
  } catch (err) {
    if (err instanceof ApiError && (err.status === 404 || err.status === 400)) notFound();
    throw err;
  }
}

export default async function NewsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const here = `/news/${id}`;
  const principal = await getPrincipal();
  const [detail, comments, timeline, sources, assignments, desks, categories, regions, locales, people, cards] = await Promise.all([
    load(api(`/news/${id}`, newsDetailSchema, { returnTo: here })),
    api(`/news/${id}/comments`, z.array(commentSchema.extend({ resolvedBy: z.string().nullable().optional() })), { returnTo: here }),
    api(`/news/${id}/timeline`, z.array(timelineEntrySchema), { returnTo: here }),
    api(`/news/${id}/sources`, z.array(attachedSourceSchema), { returnTo: here }),
    api(`/news/${id}/assignments`, z.array(assignmentSchema), { returnTo: here }),
    api('/reference/desks', z.array(deskSchema), { returnTo: here }),
    api('/reference/categories', z.array(categorySchema), { returnTo: here }),
    api('/reference/regions', z.array(taxonomyRegionSchema), { returnTo: here }),
    api('/reference/locales', z.array(localeSchema), { returnTo: here }),
    api('/contributors', z.array(contributorSchema), { returnTo: here }),
    api(`/news/${id}/cards`, z.array(generatedCardListItemSchema), { returnTo: here }),
  ]);

  const listSchema = z.object({ items: z.array(z.object({ id: z.string(), titles: z.record(z.string(), z.string()).default({}) })) });
  const [related, published, updated, corrected] = await Promise.all([
    api(`/news/${id}/related`, z.array(z.object({ newsId: z.string(), position: z.number(), title: z.string().nullable() })), { returnTo: here }),
    api('/news?status=PUBLISHED&limit=100', listSchema, { returnTo: here }),
    api('/news?status=UPDATED&limit=100', listSchema, { returnTo: here }),
    api('/news?status=CORRECTED&limit=100', listSchema, { returnTo: here }),
  ]);
  const candidateLists = [published, updated, corrected];
  const candidateMap = new Map(candidateLists.flatMap((list) => list.items.map((item) => [item.id, { id: item.id, title: item.titles.en ?? Object.values(item.titles)[0] ?? 'Untitled news item' }] as const)));
  const candidates = [...candidateMap.values()];
  const relatedPicks = related as RelatedPick[];

  const nameOf = await staffNamer([detail.revision.changedBy, ...comments.map((c) => c.author)], here);
  const { news, revision, translations, editable } = detail;
  const note = editorNote(news.status, revision, timeline);
  // The performance of a news item that has been live. A failure here must not break the page.
  const performance = can(principal, 'analytics.read') && news.publishedAt
    ? await api(`/analytics/news/${id}`, newsPerformanceDetailSchema, { returnTo: here }).catch(() => null)
    : null;
  // Only a READY or SCHEDULED item can have a waiting or failed schedule. A failure here must not break the page.
  const schedules = news.status === 'SCHEDULED' || news.status === 'READY'
    ? await api(`/news/schedules?newsId=${id}`, scheduleListSchema, { returnTo: here }).catch(() => null)
    : null;
  const views = performance?.locales.reduce((sum, l) => sum + l.allTime, 0);
  const heading = pickTitle(Object.fromEntries(translations.map((t) => [t.locale, t.title])));
  const canEdit = can(principal, 'news.edit') && editable && news.status !== 'ARCHIVED';
  const have = new Set(translations.map((t) => t.locale));
  // A new language is translated from the first text of the item.
  const first = translations[0];
  const firstText = first
    ? { locale: first.locale, localeName: locales.find((l) => l.code === first.locale)?.displayName ?? first.locale, title: first.title, dek: first.dek,
        seoTitle: first.seoTitle, seoDescription: first.seoDescription, body: first.body }
    : null;
  const missing = locales.filter((l) => !have.has(l.code));
  const regionName = (r: (typeof regions)[number]) => r.labels.find((l) => l.locale === 'en')?.name ?? r.labels[0]?.name ?? r.key;
  const sectionName = (c: (typeof categories)[number]) => c.labels.find((l) => l.locale === 'en')?.name ?? c.key;

  return (
    <div>
      {/* On wide screens the header stays in view, so the state of the item and its title are never scrolled away while editing. */}
      <StickyHeader className="-mx-4 mb-5 border-b border-line bg-bg/95 px-4 py-3 backdrop-blur lg:-mx-8 lg:px-8">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={news.status} />
          <Badge>{`Revision ${revision.revisionNo}`}</Badge>
          <Badge tone={editable ? 'info' : 'neutral'}>{editable ? 'Open for editing' : 'Locked'}</Badge>
          {detail.openCommentCount > 0 ? <Badge tone="warn">{`${detail.openCommentCount} open comment${detail.openCommentCount === 1 ? '' : 's'}`}</Badge> : null}
          <span className="ml-auto flex gap-3 text-sm">
            <a href="#next-h" className="hidden underline lg:inline">Workflow</a>
            {can(principal, 'analytics.read') && news.publishedAt ? (
              <Link href={`/news/${id}/performance`} className="underline">{views === undefined ? 'Performance' : `Performance · ${views} view${views === 1 ? '' : 's'}`}</Link>
            ) : null}
            <Link href={`/news/${id}/cards`} className="underline">{cards.length === 0 ? 'Cards' : `Cards · ${cards.length}`}</Link>
            <Link href={`/news/${id}/history`} className="underline">History</Link>
          </span>
        </div>
        <h1 className="mt-1.5 text-xl font-semibold leading-snug lg:line-clamp-2" lang={heading?.locale}>{heading?.text ?? 'Untitled'}</h1>
        <p className="text-sm text-muted">Revision opened {formatDateTime(revision.createdAt)} · last changed by {nameOf(revision.changedBy)}</p>
        {schedules?.upcoming.map((s) => (
          <div key={s.scheduleId} className="mt-1 flex flex-wrap items-baseline gap-x-2 text-sm">
            <p><span className="font-medium">Publishes:</span> {formatDateTime(s.scheduledFor)} · <Link href="/calendar" className="underline">Calendar</Link></p>
            <ScheduleControls entry={s} />
          </div>
        ))}
        {schedules?.failed.map((s) => (
          <p key={s.scheduleId} role="alert" className="mt-1 text-sm text-danger lg:line-clamp-2" title={s.failureReason ?? undefined}>
            <span className="font-medium">Scheduled publish failed ({formatDateTime(s.scheduledFor)}):</span> {s.failureReason}
          </p>
        ))}
        {note ? <p className="mt-1 text-sm lg:line-clamp-2" title={note.text}><span className="font-medium">{note.label}:</span> {note.text}</p> : null}
      </StickyHeader>

      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-6">
          {translations.map((t) => (
            <Panel key={t.id} title={`${locales.find((l) => l.code === t.locale)?.displayName ?? t.locale} text`} id={`t-${t.locale}`}
              actions={<span className="text-xs text-muted">v{t.version} · {t.translationStatus.replace('_', ' ')}</span>}>
              {canEdit ? (
                <TranslationEditor newsId={id} tagIds={detail.tags.map((x) => x.id)} siblingSlug={latinSlugOf(translations, t.locale)} translation={{
                  locale: t.locale, localeName: locales.find((l) => l.code === t.locale)?.displayName ?? t.locale, title: t.title, dek: t.dek, slug: t.slug,
                  seoTitle: t.seoTitle, seoDescription: t.seoDescription, body: t.body, version: t.version,
                  readingMinutesOverride: t.readingMinutesOverride, readingMinutesAuto: t.readingMinutesAuto,
                }} />
              ) : (
                <article lang={t.locale} className="space-y-2">
                  <h3 className="text-lg font-semibold">{t.title}</h3>
                  {t.dek ? <p className="text-muted">{t.dek}</p> : null}
                  <p className="text-xs text-muted">Slug: {t.slug}</p>
                  <RichBody body={t.body} lang={t.locale} />
                </article>
              )}
            </Panel>
          ))}
          {canEdit && missing.length > 0 ? (
            <Panel title="Add another language" id="add-lang">
              <div className="space-y-3">
                {missing.map((l) => (
                  <details key={l.code}>
                    <summary className="cursor-pointer text-sm font-medium">{l.displayName}</summary>
                    <div className="mt-3">
                      <TranslationEditor newsId={id} tagIds={detail.tags.map((x) => x.id)} siblingSlug={latinSlugOf(translations, l.code)} source={firstText} translation={{ locale: l.code, localeName: l.displayName, title: '', dek: null, slug: '', seoTitle: null, seoDescription: null, body: { type: 'doc', content: [] }, version: null }} />
                    </div>
                  </details>
                ))}
              </div>
            </Panel>
          ) : null}
        </div>

        <div className="space-y-6">
          <Panel title="Workflow" id="next-h">
            <WorkflowSteps status={news.status} />
            <TransitionPanel newsId={id} transitions={detail.transitions} />
          </Panel>

          {news.status === 'PUBLISHED' && can(principal, 'news.edit') ? <Panel title="Change a published news item" id="revise-h"><ReviseForm newsId={id} /></Panel> : null}
          {news.status === 'PUBLISHED' && can(principal, 'news.correct') ? <Panel title="Record a correction" id="correct-h"><CorrectionForm newsId={id} locales={translations.map((t) => t.locale)} /></Panel> : null}

          <Tabs label="News item details" tabs={[
            { id: 'details', label: 'Details', content: (
              <>
                <h2 id="meta-h" className="sr-only">Details</h2>
            <p className="mb-3 text-sm text-muted">
              Public address: <code>/story/&lt;slug&gt;-{news.shortId}</code>. The id stays the same in every language and when the slug changes.
            </p>
            {can(principal, 'news.edit') && news.status !== 'ARCHIVED' ? (
              <div className="space-y-3">
                <LeadImagePicker newsId={id} imageId={detail.media.find((m) => m.role === 'lead')?.id ?? null} />
                <MetaForm newsId={id} deskId={news.deskId} categoryId={news.categoryId} categoryIds={news.categoryIds} format={news.format}
                  desks={desks.map((d) => ({ id: d.id, name: d.name }))} categories={categories.map((c) => ({ id: c.id, name: sectionName(c), parentId: c.parentId }))}
                  contributors={detail.contributors.map((c) => ({ id: c.contributor.id, name: c.contributor.displayName, role: c.role }))}
                  people={people.map((p) => ({ id: p.id, name: p.displayName }))} />
                <NewsRegionPicker newsId={id} regions={regions.map((r) => ({ id: r.id, name: regionName(r) }))} chosen={detail.regions.map((r) => r.id)} />
                <NewsTagPicker newsId={id} tags={detail.tags} locales={locales} />
                <RelatedPicker newsId={id} picks={relatedPicks} candidates={candidates} />
                {candidateLists.some((list) => list.items.length >= 100) ? <p className="text-xs text-muted">Search covers only the newest items in each status.</p> : null}
                <NewPersonForm />
              </div>
            ) : (
              <dl className="space-y-1 text-sm">
                <div><dt className="inline text-muted">Desk: </dt><dd className="inline">{desks.find((d) => d.id === news.deskId)?.name ?? '—'}</dd></div>
                <div><dt className="inline text-muted">Tags: </dt><dd className="inline">{detail.tags.map((t) => t.labels.find((l) => l.locale === 'en')?.name ?? t.key).join(', ') || '—'}</dd></div>
                <div><dt className="inline text-muted">Credits: </dt><dd className="inline">{detail.contributors.map((c) => `${c.contributor.displayName} (${c.role})`).join(', ') || '—'}</dd></div>
              </dl>
            )}
              </>
            ) },
            { id: 'comments', label: 'Comments', badge: detail.openCommentCount > 0 ? detail.openCommentCount : comments.filter((c) => !c.parentId).length, attention: detail.openCommentCount > 0, content: (
              <>
                <h2 id="comments-h" className="sr-only">Comments</h2>
            <ul className="mb-3 space-y-3 text-sm">
              {comments.filter((c) => !c.parentId).map((c) => (
                <li key={c.id} className={c.status === 'resolved' ? 'opacity-60' : undefined}>
                  <div><span className="font-medium">{nameOf(c.author)}</span> <span className="text-muted">{formatDateTime(c.createdAt)}</span> {c.status === 'resolved' ? <Badge tone="good">Resolved</Badge> : null}</div>
                  <p className="whitespace-pre-line">{c.body}</p>
                  <ul className="mt-1 space-y-1 border-l border-line pl-3">
                    {comments.filter((r) => r.parentId === c.id).map((r) => <li key={r.id}><span className="font-medium">{nameOf(r.author)}</span>: {r.body}</li>)}
                  </ul>
                  <ResolveButton commentId={c.id} resolved={c.status === 'resolved'} />
                </li>
              ))}
              {comments.length === 0 ? <li><Empty>No comments.</Empty></li> : null}
            </ul>
            <CommentBox newsId={id} />
              </>
            ) },
            { id: 'sources', label: 'Sources', badge: sources.length, content: (
              <>
                <h2 id="sources-h" className="sr-only">Sources</h2>
            <SourceParts newsId={id} sources={sources} canEdit={can(principal, 'news.edit')} canReview={can(principal, 'news.review')} />
              </>
            ) },
            { id: 'assignments', label: 'Assignments', badge: assignments.length, content: (
              <>
                <h2 id="assign-h" className="sr-only">Assignments</h2>
            <AssignmentParts newsId={id} assignments={assignments} canCreate={can(principal, 'news.edit')} />
              </>
            ) },
          ]} />
        </div>
      </div>
    </div>
  );
}
