import { z } from 'zod';
import { configurationSchema, featureFlagSchema, localeSchema, trendingTermsSchema, wiredFeatureFlagKeys } from '@fact-lens/contracts';
import { FlagToggle } from '@/components/NewsActions';
import { RateLimitEditor } from '@/components/ConfigParts';
import { LanguageManager } from '@/components/TaxonomyParts';
import { TrendingTermsEditor } from '@/components/TrendingParts';
import { AccessProblem, Badge, Empty, Panel } from '@/components/ui';
import { ApiError, api, getPrincipal, isMfaRequired } from '@/lib/current';
import { formatDateTime } from '@/lib/format';
import { can } from '@/lib/nav';

export const metadata = { title: 'Configuration' };

const wired = new Set<string>(wiredFeatureFlagKeys);

export default async function ConfigPage() {
  const principal = await getPrincipal();
  if (!can(principal, 'config.manage')) {
    return <Empty>You do not have permission to change configuration.</Empty>;
  }
  let flags, locales, trending, values;
  try {
    [flags, locales, values] = await Promise.all([
      api('/config/flags', z.array(featureFlagSchema), { returnTo: '/config' }),
      api('/config/locales', z.array(localeSchema), { returnTo: '/config' }),
      api('/config/values', z.array(configurationSchema), { returnTo: '/config' }),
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
        <p className="text-sm text-muted">
          The public site&apos;s social accounts and contact details are deployment settings, not something edited here. They come from the API&apos;s environment
          (<code>SITE_SOCIAL_FACEBOOK_URL</code>, <code>SITE_SOCIAL_YOUTUBE_URL</code>, <code>SITE_SOCIAL_X_URL</code>, <code>SITE_SOCIAL_INSTAGRAM_URL</code>,{' '}
          <code>SITE_SOCIAL_LINKEDIN_URL</code>, <code>SITE_CONTACT_EMAIL</code>, <code>SITE_CONTACT_PHONE</code>, <code>SITE_CONTACT_ADDRESS</code>), and a
          change needs a new start. A network with no address keeps the site&apos;s default link. A person&apos;s own social links are set under People.
        </p>
      </Panel>
      <section aria-labelledby="flags-h">
      <h2 id="flags-h" className="mb-1 text-sm font-semibold uppercase tracking-wide text-muted">Feature flags</h2>
      <p className="mb-4 text-sm text-muted">Feature flags switch whole modules on or off. Every change needs a reason and is recorded in the audit trail.</p>
      <ul className="space-y-3">
        {flags.map((f) => (
          <li key={f.key} className="rounded-lg border border-line bg-panel p-4">
            <div className="flex items-center justify-between gap-2">
              <code className="font-medium">{f.key}</code>
              <Badge tone={f.enabled ? 'good' : 'neutral'}>{f.enabled ? 'On' : 'Off'}</Badge>
            </div>
            <p className="mt-1 text-sm text-muted">{f.description}</p>
            <p className="text-xs text-muted">Last changed {formatDateTime(f.updatedAt)}</p>
            {wired.has(f.key) ? null : <p className="text-xs text-muted">No feature reads this flag yet. Turning it on changes nothing.</p>}
            <FlagToggle flagKey={f.key} enabled={f.enabled} />
          </li>
        ))}
      </ul>
      </section>
    </div>
  );
}
