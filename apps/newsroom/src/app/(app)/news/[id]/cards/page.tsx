import Link from 'next/link';
import { notFound } from 'next/navigation';
import { z } from 'zod';
import { cardTemplateSchema, generatedCardListItemSchema, newsDetailSchema } from '@fact-lens/contracts';
import { CardParts } from '@/components/CardParts';
import { ApiError, api, getPrincipal } from '@/lib/current';
import { pickTitle } from '@/lib/format';
import { can } from '@/lib/nav';

export async function generateMetadata() {
  return { title: 'News item cards' };
}

async function load<T>(promise: Promise<T>): Promise<T> {
  try {
    return await promise;
  } catch (err) {
    if (err instanceof ApiError && (err.status === 404 || err.status === 400)) notFound();
    throw err;
  }
}

export default async function NewsCardsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const here = `/news/${id}/cards`;
  const principal = await getPrincipal();
  const [detail, cards, templates] = await Promise.all([
    load(api(`/news/${id}`, newsDetailSchema, { returnTo: here })),
    load(api(`/news/${id}/cards`, z.array(generatedCardListItemSchema), { returnTo: here })),
    api('/card-templates', z.array(cardTemplateSchema), { returnTo: here }),
  ]);
  const heading = pickTitle(Object.fromEntries(detail.translations.map((t) => [t.locale, t.title])));

  return (
    <div className="max-w-5xl">
      <Link href={`/news/${id}`} className="text-sm underline">← Back to the news item</Link>
      <h1 className="mt-2 text-xl font-semibold leading-snug">Cards</h1>
      <p className="mb-5 text-sm text-muted" lang={heading?.locale}>{heading?.text ?? 'Untitled'}</p>
      <CardParts newsId={id} cards={cards} templates={templates} translations={detail.translations.map((t) => ({ locale: t.locale, title: t.title }))} canCreate={can(principal, 'news.edit')} />
    </div>
  );
}
