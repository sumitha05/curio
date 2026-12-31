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
3. `ALLOWED_EMAILS`: comma-separated emails that may sign in. If it is empty, nobody can.

Each production deploy runs new database migrations before building (`vercel-build` in `package.json`).

After changing `src/db/schema.ts`, run `npm run db:generate` to create a migration.

## Status

- Milestone 1 (done): app shell, sign-in, database, concept create / edit / delete, search, Quick Capture with a source link.
- Milestone 2 (done): connect concepts with named relationships (edit, remove, custom types) and the Universe graph with automatic layout, search and focus, and a detail panel.
- Milestone 3 (in progress): Master and Child topics, and Discoveries listing what each Master topic led to.
- Milestone 4 (in progress): the Android app, built with Expo in `mobile/`. iOS comes later from the same code.

The whole data model from the brief is already in `src/db/schema.ts`.
