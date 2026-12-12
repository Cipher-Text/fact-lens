/** Plain names for the limits the configuration screen lists. The API decides which keys may be edited. */
const LIMIT_LABELS: Record<string, string> = {
  'rate_limit.login': 'Sign-in attempts from one address',
  'rate_limit.search': 'Search requests from one address',
  'rate_limit.upload': 'Uploads from one account',
  'rate_limit.news_view_beacon': 'Article view counts from one address',
  'rate_limit.card_generation': 'Card requests from one account',
  'rate_limit.ad_redirect': 'Ad clicks from one address',
  'rate_limit.ingestion': 'Feed fetches',
  'rate_limit.newsletter_subscribe': 'Newsletter sign-ups from one address',
  'rate_limit.ai': 'Writing-help requests from one account',
};

/** A limit's name for people; an unknown key is shown as it is. */
export const limitLabel = (key: string) => LIMIT_LABELS[key] ?? key;

/** A time window in the unit a person would say: 60 is "minute", 300 is "5 minutes", 90 is "90 seconds". */
export function formatWindow(seconds: number): string {
  const unit = (size: number, name: string) => (seconds % size === 0 ? `${seconds / size === 1 ? '' : `${seconds / size} `}${name}${seconds / size === 1 ? '' : 's'}` : null);
  return unit(86400, 'day') ?? unit(3600, 'hour') ?? unit(60, 'minute') ?? `${seconds} second${seconds === 1 ? '' : 's'}`;
}

/** "10 requests every 5 minutes", or "30 requests a minute" when the window is one unit. */
export function describeLimit(limit: number, windowSeconds: number): string {
  const window = formatWindow(windowSeconds);
  const single = /^[a-z]+$/.test(window);
  return `${limit} ${limit === 1 ? 'request' : 'requests'} ${single ? `${window === 'hour' ? 'an' : 'a'} ${window}` : `every ${window}`}`;
}

/** What the screen tells an editor beside a limit, when the limit has a floor. */
export const LIMIT_HINTS: Record<string, string> = {
  'rate_limit.login': 'This one can be tightened but not loosened past 20 attempts a minute; a higher setting is refused.',
};

/** A feature flag's title for people. The key stays visible beside it, because it is what the audit trail records. */
const FLAG_TITLES: Record<string, string> = {
  'ads.redirect': 'Ad click redirect',
  'ads.serving': 'Ads on the public site',
  'ai.assist': 'Writing help (Gemini)',
  'ai.rewrite': 'Rewrite of imported articles',
  'analytics.ga4': 'Google Analytics',
  'analytics.news_views': 'View counts and Most read',
  'analytics.story_views': 'Story view counts (older name)',
  'cards.generation': 'Photocard generation',
  'distribution.facebook': 'Post cards to Facebook',
  'ingestion.rss': 'RSS feed fetching',
  'ingestion.telegram': 'Telegram ingestion',
  'newsletter.subscribe': 'Newsletter sign-up',
};
export const flagTitle = (key: string) => FLAG_TITLES[key] ?? key;
