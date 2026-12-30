'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { announce } from '@/lib/announce';
import { bff } from '@/lib/client';
import { submitWith } from '@/lib/form';
import { mediaFileUrl } from '@/lib/media';
import {
  adState, campaignState, isoToLocal, localToIso, optionalText, slotSizes,
  type AdState, type AdView, type AdvertiserView, type BookableImage, type CampaignView, type PlacementView,
} from '@/lib/advertising';
import type { Category } from '@fact-lens/contracts';
import { Badge, buttonClass, Empty, Field, inputClass, Notice } from './ui';

type Failure = { message: string; issues: string[] } | null;

/** One write to the editors' API. A failed write keeps the form's values, because the form is not reset. */
function useWrite() {
  const router = useRouter();
  const [error, setError] = useState<Failure>(null);
  const [pending, start] = useTransition();
  const run = (method: 'POST' | 'PUT', path: string, body: unknown, after: () => void) => {
    setError(null);
    start(async () => {
      const res = await bff(method, path, body);
      if (!res.ok) {
        const message = res.reason === 'mfa_required' ? 'This step needs a sign-in with a second factor.' : res.message;
        announce(`Not saved: ${message}`, 'error');
        setError({ message, issues: res.issues });
        if (res.status === 409) router.refresh();
        return;
      }
      after();
      announce('Saved');
      router.refresh();
    });
  };
  return { error, pending, run };
}

const formClass = 'grid gap-3 sm:grid-cols-2';
const listClass = 'divide-y divide-line overflow-hidden rounded-lg border border-line bg-panel';
const cardClass = 'rounded-lg border border-line bg-panel p-4';

interface Data {
  advertisers: AdvertiserView[]; campaigns: CampaignView[]; placements: PlacementView[]; ads: AdView[]; images: BookableImage[]; categories: Category[];
}

type Tab = 'ads' | 'campaigns' | 'advertisers' | 'slots';

/** Ads first: what is booked and whether readers see it. The records behind a booking are a tab away. */
export function AdvertisingEditor(data: Data) {
  const [tab, setTab] = useState<Tab>('ads');
  const [adding, setAdding] = useState(false);
  const { advertisers, campaigns, placements, ads } = data;
  const show = (next: Tab, add = false) => { setTab(next); setAdding(add); };
  const tabs: Array<[Tab, string, number]> = [
    ['ads', 'Ads', ads.length], ['campaigns', 'Campaigns', campaigns.length],
    ['advertisers', 'Advertisers', advertisers.length], ['slots', 'Slots', placements.length],
  ];
  const addLabel = { ads: 'Book an ad', campaigns: 'New campaign', advertisers: 'New advertiser', slots: null }[tab];
  return (
    <div className="max-w-4xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-semibold">Advertising</h1>
        {addLabel && !adding ? <button type="button" onClick={() => setAdding(true)} className={buttonClass('primary')}>{addLabel}</button> : null}
      </div>
      <nav aria-label="Advertising records" className="flex flex-wrap gap-1 border-b border-line">
        {tabs.map(([key, label, count]) => (
          <button key={key} type="button" aria-current={tab === key ? 'page' : undefined} onClick={() => show(key)}
            className={`-mb-px border-b-2 px-3 py-2 text-sm font-medium ${tab === key ? 'border-accent text-accent' : 'border-transparent text-muted'}`}>
            {label} <span className="text-xs text-muted">{count}</span>
          </button>
        ))}
      </nav>
      {tab === 'ads' ? <AdsTab {...data} adding={adding} close={() => setAdding(false)} show={show} /> : null}
      {tab === 'campaigns' ? <CampaignsTab {...data} adding={adding} close={() => setAdding(false)} show={show} /> : null}
      {tab === 'advertisers' ? <AdvertisersTab {...data} adding={adding} close={() => setAdding(false)} /> : null}
      {tab === 'slots' ? <SlotsTab placements={placements} /> : null}
    </div>
  );
}

/** One line per record. A click opens its form in place. */
function Rows<T extends { id: string }>({ items, empty, line, form }: {
  items: T[]; empty: string; line: (item: T) => React.ReactNode; form: (item: T, close: () => void) => React.ReactNode;
}) {
  const [open, setOpen] = useState<string | null>(null);
  if (items.length === 0) return <Empty>{empty}</Empty>;
  return (
    <ul className={listClass}>
      {items.map((item) => (
        <li key={item.id}>
          <button type="button" aria-expanded={open === item.id} onClick={() => setOpen(open === item.id ? null : item.id)}
            className={`flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-accent/10 ${open === item.id ? 'bg-accent/10' : ''}`}>
            {line(item)}
          </button>
          {open === item.id ? <div className="border-t border-line p-4">{form(item, () => setOpen(null))}</div> : null}
        </li>
      ))}
    </ul>
  );
}

const Line = ({ title, detail }: { title: string; detail: string }) => (
  <span className="min-w-0 flex-1">
    <span className="block truncate text-sm font-medium">{title}</span>
    <span className="block truncate text-xs text-muted">{detail}</span>
  </span>
);

const State = ({ state }: { state: AdState }) => (
  <span className="flex shrink-0 flex-col items-end gap-0.5">
    <Badge tone={state.tone}>{state.label}</Badge>
    {state.why ? <span className="hidden text-xs text-muted sm:block">{state.why}</span> : null}
  </span>
);

/** The buttons under every form. A change to an existing record needs a reason for the audit trail; a new one does not. */
function Actions({ editing, pending, label, cancel, error }: {
  editing: boolean; pending: boolean; label: string; cancel: () => void; error: Failure;
}) {
  return (
    <div className="space-y-2 sm:col-span-2">
      <div className="flex flex-wrap items-end gap-2">
        {editing ? (
          <label className="min-w-0 flex-1 basis-56 text-sm">
            <span className="mb-1 block font-medium">What changed, and why</span>
            <input name="reason" required minLength={3} maxLength={500} className={inputClass} />
          </label>
        ) : null}
        <button type="submit" disabled={pending} className={buttonClass('primary')}>{pending ? 'Saving…' : label}</button>
        <button type="button" onClick={cancel} className={buttonClass()}>Cancel</button>
      </div>
      {error ? <Notice kind="error" message={error.message} issues={error.issues} /> : null}
    </div>
  );
}

const Needs = ({ text, action, onClick }: { text: string; action: string; onClick: () => void }) => (
  <div className={`${cardClass} flex flex-wrap items-center justify-between gap-2`}>
    <p className="text-sm">{text}</p>
    <button type="button" onClick={onClick} className={buttonClass('primary')}>{action}</button>
  </div>
);

type TabProps = Data & { adding: boolean; close: () => void };

function AdsTab({ adding, close, show, ...data }: TabProps & { show: (tab: Tab, add?: boolean) => void }) {
  const { advertisers, campaigns, placements, ads, images } = data;
  const booking = !adding ? null
    : campaigns.length === 0 ? <Needs text="An ad belongs to a campaign. Add one first." action="New campaign" onClick={() => show('campaigns', true)} />
    : images.length === 0 ? <Needs text="No image is ready and cleared for the web. Clear one in the media library first." action="Close" onClick={close} />
    : <div className={cardClass}><AdForm {...data} close={close} /></div>;
  return (
    <>
      {booking}
      <Rows items={ads} empty="No ads booked yet."
        line={(ad) => (
          <>
            {ad.mediaAssetId ? (
              // eslint-disable-next-line @next/next/no-img-element -- served by the newsroom's media route
              <img src={mediaFileUrl(ad.mediaAssetId, 'thumb')} alt="" loading="lazy" className="h-10 w-16 shrink-0 rounded object-cover" />
            ) : null}
            <Line title={ad.title} detail={[
              placements.find((p) => p.id === ad.placementId)?.name,
              campaigns.find((c) => c.id === ad.campaignId)?.name,
              ad.deviceTarget === 'all' ? null : `${ad.deviceTarget} only`,
            ].filter(Boolean).join(' · ')} />
            <State state={adState(ad, campaigns, advertisers, images)} />
          </>
        )}
        form={(ad, done) => <AdForm key={ad.version} {...data} ad={ad} close={done} />} />
    </>
  );
}

/** Books a new ad, or changes one. The rarely used choices are folded away and keep their values when closed. */
function AdForm({ ad, close, campaigns, placements, images, categories }: Data & { ad?: AdView; close: () => void }) {
  const { error, pending, run } = useWrite();
  const [slot, setSlot] = useState(ad?.placementId ?? placements.find((p) => p.key === 'ad-top')?.id ?? placements[0]?.id ?? '');
  const key = placements.find((p) => p.id === slot)?.key ?? '';
  // The ad's current image may no longer be bookable (its rights changed); keep it listed so the form still shows it.
  const choices = ad?.mediaAssetId && !images.some((i) => i.id === ad.mediaAssetId)
    ? [...images, { id: ad.mediaAssetId, label: 'Current image (not bookable now)', size: null }]
    : images;
  const save = (form: FormData) => run(ad ? 'PUT' : 'POST', ad ? `ads/ads/${ad.id}` : 'ads/ads', {
    campaignId: String(form.get('campaignId') ?? ''),
    placementId: slot,
    title: String(form.get('title') ?? ''),
    format: 'image',
    mediaAssetId: String(form.get('mediaAssetId') ?? ''),
    targetUrl: String(form.get('targetUrl') ?? ''),
    openInNewTab: form.get('openInNewTab') === 'on',
    priority: Number(form.get('priority') || 0),
    weight: Number(form.get('weight') || 1),
    deviceTarget: String(form.get('deviceTarget') ?? 'all'),
    locale: optionalText(form.get('locale')),
    categoryIds: form.getAll('categoryIds').map(String),
    active: form.get('active') === 'on',
    ...(ad ? { expectedVersion: ad.version, reason: String(form.get('reason') ?? '') } : { reason: 'Ad booked' }),
  }, close);
  return (
    <form className={formClass} onSubmit={submitWith(save)}>
      <Field label="Slot" hint={slotSizes[key]}>
        <select name="placementId" value={slot} onChange={(e) => setSlot(e.target.value)} className={inputClass}>
          {placements.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </Field>
      <Field label="Campaign">
        <select name="campaignId" required defaultValue={ad?.campaignId} className={inputClass}>
          {campaigns.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </Field>
      <fieldset className="sm:col-span-2">
        <legend className="mb-1 text-sm font-medium">Image</legend>
        <div className="grid max-h-72 grid-cols-2 gap-2 overflow-y-auto sm:grid-cols-4">
          {choices.map((i) => (
            <label key={i.id} className="cursor-pointer rounded-lg border border-line p-1.5 has-checked:border-accent has-checked:ring-2 has-checked:ring-accent">
              <input type="radio" name="mediaAssetId" value={i.id} required defaultChecked={ad?.mediaAssetId === i.id} className="sr-only" />
              {/* eslint-disable-next-line @next/next/no-img-element -- served by the newsroom's media route */}
              <img src={mediaFileUrl(i.id, 'thumb')} alt="" loading="lazy" className="h-20 w-full rounded bg-line/40 object-contain" />
              <span className="mt-1 block truncate text-xs">{i.label}</span>
              <span className="block text-xs text-muted">{i.size ?? ''}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <Field label="Title" hint="Read aloud to people who cannot see the image.">
        <input name="title" required defaultValue={ad?.title} maxLength={200} className={inputClass} />
      </Field>
      <Field label="Click goes to (https)">
        <input name="targetUrl" type="url" required defaultValue={ad?.targetUrl} placeholder="https://…" className={inputClass} />
      </Field>
      <details className="sm:col-span-2">
        <summary className="cursor-pointer text-sm font-medium">More options: device, language, sections, sharing a slot</summary>
        <div className={`${formClass} mt-3`}>
          <Field label="Device">
            <select name="deviceTarget" defaultValue={ad?.deviceTarget ?? 'all'} className={inputClass}>
              <option value="all">All</option><option value="desktop">Desktop</option><option value="mobile">Mobile</option>
            </select>
          </Field>
          <Field label="Language">
            <select name="locale" defaultValue={ad?.locale ?? ''} className={inputClass}>
              <option value="">All</option><option value="en">English</option><option value="bn-BD">Bangla</option>
              {ad?.locale && !['en', 'bn-BD'].includes(ad.locale) ? <option value={ad.locale}>{ad.locale}</option> : null}
            </select>
          </Field>
          <Field label="Priority (-100 to 100)" hint="The highest priority takes the slot.">
            <input name="priority" type="number" min={-100} max={100} defaultValue={ad?.priority ?? 0} className={inputClass} />
          </Field>
          <Field label="Weight (1 to 100)" hint="Shares the slot between ads of equal priority.">
            <input name="weight" type="number" min={1} max={100} defaultValue={ad?.weight ?? 1} className={inputClass} />
          </Field>
          <CategoryChecks categories={categories} selected={ad?.categoryIds ?? []} />
          {/* A section no longer offered (archived) is sent back, so saving does not lose it. */}
          {ad?.categoryIds.filter((id) => !categories.some((c) => c.id === id))
            .map((id) => <input key={id} type="hidden" name="categoryIds" value={id} />)}
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="openInNewTab" defaultChecked={ad?.openInNewTab ?? true} /> Open in a new tab</label>
        </div>
      </details>
      <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" name="active" defaultChecked={ad?.active ?? true} /> Switched on</label>
      <Actions editing={!!ad} pending={pending} label={ad ? 'Save ad' : 'Book ad'} cancel={close} error={error} />
    </form>
  );
}

/** The sections an ad is shown in. Nothing ticked means every section (ADR-070). */
function CategoryChecks({ categories, selected }: { categories: Category[]; selected: string[] }) {
  return (
    <fieldset className="sm:col-span-2">
      <legend className="mb-1 text-sm font-medium">Sections (none ticked: every section)</legend>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
        {categories.map((c) => (
          <label key={c.id} className="flex items-center gap-2">
            <input type="checkbox" name="categoryIds" value={c.id} defaultChecked={selected.includes(c.id)} />
            {c.labels.find((l) => l.locale === 'en')?.name ?? c.key}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

const day = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

function CampaignsTab({ adding, close, show, advertisers, campaigns, ads }: TabProps & { show: (tab: Tab, add?: boolean) => void }) {
  return (
    <>
      {!adding ? null : advertisers.length === 0
        ? <Needs text="A campaign belongs to an advertiser. Add one first." action="New advertiser" onClick={() => show('advertisers', true)} />
        : <div className={cardClass}><CampaignForm advertisers={advertisers} close={close} /></div>}
      <Rows items={campaigns} empty="No campaigns yet."
        line={(c) => {
          const count = ads.filter((a) => a.campaignId === c.id).length;
          return (
            <>
              <Line title={c.name} detail={[
                advertisers.find((a) => a.id === c.advertiserId)?.name,
                `${c.startAt ? day(c.startAt) : 'Now'} – ${c.endAt ? day(c.endAt) : 'no end date'}`,
                `${count} ${count === 1 ? 'ad' : 'ads'}`,
              ].filter(Boolean).join(' · ')} />
              <span suppressHydrationWarning><State state={campaignState(c)} /></span>
            </>
          );
        }}
        form={(c, done) => <CampaignForm key={c.version} campaign={c} advertisers={advertisers} close={done} />} />
    </>
  );
}

function CampaignForm({ campaign, advertisers, close }: { campaign?: CampaignView; advertisers: AdvertiserView[]; close: () => void }) {
  const { error, pending, run } = useWrite();
  const save = (form: FormData) => {
    const budget = String(form.get('budget') ?? '').trim();
    run(campaign ? 'PUT' : 'POST', campaign ? `ads/campaigns/${campaign.id}` : 'ads/campaigns', {
      advertiserId: String(form.get('advertiserId') ?? ''),
      name: String(form.get('name') ?? ''),
      status: String(form.get('status') ?? 'draft'),
      startAt: localToIso(form.get('startAt')),
      endAt: localToIso(form.get('endAt')),
      budget: budget ? Number(budget) : null,
      ...(campaign ? { expectedVersion: campaign.version, reason: String(form.get('reason') ?? '') } : { reason: 'Campaign added' }),
    }, close);
  };
  return (
    <form className={formClass} onSubmit={submitWith(save)}>
      <Field label="Campaign name"><input name="name" required defaultValue={campaign?.name} maxLength={200} className={inputClass} /></Field>
      <Field label="Advertiser">
        <select name="advertiserId" required defaultValue={campaign?.advertiserId} className={inputClass}>
          {advertisers.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
      </Field>
      <Field label="Status" hint="Only an active campaign shows its ads.">
        <select name="status" defaultValue={campaign?.status ?? 'active'} className={inputClass}>
          <option value="draft">Draft</option><option value="active">Active</option><option value="paused">Paused</option><option value="ended">Ended</option>
        </select>
      </Field>
      <Field label="Budget" hint="For the record; not enforced.">
        <input name="budget" type="number" min={0} step="0.01" defaultValue={campaign?.budget ?? ''} className={inputClass} />
      </Field>
      <Field label="Starts" hint="Blank: at once."><input name="startAt" type="datetime-local" defaultValue={isoToLocal(campaign?.startAt ?? null)} className={inputClass} /></Field>
      <Field label="Ends" hint="Blank: runs until stopped."><input name="endAt" type="datetime-local" defaultValue={isoToLocal(campaign?.endAt ?? null)} className={inputClass} /></Field>
      <Actions editing={!!campaign} pending={pending} label={campaign ? 'Save campaign' : 'Add campaign'} cancel={close} error={error} />
    </form>
  );
}

function AdvertisersTab({ adding, close, advertisers, campaigns }: TabProps) {
  return (
    <>
      {adding ? <div className={cardClass}><AdvertiserForm close={close} /></div> : null}
      <Rows items={advertisers} empty="No advertisers yet."
        line={(a) => {
          const count = campaigns.filter((c) => c.advertiserId === a.id).length;
          return (
            <>
              <Line title={a.name} detail={[a.contactName, a.email, `${count} ${count === 1 ? 'campaign' : 'campaigns'}`].filter(Boolean).join(' · ')} />
              {a.status === 'archived' ? <Badge>Archived</Badge> : null}
            </>
          );
        }}
        form={(a, done) => <AdvertiserForm key={a.version} advertiser={a} close={done} />} />
    </>
  );
}

function AdvertiserForm({ advertiser, close }: { advertiser?: AdvertiserView; close: () => void }) {
  const { error, pending, run } = useWrite();
  const save = (form: FormData) => run(advertiser ? 'PUT' : 'POST', advertiser ? `ads/advertisers/${advertiser.id}` : 'ads/advertisers', {
    name: String(form.get('name') ?? ''),
    website: optionalText(form.get('website')),
    contactName: optionalText(form.get('contactName')),
    email: optionalText(form.get('email')),
    phone: optionalText(form.get('phone')),
    billingInfo: optionalText(form.get('billingInfo')),
    status: String(form.get('status') ?? 'active'),
    ...(advertiser ? { expectedVersion: advertiser.version, reason: String(form.get('reason') ?? '') } : { reason: 'Advertiser added' }),
  }, close);
  return (
    <form className={formClass} onSubmit={submitWith(save)}>
      <Field label="Name"><input name="name" required defaultValue={advertiser?.name} maxLength={200} className={inputClass} /></Field>
      <Field label="Website (https)"><input name="website" type="url" defaultValue={advertiser?.website ?? ''} className={inputClass} /></Field>
      <Field label="Contact name"><input name="contactName" defaultValue={advertiser?.contactName ?? ''} className={inputClass} /></Field>
      <Field label="Email"><input name="email" type="email" defaultValue={advertiser?.email ?? ''} className={inputClass} /></Field>
      <Field label="Phone"><input name="phone" defaultValue={advertiser?.phone ?? ''} className={inputClass} /></Field>
      <Field label="Billing details"><input name="billingInfo" defaultValue={advertiser?.billingInfo ?? ''} className={inputClass} /></Field>
      {advertiser ? (
        <Field label="Status" hint="Archiving stops all of this advertiser's ads.">
          <select name="status" defaultValue={advertiser.status} className={inputClass}>
            <option value="active">Active</option><option value="archived">Archived</option>
          </select>
        </Field>
      ) : null}
      <Actions editing={!!advertiser} pending={pending} label={advertiser ? 'Save advertiser' : 'Add advertiser'} cancel={close} error={error} />
    </form>
  );
}

/** The key and the slot are fixed; an editor changes only the name and the description. */
function SlotsTab({ placements }: { placements: PlacementView[] }) {
  return (
    <Rows items={placements} empty="No slots."
      line={(p) => <Line title={p.name} detail={slotSizes[p.key] ?? p.key} />}
      form={(p, done) => <SlotForm key={p.version} placement={p} close={done} />} />
  );
}

function SlotForm({ placement, close }: { placement: PlacementView; close: () => void }) {
  const { error, pending, run } = useWrite();
  const save = (form: FormData) => run('PUT', `ads/placements/${placement.id}`, {
    name: String(form.get('name') ?? ''),
    description: optionalText(form.get('description')),
    allowedFormats: ['image'],
    expectedVersion: placement.version,
    reason: String(form.get('reason') ?? ''),
  }, close);
  return (
    <form className={formClass} onSubmit={submitWith(save)}>
      <Field label="Name"><input name="name" required defaultValue={placement.name} maxLength={200} className={inputClass} /></Field>
      <Field label="Description"><input name="description" defaultValue={placement.description ?? ''} maxLength={500} className={inputClass} /></Field>
      <Actions editing pending={pending} label="Save slot" cancel={close} error={error} />
    </form>
  );
}
