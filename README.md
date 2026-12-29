# Marik Connect

Where Creative Talent Meets Opportunity.

A Kenya-first creative marketplace by Marik Productions. This repository is a starter scaffold for the web app, Android/iOS app, shared packages and Supabase database.

## Apps

- `apps/web`: React + Vite + TypeScript.
- `apps/mobile`: Expo / React Native starter source and setup guide.
- `packages/shared`: shared TypeScript domain types.
- `supabase/schema`: reviewed SQL draft. It is not applied to the hosted database.

## Safety and existing Supabase project

The project is configured to connect to the existing Supabase project `petaisafydmqrrwquofg` in `eu-west-1`.

That project already contains Marik Production Management tables and 17 `marik_plus_` tables. Marik Connect uses only `marik_connect_`-prefixed tables and its own Storage path prefix. Do not rename, drop, truncate, or alter existing Marik tables, functions, roles, policies or buckets.

The SQL in `supabase/schema/marik_connect_initial_schema.sql` is a reviewable draft. It has not been executed against the hosted database. Review it, create a proper migration with the Supabase CLI, apply it first to a local database, test RLS, then apply it to the hosted project.

## Requirements

- Node.js 20+
- pnpm 9+
- Git
- Docker Desktop (for local Supabase)
- Supabase CLI (use `npx supabase --help` to inspect available commands)

## Web setup

1. Copy `.env.example` to `apps/web/.env.local`.
2. In `apps/web/.env.local`, keep only the `VITE_` variables.
3. Add the Supabase publishable key from Project Settings > API Keys. Never use a service-role or secret key in a browser or mobile app.
4. Install and run:

```bash
pnpm install
pnpm dev:web
```

Web runs at the local Vite URL, normally `http://localhost:5173`.

## Mobile setup (Android + iOS)

Bootstrap the Expo app with the current official blank TypeScript template in a temporary folder:

```bash
pnpm dlx create-expo-app@latest mobile-bootstrap --template blank-typescript
```

Copy `apps/mobile/App.tsx` and `apps/mobile/lib/supabase.ts` from this starter into the generated app (replacing its `App.tsx` and creating `lib/supabase.ts`). Once checked, move the generated app into `apps/mobile` and remove the starter README there. Then install Supabase's Expo dependencies:

```bash
cd apps/mobile
npx expo install @supabase/supabase-js expo-sqlite
```

Copy the `EXPO_PUBLIC_` variables from the root `.env.example` into `apps/mobile/.env`. Start Expo:

```bash
npx expo start
```

Use Expo Go for the initial authentication/profile milestone. A development build may be needed later for native integrations.

## Supabase local development

Initialize local Supabase tooling:

```bash
npx supabase init
npx supabase start
npx supabase status
```

Use the local API URL and local publishable/anon key in local-only env files while testing. Do not point local schema experiments at production.

Create the migration using the CLI (do not manually invent migration timestamps):

```bash
npx supabase migration new marik_connect_initial_schema
```

Copy the reviewed SQL draft into the generated migration file, then run the local migration and verify policies before production:

```bash
npx supabase db reset
npx supabase db advisors
```

Before applying to the shared hosted project, confirm the target project reference is exactly `petaisafydmqrrwquofg`.

## First implementation milestone

**Milestone 1: Identity and profile foundation**

Acceptance criteria:

- Web and mobile can connect to the same Supabase project using publishable keys.
- A user can sign up, sign in and sign out.
- A profile row is created after sign-up.
- A signed-in user can edit only their own profile.
- Public users can read only profiles marked public.
- A user can create and manage their own portfolio entries.
- RLS tests confirm another user cannot read private data or edit someone else's profile.

No payments, M-Pesa, subscriptions, public job listings or storage uploads are enabled in this milestone. Those follow after the identity and profile foundation is verified.

## Security rules

- Never commit `.env` files.
- Never expose `service_role`, secret API keys, database passwords or M-Pesa credentials to client code.
- Authorization must be enforced by RLS and trusted server-side code, not by hiding buttons.
- Do not trust client-supplied payment status.
- Keep all Marik Connect database objects prefixed `marik_connect_`.
