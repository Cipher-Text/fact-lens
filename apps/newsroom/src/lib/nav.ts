import { editorialCapabilities, type Capability, type Principal } from '@fact-lens/contracts';

export const navGroups = ['Newsroom', 'Library', 'Insights', 'Admin'] as const;
export type NavGroup = (typeof navGroups)[number];

export interface NavItem {
  href: string;
  label: string;
  /** The heading the item sits under in the menu. */
  group: NavGroup;
  /** Visible when the person holds any of these. Hiding is a convenience: the API is what enforces. */
  anyOf: readonly Capability[];
}

export const navItems: readonly NavItem[] = [
  { href: '/', label: 'Desk queue', group: 'Newsroom', anyOf: editorialCapabilities },
  { href: '/news/new', label: 'New news item', group: 'Newsroom', anyOf: ['news.edit'] },
  { href: '/inbox', label: 'Source inbox', group: 'Newsroom', anyOf: ['news.edit', 'news.review'] },
  { href: '/polls', label: 'Polls', group: 'Newsroom', anyOf: ['news.edit', 'news.publish'] },
  { href: '/media', label: 'Media library', group: 'Library', anyOf: ['media.manage', 'news.edit'] },
  { href: '/contributors', label: 'People', group: 'Library', anyOf: ['news.edit'] },
  { href: '/analytics', label: 'Analytics', group: 'Insights', anyOf: ['analytics.read'] },
  { href: '/taxonomy', label: 'Sections, regions and tags', group: 'Library', anyOf: ['taxonomy.manage'] },
  { href: '/calendar', label: 'Publishing calendar', group: 'Newsroom', anyOf: ['news.publish'] },
  { href: '/accounts', label: 'Accounts', group: 'Admin', anyOf: ['user.manage'] },
  { href: '/config', label: 'Configuration', group: 'Admin', anyOf: ['config.manage'] },
  { href: '/advertising', label: 'Advertising', group: 'Insights', anyOf: ['ads.manage'] },
];

export const visibleNav = (principal: Principal): NavItem[] =>
  navItems.filter((item) => item.anyOf.some((c) => principal.capabilities.includes(c)));

export const can = (principal: Principal, capability: Capability) => principal.capabilities.includes(capability);

/**
 * The visible items under their headings, in the order of `navGroups` (and in the list's own order within a group).
 * A heading with nothing visible under it is left out.
 */
export const groupedNav = (items: readonly NavItem[]): Array<{ group: NavGroup; items: NavItem[] }> =>
  navGroups.map((group) => ({ group, items: items.filter((i) => i.group === group) })).filter((g) => g.items.length > 0);
