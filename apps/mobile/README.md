# Mobile app bootstrap

Generate the current Expo blank TypeScript project in a temporary folder from the repository root:

```bash
pnpm dlx create-expo-app@latest mobile-bootstrap --template blank-typescript
```

Copy this folder's `App.tsx` and `lib/supabase.ts` into the generated project, then move the generated project into `apps/mobile` (keeping those two files). Install:

```bash
npx expo install @supabase/supabase-js expo-sqlite
```

Create `.env` with `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Never use a service-role or secret key in the app.

Start with `npx expo start`. The same Expo project builds for Android and iOS.
