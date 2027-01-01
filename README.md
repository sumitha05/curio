# Curio

Personal knowledge graph: capture concepts, connect them, and keep the journey that led to them.
Next.js (App Router) · Tailwind · Drizzle ORM · Postgres (Neon) · Auth.js (Google and GitHub sign-in).

## Run it locally

```bash
npm install
npm run dev
```

Open http://localhost:3000. With no `.env.local`, the app uses a local database in `./.local-db`
and a built-in dev user, so nothing else needs setting up.

## Going online

Hosted on Vercel, with a Neon Postgres database. Set these in the Vercel project (see `.env.example`):

1. `DATABASE_URL`: added automatically when Neon is connected from Vercel's Storage tab.
2. `AUTH_SECRET`, plus the keys for at least one sign-in method:
   - `AUTH_GITHUB_ID`, `AUTH_GITHUB_SECRET`: a GitHub OAuth app, callback URL `<your site>/api/auth/callback/github`.
   - `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`: a Google OAuth web client, redirect URI `<your site>/api/auth/callback/google`.
3. `ALLOWED_EMAILS`: `*` lets everyone sign in, or give a comma-separated list of emails. If it is empty, nobody can.
4. Optional: `SUPPORT_URL`, `SOURCE_URL` and `CONTACT_EMAIL`, which the app, the privacy page and the terms show.

Each production deploy runs new database migrations before building (`vercel-build` in `package.json`).

After changing `src/db/schema.ts`, run `npm run db:generate` to create a migration.

## Status

- Milestone 1 (done): app shell, sign-in, database, concept create / edit / delete, search, Quick Capture with a source link.
- Milestone 2 (done): connect concepts with named relationships (edit, remove, custom types) and the Brain graph (`/universe`) with automatic layout, search and focus, and a detail panel.
- Milestone 3 (in progress): Master and Child topics, and Curios (`/discoveries`) listing what each Master topic led to. From 10 Master topics on, Curio suggests one to revise (`src/lib/revision.ts`), and the app reminds you with a notification. Topics saved with “Explore later” wait in Rabbit Holes, on the same page, until they are started. What is written about a topic is kept as dated notes with images (`notes`), as a small kind of HTML that both editors share (`src/lib/rich-text.ts`). A topic can have tags and a type (Verified, Proposed or Personal view), and its page saves changes by itself (`src/lib/use-auto-save.ts`).
- Milestone 4 (in progress): the Android app, built with Expo in `mobile/`. iOS comes later from the same code.
- Milestone 5 (in progress): people. Profiles, visiting and following brains, comments, likes, blocking and reporting (`src/lib/people.ts` is the only place that reads another person's things), note cards, and monthly and yearly recaps (`src/lib/recap.ts`). The public feed, Synapse, is on hold: its code is here, and a switch on each side hides it (`src/lib/features.ts`, `mobile/src/lib/features.ts`).

The whole data model from the brief is already in `src/db/schema.ts`.
