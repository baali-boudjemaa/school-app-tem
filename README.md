# School Management — Desktop App

Electron + Next.js + Prisma, with Postgres running **locally embedded** inside the app
(via `embedded-postgres`) — fully offline, single machine/branch.

## Project layout

```
electron/           # Electron main process, preload, embedded Postgres manager
prisma/schema.prisma # Data model: students, classes, subjects, attendance, grades
src/pages/           # Next.js pages + API routes (pages router)
```

## First-time setup

```bash
npm install
```

`postinstall` runs `prisma generate` automatically.

## Development

In dev mode, the app expects a real Postgres instance running locally (embedded-postgres
is only wired up for the packaged build, to keep the dev loop fast). Easiest way:

```bash
docker run --name school-dev-db -e POSTGRES_PASSWORD=dev -e POSTGRES_USER=school_admin \
  -e POSTGRES_DB=school_db -p 5433:5432 -d postgres:16
```

Then run the initial migration once:

```bash
npx prisma migrate dev --name init
```

Then start both Next.js and Electron together:

```bash
npm run dev
```

This runs `next dev` on port 3210 and launches the Electron shell pointed at it.

## Building the desktop app

```bash
npm run dist
```

This will:
1. `next build` with `output: 'standalone'` (bundles a minimal Node server + deps)
2. Compile the Electron main/preload scripts
3. Run `electron-builder`, which packages everything (including the Prisma engine and
   the embedded-postgres binaries, unpacked from asar so they can execute) into an
   installer for your OS in `release/`

On first launch of the packaged app:
- `embedded-postgres` initializes a fresh Postgres data directory under
  the OS's app-data folder (`app.getPath('userData')/pgdata`)
- `prisma migrate deploy` runs automatically against it
- Next.js starts as an embedded HTTP server on `localhost:3210`
- The Electron window loads that local URL

## Adding new migrations

During development, edit `prisma/schema.prisma`, then:

```bash
npx prisma migrate dev --name your_change_name
```

Commit the generated `prisma/migrations/*` folder — those files are what
`migrate deploy` applies on each user's machine on next launch.

## Backups

The dashboard has a "Save backup now" button — it invokes `pg_dump` (bundled with
embedded-postgres) via an Electron IPC handler and lets the school admin save a
`.sql` file anywhere (USB drive, cloud-synced folder, etc.). There is no restore UI
yet — see `electron/postgres-manager.ts` to extend it (`pg_restore` or `psql -f`).

## Notes / things to decide before shipping

- **Data model**: the schema here (Student, Teacher, SchoolClass, Subject,
  Attendance, Grade) is a starting point — extend per your school's actual needs
  (fees/payments, timetables, staff accounts with auth, etc.)
- **Auth**: no login/auth is wired up yet. If multiple staff members will use the
  same installed app, add a login screen backed by the `User` model already in
  the schema (bcrypt the `password` field — currently stored as plain text as a
  placeholder).
- **Auto-update**: not configured. If schools will need updates pushed to them,
  look at `electron-updater` (works alongside `electron-builder`).
