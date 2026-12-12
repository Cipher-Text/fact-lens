'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { announce } from '@/lib/announce';
import { bff } from '@/lib/client';
import { submitWith } from '@/lib/form';
import { isoToLocal, localToIso, optionalText, type AdView, type AdvertiserView, type BookableImage, type CampaignView, type PlacementView } from '@/lib/advertising';
import type { Category } from '@fact-lens/contracts';
import { buttonClass, Empty, Field, inputClass, Notice, Panel } from './ui';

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

const formClass = 'mt-3 grid gap-2 sm:grid-cols-2';

export function AdvertisingEditor({ advertisers, campaigns, placements, ads, images, categories }: {
  advertisers: AdvertiserView[]; campaigns: CampaignView[]; placements: PlacementView[]; ads: AdView[]; images: BookableImage[]; categories: Category[];
}) {
  return (
    <div className="max-w-4xl space-y-6">
      <h1 className="text-xl font-semibold">Advertising</h1>
      <p className="text-sm text-muted">
        Advertisers, campaigns and the ads shown in each slot. Only images cleared for the web can be booked, and a live ad is shown to readers
        from its start to its end. Every change needs a reason and is recorded in the audit trail.
      </p>
      <Panel title="Advertisers" id="adv-advertisers-h">
        {advertisers.length === 0 ? <Empty>No advertisers yet.</Empty> : (
          <ul className="space-y-3">
            {advertisers.map((a) => <AdvertiserEditor key={a.id} advertiser={a} />)}
          </ul>
        )}
        <AdvertiserForm />
      </Panel>
      <Panel title="Campaigns" id="adv-campaigns-h">
        {campaigns.length === 0 ? <Empty>No campaigns yet.</Empty> : (
          <ul className="space-y-3">
            {campaigns.map((c) => <CampaignEditor key={c.id} campaign={c} advertisers={advertisers} />)}
          </ul>
        )}
        <CampaignForm advertisers={advertisers} />
      </Panel>
      <Panel title="Placements" id="adv-placements-h">
        <ul className="space-y-3">
          {placements.map((p) => <PlacementEditor key={p.id} placement={p} />)}
        </ul>
      </Panel>
      <Panel title="Ads" id="adv-ads-h">
        {ads.length === 0 ? <Empty>No ads booked yet.</Empty> : (
          <ul className="space-y-3">
            {ads.map((a) => <AdEditor key={a.id} ad={a} campaigns={campaigns} placements={placements} images={images} categories={categories} />)}
          </ul>
        )}
        <AdForm campaigns={campaigns} placements={placements} images={images} categories={categories} />
      </Panel>
    </div>
  );
}

/** One advertiser's record: contact and billing details, and its status. Saved with the version it was opened at. */
function AdvertiserEditor({ advertiser }: { advertiser: AdvertiserView }) {
  const { error, pending, run } = useWrite();
  const save = (form: FormData) => run('PUT', `ads/advertisers/${advertiser.id}`, {
    name: String(form.get('name') ?? ''),
    website: optionalText(form.get('website')),
    contactName: optionalText(form.get('contactName')),
    email: optionalText(form.get('email')),
    phone: optionalText(form.get('phone')),
    billingInfo: optionalText(form.get('billingInfo')),
    status: String(form.get('status') ?? 'active'),
    expectedVersion: advertiser.version,
    reason: String(form.get('reason') ?? ''),
  }, () => undefined);
  return (
    <li className="rounded-lg border border-line bg-panel p-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
        <span className="font-medium">{advertiser.name}</span>
        <code className="text-xs text-muted">version {advertiser.version}</code>
      </div>
      <form className={formClass} onSubmit={submitWith(save)}>
        <Field label="Name"><input name="name" required defaultValue={advertiser.name} maxLength={200} className={inputClass} /></Field>
        <Field label="Website (https)"><input name="website" type="url" defaultValue={advertiser.website ?? ''} className={inputClass} /></Field>
        <Field label="Contact name"><input name="contactName" defaultValue={advertiser.contactName ?? ''} className={inputClass} /></Field>
        <Field label="Email"><input name="email" type="email" defaultValue={advertiser.email ?? ''} className={inputClass} /></Field>
        <Field label="Phone"><input name="phone" defaultValue={advertiser.phone ?? ''} className={inputClass} /></Field>
        <Field label="Billing details"><input name="billingInfo" defaultValue={advertiser.billingInfo ?? ''} className={inputClass} /></Field>
        <Field label="Status">
          <select name="status" defaultValue={advertiser.status} className={inputClass}>
            <option value="active">Active</option>
            <option value="archived">Archived</option>
          </select>
        </Field>
        <Field label="Reason"><input name="reason" required minLength={3} maxLength={500} className={inputClass} /></Field>
        <div className="flex items-end"><button type="submit" disabled={pending} className={buttonClass('primary')}>Save advertiser</button></div>
        {error ? <div className="sm:col-span-2"><Notice kind="error" message={error.message} issues={error.issues} /></div> : null}
      </form>
    </li>
  );
}

function AdvertiserForm() {
  const { error, pending, run } = useWrite();
  const save = (form: FormData, element: HTMLFormElement) => run('POST', 'ads/advertisers', {
    name: String(form.get('name') ?? ''),
    website: optionalText(form.get('website')),
    contactName: optionalText(form.get('contactName')),
    email: optionalText(form.get('email')),
    phone: optionalText(form.get('phone')),
    billingInfo: optionalText(form.get('billingInfo')),
    status: 'active',
    reason: String(form.get('reason') ?? ''),
  }, () => element.reset());
  return (
    <form className={formClass} onSubmit={submitWith(save)}>
      <Field label="Name"><input name="name" required maxLength={200} className={inputClass} /></Field>
      <Field label="Website (https)"><input name="website" type="url" className={inputClass} /></Field>
      <Field label="Contact name"><input name="contactName" className={inputClass} /></Field>
      <Field label="Email"><input name="email" type="email" className={inputClass} /></Field>
      <Field label="Phone"><input name="phone" className={inputClass} /></Field>
      <Field label="Billing details"><input name="billingInfo" className={inputClass} /></Field>
      <Field label="Reason"><input name="reason" required minLength={3} maxLength={500} className={inputClass} /></Field>
      <div className="flex items-end"><button type="submit" disabled={pending} className={buttonClass('primary')}>Add advertiser</button></div>
      {error ? <div className="sm:col-span-2"><Notice kind="error" message={error.message} issues={error.issues} /></div> : null}
    </form>
  );
}

/** One campaign: its advertiser, status, dates and budget. Saved with the version it was opened at. */
function CampaignEditor({ campaign, advertisers }: { campaign: CampaignView; advertisers: AdvertiserView[] }) {
  const { error, pending, run } = useWrite();
  const save = (form: FormData) => {
    const budget = String(form.get('budget') ?? '').trim();
    run('PUT', `ads/campaigns/${campaign.id}`, {
      advertiserId: String(form.get('advertiserId') ?? ''),
      name: String(form.get('name') ?? ''),
      status: String(form.get('status') ?? 'draft'),
      startAt: localToIso(form.get('startAt')),
      endAt: localToIso(form.get('endAt')),
      budget: budget ? Number(budget) : null,
      expectedVersion: campaign.version,
      reason: String(form.get('reason') ?? ''),
    }, () => undefined);
  };
  return (
    <li className="rounded-lg border border-line bg-panel p-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
        <span className="font-medium">{campaign.name}</span>
        <code className="text-xs text-muted">version {campaign.version}</code>
      </div>
      <form className={formClass} onSubmit={submitWith(save)}>
        <Field label="Advertiser">
          <select name="advertiserId" required defaultValue={campaign.advertiserId} className={inputClass}>
            {advertisers.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
        </Field>
        <Field label="Campaign name"><input name="name" required defaultValue={campaign.name} maxLength={200} className={inputClass} /></Field>
        <Field label="Status">
          <select name="status" defaultValue={campaign.status} className={inputClass}>
            <option value="draft">Draft</option>
            <option value="active">Active</option>
            <option value="paused">Paused</option>
            <option value="ended">Ended</option>
          </select>
        </Field>
        <Field label="Budget (for the record, not enforced)">
          <input name="budget" type="number" min={0} step="0.01" defaultValue={campaign.budget ?? ''} className={inputClass} />
        </Field>
        <Field label="Starts"><input name="startAt" type="datetime-local" defaultValue={isoToLocal(campaign.startAt)} className={inputClass} /></Field>
        <Field label="Ends"><input name="endAt" type="datetime-local" defaultValue={isoToLocal(campaign.endAt)} className={inputClass} /></Field>
        <Field label="Reason"><input name="reason" required minLength={3} maxLength={500} className={inputClass} /></Field>
        <div className="flex items-end"><button type="submit" disabled={pending} className={buttonClass('primary')}>Save campaign</button></div>
        {error ? <div className="sm:col-span-2"><Notice kind="error" message={error.message} issues={error.issues} /></div> : null}
      </form>
    </li>
  );
}

function CampaignForm({ advertisers }: { advertisers: AdvertiserView[] }) {
  const { error, pending, run } = useWrite();
  const save = (form: FormData, element: HTMLFormElement) => {
    const budget = String(form.get('budget') ?? '').trim();
    run('POST', 'ads/campaigns', {
      advertiserId: String(form.get('advertiserId') ?? ''),
      name: String(form.get('name') ?? ''),
      status: String(form.get('status') ?? 'draft'),
      startAt: localToIso(form.get('startAt')),
      endAt: localToIso(form.get('endAt')),
      budget: budget ? Number(budget) : null,
      reason: String(form.get('reason') ?? ''),
    }, () => element.reset());
  };
  if (advertisers.length === 0) return <Empty>Add an advertiser before a campaign.</Empty>;
  return (
    <form className={formClass} onSubmit={submitWith(save)}>
      <Field label="Advertiser">
        <select name="advertiserId" required className={inputClass}>
          {advertisers.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
      </Field>
      <Field label="Campaign name"><input name="name" required maxLength={200} className={inputClass} /></Field>
      <Field label="Status">
        <select name="status" defaultValue="draft" className={inputClass}>
          <option value="draft">Draft</option><option value="active">Active</option><option value="paused">Paused</option><option value="ended">Ended</option>
        </select>
      </Field>
      <Field label="Budget (for the record, not enforced)"><input name="budget" type="number" min={0} step="0.01" className={inputClass} /></Field>
      <Field label="Starts"><input name="startAt" type="datetime-local" className={inputClass} /></Field>
      <Field label="Ends"><input name="endAt" type="datetime-local" className={inputClass} /></Field>
      <Field label="Reason"><input name="reason" required minLength={3} maxLength={500} className={inputClass} /></Field>
      <div className="flex items-end"><button type="submit" disabled={pending} className={buttonClass('primary')}>Add campaign</button></div>
      {error ? <div className="sm:col-span-2"><Notice kind="error" message={error.message} issues={error.issues} /></div> : null}
    </form>
  );
}

/** The key and the slot are fixed; an editor changes the name, the description and that a slot takes images. */
function PlacementEditor({ placement }: { placement: PlacementView }) {
  const { error, pending, run } = useWrite();
  const save = (form: FormData) => run('PUT', `ads/placements/${placement.id}`, {
    name: String(form.get('name') ?? ''),
    description: optionalText(form.get('description')),
    allowedFormats: ['image'],
    expectedVersion: placement.version,
    reason: String(form.get('reason') ?? ''),
  }, () => undefined);
  return (
    <li className="rounded-lg border border-line bg-panel p-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
        <span className="font-medium">{placement.name}</span>
        <code className="text-xs text-muted">{placement.key} · version {placement.version}</code>
      </div>
      <form className={formClass} onSubmit={submitWith(save)}>
        <Field label="Name"><input name="name" required defaultValue={placement.name} maxLength={200} className={inputClass} /></Field>
        <Field label="Description"><input name="description" defaultValue={placement.description ?? ''} maxLength={500} className={inputClass} /></Field>
        <Field label="Reason"><input name="reason" required minLength={3} maxLength={500} className={inputClass} /></Field>
        <div className="flex items-end"><button type="submit" disabled={pending} className={buttonClass('primary')}>Save placement</button></div>
        {error ? <div className="sm:col-span-2"><Notice kind="error" message={error.message} issues={error.issues} /></div> : null}
      </form>
    </li>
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

/**
 * One ad. The API replaces an ad's sections with the list it receives, so a section that is no longer offered (archived)
 * is sent back as a hidden field, and is not lost on save.
 */
function AdEditor({ ad, campaigns, placements, images, categories }: {
  ad: AdView; campaigns: CampaignView[]; placements: PlacementView[]; images: BookableImage[]; categories: Category[];
}) {
  const { error, pending, run } = useWrite();
  // The ad's current image may no longer be bookable (its rights changed); keep it listed so the form still shows it.
  const choices = ad.mediaAssetId && !images.some((i) => i.id === ad.mediaAssetId)
    ? [...images, { id: ad.mediaAssetId, label: `${ad.mediaAssetId} (not bookable now)` }]
    : images;
  const save = (form: FormData) => {
    const weight = Number(form.get('weight') ?? 1);
    const priority = Number(form.get('priority') ?? 0);
    run('PUT', `ads/ads/${ad.id}`, {
      campaignId: String(form.get('campaignId') ?? ''),
      placementId: String(form.get('placementId') ?? ''),
      title: String(form.get('title') ?? ''),
      format: 'image',
      mediaAssetId: String(form.get('mediaAssetId') ?? ''),
      targetUrl: String(form.get('targetUrl') ?? ''),
      openInNewTab: form.get('openInNewTab') === 'on',
      priority,
      weight,
      deviceTarget: String(form.get('deviceTarget') ?? 'all'),
      locale: optionalText(form.get('locale')),
      categoryIds: form.getAll('categoryIds').map(String),
      active: form.get('active') === 'on',
      expectedVersion: ad.version,
      reason: String(form.get('reason') ?? ''),
    }, () => undefined);
  };
  return (
    <li className="rounded-lg border border-line bg-panel p-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
        <span className="font-medium">{ad.title}</span>
        <code className="text-xs text-muted">{ad.active ? 'on' : 'off'} · version {ad.version}</code>
      </div>
      <form className={formClass} onSubmit={submitWith(save)}>
        <Field label="Campaign">
          <select name="campaignId" required defaultValue={ad.campaignId} className={inputClass}>
            {campaigns.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </Field>
        <Field label="Slot">
          <select name="placementId" required defaultValue={ad.placementId} className={inputClass}>
            {placements.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </Field>
        <Field label="Title"><input name="title" required defaultValue={ad.title} maxLength={200} className={inputClass} /></Field>
        <Field label="Image">
          <select name="mediaAssetId" required defaultValue={ad.mediaAssetId ?? ''} className={inputClass}>
            {choices.map((i) => <option key={i.id} value={i.id}>{i.label}</option>)}
          </select>
        </Field>
        <Field label="Click goes to (https)"><input name="targetUrl" type="url" required defaultValue={ad.targetUrl} className={inputClass} /></Field>
        <Field label="Device">
          <select name="deviceTarget" defaultValue={ad.deviceTarget} className={inputClass}>
            <option value="all">All</option>
            <option value="desktop">Desktop</option>
            <option value="mobile">Mobile</option>
          </select>
        </Field>
        <Field label="Language (blank for all)"><input name="locale" defaultValue={ad.locale ?? ''} maxLength={16} className={inputClass} /></Field>
        <Field label="Weight (1 to 100)"><input name="weight" type="number" min={1} max={100} defaultValue={ad.weight} required className={inputClass} /></Field>
        <Field label="Priority (-100 to 100)"><input name="priority" type="number" min={-100} max={100} defaultValue={ad.priority} required className={inputClass} /></Field>
        <CategoryChecks categories={categories} selected={ad.categoryIds} />
        {ad.categoryIds
          .filter((id) => !categories.some((c) => c.id === id))
          .map((id) => <input key={id} type="hidden" name="categoryIds" value={id} />)}
        <Field label="Reason"><input name="reason" required minLength={3} maxLength={500} className={inputClass} /></Field>
        <div className="flex flex-wrap items-center gap-4 text-sm">
          <label className="flex items-center gap-2"><input type="checkbox" name="active" defaultChecked={ad.active} /> Active</label>
          <label className="flex items-center gap-2"><input type="checkbox" name="openInNewTab" defaultChecked={ad.openInNewTab} /> Open in a new tab</label>
          <button type="submit" disabled={pending} className={buttonClass('primary')}>Save ad</button>
        </div>
        {error ? <div className="sm:col-span-2"><Notice kind="error" message={error.message} issues={error.issues} /></div> : null}
      </form>
    </li>
  );
}

function AdForm({ campaigns, placements, images, categories }: {
  campaigns: CampaignView[]; placements: PlacementView[]; images: BookableImage[]; categories: Category[];
}) {
  const { error, pending, run } = useWrite();
  const save = (form: FormData, element: HTMLFormElement) => {
    const weight = Number(form.get('weight') ?? 1);
    const priority = Number(form.get('priority') ?? 0);
    run('POST', 'ads/ads', {
      campaignId: String(form.get('campaignId') ?? ''),
      placementId: String(form.get('placementId') ?? ''),
      title: String(form.get('title') ?? ''),
      format: 'image',
      mediaAssetId: String(form.get('mediaAssetId') ?? ''),
      targetUrl: String(form.get('targetUrl') ?? ''),
      openInNewTab: form.get('openInNewTab') === 'on',
      priority,
      weight,
      deviceTarget: String(form.get('deviceTarget') ?? 'all'),
      locale: optionalText(form.get('locale')),
      categoryIds: form.getAll('categoryIds').map(String),
      active: form.get('active') === 'on',
      reason: String(form.get('reason') ?? ''),
    }, () => element.reset());
  };
  if (campaigns.length === 0 || placements.length === 0) return <Empty>Add a campaign and check the placements before booking an ad.</Empty>;
  if (images.length === 0) return <Empty>No image is ready and cleared for the web yet. Clear one in the media library first.</Empty>;
  return (
    <form className={formClass} onSubmit={submitWith(save)}>
      <Field label="Campaign">
        <select name="campaignId" required className={inputClass}>
          {campaigns.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </Field>
      <Field label="Slot">
        <select name="placementId" required className={inputClass}>
          {placements.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </Field>
      <Field label="Title"><input name="title" required maxLength={200} className={inputClass} /></Field>
      <Field label="Image">
        <select name="mediaAssetId" required className={inputClass}>
          {images.map((i) => <option key={i.id} value={i.id}>{i.label}</option>)}
        </select>
      </Field>
      <Field label="Click goes to (https)"><input name="targetUrl" type="url" required className={inputClass} /></Field>
      <Field label="Device">
        <select name="deviceTarget" defaultValue="all" className={inputClass}>
          <option value="all">All</option><option value="desktop">Desktop</option><option value="mobile">Mobile</option>
        </select>
      </Field>
      <Field label="Language (blank for all)"><input name="locale" placeholder="en or bn-BD" maxLength={16} className={inputClass} /></Field>
      <Field label="Weight (1 to 100)"><input name="weight" type="number" min={1} max={100} defaultValue={1} required className={inputClass} /></Field>
      <Field label="Priority (-100 to 100)"><input name="priority" type="number" min={-100} max={100} defaultValue={0} required className={inputClass} /></Field>
      <CategoryChecks categories={categories} selected={[]} />
      <Field label="Reason"><input name="reason" required minLength={3} maxLength={500} className={inputClass} /></Field>
      <div className="flex flex-wrap items-center gap-4 text-sm">
        <label className="flex items-center gap-2"><input type="checkbox" name="active" defaultChecked /> Active</label>
        <label className="flex items-center gap-2"><input type="checkbox" name="openInNewTab" defaultChecked /> Open in a new tab</label>
        <button type="submit" disabled={pending} className={buttonClass('primary')}>Book ad</button>
      </div>
      {error ? <div className="sm:col-span-2"><Notice kind="error" message={error.message} issues={error.issues} /></div> : null}
    </form>
  );
}
