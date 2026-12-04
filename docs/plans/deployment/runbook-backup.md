# Runbook: database backups and restore (D7)

The staging database is the only copy of the content. The backup is a nightly, encrypted `pg_dump` of the running database, uploaded to a bucket that only backups use. Scripts: `deploy/staging/backup/backup.sh` and `restore.sh`.

## One-time setup (on the host)

1. Use the media bucket `factlens-prodv2` with the backup prefix `backups/`. Backups have no bucket of their own. The key in `backup.env` is the media key; R2 keys are scoped per bucket, not per prefix, so the protection is the encryption: keep the passphrase file on the host only.
2. Add a **lifecycle rule** on the bucket, filtered to the prefix `backups/`, that deletes objects older than 14 days, so media is never affected. Retention is not done by the script (there is no delete code to get wrong). Check the rule exists in the dashboard.
3. Create the passphrase file, readable only by root, and keep a second copy somewhere that is not the host (a password manager, a printed copy in a safe). Without it, no backup can be read:
   ```bash
   openssl rand -base64 48 > /root/factlens-backup.pass && chmod 600 /root/factlens-backup.pass
   ```
4. Copy the settings and fill them in:
   ```bash
   cp deploy/staging/backup/backup.env.example deploy/staging/backup/backup.env
   chmod 600 deploy/staging/backup/backup.env
   ```
5. Run one backup by hand and check it appears in the bucket:
   ```bash
   deploy/staging/backup/backup.sh
   ```
6. Schedule it nightly (root's crontab), logging to a file:
   ```bash
   0 2 * * * /path/to/fact-lens/deploy/staging/backup/backup.sh >> /var/log/factlens-backup.log 2>&1
   ```

## Each backup

`backup.sh` dumps only the `factlensv2` database from the VM's shared `postgres` container (ADR-075; the host's nightly job covers every database, this one adds an encrypted copy) with `pg_dump --format=custom`, encrypts it with AES-256-CBC (PBKDF2, 600,000 iterations), writes a SHA-256 checksum next to it, and uploads both to the bucket as `factlens-<UTC time>.dump.enc` and `.sha256`. It exits non-zero on any failure; the cron log records it.

## Restore

Restoring replaces data, so do it into a **new** database first, check it, and only then switch the API to it.

1. Stop writes: `docker compose stop worker api`. The newsroom and the site can stay up; they will show errors while the API is down.
2. Pick the backup key from the bucket under `backups/` (the newest one before the incident). The key includes the prefix, for example `backups/factlens-<timestamp>.dump.enc`.
3. Restore into a scratch database on the VM's shared PostgreSQL (ADR-075), named `factlensv2_restore` or starting with it, for example `factlensv2_restore_drill`:
   ```bash
   deploy/staging/backup/restore.sh backups/factlens-<time>.dump.enc postgres factlensv2_restore_drill
   ```
   The script checks the checksum before decrypting. It refuses any target name that does not start with `factlensv2_restore`, and it refuses the live `factlensv2` database (`BACKUP_DATABASE`). So the drop it runs can only touch a scratch database. Other applications' databases on the shared server are never a valid target.
4. Compare row counts with the live database (the same query as in the drill, `results/D7-row-counts.tsv` for the method), and check the latest news items by hand.
5. Point the API at the restored database (`DATABASE_URL` in the factlensv2 env file), then `docker compose up -d`. Run the migration step first if the restored schema is older than the release.

## Drill (once per quarter, and after any change to the scripts)

The drill restores a backup into a scratch database and compares row counts with the source. It was run once on 27 November 2026 with a local RustFS standing in for R2, from a seeded database:

- Restore into the live container: refused (exit 1).
- Wrong passphrase: fails at decryption (exit 1).
- Checksum does not match: refused before decryption (exit 1).
- Restore into the scratch database: exit 0. Row counts match on all 62 tables and 19,009 rows, and all 36 migrations are recorded.

Not tested here: the real R2 endpoint, the lifecycle rule, and the cron job on a host. These are checked on the first real run.
