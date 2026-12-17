# Runbook: first deploy and smoke test (D6)

Use this for the first production deploy and after any change to the stack. Each step records PASS or FAIL, the time and who ran it, in the release notes. The host copy of `deploy/staging/` lives at `/opt/platform/apps/factlensv2/`.

## 0. Before you start (blocked items are marked)

- The production VM (`77.42.69.157`) with Docker Compose v2. Its shared Nginx already owns ports 80 and 443; the Fact Lens Compose project must not publish host ports or start another proxy.
- DNS A records for `www.factlens.ciphertextlabs.com` and `newsroom.factlens.ciphertextlabs.com`, both pointing at `77.42.69.157`. The API is reachable only through the app containers on the private Docker network; `AUTH_ISSUER` is its token identifier and does not need a public route.
- A Docker Hub read-only token configured for root on the VM. The GitHub repository also needs `DOCKERHUB_USERNAME` and `DOCKERHUB_TOKEN` so the `main` CI run can publish the private images.
- The Cloudflare R2 bucket `factlens-prodv2` and an API key restricted to that bucket (`S3_*` in the factlensv2 env file). Configure a lifecycle rule for `backups/` as described in [runbook-backup.md](./runbook-backup.md).
- The site image is built with `FACTLENS_API_URL=http://api:4000`; its Next.js rewrites are baked with the internal URL.

## 0b. Database and role on the shared PostgreSQL (once per environment)

factlensv2 uses the VM's shared PostgreSQL (ADR-075), like `delta-signal`. Run these as the shared server's superuser (its name is in the `postgres` container's `POSTGRES_USER`; do not paste it into chat). Replace `<password>` with a random value:

```sql
CREATE ROLE factlensv2 LOGIN PASSWORD '<password>';
CREATE DATABASE factlensv2 OWNER factlensv2 TEMPLATE template0;
REVOKE ALL ON DATABASE factlensv2 FROM PUBLIC;
```

`TEMPLATE template0` gives the database the server's current collation version (2.31), so it avoids the 2.41 mismatch on the older databases. Check it with `SELECT datname, datcollversion FROM pg_database;` afterwards. Redis logical DB 3 is for factlensv2; do not flush the shared Redis.

## 1. Environment file (one file for the whole stack)

Settings live in one file on the host, like the other services on this VM. It is not in git or in an image.

```bash
mkdir -p /opt/platform/shared/env/factlensv2
cp /opt/platform/apps/factlensv2/factlensv2.env.example /opt/platform/shared/env/factlensv2/.env
chmod 600 /opt/platform/shared/env/factlensv2/.env
```

Fill in every blank value. `deploy.sh` refuses to run if the file is readable by anyone but root. Use random values, never reused across environments:

```bash
openssl rand -hex 24     # INTERNAL_API_TOKEN (the one value shared by the API and the worker)
openssl rand -hex 32     # SESSION_SECRET, POLL_HASH_SECRET, and the factlensv2 database password (step 0b)
```

Put the step 0b password into `DATABASE_URL` (`postgres://factlensv2:<password>@postgres:5432/factlensv2`).

The sign-in keys come from the API image, after step 2 builds it:

```bash
docker run --rm imran110219/factlens-api:<SHA> node dist/auth/keygen.js
```

Copy `AUTH_SIGNING_KEY` and `AUTH_ENCRYPTION_KEY` into the same file. `compose.yaml` maps each service only its own variables, so a service never sees another service's secrets (env-matrix.md). Set `FACTLENS_ENV_FILE` only if the file lives somewhere else.

## 2. Deploy the stack

```bash
docker login --username <dockerhub-user>
./deploy.sh <40-character-CI-published-SHA>
docker compose --project-name factlensv2 -f compose.yaml ps -a
```

`deploy.sh` pulls the four private app images tagged with that SHA, checks that the shared `postgres` and `redis` containers are running on `data_private`, runs migrations and requires exit 0 before starting the API, worker, site and newsroom. It records the SHA after every app health check passes. To roll back, run the script with the previous SHA reported on success. The shared Nginx and all existing projects stay outside this Compose project.

If `migrate` exits non-zero, the script stops before updating the app services. Read `docker compose --project-name factlensv2 -f compose.yaml logs migrate`, fix the cause, then rerun the same SHA.

After the app containers are healthy, install the HTTP bootstrap config into the shared proxy and reload it:

```bash
cp nginx/factlensv2.bootstrap.conf /opt/platform/reverse-proxy/conf/factlensv2.conf
docker exec nginx nginx -t && docker exec nginx nginx -s reload
```

## 2b. Certificate (once per environment)

All three DNS records (the bare name redirects to `www`) must resolve to this host, and ports 80 and 443 must be reachable from the internet. Let's Encrypt checks the hosts over port 80.

```bash
docker run --rm \
  -v /opt/platform/reverse-proxy/certbot/conf:/etc/letsencrypt \
  -v /opt/platform/reverse-proxy/certbot/www:/var/www/certbot \
  certbot/certbot certonly \
  --webroot -w /var/www/certbot \
  --cert-name factlensv2 \
  -d factlens.ciphertextlabs.com -d www.factlens.ciphertextlabs.com -d newsroom.factlens.ciphertextlabs.com \
  --email <ops-address> --agree-tos --no-eff-email
```

The certificate is saved under `/etc/letsencrypt/live/factlensv2/`. Install the HTTPS config and validate before reloading:

```bash
cp nginx/factlensv2.conf /opt/platform/reverse-proxy/conf/factlensv2.conf
docker exec nginx nginx -t && docker exec nginx nginx -s reload
```

`factlensv2.conf` looks the site and newsroom containers up through Docker DNS on each request (`resolver 127.0.0.11` with a variable in `proxy_pass`), so recreating them on a deploy does not need an Nginx reload. A fixed `upstream` block would keep the old container address until a reload and answer 502 (seen on the `47deccb` deploy). Reinstall this file only when it changes.

No cron job is needed. The VM's `platform-tls-renew.timer` runs twice daily and renews every certificate that an active Nginx vhost references, including `factlensv2`, then reloads Nginx and checks the HTTPS endpoints (`/opt/docs/OPERATIONS_RUNBOOK.md`, Automated TLS Renewal). Confirm the factlensv2 lineage appears in its next run: `journalctl -u platform-tls-renew.service`.

## 3. Reference data (once per environment, safe to repeat)

```bash
docker compose --project-name factlensv2 -f compose.yaml run --rm migrate node dist/seed/run.js
```

This seeds desks, categories, default configuration, feature flags and the imported cipher-press articles. It needs `DATABASE_URL` only. Expect exit 0.

Every feature flag starts off. If the release should have AI suggestions or RSS feed scanning, turn `ai.assist` and `ingestion.rss` on in the Configuration screen after the first administrator signs in (step 4), and record who did it and why. The seed does not overwrite a flag that is already set.

## 4. First administrator (once per environment)

```bash
docker compose --project-name factlensv2 -f compose.yaml run --rm api node dist/auth/bootstrap.js --email <address> --name "<display name>"
```

It prints a one-time link valid for 72 hours. Open it in a browser, set a password and an authenticator app. Do not paste the link into chat, tickets or logs. The command refuses to run once an administrator exists.

## 5. Smoke tests

| # | Check | How | Expected |
| --- | --- | --- | --- |
| 1 | Health | `curl -s https://www.factlens.ciphertextlabs.com/health` and `curl -s https://newsroom.factlens.ciphertextlabs.com/health` | 200 `{"status":"ok"}` on both |
| 2 | Sign-in | Open `https://<NEWSROOM_HOST>/sign-in`, sign in with the password and the authenticator code | The desk queue opens. A wrong code is refused |
| 3 | Published item | In the newsroom, create an item with a body, assign a desk, move it to publish, then open its page on the site | The item is on the site at `/story/<slug>-<id>` (200), and the newsroom shows it as published |
| 4 | Card render | On the published item, generate its card (if the card panel is built for this release) | The card image loads on the item and on the site |
| 5 | Poll vote | On the site, vote in the featured poll, then vote again from the same browser | The first vote counts; the second is refused and the count does not change |
| 6 | Unavailable page | `docker compose --project-name factlensv2 -f compose.yaml stop api`, then `curl -si -H 'Accept: text/html' https://www.factlens.ciphertextlabs.com/` | 503 with the Bangla unavailable page; `/health` on the site still 200 |
| 7 | Recovery | `docker compose --project-name factlensv2 -f compose.yaml start api`, wait for `healthy`, then load the site again within 10 seconds | 200 again (the site caches the API check for 10 seconds) |

Checks 2 to 5 need a browser and a person. Record them as done by hand. Checks 1, 6 and 7 can be scripted.

## 6. After the run

- Keep `docker compose ps -a` and the migrate log with the release notes.
- If any check fails, stop the release. A failed migration is not rolled back automatically: fix forward, or restore from the backup taken before the release (D7).
