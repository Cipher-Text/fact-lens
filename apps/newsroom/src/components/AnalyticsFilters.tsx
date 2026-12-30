'use client';

import { usePathname, useRouter } from 'next/navigation';
import { inputClass } from './ui';

export interface Choice {
  value: string;
  label: string;
}

/** The filters of the analytics page. Each change applies at once and lives in the address. */
export function AnalyticsFilters({ values, selects }: {
  values: Record<string, string | undefined>;
  selects: Array<{ name: string; label: string; all?: string; options: Choice[] }>;
}) {
  const router = useRouter();
  const path = usePathname();
  const set = (name: string, value: string) => {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...values, [name]: value, offset: undefined })) if (v) params.set(k, v);
    router.replace(`${path}?${params}`, { scroll: false });
  };
  const date = (name: 'from' | 'to', label: string) => (
    <label className="text-sm">{label}
      <input type="date" key={values[name]} defaultValue={values[name]} className={`${inputClass} mt-1 block`}
        onBlur={(e) => { if (e.target.value && e.target.value !== values[name]) set(name, e.target.value); }} />
    </label>
  );
  return (
    <div className="flex flex-wrap items-end gap-3">
      {date('from', 'From')}
      {date('to', 'To')}
      {selects.map((s) => (
        <label key={s.name} className="text-sm">{s.label}
          <select value={values[s.name] ?? ''} onChange={(e) => set(s.name, e.target.value)} className={`${inputClass} mt-1 block w-auto max-w-56`}>
            {s.all !== undefined ? <option value="">{s.all}</option> : null}
            {s.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </label>
      ))}
    </div>
  );
}
