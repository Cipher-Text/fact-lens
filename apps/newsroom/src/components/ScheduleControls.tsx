'use client';

import { useState } from 'react';
import type { ScheduleEntry } from '@fact-lens/contracts';
import { submitWith } from '@/lib/form';
import { toDhakaInput } from '@/lib/polls';
import { buttonClass, Field, inputClass, Notice } from './ui';
import { Confirm } from './ConfirmButton';
import { dhakaToIso, useCommand } from './command';

export function ScheduleControls({ entry }: { entry: ScheduleEntry }) {
  const [when, setWhen] = useState(() => toDhakaInput(entry.scheduledFor));
  const { error, pending, run } = useCommand();
  if (!entry.canChange) return null;

  return (
    <div className="mt-2 flex flex-wrap items-start gap-x-4 gap-y-2">
      <details>
        <summary className="cursor-pointer text-sm font-medium underline">Change time…</summary>
        <form className="mt-2 flex flex-wrap items-end gap-2" onSubmit={submitWith((form) => {
          const value = form.get('when') as string;
          setWhen(value);
          run('PUT', `news/${entry.newsId}/schedule`, {
            scheduleId: entry.scheduleId,
            scheduledFor: dhakaToIso(value),
            timeZone: 'Asia/Dhaka',
          });
        })}>
          <Field label="Publish at (Dhaka time)">
            <input type="datetime-local" name="when" required value={when} onChange={(event) => setWhen(event.currentTarget.value)} className={inputClass} />
          </Field>
          <button type="submit" disabled={pending} className={`${buttonClass('secondary')} mb-5`}>Save time</button>
        </form>
      </details>
      <Confirm title="Cancel schedule?" message="This item goes back to Ready and will not publish by itself." confirmLabel="Cancel schedule" onConfirm={() => run('POST', `news/${entry.newsId}/transitions`, { to: 'READY' })}>
        {(ask) => <button type="button" disabled={pending} onClick={ask} className="text-sm text-danger underline">Cancel schedule</button>}
      </Confirm>
      {error ? <div className="w-full"><Notice kind="error" message={error.message} issues={error.issues} /></div> : null}
    </div>
  );
}
