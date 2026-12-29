# Milestone 1: Identity and Profile Foundation

## Deliverables
- Shared Supabase configuration.
- Web authentication shell.
- Expo mobile authentication shell.
- Profile creation and editing.
- Portfolio item CRUD.
- RLS policy verification.

## Definition of done
- Sign-up, sign-in and sign-out work on web and mobile.
- A profile can be created for the authenticated user.
- Public profile visibility respects `is_public`.
- Private profile data is not readable by other users.
- Profile and portfolio ownership cannot be reassigned.
- RLS tests pass for anonymous, owner and second-user contexts.
- No existing Marik tables or policies are modified.

## Not in this milestone
Payments, M-Pesa, subscriptions, jobs, booking commissions, casting, equipment rentals and direct media uploads.
