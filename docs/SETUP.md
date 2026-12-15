# Setup

How to run CareerOS locally and deploy a Vercel preview (the M0 acceptance check).

## Prerequisites

- Node 22 (`.nvmrc`) and pnpm 10 (`corepack enable` picks up the pinned version)
- A Supabase project (free tier is fine)
- A Vercel account connected to this GitHub repo

## 1. Supabase project

1. Create a project at supabase.com. Note the **project URL** and **anon key**
   (Project Settings → API) and the **database password**.
2. Get two connection strings from **Connect** (top bar) → **ORMs / Connection string**:
   - **Transaction pooler** (port 6543) → `DATABASE_URL` (used by the app on Vercel)
   - **Session pooler** (port 5432) → `DATABASE_URL_MIGRATE` (used by drizzle-kit)
3. Auth → **Sign In / Providers**: make sure **Email** is enabled (magic links are on by default).
4. Auth → **URL Configuration**:
   - Site URL: your production URL (or `http://localhost:3000` for now)
   - Redirect URLs: add `http://localhost:3000/**` and `https://*-<your-vercel-team>.vercel.app/**`
     so magic links work on every preview deployment.

## 2. Local env and migrations

```bash
pnpm install
cp .env.example .env                  # used by pnpm db:migrate
cp .env.example apps/web/.env.local   # used by next dev
# fill in both files with the values above
pnpm db:migrate
```

`pnpm db:migrate` creates the `profiles` table with RLS, enables `pgvector`, and installs the
trigger that creates a profile for every new user (and backfills existing users).

To change the schema: edit `packages/db/src/schema.ts`, run `pnpm db:generate`, review the SQL in
`packages/db/drizzle/`, commit it, then `pnpm db:migrate`.

## 3. Run it

```bash
pnpm dev        # http://localhost:3000 → redirects to /login
```

Enter your email, click the link in the email, and you land on the dashboard.
Supabase's built-in email sender is rate-limited (a few emails per hour); add custom SMTP under
Auth → SMTP Settings before inviting testers.

## 4. Vercel preview (M0 done-check)

1. Vercel → Add New → Project → import this repo.
2. **Root Directory:** `apps/web`. Framework preset: Next.js. Vercel detects pnpm from the lockfile
   and installs the whole workspace.
3. Environment variables (Preview and Production):
   - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `DATABASE_URL` (the **transaction pooler** string, port 6543)
   - `NEXT_PUBLIC_AUTH_GOOGLE_ENABLED` = `false` for now
4. Push a branch or open a PR, then open the preview URL and sign in with a magic link.

## 5. Google sign-in (optional, later)

1. Google Cloud Console → APIs & Services → Credentials → OAuth client ID (Web application).
   Authorized redirect URI: `https://<project-ref>.supabase.co/auth/v1/callback`.
2. Supabase → Auth → Sign In / Providers → Google: paste the client ID and secret.
3. Set `NEXT_PUBLIC_AUTH_GOOGLE_ENABLED=true` locally and in Vercel. The "Continue with Google"
   button appears on the login page.

## Notes

- The Drizzle client connects as the database owner and **bypasses RLS**. Every app query must
  filter by the signed-in user's id. RLS still protects the Supabase APIs reachable with the
  anon key. M1 adds a helper that runs app queries as the `authenticated` role.
- Never put a key in a `NEXT_PUBLIC_` variable. ESLint and a unit test guard against this.
