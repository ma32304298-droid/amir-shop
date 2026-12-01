# Supabase operations layer

## Added to the connected project

- `order_status_history`: append-only status history with owner/admin read access and no client write privileges.
- Order status trigger: records initial order status and each later transition; customer-facing notifications are generated for status changes.
- Notification RLS: customers can read only their own notifications; administrative writes remain admin-only.
- Realtime publication: only `notifications` and `order_status_history` are added. Orders and payment proofs are deliberately not broadcast.
- `admin-system-health` Edge Function: JWT required; independently validates the caller and checks the caller's admin profile before returning aggregate operational counts. It never returns payment receiver details, customer PII, proofs, keys, or secrets.

## Edge Function

Endpoint:
`/functions/v1/admin-system-health`

Method: GET. Requires a valid Supabase user access token in Authorization: Bearer. Non-admin users receive 403. The function uses only the project's built-in SUPABASE_URL and SUPABASE_ANON_KEY runtime values; no service-role key is used.

Optional deployment setting: set `APP_ORIGIN` to the exact production frontend origin to replace the default permissive CORS origin.

## Still owner-controlled

- Complete first-admin bootstrap, then revoke bootstrap RPC execution and destroy the one-time bootstrap token.
- Configure CAPTCHA and allowed auth providers in Supabase Auth settings.
- Configure admin MFA in Auth and enforce it in the admin UI.
- Supply a verified Resend domain/API key and owner-approved email templates before sending email.
- Supply real payment receiver accounts and approved MRU product prices.
- Connect the admin UI to the health endpoint and subscribe to the new Realtime tables.
- SMS OTP requires a Mauritania-capable SMS provider and billing approval.
- Scheduled jobs/queues require an explicit worker and operational retry policy; do not activate unattended payment or fulfillment automation.

## Security notes

The new history table is append-only for clients and protected by RLS. Notifications are scoped by authenticated user. Realtime intentionally excludes the orders table because it contains customer identifiers and contact details.
