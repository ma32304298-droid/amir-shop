# Amir Shop — Vercel Owner Setup (Pre-deployment Runbook)

This document prepares the owner to connect the repository to Vercel after account access is confirmed. It does not authorize deployment or publication. Keep the project in preview mode until the owner explicitly approves production launch.

## Repository and build

- GitHub repository: `ma32304298-droid/amir-shop`
- Default branch: `main`
- Vercel Root Directory: repository root (leave `artifacts/amir-shop` as the app's internal workspace package, not the project root)
- Framework preset: Vite (configured in root `vercel.json`)
- Install command: `pnpm install --frozen-lockfile`
- Build command: `pnpm run build`
- Output directory: `artifacts/amir-shop/dist/public`
- SPA deep-link fallback: root `vercel.json` rewrites non-file routes to `/index.html` for Wouter routes such as `/catalog`, `/orders`, and `/admin`.
- `PORT` and `BASE_PATH` are optional for static-host builds; Vite defaults to domain root and uses local dev/preview fallback ports only when hosting does not set a port.

## Required environment variables

Set the following in Vercel Preview and Production only after confirming the correct Supabase project and owner access:

- `VITE_SUPABASE_URL`: the public URL for the intended Supabase project.
- `VITE_SUPABASE_ANON_KEY`: that project's public anon/publishable key.

Never put a Supabase service-role key, database password, private bootstrap secret, payment account password, or other privileged credential into `VITE_*` variables. Vite embeds frontend `VITE_*` values in the client bundle; they must be treated as public.

## Safe sequence

1. Confirm GitHub and Vercel are the owner's intended accounts/team.
2. Import the repository and use repository root as the Vercel Root Directory.
3. Confirm the project reads the root `vercel.json` and the pnpm workspace lockfile.
4. Add only the two public Supabase frontend variables above, after the Supabase owner account/project ref is recovered.
5. Deploy a Preview build first. Verify build logs, `/`, `/catalog`, `/account`, `/orders`, `/admin`, and mobile RTL layout.
6. Confirm the deployed frontend points to the intended Supabase project and that the database remains closed to purchases until admin setup, active receiver accounts, and verified catalog offers are configured.
7. Review access control, privacy, sender domain, and legal supplier/region eligibility. Test with controlled accounts and no real transfer.
8. Production deployment and domain connection require the owner's explicit approval. Do not launch just because Preview succeeds.

## Current status

Vercel connector previously showed team `amir` (`amir-86ce`) and repository access but no existing `amir-shop` project. This runbook does not create one. Supabase account ownership remains unresolved; no deployment has been made.
