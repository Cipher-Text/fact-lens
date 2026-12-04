# Plan: deployment path (P0, item 3)

Status: **D1 to D7 are built; production deployment is being prepared.** The target VM is `77.42.69.157` (`main-prod-cx43`). The current `factlens` application remains separate. Open: DNS for the two public hostnames, R2 credentials and bucket readiness, Docker Hub pull access on the VM, a green GitHub image run, certificate renewal, and the first production smoke run.

## Goal

The API, worker and public site run in a real environment, built from images in CI, configured only by their own variables, with health checks the platform can use, and with the database migrated as a separate release step. Everything after this (abuse controls, error tracking, SEO, consent) is tested against that environment.

## Current state (checked in the code)

- Each app has a production start command: API `node dist/main.js`, worker `node dist/main.js`, newsroom `next start --port 3100`, site `next start`.
- `packages/config` already refuses production without S3 storage, backend sign-in settings and `INTERNAL_API_TOKEN`.
- The API listens on `API_PORT`/`API_HOST`. The worker has a health server on `WORKER_HEALTH_PORT`. The API has `/health/live` and `/health/ready`. The site has no health route.
- `infrastructure/docker-compose.yml` runs local PostgreSQL, Redis and RustFS only. There are no Dockerfiles.
- CI (`.github/workflows/ci.yml`) runs `pnpm check`. It builds no images.
- `docs/13-observability-and-operations.md` says: images built by GitHub Actions with pinned Node and pnpm, dependency scans, managed services first, and each service deployed independently.

## Decisions needed from you

1. **Platform (decided).** One VPS runs every service in Docker Compose behind the host's shared Nginx (TLS through certbot and Let's Encrypt; routing; ADR-066, ADR-073): the public site, the API, the worker, the newsroom, PostgreSQL and Redis. Cloudflare R2 stores media through its S3 API. Only the shared proxy publishes ports 80 and 443; PostgreSQL, Redis and the worker stay on the isolated backend network. Trade-off: we run the database ourselves, so encrypted backups to R2 and a restore drill are our job (D7).
2. **Domains (decided 30 Nov 2026).** The public site is `www.factlens.ciphertextlabs.com` and the newsroom is `newsroom.factlens.ciphertextlabs.com`. The API stays on the private Docker network; `AUTH_ISSUER=https://api.factlens.ciphertextlabs.com` is a token identifier, not a public endpoint, so it needs no DNS record. When the product moves to its real domain, change the service environment files (`AUTH_ISSUER`, `NEWSROOM_BASE_URL`, `PUBLIC_SITE_HOSTS`, `PUBLIC_SITE_URL`) and the two DNS records. Sign-in is tied to `AUTH_ISSUER`, so a change there signs everyone out. The site and the API stay under one parent domain, so the media rewrite does not need a second origin.
3. **Migrations.** Run them as a release step before the new API starts (recommended), not on app start.

## Tasks (proposed)

| ID | Task | Owner |
| --- | --- | --- |
| D1 | Dockerfiles for the API, the worker and the site: multi-stage, pinned Node 22 and pnpm 12.9.1, non-root user, only production dependencies in the final image, no `.env` copied in | Codex |
| D2 | CI: build the three images on `main` and check they start (not run), with a dependency scan step | Codex, Claude reviews |
| D3 | Per-service environment matrix: the variables each service receives in production, and a check that a service refuses to start with another service's secrets | Claude (config is critical) |
| D4 | Health for the platform: the site gets a `/health` route; the worker and API probes are wired to the platform | Codex (site route), Claude (probe wiring) |
| D5 | Migration release step: `migrate up` runs once per release before the API starts; a failed migration stops the release | Claude (migrations are critical) |
| D6 | Staging environment (a second VPS, or a second compose project on the same host if budget requires), and a smoke-test runbook (sign-in, a published item, a card render, a poll vote, the 503 page with the API stopped) | Claude |
| D7 | Backups and one restore drill: nightly `pg_dump` encrypted and copied to an R2 bucket with a retention rule, a restore into a scratch database, and the result recorded | Claude |

## Order

D1 and the decisions run first. D2 needs D1. D3 and D5 can run in parallel with D2. D4 needs D1. D6 needs D1 to D5. D7 can run any time after the database exists.

## Verification

- D1 and D2: the images build in CI and the three containers start with a valid environment and exit with a clear error without one.
- D6: the smoke-test runbook is run end to end once, and each step is recorded.
- D7: the restore is checked against row counts from before the backup.

## Risks

- One VPS is a single point of failure. Acceptable at launch scale; the restore drill (D7) and a documented rebuild steps are what make it recoverable.
- Self-run PostgreSQL: a missing backup is a permanent loss. D7 must pass before any real content is loaded.
- Images that contain secrets are a leak. D1 must check that no `.env` file reaches an image.

## Sign-in keys and the first administrator (added with auth plan A9)

- Node 24.7 or later runs the API, because password hashing uses Node's built-in Argon2id.
- Once per environment: `pnpm --filter @fact-lens/api auth:keygen` prints `AUTH_SIGNING_KEY` and `AUTH_ENCRYPTION_KEY`. Keep them in the VM's environment file, never in git. A new signing key signs out everyone.
- Set `AUTH_ISSUER` (the API's public address) and `NEWSROOM_BASE_URL` (the newsroom's public address). Production refuses to start without the four `AUTH_*` and `NEWSROOM_BASE_URL` settings.
- Create the first administrator with `pnpm --filter @fact-lens/api auth:bootstrap -- --email <address> --name "<name>"`. It prints a one-time link (valid 72 hours) to set a password and an authenticator app. It refuses once an administrator exists.
- The API should not be reachable from the internet except through the public site or the newsroom. Behind them, set `TRUST_PROXY=true` on the API and `SITE_TRUST_PROXY=true` on the site (only behind one proxy that appends to `X-Forwarded-For`); set `NEWSROOM_TRUST_PROXY=true` on the newsroom when it sits behind one (ADR-048, ADR-050). Without these, poll votes, view counts and search share one address, and every editor's sign-in shares the newsroom's limit.
- Before launch: the external security review, and the full common-password list (docs/plans/auth-in-app.md, A8).

## Deployment model (decided 30 Nov 2026, ADR-072)

This supersedes the staging-first wording in the tasks above where they differ.

- **Application name: `factlensv2`.** The compose project is `factlensv2`, and on the VM the stack lives in `/opt/platform/apps/factlensv2`. The existing `/opt/platform/apps/factlens` is the previous application and is not changed by this deployment. The Docker Hub namespace is `imran110219` (decided by the owner, 4 Dec 2026).

- **One environment and one branch.** Production only, from `main`. The stack in `deploy/staging/` is used as the production stack; a separate staging host is not planned.
- **Images from Docker Hub.** CI builds `factlens-api`, `factlens-worker`, `factlens-web` and `factlens-newsroom` on `main`, after the tests, and pushes each to Docker Hub, in the `imran110219` namespace (`imran110219/factlens-api` and so on), tagged with the commit SHA, after the scans pass. CI logs in with the repository secrets `DOCKERHUB_USERNAME` and `DOCKERHUB_TOKEN`. The VM never builds images. Compose pulls the pinned tags instead of building them (`build:` is removed from the production file).
- **One deploy script.** `deploy/staging/deploy.sh` runs on the VM with a 40-character SHA, pulls the pinned images, starts PostgreSQL and Redis, applies migrations and requires exit 0 before starting the apps, waits for health checks, then records the SHA. Rolling back uses the same script with the previous SHA.
- **Configuration.** One settings file on the VM at `/opt/platform/shared/env/factlensv2/.env`, never in git or an image, template `deploy/staging/factlensv2.env.example` (ADR-074). `compose.yaml` maps each service only the variables it owns, so the D3 guard still sees each service with only its own secrets.
- **Shared ingress (decided 2 Dec 2026, ADR-073).** The VM already runs Nginx for several projects on ports 80 and 443. The Fact Lens Compose project does not publish ports or start another proxy. The site, newsroom and API join the existing `internal_apps` network; data and worker services stay on the isolated `factlensv2_backend` network. (ADR-075 changes the data part: PostgreSQL and Redis are the VM's shared services on `data_private`.) Nginx configuration and certificates stay under `/opt/platform/reverse-proxy`.
- **Domains.** `ciphertextlabs.com` subdomains until the product is ready. Changing to the real domain means changing `.env.prod` and DNS, and then re-issuing the certificate.
- **Legacy site.** The old cipher-press site is served from a legacy subdomain for a limited number of days after cutover. Its addresses redirect to the new site once the redirect decision is made.
- **Storage.** The new application uses the same Cloudflare R2 account as the legacy site, in its own bucket `factlens-prodv2` for media. The legacy site's bucket is not used by the new application, and the new application's access key is limited to `factlens-prodv2` (a separate token from the legacy one). There is no separate backup bucket: database backups go to `factlens-prodv2` under the `backups/` prefix, with a lifecycle rule for that prefix only. The media key can reach them too, so the encryption and the host-only passphrase are the protection.

Decided: the Docker Hub namespace is `imran110219` (4 Dec 2026), not `factlens`. Still to decide: the legacy subdomain's name and how many days it stays up; and whether `deploy/staging/` is renamed to `deploy/` (cosmetic).

## Status

- **D1 (Dockerfiles): committed (`f46d2db`), pushed.** `.dockerignore`, `apps/api/Dockerfile`, `apps/worker/Dockerfile`, `apps/web/Dockerfile`. Checks in `docs/plans/deployment/results/D1.txt`. Node 24 (not the Node 22 in the table above) because the API needs `node:crypto` argon2 (Node 24.7+).
- **D2 (CI image job): committed (`0fd7812`).** The base image is pinned by digest. The runtime stage removes npm and corepack, which carried high advisories (undici 6.28.0, brace-expansion) that were not in the app. The test job in `ci.yml` moves from Node 22 to 24: on Node 22 `crypto.argon2` is undefined, so `hashPassword` cannot run in CI. The `images` job builds four images for linux/amd64 after `check`, tests startup, scans with Trivy and publishes SHA tags to Docker Hub. The 30 Nov 2026 run stopped during `pnpm install` because `msgpackr-extract` was not explicit in the pnpm build policy; that policy is now explicit. The site image build now receives the internal API URL. A new green GitHub run is required before deployment.
- Still open: the CI test job's checks on Node 24 are unconfirmed until the next green run. The latest run on `main` (`d834e98`) failed in the Chromium browser tests (three tests failed and one was flaky), so the `images` job did not run and no SHA exists yet. Locally, the same suite passes with default settings (1,099 of 1,099); a `CI=1` run to match CI's two workers and retries was in progress when this was written.
- **D3 (environment matrix and guard): committed (`08e04d7`).** `docs/plans/deployment/env-matrix.md` lists each service's variables, its secrets and the production rule for each. In `packages/config`, `SERVICE_SECRETS` records which service owns which secret, and each production loader refuses another service's secret (blank values are fine, development is unaffected). Tests: 22 config tests pass, including 7 new ones. Checks: the API, worker and newsroom test suites pass (DB, Redis and S3 tests skipped without their variables); typecheck passes. End to end: the built worker in production refuses `AUTH_SIGNING_KEY` and names it.
- **D4 (health for the platform): committed (`a419dda`).** The site has `/health` (liveness only, no API call, outside the language routing: the proxy matcher excludes it). Each image has a `HEALTHCHECK` that runs inside the container: the API on `/health/live`, the worker on `/health` (503 when the dispatcher is stale or the database cannot be read), the site on `/health`. Checked with real Postgres and Redis: the API stays live through a database outage and its readiness goes to 503 and back. The platform should use `/health/ready` only where a 503 should take the API out of rotation.
- **D5 (migration release step): committed (`a8060e7`).** `apps/api/src/release/migrate.ts` (compiled to `dist/release/migrate.js`, script `release:migrate`) applies the pending migrations and exits 1 on the first failure. It reads only `DATABASE_URL`. The API never migrates on start. Run it from the API image before the new API starts: `docker run --rm -e DATABASE_URL=... <api image> node dist/release/migrate.js`. The platform must wait for exit 0 before starting the API (D6 wires this).
- **D6 (stack and runbook): built; production wiring is being prepared.** `deploy/staging/` uses the `factlensv2` Compose project with the VM's shared PostgreSQL and Redis (ADR-075), pins images by SHA, runs migrations before the apps, and reuses the VM shared Nginx via the existing `internal_apps` network (ADR-073); it does not bind ports 80/443. The runbook covers first deployment, proxy configuration, certificate issuance and smoke checks. The site renders on request and its image uses `http://api:4000`. As of 5 Dec 2026: DNS for both hostnames points at the VM with the proxy off; the R2 endpoint and key are in the VM's settings file; the `factlensv2` role and database exist; the HTTP-only Nginx config is live; and the certificate for both hostnames is issued (expires 4 Mar 2027). Not done: the AUTH signing keys, the TLS Nginx config (it needs the containers running), the first deploy, and the smoke run.
- **D7 (backups and one restore drill): committed (`51ea763`), drilled locally.** `deploy/staging/backup/backup.sh` (pg_dump, AES-256 with PBKDF2, SHA-256, upload) and `restore.sh` (checksum before decryption, refuses the live container). The drill ran against a seeded database and a local RustFS standing in for R2: negative checks refused correctly, and the restore matched 62 tables and 19,009 rows (`results/D7-row-counts.tsv`). Not verified: R2 itself, the bucket's lifecycle rule, and the nightly cron on a host. Runbook: `docs/plans/deployment/runbook-backup.md`.
