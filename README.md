# Fact Lens

Bangla and English news platform. This is the main repository; the rebuild plan is in [`docs/`](docs/README.md), and [what is built and what is not](docs/22-implementation-status.md) is kept next to it.

| Path | What |
| --- | --- |
| `apps/web` | Public site (Next.js 16), imported from `fact-lens-web` with its history. Mock data for now; it does not call the API yet. |
| `apps/api` | NestJS on Fastify API. News items and the editorial workflow, comments, assignments, sources, the media library, a public read model, feature flags, audit. Owns the PostgreSQL schema (`apps/api/migrations`) and the seed. |
| `apps/newsroom` | The editorial workspace (Next.js): sign-in (a password and an authenticator code; a one-click quick sign-in in development), desk queue, news item workspace with a rich-text editor, media library, configuration. Reaches the API only through its own server. |
| `apps/worker` | BullMQ worker: outbox dispatcher, job runtime, scheduled publishing. Changes news item state only through the API. |
| `tools/dev-idp` | A fake OpenID Connect provider for local use and tests. The newsroom no longer signs in through it (ADR-046). Development only. |
| `packages/config` | Typed environment validation for each app. |
| `packages/contracts` | Shared schemas, enums and the news item body contract. |
| `infrastructure/` | Local PostgreSQL, Redis and RustFS, an S3-compatible server (`pnpm infra:up`). |
| `docs/` | The plan and what is built: start at [`docs/README.md`](docs/README.md) and [`docs/22-implementation-status.md`](docs/22-implementation-status.md). |

## Start

The quickest way is one command. It checks the tools, creates `.env` if needed, starts PostgreSQL, Redis and RustFS (S3-compatible storage) with Docker if they are not already running, applies the migrations and seed, then starts the apps one after another (dev identity provider, API, worker, newsroom, web), each only after the previous one answers its health check:

```bash
pnpm install
./run.sh            # Ctrl-C stops everything; ./run.sh -d runs in the background
./run.sh status     # what is running      ./run.sh logs api   # follow a log      ./run.sh stop
```

To sign in to the newsroom (http://localhost:3100): with `DEV_QUICK_LOGIN=true` pick an account under **Quick sign-in**, one per role. Without it, create the first administrator with `pnpm --filter @fact-lens/api auth:bootstrap -- --email <address> --name "<name>"`, which prints a one-time link.

If PostgreSQL is already running on the port in `DATABASE_URL`, `run.sh` uses it, but first checks that the login in `.env` works. When it does not (for example your own PostgreSQL has no `factlens` login), it prints the exact `psql` commands that create it, or you can point `DATABASE_URL` at a login you already have. It changes nothing in your database. A login that is used for the test suites also needs `CREATEDB`.

Options: `--no-infra` (do not start Docker services), `--no-web`, `-d`/`--detach`. Logs and process ids are in `.run/`. If a service does not come up, `run.sh` prints its last log lines and stops the ones it started. To start the pieces yourself:

```bash
pnpm install
pnpm env:init       # creates the root .env from .env.example, with random secrets
pnpm infra:up       # PostgreSQL, Redis and RustFS; needs Docker
pnpm --filter @fact-lens/api migrate up   # apply migrations
pnpm --filter @fact-lens/api seed         # desks, categories, default config, feature flags, and the cipher-press articles from apps/api/seed-data/legacy (idempotent)

pnpm dev:idp        # fake OpenID Connect provider on :4300 (development only; the newsroom signs in through the backend)
pnpm dev:api        # http://localhost:4000/health/live (uploads go to .data/media)
pnpm dev:worker     # health at :4100/health; needs the API running
pnpm --filter @fact-lens/worker outbox:requeue   # puts parked outbox rows back in the queue (optional ids after it)
pnpm dev:newsroom   # http://localhost:3100
pnpm dev:web        # http://localhost:3000 (Bangla), /en (English); has its own setup

pnpm check          # lint, typecheck, test, build for every workspace
pnpm --filter fact-lens-web exec playwright install chromium   # once: the browser for the public site tests
pnpm --filter fact-lens-web test:e2e:chromium                    # browser tests (Chromium); CI runs them after pnpm check
```

CI also runs a production dependency audit (`pnpm audit --prod --audit-level high`) and a gitleaks scan of the whole history (`gitleaks detect --source . --config .gitleaks.toml`; the allowlist of test fixtures is in `.gitleaks.toml`). A high or critical advisory, or a secret, fails the build (ADR-061).

## Configuration

The API, the worker, the newsroom and the dev identity provider share **one** file: `.env` in the repository root. Copy `.env.example` (or run `pnpm env:init`) and edit it. Each app reads only its own variables, and the file is ignored by git. `pnpm env:init` never replaces a value in an existing `.env`; it only fills secrets that are still blank.

- Variables that must agree across apps appear once: `DATABASE_URL`, `REDIS_URL`, `INTERNAL_API_TOKEN` (API and worker), `API_BASE_URL` (worker and newsroom), `OIDC_ISSUER` (API, while an external provider is configured).
- `GEMINI_API_KEY` (API only, optional) turns on the newsroom's "Generate with Gemini" and "Translate with Gemini" buttons; `GEMINI_MODEL` changes the model. Without the key the buttons report that suggestions are not set up. The news text is sent to Google when a button is used. The buttons also need the `ai.assist` feature flag turned on in the Configuration screen; it starts off, and while it is off the buttons answer that AI is turned off.
- `SITE_SOCIAL_FACEBOOK_URL`, `SITE_SOCIAL_YOUTUBE_URL`, `SITE_SOCIAL_X_URL`, `SITE_SOCIAL_INSTAGRAM_URL`, `SITE_SOCIAL_LINKEDIN_URL`, `SITE_CONTACT_EMAIL`, `SITE_CONTACT_PHONE` and `SITE_CONTACT_ADDRESS` (API only, optional) are the public site's social accounts and contact details. They are served read-only at `GET /public/site/social-links` and `GET /public/site/contact`; the newsroom does not edit them, and a change needs a new start. A social address must be an https address on its network's own domain, or the API does not start. Empty means not set: the site keeps its default social links and shows no contact detail.
- `PUBLIC_SITE_HOSTS` (API only, optional) is the public site's own host names, comma separated, so the view statistics can tell a visit from one of its pages to another (internal) from search, social and direct visits. `ANALYTICS_ROLLUP_MS` (worker only, optional, default 300000) is how often the worker adds finished hours of the view counters to the durable table. Counting views is off until the feature flag `analytics.news_views` is turned on in the newsroom.
- Sign-in inside the backend (ADR-046): `AUTH_SIGNING_KEY` and `AUTH_ENCRYPTION_KEY` come from `pnpm --filter @fact-lens/api auth:keygen`; `AUTH_ISSUER` and `NEWSROOM_BASE_URL` name the API and the newsroom. Production requires them. `SESSION_HOURS` (1 to 720, default 8) sets how long a sign-in lasts before the person must sign in again (ADR-076). Set `RESEND_API_KEY` and `MAIL_FROM` (both or neither) to email invitations and password resets (ADR-063). The first administrator is created with `pnpm --filter @fact-lens/api auth:bootstrap -- --email <address> --name "<name>"`, which prints a one-time link.
- `DEV_QUICK_LOGIN` (API, newsroom and seed; development only; default off, and `.env.example` turns it on) seeds one account for every role on `@dev.factlens.test` (`pnpm seed`) and lists them on the newsroom sign-in page, one click each, with no password and no authenticator code. Only those accounts can be entered this way, every use is audited, and the environment check refuses the setting when `NODE_ENV=production`. An existing `.env` keeps its values: add `DEV_QUICK_LOGIN=true`, run the seed and restart.
- `FACTLENS_API_URL` (`apps/web` only, optional) makes the public site read the API: its news, article, category, analysis, topic, region and search pages, the header menu, social links, contact details, daily poll and ads (see `docs/22-implementation-status.md` for what is wired). Leave it unset to keep mock content. `./run.sh` sets it for you to `http://localhost:$API_PORT` (and `PUBLIC_SITE_URL` to `http://localhost:3000`); put `WEB_USE_API=false` in `.env` to run the site on mock content instead.
- `NEWSROOM_TRUST_PROXY` (newsroom, optional, default off) is set to `true` only when the newsroom runs behind one proxy that appends the editor's address to `X-Forwarded-For`. The newsroom then passes that address to the API for the sign-in limits; with it off, the API counts sign-in attempts per the newsroom's own address. Set `TRUST_PROXY=true` on the API at the same time when the newsroom is in front of it.
- `PUBLIC_SITE_URL` (`apps/web` only, optional) is the public address of the site (for example `https://example.org`, with no trailing slash); it is used by the sitemap and robots.txt.
- `SITE_TRUST_PROXY` (`apps/web` only, optional, default off) is set to `true` only when the site runs behind one proxy that appends the reader's address to `X-Forwarded-For`. The site then passes that address to the API for poll votes and view counts; with it off, it passes none. Set `TRUST_PROXY=true` on the API at the same time when the site is in front of it.
- `POLL_HASH_SECRET` and `TRUST_PROXY` (API only, optional) control poll voting. Each network address may vote once per poll. Behind a proxy or the public site, set `TRUST_PROXY=true` only if the API cannot be reached any other way, or the one-vote-per-address rule can be faked. `TRUST_PROXY=true` assumes exactly one proxy in front: the client address is the entry that proxy appended, never the first entry the client sent. With it on, a request that carries no `X-Forwarded-For` has no address, so the per-address rules are skipped for it.
- `ADS_REDIRECT_SECRET` (API only, optional, 32+ characters) signs the advertising click links (ADR-070). The setup script fills it in; blank turns every click link off.
- `FEED_SCAN_MS` and `FEED_ALLOW_PRIVATE_HOSTS` (worker only, optional) control the source inbox's RSS fetching. Leave private hosts off outside development: it is what keeps a feed address from reaching inside the network. Nothing is fetched until the `ingestion.rss` feature flag is turned on in the Configuration screen; it starts off.
- Other settings are commented in `.env.example`, which says what each one does: `API_HOST`, `API_PORT`, `AUTH_AUDIENCE`, `FS_STORAGE_DIR`, `JOB_CONCURRENCY`, `LOG_LEVEL`, `MAX_UPLOAD_MB`, `NODE_ENV`, `OIDC_AUDIENCE`, `OIDC_CLIENT_ID`, `OIDC_CLIENT_SECRET`, `OIDC_JWKS_URI`, `OIDC_REQUIRE_MFA`, `OIDC_ROLES_CLAIM`, `OIDC_SCOPE`, `OUTBOX_POLL_MS`, `S3_ACCESS_KEY_ID`, `S3_BUCKET`, `S3_FORCE_PATH_STYLE`, `S3_REGION`, `S3_SECRET_ACCESS_KEY`, `SCHEDULE_SCAN_MS`, `SESSION_SECRET`, `STORAGE_DRIVER`, `WORKER_HEALTH_HOST` and `WORKER_HEALTH_PORT`.
- A variable set in the shell or by a deployment wins over the file.
- The root `.env` is for development. In a deployment each service gets only its own variables from the platform's secret store; the newsroom, for example, should not be given the database password.
- Test settings (`TEST_DATABASE_URL` and the others below) are not read from the file. Pass them in the shell.

```bash
# Database tests are skipped unless TEST_DATABASE_URL points at a Postgres server
# (worker queue tests also need TEST_REDIS_URL, and the storage tests TEST_S3_ENDPOINT):
TEST_DATABASE_URL=postgres://factlens:factlens@localhost:5432/postgres TEST_REDIS_URL=redis://localhost:6379 pnpm check
```

Agent and contributor rules: [`AGENTS.md`](AGENTS.md). `apps/web` has its own rules in `apps/web/AGENTS.md`.

## Testing storage against an S3-compatible server

CI runs the storage tests against a real S3-compatible server (RustFS, the same image as `infrastructure/docker-compose.yml`). To do the same locally (needs Docker):

```bash
pnpm infra:up
TEST_S3_ENDPOINT=http://localhost:9000 TEST_S3_ACCESS_KEY=factlens TEST_S3_SECRET_KEY=factlens-local \
  TEST_S3_VERIFIES_SIGNATURES=true TEST_DATABASE_URL=postgres://factlens:factlens@localhost:5432/postgres \
  pnpm --filter @fact-lens/api test
```

Without `TEST_S3_ENDPOINT` those tests are skipped, and on CI a missing service fails a guard test instead of skipping silently.

