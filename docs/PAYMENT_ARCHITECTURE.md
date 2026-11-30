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

## Optional SMS-assisted verification using the owner's existing Android phone
The owner has one Android phone that can receive ordinary bank/payment SMS alerts. A second phone is not required for the initial workflow.
- **Phase 1 (launch-safe):** no app or SMS permissions. The owner reads the bank SMS on the existing phone and manually compares it with the pending order and proof in the admin panel. The order remains pending until the owner confirms the actual incoming transfer.
- **Phase 2 (optional companion):** only after the bank's sender IDs and exact alert formats are documented, evaluate a small owner-operated Android companion on that same phone. It must be opt-in, foreground/user-visible where practical, and transmit only the minimum parsed transaction fields over HTTPS—not the inbox or message body wholesale.
- Android/HyperOS may delay or restrict background execution; therefore SMS forwarding must never be the only verification route or promise uninterrupted 24/7 delivery.
- Accept an SMS event only when sender/format, receiving account, exact amount, currency, transaction reference, and timestamp all match an eligible pending order. Enforce replay protection and unique event IDs.
- SMS is a notification, not a bank API or cryptographic settlement proof. Unclear, incomplete, duplicate, or unmatched alerts stay pending for manual review.
- Never request bank passwords, PINs, OTPs, SIM-management access, accessibility control, or remote-control access.

## Non-goals for launch
- No paid gateway account or subscription.
- No production API keys.
- No SMS inbox access or companion app in the launch build.
- No automatic fulfillment before settlement verification.
- No changes to the live Supabase schema or payment bucket until migrations are reviewed and safely tested.
