# Task 2c: reschedule and cancel in the newsroom

Workspace: `@fact-lens/newsroom`. Parent plan: `docs/plans/publishing-calendar.md`, step 2. Docs: `docs/07-newsroom-application.md`.

## Goal

An editor can change or cancel a waiting schedule from the publishing calendar and from the news item page.

## Already done (do not change)

- `@fact-lens/contracts`: `ScheduleEntry.canChange` and `rescheduleRequestSchema`. The package is built.
- API: `PUT /news/:newsId/schedule` with `{ scheduleId, scheduledFor, timeZone }`. It answers 409 when the schedule is no longer the waiting one, 400 for a past time, 403 without the right, 422 with `issues` when the item is not ready. The `/api/*` proxy already allows it.
- Cancelling is the existing `POST /news/:newsId/transitions` with `{ "to": "READY" }`.

## Files

- Create `src/components/ScheduleControls.tsx` (client component), taking one `ScheduleEntry`. Render nothing when `canChange` is false.
  - "Change time…": folded away in `<details>`, a `datetime-local` field labelled "Publish at (Dhaka time)" prefilled with the current time (`toDhakaInput` in `src/lib/polls.ts`), and a submit button. Send `timeZone: 'Asia/Dhaka'`.
  - "Cancel schedule": asks first with the existing `Confirm` component (`src/components/ConfirmButton.tsx`). The message says the item goes back to Ready and will not publish by itself.
  - Follow the `useCommand`, `submitWith` and error display pattern of `src/components/NewsActions.tsx`. Share `useCommand` and `dhakaToIso` by moving them to a module both import, not by copying them.
- `src/app/(app)/calendar/page.tsx`: show the controls on each upcoming entry. Change the intro sentence to match. Failed entries keep no controls.
- `src/app/(app)/news/[id]/page.tsx`: show the controls with the "Publishes:" line in the header. Keep the header compact.
- `src/lib/history.ts`: label `news.reschedule` as "Changed the publishing time". Add a case in `src/lib/history.test.ts`.
- `src/lib/calendar.test.ts`: the test entry needs `canChange`.

## Do not touch

`apps/api`, `apps/worker`, `apps/web`, `packages/`, other docs. Do not add a dependency. Do not decide in the newsroom who may change a schedule: use `canChange`. Do not commit. Do not run `./run.sh` or start a dev server: one is already running.

## Acceptance

- Controls appear only when `canChange` is true, on both pages.
- A failed save keeps what was typed and shows the API's message and issues.
- After success the page shows the new time, or no schedule after cancelling.
- Colours come from the existing variables and classes; forms use `onSubmit`.

## Verify

```bash
pnpm --filter @fact-lens/newsroom test && pnpm --filter @fact-lens/newsroom typecheck && pnpm --filter @fact-lens/newsroom lint
```
