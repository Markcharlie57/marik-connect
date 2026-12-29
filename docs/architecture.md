# Architecture

## Applications
- Web: React, Vite and TypeScript.
- Mobile: React Native with Expo and TypeScript.
- Backend: existing Supabase project, PostgreSQL, Auth, Storage and Realtime as needed.
- Hosting: Vercel for web; Expo EAS / app stores for mobile builds.

## Isolation
Marik Connect database objects use the `marik_connect_` prefix. Existing Marik Production Management and Marik+ objects remain untouched.

## Environments
- Local: Supabase CLI local stack and local env files.
- Hosted: existing shared Marik Supabase project for the initial low-cost release.
- Production: same hosted project initially, with strict namespace separation. Consider a separate project when traffic, compliance or isolation needs justify the extra cost.

## Client keys
Only Supabase publishable keys are permitted in browser/mobile apps. Secret/service-role keys belong only in trusted server-side environments.

## Media
Initial portfolio items may link to externally hosted public work. Add Supabase Storage policies and a dedicated `marik-connect/` object path before enabling direct uploads.
