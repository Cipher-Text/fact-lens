# Pending work and implementation priority

Status as of commit `148187d` (2 January 2027), which is live in production. Each item says what is needed and what it depends on. Items keep their numbers across revisions; done items stay listed so the numbers do not move.

## Priority

| Order | Item | Why now | Waits on |
|---|---|---|---|
| 1 | 34. Confirm email delivery in production | Password resets, invitations and the failed-publish alert all depend on it | Nothing |
| 2 | 35. Restore a real backup | Backups run nightly, but none from production has been restored | Nothing |
| 3 | 19. Monitoring and alerts | Nothing is set up to tell anyone that production is down or a job has given up | Choice of tool |
| 4 | 9. Desk for imported articles | An imported article cannot be revised and published without one | Which desk |
| 5 | 12 to 15. Redirects, media copy and cutover | Needed to retire the old site | Decisions in the URL inventory, question 14 |
| 6 | 21. Script policy and sign-in review | Security work still open | An outside reviewer |

Small and independent: items 2, 36, 37 and 38.

## Decisions needed

1. **Design rule for pictures.** Decided 26 Nov 2026: a lead image is not required to publish. Still open for the design owner: `apps/web/docs/design-system/spacing-layout-system.md` §7A.5 says it is required, and our rules do not let us edit the design system.
2. **Redirect status.** The article page still sends a 307 for an old or bare slug, and the spec asks for a 301. The old `/news/<slug>` path therefore goes 301 then 307. Search engines treat 307 as temporary.
3. **Roles and fact-checking (Q1, Q15).** The seeded roles are provisional. `DR-18` forbids a fact-check feature, while docs 02 and 05 list one.
4. **Retention and consent (Q9, Q10, Q16).** The operational retention for the outbox and job keys is decided (ADR-057), and analytics run without a consent prompt (ADR-065). Still needed: a privacy notice, and retention for analytics, GA4 and ad events. Revisit ADR-065 before any third-party tag, advertising counts, or readers in consent-regulated regions.
5. **Section mapping.** About 1,540 imported articles sit under Geopolitics. The mapping was approved but has not been checked on the live site.
6. **Email provider.** Decided: Resend (ADR-063). Still to check before a newsletter: current prices and limits for a large list, and the sending domain.
39. **Calendar readiness and conflicts.** [docs/07](../07-newsroom-application.md) names "locale/channel readiness" and "conflicts" for the publishing calendar. Neither is defined, so neither is built.

## Verify

7. **CI on the latest commits.** Done: `148187d` passed `pnpm check`, the storage tests, the Chromium suite (1,124 tests) and the image job.
8. **Imported articles in a browser.** One no-picture article was checked at desktop and 375px. The rest have only typecheck and unit tests.
34. **Email delivery in production.** The settings are present, and no delivery has been confirmed. "Forgot your password?" with your own address is the quickest test.
35. **Backups in production.** The nightly job runs and its log shows uploads. Not checked: a restore from a real production backup, and the bucket's 14-day lifecycle rule ([runbook](./deployment/runbook-backup.md)).
36. **Production smoke run.** The public pages and container health are checked after a deploy. The [smoke runbook](./deployment/runbook-smoke.md) has no recorded full run.

## Known gaps

9. **Re-publishing imported articles.** The import gives an article no desk, so a revision of it cannot be published until an editor assigns one ("Assign a desk").
10. **Lead-image rule.** Closed: a lead image is not required (decision 1).
37. **`claude.yml` fails on push.** The workflow run fails at once on each push to `main`. CI is separate and passes. Cause not looked into.
38. **Two ADRs are numbered 84** in [docs/17](../17-architecture-decisions.md). References to "ADR-084" are ambiguous.

## Migration (Phases 0 and 3)

11. **Legacy URL inventory.** Done: 2,517 addresses (`legacy-url-inventory.csv`).
12. **Redirect registry.** Maps old addresses to new ones. Unblocked by item 11, but the five decisions in the [inventory](./legacy-url-inventory.md) and open question 14 come first.
13. **Media copy.** Pictures from the old site, with rights checks. The export has no images yet.
14. **Dual-read comparison, delta import and rehearsal.**
15. **Cutover plan.** Editorial freeze or dual-write, rollback switch, monitoring.

## Before launch on the real domain

16. **Browser tests in CI.** Done for `apps/web` (Chromium). Open: WebKit, and any browser test for the newsroom.
17. **Rate limits.** Enforced for uploads, search, the view counter, card requests, sign-in and ad clicks. Not read yet, so not editable: `ingestion`, `newsletter_subscribe` and `ai`. Each is enforced with its endpoint or removed.
18. **Search without Redis.** Done (ADR-050).
19. **Observability (Epic E).** Metrics, tracing, Sentry, dashboards and alerts. None is built. Dead-letter alerting waits for this (ADR-053).
20. **Delivery.** Done: production runs on one VM from CI images (ADR-072 to ADR-075), with TLS, a deploy script, rollback by SHA and nightly encrypted backups. No staging environment, by decision. What is left to check is items 35 and 36.
21. **Security.** Dependency and secret scanning and image scans run in CI, and the public site sends security headers. Open: a nonce-based script policy for the public site, an external review of sign-in, and a breach-sized common-password list.
22. **`SITE_TRUST_PROXY` config location.** Done.

## Committed scope after launch

23. **Advertising (Epic G).** Built (ADR-070, ADR-083, ADR-084). Not built: impression and click counts, which need item 4, HTML creatives and billing.
24. **Newsletter with double opt-in.** Needs the newsletter sender (item 33) and the consent decision (item 4).
25. **Analytics consent and GA4.** Needs item 4.
26. **Newsroom screens.** Revision comparison. The configuration and publishing calendar screens are built.
27. **Media variants in the worker.** Still generated in the request; the `media.variant` job fails as "not implemented".
28. **Public features.** Computed trending terms, Bangla review of new strings, and the open topic question (Q23). Topic pages are built on tags.
33. **Email sender.** The API sends account emails and the failed-publish alert (ADR-063, ADR-086). Open, for the newsletter: a sender in the worker, bounce and complaint webhooks and a suppression list.

## Later

29. **AI Gateway and classification.** Planned in [ai-providers](./ai-providers.md), with six decisions open. Classification needs the rewrite-threshold policy (Q11).
30. **More ingestion connectors.** Needs the source policy (Q4).
31. **Social distribution.** Needs the channel decision (Q8).
32. **Phase 7** (entities, claims, OpenSearch). Needs measured demand.

## Also open, smaller

- **Cache purge.** `cache.invalidate` only logs.
- **Editorial:** autosave checkpoints, side-by-side locales, comment replies in the interface, audit search, taxonomy merge, HTML import fixture.
- **API description:** no OpenAPI generation.
