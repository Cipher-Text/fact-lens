import Link from 'next/link';
import { z } from 'zod';
import { feedSchema } from '@fact-lens/contracts';
import { FeedManager } from '@/components/InboxParts';
import { AccessProblem } from '@/components/ui';
import { ApiError, api, getPrincipal, isMfaRequired } from '@/lib/current';
import { can } from '@/lib/nav';

export const metadata = { title: 'Feeds' };

export default async function Feeds() {
  const principal = await getPrincipal();
  let feeds;
  try {
    feeds = await api('/feeds', z.array(feedSchema), { returnTo: '/inbox/feeds' });
  } catch (err) {
    if (err instanceof ApiError && err.status === 403) return <AccessProblem mfaRequired={isMfaRequired(err)} />;
    throw err;
  }
  return (
    <div className="max-w-3xl space-y-4">
      <header>
        <p className="text-sm"><Link href="/inbox" className="underline">← Source inbox</Link></p>
        <h1 className="mt-1 text-xl font-semibold">Feeds</h1>
        <p className="mt-1 text-sm text-muted">The approved RSS feeds that fill the inbox. Only addresses listed here are ever fetched.</p>
      </header>
      <FeedManager feeds={feeds} canManage={can(principal, 'config.manage')} />
    </div>
  );
}
