# Amir Shop — payment architecture

## Current launch mode: manual, no gateway fees
1. Customer creates an order at the fixed MRU price.
2. Checkout displays only active receiving methods and the matching owner-configured receiving account details.
3. Customer transfers the exact amount and uploads a payment proof.
4. The order and proof remain pending until an authorized admin verifies settlement against the receiving account.
5. Only the admin workflow can mark the order paid/approved. The storefront return page and uploaded image never constitute proof of settlement.

## Fixed pricing
- Owner-approved fixed conversion: 1 USD = 50 MRU.
- Admin enters the package's official source price in USD.
- Store the customer-facing price as the ceiling of (USD price × 50), in whole MRU.
- The customer sees MRU only. Do not fetch live FX rates or add an undisclosed margin.
- Order totals are snapshotted by the database so later catalog changes do not rewrite historical orders.

## Future official gateway adapter
Implement only after merchant onboarding and written API documentation are available:
- Create payment intent server-side with a unique internal order reference.
- Keep API secrets in Supabase Edge Function secrets, never in frontend code or public tables.
- Verify webhook signatures server-side.
- Match provider transaction ID, order reference, exact amount, currency, merchant account, and final settlement status.
- Store provider events with a unique provider/event ID and idempotent processing.
- Reject duplicate, replayed, stale, underpaid, overpaid, wrong-currency, and wrong-merchant events.
- Reconcile provider settlement reports against local orders.
- Treat browser redirects as UX only; the verified webhook/reconciliation is authoritative.

## Optional Android SMS companion (not yet implemented)
This is a later fallback only if the owner has a dedicated Android phone receiving bank transaction alerts and accepts the privacy/permission trade-off.
- Use a small owner-operated companion app/service, not an SMS-reading permission in the public storefront.
- Obtain explicit device-owner permission and comply with Android distribution/permissions rules.
- Parse only explicitly configured bank transaction notification formats; do not upload the full inbox.
- Send a minimal signed event to a server endpoint over HTTPS.
- Match the receiving account, exact amount, currency, reference, and a narrow time window.
- Enforce one-time event consumption and duplicate protection.
- Keep ambiguous alerts pending for manual review; SMS is not treated as a bank API or absolute proof.
- Never ask for bank login credentials, PINs, OTPs, SIM access, or remote-control access.

## Non-goals for launch
- No paid gateway account or subscription.
- No production API keys.
- No SMS inbox access.
- No automatic fulfillment before settlement verification.
- No changes to the live Supabase schema or payment bucket until migrations are reviewed and safely tested.
