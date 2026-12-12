import { socialNetworks } from '@fact-lens/contracts';

const NETWORK_NAMES: Record<(typeof socialNetworks)[number], string> = {
  facebook: 'Facebook', youtube: 'YouTube', x: 'X', instagram: 'Instagram', linkedin: 'LinkedIn',
};

/**
 * What the public site uses right now for its social links and contact details, read from the API's public routes,
 * so it is the live answer and not a copy. They are deployment settings (ADR-029) and are not edited here.
 */
export function SiteInfoPanel({ links, contact }: {
  links: Array<{ network: string; url: string }>;
  contact: { email: string | null; phone: string | null; address: string | null };
}) {
  const urlOf = new Map(links.map((l) => [l.network, l.url]));
  const row = (label: string, value: React.ReactNode, empty: string) => (
    <div key={label} className="grid gap-x-4 gap-y-0.5 py-2 text-sm sm:grid-cols-[9rem_1fr]">
      <dt className="text-muted">{label}</dt>
      <dd className="min-w-0 break-words">{value ?? <span className="text-muted">{empty}</span>}</dd>
    </div>
  );
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">
        This is what the public site shows now. It is set when the server starts, not here, so a wrong address cannot reach the site unnoticed.
        To change something, ask whoever manages the server to update it and restart the API; the site shows it within a minute.
      </p>
      <dl className="divide-y divide-line rounded-lg border border-line px-3">
        {socialNetworks.map((n) => {
          const url = urlOf.get(n);
          return row(NETWORK_NAMES[n], url ? <a href={url} target="_blank" rel="noopener noreferrer" className="text-accent underline">{url}</a> : null, 'Not set: the site links to the network’s front page');
        })}
        {row('Contact email', contact.email, 'Not shown')}
        {row('Contact phone', contact.phone, 'Not shown')}
        {row('Address', contact.address, 'Not shown')}
      </dl>
      <details className="text-sm">
        <summary className="cursor-pointer text-muted">Setting names, for whoever manages the server</summary>
        <p className="mt-2 text-muted">
          <code>SITE_SOCIAL_FACEBOOK_URL</code>, <code>SITE_SOCIAL_YOUTUBE_URL</code>, <code>SITE_SOCIAL_X_URL</code>, <code>SITE_SOCIAL_INSTAGRAM_URL</code>,{' '}
          <code>SITE_SOCIAL_LINKEDIN_URL</code>, <code>SITE_CONTACT_EMAIL</code>, <code>SITE_CONTACT_PHONE</code>, <code>SITE_CONTACT_ADDRESS</code>.
          A social address must be https and on that network&apos;s own domain. A person&apos;s own social links are set under People.
        </p>
      </details>
    </div>
  );
}
