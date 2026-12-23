import Link from 'next/link';
import { notFound } from 'next/navigation';
import { newsDetailSchema, newsPerformanceDetailSchema, performanceSummarySchema } from '@fact-lens/contracts';
import { SourceBars, ViewsChart } from '@/components/PerformanceParts';
import { AccessProblem, Empty, inputClass, Panel, buttonClass } from '@/components/ui';
import { ApiError, api, getPrincipal, isMfaRequired } from '@/lib/current';
import { formatDateTime, pickTitle } from '@/lib/format';
import { can } from '@/lib/nav';
import { changeText, dhakaDay, isDay, lastDays, periodPresets, previousPeriod } from '@/lib/performance';

export async function generateMetadata() {
  return { title: 'News item performance' };
}

type Params = { from?: string; to?: string; locale?: string };

export default async function NewsPerformancePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Params> }) {
  const { id } = await params;
  const raw = await searchParams;
  const here = `/news/${id}/performance`;
  const principal = await getPrincipal();
  if (!can(principal, 'analytics.read')) return <Empty>You do not have permission to see analytics.</Empty>;

  const today = dhakaDay();
  const to = isDay(raw.to) ? raw.to : today;
  const from = isDay(raw.from) ? raw.from : lastDays(30, to).from;
  const back = <Link href={`/news/${id}`} className="text-sm underline">← Back to the news item</Link>;

  let detail, performance;
  try {
    [detail, performance] = await Promise.all([
      api(`/news/${id}`, newsDetailSchema, { returnTo: here }),
      api(`/analytics/news/${id}?${new URLSearchParams({ from, to })}`, newsPerformanceDetailSchema, { returnTo: here }),
    ]);
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) notFound();
    if (err instanceof ApiError && err.status === 403) return <AccessProblem mfaRequired={isMfaRequired(err)} />;
    if (err instanceof ApiError && err.status === 400) {
      return <div className="max-w-4xl space-y-3">{back}<Empty>{`${err.message} `}<Link href={here} className="underline">Show the last 30 days</Link></Empty></div>;
    }
    throw err;
  }

  const locale = performance.locales.find((l) => l.locale === raw.locale) ?? performance.locales[0];
  const titles = Object.fromEntries(detail.translations.map((t) => [t.locale, t.title]));
  const heading = locale && titles[locale.locale] ? { locale: locale.locale, text: titles[locale.locale] } : pickTitle(titles);
  const publishedDay = performance.publishedAt ? dhakaDay(performance.publishedAt) : null;

  // Both comparisons are extras: a failure leaves them out and keeps the page.
  const earlier = previousPeriod({ from, to });
  const rank = locale?.rankInSection;
  const [before, summary] = await Promise.all([
    publishedDay && publishedDay <= earlier.from
      ? api(`/analytics/news/${id}?${new URLSearchParams(earlier)}`, newsPerformanceDetailSchema, { returnTo: here }).catch(() => null)
      : null,
    locale && rank
      ? api(`/analytics/summary?${new URLSearchParams({ from, to, by: 'category', locale: locale.locale })}`, performanceSummarySchema, { returnTo: here }).catch(() => null)
      : null,
  ]);
  const beforeTotal = before?.locales.find((l) => l.locale === locale?.locale)?.total;
  const section = summary?.rows.find((r) => r.key === rank?.section);
  const linkTo = (query: Record<string, string>) => `${here}?${new URLSearchParams(query)}`;
  const chip = (current: boolean) => `rounded-lg border px-2.5 py-1.5 text-sm ${current ? 'border-accent font-semibold' : 'border-line'}`;

  return (
    <div className="max-w-4xl space-y-5">
      <header className="space-y-1">
        {back}
        <h1 className="text-xl font-semibold leading-snug" lang={heading?.locale}>{heading?.text ?? 'Untitled'}</h1>
        <p className="text-sm text-muted">{performance.publishedAt ? `Published ${formatDateTime(performance.publishedAt)}` : 'Not published yet'}</p>
      </header>

      {!performance.publishedAt || !locale ? <Empty>Views are counted once a news item is published.</Empty> : (
        <>
          <div className="flex flex-wrap items-end gap-3">
            <nav aria-label="Period" className="flex gap-1">
              {periodPresets.map((days) => {
                const preset = lastDays(days, today);
                const current = preset.from === from && preset.to === to;
                return <Link key={days} href={linkTo({ ...preset, locale: locale.locale })} aria-current={current ? 'true' : undefined} className={chip(current)}>{days} days</Link>;
              })}
            </nav>
            <form key={`${from}-${to}`} className="flex flex-wrap items-end gap-2">
              <label className="text-sm">From<input type="date" name="from" defaultValue={from} max={today} className={`${inputClass} mt-0.5 block`} /></label>
              <label className="text-sm">To<input type="date" name="to" defaultValue={to} max={today} className={`${inputClass} mt-0.5 block`} /></label>
              <input type="hidden" name="locale" value={locale.locale} />
              <button type="submit" className={buttonClass()}>Apply</button>
            </form>
            {performance.locales.length > 1 ? (
              <nav aria-label="Language" className="ml-auto flex gap-1">
                {performance.locales.map((l) => (
                  <Link key={l.locale} href={linkTo({ from, to, locale: l.locale })} aria-current={l === locale ? 'true' : undefined} className={chip(l === locale)}>{l.locale}</Link>
                ))}
              </nav>
            ) : null}
          </div>

          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Figure label="Views in this period" value={locale.total} />
            <Figure label="Views a day" value={locale.viewsPerDay} />
            <Figure label="Against the period before" value={beforeTotal === undefined ? '—' : changeText(locale.total, beforeTotal)}
              note={beforeTotal === undefined ? 'Not published for all of it' : `${beforeTotal} views then`} />
            <Figure label="All time" value={locale.allTime} />
          </dl>

          {locale.total === 0 ? (
            <Panel title="Views" id="views-h"><Empty>No views in this period. New views are added every hour.</Empty></Panel>
          ) : (
            <>
              <Panel title="Views a day" id="views-h">
                <ViewsChart series={locale.perDay} label={`Views a day, ${from} to ${to}`} />
              </Panel>
              <Panel title="Where readers came from" id="sources-h"><SourceBars sources={locale.sources} /></Panel>
              {rank ? (
                <Panel title="In its section" id="rank-h">
                  <p className="text-sm">
                    Place <strong>{rank.rank}</strong> of {rank.of} in {section?.label ?? rank.section}.
                    {section ? ` The section averages ${section.viewsPerNews} views a news item in this period.` : ''}
                  </p>
                </Panel>
              ) : null}
            </>
          )}
          <p className="text-xs text-muted">A view is the first view of this news item, in a language, by a session in 24 hours. Days are Dhaka days.</p>
        </>
      )}
    </div>
  );
}

function Figure({ label, value, note }: { label: string; value: number | string; note?: string }) {
  return (
    <div className="rounded-xl border border-line bg-panel p-3">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="mt-1 text-2xl font-semibold tabular-nums">{value}</dd>
      {note ? <dd className="text-xs text-muted">{note}</dd> : null}
    </div>
  );
}
