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

## Optional Android banking-app notification companion (not SMS)
The owner has one Android phone. Bank/payment transfer alerts arrive as notifications from banking apps, not as SMS messages. Therefore, do not build an SMS reader or request SMS permissions.
- **Phase 1 (launch-safe):** the owner checks the banking-app notification and manually compares the transfer with the pending order and proof in the admin panel. The order remains pending until the owner confirms the incoming transfer.
- **Phase 2 (optional companion):** evaluate an owner-operated Android app using Android NotificationListenerService to observe notifications from explicitly selected banking apps, after the owner manually grants Notification Access in Android settings.
- The companion must filter by exact approved package names and parse only the notification fields actually exposed by the bank app (title, text, timestamp, and available transaction reference). It must not read SMS, scrape app screens, intercept network traffic, request Accessibility Service, or ask for bank credentials/PIN/OTP.
- Notification access is broad Android permission: explain clearly that the companion could technically see other app notifications if not strictly filtered. Prefer on-device filtering and transmit only minimal parsed transaction fields over HTTPS; never upload the full notification feed or unrelated notification content.
- Feasibility depends on whether each banking app actually includes amount, currency, transaction reference, and receiving-account context in its notification. Some apps may hide details, truncate text, group alerts, or send generic notifications. If required fields are missing, keep the order pending for manual verification; do not infer a successful payment.
- Android/HyperOS may delay, suppress, or stop background processing. Do not promise uninterrupted 24/7 detection.
- Match app package/sender, receiving account where available, exact amount, currency, transaction reference, and timestamp against one eligible pending order. Enforce replay protection and unique event IDs.
- A notification is only an alert, not a bank API or cryptographic proof of settlement. Never auto-fulfill solely from a notification. Keep ambiguous, duplicate, unmatched, or incomplete alerts pending for manual review.
- Before implementation, identify the exact banking apps and inspect examples of their notification text with sensitive details redacted. Build only if the notifications expose enough reliable fields.

## Non-goals for launch
- No paid gateway account or subscription.
- No production API keys.
- No SMS permissions or SMS-reading feature.
- No notification companion in the launch build.
- No automatic fulfillment before settlement verification.
- No changes to the live Supabase schema or payment bucket until migrations are reviewed and safely tested.
