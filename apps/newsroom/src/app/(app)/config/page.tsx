import { z } from 'zod';
import { configurationSchema, featureFlagSchema, localeSchema, trendingTermsSchema, wiredFeatureFlagKeys } from '@fact-lens/contracts';
import { FlagToggle } from '@/components/NewsActions';
import { RateLimitEditor } from '@/components/ConfigParts';
import { SiteInfoPanel } from '@/components/SiteInfoPanel';
import { LanguageManager } from '@/components/TaxonomyParts';
import { TrendingTermsEditor } from '@/components/TrendingParts';
import { AccessProblem, Badge, Empty, Panel } from '@/components/ui';
import { ApiError, api, getPrincipal, isMfaRequired } from '@/lib/current';
import { flagTitle } from '@/lib/config';
import { formatDateTime } from '@/lib/format';
import { can } from '@/lib/nav';

export const metadata = { title: 'Configuration' };

const wired = new Set<string>(wiredFeatureFlagKeys);

/** Only an API answer is softened; a redirect to sign-in (thrown by api) must pass through. */
const softFail = (err: unknown) => {
  if (err instanceof ApiError) return null;
  throw err;
};

export default async function ConfigPage() {
  const principal = await getPrincipal();
  if (!can(principal, 'config.manage')) {
    return <Empty>You do not have permission to change configuration.</Empty>;
  }
  let flags, locales, trending, values, siteLinks, siteContact;
  try {
    [flags, locales, values] = await Promise.all([
      api('/config/flags', z.array(featureFlagSchema), { returnTo: '/config' }),
      api('/config/locales', z.array(localeSchema), { returnTo: '/config' }),
      api('/config/values', z.array(configurationSchema), { returnTo: '/config' }),
    ]);
    // The live answer the public site gets. A failure here must not hide the rest of the page.
    [siteLinks, siteContact] = await Promise.all([
      api('/public/site/social-links', z.object({ links: z.array(z.object({ network: z.string(), url: z.string() })) }), { returnTo: '/config' }).catch(softFail),
      api('/public/site/contact', z.object({ email: z.string().nullable(), phone: z.string().nullable(), address: z.string().nullable() }), { returnTo: '/config' }).catch(softFail),
    ]);
    const activeLocales = locales.filter((locale) => locale.active);
    trending = await Promise.all(activeLocales.map(async (locale) => ({
      locale,
      data: await api(`/trending-searches/${locale.code}`, trendingTermsSchema, { returnTo: '/config' }),
    })));
  } catch (err) {
    if (err instanceof ApiError && err.status === 403) return <AccessProblem mfaRequired={isMfaRequired(err)} />;
    throw err;
  }
  const working = flags.filter((f) => wired.has(f.key));
  const notWired = flags.filter((f) => !wired.has(f.key));
  const flagCard = (f: (typeof flags)[number]) => (
    <li key={f.key} className="rounded-lg border border-line bg-panel p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-medium">{flagTitle(f.key)}</span>
        <Badge tone={f.enabled ? 'good' : 'neutral'}>{f.enabled ? 'On' : 'Off'}</Badge>
      </div>
      <p className="mt-1 text-sm text-muted">{f.description}</p>
      <p className="text-xs text-muted"><code>{f.key}</code> · last changed {formatDateTime(f.updatedAt)}</p>
      <FlagToggle flagKey={f.key} enabled={f.enabled} />
    </li>
  );
  return (
    <div className="max-w-3xl space-y-6">
      <h1 className="text-xl font-semibold">Configuration</h1>
      <Panel title="Languages" id="languages-h">
        <p className="mb-3 text-sm text-muted">The languages the site can be published in. A new language can be used straight away for names of sections and tags and for news translations; the public site needs its own interface text added separately.</p>
        <LanguageManager locales={locales} />
      </Panel>
      <Panel title="Trending searches" id="trending-h">
        <div className="space-y-5">
          {trending.map(({ locale, data }) => <TrendingTermsEditor key={locale.code} locale={locale.code} label={locale.displayName} initialTerms={data.terms} />)}
        </div>
      </Panel>
      <Panel title="Limits" id="limits-h">
        <p className="mb-3 text-sm text-muted">
          How many requests one address or account may make in a window. A change applies from the next request. Every change needs a reason and is recorded in the audit trail.
          The AI budgets are not listed: the AI gateway does not read them yet.
        </p>
        <ul className="space-y-3">
          {values.filter((v) => v.key.startsWith('rate_limit.')).map((v) => {
            const value = v.value as { limit: number; windowSeconds: number };
            return (
              <RateLimitEditor key={v.key} configKey={v.key} version={v.version} limit={value.limit} windowSeconds={value.windowSeconds} />
            );
          })}
        </ul>
      </Panel>
      <Panel title="Site social links and contact" id="site-h">
        {siteLinks && siteContact ? <SiteInfoPanel links={siteLinks.links} contact={siteContact} /> : <Empty>The site&apos;s current links could not be read. They are set in the API&apos;s environment, not here.</Empty>}
      </Panel>
      <section aria-labelledby="flags-h">
        <h2 id="flags-h" className="mb-1 text-sm font-semibold uppercase tracking-wide text-muted">Feature flags</h2>
        <p className="mb-4 text-sm text-muted">Feature flags switch whole modules on or off. Every change needs a reason and is recorded in the audit trail.</p>
        <ul className="space-y-3">{working.map(flagCard)}</ul>
        {notWired.length > 0 ? (
          <details className="mt-4 rounded-lg border border-line">
            <summary className="cursor-pointer px-4 py-3 text-sm font-medium">Not connected yet ({notWired.length})</summary>
            <p className="px-4 text-sm text-muted">Nothing reads these flags yet, so turning one on changes nothing. They are listed so the plan stays visible.</p>
            <ul className="space-y-3 p-4">{notWired.map(flagCard)}</ul>
          </details>
        ) : null}
      </section>
    </div>
  );
}
