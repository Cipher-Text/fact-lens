import Link from 'next/link';
import { z } from 'zod';
import {
  categorySchema, localeSchema, newsFormats, newsPerformanceListSchema, performanceGroups, performanceOverviewSchema, performanceQuerySchema,
  performanceSummaryQuerySchema, performanceSummarySchema, taxonomyRegionSchema,
} from '@fact-lens/contracts';
import { AnalyticsFilters } from '@/components/AnalyticsFilters';
import { SourceBars, ViewsChart } from '@/components/PerformanceParts';
import { AccessProblem, Empty, Panel } from '@/components/ui';
import { ApiError, api, getPrincipal, isMfaRequired } from '@/lib/current';
import { formatLabel } from '@/lib/format';
import { can } from '@/lib/nav';
import { changeText, dhakaDay, lastDays, periodPresets } from '@/lib/performance';

export const metadata = { title: 'Analytics' };

type Params = Record<string, string | undefined>;

const LIST_SIZE = 10;
const groupNames: Record<(typeof performanceGroups)[number], string> = {
  category: 'Section', region: 'Region', format: 'Format', author: 'Author', locale: 'Language',
};
const number = new Intl.NumberFormat('en-GB');

/** Keeps only the filters that have a value, in a query string. */
const queryOf = (params: Record<string, string | number | undefined>) =>
  new URLSearchParams(Object.entries(params).filter((e): e is [string, string | number] => e[1] !== undefined && e[1] !== '').map(([k, v]) => [k, String(v)])).toString();

const chip = (on: boolean) => `rounded-lg border px-3 py-1.5 text-sm ${on ? 'border-accent bg-accent text-accent-fg' : 'border-line bg-panel'}`;

function Figure({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="rounded-lg border border-line bg-panel p-3">
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p>
      <p className="text-xs text-muted">{note ?? ' '}</p>
    </div>
  );
}

/** A thin bar showing a value against the largest in its list. */
function Bar({ value, max }: { value: number; max: number }) {
  return (
    <span aria-hidden className="block h-1.5 rounded bg-line">
      <span className="block h-1.5 rounded bg-accent" style={{ width: `${max > 0 ? Math.round((value / max) * 100) : 0}%` }} />
    </span>
  );
}

export default async function AnalyticsPage({ searchParams }: { searchParams: Promise<Params> }) {
  const raw = await searchParams;
  const principal = await getPrincipal();
  if (!can(principal, 'analytics.read')) return <Empty>You do not have permission to see analytics.</Empty>;

  const problem = (message: string) => (
    <div className="max-w-4xl space-y-3">
      <h1 className="text-xl font-semibold">Analytics</h1>
      <Empty>{`${message} `}<Link href="/analytics" className="underline">Start again</Link></Empty>
    </div>
  );
  const parsed = performanceQuerySchema.safeParse({ ...raw, limit: LIST_SIZE });
  if (!parsed.success) return problem(`That filter is not valid: ${parsed.error.issues.map((i) => `${i.path.join('.')} ${i.message}`).join('; ')}.`);
  const q = parsed.data;
  const by = performanceSummaryQuerySchema.shape.by.safeParse(raw.by).data ?? 'category';
  const here = `/analytics?${queryOf(raw)}`;
  const filters = { from: q.from, to: q.to, locale: q.locale, category: q.category, region: q.region, format: q.format };

  let data;
  try {
    data = await Promise.all([
      api(`/analytics/overview?${queryOf(filters)}`, performanceOverviewSchema, { returnTo: here }),
      api(`/analytics/news?${queryOf({ ...filters, metric: q.metric, order: q.order, minAgeDays: q.minAgeDays, limit: q.limit, offset: q.offset })}`, newsPerformanceListSchema, { returnTo: here }),
      api(`/analytics/summary?${queryOf({ ...filters, by })}`, performanceSummarySchema, { returnTo: here }),
      api('/reference/locales', z.array(localeSchema), { returnTo: here }),
      api('/reference/categories', z.array(categorySchema), { returnTo: here }),
      api('/reference/regions', z.array(taxonomyRegionSchema), { returnTo: here }),
    ]);
  } catch (err) {
    if (err instanceof ApiError && err.status === 403) return <AccessProblem mfaRequired={isMfaRequired(err)} />;
    if (err instanceof ApiError && err.status === 400) return problem(err.message);
    throw err;
  }
  const [now, list, summary, locales, categories, regions] = data;

  const pick = <T extends { locale: string }>(labels: T[]) => labels.find((l) => l.locale === 'en') ?? labels[0];
  const sections = categories.map((c) => ({ key: c.key, value: pick(c.labels)?.slug ?? c.key, label: pick(c.labels)?.name ?? c.key }));
  const places = regions.map((r) => ({ key: r.key, value: pick(r.labels)?.slug ?? r.key, label: pick(r.labels)?.name ?? r.key }));

  const link = (change: Record<string, string | number | undefined>) => `/analytics?${queryOf({ ...raw, offset: undefined, ...change })}`;
  const today = dhakaDay();
  const narrowed = Boolean(q.locale || q.category || q.region || q.format);
  const sourceTotal = Object.values(now.sources).reduce((a, b) => a + b, 0);
  const listMax = Math.max(0, ...list.items.map((i) => i.views));
  const groupMax = Math.max(0, ...summary.rows.map((r) => r.views));
  const nothingRead = now.views === 0;

  /** Where a row of the breakdown leads: the whole page, narrowed to it. Authors have no filter. */
  const narrowTo = (key: string) => {
    if (by === 'category') return link({ category: sections.find((s) => s.key === key)?.value });
    if (by === 'region') return link({ region: places.find((p) => p.key === key)?.value });
    if (by === 'format') return link({ format: key });
    if (by === 'locale') return link({ locale: key });
    return null;
  };

  return (
    <div className="max-w-5xl space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-semibold">Analytics</h1>
          <p className="text-xs text-muted">{now.from} to {now.to}, Dhaka days. Updated hourly.</p>
        </div>
        <nav aria-label="Period" className="flex gap-2">
          {periodPresets.map((days) => {
            const p = lastDays(days, today);
            return <Link key={days} href={link({ from: p.from, to: p.to })} aria-current={now.from === p.from && now.to === p.to ? 'page' : undefined} className={chip(now.from === p.from && now.to === p.to)}>{days} days</Link>;
          })}
        </nav>
      </header>

      {!now.counting ? (
        <p role="status" className="rounded-lg border border-danger px-3 py-2 text-sm">
          View counting is off, so reading is not being recorded.{' '}
          {can(principal, 'config.manage') ? <Link href="/config" className="underline">Turn it on in Configuration</Link> : 'An administrator can turn it on in Configuration.'}
        </p>
      ) : null}

      <details open={narrowed} className="rounded-lg border border-line bg-panel p-3">
        <summary className="cursor-pointer text-sm font-medium">Filters{narrowed ? ' (on)' : ''}</summary>
        <div className="mt-3 space-y-2">
          <AnalyticsFilters values={{ ...raw, from: now.from, to: now.to }} selects={[
            { name: 'locale', label: 'Language', all: 'All', options: locales.map((l) => ({ value: l.code, label: l.displayName })) },
            { name: 'category', label: 'Section', all: 'All', options: sections },
            { name: 'region', label: 'Region', all: 'All', options: places },
            { name: 'format', label: 'Format', all: 'All', options: newsFormats.map((f) => ({ value: f, label: formatLabel(f) })) },
          ]} />
          {narrowed ? <Link href={`/analytics?${queryOf({ from: q.from, to: q.to, by })}`} className="text-sm underline">Clear filters</Link> : null}
        </div>
      </details>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Figure label="Views" value={number.format(now.views)} note={`${changeText(now.views, now.previousViews)} on the period before`} />
        <Figure label="Stories published" value={number.format(now.published)} note={`${changeText(now.published, now.previousPublished)} on the period before`} />
        <Figure label="Views per story read" value={now.read ? number.format(Math.round(now.views / now.read)) : '–'} note={`${number.format(now.read)} ${now.read === 1 ? 'story' : 'stories'} read`} />
        <Figure label="From search" value={sourceTotal ? `${Math.round((now.sources.search / sourceTotal) * 100)}%` : '–'} />
      </div>

      <Panel title="Views per day" id="trend-h">
        {nothingRead ? <Empty>No views in this period.</Empty> : <ViewsChart series={now.perDay} label={`Views per day, ${now.from} to ${now.to}`} />}
      </Panel>

      <div className="grid gap-4 lg:grid-cols-[1fr_20rem]">
        <Panel title="Stories" id="list-h" actions={(
          <span className="flex gap-2">
            <Link href={link({ order: undefined, minAgeDays: undefined })} aria-current={q.order === 'desc' ? 'true' : undefined} className={chip(q.order === 'desc')}>Most read</Link>
            <Link href={link({ order: 'asc', minAgeDays: raw.minAgeDays ?? '14' })} aria-current={q.order === 'asc' ? 'true' : undefined} className={chip(q.order === 'asc')}>Least read</Link>
          </span>
        )}>
          {q.order === 'asc' ? <p className="mb-2 text-xs text-muted">News at least {q.minAgeDays} days old, including news nobody read.</p> : null}
          {list.items.length === 0 || (q.order === 'desc' && nothingRead) ? (
            <Empty>{list.items.length === 0 ? 'No live news matches.' : 'Nothing was read in this period.'}</Empty>
          ) : (
            <ol start={q.offset + 1} className="divide-y divide-line">
              {list.items.map((n, i) => (
                <li key={`${n.newsId}-${n.locale}`} className="flex gap-3 py-2">
                  <span className="w-6 shrink-0 text-right text-sm tabular-nums text-muted">{q.offset + i + 1}</span>
                  <span className="min-w-0 flex-1 space-y-1">
                    <Link href={`/news/${n.newsId}/performance`} lang={n.locale} className="block truncate text-sm font-medium hover:underline">{n.title}</Link>
                    <Bar value={n.views} max={listMax} />
                  </span>
                  <span className="shrink-0 text-sm tabular-nums">{number.format(n.views)}</span>
                </li>
              ))}
            </ol>
          )}
          <div className="mt-2 flex justify-end gap-3 text-sm">
            {q.offset > 0 ? <Link href={link({ offset: Math.max(0, q.offset - q.limit) || undefined })} className="underline">Previous</Link> : null}
            {list.more && !(q.order === 'desc' && nothingRead) ? <Link href={link({ offset: q.offset + q.limit })} className="underline">Next</Link> : null}
          </div>
        </Panel>

        <Panel title="Where readers come from" id="sources-h">
          <SourceBars sources={now.sources} />
        </Panel>
      </div>

      <Panel title={`By ${groupNames[by].toLowerCase()}`} id="summary-h">
        <nav aria-label="Group by" className="mb-3 flex flex-wrap gap-2">
          {performanceGroups.map((g) => <Link key={g} href={link({ by: g })} aria-current={g === by ? 'true' : undefined} className={chip(g === by)}>{groupNames[g]}</Link>)}
        </nav>
        {summary.rows.length === 0 ? <Empty>No live news in this period.</Empty> : (
          <ul className="space-y-1">
            {summary.rows.map((r) => {
              const href = narrowTo(r.key);
              const label = by === 'format' ? formatLabel(r.label as (typeof newsFormats)[number]) : by === 'locale' ? (locales.find((l) => l.code === r.key)?.displayName ?? r.label) : r.label;
              const row = (
                <span className="grid grid-cols-[minmax(0,12rem)_1fr_auto] items-center gap-3 text-sm">
                  <span className="truncate">{label}</span>
                  <Bar value={r.views} max={groupMax} />
                  <span className="text-right tabular-nums">{number.format(r.views)} <span className="text-xs text-muted">· {number.format(r.news)} stories</span></span>
                </span>
              );
              return <li key={r.key}>{href ? <Link href={href} className="block rounded px-1 py-1 hover:bg-accent/10">{row}</Link> : <span className="block px-1 py-1">{row}</span>}</li>;
            })}
          </ul>
        )}
        <p className="mt-2 text-xs text-muted">A story counts in every section and region it has, so groups can add up to more than the total.</p>
      </Panel>

      <p className="text-xs text-muted">A view is the first view of a story, in a language, by a session in 24 hours.</p>
    </div>
  );
}
