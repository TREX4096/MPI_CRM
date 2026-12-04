# Backup and Restore Procedure

Per PLAN.md section 27.1: **the Supabase Free plan does not provide the
same backup/recovery guarantees as a paid production plan.** Point-in-time
recovery (PITR) and automated daily backups require upgrading the Supabase
project to a paid tier before any real institutional data goes live. This
document covers the manual procedure available today, and what changes
once that upgrade happens.

## Current plan (Free): manual backup via Supabase Dashboard

1. Supabase Dashboard → the project → **Database → Backups**.
2. Free-tier projects do not get scheduled backups; use **Database →
   Backups → "Download backup"** (or Database → the SQL editor's export)
   to take a manual snapshot before any risky change (a migration, a bulk
   data import, enabling a pilot with real student/faculty records).
3. Store the downloaded `.sql`/dump file somewhere outside Supabase itself
   (it is the only copy) — e.g. the institution's own secure storage, not
   a personal device. Treat it as containing personal data (PLAN.md's data
   classification) and handle accordingly.

## Manual backup via `pg_dump` (same data, from any machine with Postgres client tools)

```
pg_dump "$DIRECT_URL" --format=custom --file=mpi-backup-$(date +%Y%m%d).dump
```

Use `DIRECT_URL` (not the pooled `DATABASE_URL`) — `pg_dump` needs a
direct, non-pgbouncer connection. This was not run from this development
environment because it has no `pg_dump`/`psql` client installed; run it
from a machine that has the Postgres client tools (or Supabase's own
dashboard export, above) before relying on it.

## Restore

```
pg_restore "$DIRECT_URL" --clean --if-exists --format=custom mpi-backup-YYYYMMDD.dump
```

`--clean --if-exists` drops existing objects before recreating them from
the dump — this **overwrites the live database**. Never run this against
the production project without first taking a fresh backup of its
*current* state (in case the restore itself needs to be undone) and
without the institution's sign-off, since it is exactly the kind of
destructive, hard-to-reverse operation PLAN.md's "never silently overwrite
published records" principle is about.

## Not yet tested end-to-end

A real restore drill (take a backup, restore it into a throwaway Supabase
project, confirm the app runs against the restored copy) has **not** been
performed — this development environment has no Postgres client tools to
drive it, and running one against the live project would be destructive.
Before a real pilot with institutional data goes live, run this drill
once, using a second, disposable Supabase project as the restore target,
not the production one.

## Before upgrading to a paid Supabase tier

Once the project moves to a paid plan, point-in-time recovery and
automated daily backups become available under Database → Backups with
no extra setup — re-verify this document still matches what the dashboard
offers at that point, since Supabase's own backup UI may have changed.
