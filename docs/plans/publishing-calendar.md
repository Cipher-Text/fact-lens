# Publishing calendar: revised plan

Status: step 1 done; step 2 done; step 3 not started. Based on reading the code on 2027-01-02.

## Goal

An editor can trust the calendar: what it lists is what will happen, a failure is hard to miss, and a time can be changed without risk of losing the schedule.

## Problems found on review

1. **Lock order can deadlock.** `publishScheduled` locks the schedule row, then the news row. A manual transition (cancel, publish now, archive) locks the news row, then updates the schedule. If both run at the same moment, Postgres aborts one. Reproduced by a test.
2. **Rescheduling is two requests.** The editor moves the item to `READY`, then schedules again. If the second step fails or is forgotten, the item is left unscheduled with no warning.
3. **Failures are silent.** `notification.send` only logs.
4. **A stuck schedule has no reason.** An unexpected error rolls back, so the schedule stays `pending` and is retried. The calendar shows only "Overdue".

## Steps

Each step is one commit and can ship alone.

### 1. Lock order (done)

- `publishScheduled` locks the news row, then the schedule row, as manual transitions do.
- A test in `internal.test.ts` reproduced the deadlock before the fix.

An earlier version of this plan also said a failed schedule can disappear when the item is sent back for changes. That was wrong: a `READY` item can only be scheduled, published or archived, and each of those resolves the failure.

### 2. Reschedule and cancel from the calendar

- Cancel uses the existing `SCHEDULED -> READY` transition.
- Reschedule is one new endpoint and one transaction: lock news, check the given `scheduleId` is still pending (else 409), check the publish capability and readiness, check the time is in the future, cancel the old row, insert the new one, write an audit event.
- The new row's `created_by` is the person rescheduling, so it publishes under their rights.
- The API says per entry whether this person may reschedule or cancel, because the publish capability depends on the desk's policy. The newsroom does not work this out itself. The API enforces it either way.
- Add the history-page wording for the new audit event.
- Tests: stale `scheduleId`, past time, missing right, item no longer ready, reschedule racing the worker.

### 3. Failure email

- The mailer lives in the API, so the worker's `notification.send` calls a new internal endpoint.
- Recipient: the person who scheduled it, if their account is active.
- The mail links to the news item. A repeat delivery must not send twice.
- Without mail settings, log a warning as now.
- Production delivery of email is not yet tested; test it before relying on this.

### 4. Docs

- Update `docs/06-editorial-workflow.md`, `docs/07-newsroom-application.md`, `docs/22-implementation-status.md`, `docs/plans/pending-work-and-priority.md` and `AGENTS.md`, which still calls the calendar a placeholder.
- Record the reschedule endpoint and the failed-list rule as an ADR in `docs/17-architecture-decisions.md`.
- Each earlier step also updates the docs it makes untrue.

## Tasks and who does them

Follows `CLAUDE.md`: critical work (capability checks, audit writes, contracts, `/internal` endpoints) is done by Claude, the rest by Codex. Task specs go in `docs/plans/publishing-calendar/` once the scope is approved. Tasks run one after another on `main`.

| Task | Step | Workspace | Done by |
|---|---|---|---|
| 1 Lock order | 1 | `@fact-lens/api` | Claude |
| 2a Reschedule request and per-entry permission types | 2 | `@fact-lens/contracts` | Claude |
| 2b Reschedule endpoint and permission | 2 | `@fact-lens/api` | Claude |
| 2c Controls and history wording, plus the newsroom proxy allowlist if it needs it | 2 | `@fact-lens/newsroom` | Codex |
| 3a Notification contract | 3 | `@fact-lens/contracts` | Claude |
| 3b Internal endpoint and mail | 3 | `@fact-lens/api` | Claude |
| 3c Call it from `notification.send` | 3 | `@fact-lens/worker` | Claude |
| 4 Docs | 4 | `docs/`, `AGENTS.md` | Codex |

Each task runs its workspace's tests, typecheck and lint. `pnpm check` runs before a step is committed, and each commit needs your OK.

## Not in this plan

- **Channel readiness and conflicts:** named in `docs/07`, but neither has a definition yet.
- **Month or week grid:** the day list is enough at the current volume.
- **Showing the reason for a stuck schedule:** "Overdue" plus the worker log is enough until it happens in practice.
- **Scheduling updates and corrections:** a workflow change, not a calendar one.
- **A database rule for one pending schedule per item:** the news row lock already ensures it.

## Open decisions

| Decision | Proposed default |
|---|---|
| Who gets the failure email? | Only the person who scheduled it. If they lost the right or left, consider adding the managing editors. |
| Reschedule from the calendar, the item page, or both? | Both, using one shared component. |
