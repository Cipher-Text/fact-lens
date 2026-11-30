import { z } from 'zod';
import { categorySchema, mediaListSchema } from '@fact-lens/contracts';
import { AdvertisingEditor } from '@/components/AdvertisingParts';
import { AccessProblem, Empty } from '@/components/ui';
import { adViewSchema, advertiserViewSchema, bookableImages, campaignViewSchema, placementViewSchema } from '@/lib/advertising';
import { ApiError, api, getPrincipal, isMfaRequired } from '@/lib/current';
import { can } from '@/lib/nav';

export const metadata = { title: 'Advertising' };

export default async function AdvertisingPage() {
  const principal = await getPrincipal();
  if (!can(principal, 'ads.manage')) {
    return <Empty>You do not have permission to manage advertising.</Empty>;
  }
  let data;
  try {
    data = await Promise.all([
      api('/ads/advertisers', z.array(advertiserViewSchema), { returnTo: '/advertising' }),
      api('/ads/campaigns', z.array(campaignViewSchema), { returnTo: '/advertising' }),
      api('/ads/placements', z.array(placementViewSchema), { returnTo: '/advertising' }),
      api('/ads/ads', z.array(adViewSchema), { returnTo: '/advertising' }),
      api('/media', mediaListSchema, { returnTo: '/advertising' }),
      api('/reference/categories', z.array(categorySchema), { returnTo: '/advertising' }),
    ]);
  } catch (err) {
    if (err instanceof ApiError && err.status === 403) return <AccessProblem mfaRequired={isMfaRequired(err)} />;
    throw err;
  }
  const [advertisers, campaigns, placements, ads, media, categories] = data;
  return (
    <AdvertisingEditor
      advertisers={advertisers}
      campaigns={campaigns}
      placements={placements}
      ads={ads}
      images={bookableImages(media.items)}
      categories={categories}
    />
  );
}
